import { Skeleton } from '@/shared/ui/shadcn/skeleton';

/** Kept apart from the preview: a static import of that file would defeat the lazy chunk. */
export function LedgerPeriodPreviewSkeleton() {
  return (
    <div className="@container" aria-busy="true">
      <div className="grid h-69 gap-4 px-5 py-4 @2xl:h-49 @2xl:grid-cols-2 @2xl:gap-12 @2xl:p-6">
        <div className="flex flex-col justify-center gap-3">
          <Skeleton className="h-4 w-28" />
          <Skeleton className="h-10 w-48" />
          <Skeleton className="h-4 w-36" />
        </div>
        <div className="grid grid-cols-2 gap-2 @2xl:grid-cols-1 @2xl:gap-5">
          <Skeleton className="rounded-lg" />
          <Skeleton className="rounded-lg" />
        </div>
      </div>
    </div>
  );
}
