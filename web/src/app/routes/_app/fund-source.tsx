import { createFileRoute } from '@tanstack/react-router';

import { FundSourcePage } from '@/pages/fund-source';

export const Route = createFileRoute('/_app/fund-source')({
  component: FundSourcePage,
});
