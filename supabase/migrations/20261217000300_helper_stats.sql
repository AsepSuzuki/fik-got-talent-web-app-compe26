-- Reserve one hint before calling the provider. Concurrent requests for the
-- same level reuse the stored text, even if the provider never responds.
alter table public.hint_logs add column source text not null default 'fallback'
  check (source in ('ai','fallback'));
grant select, update(response, source) on public.hint_logs to service_role;

create function public.claim_hint(p_user uuid, p_challenge uuid, p_level int,
  p_reason text, p_fallback text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  today date := (now() at time zone 'Asia/Jakarta')::date;
  previous public.hint_logs;
  log_id bigint;
  allowed boolean;
begin
  perform 1 from public.profiles where id=p_user for update;
  if p_level not between 1 and 3 or not exists (
    select 1 from public.user_challenges where id=p_challenge and user_id=p_user
      and for_date=today and status='pending'
  ) or not exists (
    select 1 from public.attempts where user_id=p_user and user_challenge_id=p_challenge and not is_correct
  ) then return null; end if;

  select * into previous from public.hint_logs
    where user_id=p_user and user_challenge_id=p_challenge order by help_level desc limit 1;
  if p_level <= previous.help_level then
    return (select jsonb_build_object('message',response,'source',source)
      from public.hint_logs where user_id=p_user and user_challenge_id=p_challenge
      and help_level=p_level limit 1);
  end if;
  if p_level <> coalesce(previous.help_level,0)+1 then return null; end if;

  select count(*) < 12 into allowed from public.hint_logs
    where user_id=p_user and created_at >= (today::timestamp at time zone 'Asia/Jakarta');
  insert into public.hint_logs(user_id,user_challenge_id,help_level,question,response)
    values(p_user,p_challenge,p_level,p_reason,p_fallback) returning id into log_id;
  return jsonb_build_object('id',log_id,'generate',allowed,'message',p_fallback,'source','fallback');
end $$;
revoke execute on function public.claim_hint(uuid,uuid,int,text,text) from public,anon,authenticated;
grant execute on function public.claim_hint(uuid,uuid,int,text,text) to service_role;

-- Count a maximum of one 15-second interval per learner and time slot.
alter table public.activity_daily
  add column partial_seconds int not null default 0 check (partial_seconds between 0 and 59),
  add column last_slot bigint;

create function public.study_tick(p_challenge uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  learner uuid := auth.uid();
  today date := (now() at time zone 'Asia/Jakarta')::date;
  slot bigint := floor(extract(epoch from now()) / 15);
begin
  if not exists (select 1 from public.user_challenges where id=p_challenge
    and user_id=learner and for_date=today) then return; end if;
  insert into public.activity_daily as a(user_id,day,partial_seconds,last_slot)
    values(learner,today,15,slot)
    on conflict(user_id,day) do update set
      minutes=a.minutes+(a.partial_seconds+15)/60,
      partial_seconds=(a.partial_seconds+15)%60,
      last_slot=slot
    where a.last_slot is null or a.last_slot<slot;
end $$;
revoke execute on function public.study_tick(uuid) from public,anon;
grant execute on function public.study_tick(uuid) to authenticated;

-- Aggregate inside Postgres so lifetime statistics have no client row limit.
create function public.account_stats() returns jsonb
language sql stable security invoker set search_path = '' as $$
  with calendar as (select (now() at time zone 'Asia/Jakarta')::date as today),
  activity as (
    select day, minutes*60+partial_seconds as seconds, challenges_solved as solved
    from public.activity_daily where user_id=auth.uid()
  ), wins as (
    select day, max(day) over () as latest, row_number() over (order by day desc) as n
    from activity where solved>0
  ), week as (
    select today-i as day, coalesce(seconds,0) as seconds, coalesce(solved,0) as solved
    from calendar cross join generate_series(0,6) i left join activity on day=today-i
  )
  select jsonb_build_object(
    'solved',coalesce((select sum(solved) from activity),0),
    'seconds',coalesce((select sum(seconds) from activity),0),
    'streak',(select count(*) from wins,calendar where latest>=today-1 and latest-day=n-1),
    'week',(select jsonb_agg(week order by day) from week),
    'types',(select jsonb_object_agg(type,total) from (
      select type,count(*) as total from public.user_challenges
      where user_id=auth.uid() and status='solved' group by type
    ) counts)
  );
$$;
revoke execute on function public.account_stats() from public,anon;
grant execute on function public.account_stats() to authenticated;
