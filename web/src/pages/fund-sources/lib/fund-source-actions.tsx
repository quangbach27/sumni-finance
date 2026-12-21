import { type ComponentType, lazy, type LazyExoticComponent, type ReactNode } from 'react';

import { ListChecks, type LucideIcon, QrCode, Trash2, Users } from 'lucide-react';

import { canCreateVietQr, type FundSource } from '@/entities/fund-sources';

import type { DialogControlProps } from '@/shared/ui/lazy-dialog';

export type ActionDialog = {
  render: (fundSource: FundSource, control: DialogControlProps) => ReactNode;
  preload: () => void;
  /** React.lazy caches a rejection, so a failed load needs a new lazy component. */
  reset: () => void;
};

type ActionBase = {
  key: string;
  label: string;
  icon: LucideIcon;
  destructive?: boolean;
  /** Return false to hide the action for this fund source. */
  isVisible?: (fundSource: FundSource) => boolean;
  /** Set to show the action disabled, with this text as a hint. */
  disabledHint?: string;
};

export type FundSourceAction = ActionBase &
  (
    | { kind: 'link'; href: (fundSource: FundSource) => string }
    | { kind: 'dialog'; dialog?: ActionDialog }
  );

// `any` mirrors React.lazy's own constraint; props are still checked where `render` is written.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function lazyDialog<C extends ComponentType<any>>(
  load: () => Promise<{ default: C }>,
  render: (
    Dialog: LazyExoticComponent<C>,
    fundSource: FundSource,
    control: DialogControlProps,
  ) => ReactNode,
): ActionDialog {
  let Dialog = lazy(load);

  return {
    render: (fundSource, control) => render(Dialog, fundSource, control),
    // A failed preload is ignored; opening the dialog reports the error.
    preload: () => void load().catch(() => {}),
    reset: () => {
      Dialog = lazy(load);
    },
  };
}

const COMING_SOON = 'Sắp ra mắt';

const FUND_SOURCE_ACTIONS: FundSourceAction[] = [
  {
    kind: 'link',
    key: 'entries',
    label: 'Xem bút toán',
    icon: ListChecks,
    href: (fundSource) => `/fund-sources/${fundSource.uuid}`,
  },
  {
    kind: 'dialog',
    key: 'vietqr',
    label: 'Tạo mã VietQR',
    icon: QrCode,
    isVisible: canCreateVietQr,
    // Never import a value from this slice statically, or the lazy chunk is lost.
    dialog: lazyDialog(
      () => import('@/features/vietqr').then((m) => ({ default: m.VietQrDialog })),
      (Dialog, fundSource, control) => <Dialog {...control} account={fundSource} />,
    ),
  },
  {
    kind: 'dialog',
    key: 'permissions',
    label: 'Phân quyền kế toán',
    icon: Users,
    dialog: lazyDialog(
      () =>
        import('@/features/grant-fund-source-access').then((m) => ({
          default: m.FundSourceAccountantsDialog,
        })),
      (Dialog, fundSource, control) => <Dialog {...control} fundSource={fundSource} />,
    ),
  },
  {
    kind: 'dialog',
    key: 'delete',
    label: 'Xóa nguồn quỹ',
    icon: Trash2,
    destructive: true,
    disabledHint: COMING_SOON,
  },
];

export const getFundSourceActions = (fundSource: FundSource) =>
  FUND_SOURCE_ACTIONS.filter((action) => action.isVisible?.(fundSource) ?? true);
