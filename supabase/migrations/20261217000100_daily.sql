create table public.daily_generation (
 user_id uuid references public.profiles on delete cascade,
 day date not null, owner uuid not null, started timestamptz not null default now(),
 difficulty text not null, minutes int not null, completed boolean not null default false,
 metrics jsonb, primary key(user_id, day)
);
alter table public.daily_generation enable row level security;
revoke all on public.daily_generation from public,anon,authenticated;

-- Claim before inference. An abandoned slot can only be completed using fallback.
create function public.daily_set(p_user uuid,p_owner uuid,p_items jsonb default null,p_metrics jsonb default null,p_day date default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 d date:=coalesce(p_day,(now() at time zone 'Asia/Jakarta')::date);
 g public.daily_generation;
 item jsonb;
 cid uuid;
 result jsonb;
 fresh boolean:=false;
begin
 if p_items is null then
   insert into public.daily_generation(user_id,day,owner,difficulty,minutes)
   select id,d,p_owner,difficulty,minutes_per_day from public.profiles where id=p_user and onboarded_at is not null
   on conflict do nothing;
   fresh:=found;
 end if;
 select * into g from public.daily_generation where user_id=p_user and day=d for update;
 if not found then raise exception 'onboarding_required'; end if;
 if not g.completed and p_items is not null and g.owner=p_owner then
   for item in select * from jsonb_array_elements(p_items) loop
     insert into public.user_challenges(user_id,for_date,idx,type,difficulty,plan,flavor)
     values(p_user,d,(item->>'idx')::int,item->>'type',g.difficulty,item->'plan',item->'flavor')
     returning id into cid;
     insert into public.challenge_secrets(user_challenge_id,seed,flag_hash)
     values(cid,decode(item->>'seed','hex'),item->>'hash');
   end loop;
   update public.daily_generation set completed=true,metrics=p_metrics where user_id=p_user and day=d;
   g.completed:=true;
 elsif not g.completed and g.owner<>p_owner then
   if g.started>now()-interval '15 seconds' then return '{"waiting":true}'; end if;
   update public.daily_generation set owner=p_owner,started=now() where user_id=p_user and day=d;
 end if;
 select jsonb_build_object('day',d,'ready',g.completed,'fresh',fresh,'level',g.difficulty,'minutes',g.minutes,
 'rows',coalesce(jsonb_agg(jsonb_build_object('id',c.id,'idx',c.idx,'type',c.type,'difficulty',c.difficulty,
 'plan',c.plan,'flavor',c.flavor,'status',c.status,'seed',encode(s.seed,'hex')) order by c.idx),'[]'::jsonb))
 into result from public.user_challenges c join public.challenge_secrets s on s.user_challenge_id=c.id
 where c.user_id=p_user and c.for_date=d;
 if not g.completed then
   result:=result||jsonb_build_object('history',coalesce((select jsonb_agg(jsonb_build_object('type',type,'title',flavor->>'title','theme',flavor->>'theme') order by for_date desc,idx desc)
     from public.user_challenges where user_id=p_user and for_date between d-7 and d-1),'[]'::jsonb));
 end if;
 return result;
end $$;
revoke execute on function public.daily_set(uuid,uuid,jsonb,jsonb,date) from public,anon,authenticated;
grant execute on function public.daily_set(uuid,uuid,jsonb,jsonb,date) to service_role;
create function public.record_attempt(p_user uuid, p_challenge uuid, p_correct boolean)
returns timestamptz language plpgsql security definer set search_path = '' as $$
declare
  solved timestamptz;
  day_key date;
begin
  select solved_at, for_date into strict solved, day_key from public.user_challenges
    where id=p_challenge and user_id=p_user for update;
  if solved is null then
    -- Do not persist answers, including a successful plaintext flag.
    insert into public.attempts(user_challenge_id, user_id, submitted, is_correct)
      values (p_challenge, p_user, '[redacted]', p_correct);
    if p_correct then
      solved := now();
      update public.user_challenges set status='solved', solved_at=solved where id=p_challenge;
      insert into public.activity_daily(user_id, day, challenges_solved) values(p_user, day_key, 1)
        on conflict(user_id, day) do update set challenges_solved=public.activity_daily.challenges_solved+1;
    end if;
  end if;
  return solved;
end $$;
revoke execute on function public.record_attempt(uuid,uuid,boolean) from public,anon,authenticated;
grant execute on function public.record_attempt(uuid,uuid,boolean) to service_role;
