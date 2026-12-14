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

  return (
    <div className={cn('flex items-center gap-3', className)}>
      <label htmlFor={id} className="text-muted-foreground shrink-0">
        Nguồn quỹ
      </label>
      <Select items={items} value={value} onValueChange={(next) => next && onChange(next)}>
        <SelectTrigger
          id={id}
          className="w-full min-w-0 text-base font-medium data-[size=default]:h-11 md:w-84"
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent alignItemWithTrigger={false}>
          {items.map((item) => (
            <SelectItem
              key={item.value}
              value={item.value}
              className="focus:bg-primary focus:text-primary-foreground not-data-[variant=destructive]:focus:**:text-primary-foreground py-2 text-base"
            >
              {item.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
