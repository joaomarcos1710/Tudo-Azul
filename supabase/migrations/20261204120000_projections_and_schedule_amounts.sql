-- Migration 153: projeção pontilhada até dez/2035 (Investimentos e Dívidas) e valor de cada parcela do cronograma.
--
-- Pedido do dono (04/12/2026): "linha pontilhada mostrando simulação futura com o que temos hoje até 12/2035", nos
-- gráficos de Investimentos e de Dívidas, e lançar nas parcelas futuras do empréstimo Funcef os valores que o extrato
-- já projeta (cada mês tem um valor: amortização + juros + seguro FGQC). A conta é dinheiro, então fica no banco: a tela
-- só desenha o que vem pronto.
--
-- 1. public.debt_schedule_set_amounts(p_debt, p_items) → integer
--    Muda o valor de parcelas PLANEJADAS do cronograma, uma a uma. p_items = [{"number": 8, "amount": 2231.47}, ...].
--    Recusa (22023) lista vazia ou com mais de 1200 itens, número repetido, valor <= 0, com mais de 2 casas ou absurdo;
--    recusa (23514) número que não é parcela planejada da dívida (paga, cancelada ou inexistente). Tudo ou nada.
--    Devolve quantas parcelas mudaram. Só empréstimo e financiamento; outra família: 42501 (private.debt_lock).
--    Limite conhecido: debt_contract_set refaz o cronograma com um valor único; quem salvar o contrato de novo perde os
--    valores por parcela e precisa lançá-los outra vez (está escrito na tela e em 40 - Pendências).
--
-- 2. public.debt_projection_monthly(p_household, p_as_of, p_until) → month, as_of, debt_id (nulo = total), name, debt
--    Saldo devedor projetado no fim de cada mês, de p_as_of até p_until, para cada empréstimo/financiamento com saldo e
--    com pelo menos uma parcela planejada depois de p_as_of. Regra (a mesma dos investimentos: o que temos hoje, juros
--    compostos mês a mês e o fluxo do cronograma):
--      mês 0 (o de p_as_of) = saldo de hoje (debt_balances, o mesmo da tela), igual ao último ponto do histórico;
--      mês k = max(0, saldo do mês k-1 × (1 + taxa mensal do contrato)^n − parcelas planejadas com vencimento depois do
--              fim do mês k-1 e até o fim do mês k), com n = 1, exceto no mês 1, que vai de hoje ao fim do mês seguinte:
--              n = 1 + a fração que falta do mês atual (as parcelas do resto deste mês também caem no mês 1).
--    A taxa é monthly_rate_bps; sem taxa, 0. Correção monetária (INPC, TR) não entra: a projeção fica abaixo do extrato
--    de quem corrige o saldo. O total do mês é somado aqui.
--
-- 3. public.investment_projection_assumptions(p_household, p_as_of) → asset_id, name, currency_code, market_value,
--    monthly_rate, annual_rate, monthly_contribution, history_from
--    As premissas de cada ativo com posição em p_as_of:
--      taxa = rendimento médio do preço da unidade (cota) desde o primeiro preço conhecido (a primeira operação ou a
--             primeira avaliação, a que vier antes) até o preço de hoje (investment_price_at), em juros compostos; com menos
--             de 12 meses de histórico, 0 (não há média que valha);
--      aporte mensal = aporte líquido dos últimos 12 meses (compras − vendas, quantidade × preço, sem taxa) ÷ 12.
--
-- 4. public.investment_projection_monthly(p_household, p_as_of, p_until) → month, currency_code, market_value, real_value
--    Valor projetado no fim de cada mês por moeda: cada ativo cresce pela sua taxa e recebe o seu aporte mensal
--    (valor_k = max(0, valor_{k-1} × (1 + taxa)^n + aporte), com o mesmo n das dívidas); o mês 0 é o valor de hoje. real_value é o mesmo valor em
--    dinheiro de hoje, com inflação fixa de 4% ao ano.
--    atalho: inflação fixa de 4% a.a. (perto do que o mercado espera para o IPCA em 2026/27); melhorar quando o app tiver
--    série de IPCA (linha em 40 - Pendências).
--
-- p_as_of e p_until obrigatórios, p_until >= p_as_of e no máximo 20 anos depois; fora disso, 22023. As três funções de
-- leitura são SECURITY INVOKER: quem não é da família recebe zero linhas (as tabelas filtram por RLS).
-- Teste: 150_projections_and_schedule_amounts (falha sem esta migration).

