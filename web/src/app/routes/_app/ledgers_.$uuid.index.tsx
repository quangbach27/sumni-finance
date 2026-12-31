import { noop } from '@tanstack/react-query';
import { createFileRoute } from '@tanstack/react-router';

import { LedgerDetailsPage } from '@/pages/ledgers-detail';

import { ledgerQueries } from '@/entities/ledgers';

export const Route = createFileRoute('/_app/ledgers_/$uuid/')({
  staticData: {
    crumb: 'Chi tiết kỳ',
    parentCrumbs: [{ label: 'Sổ cái', to: '/ledgers' }],
  },
  // Not awaited: the request starts alongside the route's chunk, and the page shows
  // its skeletons until the data arrives. A failure is left to the page's own queries.
  loader: ({ context: { queryClient }, params }) => {
    void queryClient.query(ledgerQueries.detail(params.uuid)).catch(noop);
  },
  component: LedgerDetailsPage,
});
