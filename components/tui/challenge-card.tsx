import { PendingChip, StatusChip } from "@/components/tui/tui-chip";

type ChallengeCardProps = {
  index: string;
  title: string;
  meta: string;
  footer: string;
  solved?: boolean;
};

export function ChallengeCard({
  index,
  title,
  meta,
  footer,
  solved = false,
}: ChallengeCardProps) {
  return (
    <article className="relative flex h-[118px] w-full items-start rounded-tui border border-line bg-panel pl-[19px] pr-[17px] pt-[17px]">
      <span className="w-[56px] shrink-0 font-mono text-[22px] font-bold leading-[24px] text-accent">
        {index}
      </span>
      <div className="min-w-0 flex-1">
        <h3 className="truncate font-mono text-[17px] font-bold leading-[24px] text-ink">
          {title}
        </h3>
        <p className="mt-2 truncate font-mono text-[12px] leading-[16px] text-muted">{meta}</p>
        <p className="mt-[15px] truncate font-mono text-[12px] leading-[16px] text-dim">
          {footer}
        </p>
      </div>
      <div className="ml-4 shrink-0">
        {solved ? <StatusChip>SELESAI</StatusChip> : <PendingChip>BELUM</PendingChip>}
      </div>
    </article>
  );
}
