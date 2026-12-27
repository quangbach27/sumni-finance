import { useId } from 'react';

import { useSuspenseQuery } from '@tanstack/react-query';
import { cn } from 'cn';

import { type FundSource, FundSourceIcon, getFundSourceSubtitle } from '@/entities/fund-sources';
import { ledgerQueries } from '@/entities/ledgers';

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/shared/ui/shadcn/select';

import { getMaskedAccount } from '../lib/fund-source-label';

type FundSourceSelectProps = {
  periodUuid: string;
  value: string;
  onChange: (fundSourceUuid: string) => void;
  className?: string;
};

/** The name over "Ngân hàng TCB · TK •• 7316"; phones show only the bank's short name. */
function FundSourceLines({
  fundSource,
  nameClassName,
}: {
  fundSource: FundSource;
  nameClassName?: string;
}) {
  const { type, name, details } = fundSource;
  const account = getMaskedAccount(fundSource);

  return (
    <span className="flex min-w-0 flex-1 flex-col text-left">
      <span className={cn('truncate font-bold', nameClassName)}>{name}</span>
      {/* Only the bank or holder truncates: the account number tells similar sources apart. */}
      <span className="text-muted-foreground flex min-w-0 text-sm">
        <span className="truncate">
          {type === 'bank' && details.bankShortName ? (
            <>
              <span className="max-md:hidden">Ngân hàng </span>
              {details.bankShortName}
            </>
          ) : (
            getFundSourceSubtitle(fundSource)
          )}
        </span>
        {account && (
          <span className="shrink-0 whitespace-pre">
            {' · '}
            <span className="text-foreground font-semibold">{account}</span>
          </span>
        )}
      </span>
    </span>
  );
}

const iconClassName = 'bg-primary text-primary-foreground border-transparent';

export function FundSourceSelect({
  periodUuid,
  value,
  onChange,
  className,
}: FundSourceSelectProps) {
  const id = useId();
  const { data: period } = useSuspenseQuery(ledgerQueries.detail(periodUuid));
  const fundSources = period.statements.map((statement) => statement.fundSource);
  const items = fundSources.map(({ uuid, name }) => ({ value: uuid, label: name }));
  const selected = fundSources.find((fundSource) => fundSource.uuid === value);

  return (
    <div className={cn('flex min-w-0 items-center gap-4', className)}>
      {selected && (
        <FundSourceIcon
          type={selected.type}
          className={cn(iconClassName, 'size-14 rounded-xl max-md:hidden [&>svg]:size-6')}
        />
      )}
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <label
          htmlFor={id}
          className="text-primary flex items-center gap-2 text-xs font-semibold tracking-wider uppercase"
        >
          <span className="bg-primary size-2 shrink-0 rounded-full" aria-hidden />
          Nguồn quỹ đang ghi
        </label>
        <Select items={items} value={value} onValueChange={(next) => next && onChange(next)}>
          <SelectTrigger
            id={id}
            title={selected?.name}
            className="border-primary bg-background dark:bg-background dark:hover:bg-background [&>svg]:text-primary w-full min-w-0 gap-3 px-2 py-2 data-[size=default]:h-auto md:px-4 [&>svg]:size-5"
          >
            {/* The shadcn trigger clamps its value to one line; this one has two. */}
            <SelectValue className="line-clamp-none! flex! min-w-0 gap-3!">
              {() =>
                selected && (
                  <>
                    <FundSourceIcon
                      type={selected.type}
                      className={cn(iconClassName, 'size-11 md:hidden [&>svg]:size-5')}
                    />
                    <FundSourceLines
                      fundSource={selected}
                      nameClassName="text-foreground text-lg leading-tight"
                    />
                  </>
                )
              }
            </SelectValue>
          </SelectTrigger>
          <SelectContent
            align="start"
            alignItemWithTrigger={false}
            className="w-auto max-w-(--available-width) min-w-(--anchor-width)"
          >
            {fundSources.map((fundSource) => (
              <SelectItem key={fundSource.uuid} value={fundSource.uuid} className="py-2">
                <FundSourceIcon type={fundSource.type} />
                <FundSourceLines fundSource={fundSource} nameClassName="text-base" />
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}
