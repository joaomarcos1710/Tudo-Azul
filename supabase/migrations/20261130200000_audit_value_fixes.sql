-- Migration 151: quatro consertos da auditoria de 30/11/2026 (três de valor, um de exclusão de conta).
--
-- 1. Relatórios › Pessoas (monthly_expenses_by_person) somava o que não é gasto: despesa PLANEJADA entrava como gasta,
--    despesa de conta em outra moeda era somada como reais, e o estorno de compra só abatia quando o evento tinha fatura
--    (debt_refund aceita fatura nula). Agora segue period_summary: só lançamento pago, só conta em BRL, e todo
--    estorno ligado a uma parcela abate. Juros, tarifa e principal de empréstimo continuam fora (não têm pessoa).
-- 2. Consignado aparecia como "a pagar"/"vencido" no Início (home_alerts, e por ela nos riscos de get_home_decision_month)
--    e no aviso diário (daily_digest). A parcela em folha não é conta a pagar: sai do salário. Mesma regra que
--    pending_strip, Calendário e saldo previsto já usam desde 16/11 (payment_method distinto de 'payroll').
-- 3. Patrimônio de meses passados mudava quando um ativo era arquivado: investment_portfolio filtrava pelo "ativo" de
--    HOJE, então a posição que existia em abril sumia de abril ao arquivar em junho (e o gráfico de 12 meses divergia de
--    investment_history). Arquivar exige posição zerada (investment_asset_archive), então sem o filtro o valor de hoje
--    não muda: a posição da data de corte decide.
-- 4. Excluir a conta falhava para quem criou uma reserva ou lançou um aporte: created_by era "on delete restrict" em
--    reserves e reserve_allocations. A função delete-account já tinha transferido a titularidade e encerrado as sessões
--    quando o erro vinha. Agora é "on delete set null", como nas outras tabelas (migration de 07/11). Os dois gatilhos
--    de guarda aceitam essa única alteração, e só quando o perfil de quem criou não existe mais.
--
-- Mesmas assinaturas e grants (create or replace preserva); nenhuma função nova, 00_audit não muda.
-- Testes: 145_expenses_by_person_paid_brl, 146_alerts_without_payroll, 147_portfolio_archived_history,
-- 148_account_delete_with_reserve (cada um falha sem esta migration).

set lock_timeout = '3s';

-- 1. gastos por pessoa
create or replace function public.monthly_expenses_by_person(p_household uuid, p_from date, p_to date)
returns table (person_id uuid, person_name text, is_shared_expense boolean, total_spent numeric)
language sql stable security invoker set search_path = '' as $$
  with itens as (
    select t.person_id, t.is_shared_expense, t.amount as amount
      from public.transactions t
     where t.household_id = p_household and t.type = 'expense' and t.status = 'paid'
       and t.deleted_at is null and t.date between p_from and p_to
       and exists (select 1 from public.accounts ac where ac.household_id = t.household_id and ac.id = t.account_id
                     and ac.currency_code = 'BRL')
    union all
    select i.person_id, i.is_shared_expense,
           case when e.kind = 'credit' then -e.amount else e.amount end as amount
      from public.debt_events e
      join public.debt_installments i
        on i.household_id = e.household_id and i.id = e.installment_id
     where e.household_id = p_household and e.kind in ('charge', 'credit')
       and e.voided_at is null and e.date between p_from and p_to
  )
  select x.person_id, hp.name, x.is_shared_expense, sum(x.amount)
    from itens x
    left join public.household_people hp
      on hp.household_id = p_household and hp.id = x.person_id
   where (select private.is_member(p_household))
   group by x.person_id, hp.name, x.is_shared_expense
   order by sum(x.amount) desc, hp.name nulls last
$$;

