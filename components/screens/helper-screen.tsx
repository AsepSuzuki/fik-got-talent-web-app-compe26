"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AsciiProgress } from "@/components/tui/ascii-progress";
import { ScreenHeading, ScreenShell } from "@/components/tui/screen-shell";
import { TuiButton } from "@/components/tui/tui-button";
import { TuiPanel } from "@/components/tui/tui-panel";
import { HELPER_HINTS, HELPER_INTRO } from "@/lib/mock";
import { cx } from "@/lib/cx";

export function HelperScreen() {
  const [revealed, setRevealed] = useState(0);
  const transcriptRef = useRef<HTMLDivElement>(null);

  const turns = [...HELPER_INTRO, ...HELPER_HINTS.slice(0, revealed).flat()];
  const hasMore = revealed < HELPER_HINTS.length;

  useEffect(() => {
    const node = transcriptRef.current;
    if (node) {
      node.scrollTop = node.scrollHeight;
    }
  }, [revealed]);

  return (
    <ScreenShell
      label="AI HELPER"
      meta="petunjuk bertahap, tanpa flag"
      status="AI HELPER"
      statusHint="[Enter] petunjuk berikutnya  [Tab] pindah panel"
    >
      <ScreenHeading subtitle="Helper membantu dari deskripsi soal dan jawabanmu. Helper tidak menerima flag.">
        Belum tepat, tidak apa-apa
      </ScreenHeading>

      <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_380px]">
        <TuiPanel
          title="PERCAKAPAN HELPER"
          active
          aside={hasMore ? `petunjuk ${revealed + 1} dari 3` : "petunjuk habis"}
          className="h-[400px]"
          bodyClassName="overflow-hidden"
        >
          <div ref={transcriptRef} className="tui-scroll h-full overflow-y-auto pr-1">
            {turns.map((turn, turnIndex) => (
              <div key={turnIndex} className="mb-6 last:mb-0">
                <p className="font-mono text-[13px] font-bold leading-[20px] text-ink">
                  {turn.speaker}
                </p>
                <div className="mt-1 flex flex-col">
                  {turn.lines.map((line, lineIndex) => (
                    <p
                      key={lineIndex}
                      className={cx(
                        "font-mono text-[13px] leading-[22px]",
                        lineIndex === 0 ? "text-ink" : "text-muted",
                      )}
                    >
                      {line}
                    </p>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </TuiPanel>

        <TuiPanel title="SELESAI HARI INI" className="h-[400px]">
          <div className="flex h-full flex-col">
            <p className="font-mono text-[12px] font-bold tracking-[0.04em] text-success">
              <span aria-hidden="true">[OK]</span>
              <span className="sr-only">Berhasil</span>
            </p>
            <p className="mt-2 font-mono text-[14px] font-bold leading-[20px] text-ink">
              2 dari 2 soal selesai
            </p>
            <div className="mt-4">
              <AsciiProgress value={100} tone="success" size="lg" />
            </div>
            <p className="mt-4 font-mono text-[13px] leading-[20px] text-muted">
              Kerja bagus. Soal baru muncul besok, tetap 5 menit saja.
            </p>
            <Link
              href="/soal"
              className="mt-auto w-fit font-mono text-[12px] text-accent hover:text-[#7ccbcb]"
            >
              <span aria-hidden="true">[ </span>
              Kembali besok
              <span aria-hidden="true"> ]</span>
            </Link>
          </div>
        </TuiPanel>
      </div>

      <div className="mt-6 flex flex-wrap gap-4">
        <TuiButton
          className="w-[280px]"
          disabled={!hasMore}
          onClick={() => setRevealed((value) => Math.min(value + 1, HELPER_HINTS.length))}
        >
          Petunjuk berikutnya
        </TuiButton>
        <TuiButton href="/soal/1" variant="secondary" className="w-[300px]">
          Kembali ke terminal
        </TuiButton>
      </div>
    </ScreenShell>
  );
}
