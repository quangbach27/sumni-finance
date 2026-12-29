import { cn } from 'cn';

import { Avatar, AvatarFallback } from '@/shared/ui/shadcn/avatar';

import { getUuidColor } from '../lib/uuid-color';

/** "Lý Đức Hưng" -> "LH" */
function getInitials(fullName: string) {
  const words = fullName.trim().split(/\s+/);
  const picked = words.length > 1 ? [words[0], words[words.length - 1]] : words;
  return picked.map((word) => word.charAt(0).toUpperCase()).join('');
}

type MemberInitialsAvatarProps = {
  uuid: string;
  fullName: string;
  size?: 'sm' | 'lg';
  className?: string;
};

export function MemberInitialsAvatar({
  uuid,
  fullName,
  size = 'lg',
  className,
}: MemberInitialsAvatarProps) {
  return (
    // The name is next to it.
    <Avatar size={size} aria-hidden className={cn('after:hidden', className)}>
      <AvatarFallback className={cn('font-semibold', getUuidColor(uuid))}>
        {getInitials(fullName)}
      </AvatarFallback>
    </Avatar>
  );
}
