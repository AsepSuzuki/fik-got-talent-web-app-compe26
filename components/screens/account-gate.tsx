"use client";
import { useEffect, useState, type ReactNode } from "react";
import {
  connected,
  dailyZip,
  profile,
  supabase,
  type DailyZip,
} from "@/lib/supabase";
import { TuiButton } from "@/components/tui/tui-button";

export function AccountGate({
  children,
  onboarding = false,
  practice = false,
}: {
  children: (zip?: DailyZip, userId?: string) => ReactNode;
  onboarding?: boolean;
  practice?: boolean;
}) {
  const [state, setState] = useState<"loading" | "error" | "ready">("loading");
  const [userId, setUserId] = useState<string>();
  const [zip, setZip] = useState<DailyZip>();
  useEffect(() => {
    if (!connected) return;
    let live = true;
    async function load() {
      const user = await profile();
      if (!live) return;
      if (!user) return window.location.replace("/login");
      if (!onboarding && !user.onboarded_at)
        return window.location.replace("/onboarding");
      setUserId(user.id);
      if (!onboarding && !practice) {
        const item = await dailyZip();
        if (!live) return;
        setZip(item);
      }
      setState("ready");
    }
    load().catch(() => {
      if (live) setState("error");
    });
    let db;
    try {
      db = supabase();
    } catch {
      return;
    }
    const { data } = db.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") window.location.replace("/login");
    });
    return () => {
      live = false;
      data.subscription.unsubscribe();
    };
  }, [onboarding, practice]);
  if (!connected) return children();
  if (state === "ready") return children(practice ? undefined : zip, userId);
  return (
    <main className="p-12 font-mono text-ink" role="status">
      {state === "loading" ? (
        "Memuat akun…"
      ) : (
        <>
          <p className="mb-4">
            Gagal memuat akun atau soal. Periksa koneksi dan konfigurasi
            Supabase.
          </p>
          <TuiButton onClick={() => location.reload()}>Coba lagi</TuiButton>
          <TuiButton href="/login">Masuk</TuiButton>
        </>
      )}
    </main>
  );
}
