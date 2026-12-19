import { Link } from '@tanstack/react-router';
import type { ComponentProps } from 'react';

import { Button } from '@/shared/ui/shadcn/button';

type LedgerLinkButtonProps = Omit<ComponentProps<typeof Button>, 'nativeButton' | 'render'>;

/** App routes start sign-in themselves, so both signed-in and signed-out users just enter the ledgers. */
export function LedgerLinkButton(props: LedgerLinkButtonProps) {
  return <Button nativeButton={false} render={<Link to="/ledgers" />} {...props} />;
}
