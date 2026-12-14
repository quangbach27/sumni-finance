import { Pencil } from 'lucide-react';

import { Button } from '@/shared/ui/shadcn/button';

export function PencilButton(props: Omit<React.ComponentProps<typeof Button>, 'children'>) {
  return (
    <Button type="button" variant="outline" size="icon" className="rounded-full" {...props}>
      <Pencil />
    </Button>
  );
}
