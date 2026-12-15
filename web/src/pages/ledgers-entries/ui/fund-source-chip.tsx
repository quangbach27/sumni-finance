import { cn } from 'cn';

import type { FundSource } from '@/entities/fund-sources';

import { maskExceptLast } from '@/shared/lib/mask-value';

type FundSourceChipProps = {
  fundSource: FundSource;
  colorClassName: string;
};

/** "TCB · 7316" for a bank account, otherwise just the name. */
const getLabel = ({ type, name, details }: FundSource) => {
  const lastDigits = maskExceptLast(details.accountNumber, { maskLength: 0, separator: '' });
  if (type !== 'bank' || !lastDigits) return name;

  return `${details.bankShortName ?? name} · ${lastDigits}`;
};

export function FundSourceChip({ fundSource, colorClassName }: FundSourceChipProps) {
  return (
    <span className="bg-background inline-flex h-8 items-center gap-2 rounded-full border px-3 text-sm">
      <span className={cn('size-2 shrink-0 rounded-full', colorClassName)} aria-hidden="true" />
      {getLabel(fundSource)}
    </span>
  );
}
