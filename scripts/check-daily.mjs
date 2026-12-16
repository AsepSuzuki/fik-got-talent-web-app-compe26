import { V86 } from "v86";
import { gunzipSync } from "node:zlib";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { mock } from "bun:test";
import * as z from "zod";
import * as zip from "fflate";
mock.module("npm:zod@4.6.7", () => z);
mock.module("npm:fflate@0.8.4", () => zip);
const { materialize, createItems } =
  await import("../supabase/functions/_shared/daily.mjs");
const { flagFor } = await import("../supabase/functions/_shared/zip.mjs");
for (const level of ["beginner", "intermediate", "experienced"]) {
  const items = [];
  while (items.length < 4) {
    const batch = await createItems(
      {
        day: "2026-12-17",
        level,
        minutes: 15,
        rows: [],
        history: items.slice(-1),
      },
      "test",
      () => null,
    );
    items.push(...batch.items);
  }
  assert.equal(new Set(items.slice(0, 4).map(item => item.type)).size, 4);
  for (const item of items.slice(0, 4)) {
    if (process.argv[2] && !item.type.includes(process.argv[2])) continue;
    const { files, type } = materialize(item, "test");
    const solutions = {
      nested_zip:
        "unzip *.zip; cd lapis-1; " +
        Array.from(
          { length: item.plan.steps - 1 },
          (_, i) => "unzip lanjut.zip; cd lapis-" + (i + 2) + "; ",
        ).join("") +
        "cat jawaban.txt",
      binary_strings: "strings *.bin",
      osint_doc:
        'mkdir records; for f in record-*; do mv "$f" "records/${f#record-}"; done; cat records/*.txt',
      encoded_log:
        "tail -1 *.log | cut -d ' ' -f2 | base64 -d" +
        (level === "beginner" ? "" : " | base64 -d") +
        (level === "experienced" ? " | xxd -r -p" : ""),
    };
    const timeout = setTimeout(() => {
      console.error(
        "Timed out waiting for the guest",
        type,
        output.slice(-300),
      );
      process.exit(1);
    }, 90000);
    const vm = new V86({
      wasm_path: "public/v86/v86.wasm",
      initial_state: {
        buffer: Uint8Array.from(
          gunzipSync(readFileSync("public/v86/student.gz")),
        ).buffer,
      },
      memory_size: 64 << 20,
      filesystem: {},
      autostart: false,
      disable_keyboard: true,
      disable_mouse: true,
      disable_speaker: true,
    });
    let output = "";
    const finished = new Promise((resolve) => {
      vm.add_listener("serial0-output-byte", (byte) => {
        output += String.fromCharCode(byte);
        if (output.includes("\r\nDONE\r\n")) resolve();
      });
    });
    await new Promise((r) => vm.add_listener("emulator-ready", r));
    for (const f of files)
      await vm.create_file(
        "/" + f.path.replace("records/", "record-"),
        Uint8Array.fromBase64(f.content),
      );
    await vm.run();
    vm.serial0_send(
      "id; test ! -d lapis-1 && cp /mnt/* . && " +
        solutions[type] +
        "; echo; echo DONE\n",
    );
    await finished;
    await vm.destroy();
    clearTimeout(timeout);
    assert.match(output, /uid=1000\(student\)/);
    assert.ok(output.includes(flagFor("test", item.seed)), output);
    console.log(type, level, "passed");
  }
}
