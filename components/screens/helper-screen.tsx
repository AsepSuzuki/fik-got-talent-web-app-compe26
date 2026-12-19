"use client";

import { useEffect, useState } from "react";
import type { Challenge } from "@/lib/challenges";
import { supabase } from "@/lib/supabase";
import { feedback, cue } from "@/supabase/functions/_shared/hints.mjs";
import { ScreenHeading, ScreenShell } from "@/components/tui/screen-shell";
import { TuiButton } from "@/components/tui/tui-button";
import { TuiPanel } from "@/components/tui/tui-panel";
import { AccountGate } from "./account-gate";
import { TypewriterText } from "@/components/tui/typewriter-text";

type Reason = keyof typeof feedback;
type Hint = { message: string; source: "ai" | "fallback" };

export function classifyAttempt(answer: string): Reason {
  const value = answer.trim();
  if (!/^FLAG\{[a-f0-9]{20}\}$/i.test(value)) return "format";
  return /^FLAG\{[a-f0-9]{20}\}$/.test(value) ? "mismatch" : "case";
}

export function HintPanel({
  challenge,
  reason,
}: {
  challenge: Challenge;
  reason?: Reason;
}) {
  const [hints, setHints] = useState<Hint[]>([]);
  const [available, setAvailable] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let active = true;
    const db = supabase();
    async function restore() {
      const [logs, attempts] = await Promise.all([
        db
          .from("hint_logs")
          .select("response,source")
          .eq("user_challenge_id", challenge.id)
          .order("help_level"),
        db
          .from("attempts")
          .select("id")
          .eq("user_challenge_id", challenge.id)
          .eq("is_correct", false)
          .limit(1),
      ]);
      if (!active) return;
      setAvailable(Boolean(attempts.data?.length));
      if (logs.data)
        setHints(
          logs.data.map((row) => ({
            message: row.response,
            source: row.source,
          })),
        );
    }
    restore()
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [challenge.id]);

  async function requestHint() {
    if (busy || loading || hints.length >= 3) return;
    setBusy(true);
    const level = hints.length + 1;
    try {
      const { data, error } = await supabase().functions.invoke("ai-helper", {
        body: {
          challenge_id: challenge.id,
          level,
          reason: reason ?? "retry",
        },
        signal: AbortSignal.timeout(10000),
      });
      if (error || !data?.message) throw Error("hint");
      setHints((current) => [...current, data]);
    } catch {
      setHints((current) => [
        ...current,
        { message: cue(challenge.type, level), source: "fallback" },
      ]);
    } finally {
      setBusy(false);
    }
  }

  if (!reason && !available && !hints.length) return null;
  return (
    <TuiPanel
      title="AI HELPER"
      active
      aside={hints.length + " / 3"}
      className="mt-5"
    >
      <div className="space-y-4 text-sm leading-6" aria-live="polite">
        {reason && <p>{feedback[reason]}</p>}
        {hints.map((hint, i) => (
          <div key={i} className="border-l-2 border-accent pl-4">
            <p className="text-xs text-accent">
              Petunjuk {i + 1} ·{" "}
              {hint.source === "ai" ? "AI" : "Panduan bawaan"}
            </p>
            <p className="mt-1 text-ink">
              {hint.source === "ai" ? cue(challenge.type, i + 1) : hint.message}
            </p>
            {hint.source === "ai" && (
              <p className="mt-1 text-muted">
                <TypewriterText key={hint.message} text={hint.message} />
              </p>
            )}
          </div>
        ))}
        {hints.length < 3 ? (
          <TuiButton
            variant="secondary"
            onClick={requestHint}
            disabled={busy || loading}
          >
            {busy
              ? "Menyiapkan petunjuk…"
              : hints.length
                ? "Petunjuk berikutnya"
                : "Minta petunjuk"}
          </TuiButton>
        ) : (
          <p className="text-muted">
            Semua petunjuk sudah terbuka. Coba lagi di terminal.
          </p>
        )}
      </div>
    </TuiPanel>
  );
}

export function HelperScreen() {
  return (
    <AccountGate>
      {(items) => {
        const pending = items.filter((x) => x.status === "pending");
        return (
          <ScreenShell
            navigation
            label="AI HELPER"
            meta="Petunjuk bertahap"
            status="BANTUAN"
            statusHint="Maksimal tiga petunjuk per soal"
          >
            <ScreenHeading subtitle="Buka soal untuk melanjutkan di terminal. Setelah jawaban pertama yang kurang tepat, kamu bisa meminta petunjuk di bawah kolom flag.">
              Pilih soal
            </ScreenHeading>
            <ul className="my-6 space-y-3">
              {pending.map((item) => (
                <li key={item.id}>
                  <TuiButton
                    href={"/soal/" + item.id}
                    variant="secondary"
                    className="max-w-full"
                  >
                    <span className="truncate">{item.title}</span>
                  </TuiButton>
                </li>
              ))}
            </ul>
            {!pending.length && (
              <p className="mb-5 text-success">
                Semua soal hari ini sudah selesai.
              </p>
            )}
            <TuiButton href="/soal">Soal hari ini</TuiButton>
          </ScreenShell>
        );
      }}
    </AccountGate>
  );
}
