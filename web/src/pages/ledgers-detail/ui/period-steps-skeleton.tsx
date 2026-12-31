import { Card } from '@/shared/ui/shadcn/card';
import { Skeleton } from '@/shared/ui/shadcn/skeleton';

import { LedgerPeriodPreviewSkeleton } from './ledger-period-preview-skeleton';

/** Kept apart from the steps: a static import of that file would defeat the lazy chunk. */
export function PeriodStepsSkeleton() {
  return (
    <Card className="gap-0 py-0" aria-busy="true">
      <div className="flex flex-col justify-between gap-2 border-b px-5 py-4 md:flex-row md:items-center md:px-6">
        <Skeleton className="h-15 w-full md:h-10 md:w-lg" />
        <Skeleton className="h-9 w-full md:w-28" />
      </div>
      <LedgerPeriodPreviewSkeleton />
    </Card>
  );
}
