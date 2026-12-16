type TuiCheckboxProps = {
  checked: boolean;
  onChange: (next: boolean) => void;
  children: string;
};

export function TuiCheckbox({ checked, onChange, children }: TuiCheckboxProps) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="flex items-start gap-2 text-left font-mono text-[12px] leading-[18px] text-muted hover:text-ink"
    >
      <span aria-hidden="true" className={checked ? "text-accent" : "text-dim"}>
        {checked ? "[x]" : "[ ]"}
      </span>
      <span>{children}</span>
    </button>
  );
}
