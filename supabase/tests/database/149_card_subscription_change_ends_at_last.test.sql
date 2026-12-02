-- 149_card_subscription_change_ends_at_last: migration 152. Assinatura de cartão com valor novo "desta em diante": a regra
-- antiga termina na última cobrança dela, não na véspera da próxima. Caso do dono (Netflix, 02/12/2026): com a cobrança
-- antiga já passada, a antiga não fica "vigente" ao lado da nova, e os totais mensais contam só a nova.
-- Datas relativas a hoje em São Paulo. Sem a migration a antiga termina na véspera (futura) e conta junto. Sem dado real.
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
create function pg_temp.hoje() returns date language sql stable as $f$ select (now() at time zone 'America/Sao_Paulo')::date $f$;
-- regras vigentes do cartão com esse nome (mesma base dos totais: ativa e data final nula ou de hoje em diante)
create function pg_temp.vigentes(p_nome text) returns bigint language sql as $f$
  select count(*) from public.recurrences r where r.debt_id = pg_temp.fx('c') and r.active and r.description = p_nome
     and (r.end_date is null or r.end_date >= pg_temp.hoje()) $f$;
grant execute on function pg_temp.fx(text), pg_temp.login(uuid), pg_temp.hoje(), pg_temp.vigentes(text) to public;

insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000149a1', 'assinatura@teste.com');
select pg_temp.login('00000000-0000-0000-0000-0000000149a1');
insert into fixture select 'h', public.create_household('Casa da assinatura');
insert into fixture select 'cat', id from public.categories where household_id = pg_temp.fx('h') and name = 'Compras pessoais';
insert into fixture select 'c', public.create_debt('Cartão', 'card', '2026-01-01', 0);
select public.set_card_cycle(pg_temp.fx('c'), 18, 28);

-- mensal de 44,90 que começou há 5 dias: a 1ª cobrança já passou (vira parcela no dia), a 2ª é daqui a ~1 mês
insert into fixture select 'n', public.recurrence_create('card', 'Streaming', 44.90, extract(day from pg_temp.hoje() - 5)::int,
  pg_temp.hoje() - 5, null, null, pg_temp.fx('c'), pg_temp.fx('cat'));
select public.recurrence_materialize();
select public.card_scheduled_sync();
create temp table seg as
  select id, occurrence_date from public.card_scheduled_items where recurrence_id = pg_temp.fx('n') and status = 'scheduled'
   order by occurrence_date limit 1;
grant select on seg to public;
select is((select count(*) from public.debt_installments where recurrence_id = pg_temp.fx('n') and occurrence_date = pg_temp.hoje() - 5), 1::bigint,
  'S0 cenário: a cobrança de 5 dias atrás já virou parcela');

-- o preço sobe "desta em diante" a partir da 2ª cobrança
select lives_ok(format($q$select public.card_scheduled_from_here(%L, 'update', %L, 51.90, 'Streaming', %L)$q$,
  (select id from seg), (select occurrence_date from seg), pg_temp.fx('cat')), 'S1 mudar o valor desta em diante');

select is((select end_date from public.recurrences where id = pg_temp.fx('n')), pg_temp.hoje() - 5,
  'S2 a regra antiga termina na última cobrança dela (5 dias atrás), não na véspera da próxima');
select is(pg_temp.vigentes('Streaming'), 1::bigint, 'S3 só uma regra vigente: a nova');
select is((select coalesce(sum(r.total_monthly), 0) from public.recurrence_summary(pg_temp.fx('h')) r where r.grouping_level = 'target'), 51.90::numeric,
  'S4 o total mensal do cartão conta só o valor novo (não 44,90 + 51,90)');
select is((select face from public.debt_installments where recurrence_id = pg_temp.fx('n') and occurrence_date = pg_temp.hoje() - 5), 44.90::numeric,
  'S5 a cobrança antiga continua como estava');

select * from finish();
rollback;
