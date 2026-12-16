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
import { REGISTER_TERMINAL } from "@/lib/mock";

export function RegisterScreen() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setNotice("");

    if (!name.trim()) {
      setError("isi nama tampilan dulu, boleh nama panggilan");
      return;
    }
    if (!email.trim()) {
      setError("isi email dulu, dipakai untuk masuk lagi besok");
      return;
    }
    if (password.length < 8) {
      setError("kata sandi minimal 8 karakter");
      return;
    }
    if (!agreed) {
      setError("centang dulu perjanjian belajarnya");
      return;
    }

    setError(null);
    if (connected) {
      if (busy) return;
      setBusy(true);
      try {
        sessionStorage.removeItem("cyberlearn:temporary");
        const { data, error } = await supabase().auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: { display_name: name.trim() },
            emailRedirectTo: location.origin + "/soal",
          },
        });
        if (error) return setError(authMessage(error, "signup"));
        if (!data.session) {
          setNotice("Periksa email untuk konfirmasi akun, lalu masuk.");
          return;
        }
        window.location.replace("/onboarding");
      } catch {
        setError("Gagal terhubung ke Supabase. Coba lagi.");
      } finally {
        setBusy(false);
      }
      return;
    }
    router.push("/onboarding");
  }

  return (
    <ScreenShell
      label="DAFTAR"
      meta="akun baru, soal pertama hari ini"
      status="INSERT daftar"
      statusHint="[Enter] daftar  [Tab] pindah kolom"
    >
      <div className="grid items-stretch gap-8 lg:grid-cols-[560px_minmax(0,1fr)]">
        <TerminalWindow
          lines={REGISTER_TERMINAL}
          animate
          className="hidden min-h-[600px] lg:flex"
        />

        <TuiPanel
          title="BUAT AKUN BARU"
          active
          bodyClassName="flex flex-col px-[23px] py-[21px]"
        >
          <h1 className="font-display text-[26px] font-bold leading-[1.2] text-ink">
            Mulai belajar hari ini
          </h1>
          <p className="mt-2 font-mono text-[13px] leading-[20px] text-muted">
            Daftar dengan email, lalu pilih levelmu.
          </p>

          <div className="mt-6">
            <AuthTabs active="register" />
          </div>

          <form
            onSubmit={handleSubmit}
            className="mt-6 flex flex-col gap-5"
            noValidate
          >
            <TuiInput
              id="name"
              label="Nama tampilan"
              name="name"
              autoComplete="nickname"
              placeholder="pemula"
              size="lg"
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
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
              autoComplete="new-password"
              placeholder="••••••••"
              size="lg"
              hint="minimal 8 karakter"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />

            <TuiCheckbox checked={agreed} onChange={setAgreed}>
              saya setuju belajar dengan jujur, flag dicari sendiri
            </TuiCheckbox>

            {notice && (
              <p role="status" className="text-success">
                {notice}
              </p>
            )}
            {error ? (
              <p className="font-mono text-[12px] leading-[18px] text-danger">
                <span aria-hidden="true">[!] </span>
                {error}
              </p>
            ) : null}

            <TuiButton
              type="submit"
              disabled={busy}
              size="lg"
              className="w-full"
            >
              Daftar dan pilih level
            </TuiButton>

            <p className="font-mono text-[12px] leading-[20px] text-dim">
              Satu akun untuk satu jalur belajar. Progres disimpan per hari,
              bukan per soal yang diulang.
            </p>
          </form>
        </TuiPanel>
      </div>
    </ScreenShell>
  );
}
