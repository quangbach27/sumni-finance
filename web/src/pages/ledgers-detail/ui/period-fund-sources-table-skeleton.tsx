import { Skeleton } from '@/shared/ui/shadcn/skeleton';

/** Kept apart from the table: a static import of that file would defeat the lazy chunk. */
export function PeriodFundSourcesTableSkeleton() {
  return (
    <div className="mt-8 space-y-3" aria-busy="true">
      <Skeleton className="h-7 w-32" />
      <Skeleton className="h-71 w-full rounded-xl" />
    </div>
  );
}
