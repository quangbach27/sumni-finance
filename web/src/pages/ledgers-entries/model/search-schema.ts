import { z } from 'zod';

const id = z.uuid().optional().catch(undefined);
const day = z.iso.date().optional().catch(undefined);

export const searchSchema = z.object({
  page: z.number().int().min(1).optional().catch(undefined),
  pageSize: z.number().int().min(1).max(100).optional().catch(undefined),
  search: z.string().optional().catch(undefined),
  /** `yyyy-MM-dd`, a day on the Vietnamese calendar. */
  fromDate: day,
  toDate: day,
  fundSourceUuid: id,
  categoryUuid: id,
  memberUuid: id,
  status: z.enum(['posted', 'voided']).optional().catch(undefined),
});

export type EntriesSearch = z.infer<typeof searchSchema>;
