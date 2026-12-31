import { noop } from '@tanstack/react-query';
import { createFileRoute } from '@tanstack/react-router';

import { FundSourcesPage } from '@/pages/fund-sources';

import { fundSourceQueries } from '@/entities/fund-sources';

export const Route = createFileRoute('/_app/fund-sources')({
  staticData: { crumb: 'Nguồn Quỹ' },
  // Not awaited: the request starts alongside the route's chunk, and the page shows
  // its skeleton until the data arrives. A failure is left to the page's own query.
  loader: ({ context: { queryClient } }) => {
    void queryClient.query(fundSourceQueries.list()).catch(noop);
  },
  component: FundSourcesPage,
});
