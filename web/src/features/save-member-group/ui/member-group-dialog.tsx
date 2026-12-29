import { useState } from 'react';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';

import type { MemberGroup } from '@/entities/members';

import { getErrorMessage } from '@/shared/model/error-message';
import { FormField } from '@/shared/ui/form-field';
import type { DialogControlProps } from '@/shared/ui/lazy-dialog';
import { Button } from '@/shared/ui/shadcn/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/shared/ui/shadcn/dialog';
import { Input } from '@/shared/ui/shadcn/input';
import { Spinner } from '@/shared/ui/shadcn/spinner';
import { toast } from '@/shared/ui/shadcn/toast';

import { useCreateMemberGroup } from '../api/use-create-member-group';
import { useUpdateMemberGroup } from '../api/use-update-member-group';
import { type MemberGroupSchema, memberGroupSchema } from '../model/schema';

type MemberGroupDialogProps = DialogControlProps & {
  /** The group to edit; without it a new one is created. */
  group?: MemberGroup;
};

export function MemberGroupDialog({ group, open, onOpenChange }: MemberGroupDialogProps) {
  const [isSaving, setIsSaving] = useState(false);

  return (
    <Dialog open={open} onOpenChange={(next) => !isSaving && onOpenChange(next)}>
      <DialogContent className="gap-0 p-0 sm:max-w-md">
        <DialogHeader className="p-6 pb-0">
          <DialogTitle className="text-xl font-bold">
            {group ? 'Sửa nhóm' : 'Thêm nhóm'}
          </DialogTitle>
        </DialogHeader>
        {/* Inside the popup: the form only exists while the dialog is open. */}
        <MemberGroupForm
          group={group}
          onSavingChange={setIsSaving}
          onDone={() => onOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  );
}

type MemberGroupFormProps = {
  group?: MemberGroup;
  onSavingChange: (isSaving: boolean) => void;
  onDone: () => void;
};

function MemberGroupForm({ group, onSavingChange, onDone }: MemberGroupFormProps) {
  const createGroup = useCreateMemberGroup();
  const updateGroup = useUpdateMemberGroup();

  const {
    control,
    handleSubmit,
    formState: { isDirty, isSubmitting },
  } = useForm<MemberGroupSchema>({
    resolver: zodResolver(memberGroupSchema),
    defaultValues: { displayName: group?.displayName ?? '' },
  });

  const handleFormSubmit = handleSubmit(async ({ displayName }) => {
    onSavingChange(true);
    try {
      if (group) await updateGroup.mutateAsync({ memberGroupUuid: group.uuid, displayName });
      else await createGroup.mutateAsync({ displayName });
    } catch (error) {
      toast.add({
        title: group ? 'Không thể lưu nhóm' : 'Không thể thêm nhóm',
        description: <span className="whitespace-pre-line">{getErrorMessage(error)}</span>,
        type: 'error',
      });
      return;
    } finally {
      onSavingChange(false);
    }

    toast.add({
      title: group ? 'Đã lưu nhóm' : 'Đã thêm nhóm',
      description: displayName,
      type: 'success',
    });
    onDone();
  });

  return (
    <form onSubmit={handleFormSubmit} noValidate>
      <div className="flex flex-col gap-4 p-6">
        <FormField
          control={control}
          name="displayName"
          label="Tên nhóm"
          required
          render={(props) => (
            <Input {...props} autoComplete="off" placeholder="Nhập tên nhóm" className="h-10" />
          )}
        />
        {group && group.totalMemberCount > 0 && (
          <p className="bg-muted/50 rounded-lg border px-3 py-2.5 text-sm">
            Đổi tên nhóm cập nhật ở {group.totalMemberCount} thành viên trong nhóm.
          </p>
        )}
      </div>

      <DialogFooter className="m-0 rounded-b-xl border-t bg-transparent px-6 py-4">
        <DialogClose
          render={<Button type="button" variant="outline" size="lg" disabled={isSubmitting} />}
        >
          Hủy
        </DialogClose>
        <Button type="submit" size="lg" disabled={isSubmitting || (!!group && !isDirty)}>
          {isSubmitting && <Spinner />}
          {group ? 'Lưu thay đổi' : 'Thêm nhóm'}
        </Button>
      </DialogFooter>
    </form>
  );
}
