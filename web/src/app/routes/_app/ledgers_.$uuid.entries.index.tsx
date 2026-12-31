import { noop } from '@tanstack/react-query';
import { createFileRoute } from '@tanstack/react-router';

import { LedgersEntriesPage, searchSchema } from '@/pages/ledgers-entries';

import { categoryQueries, ledgerQueries } from '@/entities/ledgers';

export const Route = createFileRoute('/_app/ledgers_/$uuid/entries/')({
  staticData: {
    crumb: 'Bút toán',
    parentCrumbs: [
      { label: 'Sổ cái', to: '/ledgers' },
      { label: 'Chi tiết', to: '/ledgers/$uuid' },
    ],
  },
  // Not awaited: the requests start alongside the route's chunk, and the page shows its
  // skeletons until the data arrives. A failure is left to the page's own queries.
  loader: ({ context: { queryClient }, params }) => {
    void queryClient.query(ledgerQueries.detail(params.uuid)).catch(noop);
    void queryClient.query(categoryQueries.list()).catch(noop);
  },
  component: LedgersEntriesPage,
  validateSearch: searchSchema,
});
