import { Plus } from 'lucide-react';

import { Button } from '@/shared/ui/shadcn/button';
import { toast } from '@/shared/ui/shadcn/toast';

import { InviteMemberLazyDialog } from './invite-member-lazy-dialog';

export function InviteMemberButton() {
  return (
    <InviteMemberLazyDialog
      onLoadError={() => toast.add({ title: 'Không thể tải, vui lòng thử lại', type: 'error' })}
      renderTrigger={(props) => (
        <Button {...props} size="lg" className="shrink-0">
          <Plus />
          Mời thành viên
        </Button>
      )}
    />
  );
}
