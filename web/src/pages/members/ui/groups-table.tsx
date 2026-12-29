import { useSuspenseQuery } from '@tanstack/react-query';

import { MemberGroupActionsMenu } from '@/features/save-member-group';

import { useAuth } from '@/entities/identities';
import { MemberGroupLabel, memberGroupQueries } from '@/entities/members';

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/shared/ui/shadcn/table';

import { GroupsEmptyState } from './groups-empty-state';

/** The org's groups. The API returns all of them, so there is no pagination. */
export function GroupsTable() {
  const { role } = useAuth();
  const { data: groups } = useSuspenseQuery(memberGroupQueries.list());
  // The API lets only admins change groups.
  const canUpdate = role === 'office_admin';

  if (groups.length === 0) return <GroupsEmptyState canCreate={canUpdate} />;

  const memberTotal = groups.reduce((sum, group) => sum + group.totalMemberCount, 0);

  return (
    <div className="bg-card overflow-hidden rounded-xl border">
      <Table className="text-sm">
        <TableHeader className="bg-muted">
          <TableRow className="hover:bg-transparent">
            <TableHead className="h-11 pl-4 font-semibold">Nhóm</TableHead>
            <TableHead className="text-right font-semibold">Thành viên</TableHead>
            <TableHead className="pr-4 text-right font-semibold">Đang hoạt động</TableHead>
            {canUpdate && (
              <TableHead className="w-24 pr-4">
                <span className="sr-only">Thao tác</span>
              </TableHead>
            )}
          </TableRow>
        </TableHeader>
        <TableBody>
          {groups.map((group) => (
            <TableRow key={group.uuid}>
              <TableCell className="h-14 pl-4">
                <MemberGroupLabel group={group} />
              </TableCell>
              <TableCell className="text-right tabular-nums">
                <Count value={group.totalMemberCount} />
              </TableCell>
              <TableCell className="pr-4 text-right tabular-nums">
                <Count value={group.memberCount} />
              </TableCell>
              {canUpdate && (
                <TableCell className="pr-4 text-right">
                  <MemberGroupActionsMenu group={group} />
                </TableCell>
              )}
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <p className="text-muted-foreground border-t px-4 py-3.5 text-sm">
        {groups.length} nhóm · {memberTotal} thành viên
      </p>
    </div>
  );
}

function Count({ value }: { value: number }) {
  return value > 0 ? value : <span className="text-muted-foreground">—</span>;
}
