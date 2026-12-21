import { PlusIcon } from 'lucide-react';

import { Button } from '@/shared/ui/shadcn/button';
import { toast } from '@/shared/ui/shadcn/toast';

import { useOpenLedgerPeriodDefaultValues } from '../model/use-default-values';

import { OpenLedgerPeriodLazyDialog } from './open-ledger-period-lazy-dialog';

type OpenLedgerPeriodButtonProps = {
  disabled?: boolean;
};

export function OpenLedgerPeriodButton({ disabled }: OpenLedgerPeriodButtonProps) {
  const { defaultValues } = useOpenLedgerPeriodDefaultValues();

  return (
    <OpenLedgerPeriodLazyDialog
      onLoadError={() => toast.add({ title: 'Không thể tải, vui lòng thử lại', type: 'error' })}
      renderTrigger={(props) => (
        <Button {...props} size="lg" disabled={disabled}>
          <PlusIcon data-icon="inline-start" />
          Mở kỳ {defaultValues.name}
        </Button>
      )}
    />
  );
}
