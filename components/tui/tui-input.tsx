import type { InputHTMLAttributes } from "react";
import { cx } from "@/lib/cx";

type TuiInputProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "className" | "size"
> & {
  id: string;
  label?: string;
  hint?: string;
  error?: string;
  size?: "md" | "lg";
  /** Flag fields read as terminal input: green placeholder and value. */
  tone?: "default" | "flag";
};

export function TuiInput({
  id,
  label,
  hint,
  error,
  size = "md",
  tone = "default",
  ...input
}: TuiInputProps) {
  return (
    <div className="w-full">
      {label ? (
        <label
          htmlFor={id}
          className="mb-2 block font-mono text-[12px] font-bold uppercase tracking-[0.08em] text-muted"
        >
          {label}
        </label>
      ) : null}
      <div
        className={cx(
          "flex items-center gap-2 rounded-tui border border-line bg-well px-3 transition-colors focus-within:border-accent",
          size === "lg" ? "h-12" : "h-11",
          error && "border-danger",
        )}
      >
        <span aria-hidden="true" className="font-mono text-[13px] text-dim">
          &gt;
        </span>
        <input
          id={id}
          aria-invalid={error ? true : undefined}
          className={cx(
            "h-full w-full min-w-0 bg-transparent font-mono text-[13px] placeholder:text-dim focus:outline-none",
            tone === "flag"
              ? "text-success placeholder:text-success"
              : "text-ink placeholder:text-muted",
          )}
          {...input}
        />
      </div>
      {error ? (
        <p className="mt-2 font-mono text-[12px] leading-[18px] text-danger">
          <span aria-hidden="true">[!] </span>
          {error}
        </p>
      ) : hint ? (
        <p className="mt-2 font-mono text-[12px] leading-[18px] text-dim">{hint}</p>
      ) : null}
    </div>
  );
}
