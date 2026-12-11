import { useSuspenseQuery } from '@tanstack/react-query';
import { PlusIcon } from 'lucide-react';

import { CreateFundSourceButton } from '@/features/create-fund-source';

import { type FundSource, fundSourceQueries } from '@/entities/fund-sources';
import { ledgerQueries } from '@/entities/ledgers';

import { formatNumber } from '@/shared/lib/format-money';
import { maskExceptLast } from '@/shared/lib/mask-value';
import { Badge } from '@/shared/ui/shadcn/badge';
import { Button } from '@/shared/ui/shadcn/button';
import { Card } from '@/shared/ui/shadcn/card';

import { getNextPeriod } from '../lib/next-period';

function FundSourceRow({ fundSource }: { fundSource: FundSource }) {
  const { ownerName, accountNumber } = fundSource.details;
  const maskedAccount = maskExceptLast(accountNumber, {
    maskChar: '•',
    maskLength: 2,
    separator: '',
  });

  return (
    <li className="flex items-center gap-3">
      <span
        className="bg-muted text-primary flex size-9 shrink-0 items-center justify-center rounded-full font-semibold"
        aria-hidden="true"
      >
        {fundSource.name.charAt(0).toUpperCase()}
      </span>
      <div className="min-w-0 flex-1">
        <p className="line-clamp-2 font-semibold wrap-break-word @2xl:line-clamp-1">
          {fundSource.name}
        </p>
        <p className="text-muted-foreground truncate">
          {[ownerName, maskedAccount].filter(Boolean).join(' · ')}
        </p>
      </div>
      <span className="shrink-0 text-base font-bold tabular-nums">
        {formatNumber(fundSource.balance)}
      </span>
    </li>
  );
}

export function NextPeriodCard() {
  const { data: fundSources } = useSuspenseQuery(fundSourceQueries.list());
  const { data: reconciledPeriods } = useSuspenseQuery(
    ledgerQueries.list({ status: 'reconciled', page_size: 1 }),
  );

  const hasFundSource = fundSources.length !== 0;

  const previousPeriod = reconciledPeriods.items.at(0);
  const nextPeriod = getNextPeriod(new Date(), previousPeriod?.closeDate);
  // The backend opens a period with the sum of its fund sources' balances.
  const openingBalance = fundSources.reduce((total, fundSource) => total + fundSource.balance, 0);

  return (
    <Card className="@container gap-0 py-0">
      <div className="flex flex-col gap-3 border-b px-5 py-4 @2xl:flex-row @2xl:items-center @2xl:justify-between @2xl:px-6">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <h2 className="text-lg font-semibold">{nextPeriod.name}</h2>
          <Badge variant="outline" className="border-input h-6 border-dashed px-2.5 font-semibold">
            Chưa mở
          </Badge>
          <p className="text-muted-foreground">{nextPeriod.dateRange}</p>
        </div>
        {/* TODO: open the period once that feature exists. */}
        <Button size="lg" disabled={!hasFundSource}>
          <PlusIcon data-icon="inline-start" />
          Mở kỳ {nextPeriod.name}
        </Button>
      </div>

      <div className="grid grid-cols-1 @2xl:grid-cols-2">
        <div className="px-5 py-4 @2xl:p-6">
          <p className="text-muted-foreground">Số dư đầu kỳ dự kiến</p>
          <p className="text-4xl font-bold tracking-tight tabular-nums @2xl:my-2 @2xl:text-5xl">
            {formatNumber(openingBalance)}
          </p>
          <p className="text-muted-foreground">Tổng số dư hiện tại của tất cả nguồn quỹ</p>
        </div>

        <div className="flex flex-col justify-center gap-3 border-t px-5 py-4 @2xl:border-t-0 @2xl:border-l @2xl:p-6">
          {hasFundSource && (
            <>
              <p className="text-muted-foreground">Nguồn quỹ chuyển sang · {fundSources.length}</p>
              <ul className="space-y-3">
                {fundSources.map((fundSource) => (
                  <FundSourceRow key={fundSource.uuid} fundSource={fundSource} />
                ))}
              </ul>
            </>
          )}
          {!hasFundSource && (
            <div className="space-y-2">
              <p>Chưa có nguồn quỹ. Thêm tiền mặt hoặc tài khoản ngân hàng để theo dõi số dư.</p>
              <CreateFundSourceButton />
            </div>
          )}
        </div>
      </div>

      <p className="bg-muted/60 text-muted-foreground border-t px-5 py-3 @2xl:px-6">
        {hasFundSource
          ? `Chưa có kỳ nào đang mở. Mở kỳ ${nextPeriod.name} để ${previousPeriod ? 'tiếp tục' : 'bắt đầu'} ghi bút toán.`
          : `Để bắt đầu ghi bút toán, hãy thêm ít nhất một nguồn quỹ, sao đó mở kỳ ${nextPeriod.name}`}
      </p>
    </Card>
  );
}
