import { V86 } from "v86";
import { gunzipSync } from "node:zlib";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { POST } from "../app/api/challenges/1/submit/route.ts";

const timeout = setTimeout(() => {
  console.error("Timed out waiting for the guest");
  process.exit(1);
}, 30000);
const vm = new V86({
  wasm_path: "public/v86/v86.wasm",
  initial_state: {
    buffer: Uint8Array.from(gunzipSync(readFileSync(process.argv[2] ?? "public/v86/student.gz")))
      .buffer,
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
for (const name of ["README.txt", "soal.zip"])
  await vm.create_file("/" + name, readFileSync("public/challenges/1/" + name));
await vm.run();
vm.serial0_send(
  "id; test ! -d lapis-1 && cp /mnt/* . && unzip soal.zip && unzip lapis-1/arsip.zip && cat lapis-2/jawaban.txt; echo DONE\n",
);
await finished;
await vm.destroy();
clearTimeout(timeout);
assert.match(output, /uid=1000\(student\)/);
const flag = output.match(/FLAG\{[^}]+\}/)?.[0];
assert.ok(flag, output);

async function check(answer, status, correct) {
  const response = await POST(new Request("http://localhost/api/challenges/1/submit", {
    method: "POST",
    body: JSON.stringify({ answer }),
  }));
  assert.equal(response.status, status);
  assert.deepEqual(await response.json(), { correct });
}
await check(" ", 400, false);
await check(flag.toLowerCase(), 200, false);
await check("FLAG{wrong}", 200, false);
await check(" " + flag + " ", 200, true);
console.log("Student shell, nested ZIP and flag validation passed.");
