import { useState } from 'react';

import { useSuspenseQuery } from '@tanstack/react-query';
import { getRouteApi, Link } from '@tanstack/react-router';
import { LockIcon } from 'lucide-react';

import { ledgerQueries } from '@/entities/ledgers';

import { Button } from '@/shared/ui/shadcn/button';
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/shared/ui/shadcn/empty';

import { EntriesEditor } from './entries-editor';
import { FundSourceSelect } from './fund-source-select';

const route = getRouteApi('/_app/ledgers_/$uuid/entries/new');

export function LedgersNewEntriesPage() {
  const { uuid: periodUuid } = route.useParams();
  const { data: period } = useSuspenseQuery(ledgerQueries.detail(periodUuid));
  const [fundSourceUuid, setFundSourceUuid] = useState(
    () => period.statements[0]?.fundSource.uuid ?? '',
  );

  if (period.status !== 'opened' || !fundSourceUuid) {
    return (
      <Empty className="mx-auto mt-10 max-w-lg">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <LockIcon />
          </EmptyMedia>
          <EmptyTitle>Không thể ghi bút toán</EmptyTitle>
          <EmptyDescription>
            {period.status !== 'opened'
              ? `${period.name} đã đóng, chỉ kỳ đang mở mới ghi được bút toán.`
              : `${period.name} chưa có nguồn quỹ nào.`}
          </EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button variant="outline" nativeButton={false} render={<Link to="/ledgers" />}>
            Về Sổ cái
          </Button>
        </EmptyContent>
      </Empty>
    );
  }

  return (
    <section className="mx-auto flex min-h-0 w-full max-w-7xl flex-1 flex-col md:p-6">
      <EntriesEditor
        key={periodUuid}
        periodUuid={periodUuid}
        fundSourceUuid={fundSourceUuid}
        fundSourcePicker={
          <FundSourceSelect
            periodUuid={periodUuid}
            value={fundSourceUuid}
            onChange={setFundSourceUuid}
          />
        }
      />
    </section>
  );
}
