import { ArrowRightLeft, Plus } from 'lucide-react';

import { Button } from '@/shared/ui/shadcn/button';
import { toast } from '@/shared/ui/shadcn/toast';

import { MemberFundAccessLazyDialog } from './member-fund-access-lazy-dialog';

type ManageMemberFundAccessButtonProps = {
  userId: string;
  /** "manage" when the member already has fund sources, "grant" for the first one. */
  variant?: 'manage' | 'grant';
};

export function ManageMemberFundAccessButton({
  userId,
  variant = 'manage',
}: ManageMemberFundAccessButtonProps) {
  return (
    <MemberFundAccessLazyDialog
      onLoadError={() => toast.add({ title: 'Không thể tải, vui lòng thử lại', type: 'error' })}
      renderTrigger={(props) => (
        <Button {...props} variant="outline" className="text-primary hover:text-primary">
          {variant === 'manage' ? <ArrowRightLeft /> : <Plus />}
          {variant === 'manage' ? 'Quản lý' : 'Cấp quyền'}
        </Button>
      )}
      dialogProps={{ userId }}
    />
  );
}
