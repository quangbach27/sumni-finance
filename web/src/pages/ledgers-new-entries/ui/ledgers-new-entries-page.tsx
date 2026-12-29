import { useState } from 'react';

import { useQuery, useSuspenseQuery } from '@tanstack/react-query';
import { getRouteApi, Link, useNavigate } from '@tanstack/react-router';
import { ArrowLeftIcon, BookOpenIcon, ListTreeIcon, LockIcon, PlusIcon } from 'lucide-react';

import { categoryQueries, ledgerEntryQueries, ledgerQueries } from '@/entities/ledgers';

import { useIsMobile } from '@/shared/lib/hooks/use-mobile';
import { ApiError } from '@/shared/model/api-error';
import { getErrorMessage } from '@/shared/model/error-message';
import { ContentLayout } from '@/shared/ui/layout/content-layout';
import { Button } from '@/shared/ui/shadcn/button';
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/shared/ui/shadcn/empty';
import { toast } from '@/shared/ui/shadcn/toast';

import { usePostLedgerEntries } from '../api/use-post-ledger-entries';
import { getSaveTargetLabel } from '../lib/fund-source-label';
import { isRowEmpty } from '../model/draft-row';
import { type EntryRowSchema, entryRowSchema } from '../model/schema';
import { useEntriesDraft } from '../model/use-entries-draft';

import { CompactBalanceSummary } from './balance-summary';
import { ConfirmSaveDialog } from './confirm-save-dialog';
import { DiscardDraftDialog } from './discard-draft-dialog';
import { EntriesGrid, type RejectedMember } from './entries-grid';
import { FundSourceBar } from './fund-source-bar';

const route = getRouteApi('/_app/ledgers_/$uuid/entries/new');

/** Backend error slug -> the message shown on the row's member. */
const MEMBER_ERRORS: Record<string, string> = {
  'member-inactive': 'Thành viên đã ngừng hoạt động',
  'member-not-found': 'Thành viên không còn tồn tại',
};

