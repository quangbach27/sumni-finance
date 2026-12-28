import { cn } from 'cn';

import { useAuth } from '@/entities/identities';
import type { Member } from '@/entities/members';

import { Badge } from '@/shared/ui/shadcn/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/shared/ui/shadcn/table';

import { ACTIVE_LABEL, INACTIVE_LABEL } from '../model/member-status';

import { MemberInitialsAvatar } from './member-initials-avatar';
import { MemberRowActions } from './member-row-actions';

type MembersTableProps = {
  members: Member[];
};

export function MembersTable({ members }: MembersTableProps) {
  const { role } = useAuth();
  // The API lets only admins change members.
  const canUpdate = role === 'office_admin';

  return (
    <Table className="text-sm">
      <TableHeader className="bg-muted sticky top-0 z-10">
        <TableRow className="border-b-0 shadow-[inset_0_-1px_0_var(--color-border)] hover:bg-transparent">
          <TableHead className="h-11 pl-4 font-semibold">Họ và tên</TableHead>
          <TableHead className="font-semibold">Tên hay gọi</TableHead>
          <TableHead className="font-semibold">Nhóm</TableHead>
          <TableHead className="font-semibold">Trạng thái</TableHead>
          {canUpdate && (
            <TableHead className="w-14 pr-4">
              <span className="sr-only">Thao tác</span>
            </TableHead>
          )}
        </TableRow>
      </TableHeader>
      <TableBody>
        {members.map((member) => (
          <TableRow key={member.uuid}>
            <TableCell className="h-16 pl-4">
              <div className="flex items-center gap-3">
                <MemberInitialsAvatar
                  uuid={member.uuid}
                  fullName={member.fullName}
                  className={cn(!member.isActive && 'opacity-50')}
                />
                <span className={cn('font-medium', !member.isActive && 'text-muted-foreground')}>
                  {member.fullName}
                </span>
              </div>
            </TableCell>
            <TableCell className="font-medium">
              {member.nickname ?? <span className="text-muted-foreground">—</span>}
            </TableCell>
            <TableCell>
              <Badge variant="outline" className="h-6 border-dashed px-2.5 font-normal">
                {member.group.displayName}
              </Badge>
            </TableCell>
            <TableCell>
              <span
                className={cn(
                  'flex items-center gap-2',
                  !member.isActive && 'text-muted-foreground',
                )}
              >
                <span
                  aria-hidden
                  className={cn(
                    'size-2 shrink-0 rounded-full',
                    member.isActive ? 'bg-primary' : 'bg-muted-foreground/60',
                  )}
                />
                {member.isActive ? ACTIVE_LABEL : INACTIVE_LABEL}
              </span>
            </TableCell>
            {canUpdate && (
              <TableCell className="pr-4 text-right">
                <MemberRowActions member={member} />
              </TableCell>
            )}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
