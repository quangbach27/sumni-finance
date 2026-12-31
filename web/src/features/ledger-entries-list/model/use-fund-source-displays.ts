import { useMemo } from 'react';

import { useQuery } from '@tanstack/react-query';

import {
  fundSourceQueries,
  getFundSourceColor,
  getFundSourceShortLabel,
} from '@/entities/fund-sources';
import { type LedgerEntry, ledgerQueries } from '@/entities/ledgers';

import type { EntriesScope } from './entries-scope';

export type FundSourceDisplay = { label: string; colorClassName?: string };

/**
 * Label and dot colour per fund source. In a period, coloured by its position in the
 * period (as elsewhere); in a fund-source scope, just that fund source's label.
 * Neither query suspends: until its data arrives, `getFundSourceDisplay` falls back to the
 * entry's own fund source name.
 */
export function useFundSourceDisplays(scope: EntriesScope) {
  const { data: period } = useQuery({
    ...ledgerQueries.detail(scope.kind === 'period' ? scope.periodUuid : ''),
    enabled: scope.kind === 'period',
  });
  const { data: fundSource } = useQuery({
    ...fundSourceQueries.detail(scope.kind === 'fundSource' ? scope.fundSourceUuid : ''),
    enabled: scope.kind === 'fundSource',
  });

  const statements = period?.statements;

  return useMemo(() => {
    const displays = new Map<string, FundSourceDisplay>();
    statements?.forEach(({ fundSource }, index) =>
      displays.set(fundSource.uuid, {
        label: getFundSourceShortLabel(fundSource),
        colorClassName: getFundSourceColor(index),
      }),
    );
    if (fundSource) {
      displays.set(fundSource.uuid, { label: getFundSourceShortLabel(fundSource) });
    }
    return displays;
  }, [statements, fundSource]);
}

export const getFundSourceDisplay = (
  displays: Map<string, FundSourceDisplay>,
  entry: LedgerEntry,
): FundSourceDisplay => displays.get(entry.fundSource.uuid) ?? { label: entry.fundSource.name };
