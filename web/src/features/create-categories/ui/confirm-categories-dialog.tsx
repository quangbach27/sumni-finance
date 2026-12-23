import {
  AlertDialog,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
} from '@/shared/ui/shadcn/alert-dialog';
import { Button } from '@/shared/ui/shadcn/button';
import { TagChip } from '@/shared/ui/tag-chip';

import type { CreateCategoriesSchema } from '../model/schema';

type ConfirmCategoriesDialogProps = {
  values: CreateCategoriesSchema | null;
  onOpenChange: (open: boolean) => void;
  onConfirm: (values: CreateCategoriesSchema) => void;
  isPending?: boolean;
};

export function ConfirmCategoriesDialog({
  values,
  onOpenChange,
  onConfirm,
  isPending,
}: ConfirmCategoriesDialogProps) {
  return (
    <AlertDialog open={values !== null} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        {values && (
          <>
            <div className="flex flex-col gap-1">
              <AlertDialogTitle className="text-xl">
                Xác nhận thêm {values.rows.length} danh mục?
              </AlertDialogTitle>
              <AlertDialogDescription>
                {values.rows.length} danh mục ·{' '}
                {values.rows.reduce((sum, row) => sum + row.tags.length, 0)} thẻ
              </AlertDialogDescription>
            </div>

            <ol className="max-h-[60vh] overflow-y-auto rounded-2xl border">
              {values.rows.map((row, i) => (
                <li key={i} className="flex gap-4 border-b p-4 last:border-b-0">
                  <span className="text-muted-foreground w-4">{i + 1}</span>
                  <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                    <span className="font-semibold">{row.name}</span>
                    {row.description && (
                      <span className="text-muted-foreground">{row.description}</span>
                    )}
                    {row.tags.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5">
                        {row.tags.map((tag) => (
                          <TagChip key={tag}>{tag}</TagChip>
                        ))}
                      </div>
                    ) : (
                      <span className="text-muted-foreground text-sm">Không có thẻ</span>
                    )}
                  </div>
                </li>
              ))}
            </ol>

            <div className="grid grid-cols-2 gap-2">
              <AlertDialogClose
                render={<Button variant="outline" size="lg" disabled={isPending} />}
              >
                Quay lại sửa
              </AlertDialogClose>
              <Button
                type="button"
                size="lg"
                disabled={isPending}
                onClick={() => onConfirm(values)}
              >
                Thêm {values.rows.length} danh mục
              </Button>
            </div>
          </>
        )}
      </AlertDialogContent>
    </AlertDialog>
  );
}
