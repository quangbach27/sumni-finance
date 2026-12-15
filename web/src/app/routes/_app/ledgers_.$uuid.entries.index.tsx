import { createFileRoute } from '@tanstack/react-router';

import { LedgersEntriesPage } from '@/pages/ledgers-entries';

export const Route = createFileRoute('/_app/ledgers_/$uuid/entries/')({
  staticData: {
    crumb: 'Bút toán',
    parentCrumbs: [
      { label: 'Sổ cái', to: '/ledgers' },
      { label: 'Chi tiết kỳ', to: '/ledgers/$uuid' },
    ],
  },
  component: LedgersEntriesPage,
});
