-- 146_alerts_without_payroll: migration 151 (parte 2). Parcela de consignado (payment_method = 'payroll') não é conta a
-- pagar: sai do salário. home_alerts (Início) e daily_digest (aviso diário) deixam de contá-la, como pending_strip,
-- Calendário e saldo previsto. "Hoje" é parâmetro. Sem a migration o consignado entra nos vencidos. Sem dado real.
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
grant execute on function pg_temp.fx(text), pg_temp.login(uuid), pg_temp.sqlstate_of(text) to public;

create function pg_temp.aviso(p_hoje date, p_kind text) returns text language sql as $f$
  select coalesce((select x.item_count || '|' || x.total::numeric(14,2) || '|' || x.first_date
                     from public.home_alerts(pg_temp.fx('h'), p_hoje) x where x.kind = p_kind), 'nenhum') $f$;
grant execute on function pg_temp.aviso(date, text) to public;

insert into auth.users (id, email) values ('00000000-0000-0000-0000-000000000146', 'folha@teste.com');
select pg_temp.login('00000000-0000-0000-0000-000000000146');
insert into fixture select 'h', public.create_household('Casa da folha');
with i as (insert into public.accounts (household_id, name, type, initial_balance, opening_date)
           values (pg_temp.fx('h'), 'Banco', 'checking', 5000.00, '2026-01-01') returning id)
  insert into fixture select 'brl', id from i;

-- boleto: 100,00 todo dia 10 desde 10/10. Consignado: 110,00 todo dia 16 desde 16/10.
insert into fixture select 'loan', public.create_debt('Empréstimo', 'loan', '2026-09-01', 1200);
select public.debt_contract_set(pg_temp.fx('loan'), 'Banco', null, 12, 12, 100, 10, 'boleto', null, '2026-10-10');
insert into fixture select 'folha', public.create_debt('Consignado', 'loan', '2026-09-01', 1100);
select public.debt_contract_set(pg_temp.fx('folha'), 'Banco folha', null, 10, 10, 110, 16, 'payroll', null, '2026-10-16');

select is(pg_temp.aviso('2026-10-20', 'overdue_payable'), '1|100.00|2026-10-10', 'A1 em 20/10 só o boleto de 10/10 está vencido; o consignado de 16/10 não');
select is(pg_temp.aviso('2026-11-12', 'overdue_payable'), '2|200.00|2026-10-10', 'A2 em 12/11 dois boletos vencidos; consignado fora');
select is(pg_temp.aviso('2026-11-12', 'payable'), 'nenhum', 'A3 o consignado de 16/11 não entra em "a pagar nos próximos 7 dias"');
select is(pg_temp.aviso('2026-11-05', 'payable'), '1|100.00|2026-11-10', 'A4 o boleto de 10/11 continua aparecendo');
select is((select overdue_count || '|' || overdue_expense::numeric(14,2) from public.daily_digest(pg_temp.fx('h'), '2026-11-12')), '2|200.00',
          'D1 aviso diário: vencidos sem o consignado');
select is((select today_count || '|' || today_expense::numeric(14,2) from public.daily_digest(pg_temp.fx('h'), '2026-11-16')), '0|0.00',
          'D2 aviso diário: no dia 16 o consignado não é "vence hoje"');
select is((select today_count || '|' || today_expense::numeric(14,2) from public.daily_digest(pg_temp.fx('h'), '2026-11-10')), '1|100.00',
          'D3 aviso diário: o boleto do dia continua');

select * from finish();
rollback;
