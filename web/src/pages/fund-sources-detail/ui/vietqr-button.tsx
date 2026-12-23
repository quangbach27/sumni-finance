import { QrCode } from 'lucide-react';

import type { FundSource } from '@/entities/fund-sources';

import { Button } from '@/shared/ui/shadcn/button';
import { toast } from '@/shared/ui/shadcn/toast';

import { VietQrLazyDialog } from './vietqr-lazy-dialog';

export function VietQrButton({ fundSource }: { fundSource: FundSource }) {
  return (
    <VietQrLazyDialog
      onLoadError={() => toast.add({ title: 'Không thể tải, vui lòng thử lại', type: 'error' })}
      renderTrigger={(props) => (
        <Button {...props} variant="outline" size="lg">
          <QrCode />
          Tạo mã VietQR
        </Button>
      )}
      dialogProps={{ account: fundSource }}
    />
  );
}
