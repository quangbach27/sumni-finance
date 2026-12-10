import { Copy } from 'lucide-react';

import { Button } from '@/shared/ui/shadcn/button';

type AccountCardProps = {
  ownerName: string;
  bankCode?: string;
  bankShortName?: string;
  accountNumber: string;
  onCopy: () => void;
};

export function AccountCard({
  ownerName,
  bankCode,
  bankShortName,
  accountNumber,
  onCopy,
}: AccountCardProps) {
  return (
    <div className="bg-muted flex items-center gap-3 rounded-xl p-3">
      <span className="bg-background text-primary flex size-11 shrink-0 items-center justify-center rounded-full text-xs font-semibold">
        {bankCode}
      </span>
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="text-foreground truncate font-semibold">{ownerName}</span>
        <span className="text-muted-foreground truncate">
          {bankShortName} · {accountNumber}
        </span>
      </div>
      <Button variant="ghost" size="icon" aria-label="Sao chép số tài khoản" onClick={onCopy}>
        <Copy />
      </Button>
    </div>
  );
}
