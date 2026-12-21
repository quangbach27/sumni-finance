import { z } from 'zod';

export const SETTINGS_ROLES_TABS = ['members', 'invitations'] as const;

export type SettingsRolesTab = (typeof SETTINGS_ROLES_TABS)[number];

export const searchSchema = z.object({
  tab: z.enum(SETTINGS_ROLES_TABS).optional().catch(undefined),
});
