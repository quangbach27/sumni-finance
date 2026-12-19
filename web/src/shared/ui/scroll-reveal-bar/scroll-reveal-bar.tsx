import { cn } from 'cn';
import type React from 'react';

import { useHideOnScroll } from './use-scroll-direction';

type ScrollRevealBarProps = {
  children: React.ReactNode;
  className?: string;
};

/**
 * A bar fixed to the bottom of the screen. It slides out while the user scrolls
 * down and slides back in when they scroll up or reach the top.
 */
export function ScrollRevealBar({ children, className }: ScrollRevealBarProps) {
  const hidden = useHideOnScroll(true);

  return (
    <div
      data-hidden={hidden}
      className={cn(
        'bg-background fixed inset-x-0 bottom-0 z-40 border-t p-4 pb-[max(1rem,env(safe-area-inset-bottom))] transition-transform duration-300 ease-out data-[hidden=true]:translate-y-full motion-reduce:transition-none',
        className,
      )}
    >
      {children}
    </div>
  );
}

/** Reserves room under the content so the bar never covers its last part. */
export function ScrollRevealBarSpacer() {
  return <div aria-hidden className="h-20 shrink-0" />;
}
