import { cn } from 'cn';

import { formatNumber } from '@/shared/lib/format-money';

/** "+1.500.000" in the inflow colour, "−842.594" in the outflow colour, as in the app. */
export function SignedAmount({ value, className }: { value: number; className?: string }) {
  return (
    <span
      className={cn(
        'tabular-nums',
        value > 0 && 'text-primary',
        value < 0 && 'text-destructive',
        className,
      )}
    >
      {value > 0 && '+'}
      {value < 0 && '−'}
      {formatNumber(Math.abs(value))}
    </span>
  );
}
