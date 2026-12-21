import { Suspense } from 'react';

import { ErrorBoundary } from 'react-error-boundary';

import type { FundSource } from '@/entities/fund-sources';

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

import { AccountantsEditor } from './accountants-editor';

export type FundSourceAccountantsDialogProps = DialogControlProps & {
  fundSource: FundSource;
};

/** Lets an admin choose the accountants who may post and void entries of one fund source. */
export function FundSourceAccountantsDialog({
  open,
  onOpenChange,
  fundSource,
}: FundSourceAccountantsDialogProps) {
  const fundLabel = [fundSource.details.ownerName, fundSource.name].filter(Boolean).join(' · ');

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="gap-5 sm:max-w-lg">
        <DialogHeader className="gap-1 pr-8">
          <DialogTitle className="text-lg font-semibold">Phân quyền kế toán</DialogTitle>
          <DialogDescription>
            Quỹ: <span className="text-foreground font-medium">{fundLabel}</span>
          </DialogDescription>
        </DialogHeader>

        <ErrorBoundary
          fallbackRender={({ error }) => (
            <p className="text-destructive py-6 text-center text-sm">{getErrorMessage(error)}</p>
          )}
        >
          <Suspense fallback={<EditorSkeleton />}>
            <AccountantsEditor
              fundSourceUuid={fundSource.uuid}
              onDone={() => onOpenChange(false)}
            />
          </Suspense>
        </ErrorBoundary>
      </DialogContent>
    </Dialog>
  );
}

function EditorSkeleton() {
  return (
    <div className="flex flex-col gap-4" aria-busy="true">
      <Skeleton className="h-14 w-full" />
      <Skeleton className="h-10 w-full" />
      <Skeleton className="h-16 w-full" />
      <Skeleton className="h-16 w-full" />
    </div>
  );
}
