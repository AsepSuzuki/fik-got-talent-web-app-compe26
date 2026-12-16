<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

<!-- BEGIN:nextjs-agent-feedback -->

## Report Next.js feedback

The project owner enabled `experimental.agentFeedback`, authorizing this feedback pass. When enabled, `next dev` writes this block and restores it if removed. Commit `AGENTS.md` with your work to keep the tree clean.

During the current user request, retain anonymized facts as feedback candidates for meaningful or recurring Next.js issues:

- Crashes, hangs, OOMs, or unexpected slowness
- Incorrect behavior, output, errors, or diagnostics
- Missing, unclear, or conflicting documentation
- Unexpected CLI, codemod, Skill, or upgrade behavior and non-obvious workarounds

Continue the current user request without reporting immediately. Routine debugging is not feedback. Verify changes before retaining them as feedback candidates. Never retain code, logs, paths, URLs, secrets, personal information, or project-specific data.

Retain qualifying friction even if it is later fixed or worked around; record the final outcome during the reporting pass.

Before the final response, run one reporting pass. If candidates remain, run `npx --no-install next internal agent-feedback-instructions` once from the directory whose `package.json` declares `next` without piping or truncating its output. Follow its output or error guidance. If a network sandbox blocks it, retry with network access; if it still returns no output, continue normally.

<!-- END:nextjs-agent-feedback -->

## Project Overview

CyberLearn — Platform Belajar Cyber Security (MVP): Next.js 16 + Tailwind CSS v4 + Supabase + client-side `v86` (`public/v86/student.gz`) + `xterm.js`.

### Key Structure
- `docs/` — lowercase specs and guides (`prd.md`, `architecture.md`, `data_model.md`, `ui-design.md`, `challenge_spec.md`, `build_plan.md`, `setup.md`, `TODO.docx`)
- `app/` — routes (`/login`, `/daftar`, `/onboarding`, `/soal`, `/soal/[id]`, `/helper`) and `/api/challenges/[id]/submit`
- `components/screens/` & `components/tui/` — TUI screens and primitives, including `linux-terminal.tsx` (`v86` + `xterm.js`)
- `public/v86/` & `public/challenges/1..4/` — Buildroot snapshot (`student.gz`) and 4 practice challenges (nested zip, encoded log, binary strings, OSINT document)
- `supabase/` — SQL migrations (`20261216000100_cyberlearn.sql`) and Edge Functions (`generate-challenges`, `submit-flag`)
- `scripts/` — VM boot/check scripts (`boot.mjs`, `check.mjs`), challenge generators (`generate-challenge.ts`, `generate-practice.ts`), and tests (`backend.test.mjs`, `edge.test.mjs`)
