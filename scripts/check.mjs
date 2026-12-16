import { V86 } from "v86";
import { gunzipSync } from "node:zlib";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { POST } from "../app/api/challenges/[id]/submit/route.ts";

import { CHALLENGES } from "../lib/mock.ts";
const solutions = {
  1: "unzip soal.zip && unzip lapis-1/arsip.zip && cat lapis-2/jawaban.txt",
  2: "base64 -d 01.log; base64 -d 02.log | xxd -r -p; xxd -r -p 03.log | base64 -d | base64 -d",
  3: "strings audio.bin",
  4: "cat buletin.txt; grep R-08 ralat.txt; grep P31 agenda.txt",
};
for (const { id, files } of CHALLENGES) {
  const timeout = setTimeout(() => {
    console.error("Timed out waiting for the guest");
    process.exit(1);
  }, 30000);
  const vm = new V86({
    wasm_path: "public/v86/v86.wasm",
    initial_state: {
      buffer: Uint8Array.from(
        gunzipSync(readFileSync(process.argv[2] ?? "public/v86/student.gz")),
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
  for (const name of files)
    await vm.create_file(
      "/" + name,
      readFileSync("public/challenges/" + id + "/" + name),
    );
  await vm.run();
  vm.serial0_send(
    "id; test ! -d lapis-1 && cp /mnt/* . && " +
      solutions[id] +
      "; echo DONE\n",
  );
  await finished;
  await vm.destroy();
  clearTimeout(timeout);
  assert.match(output, /uid=1000\(student\)/);
  let flag = output.match(/FLAG\{[^}]+\}/)?.[0];
  if (id === "2") {
    assert.match(output, /Kanal 01 aktif/);
    assert.match(output, /Kanal 02 aktif/);
  }
  if (id === "3") {
    const records = output.match(/FLAG\{[^}]+\}/g);
    assert.equal(records?.length, 7, output);
    flag = output.match(/SENJA 47 FINAL (FLAG\{[^}]+\})/)?.[1];
    for (const record of records)
      if (record !== flag) await check(record, 200, false);
  }
  if (id === "4") {
    assert.match(output, /ralat R-08/);
    assert.match(output, /Penutupan .*P31/);
    const match = output.match(
      /P31 +\| BERLAKU \| (\w+) +\| (\w+) +\| (\d+)\.(\d+)/,
    );
    assert.ok(match, output);
    flag = `FLAG{${match[1].toLowerCase()}_${match[2].toLowerCase()}_${match[3]}${match[4]}}`;
  }
  assert.ok(flag, output);

  async function check(answer, status, correct) {
    const response = await POST(
      new Request(`http://localhost/api/challenges/${id}/submit`, {
        method: "POST",
        body: JSON.stringify({ answer }),
      }),
      { params: Promise.resolve({ id }) },
    );
    assert.equal(response.status, status);
    assert.deepEqual(await response.json(), { correct });
  }
  await check(" ", 400, false);
  await check(flag.toLowerCase(), 200, false);
  await check("FLAG{wrong}", 200, false);
  await check(" " + flag + " ", 200, true);
  console.log("Challenge", id, "passed");
}
