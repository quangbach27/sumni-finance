import { MoreHorizontalIcon, PencilIcon } from 'lucide-react';

import type { MemberGroup } from '@/entities/members';

import { Button } from '@/shared/ui/shadcn/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/shared/ui/shadcn/dropdown-menu';
import { toast } from '@/shared/ui/shadcn/toast';

import { MemberGroupLazyDialog } from './member-group-lazy-dialog';

type MemberGroupActionsMenuProps = {
  group: MemberGroup;
};

/** The row's "⋯" menu: edit the group. */
export function MemberGroupActionsMenu({ group }: MemberGroupActionsMenuProps) {
  return (
    <MemberGroupLazyDialog
      dialogProps={{ group }}
      onLoadError={() => toast.add({ title: 'Không thể tải, vui lòng thử lại', type: 'error' })}
      // The whole menu, not just its item: the dialog must stay mounted when the menu closes.
      renderTrigger={({ onClick, onPointerEnter, onFocus }) => (
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={`Thao tác nhóm ${group.displayName}`}
                onPointerEnter={onPointerEnter}
                onFocus={onFocus}
              />
            }
          >
            <MoreHorizontalIcon />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-44 p-1.5">
            <DropdownMenuItem className="gap-2.5 px-2 py-2" onClick={onClick}>
              <PencilIcon />
              Sửa nhóm
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    />
  );
}
