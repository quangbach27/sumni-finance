import { z } from 'zod';

const requiredText = (message: string, max = 100) =>
  z.string().trim().min(1, message).max(max, `Tối đa ${max} ký tự`);

const baseSchema = z.object({
  name: requiredText('Vui lòng nhập tên nguồn quỹ'),
  ownerName: requiredText('Vui lòng nhập tên chủ sở hữu'),
  startBalance: z
    .number({ error: 'Vui lòng nhập số dư' })
    .int('Số dư phải là số nguyên')
    .min(0, 'Số dư không được âm')
    .max(Number.MAX_SAFE_INTEGER, 'Số dư quá lớn'),
  currency: z.enum(['VND']),
});

const bankSchema = baseSchema.extend({
  type: z.literal('bank'),
  bank: z.object(
    {
      code: z.string({ error: 'Vui lòng chọn ngân hàng' }).min(1, 'Vui lòng chọn ngân hàng'),
      bin: z.number({ error: 'Vui lòng chọn ngân hàng' }).int().positive(),
      shortName: z.string({ error: 'Vui lòng chọn ngân hàng' }).min(1),
    },
    { error: 'Vui lòng chọn ngân hàng' },
  ),
  accountNumber: z
    .string()
    .trim()
    .min(1, 'Vui lòng nhập số tài khoản')
    .regex(/^\d+$/, 'Số tài khoản chỉ gồm chữ số')
    .min(6, 'Số tài khoản quá ngắn')
    .max(19, 'Số tài khoản tối đa 19 chữ số'),
});

const cashSchema = baseSchema.extend({
  type: z.literal('cash'),
});

export const createFundSourceSchema = z.discriminatedUnion('type', [bankSchema, cashSchema]);

export type CreateFundSourceSchema = z.infer<typeof createFundSourceSchema>;
