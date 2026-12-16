alter table public.user_challenges drop constraint user_challenges_idx_check,
 add constraint user_challenges_idx_check check (idx between 0 and 8);
alter table public.daily_generation add column bonus_rounds int not null default 0
 check (bonus_rounds between 0 and 2);

-- Serialize bonus claims on the same row used by daily_set. The last UUID
-- identifies the set the learner finished, so replaying a click is harmless.
create function public.play_set(p_user uuid,p_owner uuid,p_after uuid default null,
 p_items jsonb default null,p_metrics jsonb default null,p_day date default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 d date:=coalesce(p_day,(now() at time zone 'Asia/Jakarta')::date);
 g public.daily_generation;
 claimed boolean:=false;
 result jsonb;
begin
 select * into g from public.daily_generation where user_id=p_user and day=d for update;
 if g.completed and g.bonus_rounds<2 and p_after is not null and p_items is null
 and p_after=(select id from public.user_challenges where user_id=p_user and for_date=d order by idx desc limit 1)
 and not exists(select 1 from public.user_challenges where user_id=p_user and for_date=d and status<>'solved') then
   update public.daily_generation set completed=false,owner=p_owner,started=now(),bonus_rounds=bonus_rounds+1
    where user_id=p_user and day=d returning * into g;
   claimed:=true;
 end if;
 if g.bonus_rounds>0 and p_items is not null and jsonb_array_length(p_items)<>2 then
   raise exception 'invalid_bonus_size';
 end if;
 result:=public.daily_set(p_user,p_owner,p_items,p_metrics,d);
 return result||jsonb_build_object('bonusRounds',coalesce(g.bonus_rounds,0),
   'fresh',claimed or coalesce((result->>'fresh')::boolean,false));
end $$;
revoke execute on function public.play_set(uuid,uuid,uuid,jsonb,jsonb,date) from public,anon,authenticated;
grant execute on function public.play_set(uuid,uuid,uuid,jsonb,jsonb,date) to service_role;
