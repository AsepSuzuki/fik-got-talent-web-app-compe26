"use client";

import { useEffect, useState } from "react";
import { labels, levels, type Kind, type Challenge } from "@/lib/challenges";
import { supabase } from "@/lib/supabase";
import { ScreenShell, ScreenHeading } from "@/components/tui/screen-shell";
import { TuiButton } from "@/components/tui/tui-button";
import { TuiPanel } from "@/components/tui/tui-panel";
import { AccountGate } from "./account-gate";

type Stats = {
  solved: number;
  seconds: number;
  streak: number;
  types: Partial<Record<Kind, number>> | null;
  week: { day: string; solved: number; seconds: number }[];
};
type Account = {
  name: string;
  email: string;
  difficulty: Challenge["difficulty"];
  goal: number;
  stats: Stats;
};

async function loadAccount(): Promise<Account> {
  const db = supabase();
  const {
    data: { session },
  } = await db.auth.getSession();
  if (!session) throw Error("login");
  const [profile, stats] = await Promise.all([
    db
      .from("profiles")
      .select("display_name,difficulty,minutes_per_day")
      .eq("id", session.user.id)
      .single(),
    db.rpc("account_stats"),
  ]);
  if (!profile.data || !stats.data) throw Error("account");
  const email = session.user.email ?? "";
  return {
    email,
    name: profile.data.display_name?.trim() || email.split("@")[0] || "Pelajar",
    difficulty: profile.data.difficulty,
    goal: profile.data.minutes_per_day,
    stats: stats.data,
  };
}

function duration(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  if (minutes >= 60)
    return Math.floor(minutes / 60) + " j " + (minutes % 60) + " m";
  return minutes ? minutes + " menit" : seconds + " detik";
}

function Week({ stats }: { stats: Stats }) {
  const [metric, setMetric] = useState<"solved" | "seconds">("solved");
  const peak = Math.max(1, ...stats.week.map((d) => d[metric]));
  return (
    <TuiPanel title="7 HARI TERAKHIR" aside="WIB">
      <div className="flex gap-2">
        {(["solved", "seconds"] as const).map((key) => (
          <button
            key={key}
            aria-pressed={metric === key}
            onClick={() => setMetric(key)}
            className="cursor-pointer rounded-tui border border-line px-3 py-2 text-xs text-muted aria-pressed:border-accent aria-pressed:bg-accent/10 aria-pressed:text-accent"
          >
            {key === "solved" ? "Soal selesai" : "Waktu belajar"}
          </button>
        ))}
      </div>
      <ol className="mt-6 grid grid-cols-7 gap-1 text-center text-xs">
        {stats.week.map(({ day, seconds, solved }, i) => {
          const date = new Date(day + "T12:00:00+07:00");
          const value = metric === "solved" ? solved : seconds;
          const text = metric === "solved" ? String(solved) : duration(seconds);
          return (
            <li key={day} className={i === 6 ? "text-accent" : "text-muted"}>
              <div className="flex h-36 flex-col items-center justify-end gap-2 border-b border-line">
                <span className="text-[10px] sm:text-xs">{text}</span>
                <div
                  className="w-3/5 max-w-12 bg-accent/55 last:min-h-px data-[today=true]:bg-accent"
                  data-today={i === 6}
                  style={{ height: (value / peak) * 72 + "%" }}
                />
              </div>
              <time dateTime={day} className="mt-3 block">
                {date.toLocaleDateString("id-ID", {
                  weekday: "short",
                  timeZone: "Asia/Jakarta",
                })}
                <span className="mt-1 block">{day.slice(-2)}</span>
              </time>
            </li>
          );
        })}
      </ol>
    </TuiPanel>
  );
}

function Dashboard() {
  const [account, setAccount] = useState<Account>();
  const [error, setError] = useState(false);
  const [logoutError, setLogoutError] = useState(false);
  useEffect(() => {
    let active = true;
    loadAccount()
      .then((data) => {
        if (active) setAccount(data);
      })
      .catch(() => {
        if (active) setError(true);
      });
    return () => {
      active = false;
    };
  }, []);
  const stats = account?.stats;
  return (
    <ScreenShell
      label="AKUN"
      meta="Statistik belajar"
      status="AKUN PRIBADI"
      statusHint="Waktu Indonesia Barat"
      navigation
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <ScreenHeading
          subtitle={
            account &&
            [
              account.email,
              levels[account.difficulty],
              account.goal + " menit per hari",
            ]
              .filter(Boolean)
              .join(" · ")
          }
        >
          <span className="break-all">{account?.name ?? "Akun saya"}</span>
        </ScreenHeading>
        <TuiButton
          variant="secondary"
          onClick={async () => {
            try {
              const result = await supabase().auth.signOut({ scope: "local" });
              if (result.error) throw result.error;
              location.replace("/login");
            } catch {
              setLogoutError(true);
            }
          }}
        >
          Keluar
        </TuiButton>
      </div>
      {logoutError && (
        <p role="alert" className="text-danger">
          Gagal keluar. Coba lagi.
        </p>
      )}
      {error ? (
        <div role="alert" className="mt-8 space-y-4">
          <p>Statistik belum bisa dimuat.</p>
          <TuiButton onClick={() => location.reload()}>Coba lagi</TuiButton>
        </div>
      ) : !stats || !account ? (
        <p role="status" className="mt-8">
          Memuat statistik…
        </p>
      ) : (
        <div className="mt-8 space-y-6">
          <TuiPanel title="RINGKASAN BELAJAR" active aside="Semua waktu">
            <dl className="grid gap-5 sm:grid-cols-3 sm:divide-x sm:divide-line">
              {[
                ["Soal selesai", stats.solved, "Termasuk soal tambahan"],
                [
                  "Waktu belajar",
                  duration(stats.seconds),
                  "Saat aktif di halaman soal",
                ],
                [
                  "Streak",
                  stats.streak + " hari",
                  "Selesaikan satu soal tiap hari",
                ],
              ].map(([title, value, note]) => (
                <div key={title} className="sm:pl-6 first:pl-0">
                  <dt className="text-sm text-muted">{title}</dt>
                  <dd className="mt-2 font-display text-4xl font-bold text-ink">
                    {value}
                  </dd>
                  <dd className="mt-2 text-xs text-muted">{note}</dd>
                </div>
              ))}
            </dl>
          </TuiPanel>
          <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
            <Week stats={stats} />
            <TuiPanel title="SOAL SELESAI PER JENIS">
              <ul className="space-y-5 text-sm">
                {(Object.keys(labels) as Kind[]).map((type) => {
                  const count = stats.types?.[type] ?? 0;
                  return (
                    <li key={type}>
                      <div className="flex justify-between gap-2">
                        <span>{labels[type]}</span>
                        <span className="text-success">{count}</span>
                      </div>
                      <div className="mt-2 h-2 bg-surface">
                        <div
                          className="h-full bg-success"
                          style={{
                            width:
                              (100 * count) / Math.max(1, stats.solved) + "%",
                          }}
                        />
                      </div>
                    </li>
                  );
                })}
              </ul>
            </TuiPanel>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <p className="text-sm text-muted">
              Hari ini · {duration(stats.week[6].seconds)} dari target{" "}
              {account.goal} menit
            </p>
            <TuiButton href="/soal">
              {stats.solved ? "Lihat soal hari ini" : "Mulai belajar"}
            </TuiButton>
          </div>
        </div>
      )}
    </ScreenShell>
  );
}

export function AccountScreen() {
  return <AccountGate skipDaily>{() => <Dashboard />}</AccountGate>;
}
