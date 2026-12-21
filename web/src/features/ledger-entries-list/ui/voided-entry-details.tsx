import { Suspense } from 'react';

import { MemberName } from '@/entities/identities';
import type { LedgerEntry } from '@/entities/ledgers';

import { formatDate, formatDateTime } from '@/shared/lib/format-date';
import { formatVnd } from '@/shared/lib/format-money';
import { Badge } from '@/shared/ui/shadcn/badge';
import { Button } from '@/shared/ui/shadcn/button';
import {
  DialogClose,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/shared/ui/shadcn/dialog';
import { Skeleton } from '@/shared/ui/shadcn/skeleton';

import { EntryDetailFields } from './entry-detail-fields';
import { ReversalEntryFields } from './reversal-entry-fields';
import { VoidSummaryFooterRow, VoidSummaryTable } from './void-summary-table';

type VoidedEntryDetailsProps = {
  entry: LedgerEntry;
  /** "TCB · 7316" */
  fundSourceLabel: string;
};

/** The detail dialog's content for a voided entry. Read-only. */
export function VoidedEntryDetails({ entry, fundSourceLabel }: VoidedEntryDetailsProps) {
  const subtitle = [formatDate(entry.occurredAt), entry.category?.name, entry.tag?.name]
    .filter(Boolean)
    .join(' · ');

  return (
    <>
      <DialogHeader className="pr-8">
        <DialogTitle className="flex flex-wrap items-center gap-3 text-2xl leading-tight font-bold">
          <span className="text-muted-foreground line-through">{entry.description}</span>
          <Badge variant="outline" className="border-destructive text-destructive h-6 text-sm">
            Đã hủy
          </Badge>
        </DialogTitle>
        <DialogDescription className="text-base">{subtitle}</DialogDescription>
      </DialogHeader>

      <VoidSummaryTable
        entry={entry}
        reversalDate={entry.voidedAt ? formatDate(entry.voidedAt) : '—'}
        reversalDetails={
          entry.reversedByEntryUuid && (
            <Suspense fallback={<Skeleton className="my-4 h-32 rounded-lg" />}>
              <ReversalEntryFields
                reversalUuid={entry.reversedByEntryUuid}
                originalDescription={entry.description}
                fundSourceLabel={fundSourceLabel}
              />
            </Suspense>
          )
        }
      >
        <VoidSummaryFooterRow
          className="bg-muted/50"
          label="Ảnh hưởng ròng lên số dư"
          value={<span className="font-bold">{formatVnd(0)}</span>}
        />
      </VoidSummaryTable>

      <section className="border-destructive/30 bg-destructive/5 flex flex-col gap-2 rounded-xl border p-5">
        <h3 className="text-destructive text-sm font-semibold uppercase">Lý do hủy</h3>
        <p className="text-lg font-medium wrap-break-word">{entry.voidedReason ?? '—'}</p>
        {(entry.voidedBy || entry.voidedAt) && (
          <p className="text-muted-foreground">
            {entry.voidedBy && <MemberName userId={entry.voidedBy} />}
            {entry.voidedBy && entry.voidedAt && ' · '}
            {entry.voidedAt && formatDateTime(entry.voidedAt)}
          </p>
        )}
      </section>

      <section className="flex flex-col gap-4">
        <h3 className="text-muted-foreground text-sm font-semibold uppercase">
          Thông tin bút toán gốc
        </h3>
        <EntryDetailFields entry={entry} fundSourceLabel={fundSourceLabel} />
      </section>

      <DialogFooter className="-mx-6 -mb-6 items-center px-6 sm:justify-between">
        <p className="text-muted-foreground">Chỉ để xem. Không tính vào tổng thu chi của kỳ.</p>
        <DialogClose render={<Button size="lg" />}>Đóng</DialogClose>
      </DialogFooter>
    </>
  );
}
