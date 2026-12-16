"use client";

import { authMessage, connected, supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AuthTabs } from "@/components/tui/auth-tabs";
import { ScreenShell } from "@/components/tui/screen-shell";
import { TerminalWindow } from "@/components/tui/terminal-window";
import { TuiButton } from "@/components/tui/tui-button";
import { TuiCheckbox } from "@/components/tui/tui-checkbox";
import { TuiInput } from "@/components/tui/tui-input";
import { TuiPanel } from "@/components/tui/tui-panel";
import { LOGIN_TERMINAL } from "@/lib/mock";

export function LoginScreen() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [busy, setBusy] = useState(false);
  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setNotice(null);

    if (!email.trim() || !password) {
      setError("email atau kata sandi belum tepat");
      return;
    }

    setError(null);
    if (connected) {
      if (busy) return;
      setBusy(true);
      try {
        if (remember) sessionStorage.removeItem("cyberlearn:temporary");
        else sessionStorage.setItem("cyberlearn:temporary", "1");
        const { error } = await supabase().auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (error) return setError(authMessage(error, "login"));
        window.location.replace("/soal");
      } catch {
        setError("Gagal terhubung ke Supabase. Coba lagi.");
      } finally {
        setBusy(false);
      }
      return;
    }
    router.push("/soal");
  }

  return (
    <ScreenShell
      label="MASUK"
      meta="belajar cyber security 5 menit sehari"
      status="INSERT login"
      statusHint="[Enter] masuk  [Tab] pindah kolom"
    >
      <div className="grid items-stretch gap-8 lg:grid-cols-[560px_minmax(0,1fr)]">
        <TerminalWindow
          lines={LOGIN_TERMINAL}
          animate
          className="hidden min-h-[612px] lg:flex"
        />

        <TuiPanel
          title="MASUK KE AKUN"
          active
          className="min-h-[612px]"
          bodyClassName="flex flex-col px-[23px] py-[21px]"
        >
          <h1 className="font-display text-[26px] font-bold leading-[1.2] text-ink">
            Selamat datang kembali
          </h1>
          <p className="mt-2 font-mono text-[13px] leading-[20px] text-muted">
            Masuk untuk melanjutkan soal hari ini.
          </p>

          <div className="mt-6">
            <AuthTabs active="login" />
          </div>

          <form
            onSubmit={handleSubmit}
            className="mt-6 flex flex-col gap-5"
            noValidate
          >
            <TuiInput
              id="email"
              label="Email"
              type="email"
              name="email"
              autoComplete="email"
              placeholder="kamu@email.com"
              size="lg"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
            <TuiInput
              id="password"
              label="Kata sandi"
              type="password"
              name="password"
              autoComplete="current-password"
              placeholder="••••••••"
              size="lg"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />

            <div className="flex flex-wrap items-center justify-between gap-3">
              <TuiCheckbox checked={remember} onChange={setRemember}>
                ingat saya
              </TuiCheckbox>
              <button
                type="button"
                onClick={() => {
                  setNotice("reset kata sandi belum aktif di demo ini");
                  setError(null);
                }}
                className="font-mono text-[12px] text-accent hover:text-[#7ccbcb]"
              >
                lupa kata sandi?
              </button>
            </div>

            {error ? (
              <p className="font-mono text-[12px] leading-[18px] text-danger">
                <span aria-hidden="true">[!] </span>
                {error}
              </p>
            ) : null}
            {notice ? (
              <p className="font-mono text-[12px] leading-[18px] text-dim">
                <span aria-hidden="true">[i] </span>
                {notice}
              </p>
            ) : null}

            <TuiButton
              type="submit"
              disabled={busy}
              size="lg"
              className="w-full"
            >
              Masuk dan lanjut belajar
            </TuiButton>

            <p className="font-mono text-[12px] leading-[20px] text-dim">
              Akun dipakai untuk menyimpan progres harian dan riwayat soal.
              Tidak ada email promosi.
            </p>
          </form>
        </TuiPanel>
      </div>
    </ScreenShell>
  );
}