-- 2. consignado fora dos avisos
create or replace function public.home_alerts(p_household uuid, p_today date)
returns table (kind text, item_count integer, total numeric, first_date date, target_id uuid, target_name text)
language sql stable security invoker set search_path = '' as $$
  with lanc as (
    select t.date, t.type, t.amount
      from public.transactions t
     where t.household_id = p_household and t.status = 'planned' and t.deleted_at is null
       and t.type in ('income', 'expense') and t.date <= p_today + 7
       and exists (select 1 from public.accounts ac where ac.household_id = t.household_id and ac.id = t.account_id
                     and ac.currency_code = 'BRL')
  ), parc as (
    select s.due_date as date, s.amount
      from public.debt_payment_schedule s
      join public.debts d on d.household_id = s.household_id and d.id = s.debt_id and d.active
     where s.household_id = p_household and s.status = 'planned' and s.due_date <= p_today + 7
       and d.payment_method is distinct from 'payroll'
  ), itens as (
    select case when l.date < p_today then 'overdue_' else '' end
             || case when l.type = 'income' then 'receivable' else 'payable' end as kind,
           l.date, l.amount
      from lanc l
    union all
    select case when p.date < p_today then 'overdue_payable' else 'payable' end, p.date, p.amount
      from parc p
  ), avisos as (
    select i.kind, count(*)::integer as item_count, sum(i.amount) as total, min(i.date) as first_date,
           null::uuid as target_id, null::text as target_name,
           case i.kind when 'overdue_payable' then 1 when 'overdue_receivable' then 2 when 'payable' then 4 else 5 end as ord
      from itens i
     group by i.kind
    union all
    select 'invoice', 1, f.remaining, f.due_date, f.debt_id, f.card_name, 3
      from public.card_invoices_due(p_household, p_today, p_today + 7) f
     where f.remaining > 0
  )
  select a.kind, a.item_count, a.total, a.first_date, a.target_id, a.target_name
    from avisos a
   where (select private.is_member(p_household))
   order by a.ord, a.first_date, a.target_name
$$;

create or replace function public.daily_digest(p_household uuid, p_date date)
returns table (
  overdue_count     integer,  -- planejados que passaram da data (lançamentos e parcelas de dívida)
  overdue_expense   numeric,  -- quanto deles é saída
  today_count       integer,  -- planejados com data de hoje
  today_expense     numeric,
  invoices_count    integer,  -- faturas de cartão a pagar que vencem de hoje a hoje + 3
  invoices_due      numeric,
  next_invoice_date date,
  month_end         date,
  projected_balance numeric   -- saldo previsto no fim do mês (balance_totals_projected, o mesmo do Início)
)
language sql stable security invoker set search_path = '' as $$
  with lanc as (
    select t.date, t.type, t.amount
      from public.transactions t
     where t.household_id = p_household and t.status = 'planned' and t.deleted_at is null and t.date <= p_date
       and exists (select 1 from public.accounts ac where ac.household_id = t.household_id and ac.id = t.account_id
                     and ac.currency_code = 'BRL')
  ), parc as (
    select s.due_date as date, s.amount
      from public.debt_payment_schedule s
      join public.debts d on d.household_id = s.household_id and d.id = s.debt_id and d.active
     where s.household_id = p_household and s.status = 'planned' and s.due_date <= p_date
       and d.payment_method is distinct from 'payroll'
  ), fat as (
    select f.due_date, f.remaining
      from public.card_invoices_due(p_household, p_date, p_date + 3) f
     where f.remaining > 0
  ), fim as (
    select (date_trunc('month', p_date) + interval '1 month - 1 day')::date as d
  )
  select
    ((select count(*) from lanc where date < p_date) + (select count(*) from parc where date < p_date))::int,
    coalesce((select sum(amount) from lanc where date < p_date and type = 'expense'), 0)
      + coalesce((select sum(amount) from parc where date < p_date), 0),
    ((select count(*) from lanc where date = p_date) + (select count(*) from parc where date = p_date))::int,
    coalesce((select sum(amount) from lanc where date = p_date and type = 'expense'), 0)
      + coalesce((select sum(amount) from parc where date = p_date), 0),
    (select count(*) from fat)::int,
    coalesce((select sum(remaining) from fat), 0),
    (select min(due_date) from fat),
    (select d from fim),
    (select b.total from public.balance_totals_projected(p_household, (select d from fim), true) b)
   where (select private.is_member(p_household))
$$;

