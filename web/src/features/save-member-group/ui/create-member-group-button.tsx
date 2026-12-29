import { Plus } from 'lucide-react';

import { Button } from '@/shared/ui/shadcn/button';
import { toast } from '@/shared/ui/shadcn/toast';

import { MemberGroupLazyDialog } from './member-group-lazy-dialog';

export function CreateMemberGroupButton() {
  return (
    <MemberGroupLazyDialog
      onLoadError={() => toast.add({ title: 'Không thể tải, vui lòng thử lại', type: 'error' })}
      renderTrigger={(props) => (
        <Button {...props} size="lg">
          <Plus data-icon="inline-start" />
          Thêm nhóm
        </Button>
      )}
    />
  );
}
