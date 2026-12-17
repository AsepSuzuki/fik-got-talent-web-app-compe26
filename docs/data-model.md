# Data model

Six tables in `public`, RLS on all of them, plus one trigger on `auth.users`.
This is the reference for the migrations — the migrations themselves are the code.

## 1. Access matrix

| Table | Client (`authenticated`) | Edge Function (`service_role`) |
|---|---|---|
| `profiles` | select/insert/update **own row** | full |
| `user_challenges` | **select own only** | full (insert on generation, update on solve) |
| `attempts` | select own | full |
| `hint_logs` | select own | full |
| `activity_daily` (P2) | select own | full |
| `challenge_secrets` | **no policy — deny all** | full |

The client never writes challenge state. Solving goes through `submit-flag`, which
is the only path that can set `status = 'solved'`. That keeps the invariant
"a solved row implies a correct flag was submitted" true by construction rather
than by client goodwill.

## 2. Values

```
difficulty      = 'beginner' | 'intermediate' | 'experienced'
category        = 'ctf'                      -- 'web' reserved, never persisted in MVP
minutes_per_day = 5 | 10 | 15
challenge_type  = 'nested_zip' | 'encoded_log' | 'binary_strings' | 'osint_doc'
status          = 'pending' | 'solved'
```

Stored as `text` + `check`, not Postgres enums — one less migration when a value is
added during the build.

## 3. DDL

```sql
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
  plan        jsonb not null,                   -- builder parameters, see challenge_spec.md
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
```

`user_id` is denormalized onto `attempts` and `hint_logs` on purpose: it lets the RLS
policy be a single-column comparison instead of a join to `user_challenges` on every
read.

## 4. RLS

```sql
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
```

`(select auth.uid())` instead of bare `auth.uid()` — Postgres can cache the
subquery once per statement instead of re-evaluating per row. Worth keeping on
`user_challenges` even at small scale.

Also revoke default grants, so a missing policy fails closed for the anon role:

```sql
revoke all on public.challenge_secrets from anon, authenticated;
```

## 5. Flag handling

The PRD says "store the hash, flag never leaves the VM". Storing *only* a hash is not
enough, because the same challenge must be re-deliverable on a second page load — the
file inside the VM has to contain a flag identical to the one whose hash we stored. So:

**The flag is derived, not stored.**

```
flag      = "flag{" + base32(hmac_sha256(pepper, seed))[:20] + "}"     -- format TBC
flag_hash = hex(hmac_sha256(pepper, normalize(flag)))
```

- `seed` is 16 random bytes, generated once per challenge, stored in `challenge_secrets`.
  It is server-only, because seed + pepper reconstructs the flag.
- The same `seed` seeds the builders' randomness, so the whole challenge (file names,
  decoy strings, zip layout) is **byte-reproducible** on every load. A user who wrote
  down the file listing yesterday sees the same thing today.
- No plaintext flag is stored anywhere; `submit-flag` recomputes and compares hashes.
- Pepper rotation would invalidate old hashes. The pepper is a build-time constant for
  the MVP; a `hash_algo` / pepper-version column is deliberately omitted.

`normalize()` = `trim()` only. Case-sensitive, no whitespace collapsing — otherwise
"correct by accident" starts happening.

**Residual risk:** the payload still travels to the browser, so a determined user can read
the flag in devtools. Accepted (see `architecture.md` §7). The hash check protects scoring,
not secrecy.

## 6. Idempotency and concurrency

- `unique (user_id, for_date, idx)` is the generation lock. Two tabs opening at once:
  the loser of the race gets a unique violation, then re-selects and returns the winner's
  set. Never generate twice for a date.
- Insert order in `generate-challenges`: `user_challenges` → `challenge_secrets`, in one
  transaction. A challenge without a secret can't be checked; a secret without a challenge
  is orphaned. The FK + transaction keeps both.
- `submit-flag` on an already-solved challenge returns `{ correct: true }` without writing
  another attempt (or writes it, flagged — decide in code; simplest is to short-circuit).
- `for_date` is computed once, server-side: `(now() at time zone 'Asia/Jakarta')::date`.
  Never sent by the client.

## 7. Indexes and access patterns

| Pattern | Query | Index |
|---|---|---|
| Today's set | `where user_id = $1 and for_date = $2 order by idx` | `unique (user_id, for_date, idx)` covers it |
| Flag lookup | `where user_challenge_id = $1` | PK on `challenge_secrets` |
| Attempt history (P2) | `where user_challenge_id = $1 order by created_at desc` | `attempts (user_challenge_id, created_at desc)` |
| Hint history | `where user_challenge_id = $1 order by created_at` | `hint_logs (user_challenge_id, created_at)` |
| Daily cap on helper | `where user_id = $1 and created_at > $2` | `hint_logs (user_id, created_at desc)` |

```sql
create index attempts_by_challenge on public.attempts (user_challenge_id, created_at desc);
create index hints_by_challenge   on public.hint_logs (user_challenge_id, created_at);
create index hints_by_user_day    on public.hint_logs (user_id, created_at desc);
```

## 8. Wiring

- Migrations via Supabase CLI, one file per concern:
  `supabase/migrations/<timestamp>_init_profiles.sql`, `_challenges.sql`, `_attempts.sql`,
  `_rls.sql`.
- Types: `supabase gen types typescript --local > lib/database.types.ts`. Regenerate after
  every migration; the app imports the generated `Database` type and nothing hand-written.
- Storage: one public bucket `v86` for wasm/bios/image/snapshot. Public read is fine — they
  are static assets with no user data. Upload paths are content-hashed.

## 9. Deviations from the PRD, and why

| PRD | Here | Why |
|---|---|---|
| `challenge_secrets` = flag hash only | `seed` + `flag_hash` | A hash alone can't rebuild the same challenge on a repeat load. The seed makes it reproducible without storing plaintext. |
| `plan` (jsonb) | kept, plus builders seeded from `seed` | The plan says *what* to build; the seed makes *how* it's built deterministic. |
| `activity_daily` P2 | used by /akun | Solves are recorded once. Study time uses 15-second intervals deduplicated by last_slot. |

## 10. Open questions

1. Flag format settled as `FLAG{...}`. See [challenge spec](challenge_spec.md).
2. Whether to keep a `hints_used` counter on `user_challenges` or derive it from
   `hint_logs` (derive; one less column to keep in sync).
3. Whether `attempts.submitted` should store the raw guess or a hash. Raw is simpler and
   RLS-protected; hashing it would make debugging a false negative impossible. Keep raw,
   cap at 256 chars.
