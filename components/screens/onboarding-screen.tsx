"use client";

import { useRouter } from "next/navigation";
import { AccountGate } from "./account-gate";
import { connected, supabase, profile } from "@/lib/supabase";
import { useState } from "react";
import { OptionCard } from "@/components/tui/option-card";
import { ScreenHeading, ScreenShell } from "@/components/tui/screen-shell";
import { TuiButton } from "@/components/tui/tui-button";
import { TuiChip } from "@/components/tui/tui-chip";
import { TuiPanel } from "@/components/tui/tui-panel";
import { LEVELS, STUDY_MINUTES, type Level } from "@/lib/mock";

function StepMarker({ done }: { done: boolean }) {
  return (
    <span aria-hidden="true" className={done ? "text-accent" : "text-dim"}>
      [{done ? "x" : " "}]
    </span>
  );
}

export function OnboardingScreen() {
  return <AccountGate onboarding>{() => <Preferences />}</AccountGate>;
}
function Preferences() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function save() {
    if (!connected) return router.push("/soal");
    setBusy(true);
    setError("");
    try {
      const user = await profile();
      if (!user) return window.location.replace("/login");
      const difficulty = {
        pemula: "beginner",
        menengah: "intermediate",
        berpengalaman: "experienced",
      }[level];
      const now = new Date().toISOString();
      const { error } = await supabase()
        .from("profiles")
        .update({
          difficulty,
          minutes_per_day: minutes,
          category,
          onboarded_at: now,
          updated_at: now,
        })
        .eq("id", user.id)
        .select("id")
        .single();
      if (error) throw error;
      router.push("/soal");
    } catch {
      setError("Gagal menyimpan pilihan. Coba lagi.");
    } finally {
      setBusy(false);
    }
  }
  const [level, setLevel] = useState<Level["id"]>("pemula");
  const [category, setCategory] = useState<"ctf" | null>("ctf");
  const [minutes, setMinutes] = useState<number>(5);

  return (
    <ScreenShell
      label="ONBOARDING"
      meta="langkah 1 dari 3"
      status="INSERT onboarding"
      statusHint="[Enter] lanjut  [Tab] pindah pilihan"
    >
      <ScreenHeading subtitle="Pilih level, kategori, dan waktu belajar. Jumlah soal harian mengikuti level dan waktu belajarmu.">
        Halo, kita mulai dari mana?
      </ScreenHeading>

      <div className="mt-8 grid gap-6 lg:grid-cols-[300px_minmax(0,1fr)]">
        <TuiPanel title="LANGKAH" active className="h-[360px]">
          <div className="flex flex-col gap-4 font-mono text-[14px] leading-[26px] text-ink">
            <p className="flex gap-2">
              <StepMarker done={Boolean(level)} />
              <span>1. Level</span>
            </p>

            <div className="flex flex-col">
              <p className="flex gap-2">
                <StepMarker done={Boolean(category)} />
                <span>2. Kategori</span>
              </p>
              <p className="pl-6 text-muted">CTF aktif</p>
              <p className="pl-6 text-dim">Web Exploit</p>
              <p className="pl-6 text-dim">segera hadir</p>
            </div>

            <div className="flex flex-col">
              <p className="flex gap-2">
                <StepMarker done={Boolean(minutes)} />
                <span>3. Waktu belajar</span>
              </p>
              <p className="whitespace-pre pl-6 text-muted">
                {STUDY_MINUTES.join("  ")} menit
              </p>
            </div>
          </div>
        </TuiPanel>

        <div className="flex min-w-0 flex-col">
          <TuiPanel
            title="LEVEL KAMU"
            className="h-[360px]"
            bodyClassName="flex flex-col justify-center py-[17px]"
          >
            <div
              role="radiogroup"
              aria-label="Level kamu"
              className="flex flex-col gap-2"
            >
              {LEVELS.map((option) => (
                <OptionCard
                  key={option.id}
                  title={option.title}
                  description={option.description}
                  selected={level === option.id}
                  onSelect={() => setLevel(option.id)}
                />
              ))}
            </div>
          </TuiPanel>

          <div className="mt-9 flex flex-wrap items-center gap-2">
            <div
              role="radiogroup"
              aria-label="Kategori soal"
              className="flex flex-wrap items-center gap-2"
            >
              <TuiChip
                selected={category === "ctf"}
                onClick={() => setCategory("ctf")}
              >
                CTF aktif
              </TuiChip>
              <TuiChip disabled>Web exploit segera hadir</TuiChip>
            </div>

            <div
              role="radiogroup"
              aria-label="Waktu belajar"
              className="ml-6 flex flex-wrap items-center gap-2"
            >
              {STUDY_MINUTES.map((value) => (
                <TuiChip
                  key={value}
                  selected={minutes === value}
                  onClick={() => setMinutes(value)}
                >
                  {value} menit
                </TuiChip>
              ))}
            </div>
          </div>

          <div className="mt-9 flex justify-end">
            {error && (
              <p role="alert" className="text-danger">
                {error}
              </p>
            )}
            <TuiButton onClick={save} disabled={busy} className="w-[320px]">
              Buat soal hari ini
            </TuiButton>
          </div>
        </div>
      </div>
    </ScreenShell>
  );
}
