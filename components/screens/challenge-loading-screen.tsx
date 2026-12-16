import { ScreenShell } from "@/components/tui/screen-shell";
import { TerminalWindow } from "@/components/tui/terminal-window";
import { TuiPanel } from "@/components/tui/tui-panel";

/**
 * Suspense fallback for /soal/[id]. Mirrors the real screen's geometry so the
 * streamed content does not shift the layout.
 */
export function ChallengeLoadingScreen() {
  return (
    <ScreenShell
      label="SOAL HARI INI"
      meta="menyiapkan soal"
      status="TERMINAL v86 xterm.js"
      statusHint="flag dicek hash di server"
    >
      <div className="grid gap-6 lg:grid-cols-[420px_minmax(0,1fr)]">
        <div className="flex flex-col gap-6">
          <TuiPanel title="CERITA SOAL" active className="h-[250px]">
            <p className="font-mono text-[13px] leading-[22px] text-dim">
              loading membuat soal harian...
            </p>
            <p className="mt-2 font-mono text-[12px] leading-[18px] text-dim">
              AI menulis cerita, kode menyiapkan file soal
            </p>
          </TuiPanel>

          <TuiPanel title="PERINTAH DASAR" className="h-[210px]">
            <p className="font-mono text-[13px] leading-[22px] text-dim">
              menyiapkan terminal linux
            </p>
          </TuiPanel>
        </div>

        <TerminalWindow
          lines={[
            { kind: "text", text: "boot ok, menyiapkan snapshot", tone: "dim" },
            { kind: "blank" },
            { kind: "prompt", cmd: "" },
          ]}
          className="min-h-[484px] lg:h-[484px]"
        />
      </div>

      <TuiPanel title="KIRIM FLAG" className="mt-6" bodyClassName="px-[23px] py-4">
        <div className="h-11 rounded-tui border border-line bg-well" />
      </TuiPanel>
    </ScreenShell>
  );
}
