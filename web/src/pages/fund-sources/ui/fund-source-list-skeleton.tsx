import { Skeleton } from '@/shared/ui/shadcn/skeleton';

/** Kept apart from the list: a static import of that file would defeat the lazy chunk. */
export function FundSourceListSkeleton() {
  return (
    <div className="mt-4 flex flex-col gap-6" aria-busy="true">
      <Skeleton className="h-60 w-full rounded-xl md:h-36" />
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {Array.from({ length: 4 }, (_, index) => (
          <Skeleton key={index} className="h-39 rounded-xl" />
        ))}
      </div>
    </div>
  );
}
