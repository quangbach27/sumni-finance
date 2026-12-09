import { type ComponentType, lazy, Suspense, useState } from 'react';

import { ErrorBoundary } from 'react-error-boundary';

export type DialogControlProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export type LazyDialogTriggerProps = {
  onClick: () => void;
  onPointerEnter: () => void;
  onFocus: () => void;
  'aria-haspopup': 'dialog';
  'aria-expanded': boolean;
};

type Loader<T> = () => Promise<ComponentType<T>>;

/** Props the caller must supply on top of open/onOpenChange. */
type ExtraProps<T> = Omit<T, keyof DialogControlProps>;

export type LazyDialogProps<T extends DialogControlProps> = {
  /** Renders the opener. Spread the received props onto your button. */
  renderTrigger: (props: LazyDialogTriggerProps) => React.ReactNode;
  /** Shown while the chunk loads (e.g. a spinner overlay). Defaults to nothing. */
  fallback?: React.ReactNode;
  /** Called when the chunk (or the dialog's render) fails. Show a toast here. */
  onLoadError?: (error: unknown) => void;
} & (Record<PropertyKey, never> extends ExtraProps<T>
  ? { dialogProps?: ExtraProps<T> } // dialog needs no extra props
  : { dialogProps: ExtraProps<T> }); // dialog has required extra props

export function createLazyDialog<T extends DialogControlProps>(load: Loader<T>) {
  const makeLazy = () => lazy(() => load().then((component) => ({ default: component })));

  let Dialog = makeLazy();

  // A rejected lazy() stays rejected forever, so a failed load needs a fresh one.
  // Lives outside the component so nothing is reassigned during render.
  const resetDialog = () => {
    Dialog = makeLazy();
  };

  return function LazyDialog({
    renderTrigger,
    fallback = null,
    onLoadError,
    dialogProps,
  }: LazyDialogProps<T>) {
    const [open, setOpen] = useState(false);
    // Stays true after the first open so the dialog's close animation can play
    const [hasOpened, setHasOpened] = useState(false);

    const prefetch = () => {
      // A failed prefetch must not become an unhandled rejection;
      // the boundary handles the error if the user actually opens the dialog.
      load().catch(() => {});
    };

    const handleError = (error: unknown) => {
      console.error('[LazyDialog]', error); // swap for your error reporter
      resetDialog();
      setOpen(false);
      setHasOpened(false); // unmounts the boundary, so the next open starts fresh
      onLoadError?.(error);
    };

    const props = { ...dialogProps, open, onOpenChange: setOpen } as unknown as T;

    return (
      <>
        {renderTrigger({
          onClick: () => {
            setHasOpened(true);
            setOpen(true);
          },
          onPointerEnter: prefetch,
          onFocus: prefetch,
          'aria-haspopup': 'dialog',
          'aria-expanded': open,
        })}
        {hasOpened && (
          <ErrorBoundary fallback={null} onError={handleError}>
            <Suspense fallback={fallback}>
              <Dialog {...props} />
            </Suspense>
          </ErrorBoundary>
        )}
      </>
    );
  };
}
