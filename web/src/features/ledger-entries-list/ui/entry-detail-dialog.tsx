import type { LedgerEntry } from '@/entities/ledgers';

import { formatDate } from '@/shared/lib/format-date';
import { Badge } from '@/shared/ui/shadcn/badge';
import { Button } from '@/shared/ui/shadcn/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/shared/ui/shadcn/dialog';

import { canEditEntry } from '../lib/can-edit-entry';
import { canVoidEntry } from '../lib/can-void-entry';
import { periodStatusLabels } from '../lib/period-status-labels';

import { EntryAmountCard } from './entry-amount-card';
import { EntryDetailFields } from './entry-detail-fields';
import { VoidedEntryDetails } from './voided-entry-details';

type EntryDetailDialogProps = {
  entry: LedgerEntry;
  /** "TCB · 7316" */
  fundSourceLabel: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Opens the edit dialog. */
  onEdit: () => void;
  /** Opens the void dialog. */
  onVoid: () => void;
};

export function EntryDetailDialog({
  entry,
  fundSourceLabel,
  open,
  onOpenChange,
  onEdit,
  onVoid,
}: EntryDetailDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] gap-6 overflow-y-auto p-6 sm:max-w-2xl">
        {entry.status === 'voided' ? (
          <VoidedEntryDetails entry={entry} fundSourceLabel={fundSourceLabel} />
        ) : (
          <PostedEntryDetails
            entry={entry}
            fundSourceLabel={fundSourceLabel}
            onEdit={onEdit}
            onVoid={onVoid}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

type PostedEntryDetailsProps = {
  entry: LedgerEntry;
  fundSourceLabel: string;
  onEdit: () => void;
  onVoid: () => void;
};

function PostedEntryDetails({ entry, fundSourceLabel, onEdit, onVoid }: PostedEntryDetailsProps) {
  const subtitle = [
    formatDate(entry.occurredAt),
    entry.category?.name,
    `Kỳ ${entry.ledgerPeriod.name} ${periodStatusLabels[entry.ledgerPeriod.status]}`,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <>
      <DialogHeader className="pr-8">
        <DialogTitle className="text-2xl leading-tight font-bold">{entry.description}</DialogTitle>
        <DialogDescription className="flex flex-wrap items-center gap-2 text-base">
          {subtitle}
          {entry.kind === 'reversal' && <Badge variant="secondary">Bút toán đảo</Badge>}
        </DialogDescription>
      </DialogHeader>

      <EntryAmountCard entry={entry} />

      <EntryDetailFields entry={entry} fundSourceLabel={fundSourceLabel} />

      <DialogFooter className="-mx-6 -mb-6 px-6">
        {canVoidEntry(entry) && (
          <Button variant="outline" size="lg" className="text-destructive" onClick={onVoid}>
            Hủy bút toán
          </Button>
        )}
        {canEditEntry(entry) && (
          <Button variant="outline" size="lg" onClick={onEdit}>
            Chỉnh sửa
          </Button>
        )}
        <DialogClose render={<Button size="lg" />}>Đóng</DialogClose>
      </DialogFooter>
    </>
  );
}
