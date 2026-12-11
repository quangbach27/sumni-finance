import { useSuspenseQuery } from '@tanstack/react-query';
import { ListTreeIcon } from 'lucide-react';

import { ledgerQueries } from '@/entities/ledgers';

import { ContentLayout } from '@/shared/ui/layout/content-layout';
import { Button } from '@/shared/ui/shadcn/button';

import { NextPeriodCard } from './next-period-card';
import { PreviousPeriods } from './previous-periods';
import { UnlockedPeriodCard } from './unlocked-period-card';

export function LedgerBooksPage() {
  const { data: period } = useSuspenseQuery(ledgerQueries.unlock());

  return (
    <ContentLayout
      title="Sổ cái"
      description={
        <p>
          Mỗi kỳ ghi bút toán và cập nhật số dư nguồn quỹ. Chỉ một kỳ được mở tại một thời điểm.
        </p>
      }
      // TODO: link to the categories page once it exists.
      additionalContent={
        <Button variant="outline" size="lg">
          <ListTreeIcon data-icon="inline-start" />
          Danh mục
        </Button>
      }
    >
      <div className="mt-6">
        {period ? <UnlockedPeriodCard period={period} /> : <NextPeriodCard />}
      </div>
      <PreviousPeriods />
    </ContentLayout>
  );
}
