# PRD — Platform Belajar Cyber Security untuk Pemula (MVP)

**Status:** draft, pre-build
**Canonical source:** `PRD___Platform_Belajar_Cyber_Security_untuk_Pemula__MVP_.pdf` (v0.2, 16 Des 2026)
**Owner:** diaz — PIC per task TBD
**Build window:** ~1 working day, demo 2 days after kickoff

> This markdown file is the editable source of truth going forward. The PDF is frozen
> and kept only as the historical record. Product/UI copy ships in Bahasa Indonesia;
> these docs are written in English for precision.

---

## 0. Locked decisions

Decisions made after v0.2 was written. These override anything in the PDF.

| # | Decision | Consequence |
|---|---|---|
| D1 | **LLM provider = NVIDIA NIM** (OpenAI-compatible endpoint), model ID pinned in an env var | Resolves open question #1. Key lives only in Edge Function secrets. Zod fallback (FR-09) is mandatory, not optional. |
| D2 | **Terminal is client-side only** (v86 in browser). No server-hosted terminal, ever, including as a fallback | Removes the "friend's server" plan B from the PDF. v86 is now the single point of failure; hour-1 smoke test is the gate. |
| D3 | **v0.2 is canonical**; the older 15 Dec PDF is discarded | — |
| D4 | No ORM. supabase-js + SQL migrations (see ADR-1 in `architecture.md`) | — |

---

## 1. Problem

Freshmen are interested in cyber security but don't know the basics and don't feel
confident enough to try. Signal: last year only three people signed up, despite
initial interest. Opening a terminal for the first time is itself a barrier. Theory-only
learning is boring; beginners need hands-on practice.

**Evidence caveat:** the interest data comes from one conversation with Farid (PPM
mentor, three groups), not the whole cohort. State this honestly when presenting — do
not present it as validated demand.

## 2. Goals

- One safe place for beginners to experiment and build cyber skills from zero.
- Personalized challenges: level, category, and daily study time come from onboarding;
  a fresh set is generated every day.
- Hands-on practice with **zero installation** — a Linux terminal in the browser.
- A TUI aesthetic that feels intentional, not AI-template-generated.

## 3. Non-goals (out of MVP)

- **Web exploitation category** — needs a live target site and a heavier isolated
  sandbox. Stays visible in onboarding as disabled "segera hadir".
- Leaderboard, competitions, any social feature.
- Full stats dashboard (P2, see FR-11).
- Native mobile app.
- Server-side terminal. Locked out by D2.

## 4. Target user

**Primary persona:** a freshman in IT or a related major who is curious about cyber
security, has no experience, lacks confidence, and has never used a Linux terminal.

Needs: start from zero without feeling stupid; short challenges that fit their daily
time budget; an explanation when wrong, not just "salah"; no VM or tool installs.

## 5. Core flow

1. Register or log in.
2. Duolingo-style onboarding: (a) level — beginner / intermediate / experienced,
   (b) category — CTF (web exploit shown disabled), (c) daily study time — 5 / 10 / 15 min.
3. On the **first visit each day**, the system plans a challenge set from the profile:
   level → difficulty, study time → count (max 5), category → challenge types.
   NVIDIA writes fictional settings and prose. Hints are handwritten.
4. User opens a challenge. A Linux terminal appears in the page with that challenge's
   files and tools.
5. User hunts the flag with commands like `ls`, `unzip`, `strings`, `base64 -d`, then submits.
6. If wrong, the user may ask the AI helper "kenapa jawaban saya salah?". The helper
   gives graduated hints and never reveals the flag.
7. If correct, the challenge is marked solved and the next one can be opened. A new set
   appears the next day.

## 6. Functional requirements

Priority: **P0** = required (this is the Plan B scope), **P1** = important, **P2** = only if time.

### P0 — core

| ID | Requirement |
|---|---|
| FR-01 | **Auth**: register and login via Supabase Auth. Email required; Google/GitHub optional. |
| FR-02 | **Onboarding**: level, category (CTF active, web exploit disabled), minutes per day (5/10/15). Stored on the user profile. |
| FR-03 | **Challenge planner**: code derives the plan from onboarding data. Count = minutes ÷ estimated minutes per challenge, clamped 1–5 (see §9). One AI call writes story, names, and decoy descriptions for **all** of the day's challenges. |
| FR-04 | **Browser terminal**: Linux x86 in the client via v86 + xterm.js on a minimal Buildroot image. Every challenge starts from a clean snapshot, challenge files written into the VM, no `sudo`, no root. |
| FR-05 | **Flag validation**: server compares a hash. **AI is never involved.** |
| FR-06 | **Future AI helper (separate provider, currently mocked)**: explains why an answer is wrong, graduated hints, never leaks the flag. |
| FR-10 | **Daily set**: generated on the user's first open of that day (Asia/Jakarta) and persisted. No cron job; never regenerated once created. |

### P1 — important

| ID | Requirement |
|---|---|
| FR-07 | **Four CTF types**: nested zip, encoded log, binary + strings, OSINT document. Difficulty drives each builder's parameters (depth, decoy count, encoding layers). |
| FR-08 | **TUI interface**: terminal-styled, animated, draggable interactive elements. Built after core works, but must ship. |
| FR-09 | **Fallback copy**: canned story and hints per challenge type, used when the AI call fails or is too slow. A challenge must always be solvable without AI. |

