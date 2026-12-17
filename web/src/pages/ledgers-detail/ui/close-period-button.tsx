import { LockKeyholeIcon } from 'lucide-react';

import { Button } from '@/shared/ui/shadcn/button';
import { toast } from '@/shared/ui/shadcn/toast';

import { ClosePeriodLazyDialog } from './close-period-lazy-dialog';

export function ClosePeriodButton({ periodUuid }: { periodUuid: string }) {
  return (
    <ClosePeriodLazyDialog
      dialogProps={{ periodUuid }}
      onLoadError={() => toast.add({ title: 'Không thể tải, vui lòng thử lại', type: 'error' })}
      renderTrigger={(props) => (
        <Button {...props} size="lg">
          <LockKeyholeIcon data-icon="inline-start" />
          Đóng kỳ
        </Button>
      )}
    />
  );
}
