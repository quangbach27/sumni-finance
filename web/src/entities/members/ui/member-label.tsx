import { cn } from 'cn';

import type { MemberRef } from '../models/member';

import { MemberInitialsAvatar } from './member-initials-avatar';

/** A small avatar and the member's name, on one line. */
export function MemberLabel({ member, className }: { member: MemberRef; className?: string }) {
  return (
    <span className={cn('flex min-w-0 items-center gap-2', className)}>
      <MemberInitialsAvatar uuid={member.uuid} fullName={member.fullName} size="sm" />
      <span className="truncate">{member.fullName}</span>
    </span>
  );
}
