import { Skeleton } from '@/shared/ui/shadcn/skeleton';

/** Kept apart from the content: a static import of that file would defeat the lazy chunk. */
export function CategoriesContentSkeleton() {
  return (
    <div aria-busy="true">
      <div className="hidden items-start gap-6 md:grid md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <Skeleton className="h-112 w-full rounded-2xl" />
        <Skeleton className="h-96 w-full rounded-2xl" />
      </div>
      <div className="flex flex-col gap-4 md:hidden">
        {Array.from({ length: 4 }, (_, index) => (
          <Skeleton key={index} className="h-22 w-full rounded-2xl" />
        ))}
      </div>
    </div>
  );
}
