import type { TerminalLine } from "@/components/tui/terminal-window";

export type Level = {
  id: "pemula" | "menengah" | "berpengalaman";
  title: string;
  description: string;
};

export const LEVELS: Level[] = [
  {
    id: "pemula",
    title: "Pemula",
    description: "Baru mulai belajar keamanan siber, dipandu perintah dasar",
  },
  {
    id: "menengah",
    title: "Menengah",
    description: "Sudah pernah memakai terminal, soal dua lapis",
  },
  {
    id: "berpengalaman",
    title: "Berpengalaman",
    description: "Sudah ikut CTF, pengecoh dan lapisan lebih banyak",
  },
];

export const STUDY_MINUTES = [5, 10, 15] as const;

/** Cheat-sheet that ships on the challenge screen. */
export const BASE_COMMANDS: [string, string][] = [
  ["ls", "lihat isi folder"],
  ["cd nama", "masuk folder"],
  ["cat file", "baca file"],
  ["unzip f", "buka arsip zip"],
  ["strings f", "cari teks di berkas"],
  ["base64 -d", "terjemahkan base64"],
];

export function progressKey(id: string, userId?: string) {
  return id === "1"
    ? "cyberlearn:zip:v1"
    : `cyberlearn:practice:v1:${userId ?? "guest"}:${id}`;
}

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

export function getChallenge(id: string): Challenge | undefined {
  return CHALLENGES.find((challenge) => challenge.id === id);
}

export type HelperTurn = {
  speaker: string;
  lines: string[];
};

export const HELPER_INTRO: HelperTurn[] = [
  {
    speaker: "kamu",
    lines: ["flag yang aku coba: FLAG{arsip_berlapis}"],
  },
  {
    speaker: "helper, petunjuk 1 dari 3",
    lines: [
      "Flag tidak diterima helper, jadi aku bantu dari deskripsi soal saja.",
      "Soal ini zip bersarang. Kamu sudah menemukan lapis-1/petunjuk.txt?",
    ],
  },
];

export const HELPER_HINTS: HelperTurn[][] = [
  [
    {
      speaker: "kamu",
      lines: ["sudah. isinya: masih ada satu lapis lagi."],
    },
    {
      speaker: "helper, petunjuk 2 dari 3",
      lines: [
        "Berarti di dalam lapis-1 masih ada arsip lain.",
        "Masuk ke folder itu, lalu jalankan ls sekali lagi. Cari file yang bukan teks.",
      ],
    },
  ],
  [
    {
      speaker: "kamu",
      lines: ["ada kedua.zip di dalamnya."],
    },
    {
      speaker: "helper, petunjuk 3 dari 3",
      lines: [
        "Bagus. unzip kedua.zip, lalu baca petunjuk terakhir.",
        "Flag-nya ada di baris kedua, formatnya FLAG{...}. Kirim dari panel flag.",
      ],
    },
  ],
];

export const LOGIN_TERMINAL: TerminalLine[] = [
  { kind: "text", text: ">_ cyberlearn", tone: "brand" },
  { kind: "blank" },
  { kind: "text", text: "Belajar cyber security" },
  { kind: "text", text: "untuk pemula, pelan-pelan" },
  { kind: "text", text: "lewat terminal asli." },
  { kind: "blank" },
  { kind: "text", text: "boot ok" },
  { kind: "text", text: "soal hari ini siap dibuat" },
  { kind: "text", text: "kategori: CTF" },
  { kind: "text", text: "level: pemula sampai berpengalaman" },
  { kind: "text", text: "waktu: 5, 10, atau 15 menit" },
  { kind: "blank" },
  { kind: "prompt", cmd: "mulai" },
  { kind: "text", text: "memuat onboarding...", tone: "dim" },
  { kind: "blank" },
  { kind: "text", text: "Satu soal kecil hari ini", tone: "muted" },
  { kind: "text", text: "lebih baik daripada", tone: "muted" },
  { kind: "text", text: "menunggu sempurna.", tone: "muted" },
];

export const REGISTER_TERMINAL: TerminalLine[] = [
  { kind: "text", text: ">_ cyberlearn", tone: "brand" },
  { kind: "blank" },
  { kind: "text", text: "setelah daftar" },
  { kind: "blank" },
  { kind: "text", text: "1. pilih level" },
  { kind: "text", text: "   pemula / menengah / berpengalaman", tone: "dim" },
  { kind: "text", text: "2. pilih kategori" },
  { kind: "text", text: "   CTF aktif, web exploit segera hadir", tone: "dim" },
  { kind: "text", text: "3. pilih waktu belajar" },
  { kind: "text", text: "   5, 10, atau 15 menit", tone: "dim" },
  { kind: "blank" },
  { kind: "prompt", cmd: "siap" },
  { kind: "text", text: "memuat soal harian...", tone: "dim" },
];
