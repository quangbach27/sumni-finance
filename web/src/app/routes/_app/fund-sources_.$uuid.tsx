import { noop } from '@tanstack/react-query';
import { createFileRoute } from '@tanstack/react-router';

import { FundSourceDetailPage, searchSchema } from '@/pages/fund-sources-detail';

import { fundSourceQueries } from '@/entities/fund-sources';
import { categoryQueries } from '@/entities/ledgers';

export const Route = createFileRoute('/_app/fund-sources_/$uuid')({
  staticData: {
    crumb: 'Chi tiết',
    parentCrumbs: [{ label: 'Nguồn Quỹ', to: '/fund-sources' }],
  },
  // Not awaited: the requests start alongside the route's chunk, and the page shows its
  // skeletons until the data arrives. A failure is left to the page's own queries.
  loader: ({ context: { queryClient }, params }) => {
    void queryClient.query(fundSourceQueries.detail(params.uuid)).catch(noop);
    void queryClient.query(categoryQueries.list()).catch(noop);
  },
  component: FundSourceDetailPage,
  validateSearch: searchSchema,
});
