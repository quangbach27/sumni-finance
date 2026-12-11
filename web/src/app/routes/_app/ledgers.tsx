import { createFileRoute } from '@tanstack/react-router';

import { LedgersPage } from '@/pages/ledgers';

export const Route = createFileRoute('/_app/ledgers')({
  staticData: { crumb: 'Sổ Cái' },
  component: LedgersPage,
});
