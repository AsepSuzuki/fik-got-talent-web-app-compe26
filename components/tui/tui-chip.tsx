import type { ReactNode } from "react";
import { cx } from "@/lib/cx";

type TuiChipProps = {
  children: ReactNode;
  selected?: boolean;
  disabled?: boolean;
  onClick?: () => void;
  className?: string;
};

const BASE =
  "inline-flex h-[30px] shrink-0 items-center justify-center rounded-tui border px-3 font-mono text-[12px] font-bold uppercase tracking-[0.04em]";

export function TuiChip({
  children,
  selected = false,
  disabled = false,
  onClick,
  className,
}: TuiChipProps) {
  const tone = selected
    ? "border-accent bg-accent text-canvas"
    : "border-line bg-chip text-muted";

  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      aria-disabled={disabled || undefined}
      tabIndex={disabled ? -1 : undefined}
      onClick={disabled ? undefined : onClick}
      className={cx(
        BASE,
        tone,
        disabled && "cursor-not-allowed opacity-40",
        !disabled && !selected && "hover:border-dim hover:text-ink",
        !disabled && selected && "hover:bg-[#7ccbcb]",
        className,
      )}
    >
      {children}
    </button>
  );
}

/** Non-interactive status chip for challenge cards. */
export function StatusChip({ children }: { children: ReactNode }) {
  return (
    <span
      className={cx(
        BASE,
        "border-accent bg-accent text-canvas",
      )}
    >
      {children}
    </span>
  );
}

export function PendingChip({ children }: { children: ReactNode }) {
  return <span className={cx(BASE, "border-line bg-chip text-muted")}>{children}</span>;
}
