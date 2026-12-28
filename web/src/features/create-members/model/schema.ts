import { z } from 'zod';

export type RowProblem = {
  field: 'fullName' | 'memberGroupUuid';
  message: string;
};

const memberRowSchema = z.object({
  /** Key of the grid row; not sent. */
  id: z.string(),
  fullName: z.string().trim(),
  nickname: z.string().trim(),
  /** Empty when no group is picked. */
  memberGroupUuid: z.string(),
  /** Pasted group name that matched no group. Cleared once the user picks one. */
  unmatchedGroup: z.string(),
  /** Why the server rejected the row. Cleared when the row is edited; never blocks a retry. */
  serverProblem: z.custom<RowProblem>().optional(),
});

export type MemberRow = z.infer<typeof memberRowSchema>;

/** A row without any input. These are skipped, not validated. */
export const isBlankRow = (row: MemberRow) =>
  !row.fullName.trim() && !row.nickname.trim() && !row.memberGroupUuid && !row.unmatchedGroup;

/** What is wrong with the row's input, before asking the server. */
export function getInputProblem(row: MemberRow): RowProblem | null {
  if (isBlankRow(row)) return null;

  if (!row.fullName.trim()) return { field: 'fullName', message: 'Thiếu họ và tên' };
  if (row.memberGroupUuid) return null;

  return {
    field: 'memberGroupUuid',
    message: row.unmatchedGroup ? `Không tìm thấy nhóm “${row.unmatchedGroup}”` : 'Chưa chọn nhóm',
  };
}

/** The problem to show on the row. */
export const getRowProblem = (row: MemberRow): RowProblem | null =>
  getInputProblem(row) ?? row.serverProblem ?? null;

export const createMembersSchema = z
  .object({ rows: z.array(memberRowSchema) })
  .superRefine(({ rows }, ctx) => {
    rows.forEach((row, i) => {
      const problem = getInputProblem(row);
      if (!problem) return;

      ctx.addIssue({ code: 'custom', path: ['rows', i, problem.field], message: problem.message });
    });
  });

export type CreateMembersSchema = z.infer<typeof createMembersSchema>;

export const createEmptyMemberRow = (): MemberRow => ({
  id: crypto.randomUUID(),
  fullName: '',
  nickname: '',
  memberGroupUuid: '',
  unmatchedGroup: '',
});
