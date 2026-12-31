import { Skeleton } from '@/shared/ui/shadcn/skeleton';

/**
 * Stands in for a filter bar and the table card below it.
 * Kept apart from `table-results`, so a page can show it before the table's chunk loads.
 */
export function TableResultsSkeleton() {
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4" aria-busy="true">
      <div className="flex items-center gap-3">
        <Skeleton className="h-10 min-w-0 flex-1 md:max-w-md" />
        <Skeleton className="h-10 w-24 md:w-32" />
        <Skeleton className="hidden h-10 w-32 md:block" />
        <Skeleton className="hidden h-10 w-32 md:block" />
      </div>
      <Skeleton className="min-h-80 flex-1 rounded-xl" />
    </div>
  );
}
