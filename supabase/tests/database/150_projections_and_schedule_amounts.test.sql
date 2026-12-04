-- 150_projections_and_schedule_amounts: migration 153. Projeção pontilhada até dez/2035 (dívidas e investimentos) e valor
-- de cada parcela planejada do cronograma. As funções novas vão por SQL dinâmico: sem a migration as asserções falham
-- sem abortar.
begin;
create extension if not exists pgtap with schema extensions;
select * from no_plan();

create temp table fixture (k text primary key, v uuid);
grant all on fixture to public;
create function pg_temp.fx(p_k text) returns uuid language sql as $f$ select v from fixture where k = p_k $f$;
create function pg_temp.login(p_uid uuid) returns void language plpgsql as $f$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', p_uid, 'role', 'authenticated')::text, true);
  perform set_config('role', 'authenticated', true);
end $f$;
create function pg_temp.sqlstate_of(p_sql text) returns text language plpgsql as $f$
begin execute p_sql; return null; exception when others then return sqlstate; end $f$;
-- dívidas projetadas: "mês|data|nome|saldo" na ordem do banco
create function pg_temp.div(p_h uuid, p_de date, p_ate date) returns text[] language plpgsql as $f$
declare r text[];
begin
  execute 'select coalesce(array_agg(month || ''|'' || as_of || ''|'' || name || ''|'' || debt::numeric(14,2) order by ord), ''{}'')
             from (select h.*, row_number() over () as ord from public.debt_projection_monthly($1, $2, $3) h) q'
    into r using p_h, p_de, p_ate;
  return r;
exception when others then return array['ERRO ' || sqlstate];
end $f$;
-- investimentos projetados: "mês|moeda|valor|em dinheiro de hoje"
create function pg_temp.inv(p_h uuid, p_de date, p_ate date) returns text[] language plpgsql as $f$
declare r text[];
begin
  execute 'select coalesce(array_agg(month || ''|'' || currency_code || ''|'' || market_value::numeric(14,2) || ''|'' || real_value::numeric(14,2) order by ord), ''{}'')
             from (select h.*, row_number() over () as ord from public.investment_projection_monthly($1, $2, $3) h) q'
    into r using p_h, p_de, p_ate;
  return r;
exception when others then return array['ERRO ' || sqlstate];
end $f$;
-- premissas: "nome|taxa mensal|taxa anual|aporte mensal|desde"
create function pg_temp.prem(p_h uuid, p_de date) returns text[] language plpgsql as $f$
declare r text[];
begin
  execute 'select coalesce(array_agg(name || ''|'' || monthly_rate || ''|'' || annual_rate || ''|'' || monthly_contribution || ''|'' || coalesce(history_from::text, ''-'') order by ord), ''{}'')
             from (select h.*, row_number() over () as ord from public.investment_projection_assumptions($1, $2) h) q'
    into r using p_h, p_de;
  return r;
exception when others then return array['ERRO ' || sqlstate];
end $f$;
-- valor de cada parcela: devolve quantas mudaram ou o SQLSTATE
create function pg_temp.valores(p_debt uuid, p_items text) returns text language plpgsql as $f$
declare n integer;
begin
  execute 'select public.debt_schedule_set_amounts($1, $2::jsonb)' into n using p_debt, p_items;
  return n::text;
exception when others then return 'ERRO ' || sqlstate;
end $f$;
grant execute on function pg_temp.fx(text), pg_temp.login(uuid), pg_temp.sqlstate_of(text), pg_temp.div(uuid, date, date),
  pg_temp.inv(uuid, date, date), pg_temp.prem(uuid, date), pg_temp.valores(uuid, text) to public;

insert into auth.users (id, email, email_confirmed_at) values
  ('00000000-0000-0000-0000-0000000150a1', 'proj1@teste.com', now()),
  ('00000000-0000-0000-0000-0000000150a2', 'proj2@teste.com', now());

select pg_temp.login('00000000-0000-0000-0000-0000000150a1');
insert into fixture select 'h', public.create_household('Casa da Projeção');
-- empréstimo de 1.000 a 1% ao mês, 4 parcelas de 300 a partir de 20/11; financiamento sem cronograma (não projeta);
-- cartão (não entra)
insert into fixture select 'emp', public.create_debt('Empréstimo', 'loan', date '2026-01-10', 1000);
insert into fixture select 'fin', public.create_debt('Financiamento', 'financing', date '2026-01-10', 5000);
insert into fixture select 'cartao', public.create_debt('Cartão', 'card', date '2026-01-01', 0);
select public.debt_set_terms(pg_temp.fx('emp'), 100, 0);
select public.debt_contract_set(pg_temp.fx('emp'), 'Banco', null, 4, 4, 300, 20, 'manual', null, date '2026-11-20');

