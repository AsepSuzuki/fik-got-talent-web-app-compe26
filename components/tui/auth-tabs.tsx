import Link from "next/link";
import { cx } from "@/lib/cx";

type AuthTabsProps = {
  active: "login" | "register";
};

const BASE =
  "inline-flex h-[42px] items-center justify-center gap-2 rounded-tui border font-mono text-[13px] font-bold transition-colors";

export function AuthTabs({ active }: AuthTabsProps) {
  const activeLabel = active === "login" ? "Masuk" : "Daftar akun baru";
  const inactiveLabel = active === "login" ? "Daftar baru" : "Masuk";
  const activeHref = active === "login" ? "/login" : "/daftar";
  const inactiveHref = active === "login" ? "/daftar" : "/login";

  return (
    <nav className="grid grid-cols-2 gap-2" aria-label="Masuk atau daftar">
      <Link
        href={activeHref}
        aria-current="page"
        className={cx(BASE, "border-accent bg-accent text-canvas")}
      >
        <span aria-hidden="true">[</span>
        {activeLabel}
        <span aria-hidden="true">]</span>
      </Link>
      <Link
        href={inactiveHref}
        className={cx(
          BASE,
          "border-line bg-chip text-muted hover:border-dim hover:text-ink",
        )}
      >
        {inactiveLabel}
      </Link>
    </nav>
  );
}
