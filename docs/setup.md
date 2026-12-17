# Sibermula setup

## Daily challenges

Run `bun install`. Both public Supabase variables below are required for live play.
Keep the versioned v86 runtime and student snapshot together under public/v86.
Deploy migrations before submit-flag and generate-challenges. Set NVIDIA_API_KEY
and NVIDIA_MODEL (tested with `nvidia/nemotron-3.5-bolt-e4b`) as Edge Function secrets. Never put these in the frontend.
Review daily_generation.metrics for provider status, model, validation errors,
latency and AI-generated item count. Missing credentials trigger fallback.

Run `bun test scripts/*.test.mjs`, `bun scripts/check-daily.mjs` (live builders
inside v86), and `bun scripts/check.mjs` (legacy fixtures only).

## Helper and account statistics

Apply migration `20261217000300_helper_stats.sql` after the daily and bonus migrations.
Deploy `ai-helper` before publishing the frontend. By default it uses the same
NVIDIA secrets as daily generation. For another OpenAI-compatible provider, set
`HELPER_API_URL` (full chat completions endpoint), `HELPER_API_KEY` and
`HELPER_MODEL` together as Edge Function secrets.

A wrong submission unlocks three hints below the flag form. The first 12 new
hint requests per learner per Jakarta day can call AI. Missing credentials,
provider errors and timeouts use the built-in guide. Each saved level is reused.

Open `/akun` from the challenge header. Solved counts include bonus challenges.
The streak counts consecutive days with at least one solve, giving the learner
until midnight Jakarta time to continue yesterday's streak. Study time is an
estimate in 15-second increments while a challenge has focus, pausing after
60 seconds of inactivity. Earlier study time cannot be reconstructed.

## Connect a Supabase project

Use a fresh project or check existing tables and triggers for name conflicts
before applying the migration. With a signed-in Supabase CLI, run from the repo root.

```sh
supabase link --project-ref YOUR_PROJECT_REF
supabase db push --dry-run
supabase db push
```

Set a persistent random 32-byte secret named `FLAG_PEPPER` in Edge Function
secrets. Generate it once, for example with `openssl rand -hex 32`. Keep the
value private. Changing it invalidates existing challenges. The functions also
use the runtime's SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY. No privileged
key belongs in Next.js or the browser.

```sh
supabase functions deploy generate-challenges
supabase functions deploy submit-flag
supabase functions deploy ai-helper
```

All three functions check the bearer token with Auth before any database access.
Keep that check in place when gateway JWT verification is disabled.

Enable email/password sign-in. Set the Auth site URL to the app origin and
allow the confirmation redirect to `/soal` on each app origin, including
`http://localhost:3000/soal` for local development.

In `.env.local`, set `NEXT_PUBLIC_SUPABASE_URL` to the project URL and
`NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` to its publishable key. Restart Next.js or rebuild after changing
these public variables.

```sh
bun --bun run dev --webpack
```

## Hosted smoke test

Register at `/daftar`, confirm email if required, and save onboarding settings.
Open the ZIP twice and verify it yields the same answer. Submit a wrong answer,
then solve it. Reopen the list and confirm completion after signing out and back
in. A second account should have its own archive and pending progress.
Check that a refresh does not create another daily generation row.
