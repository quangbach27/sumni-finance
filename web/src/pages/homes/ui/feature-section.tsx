import { cn } from 'cn';
import { CheckIcon, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

type FeatureSectionProps = {
  icon: LucideIcon;
  index: number;
  count: number;
  title: string;
  lead: string;
  bullets: string[];
  mock: ReactNode;
};

export function FeatureSection({
  icon: Icon,
  index,
  count,
  title,
  lead,
  bullets,
  mock,
}: FeatureSectionProps) {
  // Every other section puts its mock on the left on wide layouts.
  const isMockFirst = index % 2 === 1;

  return (
    <article className="grid items-center gap-8 py-10 md:grid-cols-2 md:gap-12 md:py-16">
      <div>
        <div className="flex items-center gap-3">
          <span className="bg-primary/10 text-primary flex size-11 items-center justify-center rounded-xl">
            <Icon className="size-5" aria-hidden="true" />
          </span>
          <span className="text-primary text-sm font-semibold">
            Tính năng {index + 1}/{count}
          </span>
        </div>
        <h3 className="mt-5 text-2xl font-bold tracking-tight md:text-3xl">{title}</h3>
        <p className="text-muted-foreground mt-3 text-base md:text-lg">{lead}</p>
        <ul className="mt-5 space-y-2.5">
          {bullets.map((bullet) => (
            <li key={bullet} className="flex gap-3">
              <CheckIcon className="text-primary mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <span>{bullet}</span>
            </li>
          ))}
        </ul>
      </div>
      <div className={cn('min-w-0', isMockFirst && 'md:order-first')}>{mock}</div>
    </article>
  );
}
