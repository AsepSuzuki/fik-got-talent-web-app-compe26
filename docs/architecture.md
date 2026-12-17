# Architecture

Stack, boundaries, and the parts that are still guesses. Read `prd.md` first.

## 1. Constraints that shape everything

| Constraint | Effect |
|---|---|
| ~1 day of build time | One deploy target, one runtime, no custom infra. Cut P2, then the OSINT builder. |
| Terminal is client-side only (D2) | v86 + a static image is the only runtime path. No server terminal, no fallback. |
| Supabase free tier | Postgres/RLS for data, Edge Functions for anything secret, Storage for big static assets. |
| Vercel Hobby | Non-commercial only. Next.js App Router on the default Node runtime; Edge Functions are Supabase's, not Vercel's. |
| 4 CTF builders must be deterministic | Challenge files are generated in code. The LLM only writes prose. |

## 2. Components

```
┌──────────────────────────── browser ────────────────────────────┐
│  Next.js client (TUI)                                            │
│   ├─ onboarding / challenge list / submit / guided hints          │
│   ├─ xterm.js  ── stdin/stdout ──▶  v86 (WASM x86, 32-bit)        │
│   │                                   └─ boot from snapshot,      │
│   │                                      challenge files attached │
│   └─ supabase-js (anon key, user JWT, RLS enforced)               │
└───────────────┬──────────────────────────────┬───────────────────┘
                │ HTTPS + JWT                  │ GET static assets
                ▼                              ▼
┌───────────────────────────┐        ┌──────────────────────────┐
│ Supabase                  │        │ Static hosting            │
│  ├ Auth                   │        │  v86 wasm/bios            │
│  ├ Postgres + RLS         │        │  Buildroot image          │
│  │   profiles             │        │  snapshot                 │
│  │   user_challenges      │        │ (public Storage bucket,    │
│  │   attempts             │        │  or public/ in dev)       │
│  │   hint_logs            │        └──────────────────────────┘
│  │   activity_daily (P2)  │
│  └ challenge_secrets  ◀── no client policy, service role only
│                           │
│  Edge Functions (Deno)    │        ┌──────────────────────────┐
│   ├ generate-challenges ──┼───────▶│ NVIDIA NIM               │
│   ├ submit-flag           │        │  OpenAI-compatible API   │
│   └ ai-helper ────────────┼───────▶│  key = Edge secret only  │
└───────────────────────────┘        └──────────────────────────┘
```

Three runtimes only: **browser**, **Supabase**, **NIM**. No custom server, no queue, no cron.

## 3. Client

- **Next.js App Router + TypeScript + Tailwind.** All UI is client-rendered; the
  terminal component must never be server-rendered (`ssr: false` dynamic import), and
  v86 only ever loads in a `useEffect`-style client boundary.
- Next 16 has breaking changes vs. older versions. Before writing route handlers,
  server actions, or config, read the local guides in
  `node_modules/next/dist/docs/` — do not code from memory.
- **TUI look** is CSS + a terminal font; xterm.js handles the terminal area only.
  Animations are CSS transforms/opacity. Draggable elements are pointer events — no
  animation library needed.
- Data access uses `supabase-js` with the anon key and the user's JWT, so RLS applies.
  Server-side reads (if any) use `@supabase/ssr`. Never the service role key in the client.

## 4. v86 boot path

Target sequence for one challenge:

1. User opens a challenge → client already has (or fetches) the challenge payload from
   `generate-challenges`: `{ id, type, title, story, files[], status, source }`.
2. Load static assets once per session: `v86.wasm`, `seabios.bin`, `vgabios.bin`,
   the Buildroot image, and a **pre-baked snapshot** (`initial_state`).
3. Instantiate v86 with the snapshot as the initial state (skips cold boot), attach
   xterm.js as the screen and serial console.
4. Inject the challenge files into the guest and `cd` to the challenge directory, then
   show a styled prompt.
5. On solve, dispose the emulator and repeat 3–4 for the next challenge → guarantees a
   clean state per challenge (FR-04).

**Two open mechanisms, both to be settled in the hour-1 smoke test:**

- **File injection.** Preferred: v86's host filesystem sharing (virtio-9p) mounted inside
  the guest, writing files from a JS payload. Fallback: build a tiny FAT/ext2 image in
  the browser from the payload and hot-attach it as a second drive. Verify which works
  against the v86 version actually shipped — do not assume the API surface.
- **Snapshot format.** `save_state()` output is an `ArrayBuffer` that can be used as
  `initial_state`. Verify it restores reliably for the chosen image, and that the image
  hash and snapshot are versioned together (a stale snapshot against a new image is a
  silent boot hang).

**Networking inside the guest is disabled.** No virtual NIC, no DNS. A challenge can't
exfiltrate anything or fetch a remote payload; only the files we attach exist.

**Failure handling (client-side only, per D2):** if boot fails or stalls, show a TUI-style
error with a retry, and keep the challenge text/hints readable outside the terminal so a
failed VM doesn't take the whole demo with it.

## 5. Edge Functions

The daily_set transaction reserves a user/day before inference. Concurrent
requests receive HTTP 202 and poll. After 15 seconds a stale reservation
can only be completed using fallback. A single commit writes the entire set
and its secrets. Existing ZIP rows keep their original IDs and scores.
The helper runs separately from daily generation.


All three require a valid user JWT. All three are the only place the service role key
or the NIM key exists.

### `generate-challenges`

Called on the first challenge view of the day. Idempotent.

```
POST {} → 200 {
  challenges: [{
    id, idx, type, difficulty, title, story, source, status,
    files: [{ path, encoding: "utf8"|"base64", content }]
  }]
}
```

