import { Plus } from 'lucide-react';

import { Button } from '@/shared/ui/shadcn/button';
import { toast } from '@/shared/ui/shadcn/toast';

import type { CreateCategoriesSchema } from '../model/schema';

import { CreateCategoriesLazyDialog } from './create-categories-lazy-dialog';

type CreateCategoriesButtonProps = {
  /** Initial form values for the dialog. `null`/`undefined` starts with empty rows. */
  defaultValues?: CreateCategoriesSchema | null;
  variant?: React.ComponentProps<typeof Button>['variant'];
  className?: string;
  icon?: React.ReactNode;
  label?: string;
};

export function CreateCategoriesButton({
  defaultValues,
  variant = 'default',
  className,
  icon = <Plus data-icon="inline-start" />,
  label = 'Thêm danh mục',
}: CreateCategoriesButtonProps) {
  return (
    <CreateCategoriesLazyDialog
      onLoadError={() => toast.add({ title: 'Không thể tải, vui lòng thử lại', type: 'error' })}
      dialogProps={{ defaultValues }}
      renderTrigger={(props) => (
        <Button {...props} variant={variant} size="lg" className={className}>
          {icon}
          {label}
        </Button>
      )}
    />
  );
}
