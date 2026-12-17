import { Badge } from '@/shared/ui/shadcn/badge';

export function StatementStatusBadge({ isReconciled }: { isReconciled: boolean }) {
  return isReconciled ? (
    <Badge className="bg-primary/10 text-primary h-6 px-2.5 font-semibold">Đã khớp</Badge>
  ) : (
    <Badge className="bg-muted text-muted-foreground h-6 px-2.5 font-semibold">Chưa đối soát</Badge>
  );
}
