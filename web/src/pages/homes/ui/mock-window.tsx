import { cn } from 'cn';
import type { ReactNode } from 'react';

type MockWindowProps = {
  title: string;
  className?: string;
  children: ReactNode;
};

/** An illustration of an app screen: hidden from assistive tech and not interactive. */
export function MockWindow({ title, className, children }: MockWindowProps) {
  return (
    <div
      aria-hidden="true"
      inert
      className={cn(
        'bg-background overflow-hidden rounded-2xl border text-sm shadow-xl shadow-black/5 select-none',
        className,
      )}
    >
      <div className="bg-muted/60 flex items-center gap-3 border-b px-4 py-2.5">
        <span className="flex gap-1.5">
          <span className="bg-border size-2.5 rounded-full" />
          <span className="bg-border size-2.5 rounded-full" />
          <span className="bg-border size-2.5 rounded-full" />
        </span>
        <span className="text-muted-foreground truncate text-xs">{title}</span>
      </div>
      <div className="p-4">{children}</div>
    </div>
  );
}
