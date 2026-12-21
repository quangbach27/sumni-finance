import { cn } from 'cn';
import type { ReactNode } from 'react';

import { Avatar, AvatarFallback, AvatarImage } from '@/shared/ui/shadcn/avatar';

type MemberRowProps = {
  name: string;
  email?: string;
  pictureUrl?: string | null;
  badge?: ReactNode;
  action: ReactNode;
  /** Highlights the row as about to be revoked. */
  pendingRemoval?: boolean;
  /** Uses the primary color for the avatar (a current accountant). */
  emphasized?: boolean;
};

export function MemberRow({
  name,
  email,
  pictureUrl,
  badge,
  action,
  pendingRemoval = false,
  emphasized = false,
}: MemberRowProps) {
  return (
    <li className={cn('flex items-center gap-3 px-3 py-2.5', pendingRemoval && 'bg-destructive/5')}>
      <Avatar size="lg">
        {pictureUrl && <AvatarImage src={pictureUrl} alt="" />}
        <AvatarFallback
          className={cn(
            'font-medium',
            emphasized && !pendingRemoval && 'bg-primary text-primary-foreground',
            pendingRemoval && 'bg-muted-foreground text-background',
          )}
        >
          {name.trim().charAt(0).toUpperCase() || '?'}
        </AvatarFallback>
      </Avatar>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="truncate font-medium">{name}</span>
          {badge}
        </div>
        {email && <p className="text-muted-foreground truncate text-xs">{email}</p>}
      </div>
      <div className="shrink-0">{action}</div>
    </li>
  );
}
