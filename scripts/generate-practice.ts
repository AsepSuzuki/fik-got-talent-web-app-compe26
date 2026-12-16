import { mkdirSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";

const flags = {
  2: "FLAG{tiga_lapis_satu_pesan}",
  3: "FLAG{rekaman_senja_47}",
  4: "FLAG{lentera_koral_1930}",
};
function write(id: keyof typeof flags, name: string, data: string | Buffer) {
  const dir = "scripts/fixtures/challenges/" + id;
  mkdirSync(dir, { recursive: true });
  writeFileSync(dir + "/" + name, data);
}
const base64 = (text: string) => Buffer.from(text).toString("base64") + "\n";
const hex = (text: string) => Buffer.from(text).toString("hex") + "\n";
write(
  2,
  "README.txt",
  `STASIUN ARUNIKA / PANDUAN OPERATOR
Buka 01.log dengan base64 -d 01.log. Ikuti urutan pesan.
Setiap lapisan membungkus seluruh isi berkas.
Untuk membaca hex, gunakan xxd -r -p nama_file.
Pipa | meneruskan hasil satu perintah ke perintah berikutnya.
`,
);
write(
  2,
  "01.log",
  base64(
    "18:00  Kanal 01 aktif.\n18:04  Buka 02.log: baca Base64, lalu hex.\n",
  ),
);
write(
  2,
  "02.log",
  base64(
    hex(
      "18:11  Kanal 02 aktif.\n18:15  Buka 03.log: baca hex, Base64, lalu Base64 lagi.\n",
    ),
  ),
);
write(
  2,
  "03.log",
  hex(
    base64(
      base64(
        "18:30  Penerima siap.\n18:31  PESAN " +
          flags[2] +
          "\n18:32  Kanal ditutup.\n",
      ),
    ),
  ),
);

write(
  3,
  "README.txt",
  `LAB AUDIO / CATATAN PEMULIHAN
Satu rekaman disetujui: sesi SENJA, trek 47, status FINAL.
Format rekaman: SESI TREK STATUS KODE
Gunakan strings audio.bin untuk membaca teks yang tersisa.
Cocokkan ketiga kolom sebelum mengirim kode.
`,
);
const records = [
  "SENJA 47 DRAF FLAG{mix_pertama}",
  "FAJAR 47 FINAL FLAG{gema_pagi}",
  "SENJA 74 FINAL FLAG{angka_terbalik}",
  "SENJA 47 FINAL " + flags[3],
  "SENJA 47 BATAL FLAG{take_lama}",
  "MALAM 47 FINAL FLAG{bulan_penuh}",
  "SENJA 41 FINAL FLAG{versi_lain}",
];
write(
  3,
  "audio.bin",
  Buffer.concat(
    records.flatMap((line, i) => [
      Buffer.from([0, 255, 4, i, 128, 0, 19, 2]),
      Buffer.from(line),
      Buffer.from([0, 254, 1]),
    ]),
  ),
);

write(
  4,
  "README.txt",
  `ARSIP TERBUKA / KOTA TELUK RONA
Semua dokumen dan tempat di sini fiktif. Tidak perlu internet.
Mulai dari buletin.txt. Ikuti rujukan sampai menemukan kode acara.
Gabungkan nama acara, lokasi, dan jam mulai dalam format
FLAG{acara_lokasi_hhmm}. Pakai huruf kecil dan jam 24 jam tanpa titik.
Contoh format: FLAG{musik_taman_0800}
`,
);
write(
  4,
  "buletin.txt",
  `WARTA TELUK RONA / EDISI 17
Pertunjukan penutup Festival Ombak dipindahkan karena hujan.
Jadwal cetak tidak berlaku. Lihat ralat R-08 di ralat.txt.
`,
);
write(
  4,
  "ralat.txt",
  `RALAT PANITIA
R-07 | Pembukaan | program P12
R-08 | Penutupan | program P31
R-09 | Lokakarya | program P13
Cari kode program di agenda.txt. Gunakan baris BERLAKU.
`,
);
write(
  4,
  "agenda.txt",
  `PROGRAM | STATUS  | ACARA   | TEMPAT | MULAI
P12     | BERLAKU | Perahu  | Koral  | 08.30
P31     | BATAL   | Lentera | Muara  | 18.00
P13     | BERLAKU | Kerang  | Muara  | 14.00
P31     | BERLAKU | Lentera | Koral  | 19.30
`,
);
const hashes = Object.fromEntries(
  Object.entries(flags).map(([id, flag]) => [
    id,
    createHash("sha256").update(flag).digest("hex"),
  ]),
);
writeFileSync(
  "scripts/fixtures/practice-hashes.json",
  JSON.stringify(hashes, null, 2) + "\n",
);
