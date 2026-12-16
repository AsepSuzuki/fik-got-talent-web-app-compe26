"use client";
import { supabase, type DailyZip } from "@/lib/supabase";
import { AccountGate } from "./account-gate";

import { useState } from "react";
import { ScreenShell } from "@/components/tui/screen-shell";
import { LinuxTerminal } from "@/components/tui/linux-terminal";
import { TuiButton } from "@/components/tui/tui-button";
import { TuiInput } from "@/components/tui/tui-input";
import { TuiPanel } from "@/components/tui/tui-panel";
import {
  BASE_COMMANDS,
  CHALLENGES,
  progressKey,
  type Challenge,
} from "@/lib/mock";

export function ChallengeDetailScreen({ challenge }: { challenge: Challenge }) {
  return (
    <AccountGate key={challenge.id} practice={challenge.id !== "1"}>
      {(zip, userId) => (
        <Detail userId={userId} zip={zip} challenge={challenge} />
      )}
    </AccountGate>
  );
}
function Detail({
  challenge,
  zip,
  userId,
}: {
  challenge: Challenge;
  zip?: DailyZip;
  userId?: string;
}) {
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [flag, setFlag] = useState("");
  const [error, setError] = useState<string | null>(null);

  const number = challenge.index.replace(/^0+/, "");

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (flag.length > 256) return setError("Flag maksimal 256 karakter.");
    if (!flag.trim()) {
      setError("isi flag dulu, formatnya FLAG{...}");
      return;
    }

    setError(null);
    if (busy) return;
    setBusy(true);
    try {
      let correct;
      if (zip) {
        const { data, error } = await supabase().functions.invoke(
          "submit-flag",
          { body: { challenge_id: zip.id, answer: flag } },
        );
        if (error) throw error;
        correct = data.correct;
      } else {
        const response = await fetch(`/api/challenges/${challenge.id}/submit`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ answer: flag }),
        });
        if (!response.ok) throw Error();
        correct = (await response.json()).correct;
      }
      if (!correct) {
        setError("Flag belum tepat. Coba lagi.");
        return;
      }
      setDone(true);
      if (zip) return;
      try {
        localStorage.setItem(progressKey(challenge.id, userId), "solved");
      } catch {
        setError("Progres tidak dapat disimpan.");
      }
    } catch {
      setError("Gagal memeriksa flag. Coba lagi.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <ScreenShell
      label={`SOAL ${number} DARI ${CHALLENGES.length}`}
      meta={challenge.headerMeta}
      status="TERMINAL v86 xterm.js"
      statusHint="flag dicek hash di server"
    >
      <div className="grid gap-6 lg:grid-cols-[420px_minmax(0,1fr)]">
        <div className="flex flex-col gap-6">
          <TuiPanel
            title="CERITA SOAL"
            active
            className="h-[250px]"
            bodyClassName="overflow-y-auto tui-scroll"
          >
            <h1 className="font-mono text-[16px] font-bold leading-[24px] text-ink">
              {zip?.title ?? challenge.title}
            </h1>
            <p className="mt-4 font-mono text-[14px] leading-[24px] text-muted">
              {zip?.story ?? challenge.story}
            </p>
          </TuiPanel>

          <TuiPanel
            title="PERINTAH DASAR"
            className="h-[210px]"
            bodyClassName="px-[23px] py-[19px]"
          >
            <dl className="grid grid-cols-[94px_minmax(0,1fr)] gap-x-4 font-mono text-[13px] leading-[22px] text-success">
              {(challenge.commands ?? BASE_COMMANDS).map(
                ([command, description]) => (
                  <div key={command} className="contents">
                    <dt className="whitespace-pre">{command}</dt>
                    <dd>{description}</dd>
                  </div>
                ),
              )}
            </dl>
          </TuiPanel>
        </div>

        <LinuxTerminal challenge={challenge} archive={zip?.files[0].content} />
      </div>

      <TuiPanel
        title="KIRIM FLAG"
        className="mt-6"
        bodyClassName="px-[23px] py-4"
      >
        {done ? (
          <div
            role="status"
            className="flex flex-wrap items-center gap-4 text-success"
          >
            <p>
              ✓ Flag benar! Kamu berhasil menyelesaikan soal {number}. {error}
            </p>
            <TuiButton href="/soal">Kembali ke Daftar</TuiButton>
            {CHALLENGES[Number(number)] && (
              <TuiButton href={"/soal/" + CHALLENGES[Number(number)].id}>
                Soal berikutnya
              </TuiButton>
            )}
            <TuiButton onClick={() => window.location.reload()}>
              Ulangi Soal
            </TuiButton>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="flex flex-wrap items-start gap-4"
            noValidate
          >
            <div className="min-w-[240px] flex-1">
              <TuiInput
                id="flag"
                aria-label="Flag"
                placeholder="FLAG{...}"
                tone="flag"
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                value={flag}
                onChange={(event) => setFlag(event.target.value)}
                error={error ?? undefined}
              />
            </div>
            <TuiButton type="submit" disabled={busy} className="w-[180px]">
              {busy ? "Memeriksa…" : "Kirim flag"}
            </TuiButton>
          </form>
        )}
      </TuiPanel>
    </ScreenShell>
  );
}
