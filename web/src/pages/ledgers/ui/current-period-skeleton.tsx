import { Skeleton } from '@/shared/ui/shadcn/skeleton';

/** Kept apart from the card: a static import of that file would defeat the lazy chunk. */
export function CurrentPeriodSkeleton() {
  return (
    <div className="@container" aria-busy="true">
      <Skeleton className="h-95 w-full rounded-xl @2xl:h-69" />
    </div>
  );
}
