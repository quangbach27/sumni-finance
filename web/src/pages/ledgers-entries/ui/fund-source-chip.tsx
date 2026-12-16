import { cn } from 'cn';

import { type FundSource, getFundSourceShortLabel } from '@/entities/fund-sources';

type FundSourceChipProps = {
  fundSource: FundSource;
  colorClassName: string;
};

export function FundSourceChip({ fundSource, colorClassName }: FundSourceChipProps) {
  return (
    <span className="bg-background inline-flex h-8 items-center gap-2 rounded-full border px-3 text-sm">
      <span className={cn('size-2 shrink-0 rounded-full', colorClassName)} aria-hidden="true" />
      {getFundSourceShortLabel(fundSource)}
    </span>
  );
}
