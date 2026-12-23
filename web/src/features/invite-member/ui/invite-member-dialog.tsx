import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery } from '@tanstack/react-query';
import { cn } from 'cn';
import { useForm, useWatch } from 'react-hook-form';

import {
  MEMBER_ROLE_LABEL,
  type MemberRole,
  organizationQueries,
  useAuth,
} from '@/entities/identities';

import { ApiError } from '@/shared/model/api-error';
import { getErrorMessage } from '@/shared/model/error-message';
import { FormField } from '@/shared/ui/form-field';
import type { DialogControlProps } from '@/shared/ui/lazy-dialog';
import { Button } from '@/shared/ui/shadcn/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/shared/ui/shadcn/dialog';
import { FieldGroup } from '@/shared/ui/shadcn/field';
import { Input } from '@/shared/ui/shadcn/input';
import { Label } from '@/shared/ui/shadcn/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/shared/ui/shadcn/select';
import { Spinner } from '@/shared/ui/shadcn/spinner';
import { toast } from '@/shared/ui/shadcn/toast';

import { useSendInvitation } from '../api/use-send-invitation';
import { type InviteMemberSchema, inviteMemberSchema, MEMBER_ROLES } from '../model/schema';

const ROLE_DESCRIPTION: Record<MemberRole, string> = {
  office_admin: 'toàn quyền, ghi bút toán ở mọi nguồn quỹ và đổi vai trò.',
  office_accountant:
    'ghi, sửa, hủy bút toán ở các nguồn quỹ được cấp. Cấp nguồn quỹ sau khi họ tham gia, ở mục Quản lý.',
  office_viewer: 'chỉ xem dữ liệu, không ghi hay sửa bút toán.',
};

const ROLE_ITEMS = MEMBER_ROLES.map((role) => ({ value: role, label: MEMBER_ROLE_LABEL[role] }));

const DEFAULT_VALUES: InviteMemberSchema = { email: '', role: 'office_accountant' };

export function InviteMemberDialog({ open, onOpenChange }: DialogControlProps) {
  const { organizationId } = useAuth();
  const { data: organizations } = useQuery(organizationQueries.list());
  const organizationName = organizations?.find((org) => org.id === organizationId)?.name ?? '';

  const { control, handleSubmit, setError } = useForm<InviteMemberSchema>({
    resolver: zodResolver(inviteMemberSchema),
    defaultValues: DEFAULT_VALUES,
  });
  const selectedRole = useWatch({ control, name: 'role' });

  const { mutateAsync, isPending } = useSendInvitation();

  const onSubmit = handleSubmit(async (input) => {
    try {
      await mutateAsync(input);
    } catch (error) {
      if (error instanceof ApiError && error.isValidation) {
        setError('email', { message: getErrorMessage(error) });
        return;
      }
      toast.add({
        title: 'Không thể gửi lời mời',
        description: getErrorMessage(error),
        type: 'error',
      });
      return;
    }

    toast.add({ title: 'Đã gửi lời mời', description: input.email, type: 'success' });
    onOpenChange(false);
  });

  return (
    <Dialog open={open} onOpenChange={(next) => !isPending && onOpenChange(next)}>
      <DialogContent className="gap-0 p-0 sm:max-w-md">
        <form onSubmit={onSubmit} noValidate>
          <DialogHeader className="p-5 pb-4">
            <DialogTitle>Mời thành viên</DialogTitle>
            <DialogDescription>
              Lời mời được gửi tới email này kèm liên kết để hoàn tất tài khoản và/hoặc tham gia tổ
              chức.
            </DialogDescription>
          </DialogHeader>

          <FieldGroup className="gap-4 px-5 pb-5">
            <FormField
              control={control}
              name="email"
              label="Địa chỉ email"
              render={(props) => (
                <Input
                  {...props}
                  type="email"
                  autoComplete="off"
                  placeholder="Nhập địa chỉ email"
                  className="h-10"
                />
              )}
            />

            <div className="flex flex-col gap-2">
              <Label htmlFor="invite-organization">Tổ chức</Label>
              <Input
                id="invite-organization"
                value={organizationName}
                readOnly
                disabled
                className="bg-muted h-10"
              />
            </div>

            <FormField
              control={control}
              name="role"
              label="Vai trò"
              render={({ value, onChange, id, ...props }) => (
                <Select
                  items={ROLE_ITEMS}
                  value={value}
                  onValueChange={(next) => next && onChange(next)}
                >
                  <SelectTrigger
                    id={id}
                    aria-invalid={props['aria-invalid']}
                    className="h-10 w-full"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent alignItemWithTrigger={false}>
                    {ROLE_ITEMS.map((item) => (
                      <SelectItem key={item.value} value={item.value} className="py-2">
                        {item.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />

            <ul className="bg-muted/60 text-muted-foreground flex flex-col gap-0.5 rounded-lg p-2 text-xs">
              {MEMBER_ROLES.map((role) => (
                <li
                  key={role}
                  className={cn(
                    'rounded-md px-2 py-1',
                    role === selectedRole && 'bg-primary/10 text-foreground',
                  )}
                >
                  <span className="text-foreground font-semibold">{MEMBER_ROLE_LABEL[role]}:</span>{' '}
                  {ROLE_DESCRIPTION[role]}
                </li>
              ))}
            </ul>
          </FieldGroup>

          <DialogFooter className="m-0 rounded-b-xl border-t px-5 py-4">
            <DialogClose
              render={<Button type="button" variant="outline" size="lg" disabled={isPending} />}
            >
              Hủy
            </DialogClose>
            <Button type="submit" size="lg" disabled={isPending}>
              {isPending && <Spinner />}
              Gửi lời mời
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
