import { useSuspenseQuery } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { FilePlusIcon, Pencil } from 'lucide-react';

import { getFundSourceColor } from '@/entities/fund-sources';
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

import { FundSourceChip } from './fund-source-chip';

type EntriesEmptyStateProps = {
  periodUuid: string;
};

export function EntriesEmptyState({ periodUuid }: EntriesEmptyStateProps) {
  const { data: period } = useSuspenseQuery(ledgerQueries.detail(periodUuid));
  const isOpened = period.status === 'opened';
  const fundSourceCount = period.statements.length;

  return (
    <Empty className="bg-card flex-none rounded-xl border py-10 md:py-16">
      <EmptyHeader className="max-w-md">
        <EmptyMedia
          variant="icon"
          className="bg-primary/10 text-primary size-16 rounded-full [&_svg:not([class*='size-'])]:size-6"
        >
          <FilePlusIcon />
        </EmptyMedia>
        <EmptyTitle className="text-lg font-semibold">Chưa có bút toán nào trong kỳ này</EmptyTitle>
        <EmptyDescription>
          Bút toán của cả {fundSourceCount} nguồn quỹ sẽ hiển thị chung ở đây.
          {isOpened && ` Hãy ghi bút toán đầu tiên của ${period.name}.`}
        </EmptyDescription>
      </EmptyHeader>
      <EmptyContent className="max-w-2xl gap-6">
        {isOpened && (
          <Button
            size="lg"
            nativeButton={false}
            render={<Link to="/ledgers/$uuid/entries/new" params={{ uuid: periodUuid }} />}
          >
            <Pencil data-icon="inline-start" />
            Ghi bút toán đầu tiên
          </Button>
        )}
        {fundSourceCount > 0 && (
          <div className="flex flex-col items-center gap-3">
            <p className="text-muted-foreground text-sm">Nguồn quỹ trong kỳ</p>
            <ul className="flex flex-wrap justify-center gap-2">
              {period.statements.map(({ fundSource }, index) => (
                <li key={fundSource.uuid}>
                  <FundSourceChip
                    fundSource={fundSource}
                    colorClassName={getFundSourceColor(index)}
                  />
                </li>
              ))}
            </ul>
          </div>
        )}
      </EmptyContent>
    </Empty>
  );
}
