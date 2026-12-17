import Link from "next/link";
import type { ReactNode } from "react";
import { cx } from "@/lib/cx";
import { BrandIcon } from "./brand-icon";

type ScreenShellProps = {
  /** Authored uppercase in the design, e.g. "SOAL HARI INI". */
  label: string;
  meta: string;
  status: string;
  statusHint: string;
  children: ReactNode;
  mainClassName?: string;
  navigation?: boolean;
};

export function ScreenShell({
  label,
  meta,
  status,
  statusHint,
  children,
  mainClassName,
  navigation,
}: ScreenShellProps) {
  return (
    <div className="min-h-dvh bg-canvas">
      <div className="mx-auto flex min-h-dvh w-full max-w-[1280px] flex-col">
        <header className="flex h-14 shrink-0 items-center bg-chip px-7">
          <span className="flex md:w-[232px] shrink-0 items-center gap-2 font-mono text-[18px] font-bold text-accent">
            <BrandIcon size={28} className="shrink-0" />
            sibermula
          </span>
          <span className="truncate font-mono text-[14px] font-medium uppercase tracking-[0.02em] text-ink">
            {label}
          </span>
          <span className="ml-auto truncate pl-6 text-right font-mono text-[12px] text-muted">
            {meta}
          </span>
          {navigation && (
            <nav
              aria-label="Navigasi belajar"
              className="ml-4 flex shrink-0 gap-4 text-sm text-accent"
            >
              <Link className="hover:underline" href="/soal">
                Soal
              </Link>
              <Link className="hover:underline" href="/akun">
                Akun
              </Link>
            </nav>
          )}
        </header>

        <main
          className={cx(
            "mx-auto w-full max-w-[1280px] flex-1 px-6 pb-8 pt-9 md:px-12",
            mainClassName,
          )}
        >
          {children}
        </main>

        <footer className="flex h-9 shrink-0 items-center justify-between gap-6 bg-chip px-7 font-mono text-[12px]">
          <span className="truncate text-muted">{status}</span>
          <span className="truncate text-right text-dim">{statusHint}</span>
        </footer>
      </div>
    </div>
  );
}

export function ScreenHeading({
  children,
  subtitle,
}: {
  children: ReactNode;
  subtitle?: ReactNode;
}) {
  return (
    <div>
      <h1 className="font-display text-[32px] font-bold leading-[1.15] text-ink">
        {children}
      </h1>
      {subtitle ? (
        <p className="mt-3 max-w-[820px] font-mono text-[14px] leading-[22px] text-muted">
          {subtitle}
        </p>
      ) : null}
    </div>
  );
}
