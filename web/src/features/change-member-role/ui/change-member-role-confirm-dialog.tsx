import { useSuspenseQuery } from '@tanstack/react-query';
import { ArrowRight, Ban, Check } from 'lucide-react';

import { accessGrantQueries, fundSourceUuidFromScope } from '@/entities/access-grants';
import {
  type FundSource,
  FundSourceIcon,
  fundSourceQueries,
  getFundSourceSubtitle,
} from '@/entities/fund-sources';
import { type MemberRole, MemberRoleBadge, type OrganizationMember } from '@/entities/identities';

import {
  AlertDialog,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
} from '@/shared/ui/shadcn/alert-dialog';
import { Button } from '@/shared/ui/shadcn/button';
import { Spinner } from '@/shared/ui/shadcn/spinner';

type ChangeMemberRoleConfirmDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  member: Pick<OrganizationMember, 'userId' | 'displayName' | 'email'>;
  from: MemberRole;
  to: MemberRole;
  isPending: boolean;
  onConfirm: () => void;
};

export function ChangeMemberRoleConfirmDialog({
  open,
  onOpenChange,
  member,
  from,
  to,
  isPending,
  onConfirm,
}: ChangeMemberRoleConfirmDialogProps) {
  const revokedFundSources = useRevokedFundSources(member.userId, to);
  const name = member.displayName;

  const notes =
    to === 'office_viewer'
      ? [
          `${name} sẽ không còn ghi, sửa hoặc hủy bút toán.`,
          revokedFundSources.length > 0
            ? 'Có hiệu lực ngay. Nếu đổi lại Kế toán, cần cấp lại nguồn quỹ.'
            : 'Có hiệu lực ngay. Bạn có thể đổi lại bất cứ lúc nào.',
        ]
      : [
          `${name} có thể ghi, sửa, hủy bút toán ở các nguồn quỹ được cấp.`,
          'Có hiệu lực ngay. Bạn có thể đổi lại bất cứ lúc nào.',
        ];

  return (
    <AlertDialog open={open} onOpenChange={(next) => !isPending && onOpenChange(next)}>
      <AlertDialogContent className="max-h-[90dvh] grid-cols-1 gap-0 overflow-x-hidden overflow-y-auto p-0 sm:max-w-lg">
        <div className="flex min-w-0 flex-col gap-5 p-6">
          <div className="flex flex-col gap-1.5">
            <AlertDialogTitle className="text-xl font-bold break-words">
              Đổi vai trò của {name}?
            </AlertDialogTitle>
            <AlertDialogDescription className="truncate">{member.email}</AlertDialogDescription>
          </div>

          <div className="bg-muted/50 flex items-center gap-4 rounded-xl border p-4">
            <MemberRoleBadge role={from} />
            <ArrowRight className="text-muted-foreground size-4" aria-label="thành" />
            <MemberRoleBadge role={to} />
          </div>

          {revokedFundSources.length > 0 && (
            <div className="border-destructive/20 bg-destructive/5 flex min-w-0 flex-col gap-3 rounded-xl border p-4">
              <p className="text-destructive flex items-center gap-2 font-semibold">
                <Ban className="size-4 shrink-0" />
                Quyền ghi {revokedFundSources.length} nguồn quỹ sẽ bị thu hồi
              </p>
              <ul className="flex min-w-0 flex-col items-start gap-2">
                {revokedFundSources.map((fundSource) => (
                  <li
                    key={fundSource.uuid}
                    title={fundSourceLabel(fundSource)}
                    className="bg-background flex h-9 max-w-full min-w-0 items-center gap-2 rounded-lg border px-3"
                  >
                    <FundSourceIcon
                      type={fundSource.type}
                      className="size-auto border-0 bg-transparent"
                    />
                    <span className="truncate font-medium">{fundSourceLabel(fundSource)}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <ul className="text-muted-foreground flex flex-col gap-2">
            {notes.map((note) => (
              <li key={note} className="flex items-start gap-3">
                <Check className="text-primary mt-0.5 size-4 shrink-0" />
                {note}
              </li>
            ))}
          </ul>
        </div>

        <div className="bg-muted/50 flex justify-end gap-2 border-t px-6 py-4">
          <AlertDialogClose render={<Button variant="outline" size="lg" disabled={isPending} />}>
            Hủy
          </AlertDialogClose>
          <Button size="lg" disabled={isPending} onClick={onConfirm}>
            {isPending && <Spinner />}
            Đổi vai trò
          </Button>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  );
}

/**
 * Fund sources the member may write to, which a demotion to viewer revokes. Reads
 * the same queries as the members table, so they are already cached.
 */
function useRevokedFundSources(userId: string, to: MemberRole) {
  const { data: grants } = useSuspenseQuery(accessGrantQueries.list({ resource: 'ledger_entry' }));
  const { data: fundSources } = useSuspenseQuery(fundSourceQueries.list());

  if (to !== 'office_viewer') return [];

  const granted = new Set(
    grants.filter((g) => g.userId === userId).map((g) => fundSourceUuidFromScope(g.scope)),
  );

  return fundSources.filter((f) => granted.has(f.uuid));
}

const fundSourceLabel = (fundSource: FundSource) =>
  [fundSource.name, getFundSourceSubtitle(fundSource)].filter(Boolean).join(' · ');
