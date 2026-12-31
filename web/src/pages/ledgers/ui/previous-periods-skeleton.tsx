import { Skeleton } from '@/shared/ui/shadcn/skeleton';

/** Kept apart from the list: a static import of that file would defeat the lazy chunk. */
export function PreviousPeriodsSkeleton() {
  return (
    <div className="@container mt-8 space-y-3" aria-busy="true">
      <Skeleton className="h-7 w-32" />
      <Skeleton className="hidden h-92 w-full rounded-xl @3xl:block" />
      <div className="space-y-3 @3xl:hidden">
        {Array.from({ length: 5 }, (_, index) => (
          <Skeleton key={index} className="h-32 w-full rounded-xl" />
        ))}
      </div>
    </div>
  );
}
