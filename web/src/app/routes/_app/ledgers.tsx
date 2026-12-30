import { noop } from '@tanstack/react-query';
import { createFileRoute } from '@tanstack/react-router';

import { LedgersPage } from '@/pages/ledgers';

import { ledgerQueries } from '@/entities/ledgers';

export const Route = createFileRoute('/_app/ledgers')({
  staticData: { crumb: 'Sổ Cái' },
  // Not awaited: the requests start alongside the route's chunk, and the page shows
  // its skeletons until the data arrives. A failure is left to the page's own queries.
  loader: ({ context: { queryClient } }) => {
    void queryClient.query(ledgerQueries.unlock()).catch(noop);
    void queryClient.query(ledgerQueries.previous()).catch(noop);
  },
  component: LedgersPage,
});
