-- 148_account_delete_with_reserve: migration 151 (parte 4). Excluir a conta de quem criou uma reserva ou lançou um
-- aporte funciona: a autoria vira nula (on delete set null) e a reserva e o livro ficam com a família. Os gatilhos de
-- guarda só aceitam essa alteração quando o perfil não existe mais. Sem a migration a exclusão falha (23503). Sem dado real.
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

create function pg_temp.hoje() returns date language sql as $f$ select (now() at time zone 'America/Sao_Paulo')::date $f$;
grant execute on function pg_temp.hoje() to public;

insert into auth.users (id, email, email_confirmed_at) values
  ('00000000-0000-0000-0000-0000000148a1', 'dona@teste.com', now()),
  ('00000000-0000-0000-0000-0000000148a2', 'membro@teste.com', now());
select pg_temp.login('00000000-0000-0000-0000-0000000148a1');
insert into fixture select 'h', public.create_household('Casa das reservas');
with r as (insert into public.reserves (household_id, name, currency_code) values (pg_temp.fx('h'), 'Da dona', 'BRL') returning id)
  insert into fixture select 'rd', id from r;
reset role;
insert into public.household_members (household_id, user_id, role)
values (pg_temp.fx('h'), '00000000-0000-0000-0000-0000000148a2', 'member');

-- o membro cria uma reserva e lança um aporte de 50,00
select pg_temp.login('00000000-0000-0000-0000-0000000148a2');
with r as (insert into public.reserves (household_id, name, currency_code) values (pg_temp.fx('h'), 'Do membro', 'BRL') returning id)
  insert into fixture select 'rm', id from r;
insert into fixture select 'al', public.record_reserve_allocation(pg_temp.fx('rm'), 50, pg_temp.hoje(), 'Aporte', '00000000-0000-0000-0000-000000148001');
reset role;

-- a guarda continua valendo enquanto o perfil existe
select is(pg_temp.sqlstate_of(format('update public.reserves set created_by = null where id = %L', pg_temp.fx('rm'))), '42501',
          'G1 com o perfil existindo, a autoria da reserva não pode ser apagada');
select is(pg_temp.sqlstate_of(format('update public.reserve_allocations set created_by = null where id = %L', pg_temp.fx('al'))), '42501',
          'G2 com o perfil existindo, a autoria do aporte não pode ser apagada');

select is(pg_temp.sqlstate_of(format('delete from auth.users where id = %L', '00000000-0000-0000-0000-0000000148a2')), null,
          'E1 excluir a conta de quem criou reserva e aporte funciona');
select is((select count(*)::int from public.profiles where id = '00000000-0000-0000-0000-0000000148a2'), 0, 'E2 o perfil foi embora');
select is((select name || '|' || (created_by is null) from public.reserves where id = pg_temp.fx('rm')), 'Do membro|true',
          'E3 a reserva fica com a família, sem autoria');
select is((select amount::numeric(14,2) || '|' || (created_by is null) from public.reserve_allocations where id = pg_temp.fx('al')), '50.00|true',
          'E4 o aporte fica no livro, com o mesmo valor, sem autoria');
select is((select created_by from public.reserves where id = pg_temp.fx('rd')), '00000000-0000-0000-0000-0000000148a1'::uuid,
          'E5 a reserva da dona não muda');

-- o livro continua imutável para todo o resto
select is(pg_temp.sqlstate_of(format('update public.reserve_allocations set amount = 60 where id = %L', pg_temp.fx('al'))), '42501',
          'G3 o livro de reservas segue imutável');
select is(pg_temp.sqlstate_of(format('update public.reserves set created_by = %L where id = %L', '00000000-0000-0000-0000-0000000148a1', pg_temp.fx('rm'))), '42501',
          'G4 autoria nula não pode ser reatribuída');
select pg_temp.login('00000000-0000-0000-0000-0000000148a1');
select is((select count(*)::int from public.reserves where household_id = pg_temp.fx('h')), 2, 'E6 a dona continua vendo as duas reservas');

select * from finish();
rollback;
