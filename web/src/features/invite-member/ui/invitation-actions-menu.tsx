import { useState } from 'react';

import { Ban, MoreHorizontal, RotateCw } from 'lucide-react';

import type { Invitation } from '@/entities/identities';

import { getErrorMessage } from '@/shared/model/error-message';
import { Button } from '@/shared/ui/shadcn/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/shared/ui/shadcn/dropdown-menu';
import { toast } from '@/shared/ui/shadcn/toast';

import { useResendInvitation } from '../api/use-resend-invitation';
import { useRevokeInvitation } from '../api/use-revoke-invitation';

import { RevokeInvitationConfirmDialog } from './revoke-invitation-confirm-dialog';

type InvitationActionsMenuProps = {
  invitation: Pick<Invitation, 'id' | 'email'>;
};

/** "…" menu of a pending invitation: resend it or revoke it. */
export function InvitationActionsMenu({ invitation }: InvitationActionsMenuProps) {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const resend = useResendInvitation();
  const revoke = useRevokeInvitation();

  const handleResend = () =>
    resend.mutate(invitation.id, {
      onSuccess: () =>
        toast.add({ title: 'Đã gửi lại lời mời', description: invitation.email, type: 'success' }),
      onError: (error) =>
        toast.add({
          title: 'Không thể gửi lại lời mời',
          description: getErrorMessage(error),
          type: 'error',
        }),
    });

  const handleRevoke = () =>
    revoke.mutate(invitation.id, {
      onSuccess: () => {
        setConfirmOpen(false);
        toast.add({ title: 'Đã thu hồi lời mời', description: invitation.email, type: 'success' });
      },
      onError: (error) =>
        toast.add({
          title: 'Không thể thu hồi lời mời',
          description: getErrorMessage(error),
          type: 'error',
        }),
    });

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              variant="outline"
              size="icon"
              aria-label={`Thao tác lời mời ${invitation.email}`}
              disabled={resend.isPending || revoke.isPending}
            >
              <MoreHorizontal />
            </Button>
          }
        />
        <DropdownMenuContent align="end" className="w-48">
          <DropdownMenuItem onClick={handleResend}>
            <RotateCw />
            Gửi lại lời mời
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" onClick={() => setConfirmOpen(true)}>
            <Ban />
            Thu hồi lời mời
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Outside the menu: anything inside it unmounts when the menu closes. */}
      <RevokeInvitationConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        email={invitation.email}
        isPending={revoke.isPending}
        onConfirm={handleRevoke}
      />
    </>
  );
}
