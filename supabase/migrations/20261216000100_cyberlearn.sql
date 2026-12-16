-- profiles ---------------------------------------------------------------
create table public.profiles (
  id              uuid primary key references auth.users (id) on delete cascade,
  display_name    text,
  difficulty      text check (difficulty in ('beginner','intermediate','experienced')),
  category        text not null default 'ctf' check (category in ('ctf')),
  minutes_per_day int  check (minutes_per_day in (5,10,15)),
  onboarded_at    timestamptz,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

-- created for every new auth user; nulls until onboarding completes
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, new.raw_user_meta_data ->> 'display_name');
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- user_challenges --------------------------------------------------------
create table public.user_challenges (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles (id) on delete cascade,
  for_date    date not null,                    -- Asia/Jakarta calendar date
  idx         int  not null check (idx between 0 and 4),
  type        text not null check (type in
                ('nested_zip','encoded_log','binary_strings','osint_doc')),
  difficulty  text not null check (difficulty in
                ('beginner','intermediate','experienced')),
  plan        jsonb not null,                   -- builder parameters, see CHALLENGE_SPEC.md
  flavor      jsonb not null,                   -- {title, story, hints[3], source:'ai'|'fallback'}
  status      text not null default 'pending' check (status in ('pending','solved')),
  solved_at   timestamptz,
  created_at  timestamptz not null default now(),
  unique (user_id, for_date, idx)
);

-- challenge_secrets ------------------------------------------------------
-- Server-only. Never granted to anon/authenticated. See §5.
create table public.challenge_secrets (
  user_challenge_id uuid primary key
    references public.user_challenges (id) on delete cascade,
  seed        bytea not null,          -- 16 random bytes, drives flag + file layout
  flag_hash   text  not null,          -- hex hmac-sha256(pepper, normalized flag)
  created_at  timestamptz not null default now()
);

-- attempts ---------------------------------------------------------------
create table public.attempts (
  id                bigint generated always as identity primary key,
  user_challenge_id uuid not null
    references public.user_challenges (id) on delete cascade,
  user_id           uuid not null references public.profiles (id) on delete cascade,
  submitted         text not null check (length(submitted) <= 256),
  is_correct        boolean not null,
  created_at        timestamptz not null default now()
);

-- hint_logs --------------------------------------------------------------
create table public.hint_logs (
  id                bigint generated always as identity primary key,
  user_challenge_id uuid not null
    references public.user_challenges (id) on delete cascade,
  user_id           uuid not null references public.profiles (id) on delete cascade,
  help_level        int  not null check (help_level between 1 and 3),
  question          text,
  response          text not null,
  created_at        timestamptz not null default now()
);

-- activity_daily (P2) ----------------------------------------------------
create table public.activity_daily (
  user_id           uuid not null references public.profiles (id) on delete cascade,
  day               date not null,
  minutes           int  not null default 0,
  challenges_solved int  not null default 0,
  primary key (user_id, day)
);

alter table public.profiles          enable row level security;
alter table public.user_challenges   enable row level security;
alter table public.challenge_secrets enable row level security;
alter table public.attempts          enable row level security;
alter table public.hint_logs         enable row level security;
alter table public.activity_daily    enable row level security;

-- profiles: own row only ------------------------------------------------
create policy profiles_select_own on public.profiles
  for select to authenticated using (id = (select auth.uid()));

create policy profiles_insert_own on public.profiles
  for insert to authenticated with check (id = (select auth.uid()));

create policy profiles_update_own on public.profiles
  for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- user_challenges: read own, never write --------------------------------
create policy uc_select_own on public.user_challenges
  for select to authenticated using (user_id = (select auth.uid()));

-- attempts: read own ----------------------------------------------------
create policy attempts_select_own on public.attempts
  for select to authenticated using (user_id = (select auth.uid()));

-- hint_logs: read own ---------------------------------------------------
create policy hints_select_own on public.hint_logs
  for select to authenticated using (user_id = (select auth.uid()));

-- activity_daily: read own ----------------------------------------------
create policy activity_select_own on public.activity_daily
  for select to authenticated using (user_id = (select auth.uid()));

-- challenge_secrets: intentionally no policy. RLS with zero policies =
-- deny all for anon/authenticated; service_role bypasses RLS.

revoke all on public.challenge_secrets from anon, authenticated;

insert into public.profiles (id, display_name)
select id, raw_user_meta_data ->> 'display_name' from auth.users
on conflict (id) do nothing;

alter table public.profiles add constraint onboarding_complete check (
  onboarded_at is null or (difficulty is not null and minutes_per_day is not null)
);
revoke all on public.profiles, public.user_challenges, public.attempts,
  public.challenge_secrets, public.hint_logs, public.activity_daily from public, anon, authenticated;
grant select on public.profiles, public.user_challenges, public.attempts,
  public.hint_logs, public.activity_daily to authenticated;
grant update(display_name, difficulty, category, minutes_per_day, onboarded_at, updated_at)
  on public.profiles to authenticated;
grant select on public.profiles, public.challenge_secrets, public.user_challenges to service_role;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
create index attempts_history on public.attempts(user_id, user_challenge_id, created_at);
create index hint_history on public.hint_logs(user_id, user_challenge_id, created_at);

-- Only the JWT-verifying Edge Functions may call these transactions.
create function public.issue_zip(p_user uuid, p_seed bytea, p_hash text, p_flavor jsonb)
returns table(id uuid, status text, flavor jsonb, seed bytea)
language plpgsql security definer set search_path = '' as $$
declare
  today date := (now() at time zone 'Asia/Jakarta')::date;
  level text;
  issued uuid;
begin
  select difficulty into level from public.profiles
    where profiles.id = p_user and onboarded_at is not null;
  if level is null then raise exception 'onboarding_required'; end if;
  insert into public.user_challenges(user_id, for_date, idx, type, difficulty, plan, flavor)
    values (p_user, today, 0, 'nested_zip', level, '{"depth":2}', p_flavor)
    on conflict (user_id, for_date, idx) do nothing
    returning user_challenges.id into issued;
  if issued is not null then
    insert into public.challenge_secrets(user_challenge_id, seed, flag_hash)
      values (issued, p_seed, p_hash);
  end if;
  return query select c.id, c.status, c.flavor, s.seed
    from public.user_challenges c join public.challenge_secrets s on s.user_challenge_id=c.id
    where c.user_id=p_user and c.for_date=today and c.idx=0;
end $$;

create function public.record_zip_attempt(p_user uuid, p_challenge uuid, p_correct boolean)
returns timestamptz language plpgsql security definer set search_path = '' as $$
declare
  solved timestamptz;
  day_key date;
begin
  select solved_at, for_date into strict solved, day_key from public.user_challenges
    where id=p_challenge and user_id=p_user and type='nested_zip' for update;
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
revoke execute on function public.issue_zip(uuid,bytea,text,jsonb),
  public.record_zip_attempt(uuid,uuid,boolean) from public, anon, authenticated;
grant execute on function public.issue_zip(uuid,bytea,text,jsonb),
  public.record_zip_attempt(uuid,uuid,boolean) to service_role;
