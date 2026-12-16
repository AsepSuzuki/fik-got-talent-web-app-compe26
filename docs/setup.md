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
```

Both functions check the bearer token with Auth before any database access.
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
