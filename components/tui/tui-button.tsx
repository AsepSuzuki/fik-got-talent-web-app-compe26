import Link from "next/link";
import type { ReactNode } from "react";
import { cx } from "@/lib/cx";

type Variant = "primary" | "secondary" | "disabled";

type TuiButtonProps = {
  children: ReactNode;
  variant?: Variant;
  size?: "md" | "lg";
  className?: string;
  href?: string;
  onClick?: () => void;
  disabled?: boolean;
  type?: "button" | "submit" | "reset";
};

const VARIANTS: Record<Variant, string> = {
  primary:
    "border-accent bg-accent text-canvas hover:border-[#7ccbcb] hover:bg-[#7ccbcb] active:border-[#5fb0b0] active:bg-[#5fb0b0]",
  secondary:
    "border-line bg-chip text-ink hover:border-dim hover:bg-[#20282b] active:bg-[#232b2e]",
  disabled: "cursor-not-allowed border-line bg-line text-dim",
};

function classes(variant: Variant, size: "md" | "lg", className?: string) {
  return cx(
    "inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-tui border font-mono text-[14px] font-bold transition-colors",
    size === "lg" ? "h-12 px-5" : "h-11 px-4",
    VARIANTS[variant],
    className,
  );
}

function Label({ children }: { children: ReactNode }) {
  return (
    <>
      <span aria-hidden="true">[</span>
      <span>{children}</span>
      <span aria-hidden="true">]</span>
    </>
  );
}

export function TuiButton({
  children,
  variant = "primary",
  size = "md",
  className,
  href,
  onClick,
  disabled = false,
  type = "button",
}: TuiButtonProps) {
  const cls = classes(disabled ? "disabled" : variant, size, className);

  if (href && !disabled) {
    return (
      <Link href={href} onClick={onClick} className={cls}>
        <Label>{children}</Label>
      </Link>
    );
  }

  return (
    <button
      type={type}
      disabled={disabled}
      aria-disabled={disabled || undefined}
      onClick={onClick}
      className={cls}
    >
      <Label>{children}</Label>
    </button>
  );
}
