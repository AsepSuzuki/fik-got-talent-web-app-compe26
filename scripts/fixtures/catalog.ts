export type Challenge = {
  files: string[];
  commands?: [string, string][];
  id: string;
  index: string;
  title: string;
  meta: string;
  footer: string;
  headerMeta: string;
  story: string;
};

export const CHALLENGES: Challenge[] = [
  {
    id: "1",
    index: "01",
    files: ["README.txt", "soal.zip"],
    title: "Arsip yang Terkunci Berlapis",
    meta: "CTF zip bersarang, pemula, ls lalu unzip",
    footer: "buka terminal, cari file, temukan flag",
    headerMeta: "zip bersarang, pemula",
    story:
      "Sebuah arsip lama ditemukan di server latihan. Di dalamnya ada petunjuk menuju flag. Buka lapis demi lapis, jangan buru-buru.",
  },
  {
    id: "2",
    index: "02",
    title: "Pesan Terakhir Arunika",
    meta: "Log terenkode · Base64 dan heksadesimal",
    footer: "buka tiga log, ikuti urutan sandinya",
    headerMeta: "log terenkode, latihan",
    story:
      "Stasiun radio Arunika menerima tiga log sebelum siaran terputus. Baca README.txt, lalu buka log pertama. Setiap pesan menjelaskan cara membuka log berikutnya.",
    files: ["README.txt", "01.log", "02.log", "03.log"],
    commands: [
      ["ls", "lihat isi folder"],
      ["cat file", "baca panduan"],
      ["base64 -d", "buka Base64"],
      ["xxd -r -p", "ubah hex ke teks"],
      ["a | b", "kirim hasil a ke b"],
    ],
  },
  {
    id: "3",
    index: "03",
    title: "Rekaman yang Disetujui",
    meta: "Forensik biner · strings dan grep",
    footer: "bedakan kode final dari enam pengecoh",
    headerMeta: "forensik biner, latihan",
    story:
      "Sebuah studio menyimpan beberapa versi rekaman dalam audio.bin. Hanya satu yang disetujui. Baca catatan di README.txt dan cocokkan sesi, nomor trek, serta status rekaman.",
    files: ["README.txt", "audio.bin"],
    commands: [
      ["ls", "lihat isi folder"],
      ["cat file", "baca catatan"],
      ["strings f", "ambil teks dari biner"],
      ["grep kata", "pilih baris yang cocok"],
      ["a | b", "kirim hasil a ke b"],
    ],
  },
  {
    id: "4",
    index: "04",
    title: "Ralat Festival Ombak",
    meta: "OSINT dokumen · penelusuran sumber",
    footer: "telusuri buletin, ralat, dan agenda",
    headerMeta: "OSINT dokumen, latihan",
    story:
      "Hujan mengubah jadwal penutupan Festival Ombak. Temukan nama acara, lokasi, dan jam mulai yang berlaku. Baca README.txt untuk format flag. Semua sumber tersedia di terminal.",
    files: ["README.txt", "buletin.txt", "ralat.txt", "agenda.txt"],
    commands: [
      ["ls", "lihat isi arsip"],
      ["cat file", "baca dokumen"],
      ["grep x f", "cari teks x di file f"],
      ["*.txt", "semua dokumen teks"],
    ],
  },
];
