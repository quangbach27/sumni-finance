import { cn } from 'cn';
import { CheckIcon, LockIcon } from 'lucide-react';
import type { ReactNode } from 'react';

import { formatDayMonth } from '@/shared/lib/format-date';
import { Badge } from '@/shared/ui/shadcn/badge';

const statusBadges = {
  opened: {
    label: 'Đang mở',
    className: 'bg-primary/10 text-primary',
    icon: <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />,
  },
  closed: {
    label: 'Đã đóng · chờ đối soát',
    className: 'bg-warning-border/60 text-warning-foreground',
    icon: <LockIcon aria-hidden="true" />,
  },
  reconciled: {
    label: 'Đã đối soát',
    className: 'bg-muted text-muted-foreground',
    icon: <CheckIcon aria-hidden="true" />,
  },
};

type PeriodHeaderProps = {
  name: string;
  status: keyof typeof statusBadges;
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
  const badge = statusBadges[status];

  return (
    <div className="flex items-center justify-between gap-4 px-5 pt-4 @2xl:border-b @2xl:px-6 @2xl:py-4">
      <div className="flex flex-1 flex-wrap items-center justify-between gap-x-3 gap-y-1 @2xl:justify-start">
        <h2 className="text-lg font-semibold">{name}</h2>
        <Badge className={cn('h-6 px-2.5 font-semibold', badge.className)}>
          {badge.icon}
          {badge.label}
        </Badge>
        <p className="text-muted-foreground hidden @2xl:block">
          {formatDayMonth(openDate)} – {formatDayMonth(closeDate)}
          {dayProgress && ` · ngày ${dayProgress.current} trên ${dayProgress.total}`}
          {status !== 'opened' && ` · ${reconciledCount}/${fundSourceCount} nguồn quỹ đã đối soát`}
        </p>
      </div>
      {actions && <div className="hidden shrink-0 items-center gap-2 @2xl:flex">{actions}</div>}
    </div>
  );
}
