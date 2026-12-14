import { type ReactNode, useState } from 'react';

import { useQuery, useSuspenseQuery } from '@tanstack/react-query';
import { Link, useNavigate } from '@tanstack/react-router';
import { ArrowLeftIcon, PlusIcon } from 'lucide-react';

import { categoryQueries, ledgerEntryQueries, ledgerQueries } from '@/entities/ledgers';

import { useIsMobile } from '@/shared/lib/hooks/use-mobile';
import { getErrorMessage } from '@/shared/model/error-message';
import { Button } from '@/shared/ui/shadcn/button';
import { toast } from '@/shared/ui/shadcn/toast';

import { usePostLedgerEntries } from '../api/use-post-ledger-entries';
import { isRowEmpty } from '../model/draft-row';
import { type EntryRowSchema, entryRowSchema } from '../model/schema';
import { useEntriesDraft } from '../model/use-entries-draft';

import { BalanceSummary, CompactBalanceSummary } from './balance-summary';
import { ConfirmSaveDialog } from './confirm-save-dialog';
import { DiscardDraftDialog } from './discard-draft-dialog';
import { EntriesGrid } from './entries-grid';

type EntriesEditorProps = {
  periodUuid: string;
  fundSourceUuid: string;
  /** The Nguồn quỹ picker; switching it remounts this editor. */
  fundSourcePicker: ReactNode;
};

/** The draft grid of one fund source, with its balance effect and save actions. */
export function EntriesEditor({
  periodUuid,
  fundSourceUuid,
  fundSourcePicker,
}: EntriesEditorProps) {
  const isMobile = useIsMobile();
  const navigate = useNavigate();
  const { data: period } = useSuspenseQuery(ledgerQueries.detail(periodUuid));
  const { data: categories } = useSuspenseQuery(categoryQueries.list());
  const { data: latestEntries } = useQuery(
    ledgerEntryQueries.list({ fund_source_uuid: fundSourceUuid, page_size: 1 }),
  );
  const { mutateAsync, isPending } = usePostLedgerEntries(periodUuid);

  const { rows, setRows, addRows, clear } = useEntriesDraft(periodUuid);
  const [checkedRowIds, setCheckedRowIds] = useState<ReadonlySet<string>>(() => new Set());
  const [discardOpen, setDiscardOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const fundSource = period.statements.find(
    (statement) => statement.fundSource.uuid === fundSourceUuid,
  )?.fundSource;
  const filledRows = rows.filter((row) => !isRowEmpty(row));
  const totalInflow = filledRows.reduce((sum, row) => sum + (row.inflow ?? 0), 0);
  const totalOutflow = filledRows.reduce((sum, row) => sum + (row.outflow ?? 0), 0);
  const balances = { currentBalance: fundSource?.balance ?? 0, totalInflow, totalOutflow };

  const goBack = () => navigate({ to: '/ledgers/$uuid', params: { uuid: periodUuid } });

  const handleCancel = () => {
    if (filledRows.length > 0) setDiscardOpen(true);
    else goBack();
  };

  const handleDiscard = () => {
    clear();
    setDiscardOpen(false);
    goBack();
  };

  const parseRows = () => {
    const validRows: EntryRowSchema[] = [];
    for (const row of filledRows) {
      const result = entryRowSchema.safeParse(row);
      if (result.success) validRows.push(result.data);
    }
    return validRows;
  };

  // Invalid rows are reported right away; valid ones wait for the user's confirmation.
  const handleSave = () => {
    const invalidCount = filledRows.length - parseRows().length;
    if (invalidCount > 0) {
      setCheckedRowIds((prev) => new Set([...prev, ...filledRows.map((row) => row.id)]));
      toast.add({
        title: 'Chưa thể lưu',
        description: `${invalidCount} dòng còn thiếu hoặc sai thông tin, di chuột vào ô bị tô đỏ để xem chi tiết.`,
        type: 'error',
      });
      return;
    }
    setConfirmOpen(true);
  };

  const handleConfirmSave = async () => {
    const validRows = parseRows();

    try {
      await mutateAsync({ fundSourceUuid, rows: validRows });
    } catch (error) {
      setConfirmOpen(false);
      toast.add({
        title: 'Không thể lưu bút toán',
        description: <span className="whitespace-pre-line">{getErrorMessage(error)}</span>,
        type: 'error',
      });
      return;
    }

    setConfirmOpen(false);

    clear();
    toast.add({
      title: `Đã lưu ${validRows.length} bút toán`,
      description: fundSource?.name,
      type: 'success',
    });
    goBack();
  };

  const saveLabel = `Lưu ${filledRows.length} bút toán`;

  const grid = (
    <EntriesGrid
      rows={rows}
      onChange={setRows}
      categories={categories}
      openDate={period.openDate}
      closeDate={period.closeDate}
      latestEntry={latestEntries?.items[0]}
      checkedRowIds={checkedRowIds}
      isMobile={isMobile}
    />
  );

  const dialogs = (
    <>
      <DiscardDraftDialog
        open={discardOpen}
        onOpenChange={setDiscardOpen}
        onDiscard={handleDiscard}
      />
      <ConfirmSaveDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        onConfirm={handleConfirmSave}
        isPending={isPending}
        entryCount={filledRows.length}
        fundSourceName={fundSource?.name}
        {...balances}
      />
    </>
  );

  if (isMobile) {
    return (
      <div className="flex min-h-0 flex-1 flex-col">
        <div className="relative flex h-14 shrink-0 items-center justify-center border-b px-4">
          <Button
            variant="ghost"
            size="icon"
            className="absolute left-2"
            aria-label="Quay lại"
            nativeButton={false}
            render={<Link to="/ledgers/$uuid" params={{ uuid: periodUuid }} />}
          >
            <ArrowLeftIcon />
          </Button>
          <h1 className="text-lg font-bold">Ghi bút toán</h1>
        </div>
        <div className="shrink-0 border-b p-4">{fundSourcePicker}</div>
        {grid}
        <div className="bg-background flex shrink-0 flex-col gap-4 border-t p-4">
          <CompactBalanceSummary {...balances} />
          <Button
            size="lg"
            className="h-12 w-full text-base"
            disabled={filledRows.length === 0 || isPending}
            onClick={handleSave}
          >
            {saveLabel}
          </Button>
        </div>
        {dialogs}
      </div>
    );
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-5">
      <div className="flex shrink-0 items-end justify-between gap-6">
        <div className="flex flex-col gap-4">
          <h1 className="text-4xl font-bold">Ghi bút toán</h1>
          {fundSourcePicker}
        </div>
        <BalanceSummary {...balances} />
      </div>

      {grid}

      <div className="flex shrink-0 items-center justify-between gap-4">
        <Button variant="ghost" onClick={addRows}>
          <PlusIcon data-icon="inline-start" />
          Thêm 10 dòng
        </Button>
        <div className="flex items-center gap-3">
          <Button variant="outline" size="lg" onClick={handleCancel} disabled={isPending}>
            Hủy bỏ
          </Button>
          <Button size="lg" disabled={filledRows.length === 0 || isPending} onClick={handleSave}>
            {saveLabel}
          </Button>
        </div>
      </div>
      {dialogs}
    </div>
  );
}
