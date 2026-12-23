import { cn } from 'cn';
import { CheckIcon } from 'lucide-react';

import { formatNumber } from '@/shared/lib/format-money';

import { getCategoryShare, SAMPLE_CATEGORIES, SAMPLE_TOTALS } from '../../model/sample-period';
import { MockWindow } from '../mock-window';

import { SignedAmount } from './signed-amount';

const TILES = [
  { label: 'Số dư đầu kỳ', value: formatNumber(SAMPLE_TOTALS.openingBalance) },
  { label: 'Thu vào (Nợ)', value: <SignedAmount value={SAMPLE_TOTALS.totalInflow} /> },
  { label: 'Chi ra (Có)', value: <SignedAmount value={-SAMPLE_TOTALS.totalOutflow} /> },
  {
    label: 'Số dư cuối kỳ',
    value: formatNumber(SAMPLE_TOTALS.closingBalance),
    className: 'text-primary',
  },
];

/** Built from the report snapshot of a reconciled period. */
export function ReportMock() {
  return (
    <MockWindow title="Chi tiết kỳ · Báo cáo">
      <div className="bg-primary/10 flex items-center gap-3 rounded-xl px-4 py-3">
        <span className="bg-primary text-primary-foreground flex size-6 shrink-0 items-center justify-center rounded-full">
          <CheckIcon className="size-3.5" />
        </span>
        <p>
          <strong>Đối soát hoàn tất.</strong> Cả {SAMPLE_TOTALS.fundSourceCount} nguồn quỹ khớp.
        </p>
      </div>

      <dl className="mt-3 grid grid-cols-2 gap-2">
        {TILES.map((tile) => (
          <div key={tile.label} className="rounded-xl border px-4 py-3">
            <dt className="text-muted-foreground text-xs">{tile.label}</dt>
            <dd className={cn('mt-1 text-lg font-bold tabular-nums', tile.className)}>
              {tile.value}
            </dd>
          </div>
        ))}
      </dl>

      <div className="mt-3 overflow-hidden rounded-xl border">
        <p className="bg-muted/60 text-muted-foreground px-4 py-2 text-xs">Theo danh mục</p>
        <ul className="divide-y">
          {SAMPLE_CATEGORIES.map((category) => {
            const share = Math.round(getCategoryShare(category) * 100);

            return (
              <li
                key={category.name}
                className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1.5 px-4 py-3"
              >
                <span>
                  <span className="block font-semibold">{category.name}</span>
                  <span className="text-muted-foreground block text-xs">
                    {category.tags.length} thẻ
                  </span>
                </span>
                <SignedAmount
                  className="font-semibold"
                  value={category.totalInflow - category.totalOutflow}
                />
                <span className="bg-muted h-2 overflow-hidden rounded-full">
                  <span
                    className="bg-primary block h-full rounded-full"
                    style={{ width: `${share}%` }}
                  />
                </span>
                <span className="text-muted-foreground text-right text-xs tabular-nums">
                  {share}%
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    </MockWindow>
  );
}