-- 3. carteira pela posição da data de corte
create or replace function public.investment_portfolio(p_household uuid, p_as_of date)
returns table (
  asset_id uuid, name text, ticker text, asset_class text, currency_code text,
  quantity numeric, average_cost numeric, cost_basis numeric, unit_price numeric,
  market_value numeric, unrealized_result numeric, valuation_date date, valuation_source text
)
language sql stable security invoker set search_path = '' as $$
  with recursive operations as (
    select o.asset_id, o.kind, o.quantity, o.unit_price, o.fees, o.operation_date, o.created_at, o.id,
      row_number() over (partition by o.asset_id order by o.operation_date, o.created_at, o.id) as rn
    from public.investment_operations o
    join public.investment_assets a on a.id=o.asset_id and a.household_id=o.household_id
    where o.household_id=p_household and o.operation_date <= p_as_of and o.voided_at is null
  ), ledger as (
    select o.asset_id, o.rn,
      o.quantity as quantity,
      o.quantity*o.unit_price + o.fees as cost_basis
    from operations o where o.rn=1 and o.kind='buy'
    union all
    select o.asset_id, o.rn,
      case when o.kind='buy' then l.quantity+o.quantity else l.quantity-o.quantity end,
      case when o.kind='buy' then l.cost_basis + o.quantity*o.unit_price + o.fees
           else l.cost_basis - (l.cost_basis/nullif(l.quantity,0))*o.quantity end
    from ledger l
    join operations o on o.asset_id=l.asset_id and o.rn=l.rn+1
  ), positions as (
    select distinct on (l.asset_id) l.asset_id,l.quantity,l.cost_basis,
      case when l.quantity>0 then l.cost_basis/l.quantity else 0 end as avg_cost
    from ledger l order by l.asset_id,l.rn desc
  )
  select a.id,a.name,a.ticker,a.asset_class,a.currency_code,p.quantity,
    round(p.avg_cost,10),round(p.cost_basis,2),
    coalesce(v.unit_price,p.avg_cost),
    round(p.quantity*coalesce(v.unit_price,p.avg_cost),2),
    round(p.quantity*coalesce(v.unit_price,p.avg_cost)-p.cost_basis,2),
    v.price_date,v.source
  from positions p
  join public.investment_assets a on a.id=p.asset_id and a.household_id=p_household
  left join lateral private.investment_price_at(p_household, p.asset_id, p_as_of) v on true
  where p.quantity>0
  order by a.currency_code,a.name
$$;

-- 4. excluir conta com reserva
create or replace function private.reserves_guard() returns trigger
language plpgsql security invoker set search_path = '' as $$
declare
  v_balance numeric;
begin
  if tg_op = 'INSERT' then
    if new.currency_code is null or not exists (
      select 1 from public.currencies c where c.code = new.currency_code and c.enabled
    ) then
      raise exception 'moeda da reserva indisponível' using errcode = '23514';
    end if;
    if new.status <> 'active' then
      raise exception 'reserva deve nascer ativa' using errcode = '23514';
    end if;
    if new.created_by is distinct from (select auth.uid()) then
      raise exception 'created_by inválido' using errcode = '42501';
    end if;
    return new;
  end if;

  if new.household_id is distinct from old.household_id
     or new.currency_code is distinct from old.currency_code
     or new.id is distinct from old.id then
    raise exception 'família, moeda e autoria da reserva são imutáveis' using errcode = '42501';
  end if;

  -- autoria: só muda para "ninguém", e só quando a conta de quem criou já foi excluída (on delete set null)
  if new.created_by is distinct from old.created_by
     and not (new.created_by is null
              and not exists (select 1 from public.profiles p where p.id = old.created_by)) then
    raise exception 'família, moeda e autoria da reserva são imutáveis' using errcode = '42501';
  end if;

  if old.status = 'archived' and new.status is distinct from old.status then
    raise exception 'reserva arquivada não pode ser reaberta' using errcode = '55000';
  end if;

  if new.status = 'archived' and old.status is distinct from 'archived' then
    -- UPDATE já mantém lock exclusivo na linha matriz. Revalidar o ledger sob esse lock.
    select coalesce(sum(a.amount), 0) into v_balance
      from public.reserve_allocations a
     where a.household_id = old.household_id and a.reserve_id = old.id;
    if v_balance <> 0 then
      raise exception 'não é possível arquivar reserva com saldo diferente de zero: %', v_balance
        using errcode = '23514';
    end if;
  end if;
  return new;
end $$;

