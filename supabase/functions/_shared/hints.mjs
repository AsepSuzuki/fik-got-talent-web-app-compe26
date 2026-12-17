// Only these fixed categories and teaching cues can reach the model.
export const feedback = {
  retry: "Percobaan sebelumnya belum berhasil. Periksa kembali langkah pencarian.",
  format:
    "Format belum cocok. Salin penanda lengkap beserta kedua kurung kurawal.",
  case: "Huruf besar dan kecil berbeda. Pertahankan kapitalisasi dari berkas asli.",
  mismatch:
    "Bentuknya sudah sesuai, tetapi isinya berbeda. Periksa lagi sumber dan setiap karakter yang kamu salin.",
};

const steps = {
  nested_zip: [
    "Baca README.txt untuk mencari nama arsip pertama.",
    "Buka arsip dengan unzip, lalu gunakan ls untuk melihat folder baru.",
    "Masuk ke folder dengan cd. Ulangi sampai kamu menemukan jawaban.txt, lalu baca dengan cat.",
  ],
  encoded_log: [
    "Cari kode kasus dan urutan dekode di README.txt.",
    "Gunakan grep untuk mencari baris dengan kode itu. Ambil hanya kolom kedua.",
    "Ikuti urutan lapisan satu per satu. Pakai base64 -d untuk Base64 dan xxd -r -p untuk hex.",
  ],
  binary_strings: [
    "Cari berkas berakhiran .bin dengan ls.",
    "Gunakan strings untuk mengambil teks yang terbaca dari berkas biner.",
    "Saring keluaran strings dengan grep FLAG. Salin hanya penanda yang lengkap.",
  ],
  osint_doc: [
    "Baca brief.txt dan catat nama dokumen serta tanggal kasus.",
    "Gunakan cat untuk membaca berkas yang dirujuk di folder records.",
    "Ikuti rujukan pada baris dengan tanggal yang sama hingga kamu menemukan penanda akhir.",
  ],
};

export function cue(type, level) {
  return steps[type][level - 1];
}
