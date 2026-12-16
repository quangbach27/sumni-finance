import { type ReactNode, useEffect } from 'react';

import { cn } from 'cn';
import { SearchXIcon } from 'lucide-react';

import type { LedgerEntryPage } from '@/entities/ledgers';

import { Button } from '@/shared/ui/shadcn/button';
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/shared/ui/shadcn/empty';
import { Spinner } from '@/shared/ui/shadcn/spinner';
import { useTableParamsActions, useTableParamsState } from '@/shared/ui/table-filters';
import { TablePagination } from '@/shared/ui/table-pagination';
import { getTotalPages } from '@/shared/ui/table-pagination/lib';

import type { EntriesScope } from '../model/entries-scope';
import { useLedgerEntriesQuery } from '../model/use-ledger-entries-query';

const selectPageInfo = (page: LedgerEntryPage) => page.pageInfo;

type EntriesResultsProps = {
  scope: EntriesScope;
  /** The rows. */
  children: ReactNode;
};

/** The card around the rows: loading state, no-results, and the pagination footer. */
export function EntriesResults({ scope, children }: EntriesResultsProps) {
  const { page, pageSize } = useTableParamsState();
  const { setFilters, setPage, setPageSize } = useTableParamsActions();
  const { data: pageInfo, isPlaceholderData } = useLedgerEntriesQuery(scope, selectPageInfo);

  const totalCount = pageInfo?.totalCount ?? 0;
  const totalPages = getTotalPages(totalCount, pageSize);

  // A page past the end (e.g. a stale link) moves to the last page.
  useEffect(() => {
    if (pageInfo && !isPlaceholderData && totalCount > 0 && page > totalPages) {
      setPage(totalPages);
    }
  }, [pageInfo, isPlaceholderData, totalCount, page, totalPages, setPage]);

  if (totalCount === 0) {
    return (
      <Empty className="border">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <SearchXIcon />
          </EmptyMedia>
          <EmptyTitle>Không có bút toán phù hợp</EmptyTitle>
          <EmptyDescription>Thử đổi hoặc bỏ bớt bộ lọc.</EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button variant="outline" onClick={() => setFilters(null)}>
            Xóa bộ lọc
          </Button>
        </EmptyContent>
      </Empty>
    );
  }

  return (
    <div
      aria-busy={isPlaceholderData}
      className="bg-card relative flex min-h-80 flex-1 flex-col overflow-hidden rounded-xl border"
    >
      {isPlaceholderData && (
        <Spinner className="text-muted-foreground absolute top-3 right-3 z-20 size-4" />
      )}
      {/* The scroll box for the rows; the table's own overflow wrapper is disabled so the sticky header works. */}
      <div
        className={cn(
          'min-h-0 flex-1 overflow-auto transition-opacity *:data-[slot=table-container]:overflow-visible',
          isPlaceholderData && 'opacity-60',
        )}
      >
        {children}
      </div>
      <TablePagination
        page={page}
        pageSize={pageSize}
        totalCount={totalCount}
        itemLabel="bút toán"
        onPageChange={setPage}
        onPageSizeChange={setPageSize}
        disabled={isPlaceholderData}
        className="shrink-0 border-t px-4 py-3"
      />
    </div>
  );
}
