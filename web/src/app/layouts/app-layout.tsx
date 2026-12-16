import { SidebarInset, SidebarProvider } from '@/shared/ui/shadcn/sidebar';

import { AppHeader } from './app-header';
import { AppSidebar } from './app-sidebar';

/**
 * App shell for authenticated pages.
 *
 * DESKTOP (>= md)
 * ┌──────────────┬──────────────────────────────────────────────┐
 * │ AppSidebar   │ AppHeader                                    │
 * │              │ [≡] │ Page title                    [theme]  │
 * │ ┌──────────┐ ├──────────────────────────────────────────────┤
 * │ │ Org      │ │ <main>                                       │
 * │ │ switcher │ │                                              │
 * │ └──────────┘ │   <Outlet />                                 │
 * │              │                                              │
 * │  Nguồn quỹ   │                                              │
 * │  Sổ cái      │                                              │
 * │  Cài đặt  ▾  │                                              │
 * │   └ Vai trò  │                                              │
 * │              │                                              │
 * │ ┌──────────┐ │                                              │
 * │ │ User     │ │                                              │
 * │ └──────────┘ │                                              │
 * └──────────────┴──────────────────────────────────────────────┘
 *
 * MOBILE (< md)
 * Closed (default)             Open (tap [≡])
 * ┌───────────────────┐        ┌──────────────┬░░░░░░░░░░░░░░┐
 * │ [≡] │ Title [🌙]  │        │ ┌──────────┐ │░░░░░░░░░░░░░░│
 * ├───────────────────┤        │ │ Org      │ │░░░ overlay ░░│
 * │ <main>            │        │ └──────────┘ │░░░░░░░░░░░░░░│
 * │                   │        │              │░░░░░░░░░░░░░░│
 * │   <Outlet />      │        │  Nguồn quỹ   │░ tap to     ░│
 * │                   │        │  Sổ cái      │░ close      ░│
 * │                   │        │  Cài đặt  ▾  │░░░░░░░░░░░░░░│
 * │                   │        │   └ Vai trò  │░░░░░░░░░░░░░░│
 * │                   │        │              │░░░░░░░░░░░░░░│
 * │                   │        │ ┌──────────┐ │░░░░░░░░░░░░░░│
 * │                   │        │ │ User     │ │░░░░░░░░░░░░░░│
 * │                   │        │ └──────────┘ │░░░░░░░░░░░░░░│
 * └───────────────────┘        └──────────────┴░░░░░░░░░░░░░░┘
 *
 * - SidebarProvider: owns collapse/open state and the cmd+b shortcut
 * - AppSidebar:      fixed column on desktop, drawer (Sheet) on mobile
 * - SidebarInset:    content area, full width on mobile
 * - AppHeader:       sticky top bar; [≡] is the only way to open the drawer
 * - Outlet:          renders the matched child route
 */

type AppLayoutProps = {
  children: React.ReactNode;
};

export function AppLayout({ children }: AppLayoutProps) {
  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset className="h-svh overflow-hidden">
        <AppHeader />
        {/* A size container, so a page can size a section to the visible height (`h-[100cqh]`). */}
        <div className="@container-size flex min-h-0 flex-1 flex-col overflow-y-auto">
          {children}
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
