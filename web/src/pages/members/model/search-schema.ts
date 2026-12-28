import { z } from 'zod';

export const searchSchema = z.object({
  page: z.number().int().min(1).optional().catch(undefined),
  pageSize: z.number().int().min(1).max(100).optional().catch(undefined),
  search: z.string().optional().catch(undefined),
  memberGroupUuid: z.uuid().optional().catch(undefined),
  status: z.enum(['active', 'inactive']).optional().catch(undefined),
});
