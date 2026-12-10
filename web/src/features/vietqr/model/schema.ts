import { z } from 'zod';

export const NOTE_MAX_LENGTH = 50;

const MIN_AMOUNT = 1_000;
const MAX_AMOUNT = 499_999_999; // NAPAS 24/7 instant-transfer cap

/** Vietnamese letters reduce to ASCII once their marks are removed; emoji and the like do not. */
const isSupportedNote = (note: string) =>
  /^[\x20-\x7e]*$/.test(note.normalize('NFD').replace(/\p{M}/gu, '').replace(/[đĐ]/g, 'd'));

export const vietQrSchema = z.object({
  amount: z
    .number()
    .int('Số tiền phải là số nguyên')
    .min(MIN_AMOUNT, 'Số tiền tối thiểu là 1.000 đ')
    .max(MAX_AMOUNT, 'Số tiền tối đa là 499.999.999 đ')
    .optional(),
  note: z
    .string()
    .max(NOTE_MAX_LENGTH, `Nội dung tối đa ${NOTE_MAX_LENGTH} ký tự`)
    .refine(isSupportedNote, 'Nội dung không hỗ trợ biểu tượng cảm xúc hoặc ký tự đặc biệt này')
    .optional(),
});
