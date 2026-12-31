import { Skeleton } from '@/shared/ui/shadcn/skeleton';

/** On a phone the card's two figures wrap onto separate rows, so it is taller there. */
export function FundSourceBalanceCardSkeleton() {
  return (
    <div className="mt-6" aria-busy="true">
      <Skeleton className="h-40 w-full rounded-xl md:h-24" />
    </div>
  );
}
