import { useState } from 'react';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from '@tanstack/react-router';
import { cn } from 'cn';
import { CheckIcon, ChevronsUpDownIcon, PlusIcon, SlidersHorizontalIcon } from 'lucide-react';

import { OrganizationAvatar, organizationQueries, useAuth } from '@/entities/identities';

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
import { Spinner } from '@/shared/ui/shadcn/spinner';
import { toast } from '@/shared/ui/shadcn/toast';

import { NAV_MENU_CLASS, NAV_TRIGGER_CLASS, NavSkeleton } from './nav-trigger';

const APP_NAME = 'Tài Chính Sumni';

function OrganizationLabel({ name }: { name: string }) {
  return (
    <span className="grid min-w-0 flex-1 text-left leading-tight">
      <span className="truncate text-sm font-semibold">{name}</span>
      <span className="text-muted-foreground truncate text-xs">{APP_NAME}</span>
    </span>
  );
}

export function NavOrganization() {
  const { organizationId, switchOrganization } = useAuth();
  const { isMobile } = useSidebar();
  const { data: organizations, isPending } = useQuery(organizationQueries.list());
  const queryClient = useQueryClient();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [switchingId, setSwitchingId] = useState<string | null>(null);

  if (isPending) return <NavSkeleton />;

  const current = organizations?.find((org) => org.id === organizationId);

  const handleSelect = async (id: string) => {
    if (id === organizationId || switchingId) return;
    setSwitchingId(id);

    // 1. Switch organization. Only this step failing means "cannot switch".
    try {
      // Stop requests started under the old organization so they can't
      // write old data into the cache after the switch.
      await queryClient.cancelQueries();
      await switchOrganization(id);
    } catch {
      toast.add({ title: 'Không thể chuyển văn phòng', type: 'error' });
      setSwitchingId(null);
      return;
    }
    // 2. Refresh the app for the new office.
    try {
      // Every cached record belongs to the old office. A record page (`$uuid`)
      // can't survive the switch, so go to the ledgers list; list pages just refetch.
      const onRecordPage = router.state.matches.some((match) => 'uuid' in match.params);

      if (onRecordPage) {
        // Leave the page first so it doesn't refetch the old record
        // under the new office while the cache is being cleared.
        await router.navigate({ to: '/ledgers' });
        queryClient.clear();
      } else {
        await queryClient.resetQueries();
        await router.invalidate();
      }

      setOpen(false);
    } catch {
      // The switch worked, but refreshing failed. Reload to get a clean state.
      toast.add({ title: 'Không thể làm mới dữ liệu', type: 'error' });
      window.location.reload();
    } finally {
      setSwitchingId(null);
    }
  };

  const handleOpenChange = (next: boolean) => {
    if (!next && switchingId) return;
    setOpen(next);
  };

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu open={open} onOpenChange={handleOpenChange}>
          <DropdownMenuTrigger
            render={
              <SidebarMenuButton size="lg" variant="outline" className={NAV_TRIGGER_CLASS}>
                <OrganizationAvatar />
                <OrganizationLabel name={current?.name ?? 'Chọn văn phòng'} />
                <ChevronsUpDownIcon className="text-muted-foreground ml-auto size-4" />
              </SidebarMenuButton>
            }
          />
          <DropdownMenuContent
            side={isMobile ? 'bottom' : 'right'}
            align="start"
            sideOffset={12}
            className={NAV_MENU_CLASS}
          >
            <DropdownMenuGroup>
              <DropdownMenuLabel className="px-2 pb-2 text-xs font-semibold tracking-wider uppercase">
                Văn phòng
              </DropdownMenuLabel>
              {organizations?.map((org) => {
                const isCurrent = org.id === organizationId;
                const isSwitching = org.id === switchingId;
                return (
                  <DropdownMenuItem
                    key={org.id}
                    closeOnClick={false}
                    disabled={switchingId !== null && !isSwitching}
                    onClick={() => handleSelect(org.id)}
                    className={cn(
                      'gap-3 rounded-lg p-2',
                      (isCurrent || isSwitching) && 'bg-primary/10 focus:bg-primary/10',
                    )}
                  >
                    <OrganizationAvatar />
                    <OrganizationLabel name={org.name} />
                    {isSwitching ? (
                      <Spinner className="text-primary ml-auto" />
                    ) : (
                      isCurrent && <CheckIcon className="text-primary ml-auto" />
                    )}
                  </DropdownMenuItem>
                );
              })}
            </DropdownMenuGroup>
            <DropdownMenuSeparator className="my-2" />
            <DropdownMenuItem disabled className="gap-3 rounded-lg p-2 data-disabled:opacity-100">
              <span className="flex size-9 items-center justify-center rounded-lg border">
                <SlidersHorizontalIcon />
              </span>
              Cài đặt văn phòng
            </DropdownMenuItem>
            <DropdownMenuItem
              disabled
              className="text-muted-foreground gap-3 rounded-lg p-2 data-disabled:opacity-100"
            >
              <span className="flex size-9 items-center justify-center rounded-lg border border-dashed">
                <PlusIcon />
              </span>
              Thêm văn phòng
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
