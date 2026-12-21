import { SidebarMenu, SidebarMenuButton, SidebarMenuItem } from '@/shared/ui/shadcn/sidebar';
import { Skeleton } from '@/shared/ui/shadcn/skeleton';

/** Card-style sidebar trigger: bordered, with a teal border and soft ring while its menu is open. */
export const NAV_TRIGGER_CLASS =
  'h-14 rounded-xl px-2.5 bg-background hover:bg-background hover:text-foreground active:bg-background active:text-foreground data-open:hover:bg-background data-open:hover:text-foreground data-popup-open:shadow-[0_0_0_1px_var(--primary)] data-popup-open:ring-4 data-popup-open:ring-primary/10';

export const NAV_MENU_CLASS = 'w-72 rounded-xl p-2 shadow-lg';

export function NavSkeleton() {
  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <SidebarMenuButton size="lg" variant="outline" disabled className={NAV_TRIGGER_CLASS}>
          <Skeleton className="size-9 rounded-lg" />
          <span className="grid flex-1 gap-1.5">
            <Skeleton className="h-3.5 w-24" />
            <Skeleton className="h-3 w-20" />
          </span>
        </SidebarMenuButton>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
