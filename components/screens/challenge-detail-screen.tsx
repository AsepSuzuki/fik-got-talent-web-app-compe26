"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ScreenShell } from "@/components/tui/screen-shell";
import { TerminalWindow } from "@/components/tui/terminal-window";
import { TuiButton } from "@/components/tui/tui-button";
import { TuiInput } from "@/components/tui/tui-input";
import { TuiPanel } from "@/components/tui/tui-panel";
import { BASE_COMMANDS, type Challenge } from "@/lib/mock";

export function ChallengeDetailScreen({ challenge }: { challenge: Challenge }) {
  const router = useRouter();
  const [flag, setFlag] = useState("");
  const [error, setError] = useState<string | null>(null);

  const number = challenge.index.replace(/^0+/, "");

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!flag.trim()) {
      setError("isi flag dulu, formatnya FLAG{...}");
      return;
    }

    setError(null);
    router.push("/helper");
  }

  return (
    <ScreenShell
      label={`SOAL ${number} DARI 2`}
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
              {BASE_COMMANDS.map(([command, description]) => (
                <div key={command} className="contents">
                  <dt className="whitespace-pre">{command}</dt>
                  <dd>{description}</dd>
                </div>
              ))}
            </dl>
          </TuiPanel>
        </div>

        <TerminalWindow
          lines={challenge.terminal}
          animate
          className="min-h-[484px] lg:h-[484px]"
        />
      </div>

      <TuiPanel
        title="KIRIM FLAG"
        className="mt-6"
        bodyClassName="px-[23px] py-4"
      >
        <form onSubmit={handleSubmit} className="flex flex-wrap items-start gap-4" noValidate>
          <div className="min-w-[240px] flex-1">
            <TuiInput
              id="flag"
              aria-label="Flag"
              placeholder="FLAG{...}"
              tone="flag"
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              value={flag}
              onChange={(event) => setFlag(event.target.value)}
              error={error ?? undefined}
            />
          </div>
          <TuiButton type="submit" className="w-[180px]">
            Kirim flag
          </TuiButton>
          <TuiButton href="/helper" variant="secondary" className="w-[162px]">
            Minta petunjuk
          </TuiButton>
        </form>
      </TuiPanel>
    </ScreenShell>
  );
}
