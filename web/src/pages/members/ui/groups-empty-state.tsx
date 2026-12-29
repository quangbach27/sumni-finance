import { UsersIcon } from 'lucide-react';

import { CreateMemberGroupButton } from '@/features/save-member-group';

import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/shared/ui/shadcn/empty';

export function GroupsEmptyState({ canCreate }: { canCreate: boolean }) {
  return (
    <Empty className="bg-card flex-none rounded-xl border py-10 md:py-16">
      <EmptyHeader className="max-w-md">
        <EmptyMedia
          variant="icon"
          className="bg-primary/10 text-primary size-16 rounded-full [&_svg:not([class*='size-'])]:size-6"
        >
          <UsersIcon />
        </EmptyMedia>
        <EmptyTitle className="text-lg font-semibold">Chưa có nhóm nào</EmptyTitle>
        <EmptyDescription>Mỗi thành viên cần thuộc một nhóm.</EmptyDescription>
      </EmptyHeader>
      {canCreate && (
        <EmptyContent>
          <CreateMemberGroupButton />
        </EmptyContent>
      )}
    </Empty>
  );
}
