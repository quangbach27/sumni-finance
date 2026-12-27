import { cn } from 'cn';
import type React from 'react';

import { useIsMobile } from '@/shared/lib/hooks/use-mobile';
import { ScrollRevealBar, ScrollRevealBarSpacer } from '@/shared/ui/scroll-reveal-bar';

type ContentLayoutProps = {
  title: string | React.ReactNode;
  description?: string | React.ReactNode;
  className?: string;
  children: React.ReactNode;
  /** Page actions: in the header on desktop, in a bottom bar on mobile. */
  additionalActions?: React.ReactNode;
};

export function ContentLayout({
  title,
  description,
  className,
  children,
  additionalActions,
}: ContentLayoutProps) {
  const isMobile = useIsMobile();
  const showMobileBar = isMobile && Boolean(additionalActions);

  return (
    <section className={cn('mx-auto w-full max-w-7xl p-4 md:p-6', className)}>
      <div className="hidden items-center justify-between md:flex">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold md:text-4xl">{title}</h1>
          </div>
          {description && <span className="text-muted-foreground">{description}</span>}
        </div>

        {!isMobile && additionalActions && <div className="flex gap-2">{additionalActions}</div>}
      </div>
      {children}

      {showMobileBar && (
        <>
          <ScrollRevealBarSpacer />
          {/* Three or more buttons don't fit side by side on a phone, so they stack icon over label. */}
          <ScrollRevealBar
            className={cn(
              'flex gap-3 *:flex-1',
              'has-[>:nth-child(3)]:gap-2 has-[>:nth-child(3)]:*:h-12 has-[>:nth-child(3)]:*:flex-col has-[>:nth-child(3)]:*:gap-1 has-[>:nth-child(3)]:*:text-xs',
            )}
          >
            {additionalActions}
          </ScrollRevealBar>
        </>
      )}
    </section>
  );
}
