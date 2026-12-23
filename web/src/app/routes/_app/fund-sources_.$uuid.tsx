import { createFileRoute } from '@tanstack/react-router';

import { FundSourceDetailPage, searchSchema } from '@/pages/fund-sources-detail';

export const Route = createFileRoute('/_app/fund-sources_/$uuid')({
  staticData: {
    crumb: 'Chi tiết',
    parentCrumbs: [{ label: 'Nguồn Quỹ', to: '/fund-sources' }],
  },
  component: FundSourceDetailPage,
  validateSearch: searchSchema,
});
