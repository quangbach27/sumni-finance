import { Plus } from 'lucide-react';

import { Button } from '@/shared/ui/shadcn/button';
import { toast } from '@/shared/ui/shadcn/toast';

import { CreateFundSourceLazyDialog } from './create-fund-source-lazy-dialog';

export function CreateFundSourceButton() {
  return (
    <CreateFundSourceLazyDialog
      onLoadError={() => toast.add({ title: 'Không thể tải, vui lòng thử lại', type: 'error' })}
      renderTrigger={(props) => (
        <Button {...props} variant="default" size="lg">
          <Plus />
          Thêm nguồn quỹ
        </Button>
      )}
      dialogProps={{
        defaultFundSourceType: 'bank',
      }}
    />
  );
}
