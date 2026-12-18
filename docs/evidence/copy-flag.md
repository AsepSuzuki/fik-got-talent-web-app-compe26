# Copy-flag — Evidence

**Feature:** the challenge screen detects a complete `FLAG{...}` in the v86 terminal output and offers a one-click **Salin flag** button that copies it to the clipboard.
**Date:** 2026-12-17
**Browser:** Chromium (system) via Playwright-core, production build (`next build` + `next start`), clipboard permissions granted to the test context.

## What was implemented

| File | Change |
|---|---|
| `lib/challenges.ts` | `FLAG_PATTERN`, `findFlag(text)` (last complete match), `appendRollingBuffer(buffer, chunk, max=4096)`. |
| `lib/copy-text.ts` | `copyTextToClipboard(text)`: async Clipboard API with textarea + `execCommand` fallback; never throws. |
| `components/tui/linux-terminal.tsx` | Optional `onFlagDetected(flag \| null)` prop (stable callback). Every serial byte feeds a 4 KB rolling buffer; a new match is reported once. A fresh boot (including Reset Terminal) reports `null` first. Boot/file-injection flow unchanged. |
| `components/screens/challenge-detail-screen.tsx` | `detectedFlag`/`copied`/`copyError` state via a stable `useCallback`; **Salin flag** secondary button under the flag input (form only renders while unsolved, so the button hides on solve); success message `[OK] Flag tersalin — tempel di kolom flag (Ctrl+V)` auto-clears after 2.5s and focuses the input; failure message points to manual selection (`Ctrl+C`). Cheat sheet gained a `Ctrl+C` entry. |
| `scripts/flag-pattern.test.mjs` | 5 unit tests (see below). |

No backend, endpoint, or server-side validation changes. The flag is detected client-side from output the user already sees in their own terminal; the server still verifies by HMAC hash.

## Verification

### Unit tests

```text
$ bun test scripts/flag-pattern.test.mjs scripts/drag-offset.test.mjs
8 pass, 0 fail
```

Flag-pattern tests cover: complete flag found in output; incomplete/decoy shapes rejected (short hex, 21 hex, missing braces text); last match wins; flag split across chunks found via the rolling buffer; buffer cap drops old output.

### Browser test (real v86 terminal)

Because the real detail screen needs an authenticated Supabase session, a temporary harness route rendered the **same** `LinuxTerminal` + `copyTextToClipboard` with a fake challenge whose `README.txt` contains a known demo flag. The harness was deleted after the run; screenshots are in `docs/evidence/copy-flag/`.

Result: **8/8 checks passed**

| ID | Check | Result |
|---|---|---|
| COPY-01 | No copy button before the flag is printed | PASS |
| COPY-02 | After `cat README.txt` in the guest, the flag is detected | PASS — `FLAG{0123456789abcdef0123}` |
| COPY-03 | Clicking the button reports success | PASS |
| COPY-04 | `navigator.clipboard.readText()` equals the exact flag | PASS |
| COPY-04b | Ctrl+V pastes the exact flag into the input | PASS |
| COPY-06 | Reset Terminal clears detection and removes the button | PASS |
| — | No page errors | PASS |

### Static checks

```text
$ bun run lint   # passes
$ bun run build  # passes
```

## Screenshots

| File | Shows |
|---|---|
| `copy-flag/01-terminal-ready.png` | Guest booted, prompt ready, no flag yet |
| `copy-flag/02-flag-detected.png` | `cat README.txt` output with the flag; detected flag + Salin flag button |
| `copy-flag/03-after-copy-paste.png` | "tersalin" confirmation and the pasted flag in the input |

## Limitations / not covered

- COPY-05 (decoy false positives) is covered by unit tests, not by a live guest run.
- COPY-07 (clipboard denied) — the fallback path exists in `copyTextToClipboard`, but was not exercised in the browser; the failure copy in the UI instructs manual selection.
- COPY-08 (manual terminal selection with Ctrl+C) was not automated; the cheat-sheet entry documents it.
- COPY-09 (button hidden after solve) holds structurally: the whole form, including the button, unmounts when `done` is true.
- The live authenticated detail screen was not driven end-to-end (no test account); the harness used the identical terminal, detector, and clipboard helper.
