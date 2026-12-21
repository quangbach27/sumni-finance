import { Suspense } from 'react';

import { ErrorBoundary } from 'react-error-boundary';

import { getErrorMessage } from '@/shared/model/error-message';
import type { DialogControlProps } from '@/shared/ui/lazy-dialog';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/shared/ui/shadcn/dialog';
import { Skeleton } from '@/shared/ui/shadcn/skeleton';

import { MemberFundAccessEditor } from './member-fund-access-editor';

export type MemberFundAccessDialogProps = DialogControlProps & {
  /** The member (an accountant) to grant fund sources to. */
  userId: string;
};

/** Lets an admin choose the fund sources whose entries one member may post, edit and void. */
export function MemberFundAccessDialog({
  open,
  onOpenChange,
  userId,
}: MemberFundAccessDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="gap-5 sm:max-w-xl">
        <DialogHeader className="gap-1 pr-8">
          <DialogTitle className="text-xl font-semibold">Cấp quyền ghi quỹ</DialogTitle>
          <DialogDescription>
            Chọn nguồn quỹ mà người này được ghi, sửa và hủy bút toán.
          </DialogDescription>
        </DialogHeader>

        <ErrorBoundary
          fallbackRender={({ error }) => (
            <p className="text-destructive py-6 text-center text-sm">{getErrorMessage(error)}</p>
          )}
        >
          <Suspense fallback={<EditorSkeleton />}>
            <MemberFundAccessEditor userId={userId} onDone={() => onOpenChange(false)} />
          </Suspense>
        </ErrorBoundary>
      </DialogContent>
    </Dialog>
  );
}

function EditorSkeleton() {
  return (
    <div className="flex flex-col gap-4" aria-busy="true">
      <Skeleton className="h-16 w-full" />
      <Skeleton className="h-11 w-full" />
      <Skeleton className="h-40 w-full" />
      <Skeleton className="h-16 w-full" />
    </div>
  );
}
