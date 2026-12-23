import type { FundSource } from '@/entities/fund-sources';

import type { FundSourceSummary, TypeSummary } from '../model/fund-source-summary';

const summarize = (items: FundSource[], type: 'bank' | 'cash', total: number): TypeSummary => {
  const filtered = items.filter((item) => item.type === type);
  const sum = filtered.reduce((acc, item) => acc + item.balance, 0);

  return {
    totalBalance: sum,
    count: filtered.length,
    percent: total > 0 ? sum / total : 0,
  };
};

export const summarizeFundSources = (items: FundSource[]): FundSourceSummary => {
  const totalBalance = items.reduce((acc, item) => acc + item.balance, 0);

  return {
    totalBalance,
    count: items.length,
    bank: summarize(items, 'bank', totalBalance),
    cash: summarize(items, 'cash', totalBalance),
  };
};
