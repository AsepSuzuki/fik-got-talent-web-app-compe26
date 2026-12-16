"use client";
import { useState, useEffect } from "react";
import { dailySet, supabase } from "@/lib/supabase";
import { AccountGate } from "./account-gate";
import Link from "next/link";
import { ChallengeCard } from "@/components/tui/challenge-card";
import { ScreenHeading, ScreenShell } from "@/components/tui/screen-shell";
import { TuiButton } from "@/components/tui/tui-button";
import { TuiPanel } from "@/components/tui/tui-panel";
import { AsciiProgress } from "@/components/tui/ascii-progress";
import { labels, levels } from "@/lib/challenges";
export function ChallengeListScreen() {
  return (
    <AccountGate>
      {(items, rounds, day) => {
        const solved = items.filter((x) => x.status === "solved").length;
        const next = items.find((x) => x.status === "pending");
        if (!next)
          return (
            <Congratulations
              count={items.length}
              day={day}
              rounds={rounds}
              last={items[items.length - 1].id}
            />
          );
        return (
          <ScreenShell
            label="SOAL HARI INI"
            meta="CTF · terminal Linux"
            status="NORMAL soal harian"
            statusHint="[Enter] buka soal  [Tab] pindah kartu"
          >
            <ScreenHeading subtitle="Tantangan baru setiap hari mengikuti waktu Jakarta.">
              Soal hari ini untukmu
            </ScreenHeading>
            <TuiPanel
              title="PROGRES HARI INI"
              active
              className="mt-8"
              bodyClassName="flex items-center justify-between px-6 py-5"
            >
              <span>
                {solved} dari {items.length} soal selesai
              </span>
              <AsciiProgress value={(100 * solved) / items.length} />
            </TuiPanel>
            <ul className="mt-6 flex flex-col gap-6">
              {items.map((c) => (
                <li key={c.id}>
                  <Link href={"/soal/" + c.id}>
                    <ChallengeCard
                      solved={c.status === "solved"}
                      index={String(c.idx + 1).padStart(2, "0")}
                      title={c.title}
                      meta={labels[c.type] + " · " + levels[c.difficulty]}
                      footer={c.story}
                    />
                  </Link>
                </li>
              ))}
            </ul>
            <div className="mt-10 flex justify-end gap-4">
              <TuiButton
                variant="secondary"
                onClick={async () => {
                  await supabase().auth.signOut({ scope: "local" });
                  location.replace("/login");
                }}
              >
                Keluar
              </TuiButton>
              <TuiButton href={"/soal/" + next.id}>
                {"Mulai soal " + (next.idx + 1)}
              </TuiButton>
            </div>
          </ScreenShell>
        );
      }}
    </AccountGate>
  );
}

function Congratulations({
  count,
  rounds,
  last,
  day,
}: {
  count: number;
  rounds: number;
  last: string;
  day: string;
}) {
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const remaining = 2 - rounds;
  useEffect(() => {
    const midnight = Date.parse(day + "T00:00:00+07:00") + 86400000;
    if (!Number.isFinite(midnight)) return;
    const timer = setTimeout(
      () => location.reload(),
      Math.max(1000, midnight - Date.now() + 500),
    );
    return () => clearTimeout(timer);
  }, [day]);
  async function bonus() {
    if (busy || remaining <= 0) return;
    setBusy(true);
    setFailed(false);
    try {
      const result = await dailySet(new AbortController().signal, last);
      const first = result.challenges.find((x) => x.status === "pending");
      location.replace(first ? "/soal/" + first.id : "/soal");
    } catch {
      setBusy(false);
      setFailed(true);
    }
  }
  return (
    <ScreenShell
      label="SELESAI"
      meta="Tantangan harian"
      status="SEMUA SOAL SELESAI"
      statusHint="Soal baru setiap pukul 00.00 WIB"
    >
      <div className="mx-auto max-w-2xl py-16 text-center">
        <TuiPanel
          active
          title="HASIL HARI INI"
          bodyClassName="flex flex-col items-center gap-6 px-8 py-12"
        >
          <span className="font-mono text-4xl text-success" aria-hidden>
            [ ✓ ]
          </span>
          <h1 className="text-3xl font-bold text-ink">
            Selamat, semua soal selesai!
          </h1>
          <p className="text-muted">
            Kamu berhasil menyelesaikan {count} soal hari ini.
          </p>
          <AsciiProgress value={100} tone="success" size="lg" />
          {remaining > 0 ? (
            <>
              <p className="text-muted">
                Mau lanjut? Kamu masih punya {remaining} kesempatan untuk
                membuka 2 soal tambahan.
              </p>
              <TuiButton onClick={bonus} disabled={busy} size="lg">
                {busy ? "Menyiapkan soal…" : "Buat 2 soal tambahan"}
              </TuiButton>
              {failed && (
                <p role="alert" className="text-danger">
                  Gagal memuat soal. Coba lagi.
                </p>
              )}
            </>
          ) : (
            <p className="text-accent">
              Semua kesempatan hari ini sudah kamu gunakan. Sampai jumpa besok
              pukul 00.00 WIB!
            </p>
          )}
          <TuiButton
            variant="secondary"
            disabled={busy}
            onClick={async () => {
              await supabase().auth.signOut({ scope: "local" });
              location.replace("/login");
            }}
          >
            Keluar
          </TuiButton>
        </TuiPanel>
      </div>
    </ScreenShell>
  );
}
