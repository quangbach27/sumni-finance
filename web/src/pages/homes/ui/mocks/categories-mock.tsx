import { cn } from 'cn';
import { ChevronRightIcon } from 'lucide-react';

import { TagChip } from '@/shared/ui/tag-chip';

import { getSampleMonth, SAMPLE_CATEGORIES, SAMPLE_ENTRIES } from '../../model/sample-period';
import { MockWindow } from '../mock-window';

import { SignedAmount } from './signed-amount';

const { month } = getSampleMonth();

/** Mirrors the Danh mục page, then entries tagged with those categories. */
export function CategoriesMock() {
  return (
    <MockWindow title="Sổ cái · Danh mục">
      <div className="overflow-hidden rounded-xl border">
        <div className="flex items-center justify-between px-4 py-3">
          <span className="font-semibold">Danh mục</span>
          <span className="text-muted-foreground text-xs">{SAMPLE_CATEGORIES.length} danh mục</span>
        </div>
        <ul className="border-t">
          {SAMPLE_CATEGORIES.map((category, index) => (
            <li
              key={category.name}
              className={cn(
                'flex items-center justify-between border-b border-l-4 border-l-transparent px-4 py-2.5 last:border-b-0',
                index === 0 && 'border-l-primary bg-muted',
              )}
            >
              <span>
                <span className="block font-semibold">{category.name}</span>
                <span className="text-muted-foreground block text-xs">
                  {category.tags.length} thẻ · {category.tags.join(', ')}
                </span>
              </span>
              <ChevronRightIcon className="text-muted-foreground size-4" />
            </li>
          ))}
        </ul>
      </div>

      <ul className="mt-3 space-y-2">
        {SAMPLE_ENTRIES.map((entry) => (
          <li
            key={entry.description}
            className="flex items-start justify-between gap-3 rounded-xl border px-4 py-3"
          >
            <div className="min-w-0">
              <p className="font-medium">{entry.description}</p>
              <p className="text-muted-foreground mt-1 flex flex-wrap items-center gap-1.5 text-xs">
                {String(entry.day).padStart(2, '0')}/{month} · {entry.category}
                <TagChip>{entry.tag}</TagChip>
              </p>
            </div>
            <SignedAmount
              className="font-bold"
              value={entry.direction === 'inflow' ? entry.amount : -entry.amount}
            />
          </li>
        ))}
      </ul>
    </MockWindow>
  );
}
