import { cn } from 'cn';

import { Avatar, AvatarFallback } from '@/shared/ui/shadcn/avatar';

const PALETTE = [
  'bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-200',
  'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200',
  'bg-violet-100 text-violet-800 dark:bg-violet-950 dark:text-violet-200',
  'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-200',
  'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-200',
];

/** From the uuid's random tail, so a member keeps their color on every page and filter. */
const getColor = (uuid: string) => PALETTE[parseInt(uuid.slice(-4), 16) % PALETTE.length];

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
      <AvatarFallback className={cn('font-semibold', getColor(uuid))}>
        {getInitials(fullName)}
      </AvatarFallback>
    </Avatar>
  );
}
