import { ListChecks, MoreHorizontal, QrCode, Trash2, Users } from 'lucide-react';
import type { ComponentType } from 'react';

import type { FundSource } from '@/entities/fund-sources';

import { useIsMobile } from '@/shared/lib/hooks/use-mobile';
import { Button } from '@/shared/ui/shadcn/button';
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from '@/shared/ui/shadcn/drawer';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/shared/ui/shadcn/dropdown-menu';

import { getFundSourceSubtitle } from '../lib/fund-source-display';

import { FundSourceAvatar } from './fund-source-avatar';

type MenuAction = {
  key: string;
  label: string;
  icon: ComponentType<{ className?: string }>;
  hint?: string;
  destructive?: boolean;
  disabled?: boolean;
};

const getActions = (fundSource: FundSource): MenuAction[] => {
  const actions: MenuAction[] = [{ key: 'entries', label: 'Xem bút toán', icon: ListChecks }];

  if (fundSource.type === 'bank') {
    actions.push({ key: 'vietqr', label: 'Tạo mã VietQR', icon: QrCode });
  }

  actions.push({ key: 'permissions', label: 'Phân quyền kế toán', icon: Users });

  return actions;
};

const deleteAction: MenuAction = {
  key: 'delete',
  label: 'Xóa nguồn quỹ',
  icon: Trash2,
  hint: 'Đã có bút toán, không thể xóa',
  destructive: true,
  disabled: true,
};

const TriggerIcon = () => <MoreHorizontal />;

export function FundSourceCardMenu({ fundSource }: { fundSource: FundSource }) {
  const isMobile = useIsMobile();
  const actions = getActions(fundSource);
  const subtitle = getFundSourceSubtitle(fundSource);

  if (isMobile) {
    return (
      <Drawer showSwipeHandle>
        <DrawerTrigger
          render={
            <Button variant="ghost" size="icon" className="shrink-0" aria-label="Thao tác">
              <TriggerIcon />
            </Button>
          }
        />
        <DrawerContent className="max-w-md px-3 pb-6">
          <DrawerHeader className="flex-row items-center gap-3 px-2 pb-4">
            <FundSourceAvatar fundSource={fundSource} className="size-12" />
            <div className="flex min-w-0 flex-col gap-0.5 text-left">
              <DrawerTitle className="truncate font-semibold">{fundSource.name}</DrawerTitle>
              <DrawerDescription className="truncate">{subtitle}</DrawerDescription>
            </div>
          </DrawerHeader>
          <div className="flex flex-col border-t pt-2">
            {[...actions, deleteAction].map((action) => (
              <div key={action.key}>
                {action.destructive && <div className="my-2 border-t" />}
                <button
                  type="button"
                  disabled={action.disabled}
                  className="data-[destructive=true]:text-destructive flex w-full items-start gap-3 rounded-md px-2 py-3 text-left text-sm disabled:opacity-60"
                  data-destructive={action.destructive}
                >
                  <action.icon className="mt-0.5 size-4 shrink-0" />
                  <span className="flex flex-col">
                    {action.label}
                    {action.hint && (
                      <span className="text-muted-foreground text-xs">{action.hint}</span>
                    )}
                  </span>
                </button>
              </div>
            ))}
          </div>
        </DrawerContent>
      </Drawer>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button variant="ghost" size="icon" className="shrink-0" aria-label="Thao tác">
            <TriggerIcon />
          </Button>
        }
      />
      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="truncate">{fundSource.name}</DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        {actions.map((action) => (
          <DropdownMenuItem key={action.key} className="py-2">
            <action.icon />
            {action.label}
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" disabled className="items-start py-2">
          <deleteAction.icon className="mt-0.5" />
          <span className="flex flex-col">
            {deleteAction.label}
            <span className="text-muted-foreground text-xs">{deleteAction.hint}</span>
          </span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
