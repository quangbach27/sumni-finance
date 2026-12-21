import { createFileRoute } from '@tanstack/react-router';

import { LedgerDetailsPage } from '@/pages/ledgers-detail';

export const Route = createFileRoute('/_app/ledgers_/$uuid/')({
  staticData: {
    crumb: 'Chi tiết kỳ',
    parentCrumbs: [{ label: 'Sổ cái', to: '/ledgers' }],
  },
  component: LedgerDetailsPage,
});
