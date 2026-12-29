import { z } from 'zod';

export const memberGroupSchema = z.object({
  displayName: z.string().trim().min(1, 'Vui lòng nhập tên nhóm'),
});

export type MemberGroupSchema = z.infer<typeof memberGroupSchema>;
