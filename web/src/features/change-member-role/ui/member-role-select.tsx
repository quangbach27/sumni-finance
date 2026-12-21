import { useState } from 'react';

import { Check, ChevronDown, Lock } from 'lucide-react';

import { MEMBER_ROLE_LABEL, type MemberRole, type OrganizationMember } from '@/entities/identities';

import { getErrorMessage } from '@/shared/model/error-message';
import { Button } from '@/shared/ui/shadcn/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/shared/ui/shadcn/dropdown-menu';
import { toast } from '@/shared/ui/shadcn/toast';

import { useChangeMemberRole } from '../api/use-change-member-role';
import { ROLE_OPTIONS } from '../model/role-options';

import { ChangeMemberRoleConfirmDialog } from './change-member-role-confirm-dialog';

type MemberRoleSelectProps = {
  member: Pick<OrganizationMember, 'userId' | 'displayName' | 'email'>;
  /** Current role; only accountants and viewers can be changed. */
  role: Exclude<MemberRole, 'office_admin'>;
};

/** Role pill of a member row: pick a new role, then confirm the change. */
export function MemberRoleSelect({ member, role }: MemberRoleSelectProps) {
  const [nextRole, setNextRole] = useState<MemberRole | null>(null);
  const changeRole = useChangeMemberRole();

  const handleConfirm = () => {
    if (!nextRole) return;

    changeRole.mutate(
      { userId: member.userId, role: nextRole },
      {
        onSuccess: () => {
          setNextRole(null);
          toast.add({
            title: 'Đã đổi vai trò',
            description: `${member.displayName} giờ là ${MEMBER_ROLE_LABEL[nextRole]}`,
            type: 'success',
          });
        },
        onError: (error) =>
          toast.add({
            title: 'Không thể đổi vai trò',
            description: getErrorMessage(error),
            type: 'error',
          }),
      },
    );
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              variant="outline"
              size="sm"
              className="group border-primary/30 text-primary rounded-full px-3 font-semibold"
              aria-label={`Vai trò của ${member.displayName}`}
              disabled={changeRole.isPending}
            >
              {MEMBER_ROLE_LABEL[role]}
              <ChevronDown className="transition-transform group-data-popup-open:rotate-180" />
            </Button>
          }
        />
        <DropdownMenuContent align="start" className="w-80 p-2">
          {ROLE_OPTIONS.map((option) => {
            const isCurrent = option.role === role;

            return (
              <DropdownMenuItem
                key={option.role}
                disabled={!option.assignable}
                onClick={() => !isCurrent && setNextRole(option.role)}
                className={
                  isCurrent
                    ? 'bg-primary/10 items-start gap-3 rounded-lg p-3'
                    : 'items-start gap-3 rounded-lg p-3'
                }
              >
                <span className="text-muted-foreground mt-0.5 flex size-4 shrink-0">
                  {!option.assignable ? <Lock /> : isCurrent && <Check className="text-primary" />}
                </span>
                <span className="flex flex-col gap-0.5">
                  <span className={isCurrent ? 'text-primary font-semibold' : 'font-semibold'}>
                    {MEMBER_ROLE_LABEL[option.role]}
                  </span>
                  <span className="text-muted-foreground text-sm">{option.description}</span>
                </span>
              </DropdownMenuItem>
            );
          })}
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Outside the menu: anything inside it unmounts when the menu closes. */}
      {nextRole && (
        <ChangeMemberRoleConfirmDialog
          open
          onOpenChange={(open) => !open && setNextRole(null)}
          member={member}
          from={role}
          to={nextRole}
          isPending={changeRole.isPending}
          onConfirm={handleConfirm}
        />
      )}
    </>
  );
}
