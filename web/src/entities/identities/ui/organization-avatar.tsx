import { cn } from 'cn';
import { BuildingIcon } from 'lucide-react';

type OrganizationAvatarProps = {
  className?: string;
};

export function OrganizationAvatar({ className }: OrganizationAvatarProps) {
  return (
    <span
      className={cn(
        'flex size-9 shrink-0 items-center justify-center rounded-lg bg-linear-to-br from-fuchsia-500 to-indigo-500 text-white',
        className,
      )}
    >
      <BuildingIcon className="size-5!" />
    </span>
  );
}
