import { zipSync, strToU8 } from "fflate";
import { writeFileSync } from "node:fs";
const options = { mtime: new Date(2000, 0, 1), level: 0 as const };
const inner = zipSync(
  {
    "lapis-2/jawaban.txt": strToU8(
      "Selamat! Kamu menemukan flag.\n\nFLAG{arsip_berlapis_berhasil}\n",
    ),
  },
  options,
);
writeFileSync(
  "scripts/fixtures/challenges/1/soal.zip",
  zipSync(
    {
      "lapis-1/petunjuk.txt": strToU8(
        "Bagus! Kamu berhasil membuka lapisan pertama.\nMasih ada satu arsip lagi di folder ini.\nBuka arsip tersebut untuk menemukan jawaban.\n",
      ),
      "lapis-1/arsip.zip": inner,
    },
    options,
  ),
);
