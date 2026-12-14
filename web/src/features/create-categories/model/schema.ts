import { z } from 'zod';

const norm = (s: string) => s.trim().toLowerCase();
const hasDuplicate = (names: string[]) => new Set(names.map(norm)).size !== names.length;

export const categoryRowSchema = z.object({
  name: z.string().trim(),
  description: z.string().trim(),
  tags: z
    .array(z.string().trim())
    .refine((tags) => tags.every(Boolean), 'Tên thẻ không được để trống')
    .refine((tags) => !hasDuplicate(tags), 'Tên thẻ bị trùng'),
});

export type CategoryRow = z.infer<typeof categoryRowSchema>;

/** A row the user never touched. These are skipped, not validated. */
export const isBlankRow = (row: CategoryRow) =>
  !row.name.trim() && !row.description.trim() && row.tags.length === 0;

export const createCategoriesSchema = z
  .object({
    rows: z.array(categoryRowSchema),
  })
  .superRefine(({ rows }, ctx) => {
    const seen = new Set<string>();

    rows.forEach((row, i) => {
      if (isBlankRow(row)) return;

      if (!row.name) {
        ctx.addIssue({
          code: 'custom',
          path: ['rows', i, 'name'],
          message: 'Vui lòng nhập tên danh mục',
        });
        return;
      }

      const key = norm(row.name);
      if (seen.has(key)) {
        ctx.addIssue({
          code: 'custom',
          path: ['rows', i, 'name'],
          message: 'Tên danh mục bị trùng',
        });
      }
      seen.add(key);
    });
  });

export type CreateCategoriesSchema = z.infer<typeof createCategoriesSchema>;

export const emptyCategoryRow = (): CategoryRow => ({
  name: '',
  description: '',
  tags: [],
});
