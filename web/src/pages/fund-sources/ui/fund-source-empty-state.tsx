import { Wallet } from 'lucide-react';

import { FundSourceTypeOption } from '@/features/create-fund-source';

import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/shared/ui/shadcn/empty';

export function FundSourceEmptyState() {
  return (
    <div className="flex flex-col gap-6">
      <Empty className="border py-16">
        <EmptyHeader>
          <EmptyMedia
            variant="icon"
            className="size-16 rounded-full [&_svg:not([class*='size-'])]:size-6"
          >
            <Wallet />
          </EmptyMedia>
          <EmptyTitle className="text-base font-semibold">Chưa có nguồn quỹ</EmptyTitle>
          <EmptyDescription>
            Thêm tài khoản ngân hàng hoặc tiền mặt để bắt đầu theo dõi số dư.
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
      <div className="grid gap-4 sm:grid-cols-2">
        <FundSourceTypeOption type="bank" />
        <FundSourceTypeOption type="cash" />
      </div>
    </div>
  );
}
