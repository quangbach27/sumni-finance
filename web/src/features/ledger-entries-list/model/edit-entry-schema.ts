import { z } from 'zod';

export const editEntrySchema = z.object({
  description: z.string().trim().min(1, 'Vui lòng nhập nội dung'),
  categoryUuid: z.string().min(1, 'Vui lòng chọn danh mục'),
  tagUuid: z.string().nullable(),
});

export type EditEntrySchema = z.infer<typeof editEntrySchema>;
