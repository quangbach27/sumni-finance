import { useSuspenseQuery } from '@tanstack/react-query';

import { fundSourceQueries } from '@/entities/fund-sources';

import { FundSourceCard } from './fund-source-card';
import { FundSourceEmptyState } from './fund-source-empty-state';
import { FundSourceSummary } from './fund-source-summary';

export function FundSourceList() {
  const { data: fundSources } = useSuspenseQuery(fundSourceQueries.list());

  if (fundSources.length === 0) return <FundSourceEmptyState />;

  return (
    <div className="mt-4 flex flex-col gap-6">
      <FundSourceSummary />
      <ul className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {fundSources.map((fundSource) => (
          <li key={fundSource.uuid} className="min-w-0">
            <FundSourceCard fundSource={fundSource} />
          </li>
        ))}
      </ul>
    </div>
  );
}
