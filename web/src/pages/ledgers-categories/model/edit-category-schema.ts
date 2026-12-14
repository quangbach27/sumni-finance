import { z } from 'zod';

export const editCategorySchema = z.object({
  name: z.string().trim().min(1, 'Vui lòng nhập tên danh mục'),
  description: z.string().trim(),
});

export type EditCategorySchema = z.infer<typeof editCategorySchema>;