create function public.debt_schedule_set_amounts(p_debt uuid, p_items jsonb)
returns integer
language plpgsql security definer set search_path = '' as $$
declare
  v_d public.debts%rowtype;
  v_n integer;
  v_ok integer;
begin
  v_d := private.debt_lock(p_debt);
  if v_d.kind not in ('loan','financing') then
    raise exception 'valor por parcela só para empréstimos e financiamentos' using errcode = '22023';
  end if;
  if p_items is null or jsonb_typeof(p_items) <> 'array'
     or jsonb_array_length(p_items) not between 1 and 1200 then
    raise exception 'informe de 1 a 1200 parcelas' using errcode = '22023';
  end if;
  if exists (
    select 1 from jsonb_array_elements(p_items) e
     where jsonb_typeof(e) <> 'object'
        or jsonb_typeof(e->'number') <> 'number' or jsonb_typeof(e->'amount') <> 'number'
        or (e->>'number')::numeric <> trunc((e->>'number')::numeric)
        or (e->>'amount')::numeric <= 0
        or (e->>'amount')::numeric <> round((e->>'amount')::numeric, 2)
        or (e->>'amount')::numeric >= 1e12
  ) then
    raise exception 'cada parcela precisa de número inteiro e valor positivo com até 2 casas' using errcode = '22023';
  end if;
  select count(*), count(distinct (e->>'number')::numeric) into v_n, v_ok from jsonb_array_elements(p_items) e;
  if v_n <> v_ok then
    raise exception 'parcela repetida na lista' using errcode = '22023';
  end if;
  select count(*) into v_ok
    from jsonb_array_elements(p_items) e
    join public.debt_payment_schedule s
      on s.household_id = v_d.household_id and s.debt_id = v_d.id
     and s.installment_number = (e->>'number')::numeric and s.status = 'planned';
  if v_ok <> v_n then
    raise exception 'só parcelas planejadas desta dívida podem mudar de valor' using errcode = '23514';
  end if;

  update public.debt_payment_schedule s
     set amount = (e->>'amount')::numeric, updated_at = now()
    from jsonb_array_elements(p_items) e
   where s.household_id = v_d.household_id and s.debt_id = v_d.id and s.status = 'planned'
     and s.installment_number = (e->>'number')::numeric
     and s.amount is distinct from (e->>'amount')::numeric;
  get diagnostics v_ok = row_count;
  return v_ok;
end $$;

create function public.debt_projection_monthly(p_household uuid, p_as_of date, p_until date)
returns table (month text, as_of date, debt_id uuid, name text, debt numeric)
language plpgsql stable security invoker set search_path = '' as $$
#variable_conflict use_column
declare
  v_meses integer;
