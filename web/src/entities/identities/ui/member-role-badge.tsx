import { cn } from 'cn';

import { Badge } from '@/shared/ui/shadcn/badge';

import { isMemberRole, MEMBER_ROLE_LABEL } from '../lib/member-role';
import type { MemberRole } from '../models/organization-member';

const ROLE_CLASS: Record<MemberRole, string> = {
  office_admin: 'bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300',
  office_accountant: 'bg-primary/10 text-primary',
  office_viewer: 'bg-sky-100 text-sky-800 dark:bg-sky-500/15 dark:text-sky-300',
};

type MemberRoleBadgeProps = {
  role: string;
  className?: string;
};

export function MemberRoleBadge({ role, className }: MemberRoleBadgeProps) {
  if (!isMemberRole(role)) {
    return (
      <Badge variant="outline" className={className}>
        {role}
      </Badge>
    );
  }

  return (
    <Badge className={cn('h-6 px-2.5 font-semibold', ROLE_CLASS[role], className)}>
      {MEMBER_ROLE_LABEL[role]}
    </Badge>
  );
}
