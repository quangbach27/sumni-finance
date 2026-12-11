import { z } from 'zod';

export const openLedgerPeriodSchema = z
  .object({
    name: z.string().trim().min(1, 'Vui lòng nhập tên kỳ').max(100, 'Tối đa 100 ký tự'),
    openDate: z.date({ error: 'Vui lòng chọn ngày mở kỳ' }),
    closeDate: z.date({ error: 'Vui lòng chọn ngày đóng kỳ' }),
    fundSourceUuids: z
      .array(z.uuid())
      .min(1, 'Vui lòng chọn ít nhất một nguồn quỹ')
      .refine((uuids) => new Set(uuids).size === uuids.length, 'Nguồn quỹ bị trùng'),
  })
  .refine(({ openDate, closeDate }) => closeDate >= openDate, {
    message: 'Ngày đóng kỳ không được trước ngày mở kỳ',
    path: ['closeDate'],
  });

export type OpenLedgerPeriodSchema = z.infer<typeof openLedgerPeriodSchema>;