### P2 — only if time

| ID | Requirement |
|---|---|
| FR-11 | **Activity stats**: challenges solved, study time, streak, on a dashboard. |

## 7. Non-functional requirements

- **Security:** no root or sudo in the guest; every challenge starts from a clean state;
  the flag is never a discrete API field and never reaches the AI; the flag exists only
  inside the challenge file in the VM, its hash lives server-side.
- **Performance:** challenge generation must feel fast. Budget: one AI call for the whole
  day, 5–15 s (measure it), file generation < 1 s. Results are persisted, never regenerated.
- **Usability:** a beginner with no terminal experience can solve the first challenge
  without human help.
- **Compatibility:** modern desktop browsers. Mobile is out of scope.
- **Cost:** Supabase free tier, Vercel Hobby (non-commercial only — needs Pro if this
  becomes commercial), AI calls rate-limited per user.

## 8. Architecture and data model

Summaries live in [`architecture.md`](./architecture.md) and
[`data_model.md`](./data_model.md). Stack: Next.js (App Router, TypeScript, Tailwind),
xterm.js + v86, Supabase (Auth, Postgres + RLS, Edge Functions, Storage), NVIDIA NIM,
Vercel.

## 9. Challenge generation rules

**Count per day** = `minutes_per_day ÷ estimated minutes per challenge`, clamped to 1–5.
Estimates: beginner 2.5, intermediate 5, experienced 7 (must be validated by real playtesting).

| Level | 5 min | 10 min | 15 min |
|---|---|---|---|
| Beginner | 2 | 4 | 5 |
| Intermediate | 1 | 2 | 3 |
| Experienced | 1 | 1 | 2 |

**Level also drives each builder's parameters:**

| Builder | Beginner | Intermediate | Experienced |
|---|---|---|---|
| Nested zip (depth / decoys) | 1 / 0–1 | 2 / 2–3 | 3–4 / 4–5 |
| Encoded log (encoding layers) | 1 (base64) | 2 | 3 (mixed) |
| Binary + strings (decoy strings) | 0–2 | 3–6 | 7–10 |
| OSINT document (hint chain) | 1 | 2 | 3 |

Category selects the builder pool. For CTF all four rotate, never repeating the same
type twice in a row. Exact file layout, flag format, and hint ladders:
[`challenge_spec.md`](./challenge_spec.md).

## 10. Key design decisions

1. **The flag never enters the AI helper prompt.** Prompt tuning alone can't prevent
   leakage; the helper simply isn't given the flag, and answer checking is code.
2. **Code builds the challenge, AI writes the prose.** The plan and files come from four
   TypeScript builders, so every challenge is solvable by construction. One AI call
   writes title, story, names and decoy text for all of the day's
   challenges; validated with Zod, canned copy on failure.
3. **v86, not CheerpX/WebVM.** v86 is BSD-2-Clause; the WebVM fork's README says
   organizational use, academic included, needs a CheerpX license (verify at source).
   v86 is 32-bit only with no multicore, so the image must be minimal.
4. **No ORM.** Prisma bypasses RLS and is awkward in Edge Functions.

## 11. Risks and mitigations

| Risk | Mitigation |
|---|---|
| v86 doesn't work in the target browser — **now fatal, no fallback** | Hour-1 smoke test: boot from the real snapshot, then `ls`, `unzip`, `strings`, `base64 -d`, read a file. If it fails, the scope changes that hour, not on demo day. |
| Linux image too large / slow to load | Minimal Buildroot, pre-baked snapshot instead of cold boot, browser cache, TUI-styled boot progress. Test image size before adopting `exiftool` (needs Perl). |
| Terminal licensing | v86 (BSD-2-Clause). CheerpX only with a verified license. |
| AI generation slow or unreliable | One call per day for all challenges, persisted, canned fallback (FR-09), pinned model, Zod validation, daily per-user cap. |
| Unsolvable / broken challenge | Files are produced by code builders, not by AI. |
| Helper leaks the answer | Helper never receives the flag; hints are graduated and level-capped. |
| "Experienced" feels too easy | Acknowledge as future work (steganography, real binaries). |
| One day of build time | Strict P0 order; stats cut first, then OSINT builder. |
| API cost / rate limits | Per-user rate limit on generation and helper; daily caps. |

## 12. Success criteria and demo

Judges are expected to score: web, features, function and usefulness, delivery.

MVP is successful if:

- A new user can register, onboard, and receive challenges in one flow with no errors.
- At least one OSINT challenge and one forensics challenge can be solved through the
  browser terminal.
- A wrong answer triggers a helper explanation that does not leak the flag.

**Demo script:** onboarding → daily set generated → open terminal, find flag → answer
wrong → ask helper → answer right. Look at the judges, not the slides.

## 13. Open questions

| # | Question | Status |
|---|---|---|
| 1 | LLM provider, model, cost, limits | **Resolved — NVIDIA NIM (D1).** Model ID still to be pinned after the hour-1 latency test. |
| 2 | v86 image size, boot time, `exiftool` feasibility | Open — hour-1 gate. |
| 3 | Estimated minutes per challenge (2.5 / 5 / 7) | Open — needs real playtesting, blocked until a build exists. |
| 4 | Task assignment (PIC) | Open. |
| 5 | Product name | Open. |
| 6 | Why an experienced-level challenge calls only basic commands | Accepted as a known limitation; see §11. |
