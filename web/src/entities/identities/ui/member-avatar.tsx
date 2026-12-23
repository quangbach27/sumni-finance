import { cn } from 'cn';

import { Avatar, AvatarFallback, AvatarImage } from '@/shared/ui/shadcn/avatar';

type MemberAvatarProps = {
  name: string;
  pictureUrl?: string | null;
  size?: 'default' | 'sm' | 'lg';
  /** Class of the initial fallback, e.g. to color it. */
  fallbackClassName?: string;
  className?: string;
};

export function MemberAvatar({
  name,
  pictureUrl,
  size = 'lg',
  fallbackClassName,
  className,
}: MemberAvatarProps) {
  return (
    <Avatar size={size} className={className}>
      {pictureUrl && <AvatarImage src={pictureUrl} alt="" />}
      <AvatarFallback className={cn('font-medium', fallbackClassName)}>
        {name.trim().charAt(0).toUpperCase() || '?'}
      </AvatarFallback>
    </Avatar>
  );
}
