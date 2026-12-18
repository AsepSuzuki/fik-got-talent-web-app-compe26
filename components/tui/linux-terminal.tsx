"use client";
import { useEffect, useRef, useState } from "react";
import {
  appendRollingBuffer,
  findFlag,
  type Challenge,
} from "@/lib/challenges";
import type { V86 } from "v86";
import "@xterm/xterm/css/xterm.css";

let runtime: Promise<typeof V86> | undefined;
function loadRuntime() {
  return (runtime ??= new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "/v86/libv86.js";
    script.onload = () =>
      resolve((window as unknown as { V86: typeof V86 }).V86);
    script.onerror = () => {
      runtime = undefined;
      reject(Error("v86"));
    };
    document.head.append(script);
  }));
}

export function LinuxTerminal({
  challenge,
  onFlagDetected,
}: {
  challenge: Challenge;
  /** Called with the detected flag, or null when a fresh boot starts. */
  onFlagDetected?: (flag: string | null) => void;
}) {
  const root = useRef<HTMLDivElement>(null);
  const flagBuffer = useRef("");
  const lastFlag = useRef<string | null>(null);
  const [attempt, restart] = useState(0);
  const [status, setStatus] = useState("Memuat Linux…");
  useEffect(() => {
    flagBuffer.current = "";
    lastFlag.current = null;
    onFlagDetected?.(null);
    const host = root.current!;
    const controller = new AbortController();
    const { signal } = controller;
    let vm: V86 | undefined;
    let dispose = () => {};
    function stop() {
      if (signal.aborted) return;
      controller.abort();
      clearTimeout(timer);
      dispose();
      void vm?.destroy();
    }
    function fail() {
      if (signal.aborted) return;
      stop();
      setStatus("Terminal gagal dimuat. Coba lagi.");
    }
    const timer = setTimeout(fail, 30000);
    async function get(path: string) {
      const response = await fetch(path, { signal });
      if (!response.ok) throw Error(path);
      return response;
    }
    async function boot() {
      const [Emulator, { Terminal }, { FitAddon }, state, files] =
        await Promise.all([
          loadRuntime(),
          import("@xterm/xterm"),
          import("@xterm/addon-fit"),
          get("/v86/student.gz").then((r) =>
            new Response(
              r.body!.pipeThrough(new DecompressionStream("gzip")),
            ).arrayBuffer(),
          ),
          challenge.files.map(({ path, content }) => {
            if (!/^(records\/)?[a-zA-Z0-9_-]+\.[a-z]+$/i.test(path))
              throw Error("Invalid file");
            return {
              name: path.replace("records/", "record-"),
              data: Uint8Array.from(atob(content), (c) => c.charCodeAt(0)),
            };
          }),
        ]);
      if (signal.aborted) return;
      setStatus("Memulihkan sesi Linux…");
      const machine = (vm = new Emulator({
        wasm_path: "/v86/v86.wasm",
        initial_state: { buffer: state },
        memory_size: 64 << 20,
        filesystem: {},
        autostart: false,
        disable_keyboard: true,
        disable_mouse: true,
        disable_speaker: true,
      }));
      await new Promise<void>((resolve) =>
        machine.add_listener("emulator-ready", resolve),
      );
      if (signal.aborted) return;
      setStatus("Menyiapkan berkas…");
      for (const file of files)
        await machine.create_file("/" + file.name, file.data);
      if (signal.aborted) return;
      const term = new Terminal({
        cursorBlink: true,
        fontSize: 14,
        lineHeight: 1.3,
        theme: {
          background: "#111618",
          foreground: "#a8dbb3",
          cursor: "#ffbe76",
        },
      });
      const fit = new FitAddon();
      const observer = new ResizeObserver(() => fit.fit());
      dispose = () => {
        observer.disconnect();
        term.dispose();
      };
      term.loadAddon(fit);
      term.open(host);
      fit.fit();
      observer.observe(host);
      let output = "",
        ready = false;
      machine.add_listener("serial0-output-byte", (byte) => {
        if (signal.aborted) return;
        flagBuffer.current = appendRollingBuffer(
          flagBuffer.current,
          String.fromCharCode(byte),
        );
        const found = findFlag(flagBuffer.current);
        if (found && found !== lastFlag.current) {
          lastFlag.current = found;
          onFlagDetected?.(found);
        }
        if (ready) {
          term.write(Uint8Array.of(byte));
          return;
        }
        output += String.fromCharCode(byte);
        if (output.includes("\r\nREADY\r\n")) {
          ready = true;
          clearTimeout(timer);
          setStatus("");
          term.writeln("Sibermula Linux\r\nLingkungan latihan siap.\r\n");
          term.onData((data) => machine.serial0_send(data));
          term.focus();
        }
      });
      await machine.run();
      if (!signal.aborted)
        machine.serial0_send(
          `stty rows ${term.rows} cols ${term.cols} && cp /mnt/* . && ${challenge.type === "osint_doc" ? 'mkdir records && for f in record-*; do mv "$f" "records/${f#record-}"; done && ' : ""}echo READY\n`,
        );
    }
    boot().catch(fail);
    return stop;
  }, [attempt, challenge.id, challenge.files, challenge.type, onFlagDetected]);
  return (
    <section className="flex h-[484px] flex-col overflow-hidden rounded-tui border border-accent bg-[#111618]">
      <div className="flex h-[38px] items-center gap-3 border-b border-line bg-surface px-4 font-mono text-[13px] text-muted">
        <span aria-hidden>● ● ●</span> terminal linux v86
        <button
          className="ml-auto cursor-pointer text-accent"
          onClick={() => {
            setStatus("Memuat Linux…");
            restart((n) => n + 1);
          }}
        >
          Reset Terminal
        </button>
      </div>
      <div className="relative min-h-0 flex-1 m-4">
        <div ref={root} className="h-full" />
        {status && (
          <p role="status" className="absolute inset-0 bg-[#111618] text-muted">
            {status}
          </p>
        )}
      </div>
    </section>
  );
}
