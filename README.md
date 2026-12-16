# Platform Belajar Cyber Security untuk Pemula (MVP)

Beginner cyber-security learning platform: daily AI-personalized CTF challenges solved
inside a Linux terminal that runs in the browser (v86 + xterm.js).

Built for a competition MVP. See `docs/PRD.md` for scope and `docs/ARCHITECTURE.md` for
how it is put together.

## Docs

| File | Contents |
|---|---|
| [`docs/PRD.md`](./docs/PRD.md) | Problem, scope, FR-01…FR-11, success criteria. Canonical, supersedes the PDF. |
| [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md) | Stack, v86 boot path, Edge Function contracts, trust boundaries, performance budget, ADRs. |
| [`docs/DATA_MODEL.md`](./docs/DATA_MODEL.md) | Tables, DDL, RLS policies, flag derivation, idempotency. |
| [`docs/ui-design.md`](./docs/ui-design.md) | Design system extracted from Figma: tokens, type scale, components, screens, Tailwind mapping. |
| `docs/CHALLENGE_SPEC.md` | The four builders, VM file layout, flag format, hint ladder. *(next)* |
| `docs/BUILD_PLAN.md` | Hour-by-hour P0 order, acceptance checks, cut list, demo script. *(next)* |
| [`docs/TODO.docx`](./docs/TODO.docx) | Working checklist: docs, open decisions, hour-1 v86 gate, backend, builders, frontend, demo. |

## Stack

Next.js 16 (App Router, TypeScript, Tailwind 4) · xterm.js + v86 · Supabase (Auth,
Postgres + RLS, Edge Functions, Storage) · NVIDIA NIM · Vercel Hobby.

No ORM: supabase-js + SQL migrations, types generated with `supabase gen types`.

## Getting started

```bash
bun install
bun dev
```

The app is still the create-next-app skeleton; nothing is wired up yet.

## Conventions

- Product/UI copy is Bahasa Indonesia. Docs and code are English.
- This Next.js version differs from older releases — read the bundled guides in
  `node_modules/next/dist/docs/` before writing routes, actions, or config.
