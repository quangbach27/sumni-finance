import { useSuspenseQuery } from '@tanstack/react-query';
import { MailX } from 'lucide-react';

import { InvitationActionsMenu } from '@/features/invite-member';

import { invitationQueries, InvitationStatus, MemberAvatar } from '@/entities/identities';

import { formatDateTime } from '@/shared/lib/format-date';
import { normalizeText } from '@/shared/lib/normalize-text';
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/shared/ui/shadcn/empty';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/shared/ui/shadcn/table';

type InvitationsTableProps = {
  search: string;
};

export function InvitationsTable({ search }: InvitationsTableProps) {
  const { data: invitations } = useSuspenseQuery(invitationQueries.list());

  const query = normalizeText(search.trim());
  const rows = query
    ? invitations.filter((inv) => normalizeText(inv.email).includes(query))
    : invitations;

  if (rows.length === 0) {
    return (
      <Empty className="border py-16">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <MailX />
          </EmptyMedia>
          <EmptyTitle className="text-base font-semibold">
            {query ? 'Không tìm thấy lời mời' : 'Chưa có lời mời nào'}
          </EmptyTitle>
          <EmptyDescription>
            {query ? 'Thử tìm với email khác.' : 'Mời thành viên để họ tham gia tổ chức.'}
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border">
      <Table>
        <TableHeader className="bg-muted/50">
          <TableRow>
            <TableHead className="text-muted-foreground h-11 px-5">Email</TableHead>
            <TableHead className="text-muted-foreground px-5">Trạng thái</TableHead>
            <TableHead className="text-muted-foreground px-5">Ngày tạo</TableHead>
            <TableHead className="w-16 px-5">
              <span className="sr-only">Thao tác</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((invitation) => (
            <TableRow key={invitation.id} className="hover:bg-transparent">
              <TableCell className="px-5 py-3">
                <div className="flex items-center gap-3">
                  <MemberAvatar name={invitation.email} size="default" />
                  <span className="truncate font-semibold">{invitation.email}</span>
                </div>
              </TableCell>
              <TableCell className="px-5">
                <InvitationStatus state={invitation.state} />
              </TableCell>
              <TableCell className="px-5 tabular-nums">
                {formatDateTime(invitation.createdAt)}
              </TableCell>
              <TableCell className="px-5 text-right">
                {invitation.state === 'pending' && (
                  <InvitationActionsMenu invitation={invitation} />
                )}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
