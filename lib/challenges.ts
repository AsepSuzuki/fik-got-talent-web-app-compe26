export const labels = {
  nested_zip: "Arsip ZIP",
  encoded_log: "Log terenkode",
  binary_strings: "Forensik biner",
  osint_doc: "OSINT dokumen",
};
export type Kind = keyof typeof labels;
export type Challenge = {
  id: string;
  idx: number;
  type: Kind;
  status: "pending" | "solved";
  title: string;
  story: string;
  source: "ai" | "fallback";
  difficulty: "beginner" | "intermediate" | "experienced";
  files: { path: string; content: string; encoding: "base64" }[];
};
export const levels = {
  beginner: "Pemula",
  intermediate: "Menengah",
  experienced: "Berpengalaman",
};
export interface HelperProvider {
  hints(type: Kind): [string, string, string];
}
export const mockHelper: HelperProvider = {
  hints(type) {
    const hints: Record<Kind, [string, string, string]> = {
      nested_zip: [
        "Baca README.txt.",
        "Gunakan unzip pada arsip pertama.",
        "Masuk ke folder hasil ekstraksi dan periksa apakah ada arsip lagi.",
      ],
      encoded_log: [
        "Cari kode kasus di README.txt.",
        "Pilih kolom kedua dari baris yang sesuai.",
        "Ikuti urutan dekode. Gunakan xxd -r -p untuk hex.",
      ],
      binary_strings: [
        "Cari berkas .bin.",
        "Gunakan strings untuk menampilkan teks.",
        "Saring keluaran dengan grep FLAG.",
      ],
      osint_doc: [
        "Mulai dari brief.txt.",
        "Cari nama berkas di folder records.",
        "Cocokkan tanggal sebelum membuka rujukan selanjutnya.",
      ],
    };
    return hints[type];
  },
};

export const commands: Record<Kind, [string, string][]> = {
  nested_zip: [
    ["unzip f", "buka arsip ZIP"],
    ["cd nama", "masuk ke folder"],
    ["pwd", "cek lokasi"],
  ],
  encoded_log: [
    ["grep x f", "cari kode kasus"],
    ["base64 -d", "dekode Base64"],
    ["xxd -r -p", "dekode hex"],
    ["a | b", "teruskan hasil a ke b"],
  ],
  binary_strings: [
    ["strings f", "ambil teks dari biner"],
    ["grep x", "saring baris berisi x"],
    ["a | b", "teruskan hasil a ke b"],
  ],
  osint_doc: [
    ["cd nama", "masuk ke folder"],
    ["grep x f", "cari rujukan"],
    ["pwd", "cek lokasi"],
  ],
};
