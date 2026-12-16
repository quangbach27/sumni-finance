import { useState } from 'react';

import { BanIcon, EyeIcon, MoreHorizontalIcon } from 'lucide-react';

import type { LedgerEntry } from '@/entities/ledgers';

import { Button } from '@/shared/ui/shadcn/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/shared/ui/shadcn/dropdown-menu';

import { canVoidEntry } from '../lib/can-void-entry';

import { EntryDetailDialog } from './entry-detail-dialog';
import { VoidEntryDialog } from './void-entry-dialog';

type OpenDialog = 'detail' | 'void' | null;

type EntryRowActionsProps = {
  entry: LedgerEntry;
  /** "TCB · 7316" */
  fundSourceLabel: string;
};

/** The row's "⋯" menu: view the entry, or void it. */
export function EntryRowActions({ entry, fundSourceLabel }: EntryRowActionsProps) {
  const [openDialog, setOpenDialog] = useState<OpenDialog>(null);
  // Mounted from the first open on, so the close animation can play.
  const [hasOpened, setHasOpened] = useState(false);

  const show = (dialog: Exclude<OpenDialog, null>) => {
    setHasOpened(true);
    setOpenDialog(dialog);
  };
  const handleOpenChange = (open: boolean) => {
    if (!open) setOpenDialog(null);
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={`Thao tác bút toán ${entry.description}`}
            />
          }
        >
          <MoreHorizontalIcon />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-60 p-1.5">
          <DropdownMenuItem className="gap-2.5 px-2 py-2" onClick={() => show('detail')}>
            <EyeIcon />
            Xem chi tiết
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            variant="destructive"
            className="gap-2.5 px-2 py-2"
            disabled={!canVoidEntry(entry)}
            onClick={() => show('void')}
          >
            <BanIcon />
            Hủy bút toán
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      {hasOpened && (
        <>
          <EntryDetailDialog
            entry={entry}
            fundSourceLabel={fundSourceLabel}
            open={openDialog === 'detail'}
            onOpenChange={handleOpenChange}
            onVoid={() => show('void')}
          />
          <VoidEntryDialog
            entry={entry}
            fundSourceLabel={fundSourceLabel}
            open={openDialog === 'void'}
            onOpenChange={handleOpenChange}
          />
        </>
      )}
    </>
  );
}
