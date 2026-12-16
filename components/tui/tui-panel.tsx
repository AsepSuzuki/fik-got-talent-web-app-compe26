import type { ReactNode } from "react";
import { cx } from "@/lib/cx";

type TuiPanelProps = {
  title: string;
  /** Accent border: the primary panel on a screen. */
  active?: boolean;
  /** Right-hand meta in the title bar. Defaults to the ASCII corner `─┐`. */
  aside?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
};

export function TuiPanel({
  title,
  active = false,
  aside,
  children,
  className,
  bodyClassName,
}: TuiPanelProps) {
  return (
    <section
      className={cx(
        "flex min-h-0 flex-col overflow-hidden rounded-tui border bg-panel",
        active ? "border-accent" : "border-line",
        className,
      )}
    >
      <div className="flex h-[34px] shrink-0 items-center justify-between gap-4 border-b border-line bg-surface pl-[13px] pr-[13px]">
        <h2 className="flex min-w-0 items-center gap-2 font-mono text-[13px] font-bold">
          <span aria-hidden="true" className="shrink-0 text-dim">
            ┌─
          </span>
          <span
            className={cx(
              "truncate tracking-[0.02em]",
              active ? "text-accent" : "text-muted",
            )}
          >
            {title}
          </span>
        </h2>
        <span className="shrink-0 font-mono text-[13px] text-muted">
          {aside ?? (
            <span aria-hidden="true" className="text-dim">
              ─┐
            </span>
          )}
        </span>
      </div>
      <div className={cx("min-h-0 flex-1 px-[23px] py-[21px]", bodyClassName)}>
        {children}
      </div>
    </section>
  );
}
