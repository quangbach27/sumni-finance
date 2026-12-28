import { UsersIcon } from 'lucide-react';

import { CreateMembersButton } from '@/features/create-members';

import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/shared/ui/shadcn/empty';

export function MembersEmptyState() {
  return (
    <Empty className="bg-card flex-none rounded-xl border py-10 md:py-16">
      <EmptyHeader className="max-w-md">
        <EmptyMedia
          variant="icon"
          className="bg-primary/10 text-primary size-16 rounded-full [&_svg:not([class*='size-'])]:size-6"
        >
          <UsersIcon />
        </EmptyMedia>
        <EmptyTitle className="text-lg font-semibold">Chưa có thành viên nào</EmptyTitle>
        <EmptyDescription>Thêm thành viên đầu tiên để gán vào bút toán.</EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <CreateMembersButton />
      </EmptyContent>
    </Empty>
  );
}
