import { Spinner } from '@/shared/ui/shadcn/spinner';

export function RoutePending() {
  return (
    <div className="flex flex-1 items-center justify-center p-8">
      <Spinner className="text-muted-foreground size-6" aria-label="Đang tải" />
    </div>
  );
}
