# Daily challenge blueprint v1

The server freezes the Jakarta day, onboarding difficulty, daily count, slot,
type, step count and decoy count. It sends only gameplay constraints, random
variation and recent fictional titles/themes to NVIDIA. The response contains
one entry per idx with title, theme, organization, character, location, label,
story and decoy. Each entry passes strict Zod validation. The label becomes
a restricted basename. The identity fields appear in the case documents.
The backend adds the objective and generates all structural clues and answers.

Persist plan and flavor together with a private seed and HMAC digest. Restore
the same files from these fields on every open. Keep the legacy ZIP renderer
for pre-v1 rows. All files travel as base64. Only the OSINT builder creates
a records directory. The terminal handles that directory without evaluating
generated text. Handwritten hint ladders live in lib/challenges.ts.

## Builders

Use the [PRD difficulty table](prd.md#9-challenge-generation-rules) for counts.
Keep README.txt and all inputs under the student working directory. Generate
one valid answer per task. Decoys must never match the flag format. Keep
paths fixed and relative. Use Indonesian learner copy throughout.

| Builder | Files and solve condition |
|---|---|
| Nested ZIP | Extend the shipped layout to the chosen depth. Each layer points to the next archive. Only the last contains jawaban.txt. |
| Encoded log | In the themed .log file, mark one payload with a case ID from README.txt. Decode base64, then any additional layers in the order printed in the log header. Use repeated base64 at level two and include hexadecimal at level three. |
| Binary + strings | Embed one printable flag among unrelated strings in the themed .bin file. Recover it with `strings`. The file is inert data. |
| OSINT document | Follow one to three references from brief.txt through fictional records in records/. Match document IDs and dates to reach the answer offline. |

### Proposed hint ladder

Reveal one step per request. Keep flags, raw answers and file contents out
of model prompts. Use these hints when the helper is unavailable.

| Task | Orient | Tool | Next action |
|---|---|---|---|
| ZIP | Baca petunjuk awal. | Gunakan unzip. | Masuk ke folder hasil ekstraksi dan cari arsip berikutnya. |
| Log | Cari ID kasus. | Coba base64 -d. | Ikuti urutan dekode di kepala log. |
| Binary | Cari teks yang terbaca. | Coba strings. | Saring baris yang memuat FLAG. |
| OSINT | Mulai dari brief.txt. | Baca catatan dengan cat. | Cocokkan ID dan tanggal sebelum mengikuti rujukan. |

Before enabling a builder, solve its minimum and maximum difficulty in a
fresh guest. Verify a second open yields the same answer, a decoy fails,
and the last hint leaves the final extraction to the learner.

## Fixtures

The retired fixed challenges and their answer checker live under scripts/fixtures
for regression testing only. Run bun scripts/check-daily.mjs for the current builders.
