import { z } from 'zod';

export const MEMBERS_TABS = ['members', 'groups'] as const;

export type MembersTab = (typeof MEMBERS_TABS)[number];

export const searchSchema = z.object({
  tab: z.enum(MEMBERS_TABS).optional().catch(undefined),
  page: z.number().int().min(1).optional().catch(undefined),
  pageSize: z.number().int().min(1).max(100).optional().catch(undefined),
  search: z.string().optional().catch(undefined),
  memberGroupUuid: z.uuid().optional().catch(undefined),
  /** Without it, active members are listed. */
  status: z.enum(['inactive', 'all']).optional().catch(undefined),
});
