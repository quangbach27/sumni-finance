import { cn } from 'cn';
import { Banknote } from 'lucide-react';

import type { FundSource } from '@/entities/fund-sources';

type FundSourceAvatarProps = {
  fundSource: FundSource;
  className?: string;
};

export function FundSourceAvatar({ fundSource, className }: FundSourceAvatarProps) {
  const { type, details } = fundSource;

  return (
    <span
      className={cn(
        'bg-muted text-primary flex size-12 shrink-0 items-center justify-center rounded-full text-xs font-semibold',
        className,
      )}
    >
      {type === 'bank' ? details.bankCode : <Banknote className="size-5" />}
    </span>
  );
}
