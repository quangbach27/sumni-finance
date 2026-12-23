import { Suspense } from 'react';

import { getRouteApi } from '@tanstack/react-router';
import { ShieldX } from 'lucide-react';
import { ErrorBoundary } from 'react-error-boundary';

import { ApiError } from '@/shared/model/api-error';
import { ContentLayout } from '@/shared/ui/layout/content-layout';
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/shared/ui/shadcn/empty';
import { Skeleton } from '@/shared/ui/shadcn/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/shared/ui/shadcn/tabs';

import type { SettingsRolesTab } from '../model/search-schema';

import { InvitationsTab } from './invitations-tab';
import { MembersTable } from './members-table';

const route = getRouteApi('/_app/settings/roles');

export function SettingsRolesPage() {
  const { tab = 'members' } = route.useSearch();
  const navigate = route.useNavigate();

  const handleTabChange = (next: SettingsRolesTab) =>
    navigate({ search: { tab: next === 'members' ? undefined : next }, replace: true });

  return (
    <ContentLayout
      title="Vai trò và quyền"
      description={
        <p className="max-w-2xl">
          Gán vai trò cho thành viên của sổ. Quyền ghi bút toán của Kế toán còn phụ thuộc nguồn quỹ
          được phân.
        </p>
      }
    >
      <Tabs value={tab} onValueChange={handleTabChange} className="mt-6 gap-4">
        <TabsList variant="line" className="w-full justify-start gap-4 border-b">
          <TabsTrigger value="members" className="flex-none px-0">
            Thành viên
          </TabsTrigger>
          <TabsTrigger value="invitations" className="flex-none px-0">
            Lời mời
          </TabsTrigger>
        </TabsList>

        <TabsContent value="members">
          <AdminOnly>
            <MembersTable />
          </AdminOnly>
        </TabsContent>
        <TabsContent value="invitations">
          <AdminOnly>
            <InvitationsTab />
          </AdminOnly>
        </TabsContent>
      </Tabs>
    </ContentLayout>
  );
}

function AdminOnly({ children }: { children: React.ReactNode }) {
  return (
    <ErrorBoundary
      fallbackRender={({ error }) => {
        // Anything but a missing permission is left to the route's error page.
        if (!(error instanceof ApiError && error.isForbidden)) throw error;
        return <ForbiddenState />;
      }}
    >
      <Suspense fallback={<TableSkeleton />}>{children}</Suspense>
    </ErrorBoundary>
  );
}

function ForbiddenState() {
  return (
    <Empty className="border py-16">
      <EmptyHeader>
        <EmptyMedia
          variant="icon"
          className="size-16 rounded-full [&_svg:not([class*='size-'])]:size-6"
        >
          <ShieldX />
        </EmptyMedia>
        <EmptyTitle className="text-base font-semibold">
          Bạn không có quyền xem trang này
        </EmptyTitle>
        <EmptyDescription>Chỉ Quản trị mới xem và phân quyền thành viên.</EmptyDescription>
      </EmptyHeader>
    </Empty>
  );
}

function TableSkeleton() {
  return (
    <div className="flex flex-col gap-2" aria-busy="true">
      <Skeleton className="h-11 w-full" />
      <Skeleton className="h-18 w-full" />
      <Skeleton className="h-18 w-full" />
    </div>
  );
}
