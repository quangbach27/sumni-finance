import { createFileRoute } from '@tanstack/react-router';

import { LedgersEntriesPage, searchSchema } from '@/pages/ledgers-entries';

export const Route = createFileRoute('/_app/ledgers_/$uuid/entries/')({
  staticData: {
    crumb: 'Bút toán',
    parentCrumbs: [
      { label: 'Sổ cái', to: '/ledgers' },
      { label: 'Chi tiết', to: '/ledgers/$uuid' },
    ],
  },
  component: LedgersEntriesPage,
  validateSearch: searchSchema,
});
