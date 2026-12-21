import { FileTextIcon } from 'lucide-react';

import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/shared/ui/shadcn/empty';

export function FundSourceEntriesEmptyState() {
  return (
    <Empty className="bg-card rounded-xl border py-16">
      <EmptyHeader className="max-w-md">
        <EmptyMedia
          variant="icon"
          className="bg-primary/10 text-primary size-16 rounded-full [&_svg:not([class*='size-'])]:size-6"
        >
          <FileTextIcon />
        </EmptyMedia>
        <EmptyTitle className="text-lg font-semibold">Chưa có bút toán nào</EmptyTitle>
        <EmptyDescription>
          Bút toán của nguồn quỹ này trong mọi kỳ sổ cái sẽ hiển thị ở đây.
        </EmptyDescription>
      </EmptyHeader>
    </Empty>
  );
}
