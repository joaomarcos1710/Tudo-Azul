-- Migration 152: assinatura de cartão alterada "desta em diante" deixa de aparecer em dobro em Recorrentes.
--
-- Caso do dono (02/12/2026): a Netflix subiu de 44,90 para 51,90 a partir de 27/12. public.card_scheduled_from_here
-- encerrava a regra antiga na VÉSPERA da ocorrência escolhida (26/12), embora a última cobrança dela tenha sido 27/11.
-- De 28/11 a 26/12 a antiga continuava "vigente" sem nada a cobrar: aparecia como ativa ao lado da nova em Recorrentes,
-- e os totais mensais do banco (recurrence_summary, recurrence_overview, recurrence_nature_summary, que filtram
-- end_date >= hoje) contavam as duas.
--
-- O que muda: a regra antiga passa a terminar na data da última ocorrência que ficou (v_prev, que a função já calculava:
-- agendada, cancelada ou já convertida em parcela). Enquanto essa última cobrança não chega, a regra segue vigente, como
-- deve; depois dela vai para "Já terminaram". Nenhuma cobrança muda: depois de v_prev a regra antiga já não tinha
-- ocorrência. Mesma assinatura, SECURITY DEFINER e grants (create or replace preserva); 00_audit não muda.
-- Dados: em 02/12/2026 não havia outra assinatura nesse estado em produção (a Netflix antiga foi excluída pelo dono).
-- Teste: 149_card_subscription_change_ends_at_last (falha sem esta migration); o 90 (ED25, ED28, ED29) passa à regra nova.

create or replace function public.card_scheduled_from_here(
  p_item uuid, p_action text, p_charge_date date default null, p_amount numeric default null,
  p_description text default null, p_category uuid default null
) returns integer language plpgsql security definer set search_path = '' as $$
declare
  s public.card_scheduled_items%rowtype; r public.recurrences%rowtype; v_d public.debts%rowtype;
  v_prev date; v_n integer;
begin
  if p_action is null or p_action not in ('end', 'update') then
    raise exception 'ação inválida: use end ou update' using errcode = '22023';
  end if;
  s := private.card_scheduled_item_lock(p_item);
  r := private.recurrence_lock(s.recurrence_id);
  if r.kind <> 'card' then
    raise exception 'só vale para assinatura de cartão' using errcode = '22023';
  end if;
  v_d := private.debt_lock(s.debt_id);

  -- a ocorrência anterior da regra (já gerada, agendada, cancelada ou convertida)
  select max(x.d) into v_prev from (
    select i.occurrence_date as d from public.card_scheduled_items i
     where i.recurrence_id = r.id and i.occurrence_date < s.occurrence_date
    union all
    select p.occurrence_date from public.debt_installments p
     where p.recurrence_id = r.id and p.occurrence_date < s.occurrence_date
  ) x;

  if p_action = 'update' then
    perform private.card_scheduled_check(s.household_id, v_d, p_charge_date, p_amount, p_description, p_category);
    if v_prev is not null and p_charge_date <= v_prev then
      raise exception 'a data nova precisa ser depois da cobrança anterior (%)', v_prev using errcode = '22023';
    end if;
  end if;

  -- esta e as próximas, ainda agendadas, saem (as já convertidas em parcela ficam)
  delete from public.card_scheduled_items
   where recurrence_id = r.id and status = 'scheduled' and occurrence_date >= s.occurrence_date;
  get diagnostics v_n = row_count;

  if v_prev is null then
    -- nada antes desta: a regra inteira deixa de existir (o que já foi parcela, não há)
    perform set_config('app.card_edit', 'on', true);
    delete from public.recurrences where id = r.id;
    perform set_config('app.card_edit', 'off', true);
  else
    -- termina na última ocorrência que ficou (não na véspera desta): sem isso a regra antiga seguia "vigente" até a
    -- véspera da próxima, sem nada a cobrar, e entrava junto com a nova nos totais e na lista de Recorrentes
    update public.recurrences set end_date = v_prev where id = r.id;
  end if;

  if p_action = 'update' then
    perform public.recurrence_create_classified(
      'card', btrim(p_description), round(p_amount, 2),
      case when r.freq_unit = 'month' then extract(day from p_charge_date)::int else null end,
      p_charge_date, null, null, r.debt_id, p_category, r.end_date, r.freq_unit, r.freq_every,
      r.person_id, r.is_shared_expense);
    perform public.card_scheduled_sync();
  end if;
  return v_n;
end $$;
