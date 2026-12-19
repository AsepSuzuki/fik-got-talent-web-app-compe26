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
/** Flag format produced server-side: FLAG{<20 lowercase hex chars>}. */
export const FLAG_PATTERN = /FLAG\{[a-f0-9]{20}\}/;

/** Returns the last complete flag in `text`, or null (decoys never match). */
export function findFlag(text: string): string | null {
  const matches = [...text.matchAll(new RegExp(FLAG_PATTERN.source, "g"))];
  return matches.length ? matches[matches.length - 1][0] : null;
}

/** Appends `chunk` to a rolling buffer capped at `max` characters. */
export function appendRollingBuffer(
  buffer: string,
  chunk: string,
  max = 4096,
): string {
  const next = buffer + chunk;
  return next.length > max ? next.slice(-max) : next;
}

export const levels = {
  beginner: "Pemula",
  intermediate: "Menengah",
  experienced: "Berpengalaman",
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
