import { Fragment, Suspense, useState } from 'react';

import { Link } from '@tanstack/react-router';
import { MoreHorizontal } from 'lucide-react';
import { ErrorBoundary } from 'react-error-boundary';

import type { FundSource } from '@/entities/fund-sources';

import { Button } from '@/shared/ui/shadcn/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/shared/ui/shadcn/dropdown-menu';
import { toast } from '@/shared/ui/shadcn/toast';

import {
  type ActionDialog,
  type FundSourceAction,
  getFundSourceActions,
} from '../lib/fund-source-actions';

export function FundSourceCardMenu({ fundSource }: { fundSource: FundSource }) {
  // Kept after closing so the dialog's close animation can play.
  const [active, setActive] = useState<{ dialog: ActionDialog; open: boolean }>();

  const handleLoadError = (error: unknown) => {
    console.error('[FundSourceCardMenu]', error);
    active?.dialog.reset();
    setActive(undefined);
    toast.add({
      title: 'Không thể tải, vui lòng thử lại',
      type: 'error',
      actionProps: { children: 'Tải lại trang', onClick: () => window.location.reload() },
    });
  };

  const renderItem = (action: FundSourceAction) => {
    const dialog = action.kind === 'dialog' ? action.dialog : undefined;
    const disabled = !!action.disabledHint || (action.kind === 'dialog' && !dialog);
    const itemProps = {
      variant: action.destructive ? ('destructive' as const) : ('default' as const),
      className: 'items-start gap-2 py-2',
      disabled,
    };
    const content = (
      <>
        <action.icon className="mt-0.5" />
        <span className="flex flex-col">
          {action.label}
          {action.disabledHint && (
            <span className="text-muted-foreground text-xs">{action.disabledHint}</span>
          )}
        </span>
      </>
    );

    // A disabled link stays a plain item, so there is no anchor to follow.
    if (action.kind === 'link' && !disabled) {
      return (
        <DropdownMenuItem {...itemProps} render={<Link to={action.href(fundSource)} />}>
          {content}
        </DropdownMenuItem>
      );
    }

    return (
      <DropdownMenuItem
        {...itemProps}
        onClick={() => dialog && setActive({ dialog, open: true })}
        onPointerEnter={dialog?.preload}
        onFocus={dialog?.preload}
      >
        {content}
      </DropdownMenuItem>
    );
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button variant="ghost" size="icon" className="shrink-0" aria-label="Thao tác">
              <MoreHorizontal />
            </Button>
          }
        />
        <DropdownMenuContent align="end" className="w-64">
          <DropdownMenuGroup>
            <DropdownMenuLabel className="truncate">{fundSource.name}</DropdownMenuLabel>
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          {getFundSourceActions(fundSource).map((action) => (
            <Fragment key={action.key}>
              {action.destructive && <DropdownMenuSeparator />}
              {renderItem(action)}
            </Fragment>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Outside the menu: anything inside it unmounts when the menu closes. */}
      {active && (
        <ErrorBoundary fallback={null} onError={handleLoadError}>
          <Suspense fallback={null}>
            {active.dialog.render(fundSource, {
              open: active.open,
              onOpenChange: (open) => setActive({ ...active, open }),
            })}
          </Suspense>
        </ErrorBoundary>
      )}
    </>
  );
}
