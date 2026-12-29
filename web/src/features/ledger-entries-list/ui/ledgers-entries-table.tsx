import { cn } from 'cn';

import { MemberLabel } from '@/entities/members';

import { formatDate } from '@/shared/lib/format-date';
import { formatNumber } from '@/shared/lib/format-money';
import { Badge } from '@/shared/ui/shadcn/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/shared/ui/shadcn/table';

import type { EntriesScope } from '../model/entries-scope';
import { getFundSourceDisplay, useFundSourceDisplays } from '../model/use-fund-source-displays';
import { useLedgerEntriesQuery } from '../model/use-ledger-entries-query';

import { EntryRowActions } from './entry-row-actions';
import { TagChip } from './tag-chip';

type LedgersEntriesTableProps = {
  scope: EntriesScope;
};

/**
 * The rows of the entries list. Render it as `LedgerEntriesList`'s children.
 * A period shows each entry's fund source; a fund source shows its balance after each entry.
 */
export function LedgersEntriesTable({ scope }: LedgersEntriesTableProps) {
  const { data } = useLedgerEntriesQuery(scope);
  const fundSources = useFundSourceDisplays(scope);
  const isPeriod = scope.kind === 'period';

  const entries = data?.items ?? [];

  return (
    <Table className="text-sm">
      <TableHeader className="bg-muted sticky top-0 z-10">
        <TableRow className="border-b-0 shadow-[inset_0_-1px_0_var(--color-border)] hover:bg-transparent">
          <TableHead className="text-muted-foreground h-10 pl-4 font-medium">Ngày</TableHead>
          <TableHead className="text-muted-foreground font-medium">Nội dung</TableHead>
          <TableHead className="text-muted-foreground font-medium">Danh mục</TableHead>
          <TableHead className="text-muted-foreground font-medium">Thành viên</TableHead>
          {isPeriod && (
            <TableHead className="text-muted-foreground font-medium">Nguồn quỹ</TableHead>
          )}
          <TableHead className="text-muted-foreground text-right font-medium">Nợ</TableHead>
          <TableHead className="text-muted-foreground text-right font-medium">Có</TableHead>
          {!isPeriod && (
            <TableHead className="text-muted-foreground text-right font-medium">Số dư</TableHead>
          )}
          <TableHead className="w-14 pr-4">
            <span className="sr-only">Thao tác</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {entries.map((entry) => {
          const fundSource = getFundSourceDisplay(fundSources, entry);
          const isVoided = entry.status === 'voided';
          const isInflow = entry.direction === 'inflow';

          return (
            <TableRow
              key={entry.uuid}
              className={cn(isVoided && 'text-muted-foreground line-through')}
            >
              <TableCell className="text-muted-foreground h-12 pl-4 tabular-nums">
                {formatDate(entry.occurredAt)}
              </TableCell>
              <TableCell className="min-w-56 font-medium whitespace-normal">
                <span className="flex flex-col gap-1">
                  <span>{entry.description}</span>
                  {isVoided && (
                    <div className="space-x-2">
                      <Badge variant="destructive">Đã hủy</Badge>
                      <span className="text-muted-foreground">{entry.voidedReason}</span>
                    </div>
                  )}
                </span>
              </TableCell>
              <TableCell>
                <div className={cn('flex flex-col items-start gap-1', isVoided && 'line-through')}>
                  <span>{entry.category?.name ?? '—'}</span>
                  {entry.tag && <TagChip name={entry.tag.name} className="text-muted-foreground" />}
                </div>
              </TableCell>
              <TableCell>
                {entry.member ? (
                  <MemberLabel member={entry.member} className="max-w-48" />
                ) : (
                  <span className="text-muted-foreground">—</span>
                )}
              </TableCell>
              {isPeriod && (
                <TableCell>
                  <span className="inline-flex items-center gap-2 font-medium">
                    <span
                      aria-hidden
                      className={cn(
                        'size-2 shrink-0 rounded-full',
                        fundSource.colorClassName ?? 'bg-muted-foreground',
                      )}
                    />
                    {fundSource.label}
                  </span>
                </TableCell>
              )}
              <AmountCell value={isInflow ? entry.amount : undefined} className="text-primary" />
              <AmountCell
                value={isInflow ? undefined : entry.amount}
                className="text-destructive"
              />
              {!isPeriod && (
                <TableCell className="text-right font-semibold tabular-nums">
                  {formatNumber(entry.balanceAfter)}
                </TableCell>
              )}
              <TableCell className="pr-4 text-right">
                <EntryRowActions entry={entry} fundSourceLabel={fundSource.label} />
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}

function AmountCell({ value, className }: { value?: number; className: string }) {
  return (
    <TableCell className="text-right tabular-nums">
      {value === undefined ? (
        <span className="text-muted-foreground">—</span>
      ) : (
        <span className={cn('font-medium', className)}>{formatNumber(value)}</span>
      )}
    </TableCell>
  );
}
