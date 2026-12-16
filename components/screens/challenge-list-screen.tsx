"use client";
import Link from "next/link";
import { useSyncExternalStore } from "react";
import { ChallengeCard } from "@/components/tui/challenge-card";
import { ScreenHeading, ScreenShell } from "@/components/tui/screen-shell";
import { TuiButton } from "@/components/tui/tui-button";
import { TuiPanel } from "@/components/tui/tui-panel";
import { CHALLENGES } from "@/lib/mock";

export function ChallengeListScreen() {
  const solved = useSyncExternalStore(
    (notify) => {
      window.addEventListener("pageshow", notify);
      return () => window.removeEventListener("pageshow", notify);
    },
    () => {
      try {
        return Number(localStorage.getItem("cyberlearn:zip:v1") === "solved");
      } catch {
        return 0;
      }
    },
    () => 0,
  );
  const total = CHALLENGES.length;

  return (
    <ScreenShell
      label="SOAL HARI INI"
      meta="target 3 menit"
      status="NORMAL soal harian"
      statusHint="[Enter] buka soal  [Tab] pindah kartu"
    >
      <ScreenHeading subtitle="Pemula, CTF, 3 menit. Temukan flag di dalam arsip.">
        Soal hari ini untukmu
      </ScreenHeading>

      <TuiPanel
        title="PROGRES HARI INI"
        active
        className="mt-8 h-[110px]"
        bodyClassName="flex items-center px-[23px] py-4"
      >
        <div>
          <p className="font-mono text-[14px] font-bold leading-[20px] text-ink">
            {solved} dari {total} soal selesai
          </p>
          <p className="mt-0.5 font-mono text-[12px] leading-[18px] text-dim">
            progres tersimpan di browser ini
          </p>
        </div>
      </TuiPanel>

      <ul className="mt-6 flex flex-col gap-6">
        {CHALLENGES.map((challenge) => (
          <li key={challenge.id}>
            <Link href={"/soal/" + challenge.id}>
              <ChallengeCard
                solved={!!solved}
                index={challenge.index}
                title={challenge.title}
                meta={challenge.meta}
                footer={challenge.footer}
              />
            </Link>
          </li>
        ))}
      </ul>

      <div className="mt-16 flex justify-end">
        <TuiButton href="/soal/1" className="w-[320px]">
          {solved ? "Ulangi soal 1" : "Mulai soal 1"}
        </TuiButton>
      </div>
    </ScreenShell>
  );
}