begin
  if p_as_of is null or p_until is null or p_until < p_as_of or p_until > (p_as_of + interval '20 years')::date then
    raise exception 'período inválido: até 20 anos a partir da data' using errcode = '22023';
  end if;
  v_meses := (extract(year from p_until)::integer * 12 + extract(month from p_until)::integer)
           - (extract(year from p_as_of)::integer * 12 + extract(month from p_as_of)::integer);
  return query
  with recursive meses as (
    -- mês 0 vale em p_as_of; os seguintes, no último dia do mês. ini = fim do mês anterior (no mês 1, p_as_of)
    select g.k,
           -- expoente dos juros do passo até este mês: no mês 1, um mês mais o que falta do atual
           case when g.k = 1 then 1 + ((date_trunc('month', p_as_of) + interval '1 month - 1 day')::date - p_as_of)::numeric
                                      / extract(day from date_trunc('month', p_as_of) + interval '1 month - 1 day')::numeric
                else 1 end as expo,
           case when g.k = 0 then p_as_of
                else (date_trunc('month', p_as_of) + make_interval(months => g.k + 1) - interval '1 day')::date end as fim,
           case when g.k <= 1 then p_as_of
                else (date_trunc('month', p_as_of) + make_interval(months => g.k) - interval '1 day')::date end as ini
      from generate_series(0, v_meses) g(k)
  ), dividas as (
    select b.debt_id as id, b.name as nome, b.debt as saldo, coalesce(d.monthly_rate_bps, 0)::numeric / 10000 as taxa
      from public.debt_balances(p_household, p_as_of) b
      join public.debts d on d.id = b.debt_id and d.household_id = p_household
     where b.kind in ('loan','financing') and b.debt > 0
       and exists (select 1 from public.debt_payment_schedule s
                    where s.household_id = p_household and s.debt_id = b.debt_id
                      and s.status = 'planned' and s.due_date > p_as_of)
  ), pagamentos as (
    select dv.id, m.k, m.fim, m.expo, coalesce(sum(s.amount), 0) as pago
      from dividas dv
      cross join meses m
      left join public.debt_payment_schedule s
        on m.k > 0 and s.household_id = p_household and s.debt_id = dv.id and s.status = 'planned'
       and s.due_date > m.ini and s.due_date <= m.fim
     group by dv.id, m.k, m.fim, m.expo
  ), serie as (
    select dv.id, dv.nome, dv.taxa, 0 as k, p_as_of as fim, dv.saldo as saldo
      from dividas dv
    union all
    select s.id, s.nome, s.taxa, s.k + 1, pg.fim, greatest(0, round(s.saldo * power(1 + s.taxa, pg.expo) - pg.pago, 2))
      from serie s
      join pagamentos pg on pg.id = s.id and pg.k = s.k + 1
  ), todas as (
    select to_char(s.fim, 'YYYY-MM') as month, s.fim as as_of, s.id as debt_id, s.nome as name, s.saldo as debt from serie s
    union all
    select to_char(s.fim, 'YYYY-MM'), s.fim, null::uuid, 'Total'::text, sum(s.saldo) from serie s group by s.fim
  )
  select t.month, t.as_of, t.debt_id, t.name, t.debt from todas t
  order by t.month, t.debt_id is null, t.name;
end $$;

create function public.investment_projection_assumptions(p_household uuid, p_as_of date)
returns table (
  asset_id uuid, name text, currency_code text, market_value numeric,
  monthly_rate numeric, annual_rate numeric, monthly_contribution numeric, history_from date
)
language sql stable security invoker set search_path = '' as $$
  with pos as (
    select p.asset_id, p.name, p.currency_code, p.market_value, p.unit_price as preco_hoje
      from public.investment_portfolio(p_household, p_as_of) p
     where p.quantity > 0
  ), inicio as (
    -- primeiro preço conhecido: a primeira operação ou a primeira avaliação, a que vier antes (empate: a operação)
    select pos.asset_id,
      (select c.d from (
         (select o.operation_date as d, o.unit_price as preco, 0 as ordem, o.created_at
            from public.investment_operations o
           where o.household_id = p_household and o.asset_id = pos.asset_id and o.voided_at is null
             and o.operation_date <= p_as_of
           order by o.operation_date, o.created_at limit 1)
         union all
         (select v.valuation_date, v.unit_price, 1, v.created_at
            from public.investment_valuations v
           where v.household_id = p_household and v.asset_id = pos.asset_id and v.valuation_date <= p_as_of
           order by v.valuation_date, v.created_at limit 1)
       ) c order by c.d, c.ordem, c.created_at limit 1) as d0,
      (select c.preco from (
         (select o.operation_date as d, o.unit_price as preco, 0 as ordem, o.created_at
            from public.investment_operations o
           where o.household_id = p_household and o.asset_id = pos.asset_id and o.voided_at is null
             and o.operation_date <= p_as_of
           order by o.operation_date, o.created_at limit 1)
         union all
         (select v.valuation_date, v.unit_price, 1, v.created_at
            from public.investment_valuations v
           where v.household_id = p_household and v.asset_id = pos.asset_id and v.valuation_date <= p_as_of
           order by v.valuation_date, v.created_at limit 1)
       ) c order by c.d, c.ordem, c.created_at limit 1) as p0
      from pos
  ), taxa as (
    select pos.asset_id,
      case when i.d0 is not null and i.p0 > 0 and pos.preco_hoje > 0 and p_as_of - i.d0 >= 365
           then round(power(pos.preco_hoje / i.p0, 1.0 / ((p_as_of - i.d0) / 365.25 * 12)) - 1, 10)
           else 0 end as mensal,
      i.d0
      from pos join inicio i on i.asset_id = pos.asset_id
  ), aporte as (
    select pos.asset_id,
      round(coalesce(sum(case o.kind when 'buy' then o.quantity * o.unit_price else -o.quantity * o.unit_price end), 0) / 12, 2) as mensal
      from pos
      left join public.investment_operations o
        on o.household_id = p_household and o.asset_id = pos.asset_id and o.voided_at is null
       and o.operation_date > (p_as_of - interval '12 months')::date and o.operation_date <= p_as_of
     group by pos.asset_id
  )
  select pos.asset_id, pos.name, pos.currency_code, pos.market_value,
         t.mensal, round(power(1 + t.mensal, 12) - 1, 6), a.mensal, t.d0
    from pos
    join taxa t on t.asset_id = pos.asset_id
    join aporte a on a.asset_id = pos.asset_id
   order by pos.currency_code, pos.name
