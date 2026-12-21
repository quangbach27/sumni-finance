import { useSuspenseQuery } from '@tanstack/react-query';
import { cn } from 'cn';
import { ChevronDownIcon } from 'lucide-react';
import type { Ref } from 'react';

import { fundSourceQueries, getFundSourceOwnerLine } from '@/entities/fund-sources';

import { formatNumber } from '@/shared/lib/format-money';
import { Checkbox } from '@/shared/ui/shadcn/checkbox';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/shared/ui/shadcn/collapsible';

type FundSourceSelectorProps = {
  id: string;
  labelid: string;
  /** Selected fund source uuids. */
  value: string[];
  onChange: (uuids: string[]) => void;
  ref?: Ref<HTMLButtonElement>;
  'aria-invalid'?: boolean;
  'aria-describedby'?: string;
};

export function FundSourceSelector({
  id,
  labelid,
  value,
  onChange,
  ref,
  'aria-invalid': ariaInvalid,
  'aria-describedby': ariaDescribedBy,
}: FundSourceSelectorProps) {
  const { data: fundSources } = useSuspenseQuery(fundSourceQueries.list());

  const selected = fundSources.filter((fundSource) => value.includes(fundSource.uuid));
  const openingBalance = selected.reduce((total, fundSource) => total + fundSource.balance, 0);

  // Keeps the list's order, so re-checking a box doesn't leave the form dirty.
  const toggle = (uuid: string, checked: boolean) => {
    onChange(
      fundSources
        .map((fundSource) => fundSource.uuid)
        .filter((other) => (other === uuid ? checked : value.includes(other))),
    );
  };

  return (
    <Collapsible
      id={id}
      role="group"
      aria-labelledby={labelid}
      aria-describedby={ariaDescribedBy}
      defaultOpen
      className={cn('overflow-hidden rounded-lg border', ariaInvalid && 'border-destructive')}
    >
      <CollapsibleTrigger
        ref={ref}
        className="group focus-visible:ring-ring/50 flex w-full items-center justify-between gap-3 px-3 py-2.5 text-left outline-none focus-visible:ring-3 focus-visible:ring-inset"
      >
        <span>
          <span className="text-foreground block font-semibold">
            {selected.length}/{fundSources.length} nguồn quỹ
          </span>
          <span className="text-muted-foreground block">Số dư đầu kỳ</span>
        </span>
        <span className="text-foreground flex items-center gap-3 font-bold tabular-nums">
          {formatNumber(openingBalance)}
          <ChevronDownIcon className="text-muted-foreground size-4 transition-transform group-data-panel-open:rotate-180" />
        </span>
      </CollapsibleTrigger>

      <CollapsibleContent>
        <ul className="divide-y border-t">
          {fundSources.map((fundSource) => {
            const checked = value.includes(fundSource.uuid);

            return (
              <li key={fundSource.uuid}>
                <label
                  className={cn(
                    'text-foreground flex cursor-pointer items-center gap-3 px-3 py-2.5',
                    checked && 'bg-primary/5',
                  )}
                >
                  <Checkbox
                    checked={checked}
                    onCheckedChange={(next) => toggle(fundSource.uuid, next)}
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{fundSource.name}</span>
                    <span className="text-muted-foreground block truncate">
                      {getFundSourceOwnerLine(fundSource)}
                    </span>
                  </span>
                  <span className="shrink-0 font-bold tabular-nums">
                    {formatNumber(fundSource.balance)}
                  </span>
                </label>
              </li>
            );
          })}
        </ul>
      </CollapsibleContent>
    </Collapsible>
  );
}
