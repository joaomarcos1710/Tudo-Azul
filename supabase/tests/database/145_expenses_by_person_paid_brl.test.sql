-- 145_expenses_by_person_paid_brl: migration 151 (parte 1). Relatórios › Pessoas (monthly_expenses_by_person) só soma o
-- que é gasto: lançamento PAGO, de conta em reais, e todo estorno de compra abate, com ou sem fatura. O total por pessoa
-- bate com period_summary quando tudo é da mesma pessoa. Sem a migration o total dá 750,00 em vez de 260,00. Sem dado real.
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

insert into auth.users (id, email) values ('00000000-0000-0000-0000-000000000145', 'pessoa@teste.com');
select pg_temp.login('00000000-0000-0000-0000-000000000145');
insert into fixture select 'h', public.create_household('Casa por pessoa');
insert into fixture select 'cat', id from public.categories where household_id = pg_temp.fx('h') and name = 'Mercado';
with i as (insert into public.accounts (household_id, name, type, initial_balance, opening_date)
           values (pg_temp.fx('h'), 'Banco', 'checking', 5000.00, '2026-01-01') returning id)
  insert into fixture select 'brl', id from i;
with i as (insert into public.accounts (household_id, name, type, initial_balance, opening_date, currency_code)
           values (pg_temp.fx('h'), 'Conta em dólar', 'checking', 1000, '2026-01-01', 'USD') returning id)
  insert into fixture select 'usd', id from i;
with p as (insert into public.household_people (household_id, name, relationship) values (pg_temp.fx('h'), 'Ana', 'Familiar') returning id)
  insert into fixture select 'ana', id from p;

-- março/2026, tudo da Ana: paga 200,00; planejada 150,00 (não é gasto); 300,00 em dólar (não é real)
insert into public.transactions (household_id, type, status, date, amount, description, account_id, category_id, person_id)
values (pg_temp.fx('h'), 'expense', 'paid', '2026-03-10', 200.00, 'Paga', pg_temp.fx('brl'), pg_temp.fx('cat'), pg_temp.fx('ana')),
       (pg_temp.fx('h'), 'expense', 'planned', '2026-03-20', 150.00, 'Planejada', pg_temp.fx('brl'), pg_temp.fx('cat'), pg_temp.fx('ana')),
       (pg_temp.fx('h'), 'expense', 'paid', '2026-03-15', 300.00, 'Em dólar', pg_temp.fx('usd'), pg_temp.fx('cat'), pg_temp.fx('ana'));

-- cartão (fecha 17, vence 25): compra de 100,00 em 05/03 (fatura de março), da Ana; estorno de 40,00 SEM fatura em 20/03
insert into fixture select 'card', public.create_debt('Cartão', 'card', '2026-01-01', 0);
select public.set_card_cycle(pg_temp.fx('card'), 17, 25);
insert into fixture select 'x', public.card_purchase(pg_temp.fx('card'), '2026-03-05', 100.00, 1, pg_temp.fx('cat'), 'Compra');
select public.card_purchase_set_person(pg_temp.fx('card'), pg_temp.fx('x')::text, pg_temp.fx('ana'), false);
select public.card_bill_due('2026-03-31');
select public.debt_refund((select id from public.debt_installments where plan = pg_temp.fx('x')::text), '2026-03-20', 40.00);

select is((select count(*)::int from public.debt_events e where e.household_id = pg_temp.fx('h') and e.kind = 'credit'
            and e.invoice_id is null and e.voided_at is null), 1, 'P0 cenário: o estorno ficou sem fatura');
select is((select coalesce(sum(total_spent), 0)::numeric(14,2) from public.monthly_expenses_by_person(pg_temp.fx('h'), '2026-03-01', '2026-03-31')
            where person_id = pg_temp.fx('ana')), 260.00,
          'P1 Ana em março = 200,00 paga + 100,00 do cartão - 40,00 de estorno; planejada e dólar fora');
select is((select coalesce(sum(total_spent), 0)::numeric(14,2) from public.monthly_expenses_by_person(pg_temp.fx('h'), '2026-03-01', '2026-03-31')),
          (select expense_paid::numeric(14,2) from public.period_summary(pg_temp.fx('h'), '2026-03-01', '2026-03-31')),
          'P2 o total por pessoa bate com a despesa paga do resumo do período');
select is((select count(*)::int from public.monthly_expenses_by_person(pg_temp.fx('h'), '2026-03-01', '2026-03-31')), 1,
          'P3 uma linha só: nada entra como "sem pessoa"');

select * from finish();
rollback;
