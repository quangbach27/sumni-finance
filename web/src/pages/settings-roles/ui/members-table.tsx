import { useSuspenseQuery } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { cn } from 'cn';
import { Info } from 'lucide-react';

import { MemberRoleSelect } from '@/features/change-member-role';

import { accessGrantQueries, fundSourceUuidFromScope } from '@/entities/access-grants';
import { type FundSource, fundSourceQueries } from '@/entities/fund-sources';
import {
  isMemberRole,
  MemberAvatar,
  MemberRoleBadge,
  organizationQueries,
  useAuth,
} from '@/entities/identities';

import { Badge } from '@/shared/ui/shadcn/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/shared/ui/shadcn/table';

import { MemberFundSourcesCell } from './member-fund-sources-cell';

export function MembersTable() {
  const { user, role: currentRole } = useAuth();
  const canChangeRoles = currentRole === 'office_admin';
  const { data: members } = useSuspenseQuery(organizationQueries.memberList());
  const { data: grants } = useSuspenseQuery(accessGrantQueries.list({ resource: 'ledger_entry' }));
  const { data: fundSources } = useSuspenseQuery(fundSourceQueries.list());

  const fundSourceByUuid = new Map(fundSources.map((f) => [f.uuid, f]));
  const fundSourcesByUser = new Map<string, FundSource[]>();
  for (const grant of grants) {
    const fundSource = fundSourceByUuid.get(fundSourceUuidFromScope(grant.scope) ?? '');
    if (!fundSource) continue;
    fundSourcesByUser.set(grant.userId, [
      ...(fundSourcesByUser.get(grant.userId) ?? []),
      fundSource,
    ]);
  }

  return (
    <div className="overflow-hidden rounded-xl border">
      <Table>
        <TableHeader className="bg-muted/50">
          <TableRow>
            <TableHead className="text-muted-foreground h-11 px-5">Thành viên</TableHead>
            <TableHead className="text-muted-foreground px-5">Vai trò</TableHead>
            <TableHead className="text-muted-foreground px-5">Nguồn quỹ ghi được</TableHead>
            <TableHead className="text-muted-foreground px-5">Trạng thái</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {members.map((member) => {
            const isSelf = member.userId === user?.id;
            return (
              <TableRow
                key={member.userId}
                className={cn('hover:bg-transparent', isSelf && 'bg-muted/30 hover:bg-muted/30')}
              >
                <TableCell className="px-5 py-4">
                  <div className="flex items-center gap-3">
                    <MemberAvatar
                      name={member.displayName}
                      pictureUrl={member.profilePictureUrl}
                      fallbackClassName="bg-primary text-primary-foreground"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="truncate font-semibold">{member.displayName}</span>
                        {isSelf && (
                          <Badge
                            variant="outline"
                            title="Tài khoản của bạn"
                            className="border-primary/40 bg-primary/5 text-primary h-5 shrink-0 rounded-full px-2 font-medium"
                          >
                            Bạn
                          </Badge>
                        )}
                      </div>
                      <p className="text-muted-foreground truncate">{member.email}</p>
                    </div>
                  </div>
                </TableCell>
                <TableCell className="px-5">
                  {canChangeRoles && isMemberRole(member.role) && member.role !== 'office_admin' ? (
                    <MemberRoleSelect member={member} role={member.role} />
                  ) : (
                    <MemberRoleBadge role={member.role} />
                  )}
                </TableCell>
                <TableCell className="px-5">
                  <MemberFundSourcesCell
                    userId={member.userId}
                    role={member.role}
                    fundSources={fundSourcesByUser.get(member.userId) ?? []}
                  />
                </TableCell>
                <TableCell className="px-5">
                  <span className="text-primary flex items-center gap-2 font-semibold">
                    <span className="bg-primary size-2 rounded-full" aria-hidden />
                    Đang hoạt động
                  </span>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
      <p className="bg-muted/50 text-muted-foreground flex items-center gap-2 border-t px-5 py-3 text-sm">
        <Info className="size-4 shrink-0" />
        <span>
          Nguồn quỹ của Kế toán được gán trong{' '}
          <Link
            to="/fund-sources"
            className="text-primary font-semibold underline underline-offset-2"
          >
            Nguồn quỹ › Phân quyền kế toán
          </Link>
          . Chỉ Quản trị mới đổi được vai trò.
        </span>
      </p>
    </div>
  );
}
