import { cn } from 'cn';

import { INVITATION_STATE_LABEL } from '../lib/invitation-state';
import type { InvitationState } from '../models/invitation';

const STATE_CLASS: Record<InvitationState, { text: string; dot: string }> = {
  pending: { text: 'text-amber-700 dark:text-amber-400', dot: 'bg-amber-500' },
  accepted: { text: 'text-primary', dot: 'bg-primary' },
  expired: { text: 'text-muted-foreground font-medium', dot: 'bg-muted-foreground' },
  revoked: { text: 'text-muted-foreground font-medium', dot: 'bg-muted-foreground' },
};

type InvitationStatusProps = {
  state: InvitationState;
  className?: string;
};

export function InvitationStatus({ state, className }: InvitationStatusProps) {
  const { text, dot } = STATE_CLASS[state];

  return (
    <span className={cn('flex items-center gap-2 font-semibold', text, className)}>
      <span className={cn('size-2 rounded-full', dot)} aria-hidden />
      {INVITATION_STATE_LABEL[state]}
    </span>
  );
}
