import { createFileRoute } from '@tanstack/react-router';

import { MembersPage } from '@/pages/members';

export const Route = createFileRoute('/_app/members')({
  staticData: { crumb: 'Thành viên' },
  component: MembersPage,
});
