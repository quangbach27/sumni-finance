import { z } from 'zod';

import type { LedgersComponents } from '@/shared/api';
import { fromIsoDate } from '@/shared/lib/iso-date';

import type { DraftRow } from './draft-row';

type LedgerEntryInput = LedgersComponents['schemas']['LedgerEntryInput'];

const amount = z.number().int().positive().max(Number.MAX_SAFE_INTEGER).nullable();

export const entryRowSchema = z
  .object({
    occurredAt: z.string({ error: 'Vui lòng nhập ngày' }).min(1, 'Vui lòng nhập ngày'),
    categoryUuid: z.string({ error: 'Vui lòng chọn danh mục' }).min(1, 'Vui lòng chọn danh mục'),
    tagUuid: z.string().nullable(),
    description: z
      .string({ error: 'Vui lòng nhập diễn giải' })
      .trim()
      .min(1, 'Vui lòng nhập diễn giải'),
    member: z.object({ uuid: z.string(), fullName: z.string() }).nullable(),
    inflow: amount,
    outflow: amount,
  })
  .superRefine((row, ctx) => {
    const amounts = [row.inflow, row.outflow].filter((value) => value !== null);
    if (amounts.length === 1) return;

    const message =
      amounts.length === 0 ? 'Vui lòng nhập số tiền Nợ hoặc Có' : 'Chỉ nhập Nợ hoặc Có';
    ctx.addIssue({ code: 'custom', path: ['inflow'], message });
    ctx.addIssue({ code: 'custom', path: ['outflow'], message });
  });

export type EntryRowSchema = z.infer<typeof entryRowSchema>;

export type RowErrors = Partial<Record<keyof DraftRow, string>>;

/** The first message of each missing or invalid field; empty when the row is valid. */
export function getRowErrors(row: DraftRow): RowErrors {
  const result = entryRowSchema.safeParse(row);
  if (result.success) return {};

  const errors: RowErrors = {};
  for (const issue of result.error.issues) {
    const field = issue.path[0] as keyof DraftRow;
    errors[field] ??= issue.message;
  }
  return errors;
}

export function toLedgerEntryInput(row: EntryRowSchema): LedgerEntryInput {
  const isInflow = row.inflow !== null;

  return {
    amount: (isInflow ? row.inflow : row.outflow) ?? 0,
    direction: isInflow ? 'inflow' : 'outflow',
    description: row.description,
    occurred_at: fromIsoDate(row.occurredAt).toISOString(),
    // A tag is a sub-category; the API takes the most specific one.
    category_uuid: row.tagUuid ?? row.categoryUuid,
    member_uuid: row.member?.uuid,
  };
}
