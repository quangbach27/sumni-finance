import { Plus } from 'lucide-react';

import { createLazyDialog } from '@/shared/ui/lazy-dialog';
import { Button } from '@/shared/ui/shadcn/button';
import { toast } from '@/shared/ui/shadcn/toast';

const CreateFundSourceLazyDialog = createLazyDialog(() =>
  import('./create-fund-source-dialog').then((m) => m.CreateFundSourceDialog),
);
export function CreateFundSourceButton() {
  return (
    <CreateFundSourceLazyDialog
      onLoadError={() => toast.add({ title: 'Không thể tải, vui lòng thử lại', type: 'error' })}
      renderTrigger={(props) => (
        <Button {...props} variant="default">
          <Plus />
          Thêm nguồn quỹ
        </Button>
      )}
    />
  );
}
