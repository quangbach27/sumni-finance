import { useSuspenseQuery } from '@tanstack/react-query';

import { categoryQueries } from '@/entities/ledgers';

export function useCategory(categoryUuid: string) {
  const { data } = useSuspenseQuery({
    ...categoryQueries.list(),
    select: (categories) => categories.find((c) => c.uuid === categoryUuid),
  });

  return data;
}
