# Nested ZIP proof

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
