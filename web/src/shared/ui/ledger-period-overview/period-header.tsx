import type { ReactNode } from 'react';

import { formatDayMonth } from '@/shared/lib/format-date';

import { type PeriodStatus, PeriodStatusBadge } from './period-status-badge';

type PeriodHeaderProps = {
  name: string;
  status: PeriodStatus;
  openDate: Date;
  closeDate: Date;
  reconciledCount: number;
  fundSourceCount: number;
  dayProgress?: { current: number; total: number };
  actions?: ReactNode;
};

export function PeriodHeader({
  name,
  status,
  openDate,
  closeDate,
  reconciledCount,
  fundSourceCount,
  dayProgress,
  actions,
}: PeriodHeaderProps) {
  return (
    <div className="flex flex-col justify-between gap-2 border-b p-4 md:flex-row md:items-center md:p-5 @2xl:border-b">
      <div className="flex flex-1 flex-wrap items-center justify-between gap-x-3 gap-y-1 @2xl:justify-start">
        <h2 className="text-lg font-semibold">{name}</h2>
        <PeriodStatusBadge status={status} />
        <p className="text-muted-foreground hidden @2xl:block">
          {formatDayMonth(openDate)} – {formatDayMonth(closeDate)}
          {dayProgress && ` · ngày ${dayProgress.current} trên ${dayProgress.total}`}
          {status !== 'opened' && ` · ${reconciledCount}/${fundSourceCount} nguồn quỹ đã đối soát`}
        </p>
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
  );
}
