import { useId } from 'react';

import { cn } from 'cn';
import { ChevronLeftIcon, ChevronRightIcon } from 'lucide-react';

import { filterControlActiveClass, filterControlClass } from '@/shared/ui/filter-control';
import { Button } from '@/shared/ui/shadcn/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/shared/ui/shadcn/select';

import { getPageItems, getTotalPages } from './lib';

type TablePaginationProps = {
  page: number;
  pageSize: number;
  totalCount: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
  pageSizeOptions?: number[];
  /** What is being counted: "Hiển thị 1–20 / 134 {itemLabel}". */
  itemLabel?: string;
  disabled?: boolean;
  className?: string;
};

export function TablePagination({
  page,
  pageSize,
  totalCount,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = [10, 20, 50, 100],
  itemLabel = 'mục',
  disabled,
  className,
}: TablePaginationProps) {
  const sizeLabelId = useId();

  if (totalCount === 0) return null;

  const totalPages = getTotalPages(totalCount, pageSize);
  const first = (page - 1) * pageSize + 1;
  const last = Math.min(page * pageSize, totalCount);
  const sizeItems = pageSizeOptions.map((size) => ({ value: size, label: String(size) }));

  return (
    <nav
      aria-label="Phân trang"
      className={cn('flex flex-wrap items-center justify-between gap-3', className)}
    >
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
        <p className="text-muted-foreground text-sm tabular-nums">
          Hiển thị{' '}
          <span className="text-foreground font-semibold">
            {first}–{last}
          </span>{' '}
          trong <span className="text-foreground font-semibold">{totalCount}</span> {itemLabel}
        </p>
        <div className="flex items-center gap-2">
          <span id={sizeLabelId} className="text-muted-foreground text-sm">
            Số dòng
          </span>
          <Select
            items={sizeItems}
            value={pageSize}
            disabled={disabled}
            onValueChange={(next) => next && onPageSizeChange(next)}
          >
            <SelectTrigger
              aria-labelledby={sizeLabelId}
              className={cn(filterControlClass, 'min-w-16 px-2.5 data-[size=default]:h-9')}
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent align="start" alignItemWithTrigger={false}>
              {sizeItems.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="flex items-center gap-1">
        <Button
          variant="ghost"
          size="sm"
          aria-label="Trang trước"
          disabled={disabled || page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          <ChevronLeftIcon data-icon="inline-start" />
          Trước
        </Button>

        <ul className="hidden items-center gap-1 md:flex">
          {getPageItems(page, totalPages).map((item) =>
            typeof item === 'number' ? (
              <li key={item}>
                <Button
                  variant={item === page ? 'outline' : 'ghost'}
                  size="icon"
                  aria-current={item === page ? 'page' : undefined}
                  aria-label={`Trang ${item}`}
                  disabled={disabled}
                  onClick={() => item !== page && onPageChange(item)}
                  className={cn(
                    'size-9 tabular-nums',
                    item === page && cn(filterControlActiveClass, 'h-9 px-0'),
                  )}
                >
                  {item}
                </Button>
              </li>
            ) : (
              <li key={item} aria-hidden className="text-muted-foreground w-8 text-center">
                …
              </li>
            ),
          )}
        </ul>

        <span className="text-muted-foreground px-2 text-sm tabular-nums md:hidden">
          Trang {page}/{totalPages}
        </span>

        <Button
          variant="ghost"
          size="sm"
          aria-label="Trang sau"
          disabled={disabled || page >= totalPages}
          onClick={() => onPageChange(page + 1)}
        >
          Sau
          <ChevronRightIcon data-icon="inline-end" />
        </Button>
      </div>
    </nav>
  );
}
