import { cx } from "@/lib/cx";

export type TerminalLine =
  | { kind: "prompt"; cmd: string }
  | { kind: "blank" }
  | {
      kind: "text";
      text: string;
      tone?: "success" | "muted" | "dim" | "accent" | "brand";
    };

type TerminalWindowProps = {
  lines: TerminalLine[];
  title?: string;
  /** Stagger lines in like a boot sequence. Pure CSS, so it also works with JS off. */
  animate?: boolean;
  cursor?: boolean;
  className?: string;
  bodyClassName?: string;
};

const TONE: Record<string, string> = {
  success: "text-success",
  muted: "text-muted",
  dim: "text-dim",
  accent: "text-accent",
  brand: "text-accent font-bold",
};

const LINE_DELAY_MS = 70;

export function TerminalWindow({
  lines,
  title = "terminal linux v86",
  animate = false,
  cursor = true,
  className,
  bodyClassName,
}: TerminalWindowProps) {
  return (
    <div
      className={cx(
        "flex min-h-0 flex-col overflow-hidden rounded-tui border border-accent bg-well",
        className,
      )}
    >
      <div className="flex h-[38px] shrink-0 items-center gap-3 border-b border-line bg-surface px-4">
        <span aria-hidden="true" className="text-[10px] tracking-[0.3em] text-dim">
          ● ● ●
        </span>
        <span className="font-mono text-[13px] font-bold text-muted">{title}</span>
      </div>
      <div
        className={cx(
          "tui-scroll min-h-0 flex-1 overflow-y-auto px-[21px] py-[21px] font-mono text-[14px] leading-[26px]",
          bodyClassName,
        )}
      >
        {lines.map((line, index) => {
          const isLast = index === lines.length - 1;
          const showCursor = isLast && cursor;

          return (
            <div
              key={index}
              style={
                animate ? { animationDelay: `${index * LINE_DELAY_MS}ms` } : undefined
              }
              className={cx(
                "whitespace-pre-wrap break-words",
                animate && "tui-boot",
                line.kind === "text" && TONE[line.tone ?? "success"],
                line.kind === "blank" && "h-[26px]",
              )}
            >
              {line.kind === "blank" ? (
                showCursor ? <Cursor /> : null
              ) : line.kind === "prompt" ? (
                <>
                  <span className="text-accent">pemula@cyberlearn:~$ </span>
                  <span className="text-success">{line.cmd}</span>
                  {showCursor ? <Cursor /> : null}
                </>
              ) : (
                <>
                  {line.text}
                  {showCursor ? <Cursor /> : null}
                </>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function Cursor() {
  return (
    <span aria-hidden="true" className="tui-cursor ml-1 text-accent">
      █
    </span>
  );
}
