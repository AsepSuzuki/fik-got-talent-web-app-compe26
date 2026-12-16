# Challenge specification

## Shipped nested ZIP

Run `bun install` and `bun --bun run dev`, then open `/soal/1`. The checked-in
snapshot already contains Linux. No kernel download or account is needed to play.
If Turbopack cannot bind its worker port, use `bun --bun run dev --webpack`.

## Solve and reset

The unprivileged student shell starts in `/home/student/soal`. The browser
copies the two files from the guest's 9p mount into this writable directory.

```sh
cat README.txt
unzip soal.zip
cd lapis-1
cat petunjuk.txt
unzip arsip.zip
cat lapis-2/jawaban.txt
```

Submit the last line. The server trims outer whitespace and checks a
case-sensitive SHA-256 digest. The archive is public and the completion
marker lives in localStorage. Both are suitable for local practice only.
Reset Terminal discards guest changes and preserves completion.

## Rebuild and verify

Run these from the repository root with Bun.

- `bun scripts/generate-challenge.ts` regenerates the ZIP. If changing the answer,
  update the expected digest in the submission route too.
- `bun scripts/check.mjs` restores the shipped snapshot, checks the user,
  extracts both archives, and tests the submission handler against the recovered
  flag, wrong case, a wrong answer and blank input.
- `bun scripts/boot.mjs` rebuilds the snapshot using the checksum-verified
  Buildroot 6.8 image from i.copy.sh. For an offline trial, pass a local
  kernel path and an alternate output path as the first and second arguments.
  Pass that output path to `bun scripts/check.mjs` to verify it.

Keep the locked v86 package, browser runtime, WASM and snapshot together.
When upgrading, copy libv86.js and v86.wasm from the package build directory
and its LICENSE into public/v86, then rebuild and verify the snapshot.
The BIOS files come from the copy/v86 project's bios directory.

## Account scoring

Account mode uses the same two layers at every level. The Edge Function
reuses the stored seed for the user's Jakarta day. The flag is `FLAG{...}`
with the first 20 lowercase hex digits of HMAC-SHA256 over `zip:` plus the
hex seed, keyed by `FLAG_PEPPER`. The local fixture has a fixed text payload.

Submit a challenge UUID and a nonblank answer of at most 256 characters.
The server checks ownership, trims outer whitespace, compares the keyed
digest in constant time and records the result. A different account's ID
returns 404. Resetting the guest never changes the stored solve.

## Planned builders

Use the [PRD difficulty table](prd.md#9-challenge-generation-rules) for counts.
Keep README.txt and all inputs under the student working directory. Generate
one valid answer per task. Decoys must never match the flag format. Keep
paths fixed and relative. Use Indonesian learner copy throughout.

| Builder | Files and solve condition |
|---|---|
| Nested ZIP | Extend the shipped layout to the chosen depth. Each layer points to the next archive. Only the last contains jawaban.txt. |
| Encoded log | In events.log, mark one payload with a case ID from README.txt. Decode base64, then any additional layers in the order printed in the log header. Use repeated base64 at level two and include reversed text at level three. |
| Binary + strings | Embed one printable flag among unrelated strings in sample.bin. Recover it with `strings`. The file is inert data. |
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

## Practice set

Routes 2–4 are fixed practice tasks. They share the daily challenge's Linux
snapshot but each loads a separate file manifest. In connected mode they require
a signed-in, onboarded user. Their completion is browser-local, scoped by user
and challenge, and does not count toward Supabase daily activity.

- **02 — Pesan Terakhir Arunika.** Decode the first Base64 log to find the
  second log's decoding order. The second log gives the third order. Each
  layer wraps the entire previous message.
- **03 — Rekaman yang Disetujui.** Read the studio note and extract printable
  strings from a synthetic, non-executable binary. Only one record matches
  session, track and approval status. Six other codes are invalid.
- **04 — Ralat Festival Ombak.** Follow the bulletin's correction number to a
  program ID, then identify the current schedule entry. Assemble the answer
  using the README format. All entities are fictional and no network is needed.

Run `bun scripts/generate-practice.ts` to rebuild the practice files and
server answer hashes. Run `bun scripts/check.mjs` to restore a fresh VM for
each of the four challenges and verify the solution against the route handler.
