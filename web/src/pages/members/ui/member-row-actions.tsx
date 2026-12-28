import { MoreHorizontalIcon, UserCheckIcon, UserXIcon } from 'lucide-react';

import type { Member } from '@/entities/members';

import { getErrorMessage } from '@/shared/model/error-message';
import { Button } from '@/shared/ui/shadcn/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/shared/ui/shadcn/dropdown-menu';
import { toast } from '@/shared/ui/shadcn/toast';

import { useSetMemberActive } from '../api/use-set-member-active';

type MemberRowActionsProps = {
  member: Pick<Member, 'uuid' | 'fullName' | 'isActive'>;
};

/** The row's "⋯" menu: deactivate the member, or activate them again. */
export function MemberRowActions({ member }: MemberRowActionsProps) {
  const { mutateAsync, isPending } = useSetMemberActive();

  // Awaited, not `mutate` callbacks: those are dropped when the row unmounts, and the
  // refetch removes the row when a status filter no longer matches it.
  const setActive = async (active: boolean) => {
    try {
      await mutateAsync({ memberUuid: member.uuid, active });
      toast.add({
        title: active ? 'Đã kích hoạt lại thành viên' : 'Đã ngừng hoạt động thành viên',
        description: member.fullName,
        type: 'success',
      });
    } catch (error) {
      toast.add({
        title: active
          ? 'Không thể kích hoạt lại thành viên'
          : 'Không thể ngừng hoạt động thành viên',
        description: getErrorMessage(error),
        type: 'error',
      });
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={`Thao tác thành viên ${member.fullName}`}
            disabled={isPending}
          />
        }
      >
        <MoreHorizontalIcon />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-52 p-1.5">
        {member.isActive ? (
          <DropdownMenuItem
            variant="destructive"
            className="gap-2.5 px-2 py-2"
            onClick={() => setActive(false)}
          >
            <UserXIcon />
            Ngừng hoạt động
          </DropdownMenuItem>
        ) : (
          <DropdownMenuItem className="gap-2.5 px-2 py-2" onClick={() => setActive(true)}>
            <UserCheckIcon />
            Kích hoạt lại
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
