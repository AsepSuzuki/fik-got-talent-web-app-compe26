import { cx } from "@/lib/cx";

type AsciiProgressProps = {
  /** 0–100. */
  value: number;
  blocks?: number;
  tone?: "accent" | "success";
  size?: "md" | "lg";
};

export function AsciiProgress({
  value,
  blocks = 16,
  tone = "accent",
  size = "md",
}: AsciiProgressProps) {
  const clamped = Math.min(100, Math.max(0, value));
  const filled = Math.round((clamped / 100) * blocks);

  return (
    <span className="inline-flex items-center gap-3 whitespace-nowrap">
      <span
        aria-hidden="true"
        className={cx(
          "font-mono tracking-[0.04em]",
          size === "lg" ? "text-[15px]" : "text-[14px]",
        )}
      >
        <span className={tone === "success" ? "text-success" : "text-accent"}>
          {"█".repeat(filled)}
        </span>
        <span className="text-line">{"░".repeat(blocks - filled)}</span>
      </span>
      <span
        className={cx(
          "font-mono font-bold",
          size === "lg" ? "text-[16px]" : "text-[14px]",
          tone === "success" ? "text-success" : "text-accent",
        )}
      >
        {clamped}%
      </span>
      <span className="sr-only">{clamped} persen selesai</span>
    </span>
  );
}
