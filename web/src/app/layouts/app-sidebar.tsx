import { lazy, Suspense } from 'react';

import { Link } from '@tanstack/react-router';
import { BookOpenIcon, ShieldCheck, UsersIcon, WalletIcon } from 'lucide-react';

import { useAuth } from '@/entities/identities';

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from '@/shared/ui/shadcn/sidebar';

import { NavSkeleton } from './nav-trigger';

const NavOrganization = lazy(() =>
  import('./nav-organization').then((m) => ({ default: m.NavOrganization })),
);
const NavUser = lazy(() => import('./nav-user').then((m) => ({ default: m.NavUser })));

type NavGroup = {
  label: string;
  /** Shown only to organization admins. */
  adminOnly?: boolean;
  items: { title: string; to: string; icon: typeof WalletIcon }[];
};

const NAV_GROUPS: NavGroup[] = [
  {
    label: 'Tài chính',
    items: [
      {
        title: 'Nguồn Quỹ',
        to: '/fund-sources',
        icon: WalletIcon,
      },
      {
        title: 'Sổ cái',
        to: '/ledgers',
        icon: BookOpenIcon,
      },
    ],
  },
  {
    label: 'Cài đặt',
    adminOnly: true,
    items: [
      {
        title: 'Vai trò và quyền',
        to: '/settings/roles',
        icon: ShieldCheck,
      },
    ],
  },
  {
    label: 'Văn Phòng',
    items: [
      {
        title: 'Thành viên',
        to: '/members',
        icon: UsersIcon,
      },
    ],
  },
];

export function AppSidebar() {
  const { setOpenMobile } = useSidebar();
  const { role } = useAuth();
  const groups = NAV_GROUPS.filter((group) => !group.adminOnly || role === 'office_admin');

  return (
    <Sidebar>
      <SidebarHeader>
        <Suspense fallback={<NavSkeleton />}>
          <NavOrganization />
        </Suspense>
      </SidebarHeader>
      <SidebarContent>
        {groups.map((group) => (
          <SidebarGroup key={group.label}>
            <SidebarGroupLabel>{group.label}</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu className="gap-2">
                {group.items.map(({ title, to, icon: Icon }) => (
                  <SidebarMenuItem key={title}>
                    <SidebarMenuButton
                      render={
                        <Link
                          to={to}
                          onClick={() => setOpenMobile(false)}
                          activeProps={{ 'data-active': true }}
                          activeOptions={{ exact: false, includeSearch: false }}
                        >
                          <Icon />
                          <span>{title}</span>
                        </Link>
                      }
                      className="data-[active=true]:font-medium"
                    />
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>
      <SidebarFooter>
        <Suspense fallback={<NavSkeleton />}>
          <NavUser />
        </Suspense>
      </SidebarFooter>
    </Sidebar>
  );
}
