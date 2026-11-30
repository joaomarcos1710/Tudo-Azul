-- 147_portfolio_archived_history: migration 151 (parte 3). O patrimônio de uma data passada não muda quando o ativo é
-- arquivado depois: investment_portfolio decide pela posição na data de corte, não pelo "ativo" de hoje. O valor de hoje
-- continua igual (arquivar exige posição zerada). Sem a migration abril perde os 1.000,00 ao arquivar. Sem dado real.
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

create function pg_temp.carteira(p_data date) returns text language sql as $f$
  select coalesce((select string_agg(p.name || ':' || p.quantity::numeric(14,2) || ':' || p.market_value::numeric(14,2), ',' order by p.name)
                     from public.investment_portfolio(pg_temp.fx('h'), p_data) p), '-') $f$;
create function pg_temp.patrimonio(p_data date) returns text language sql as $f$
  select investments_brl::numeric(14,2) || '|' || net_worth::numeric(14,2) from public.net_worth_with_assets(pg_temp.fx('h'), p_data) $f$;
grant execute on function pg_temp.carteira(date), pg_temp.patrimonio(date) to public;

insert into auth.users (id, email) values ('00000000-0000-0000-0000-000000000147', 'carteira@teste.com');
select pg_temp.login('00000000-0000-0000-0000-000000000147');
insert into fixture select 'h', public.create_household('Casa da carteira');
with i as (insert into public.accounts (household_id, name, type, initial_balance, opening_date)
           values (pg_temp.fx('h'), 'Banco', 'checking', 5000.00, '2026-01-01') returning id)
  insert into fixture select 'brl', id from i;
insert into fixture select 'a', public.investment_asset_create(pg_temp.fx('h'), 'Ativo vendido', null, 'equity', 'BRL');
insert into fixture select 'b', public.investment_asset_create(pg_temp.fx('h'), 'Ativo mantido', null, 'equity', 'BRL');
select public.investment_operation_record(pg_temp.fx('a'), '2026-03-10', 'buy', 10, 100);
select public.investment_operation_record(pg_temp.fx('b'), '2026-03-10', 'buy', 5, 100);
select public.investment_operation_record(pg_temp.fx('a'), '2026-06-10', 'sell', 10, 100);

create temp table antes as
  select pg_temp.carteira('2026-04-30') as abril, pg_temp.patrimonio('2026-04-30') as pat_abril,
         pg_temp.carteira('2026-07-31') as julho, pg_temp.patrimonio('2026-07-31') as pat_julho;
grant select on antes to public;
select is((select abril from antes), 'Ativo mantido:5.00:500.00,Ativo vendido:10.00:1000.00', 'C0 cenário: em abril os dois ativos estão na carteira');

select public.investment_asset_archive(pg_temp.fx('a'));

select is(pg_temp.carteira('2026-04-30'), (select abril from antes), 'C1 arquivar não muda a carteira de abril');
select is(pg_temp.patrimonio('2026-04-30'), (select pat_abril from antes), 'C2 arquivar não muda o patrimônio de abril');
select is(pg_temp.carteira('2026-07-31'), 'Ativo mantido:5.00:500.00', 'C3 depois da venda o arquivado não aparece');
select is(pg_temp.patrimonio('2026-07-31'), (select pat_julho from antes), 'C4 o patrimônio depois da venda fica como estava');
select is((select string_agg(h.month || ':' || h.market_value::numeric(14,2), ',' order by h.month)
             from public.investment_history(pg_temp.fx('h'), '2026-04-01', '2026-04-30') h),
          '2026-04-01:1500.00', 'C5 a evolução (investment_history) e a carteira dão o mesmo abril');

select * from finish();
rollback;
