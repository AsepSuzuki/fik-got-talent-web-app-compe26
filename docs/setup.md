# Cyberlearn setup

## Local practice

Use Bun 1.4.5 from the repository root. Leave both Supabase variables unset.

```sh
bun install
bun --bun run dev
```

Open [the practice ZIP](http://localhost:3000/soal/1). If Turbopack cannot bind its worker port, run `bun --bun run dev --webpack`. Follow the [solve walkthrough](challenge_spec.md#solve-and-reset) and confirm reset restores the files.

Keep `libv86.js`, `v86.wasm`, `seabios.bin`, `vgabios.bin`, `student.gz` and `LICENSE` together in `public/v86/`. The local fixture needs `public/challenges/1/README.txt` and `soal.zip`. For a blank terminal, check the browser network panel for missing assets and run `bun scripts/check.mjs` to isolate snapshot or fixture failures. See [rebuild instructions](challenge_spec.md#rebuild-and-verify).

## Account mode

The app supports one nested ZIP per account per Jakarta day. Difficulty and study
time are saved for the future planner. The current archive has two layers for
every level. AI and hint generation are disabled.

## Local verification

Run `bun install` and `bun test scripts/backend.test.mjs scripts/edge.test.mjs`.
The tests use embedded Postgres with simulated Auth roles and a stub HTTP
transport for the Edge handlers. They do not contact a hosted project.

With both public environment variables absent, the app runs the original
local demo. Local solves are separate from account progress.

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
The mock submission route cannot write account progress.
