import { createFileRoute } from '@tanstack/react-router';

import { LedgerBooksPage } from '@/pages/ledger-books';

export const Route = createFileRoute('/_app/ledgers')({
  staticData: { crumb: 'Sổ Cái' },
  component: LedgerBooksPage,
});
