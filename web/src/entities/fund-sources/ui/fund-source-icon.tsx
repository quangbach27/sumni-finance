import { cn } from 'cn';
import { Banknote, Landmark } from 'lucide-react';

import type { FundSourceType } from '../models/fund-source';

type FundSourceIconProps = {
  type: FundSourceType;
  className?: string;
};

/** A small tile with a bank or cash icon. */
export function FundSourceIcon({ type, className }: FundSourceIconProps) {
  const Icon = type === 'bank' ? Landmark : Banknote;

  return (
    <span
      className={cn(
        'bg-background text-muted-foreground flex size-9 shrink-0 items-center justify-center rounded-lg border',
        className,
      )}
    >
      <Icon className="size-4" />
    </span>
  );
}
