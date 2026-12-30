import { useSuspenseQuery } from '@tanstack/react-query';

import { fundSourceQueries } from '@/entities/fund-sources';

import { formatDate } from '@/shared/lib/format-date';
import { formatVnd } from '@/shared/lib/format-money';
import { Card, CardContent } from '@/shared/ui/shadcn/card';

type FundSourceBalanceCardProps = {
  fundSourceUuid: string;
  className?: string;
};

export function FundSourceBalanceCard({ fundSourceUuid, className }: FundSourceBalanceCardProps) {
  const { data: fundSource } = useSuspenseQuery(fundSourceQueries.detail(fundSourceUuid));

  return (
    <Card className={className}>
      <CardContent className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <span className="text-muted-foreground text-sm">Số dư hiện tại</span>
          <span className="text-3xl font-bold tabular-nums md:text-4xl">
            {formatVnd(fundSource.balance)}
          </span>
        </div>
        {fundSource.latestEntryAt && (
          <div className="flex flex-col gap-1 md:items-end">
            <span className="text-muted-foreground text-sm">Sau bút toán gần nhất</span>
            <span className="text-lg font-semibold tabular-nums">
              {formatDate(fundSource.latestEntryAt)}
            </span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
