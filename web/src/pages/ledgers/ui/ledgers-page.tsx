import { lazy, Suspense } from 'react';

import { Link } from '@tanstack/react-router';
import { ListTreeIcon } from 'lucide-react';

import { ContentLayout } from '@/shared/ui/layout/content-layout';
import { Button } from '@/shared/ui/shadcn/button';

import { CurrentPeriodSkeleton } from './current-period-skeleton';
import { PreviousPeriodsSkeleton } from './previous-periods-skeleton';

const CurrentPeriod = lazy(() =>
  import('./current-period').then((m) => ({ default: m.CurrentPeriod })),
);

const PreviousPeriods = lazy(() =>
  import('./previous-periods').then((m) => ({ default: m.PreviousPeriods })),
);

export function LedgersPage() {
  return (
    <ContentLayout
      title="Sổ cái"
      description={
        <p>
          Mỗi kỳ ghi bút toán và cập nhật số dư nguồn quỹ. Chỉ một kỳ được mở tại một thời điểm.
        </p>
      }
      additionalActions={
        <Button
          render={
            <Link to="/ledgers/categories">
              <ListTreeIcon data-icon="inline-start" />
              Danh mục
            </Link>
          }
          nativeButton={false}
          variant="outline"
          size="lg"
        />
      }
    >
      <div className="mt-6">
        <Suspense fallback={<CurrentPeriodSkeleton />}>
          <CurrentPeriod />
        </Suspense>
      </div>
      <Suspense fallback={<PreviousPeriodsSkeleton />}>
        <PreviousPeriods />
      </Suspense>
    </ContentLayout>
  );
}
