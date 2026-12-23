import { useId } from 'react';

import { useSuspenseQuery } from '@tanstack/react-query';
import { cn } from 'cn';

import type { FundSource } from '@/entities/fund-sources';
import { ledgerQueries } from '@/entities/ledgers';

import { maskExceptLast } from '@/shared/lib/mask-value';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/shared/ui/shadcn/select';

type FundSourceSelectProps = {
  periodUuid: string;
  value: string;
  onChange: (fundSourceUuid: string) => void;
  className?: string;
};

/** "Techcombank · ••7316", or just the name when there is no account number. */
const getLabel = ({ name, details }: FundSource) =>
  [name, maskExceptLast(details.accountNumber, { maskChar: '•', maskLength: 2, separator: '' })]
    .filter(Boolean)
    .join(' · ');

export function FundSourceSelect({
  periodUuid,
  value,
  onChange,
  className,
}: FundSourceSelectProps) {
  const id = useId();
  const { data: period } = useSuspenseQuery(ledgerQueries.detail(periodUuid));
  const items = period.statements.map(({ fundSource }) => ({
    value: fundSource.uuid,
    label: getLabel(fundSource),
  }));
  const selectedLabel = items.find((item) => item.value === value)?.label;

  return (
    <div className={cn('flex items-center gap-3', className)}>
      <label htmlFor={id} className="text-muted-foreground shrink-0">
        Nguồn quỹ
      </label>
      <Select items={items} value={value} onValueChange={(next) => next && onChange(next)}>
        <SelectTrigger
          id={id}
          title={selectedLabel}
          className="w-full min-w-0 text-base data-[size=default]:h-11 md:w-84"
        >
          <SelectValue className="min-w-0">
            {() => <span className="min-w-0 truncate">{selectedLabel}</span>}
          </SelectValue>
        </SelectTrigger>
        <SelectContent
          align="start"
          alignItemWithTrigger={false}
          className="w-auto max-w-(--available-width) min-w-(--anchor-width)"
        >
          {items.map((item) => (
            <SelectItem key={item.value} value={item.value} className="py-2 text-base">
              <span className="min-w-0 truncate">{item.label}</span>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
