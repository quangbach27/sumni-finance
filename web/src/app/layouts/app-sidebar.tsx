import { Link } from '@tanstack/react-router';
import { BookOpenIcon, ShieldCheck, WalletIcon } from 'lucide-react';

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

import { NavUser } from './nav-user';

const NAV_GROUPS = [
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
    label: 'Quản trị',
    items: [
      {
        title: 'Vai trò và quyền',
        to: 'settings/roles',
        icon: ShieldCheck,
      },
    ],
  },
];

export function AppSidebar() {
  const { setOpenMobile } = useSidebar();

  return (
    <Sidebar>
      <SidebarHeader>Header</SidebarHeader>
      <SidebarContent>
        {NAV_GROUPS.map((group) => (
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
        <NavUser />
      </SidebarFooter>
    </Sidebar>
  );
}