create or replace function private.reserve_allocations_guard() returns trigger
language plpgsql security invoker set search_path = '' as $$
declare
  v_reserve public.reserves%rowtype;
  v_balance numeric;
  v_tx public.transactions%rowtype;
  v_currency text;
begin
  if tg_op = 'DELETE' then
    if current_setting('app.reserve_erase', true) is distinct from old.household_id::text then
      raise exception 'ledger de reservas é imutável: registre um lançamento compensatório'
        using errcode = '42501';
    end if;
    return old;
  end if;
  -- única alteração aceita: a autoria vira "ninguém" quando a conta de quem lançou foi excluída (on delete set null)
  if tg_op = 'UPDATE' and old.created_by is not null and new.created_by is null
     and (to_jsonb(new) - 'created_by') = (to_jsonb(old) - 'created_by')
     and not exists (select 1 from public.profiles p where p.id = old.created_by) then
    return new;
  end if;
  if tg_op <> 'INSERT' then
    raise exception 'ledger de reservas é imutável: registre um lançamento compensatório'
      using errcode = '42501';
  end if;

  if not coalesce((select private.is_member(new.household_id)), false) then
    raise exception 'acesso negado à família da reserva' using errcode = '42501';
  end if;

  select * into v_reserve
    from public.reserves r
   where r.household_id = new.household_id and r.id = new.reserve_id
   for update;
  if not found then
    raise exception 'reserva não encontrada nesta família' using errcode = '23503';
  end if;
  if v_reserve.status = 'archived' then
    raise exception 'não é permitido movimentar uma reserva arquivada' using errcode = '23514';
  end if;
  if new.created_by is distinct from (select auth.uid()) then
    raise exception 'created_by inválido' using errcode = '42501';
  end if;
  if new.idempotency_key is null then
    raise exception 'chave de idempotência obrigatória' using errcode = '22023';
  end if;
  if new.amount <> round(new.amount, 2) then
    raise exception 'valor deve ter no máximo duas casas decimais' using errcode = '22003';
  end if;

  select coalesce(sum(a.amount), 0) into v_balance
    from public.reserve_allocations a
   where a.household_id = new.household_id and a.reserve_id = new.reserve_id;
  if new.amount > 0 and v_reserve.status <> 'active' then
    raise exception 'reservas concluídas não recebem novos aportes' using errcode = '23514';
  end if;
  if v_balance + new.amount < 0 then
    raise exception 'resgate excede o saldo da reserva' using errcode = '23514';
  end if;

  if new.linked_transaction_id is not null then
    if new.amount >= 0 then
      raise exception 'transação vinculada exige resgate' using errcode = '23514';
    end if;

    -- Mesmo lock advisory da trigger de transactions: impede que uma edição
    -- concorrente passe entre a validação da despesa e a gravação do vínculo.
    perform pg_advisory_xact_lock(hashtextextended(new.linked_transaction_id::text, 0));

    select t.* into v_tx
      from public.transactions t
     where t.id = new.linked_transaction_id
       and t.household_id = new.household_id
       and t.deleted_at is null
       and t.status = 'paid'
       and t.type = 'expense'
       and t.amount = abs(new.amount);
    if not found then
      raise exception 'transação vinculada deve ser despesa paga da mesma família e do mesmo valor'
        using errcode = '23514';
    end if;
    select a.currency_code into v_currency
      from public.accounts a
     where a.household_id = v_tx.household_id and a.id = v_tx.account_id;
    if v_currency is distinct from v_reserve.currency_code then
      raise exception 'moeda da despesa deve ser igual à moeda da reserva' using errcode = '23514';
    end if;
  end if;
  return new;
end $$;

alter table public.reserves alter column created_by drop not null;
alter table public.reserves drop constraint reserves_created_by_fkey;
alter table public.reserves add constraint reserves_created_by_fkey
  foreign key (created_by) references public.profiles(id) on delete set null;
alter table public.reserve_allocations alter column created_by drop not null;
alter table public.reserve_allocations drop constraint reserve_allocations_created_by_fkey;
alter table public.reserve_allocations add constraint reserve_allocations_created_by_fkey
  foreign key (created_by) references public.profiles(id) on delete set null;

reset lock_timeout;