Server steps: read profile → `for_date` in Asia/Jakarta → return existing set if present →
otherwise plan count/types (§9 of PRD) → one NIM call for all prose → Zod validate, fallback
to canned copy on failure → generate flags, store HMAC in `challenge_secrets` → build files →
insert `user_challenges` → return payload.

Concurrency: a unique constraint on `(user_id, for_date, idx)` makes a double-open (two
tabs) return the existing set instead of generating twice.

### `submit-flag`

```
POST { challenge_id, answer } → 200 { correct: boolean, solved_at? }
```

Trim the answer, compute HMAC-SHA256 with the server pepper, constant-time compare against
`challenge_secrets.flag_hash`, write `attempts`, and on success set `user_challenges.status`
= `solved`. Never returns the flag, never calls the LLM.

### `ai-helper`

`POST { challenge_id, reason, level: 1|2|3 } → 200 { message, source }`

The client classifies a rejected answer locally. Only a fixed reason category,
the challenge type and difficulty, the requested level and a written teaching cue
reach the model. The service verifies ownership and a failed attempt. The
`claim_hint` transaction locks the learner profile, enforces progression and
stores a fallback before inference. Duplicate requests reuse the saved response.
The provider has five seconds to answer and at most 12 new levels per user
per Jakarta day are eligible for inference.

## 6. AI integration (NVIDIA NIM)

- OpenAI-compatible endpoint; call it with `fetch` from the Edge Function. Base URL,
  model ID, and key come from function secrets/env, never hardcoded.
- **Pin the model ID in an env var** so a swap is a one-line change during the build.
- Ask for JSON only, validate with Zod, and treat any parse or shape failure as "use
  canned copy" (FR-09). NIM output shape varies by model — the fallback is on the hot
  path, not an edge case.
- Timeout budget: 8 s soft cap → fall back to canned copy and generate anyway. Log the
  real latency during the hour-1 test; the 5–15 s estimate in the PRD is unmeasured.
- One call per user per day for generation. Helper calls: max 3 hint levels and a hard
  per-user daily cap.

## 7. Trust boundaries

| Where | Holds | Exposure |
|---|---|---|
| Browser | Supabase anon key (public by design), user JWT, **the challenge payload including the file that contains the flag**, and the whole guest memory | A user can read the flag in devtools or by dumping guest memory. **Accepted, documented risk.** |
| Postgres | Profiles, challenges, attempts, hints; flag hashes in `challenge_secrets` | RLS on every user table; `challenge_secrets` has no policy for `anon`/`authenticated`. |
| Edge Function | Service role key, NIM key, flag pepper | Only reachable with a valid user JWT. |
| Guest VM | The challenge files | No network, no root, thrown away after each challenge. |

**What the hash check actually protects:** that a user cannot mark a challenge solved
without producing the flag string — scoring integrity and demo honesty. It does **not**
hide the flag from a determined user, and that is fine: the flag is the prize of a puzzle,
not a secret. Don't pretend otherwise in the write-up.

## 8. Performance budget

| Item | Target | Note |
|---|---|---|
| Static v86 payload (wasm, bios, image, snapshot) | < 25 MB total | Biggest risk. Measure the real image before adding tools. |
| Boot to usable prompt | < 3 s warm, < 8 s cold | Snapshot + `Cache-Control: immutable` + content hash in the filename. |
| `generate-challenges` (cold, incl. AI) | < 15 s, fallback at 8 s | Show TUI-styled generation feedback; never a spinner without text. |
| `submit-flag` | < 400 ms | Single hash + two writes. |
| `ai-helper` | < 6 s | Streaming is nice-to-have; skip it if it costs time. |

## 9. Decisions (ADR-style)

**ADR-1 — No ORM.** supabase-js + SQL migrations via the Supabase CLI. Prisma bypasses
RLS and is clumsy inside Edge Functions. Types via `supabase gen types`.

**ADR-2 — Lazy daily generation instead of cron.** Generated on first open of the day,
persisted, never regenerated. Removes scheduling entirely and guarantees a user's set
exists exactly when they need it.

**ADR-3 — v86 over CheerpX/WebVM.** License: BSD-2-Clause vs. a commercial license for
organizational/academic use. Cost: 32-bit, no multicore → minimal image.

**ADR-4 — Client-side terminal only, no server fallback (D2).** Accepted trade: v86
becomes a single point of failure for the demo; in exchange there is no second runtime,
no per-challenge server users, and no infra beyond Supabase.

**ADR-5 — Code builds challenges, AI writes prose.** Solvability is a property of the
code, not of a prompt.

**ADR-6 — Hash, not encryption, for flag storage.** An HMAC with a server-side pepper is
enough for equality checks and lets `submit-flag` stay fast and stateless.

## 10. Deployment

- Supabase project: tables + RLS + Edge Functions + `v86` public Storage bucket.
- Vercel Hobby: Next.js app, env vars = public Supabase URL/anon key only.
- Supabase function secrets: NIM key, NIM base URL, NIM model, flag pepper, service role
  (injected by the platform).
- Static assets are content-hashed; a new image or snapshot is a new filename, never an
  in-place overwrite.

## 11. Open implementation questions

1. Which file-injection mechanism works with the shipped v86 build (§4).
2. Snapshot reliability and size for the chosen image.
3. Which NIM model gives usable JSON at acceptable latency (measure in hour 1).
4. Whether the guest image can afford `unzip`/`strings`/`base64` plus `busybox`, or
   whether the builders must avoid some of them.
5. Final answer to PRD open question #3 (minutes per challenge) — only measurable once
   something runs.
