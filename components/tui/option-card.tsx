import { cx } from "@/lib/cx";

type OptionCardProps = {
  title: string;
  description: string;
  selected: boolean;
  onSelect: () => void;
};

export function OptionCard({ title, description, selected, onSelect }: OptionCardProps) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onSelect}
      className={cx(
        "relative flex h-[92px] w-full shrink-0 items-start rounded-tui border pl-[17px] pr-5 pt-[18px] text-left transition-colors",
        selected
          ? "border-accent bg-surface"
          : "border-line bg-panel hover:border-dim hover:bg-[#1a2225]",
      )}
    >
      {selected ? (
        <span
          aria-hidden="true"
          className="absolute inset-y-0 left-0 w-1 rounded-l-[3px] bg-accent"
        />
      ) : null}
      <span
        aria-hidden="true"
        className={cx(
          "w-[46px] shrink-0 pt-[2px] font-mono text-[13px]",
          selected ? "text-accent" : "text-dim",
        )}
      >
        {selected ? "[x]" : "[ ]"}
      </span>
      <span className="min-w-0">
        <span className="block font-mono text-[16px] font-bold text-ink">{title}</span>
        <span className="mt-1 block max-w-[688px] font-mono text-[12px] leading-[18px] text-muted">
          {description}
        </span>
      </span>
    </button>
  );
}
