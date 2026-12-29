import { type ReactNode, useEffect } from 'react';

import { cn } from 'cn';
import { SearchXIcon } from 'lucide-react';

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

type TableResultsProps = {
  /** `undefined` while nothing has loaded. */
  totalCount: number | undefined;
  /** The rows on screen are older than the applied filters and page. */
  isStale: boolean;
  /** What is being counted: "Hiển thị 1–20 trong 134 {itemLabel}". */
  itemLabel: string;
  /** Title of the no-results state, e.g. "Không có bút toán phù hợp". */
  emptyTitle: string;
  /** The rows. */
  children: ReactNode;
};

/**
 * The card around a table's rows: loading state, no-results, and the pagination footer.
 * Render it inside a `TableParamsProvider`.
 */
export function TableResults({
  totalCount: loadedCount,
  isStale,
  itemLabel,
  emptyTitle,
  children,
}: TableResultsProps) {
  const { page, pageSize, hasActiveFilters } = useTableParamsState();
  const { setFilters, setPage, setPageSize } = useTableParamsActions();

  const totalCount = loadedCount ?? 0;
  const totalPages = getTotalPages(totalCount, pageSize);

  // A page past the end (e.g. a stale link) moves to the last page.
  useEffect(() => {
    if (!isStale && totalCount > 0 && page > totalPages) setPage(totalPages);
  }, [isStale, totalCount, page, totalPages, setPage]);

  if (totalCount === 0) {
    return (
      <Empty className="border">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <SearchXIcon />
          </EmptyMedia>
          <EmptyTitle>{emptyTitle}</EmptyTitle>
          <EmptyDescription>Thử đổi hoặc bỏ bớt bộ lọc.</EmptyDescription>
        </EmptyHeader>
        {hasActiveFilters && (
          <EmptyContent>
            <Button variant="outline" onClick={() => setFilters(null)}>
              Xóa bộ lọc
            </Button>
          </EmptyContent>
        )}
      </Empty>
    );
  }

  return (
    <div
      aria-busy={isStale}
      className="bg-card relative flex min-h-80 flex-1 flex-col overflow-hidden rounded-xl border"
    >
      {isStale && <Spinner className="text-muted-foreground absolute top-3 right-3 z-20 size-4" />}
      {/* The scroll box for the rows; the table's own overflow wrapper is disabled so the sticky header works. */}
      <div
        className={cn(
          'min-h-0 flex-1 overflow-auto transition-opacity *:data-[slot=table-container]:overflow-visible',
          isStale && 'opacity-60',
        )}
      >
        {children}
      </div>
      <TablePagination
        page={page}
        pageSize={pageSize}
        totalCount={totalCount}
        itemLabel={itemLabel}
        onPageChange={setPage}
        onPageSizeChange={setPageSize}
        disabled={isStale}
        className="shrink-0 border-t px-4 py-3"
      />
    </div>
  );
}
