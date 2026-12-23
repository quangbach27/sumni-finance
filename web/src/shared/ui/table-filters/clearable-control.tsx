import { cn } from 'cn';
import { XIcon } from 'lucide-react';
import type { ReactNode } from 'react';

import { filterControlActiveClass, filterControlClass } from '@/shared/ui/filter-control';

/** For the trigger inside a `ClearableControl`: the wrapper draws border, background and focus. */
export const TRIGGER_IN_CONTROL =
  'h-full rounded-none border-0 bg-transparent px-3 text-inherit shadow-none hover:bg-transparent focus-visible:ring-0 dark:bg-transparent dark:hover:bg-transparent';

/** Hides the trigger's trailing chevron, where the × goes once a value is applied. */
export const HIDE_TRAILING_CHEVRON = '[&>svg:last-child]:hidden';

type ClearableControlProps = {
  /** A value is applied: highlight, and show × instead of the chevron. */
  active: boolean;
  /** Accessible name of the ×, e.g. "Bỏ lọc Trạng thái". */
  clearLabel: string;
  onClear: () => void;
  /** The trigger, styled with `TRIGGER_IN_CONTROL`. */
  children: ReactNode;
  className?: string;
};

/**
 * One bordered control holding a trigger and, once a value is applied, a × to clear it.
 * The × is a sibling of the trigger, not inside it, since a button can't contain a button.
 */
export function ClearableControl({
  active,
  clearLabel,
  onClear,
  children,
  className,
}: ClearableControlProps) {
  return (
    <div
      className={cn(
        filterControlClass,
        'has-focus-visible:ring-ring/50 inline-flex shrink-0 items-stretch gap-0 overflow-hidden border p-0 has-focus-visible:ring-[3px]',
        active && filterControlActiveClass,
        className,
      )}
    >
      {children}
      {active && (
        <button
          type="button"
          aria-label={clearLabel}
          title={clearLabel}
          onClick={onClear}
          className="hover:bg-primary/15 flex w-9 shrink-0 items-center justify-center outline-none"
        >
          <XIcon className="size-4" />
        </button>
      )}
    </div>
  );
}
