import { createFileRoute } from '@tanstack/react-router';

import { MembersPage, searchSchema } from '@/pages/members';

export const Route = createFileRoute('/_app/members')({
  staticData: { crumb: 'Thành viên' },
  component: MembersPage,
  validateSearch: searchSchema,
});
