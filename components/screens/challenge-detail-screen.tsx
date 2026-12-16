"use client";
import { supabase } from "@/lib/supabase";
import { AccountGate } from "./account-gate";

import { useState } from "react";
import { ScreenShell } from "@/components/tui/screen-shell";
import { LinuxTerminal } from "@/components/tui/linux-terminal";
import { TuiButton } from "@/components/tui/tui-button";
import { TuiInput } from "@/components/tui/tui-input";
import { TuiPanel } from "@/components/tui/tui-panel";

import {
  commands,
  mockHelper,
  labels,
  levels,
  type Challenge,
} from "@/lib/challenges";
export function ChallengeDetailScreen({ id }: { id: string }) {
  return (
    <AccountGate>
      {(items) => {
        const challenge = items.find((x) => x.id === id);
        return challenge ? (
          <Detail challenge={challenge} items={items} />
        ) : (
          <div className="p-12">
            Soal tidak tersedia hari ini.{" "}
            <TuiButton href="/soal">Kembali ke daftar</TuiButton>
          </div>
        );
      }}
    </AccountGate>
  );
}
function Detail({
  challenge,
  items,
}: {
  challenge: Challenge;
  items: Challenge[];
}) {
  const [hint, setHint] = useState(-1);
  const hints = mockHelper.hints(challenge.type);
  const next = items.find(
    (x) => x.id !== challenge.id && x.status === "pending",
  );
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [flag, setFlag] = useState("");
  const [error, setError] = useState<string | null>(null);

  const number = challenge.idx + 1;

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
      const { data, error } = await supabase().functions.invoke("submit-flag", {
        body: { challenge_id: challenge.id, answer: flag },
      });
      if (error) throw error;
      if (!data.correct) {
        setHint((n) => Math.max(n, 0));
        setError("Flag belum tepat. Coba lagi.");
        return;
      }
      setDone(true);
    } catch {
      setError("Gagal memeriksa flag. Coba lagi.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <ScreenShell
      label={`SOAL ${number} DARI ${items.length}`}
      meta={labels[challenge.type] + " · " + levels[challenge.difficulty]}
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
              {challenge.title}
            </h1>
            <p className="mt-4 font-mono text-[14px] leading-[24px] text-muted">
              {challenge.story}
            </p>
          </TuiPanel>

          <TuiPanel
            title="PERINTAH DASAR"
            className="h-[210px]"
            bodyClassName="px-[23px] py-[19px]"
          >
            <dl className="grid grid-cols-[94px_minmax(0,1fr)] gap-x-4 font-mono text-[13px] leading-[22px] text-success">
              {[
                ["ls", "lihat berkas"],
                ["cat file", "baca dokumen"],
                ...commands[challenge.type],
              ].map(([command, description]) => (
                <div key={command} className="contents">
                  <dt className="whitespace-pre">{command}</dt>
                  <dd>{description}</dd>
                </div>
              ))}
            </dl>
          </TuiPanel>
        </div>

        <LinuxTerminal challenge={challenge} />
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
            {next && (
              <TuiButton href={"/soal/" + next.id}>Soal berikutnya</TuiButton>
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
        {!done && hint >= 0 && (
          <div className="mt-4 text-muted" aria-live="polite">
            {hints.slice(0, hint).map((h) => (
              <p key={h}>{h}</p>
            ))}
            {hint < 3 && (
              <TuiButton
                variant="secondary"
                onClick={() => setHint((n) => n + 1)}
              >
                Petunjuk latihan {hint + 1}/3
              </TuiButton>
            )}
          </div>
        )}
      </TuiPanel>
    </ScreenShell>
  );
}
