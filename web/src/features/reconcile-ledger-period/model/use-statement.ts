import { useSuspenseQuery } from '@tanstack/react-query';

import { ledgerQueries } from '@/entities/ledgers';

export function useStatement(periodUuid: string, statementUuid: string) {
  const { data } = useSuspenseQuery({
    ...ledgerQueries.detail(periodUuid),
    select: (period) => period.statements.find(({ uuid }) => uuid === statementUuid),
  });

  return data;
}
