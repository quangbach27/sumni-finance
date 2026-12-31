import { noop } from '@tanstack/react-query';
import { createFileRoute } from '@tanstack/react-router';

import { LedgersCategoriesPage } from '@/pages/ledgers-categories';

import { categoryQueries } from '@/entities/ledgers';

// `ledgers_` keeps this out of the `ledgers` route, which renders no <Outlet />.
export const Route = createFileRoute('/_app/ledgers_/categories')({
  staticData: {
    crumb: 'Danh mục và thẻ',
    parentCrumbs: [{ label: 'Sổ cái', to: '/ledgers' }],
  },
  // Not awaited: the request starts alongside the route's chunk, and the page shows
  // its skeleton until the data arrives. A failure is left to the page's own queries.
  loader: ({ context: { queryClient } }) => {
    void queryClient.query(categoryQueries.list()).catch(noop);
  },
  component: LedgersCategoriesPage,
});