-- ---------------------------------------------------------------------------
-- 1. Dívidas: saldo de hoje no mês 0; depois saldo × (1 + taxa) − parcelas do mês, nunca negativo
-- ---------------------------------------------------------------------------
select is(pg_temp.div(pg_temp.fx('h'), date '2026-11-04', date '2027-02-28'), array[
  '2026-11|2026-11-04|Empréstimo|1000.00',
  '2026-11|2026-11-04|Total|1000.00',
  '2026-12|2026-12-31|Empréstimo|418.75',
  '2026-12|2026-12-31|Total|418.75',
  '2027-01|2027-01-31|Empréstimo|122.94',
  '2027-01|2027-01-31|Total|122.94',
  '2027-02|2027-02-28|Empréstimo|0.00',
  '2027-02|2027-02-28|Total|0.00'],
  'P1 mês 0 = saldo de hoje; dez = 1.000 × 1,01^(1 + 26/30) − 600 (parcelas de 20/11 e 20/12); jan = 418,75 × 1,01 − 300; '
  'quitada, zero (nunca negativa); financiamento sem cronograma e cartão ficam de fora; total somado no banco');

-- ---------------------------------------------------------------------------
-- 2. Valor de cada parcela planejada
-- ---------------------------------------------------------------------------
select is(pg_temp.valores(pg_temp.fx('emp'), '[{"number": 2, "amount": 250.55}]'), '1', 'S1 uma parcela muda de valor');
select is((select amount from public.debt_payment_schedule where debt_id = pg_temp.fx('emp') and installment_number = 2), 250.55::numeric,
  'S2 o cronograma guarda o valor novo');
select is((select array_agg(amount order by installment_number) from public.debt_payment_schedule where debt_id = pg_temp.fx('emp')),
  array[300, 250.55, 300, 300]::numeric[], 'S3 as outras parcelas não mudam');
select is(pg_temp.valores(pg_temp.fx('emp'), '[{"number": 2, "amount": 250.55}]'), '0', 'S4 repetir é idempotente (nada muda)');
select is(pg_temp.div(pg_temp.fx('h'), date '2026-11-04', date '2027-03-31'), array[
  '2026-11|2026-11-04|Empréstimo|1000.00',
  '2026-11|2026-11-04|Total|1000.00',
  '2026-12|2026-12-31|Empréstimo|468.20',
  '2026-12|2026-12-31|Total|468.20',
  '2027-01|2027-01-31|Empréstimo|172.88',
  '2027-01|2027-01-31|Total|172.88',
  '2027-02|2027-02-28|Empréstimo|0.00',
  '2027-02|2027-02-28|Total|0.00',
  '2027-03|2027-03-31|Empréstimo|0.00',
  '2027-03|2027-03-31|Total|0.00'],
  'S5 a projeção usa o valor de cada parcela (dez = 1.000 × 1,01^(1 + 26/30) − 300 − 250,55)');
select is(pg_temp.valores(pg_temp.fx('emp'), '[]'), 'ERRO 22023', 'S6 lista vazia: recusada');
select is(pg_temp.valores(pg_temp.fx('emp'), '[{"number": 3, "amount": 0}]'), 'ERRO 22023', 'S7 valor zero: recusado');
select is(pg_temp.valores(pg_temp.fx('emp'), '[{"number": 3, "amount": 10.123}]'), 'ERRO 22023', 'S8 três casas: recusado');
select is(pg_temp.valores(pg_temp.fx('emp'), '[{"number": 3, "amount": 10}, {"number": 3, "amount": 11}]'), 'ERRO 22023', 'S9 parcela repetida: recusada');
select is(pg_temp.valores(pg_temp.fx('emp'), '[{"number": "3", "amount": 10}]'), 'ERRO 22023', 'S10 número como texto: recusado');
select is(pg_temp.valores(pg_temp.fx('emp'), '[{"number": 3, "amount": 10}, {"number": 99, "amount": 10}]'), 'ERRO 23514',
  'S11 parcela que não existe: recusa tudo');
select is((select amount from public.debt_payment_schedule where debt_id = pg_temp.fx('emp') and installment_number = 3), 300::numeric,
  'S12 recusada, nenhuma parcela muda (tudo ou nada)');
select is(pg_temp.valores(pg_temp.fx('cartao'), '[{"number": 1, "amount": 10}]'), 'ERRO 22023', 'S13 cartão: recusado');
select is(pg_temp.sqlstate_of($$update public.debt_payment_schedule set amount = 1 where debt_id = '$$ || pg_temp.fx('emp') || $$'$$),
  '42501', 'S14 o cliente não muda o cronograma direto na tabela');

