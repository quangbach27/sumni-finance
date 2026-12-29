import { lazy, Suspense } from 'react';

import { getRouteApi } from '@tanstack/react-router';
import { InfoIcon } from 'lucide-react';

import { CreateMembersButton } from '@/features/create-members';
import { CreateMemberGroupButton } from '@/features/save-member-group';

import { useAuth } from '@/entities/identities';

import { ContentLayout } from '@/shared/ui/layout/content-layout';
import { Skeleton } from '@/shared/ui/shadcn/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/shared/ui/shadcn/tabs';

import type { MembersTab } from '../model/search-schema';

import { MembersListSkeleton } from './members-list-skeleton';

const MembersList = lazy(() => import('./members-list').then((m) => ({ default: m.MembersList })));
const GroupsTable = lazy(() => import('./groups-table').then((m) => ({ default: m.GroupsTable })));

const route = getRouteApi('/_app/members');

const DESCRIPTIONS: Record<MembersTab, string> = {
  members: 'Gắn thành viên vào bút toán để biết ai phụ trách từng khoản thu chi.',
  groups: 'Mỗi thành viên thuộc một nhóm, ví dụ Campus hoặc Đi làm.',
};

export function MembersPage() {
  const { tab = 'members' } = route.useSearch();
  const navigate = route.useNavigate();
  const { role } = useAuth();

  // The other params stay, so the member filters are still there on the way back.
  const handleTabChange = (next: MembersTab) =>
    navigate({
      search: (prev) => ({ ...prev, tab: next === 'members' ? undefined : next }),
      replace: true,
    });

  const getActions = () => {
    if (tab === 'members') return <CreateMembersButton />;
    // The API lets only admins create groups.
    return role === 'office_admin' ? <CreateMemberGroupButton /> : undefined;
  };

  return (
    <ContentLayout
      className="shrink-0 pb-0 md:pb-0"
      title="Thành viên"
      description={DESCRIPTIONS[tab]}
      additionalActions={getActions()}
    >
      <Tabs value={tab} onValueChange={handleTabChange} className="mt-6 gap-4">
        <TabsList variant="line" className="w-full justify-start gap-4 border-b">
          <TabsTrigger value="members" className="flex-none px-0">
            Thành viên
          </TabsTrigger>
          <TabsTrigger value="groups" className="flex-none px-0">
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
            <Suspense fallback={<MembersListSkeleton />}>
              <MembersList />
            </Suspense>
          </div>
        </TabsContent>

        <TabsContent value="groups" className="pb-6">
          <Suspense fallback={<Skeleton className="h-64 w-full rounded-xl" />}>
            <GroupsTable />
          </Suspense>
        </TabsContent>
      </Tabs>
    </ContentLayout>
  );
}
