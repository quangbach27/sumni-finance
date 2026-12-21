import { cn } from 'cn';
import { CheckIcon, LockIcon } from 'lucide-react';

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

export type PeriodStatus = keyof typeof statusBadges;

type PeriodStatusBadgeProps = {
  status: PeriodStatus;
  className?: string;
};

export function PeriodStatusBadge({ status, className }: PeriodStatusBadgeProps) {
  const badge = statusBadges[status];

  return (
    <Badge className={cn('h-6 px-2.5 font-semibold', badge.className, className)}>
      {badge.icon}
      {badge.label}
    </Badge>
  );
}
