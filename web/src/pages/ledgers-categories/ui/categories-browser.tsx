import { useState } from 'react';

import { useSuspenseQuery } from '@tanstack/react-query';

import { categoryQueries } from '@/entities/ledgers';

import { useIsMobile } from '@/shared/lib/hooks/use-mobile';

import { CategoryAccordion } from './category-accordion';
import { CategoryDetail } from './category-detail';
import { CategoryList } from './category-list';

/** Master/detail on md+, a single accordion below. */
export function CategoriesBrowser() {
  const isMobile = useIsMobile();
  const { data: categories } = useSuspenseQuery(categoryQueries.list());
  const [selectedUuid, setSelectedUuid] = useState<string | null>(null);

  // Fall back to the first category when nothing is picked or the pick was removed.
  const activeUuid = categories.find((c) => c.uuid === selectedUuid)?.uuid ?? categories[0]?.uuid;

  return (
    <>
      {isMobile ? (
        <div>
          <CategoryAccordion />
        </div>
      ) : (
        <div className="items-start gap-6 md:grid md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
          <CategoryList activeUuid={activeUuid} onSelect={setSelectedUuid} />
          {activeUuid && <CategoryDetail categoryUuid={activeUuid} />}
        </div>
      )}
    </>
  );
}
