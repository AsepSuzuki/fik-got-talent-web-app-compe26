# One-day competition build plan

Start with the [working ZIP](setup.md). Account mode already saves onboarding
and serves one ZIP per Jakarta day. The schedule below proposes eight hours
to close gaps against the [PRD](prd.md). Each hour ends with a check.

| Hour | Work | Exit check |
|---|---|---|
| 1 | Run the [local checks](setup.md#local-verification) and VM walkthrough. Measure snapshot transfer and warm start. | Target under 25 MB and under 3 seconds to a writable prompt. Test unzip, strings and base64 in the guest. If a tool is missing, defer its builder. |
| 2 | Exercise registration, onboarding and submission on a test project. | Two users get distinct archives. Refresh preserves the answer. Cross-account submission fails. |
| 3 | Extend generation and scoring beyond a single ZIP. Persist the full daily plan with a unique slot per user, date and index. | Check all nine time and level combinations against PRD §9. Concurrent opens return the same set. A new Jakarta day gets a new set. |
| 4 | Add difficulty settings and the offline OSINT chain from the [spec](challenge_spec.md). | Solve one forensics and one OSINT task from clean snapshots. Reset restores files and keeps progress. |
| 5 | Add one NIM request per new set for Indonesian stories and hints. Validate output and keep canned copy ready. | Timeout and malformed output both produce playable files. Reopening skips generation. |
| 6 | Connect wrong answers to the helper with three hint levels and a daily limit. | A wrong answer gets guidance without revealing the flag. Only server validation marks a solve. |
| 7 | Add encoded logs, then binary strings if time permits. Check keyboard focus and terminal resize. | Solve every enabled type in the browser. Hide unfinished types from rotation. |
| 8 | Freeze scope, run lint and production build, then rehearse on the demo origin. | Complete the hosted smoke test in [setup](setup.md#hosted-smoke-test) and repeat the demo from a fresh account. |

## Cuts and fallback

Drop optional sign-in providers and animation first, then binary strings
and encoded logs. Preserve OSINT for the PRD demo. If generation fails,
use canned copy. If hosted services fail, show local ZIP practice and
identify account progress and live AI as unavailable.

## Demo script

1. Register, choose a level and time budget, then open the daily list.
2. Open the ZIP and extract both layers. Submit a deliberately wrong answer.
3. Request one hint, explain the next command and submit the recovered flag.
4. Return to the list, refresh to show persistence, then follow the OSINT references.

Today only the ZIP path is playable. Rehearse steps 3 and 4 with live
hints and OSINT once their checks pass.