/** The draft grid of one period's fund source, with its balance effect and save actions. */
export function LedgersNewEntriesPage() {
  const { uuid: periodUuid } = route.useParams();
  const navigate = useNavigate();
  const isMobile = useIsMobile();
  const { data: period } = useSuspenseQuery(ledgerQueries.detail(periodUuid));
  const { data: categories } = useSuspenseQuery(categoryQueries.list());
  const [fundSourceUuid, setFundSourceUuid] = useState(
    () => period.statements[0]?.fundSource.uuid ?? '',
  );

  const { data: latestEntries } = useQuery({
    ...ledgerEntryQueries.list({
      fund_source_uuid: fundSourceUuid,
      page_size: 1,
      kind: 'normal',
      status: 'posted',
    }),
    enabled: Boolean(fundSourceUuid),
  });
  const { mutateAsync, isPending } = usePostLedgerEntries(periodUuid);

  // The route remounts this page per period, so each period loads its own draft.
  const { rows, setRows, addRows, clear } = useEntriesDraft(periodUuid);
  const [checkedRowIds, setCheckedRowIds] = useState<ReadonlySet<string>>(() => new Set());
  const [rejectedMembers, setRejectedMembers] = useState<ReadonlyMap<string, RejectedMember>>(
    () => new Map(),
  );
  const [discardOpen, setDiscardOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  if (period.status !== 'opened' || !fundSourceUuid) {
    return (
      <Empty className="mx-auto mt-10 max-w-lg">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <LockIcon />
          </EmptyMedia>
          <EmptyTitle>Không thể ghi bút toán</EmptyTitle>
          <EmptyDescription>
            {period.status !== 'opened'
              ? `${period.name} đã đóng, chỉ kỳ đang mở mới ghi được bút toán.`
              : `${period.name} chưa có nguồn quỹ nào.`}
          </EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button variant="outline" nativeButton={false} render={<Link to="/ledgers" />}>
            Về Sổ cái
          </Button>
        </EmptyContent>
      </Empty>
    );
  }

  const fundSource = period.statements.find(
    (statement) => statement.fundSource.uuid === fundSourceUuid,
  )?.fundSource;
  const filledRows = rows.filter((row) => !isRowEmpty(row));
  const totalInflow = filledRows.reduce((sum, row) => sum + (row.inflow ?? 0), 0);
  const totalOutflow = filledRows.reduce((sum, row) => sum + (row.outflow ?? 0), 0);
  const balances = { currentBalance: fundSource?.balance ?? 0, totalInflow, totalOutflow };

  const goBack = () => navigate({ to: '/ledgers/$uuid/entries', params: { uuid: periodUuid } });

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

  /** Marks the rows whose member the server refused. Returns false when there are none. */
  const showRejectedMembers = (error: unknown) => {
    const rejected = new Map<string, RejectedMember>();
    for (const detail of error instanceof ApiError ? error.details : []) {
      // `entity_id` is the entry's index in the request, which holds the filled rows in order.
      const row = filledRows[Number(detail.entity_id)];
      const message = MEMBER_ERRORS[detail.error_slug];
      if (row?.member && message) rejected.set(row.id, { memberUuid: row.member.uuid, message });
    }
    setRejectedMembers(rejected);
    return rejected.size > 0;
  };

  const handleConfirmSave = async () => {
    const validRows = parseRows();

    try {
      await mutateAsync({ fundSourceUuid, rows: validRows });
    } catch (error) {
      setConfirmOpen(false);
      const description = showRejectedMembers(error)
        ? 'Chưa có bút toán nào được lưu. Vui lòng kiểm tra các ô Thành viên bị tô đỏ.'
        : getErrorMessage(error);
      toast.add({
        title: 'Không thể lưu bút toán',
        description: <span className="whitespace-pre-line">{description}</span>,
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

  return (
    <ContentLayout
      // Fills the content area, so the grid can take the height left between header and footer.
      className="flex min-h-0 flex-1 flex-col p-0 md:gap-5 md:p-6"
      title="Ghi bút toán"
      // On mobile these are in the title bar: the layout's bottom bar would cover the save footer.
      additionalActions={
        !isMobile && (
          <>
            <Button
              variant="outline"
              size="lg"
              nativeButton={false}
              render={<Link to="/ledgers/categories" />}
            >
              <ListTreeIcon data-icon="inline-start" />
              Danh mục
            </Button>
            <Button
              variant="outline"
              size="lg"
              nativeButton={false}
              render={
                <Link
                  to="/ledgers/$uuid/entries"
                  params={{ uuid: periodUuid }}
                  search={{ fundSourceUuid }}
                />
              }
            >
              <BookOpenIcon data-icon="inline-start" />
              Xem bút toán
            </Button>
          </>
        )
      }
    >
      {/* Mobile title bar */}
      <div className="relative flex h-14 shrink-0 items-center justify-center border-b px-4 md:hidden">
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
        <div className="absolute right-2 flex">
          <Button
            variant="ghost"
            size="icon"
            aria-label="Danh mục"
            nativeButton={false}
            render={<Link to="/ledgers/categories" />}
          >
            <ListTreeIcon />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Xem bút toán"
            nativeButton={false}
            render={
              <Link
                to="/ledgers/$uuid/entries"
                params={{ uuid: periodUuid }}
                search={{ fundSourceUuid }}
              />
            }
          >
            <BookOpenIcon />
          </Button>
        </div>
      </div>

      <div className="shrink-0 p-4 md:p-0">
        <FundSourceBar
          periodUuid={periodUuid}
          fundSourceUuid={fundSourceUuid}
          onFundSourceChange={setFundSourceUuid}
          {...balances}
        />
      </div>

      <EntriesGrid
        rows={rows}
        onChange={setRows}
        categories={categories}
        openDate={period.openDate}
        closeDate={period.closeDate}
        latestEntry={latestEntries?.items[0]}
        checkedRowIds={checkedRowIds}
        rejectedMembers={rejectedMembers}
      />

      <div className="bg-background flex shrink-0 flex-col gap-4 border-t p-4 md:flex-row md:items-center md:justify-between md:border-0 md:p-0">
        <div className="md:hidden">
          <CompactBalanceSummary {...balances} />
        </div>
        <Button variant="ghost" className="hidden md:inline-flex" onClick={addRows}>
          <PlusIcon data-icon="inline-start" />
          Thêm 10 dòng
        </Button>
        <div className="flex min-w-0 items-center gap-3">
          <Button
            variant="outline"
            size="lg"
            className="hidden md:inline-flex"
            onClick={handleCancel}
            disabled={isPending}
          >
            Hủy bỏ
          </Button>
          <Button
            size="lg"
            className="min-w-0 shrink max-md:h-12 max-md:flex-1 max-md:text-base"
            disabled={filledRows.length === 0 || isPending}
            onClick={handleSave}
          >
            <span className="truncate">
              Lưu {filledRows.length} bút toán
              {fundSource && ` vào ${getSaveTargetLabel(fundSource)}`}
            </span>
          </Button>
        </div>
      </div>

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
    </ContentLayout>
  );
}
