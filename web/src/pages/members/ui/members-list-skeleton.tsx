import { Skeleton } from '@/shared/ui/shadcn/skeleton';

/** Kept apart from the list: a static import of that file would defeat the lazy chunk. */
export function MembersListSkeleton() {
  return (
    <div className="flex flex-col gap-4" aria-busy="true">
      <Skeleton className="h-10 w-full md:max-w-md" />
      <Skeleton className="h-96 w-full rounded-xl" />
    </div>
  );
}
