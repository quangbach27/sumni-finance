import { createFileRoute } from '@tanstack/react-router';

import { SettingsRolesPage } from '@/pages/settings-roles';

export const Route = createFileRoute('/_app/settings/roles')({
  staticData: { crumb: 'Vai trò và quyền' },
  component: SettingsRolesPage,
});
