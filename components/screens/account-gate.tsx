"use client";
import { useEffect, useState, type ReactNode } from "react";
import { connected, dailySet, profile, supabase } from "@/lib/supabase";
import type { Challenge } from "@/lib/challenges";
import { TuiButton } from "@/components/tui/tui-button";

export function AccountGate({
  children,
  onboarding = false,
  skipDaily = false,
}: {
  children: (items: Challenge[], bonusRounds: number, day: string) => ReactNode;
  onboarding?: boolean;
  skipDaily?: boolean;
}) {
  const [state, setState] = useState<"loading" | "error" | "ready">("loading");
  const [set, setDaily] = useState<Awaited<ReturnType<typeof dailySet>>>();
  const [loading, setLoading] = useState("Memuat akun…");
  useEffect(() => {
    if (!connected) return;
    const controller = new AbortController();
    let live = true;
    async function load() {
      const user = await profile();
      if (!live) return;
      if (!user) return window.location.replace("/login");
      if (!onboarding && !user.onboarded_at)
        return window.location.replace("/onboarding");

      if (!onboarding && !skipDaily) {
        setLoading("Menyiapkan tantangan hari ini…");
        const item = await dailySet(controller.signal);
        if (!live) return;
        setDaily(item);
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
      controller.abort();
      data.subscription.unsubscribe();
    };
  }, [onboarding, skipDaily]);
  if (!connected)
    return <p className="p-12">Konfigurasi Supabase diperlukan.</p>;
  if (state === "ready")
    return children(
      set?.challenges ?? [],
      set?.bonusRounds ?? 0,
      set?.day ?? "",
    );
  return (
    <main className="p-12 font-mono text-ink" role="status">
      {state === "loading" ? (
        loading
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
