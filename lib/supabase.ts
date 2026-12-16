import type { Challenge } from "./challenges";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
export const connected = Boolean(url || key);
let client: SupabaseClient | undefined;

// Resolve storage on each write so the login preference also applies to token refresh.
const storage = {
  getItem(name: string) {
    return sessionStorage.getItem(name) ?? localStorage.getItem(name);
  },
  setItem(name: string, value: string) {
    this.removeItem(name);
    const store = sessionStorage.getItem("sibermula:temporary")
      ? sessionStorage
      : localStorage;
    store.setItem(name, value);
  },
  removeItem(name: string) {
    sessionStorage.removeItem(name);
    localStorage.removeItem(name);
  },
};

export function supabase() {
  if (!url || !key) throw Error("Konfigurasi Supabase belum lengkap.");
  return (client ??= createClient(url, key, { auth: { storage } }));
}

export async function profile() {
  const db = supabase();
  const {
    data: { session },
  } = await db.auth.getSession();
  if (!session) return null;
  const result = await db
    .from("profiles")
    .select("id,onboarded_at")
    .eq("id", session.user.id)
    .single();
  if (result.error) throw result.error;
  return result.data;
}

export async function dailySet(
  signal: AbortSignal,
  after?: string,
): Promise<{ challenges: Challenge[]; bonusRounds: number; day: string }> {
  for (let tries = 0; tries < 20; tries++) {
    signal.throwIfAborted();
    const { data, error } = await supabase().functions.invoke(
      "generate-challenges",
      { body: { after }, signal },
    );
    if (error) throw error;
    if (data?.waiting) {
      await new Promise((r) => setTimeout(r, 1000));
      continue;
    }
    if (!Array.isArray(data?.challenges) || !data.challenges.length)
      throw Error("Soal belum tersedia.");
    return data;
  }
  throw Error("Waktu tunggu habis.");
}

export function authMessage(
  error: { code?: string; status?: number },
  action: "login" | "signup",
) {
  if (error.status === 429)
    return "Terlalu banyak percobaan. Tunggu beberapa menit lalu coba lagi.";
  switch (error.code) {
    case "invalid_credentials":
      return "Email atau kata sandi salah. Belum punya akun? Pilih Daftar baru.";
    case "email_not_confirmed":
      return "Akun ini masih menunggu konfirmasi email.";
    case "email_exists":
    case "user_already_exists":
      return "Email sudah terdaftar. Pilih Masuk untuk melanjutkan.";
    case "email_address_invalid":
    case "validation_failed":
      return "Periksa kembali alamat email dan kata sandi.";
    case "weak_password":
      return "Gunakan kata sandi yang lebih kuat dengan huruf dan angka.";
    case "signup_disabled":
      return "Pendaftaran akun sedang dinonaktifkan.";
  }
  if (!error.status || error.status >= 500)
    return "Tidak dapat terhubung ke layanan akun. Coba lagi sebentar.";
  return action === "login"
    ? "Gagal masuk. Periksa email dan kata sandi."
    : "Pendaftaran gagal. Periksa email dan kata sandi.";
}
