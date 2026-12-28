import { InfoIcon } from 'lucide-react';

import { CreateMembersButton } from '@/features/create-members';

import { ContentLayout } from '@/shared/ui/layout/content-layout';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/shared/ui/shadcn/tabs';

import { MembersList } from './members-list';

export function MembersPage() {
  return (
    <ContentLayout
      className="shrink-0 pb-0 md:pb-0"
      title="Thành viên"
      description="Gắn thành viên vào bút toán để biết ai phụ trách từng khoản thu chi."
      additionalActions={<CreateMembersButton />}
    >
      <Tabs value="members" className="mt-6 gap-4">
        <TabsList variant="line" className="w-full justify-start gap-4 border-b">
          <TabsTrigger value="members" className="flex-none px-0">
            Thành viên
          </TabsTrigger>
          {/* The groups screen does not exist yet. */}
          <TabsTrigger value="groups" disabled className="flex-none px-0">
            Nhóm
          </TabsTrigger>
        </TabsList>

        <TabsContent value="members">
          <p className="bg-muted/50 text-muted-foreground flex items-center gap-3 rounded-xl border px-4 py-3">
            <InfoIcon className="size-4 shrink-0" />
            Thành viên chỉ dùng để gán vào bút toán. Họ không cần tài khoản đăng nhập và không có
            quyền truy cập ứng dụng.
          </p>
          {/* One viewport tall: the page scrolls until the filter bar reaches the top, then the rows scroll. */}
          <div className="flex h-[100cqh] flex-col py-4">
            <MembersList />
          </div>
        </TabsContent>
      </Tabs>
    </ContentLayout>
  );
}
