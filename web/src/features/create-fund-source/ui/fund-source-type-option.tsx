import { Banknote, Landmark } from 'lucide-react';
import type { ComponentType } from 'react';

import type { FundSourceType } from '@/entities/fund-sources';

import { toast } from '@/shared/ui/shadcn/toast';

import { CreateFundSourceLazyDialog } from './create-fund-source-lazy-dialog';

type OptionConfig = {
  icon: ComponentType<{ className?: string }>;
  title: string;
  description: string;
};

const OPTION_CONFIG: Record<FundSourceType, OptionConfig> = {
  bank: {
    icon: Landmark,
    title: 'Ngân hàng',
    description: 'Theo dõi số dư tài khoản và tạo mã VietQR.',
  },
  cash: {
    icon: Banknote,
    title: 'Tiền mặt',
    description: 'Theo dõi số dư tiền mặt do một người giữ.',
  },
};

export function FundSourceTypeOption({ type }: { type: FundSourceType }) {
  const { icon: Icon, title, description } = OPTION_CONFIG[type];

  return (
    <CreateFundSourceLazyDialog
      onLoadError={() => toast.add({ title: 'Không thể tải, vui lòng thử lại', type: 'error' })}
      renderTrigger={(props) => (
        <button
          type="button"
          {...props}
          className="bg-card hover:border-primary hover:bg-primary/5 focus-visible:ring-ring flex w-full items-center gap-3 rounded-xl border p-4 text-left transition-colors outline-none focus-visible:ring-2"
        >
          <span className="bg-muted text-primary flex size-10 shrink-0 items-center justify-center rounded-full">
            <Icon className="size-5" />
          </span>
          <span className="flex flex-col">
            <span className="text-sm font-semibold">{title}</span>
            <span className="text-muted-foreground text-sm">{description}</span>
          </span>
        </button>
      )}
      dialogProps={{ defaultFundSourceType: type }}
    />
  );
}
