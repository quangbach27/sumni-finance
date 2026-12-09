import { Banknote, Landmark } from 'lucide-react';

import type { FundSource } from '@/entities/fund-sources';

import { formatVnd } from '@/shared/lib/format-money';
import { maskExceptLast } from '@/shared/lib/mask-value';
import { Card, CardContent } from '@/shared/ui/shadcn/card';

import { getFundSourceSubtitle } from '../lib/fund-source-display';

import { FundSourceAvatar } from './fund-source-avatar';
import { FundSourceCardMenu } from './fund-source-card-menu';

export function FundSourceCard({ fundSource }: { fundSource: FundSource }) {
  const { type, details } = fundSource;
  const TypeIcon = type === 'bank' ? Landmark : Banknote;

  return (
    <Card className="[--card-spacing:--spacing(5)]">
      <CardContent className="flex flex-col gap-4">
        <div className="flex items-center gap-3">
          <FundSourceAvatar fundSource={fundSource} />
          <div className="flex min-w-0 flex-1 flex-col">
            <span className="truncate text-base font-semibold">{fundSource.name}</span>
            <span className="text-muted-foreground truncate text-sm">
              {getFundSourceSubtitle(fundSource)}
            </span>
          </div>
          <FundSourceCardMenu fundSource={fundSource} />
        </div>

        <div className="flex items-end justify-between gap-4">
          <div className="flex flex-col">
            <span className="text-muted-foreground text-sm">Số dư</span>
            <span className="text-2xl font-bold tabular-nums">{formatVnd(fundSource.balance)}</span>
          </div>
          <div className="flex flex-col items-end gap-1">
            <span className="bg-muted text-primary flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium">
              <TypeIcon className="size-3.5" />
              {type === 'bank' ? 'Ngân hàng' : 'Tiền mặt'}
            </span>
            {type === 'bank' && details.accountNumber && (
              <span className="text-muted-foreground text-xs">
                {details.bankShortName} · {maskExceptLast(details.accountNumber, { maskChar: '•' })}
              </span>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
