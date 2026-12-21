import { createFileRoute } from '@tanstack/react-router';

import { LedgersNewEntriesPage } from '@/pages/ledgers-new-entries';

export const Route = createFileRoute('/_app/ledgers_/$uuid/entries/new')({
  staticData: {
    crumb: 'Ghi bút toán',
    parentCrumbs: [
      { label: 'Sổ cái', to: '/ledgers' },
      { label: 'Chi tiết kỳ', to: '/ledgers/$uuid' },
    ],
  },
  // Remount per period so the page loads that period's draft and fund source.
  remountDeps: ({ params }) => params.uuid,
  component: LedgersNewEntriesPage,
});
