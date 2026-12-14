import { cn } from 'cn';

import { Badge } from '@/shared/ui/shadcn/badge';

type TagChipProps = React.ComponentProps<typeof Badge>;

export function TagChip({ className, ...props }: TagChipProps) {
  return (
    <Badge
      variant="outline"
      className={cn('border-primary/20 bg-primary/10 text-primary h-6 px-2.5 text-xs', className)}
      {...props}
    />
  );
}
