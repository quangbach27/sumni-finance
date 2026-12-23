import { createFileRoute } from '@tanstack/react-router';

import { FundSourcesPage } from '@/pages/fund-sources';

export const Route = createFileRoute('/_app/fund-sources')({
  staticData: { crumb: 'Nguồn Quỹ' },
  component: FundSourcesPage,
});
