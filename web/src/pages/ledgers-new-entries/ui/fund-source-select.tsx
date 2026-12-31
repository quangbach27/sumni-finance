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
function FundSourceLines({ fundSource }: { fundSource: FundSource }) {
  const { type, name, details } = fundSource;
  const account = getMaskedAccount(fundSource);

  return (
    <span className="flex min-w-0 flex-1 flex-col text-left">
      <span className="truncate text-base font-bold">{name}</span>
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

/** The trigger's content: the field label over "Techcombank •• 7316". */
function SelectedFundSource({ fundSource }: { fundSource: FundSource }) {
  const account = getMaskedAccount(fundSource);

  return (
    <>
      <FundSourceIcon
        type={fundSource.type}
        className="bg-primary text-primary-foreground size-11 border-transparent [&>svg]:size-5"
      />
      <span className="flex min-w-0 flex-1 flex-col gap-0.5 text-left">
        {/* The trigger's aria-label already says this. */}
        <span
          className="text-primary flex items-center gap-1.5 text-xs font-semibold tracking-wider uppercase"
          aria-hidden
        >
          <span className="bg-primary size-1.5 shrink-0 rounded-full" />
          Nguồn quỹ
        </span>
        {/* Only the name truncates: the account number tells similar sources apart. */}
        <span className="text-foreground flex min-w-0 text-base leading-tight font-bold">
          <span className="truncate">{fundSource.name}</span>
          {account && <span className="shrink-0 whitespace-pre"> {account}</span>}
        </span>
      </span>
    </>
  );
}

export function FundSourceSelect({
  periodUuid,
  value,
  onChange,
  className,
}: FundSourceSelectProps) {
  const { data: period } = useSuspenseQuery(ledgerQueries.detail(periodUuid));
  const fundSources = period.statements.map((statement) => statement.fundSource);
  const items = fundSources.map(({ uuid, name }) => ({ value: uuid, label: name }));
  const selected = fundSources.find((fundSource) => fundSource.uuid === value);

  return (
    <Select items={items} value={value} onValueChange={(next) => next && onChange(next)}>
      <SelectTrigger
        aria-label="Nguồn quỹ"
        title={selected?.name}
        className={cn(
          'border-primary/20 bg-primary/5 hover:bg-primary/10 dark:bg-primary/10 dark:hover:bg-primary/20 [&>svg]:text-primary w-full min-w-0 gap-3 rounded-xl py-2 pr-4 pl-2 data-[size=default]:h-auto [&>svg]:size-5',
          className,
        )}
      >
        {/* The shadcn trigger clamps its value to one line; this one has two. */}
        <SelectValue className="line-clamp-none! flex! min-w-0 gap-3!">
          {() => selected && <SelectedFundSource fundSource={selected} />}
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
            <FundSourceLines fundSource={fundSource} />
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
