import { z } from 'zod';

export const REOPEN_REASON_MAX_LENGTH = 200;

export const reopenPeriodSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(1, 'Vui lòng nhập lý do mở lại')
    .max(REOPEN_REASON_MAX_LENGTH, `Tối đa ${REOPEN_REASON_MAX_LENGTH} ký tự`),
});

export type ReopenPeriodSchema = z.infer<typeof reopenPeriodSchema>;