-- ---------------------------------------------------------------------------
-- 3. Investimentos: taxa média da cota desde o primeiro preço; aporte líquido médio dos últimos 12 meses
-- ---------------------------------------------------------------------------
insert into fixture select 'fundo', public.investment_asset_create(pg_temp.fx('h'), 'Fundo', null, 'other', 'BRL');
insert into fixture select 'novo', public.investment_asset_create(pg_temp.fx('h'), 'Novo', null, 'other', 'BRL');
-- Fundo: 100 cotas a 1,00 em 04/11/2024; 12 cotas a 1,10 em 01/06/2026; cota a 1,21 em 04/11/2026 (dois anos: 10% a.a.)
select public.investment_operation_record(pg_temp.fx('fundo'), date '2024-11-04', 'buy', 100, 1, 0, null, null);
select public.investment_operation_record(pg_temp.fx('fundo'), date '2026-06-01', 'buy', 12, 1.1, 0.5, null, null);
select public.investment_valuation_record(pg_temp.fx('fundo'), date '2026-11-04', 1.21, 'teste');
-- Novo: 500 a 1,00 em 01/09/2026 (menos de 12 meses de histórico: taxa 0)
select public.investment_operation_record(pg_temp.fx('novo'), date '2026-09-01', 'buy', 500, 1, 0, null, null);

select is(pg_temp.prem(pg_temp.fx('h'), date '2026-11-04'), array[
  'Fundo|0.0079796239|0.100072|1.10|2024-11-04',
  'Novo|0|0.000000|41.67|2026-09-01'],
  'I1 premissas: taxa composta da cota desde 04/11/2024 (≈10% a.a.); aporte de 13,20 em 12 meses ÷ 12 (sem a taxa); '
  'menos de um ano de histórico: taxa 0');
select is(pg_temp.inv(pg_temp.fx('h'), date '2026-11-04', date '2027-02-15'), array[
  '2026-11|BRL|635.52|635.52',
  '2026-12|BRL|680.32|678.10',
  '2027-01|BRL|724.19|719.47',
  '2027-02|BRL|768.09|760.59'],
  'I2 mês 0 = valor de hoje (112 × 1,21 + 500); cada mês: valor × (1 + taxa)^n + aporte (n = 1 + 26/30 no primeiro); '
  'em dinheiro de hoje com 4% a.a.');
select is(pg_temp.inv(pg_temp.fx('h'), date '2024-01-01', date '2024-03-31'), '{}'::text[],
  'I3 antes de qualquer posição: nenhuma linha');

-- ---------------------------------------------------------------------------
-- 4. Período inválido, privilégios e isolamento
-- ---------------------------------------------------------------------------
select is(pg_temp.div(pg_temp.fx('h'), null, date '2027-01-01'), array['ERRO 22023'], 'V1 dívidas: data nula recusada');
select is(pg_temp.div(pg_temp.fx('h'), date '2026-11-04', date '2026-11-03'), array['ERRO 22023'], 'V2 dívidas: fim antes do início recusado');
select is(pg_temp.inv(pg_temp.fx('h'), date '2026-11-04', date '2046-11-05'), array['ERRO 22023'], 'V3 investimentos: mais de 20 anos recusado');
select is(pg_temp.inv(pg_temp.fx('h'), date '2026-11-04', null), array['ERRO 22023'], 'V4 investimentos: data nula recusada');
select ok(not has_function_privilege('anon', 'public.debt_schedule_set_amounts(uuid, jsonb)', 'EXECUTE'), 'V5 anon sem EXECUTE');
select ok(has_function_privilege('authenticated', 'public.investment_projection_monthly(uuid, date, date)', 'EXECUTE'), 'V6 authenticated com EXECUTE');
select ok(not (select prosecdef from pg_proc where oid = 'public.debt_projection_monthly(uuid, date, date)'::regprocedure), 'V7 dívidas: SECURITY INVOKER');
select ok(not (select prosecdef from pg_proc where oid = 'public.investment_projection_monthly(uuid, date, date)'::regprocedure), 'V8 investimentos: SECURITY INVOKER');

reset role;
select pg_temp.login('00000000-0000-0000-0000-0000000150a2');
insert into fixture select 'h2', public.create_household('Outra casa');
select is(pg_temp.div(pg_temp.fx('h'), date '2026-11-04', date '2027-01-31'), '{}'::text[], 'X1 outra família não vê a projeção das dívidas');
select is(pg_temp.inv(pg_temp.fx('h'), date '2026-11-04', date '2027-01-31'), '{}'::text[], 'X2 outra família não vê a projeção dos investimentos');
select is(pg_temp.valores(pg_temp.fx('emp'), '[{"number": 3, "amount": 10}]'), 'ERRO 42501', 'X3 outra família não muda parcela');

select * from finish();
rollback;