$$;

create function public.investment_projection_monthly(p_household uuid, p_as_of date, p_until date)
returns table (month text, currency_code text, market_value numeric, real_value numeric)
language plpgsql stable security invoker set search_path = '' as $$
#variable_conflict use_column
declare
  v_meses integer;
  v_expo1 numeric;
begin
  if p_as_of is null or p_until is null or p_until < p_as_of or p_until > (p_as_of + interval '20 years')::date then
    raise exception 'período inválido: até 20 anos a partir da data' using errcode = '22023';
  end if;
  v_meses := (extract(year from p_until)::integer * 12 + extract(month from p_until)::integer)
           - (extract(year from p_as_of)::integer * 12 + extract(month from p_as_of)::integer);
  v_expo1 := 1 + ((date_trunc('month', p_as_of) + interval '1 month - 1 day')::date - p_as_of)::numeric
                 / extract(day from date_trunc('month', p_as_of) + interval '1 month - 1 day')::numeric;
  return query
  with recursive premissas as (
    select a.asset_id, a.currency_code, a.market_value, a.monthly_rate, a.monthly_contribution
      from public.investment_projection_assumptions(p_household, p_as_of) a
  ), serie as (
    select p.asset_id, p.currency_code, 0 as k, p.market_value as valor, p.monthly_rate, p.monthly_contribution
      from premissas p
    union all
    select s.asset_id, s.currency_code, s.k + 1,
           greatest(0, s.valor * power(1 + s.monthly_rate, case when s.k = 0 then v_expo1 else 1 end) + s.monthly_contribution),
           s.monthly_rate, s.monthly_contribution
      from serie s where s.k < v_meses
  )
  select to_char(date_trunc('month', p_as_of) + make_interval(months => s.k), 'YYYY-MM'),
         s.currency_code,
         round(sum(s.valor), 2),
         round(sum(s.valor) / power(1.04::numeric, s.k / 12.0), 2)
    from serie s
   group by s.k, s.currency_code
   order by s.k, s.currency_code;
end $$;

revoke execute on function public.debt_schedule_set_amounts(uuid, jsonb),
  public.debt_projection_monthly(uuid, date, date),
  public.investment_projection_assumptions(uuid, date),
  public.investment_projection_monthly(uuid, date, date)
  from public, anon;
grant execute on function public.debt_schedule_set_amounts(uuid, jsonb),
  public.debt_projection_monthly(uuid, date, date),
  public.investment_projection_assumptions(uuid, date),
  public.investment_projection_monthly(uuid, date, date)
  to authenticated;
