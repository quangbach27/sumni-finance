import { Skeleton } from '@/shared/ui/shadcn/skeleton';

/** Kept apart from the panel: a static import of that feature would defeat the lazy chunk. */
export function ReconcilePanelSkeleton() {
  return (
    <div className="px-5 py-5 md:px-6" aria-busy="true">
      <div className="flex h-12 items-center justify-between gap-2">
        <Skeleton className="h-10 w-36" />
        <Skeleton className="h-10 w-32" />
      </div>
      <Skeleton className="mt-4 h-2 w-full" />
      <div className="mt-4 divide-y">
        {Array.from({ length: 3 }, (_, index) => (
          <div key={index} className="flex items-center gap-4 py-4">
            <Skeleton className="size-12 shrink-0 rounded-full" />
            <Skeleton className="h-10 flex-1" />
          </div>
        ))}
      </div>
    </div>
  );
}
