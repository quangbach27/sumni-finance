import { createFileRoute } from '@tanstack/react-router';

import { LedgersCategoriesPage } from '@/pages/ledgers-categories';

// `ledgers_` keeps this out of the `ledgers` route, which renders no <Outlet />.
export const Route = createFileRoute('/_app/ledgers_/categories')({
  staticData: {
    crumb: 'Danh mục và thẻ',
    parentCrumbs: [{ label: 'Sổ cái', to: '/ledgers' }],
  },
  component: LedgersCategoriesPage,
});
