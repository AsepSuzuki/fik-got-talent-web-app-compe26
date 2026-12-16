"use client";
import { supabase } from "@/lib/supabase";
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
      {(items) => {
        const solved = items.filter((x) => x.status === "solved").length;
        const next = items.find((x) => x.status === "pending");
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
              <TuiButton href={"/soal/" + (next ?? items[0]).id}>
                {next ? "Mulai soal " + (next.idx + 1) : "Ulangi soal 1"}
              </TuiButton>
            </div>
          </ScreenShell>
        );
      }}
    </AccountGate>
  );
}
