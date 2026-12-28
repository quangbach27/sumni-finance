import { type Ref, useImperativeHandle, useRef, useState } from 'react';
import { flushSync } from 'react-dom';

import { zodResolver } from '@hookform/resolvers/zod';
import { Plus } from 'lucide-react';
import { useController, useForm } from 'react-hook-form';

import { ApiError } from '@/shared/model/api-error';
import { getErrorMessage } from '@/shared/model/error-message';
import { Button } from '@/shared/ui/shadcn/button';
import { DialogFooter } from '@/shared/ui/shadcn/dialog';
import { toast } from '@/shared/ui/shadcn/toast';

import { toCreateMembersRequest } from '../api/to-create-members-request';
import { useCreateMembers } from '../api/use-create-members';
import { useStableRows } from '../lib/use-stable-rows';
import {
  createEmptyMemberRow,
  type CreateMembersSchema,
  createMembersSchema,
  getInputProblem,
  isBlankRow,
  type RowProblem,
} from '../model/schema';

import { DiscardConfirmDialog } from './discard-confirm-dialog';
import { MembersGrid, type MembersGridHandle } from './members-grid';

export type CreateMembersFormHandle = {
  /** Same as pressing Hủy: asks to confirm when there is input, otherwise calls `onCancel`. */
  requestCancel: () => void;
  /** Whether the latest Esc press only stopped editing a cell, so it must not close the dialog. */
  tookEscape: () => boolean;
};

type CreateMembersFormProps = {
  ref?: Ref<CreateMembersFormHandle>;
  onSuccess?: () => void;
  onCancel?: () => void;
};

const INITIAL_ROWS = 5;

const emptyRows = () => Array.from({ length: INITIAL_ROWS }, createEmptyMemberRow);

/** Backend error slug -> the field and message it is shown with. */
const ROW_ERRORS: Record<string, RowProblem> = {
  'full-name-required': { field: 'fullName', message: 'Thiếu họ và tên' },
  'member-group-required': { field: 'memberGroupUuid', message: 'Chưa chọn nhóm' },
  'member-group-not-found': { field: 'memberGroupUuid', message: 'Nhóm không còn tồn tại' },
};

export function CreateMembersForm({ ref, onSuccess, onCancel }: CreateMembersFormProps) {
  const { control, handleSubmit } = useForm<CreateMembersSchema>({
    resolver: zodResolver(createMembersSchema),
    defaultValues: { rows: emptyRows() },
  });
  // One field: the grid hands back the whole list on every edit.
  const {
    field: { value, onChange: setRows },
  } = useController({ control, name: 'rows' });
  const rows = useStableRows(value);
  const gridRef = useRef<MembersGridHandle>(null);

  const hasInput = rows.some((row) => !isBlankRow(row));
  const hasProblem = rows.some((row) => getInputProblem(row));

  const { mutateAsync, isPending } = useCreateMembers();
  const [discardOpen, setDiscardOpen] = useState(false);

  const handleCancel = () => {
    if (isPending) return;
    gridRef.current?.deactivate();
    if (hasInput) setDiscardOpen(true);
    else onCancel?.();
  };

  useImperativeHandle(ref, () => ({
    requestCancel: handleCancel,
    tookEscape: () => gridRef.current?.tookEscape() ?? false,
  }));

  const handleAddRow = () => {
    // The grid can only activate a row it has rendered.
    flushSync(() => setRows([...rows, createEmptyMemberRow()]));
    gridRef.current?.focusRow(rows.length);
  };

  /** Shows the response's details on their rows. Returns false when there was nothing to show. */
  const showRowErrors = (error: unknown, submittedIndexes: number[]) => {
    if (!(error instanceof ApiError)) return false;

    const problems = new Map<number, RowProblem>();
    for (const detail of error.details) {
      const rowIndex = submittedIndexes[Number(detail.entity_id)];
      const problem = ROW_ERRORS[detail.error_slug];
      if (rowIndex !== undefined && problem) problems.set(rowIndex, problem);
    }
    if (problems.size === 0) return false;

    setRows(rows.map((row, i) => ({ ...row, serverProblem: problems.get(i) })));
    return true;
  };

  const submitRows = handleSubmit(async (values) => {
    // Blank rows are not sent, so the request index differs from the row index.
    const submittedIndexes = values.rows.flatMap((row, i) => (isBlankRow(row) ? [] : [i]));
    if (submittedIndexes.length === 0) return;

    const submitted = submittedIndexes.map((i) => values.rows[i]);

    // Not `mutate` callbacks: they are skipped once the form is unmounted.
    try {
      await mutateAsync(toCreateMembersRequest(submitted));
    } catch (error) {
      const description = showRowErrors(error, submittedIndexes)
        ? 'Chưa có thành viên nào được lưu. Vui lòng kiểm tra các dòng báo lỗi.'
        : getErrorMessage(error);
      toast.add({
        title: 'Không thể thêm thành viên',
        description: <span className="whitespace-pre-line">{description}</span>,
        type: 'error',
      });
      return;
    }

    toast.add({ title: `Đã thêm ${submitted.length} thành viên`, type: 'success' });
    onSuccess?.();
  });

  const handleFormSubmit = (event: React.FormEvent) => {
    gridRef.current?.deactivate();
    return submitRows(event);
  };

  return (
    <form onSubmit={handleFormSubmit} noValidate className="min-w-0">
      <fieldset disabled={isPending} className="flex min-w-0 flex-col gap-4">
        {/* A disabled fieldset does not stop the grid. */}
        <div inert={isPending} className="min-w-0">
          <MembersGrid ref={gridRef} rows={rows} onChange={setRows} />
        </div>

        <Button
          type="button"
          variant="outline"
          size="lg"
          className="self-start"
          onClick={handleAddRow}
        >
          <Plus data-icon="inline-start" />
          Thêm dòng
        </Button>

        <DialogFooter className="bg-transparent">
          <Button type="button" size="lg" variant="outline" onClick={handleCancel}>
            Hủy
          </Button>
          <Button type="submit" size="lg" disabled={!hasInput || hasProblem}>
            {isPending ? 'Đang thêm…' : 'Thêm thành viên'}
          </Button>
        </DialogFooter>
      </fieldset>

      <DiscardConfirmDialog
        open={discardOpen}
        onOpenChange={setDiscardOpen}
        onDiscard={() => {
          setDiscardOpen(false);
          onCancel?.();
        }}
      />
    </form>
  );
}
