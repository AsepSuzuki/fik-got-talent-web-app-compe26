import { V86 } from "v86";
import { gzipSync } from "node:zlib";
import { writeFileSync } from "node:fs";
import { createHash } from "node:crypto";

async function kernel() {
  if (process.argv[2]) return Bun.file(process.argv[2]).arrayBuffer();
  const response = await fetch("https://i.copy.sh/buildroot-bzimage68.bin");
  if (!response.ok) throw Error("Kernel download failed: " + response.status);
  return response.arrayBuffer();
}
const image = await kernel();
if (
  createHash("sha256").update(new Uint8Array(image)).digest("hex") !==
  "507a759c70ab7a490a233be454d0b5b88bc667956a410b531cb4edc091e2eb1c"
) throw Error("Unexpected Buildroot kernel checksum");

const asset = (name) => ({ url: "public/v86/" + name + ".bin" });
const vm = new V86({
  wasm_path: "public/v86/v86.wasm",
  bios: asset("seabios"),
  vga_bios: asset("vgabios"),
  bzimage: { buffer: image },
  cmdline: "console=ttyS0 quiet",
  memory_size: 64 << 20,
  filesystem: {},
  autostart: true,
  disable_keyboard: true,
  disable_mouse: true,
  disable_speaker: true,
});

let log = "";
vm.add_listener("serial0-output-byte", (b) => {
  log += String.fromCharCode(b);
});
async function wait(marker) {
  for (let i = 0; i < 200; i++) {
    if (log.endsWith(marker)) {
      console.log(log);
      log = "";
      return;
    }
    await Bun.sleep(50);
  }
  throw Error(log);
}
await wait("~% ");
vm.serial0_send(`echo 'student:x:1000:1000:Student:/home/student:/bin/sh' >> /etc/passwd
mkdir -p /home/student/soal
chown -R 1000:1000 /home/student
echo 'exec su student' > /etc/profile
cd /home/student/soal
export PS1='student@cyberlearn:\\w$ '
exec su student
`);

await wait("student@cyberlearn:~/soal$ ");
await vm.stop();
writeFileSync(
  process.argv[3] ?? "public/v86/student.gz",
  gzipSync(new Uint8Array(await vm.save_state())),
);
await vm.destroy();
