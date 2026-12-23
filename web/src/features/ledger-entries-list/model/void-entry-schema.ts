import { z } from 'zod';

export const VOID_REASON_MAX_LENGTH = 200;

/** Quick picks; "Khác" clears the reason so the user types one. */
export const VOID_REASONS = [
  'Nhập nhầm số tiền',
  'Nhập trùng',
  'Sai nguồn quỹ',
  'Sai danh mục',
] as const;

export const voidEntrySchema = z.object({
  reason: z
    .string()
    .trim()
    .min(1, 'Vui lòng nhập lý do hủy')
    .max(VOID_REASON_MAX_LENGTH, `Tối đa ${VOID_REASON_MAX_LENGTH} ký tự`),
});

export type VoidEntrySchema = z.infer<typeof voidEntrySchema>;
