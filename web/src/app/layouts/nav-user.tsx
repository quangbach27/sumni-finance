import { useQueryClient } from '@tanstack/react-query';
import { ChevronsUpDownIcon, LogOutIcon } from 'lucide-react';

import { type AuthUser, useAuth } from '@/entities/identities';

import { Avatar, AvatarFallback, AvatarImage } from '@/shared/ui/shadcn/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/shared/ui/shadcn/dropdown-menu';
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from '@/shared/ui/shadcn/sidebar';

import { NAV_MENU_CLASS, NAV_TRIGGER_CLASS } from './nav-trigger';

const initialsOf = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]!.toUpperCase())
    .join('');

function UserSummary({ user, name }: { user: AuthUser; name: string }) {
  return (
    <>
      <Avatar className="size-9 rounded-lg after:rounded-lg">
        {user.profilePictureUrl && (
          <AvatarImage src={user.profilePictureUrl} alt="" className="rounded-lg" />
        )}
        <AvatarFallback className="rounded-lg">{initialsOf(name)}</AvatarFallback>
      </Avatar>
      <span className="grid min-w-0 flex-1 text-left leading-tight">
        <span className="truncate text-sm font-semibold">{name}</span>
        <span className="text-muted-foreground truncate text-xs">{user.email}</span>
      </span>
    </>
  );
}

export function NavUser() {
  const { user, signOut } = useAuth();
  const { isMobile } = useSidebar();
  const queryClient = useQueryClient();

  if (!user) return null;

  const name = [user.firstName, user.lastName].filter(Boolean).join(' ') || user.email;

  const handleSignOut = () => {
    queryClient.clear();
    void signOut({ returnTo: window.location.origin });
  };

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <SidebarMenuButton size="lg" variant="outline" className={NAV_TRIGGER_CLASS}>
                <UserSummary user={user} name={name} />
                <ChevronsUpDownIcon className="text-muted-foreground ml-auto size-4" />
              </SidebarMenuButton>
            }
          />
          <DropdownMenuContent
            side={isMobile ? 'top' : 'right'}
            align="end"
            sideOffset={12}
            className={NAV_MENU_CLASS}
          >
            <DropdownMenuGroup>
              <DropdownMenuLabel className="px-2 pb-2 text-xs font-semibold tracking-wider uppercase">
                Tài khoản
              </DropdownMenuLabel>
              <div className="flex items-center gap-3 p-2">
                <UserSummary user={user} name={name} />
              </div>
            </DropdownMenuGroup>
            <DropdownMenuSeparator className="my-2" />
            <DropdownMenuItem onClick={handleSignOut} className="gap-3 rounded-lg p-2">
              <span className="flex size-9 items-center justify-center rounded-lg border">
                <LogOutIcon />
              </span>
              Đăng xuất
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
