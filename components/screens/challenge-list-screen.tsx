"use client";
import { supabase, type DailyZip } from "@/lib/supabase";
import { AccountGate } from "./account-gate";
import Link from "next/link";
import { useSyncExternalStore } from "react";
import { ChallengeCard } from "@/components/tui/challenge-card";
import { ScreenHeading, ScreenShell } from "@/components/tui/screen-shell";
import { TuiButton } from "@/components/tui/tui-button";
import { TuiPanel } from "@/components/tui/tui-panel";
import { CHALLENGES, progressKey } from "@/lib/mock";

export function ChallengeListScreen() {
  return (
    <AccountGate>
      {(zip, userId) => <List userId={userId} zip={zip} />}
    </AccountGate>
  );
}
function List({ zip, userId }: { zip?: DailyZip; userId?: string }) {
  const localSolved = useSyncExternalStore(
    (notify) => {
      window.addEventListener("pageshow", notify);
      window.addEventListener("storage", notify);
      return () => {
        window.removeEventListener("pageshow", notify);
        window.removeEventListener("storage", notify);
      };
    },
    () => {
      try {
        return CHALLENGES.filter(
          (c) => localStorage.getItem(progressKey(c.id, userId)) === "solved",
        )
          .map((c) => c.id)
          .join(",");
      } catch {
        return "";
      }
    },
    () => "",
  );
  const isSolved = (id: string) =>
    id === "1" && zip
      ? zip.status === "solved"
      : localSolved.split(",").includes(id);
  const solved = CHALLENGES.filter((c) => isSolved(c.id)).length;
  const next = CHALLENGES.find((c) => !isSolved(c.id));
  const total = CHALLENGES.length;

  return (
    <ScreenShell
      label="SOAL HARI INI"
      meta="CTF · terminal Linux"
      status="NORMAL soal harian"
      statusHint="[Enter] buka soal  [Tab] pindah kartu"
    >
      <ScreenHeading subtitle="Satu tantangan harian dan tiga latihan bebas. Pilih soal untuk mulai.">
        Soal hari ini untukmu
      </ScreenHeading>

      <TuiPanel
        title="PROGRES SOAL"
        active
        className="mt-8 h-[110px]"
        bodyClassName="flex items-center px-[23px] py-4"
      >
        <div>
          <p className="font-mono text-[14px] font-bold leading-[20px] text-ink">
            {solved} dari {total} soal selesai
          </p>
          <p className="mt-0.5 font-mono text-[12px] leading-[18px] text-dim">
            {zip
              ? "Soal 01 tersimpan di akunmu. Latihan 02–04 tersimpan di browser ini."
              : "progres tersimpan di browser ini"}
          </p>
        </div>
      </TuiPanel>

      <ul className="mt-6 flex flex-col gap-6">
        {CHALLENGES.map((challenge) => (
          <li key={challenge.id}>
            <Link href={"/soal/" + challenge.id}>
              <ChallengeCard
                solved={isSolved(challenge.id)}
                index={challenge.index}
                title={
                  challenge.id === "1" && zip ? zip.title : challenge.title
                }
                meta={challenge.meta}
                footer={challenge.footer}
              />
            </Link>
          </li>
        ))}
      </ul>

      <div className="mt-16 flex justify-end gap-4">
        {zip && (
          <TuiButton
            variant="secondary"
            onClick={async () => {
              await supabase().auth.signOut({ scope: "local" });
              window.location.replace("/login");
            }}
          >
            Keluar
          </TuiButton>
        )}
        <TuiButton href={"/soal/" + (next?.id ?? "1")} className="w-[320px]">
          {next ? "Mulai soal " + next.id : "Ulangi soal 1"}
        </TuiButton>
      </div>
    </ScreenShell>
  );
}
