import { LockKeyholeOpenIcon } from 'lucide-react';

import { Button } from '@/shared/ui/shadcn/button';
import { toast } from '@/shared/ui/shadcn/toast';

import { ReopenPeriodLazyDialog } from './reopen-period-lazy-dialog';

export function ReopenPeriodButton({ periodUuid }: { periodUuid: string }) {
  return (
    <ReopenPeriodLazyDialog
      dialogProps={{ periodUuid }}
      onLoadError={() => toast.add({ title: 'Không thể tải, vui lòng thử lại', type: 'error' })}
      renderTrigger={(props) => (
        <Button {...props} size="lg" variant="outline">
          <LockKeyholeOpenIcon data-icon="inline-start" />
          Mở lại kỳ
        </Button>
      )}
    />
  );
}
