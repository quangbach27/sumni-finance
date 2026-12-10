import { Lock } from 'lucide-react';

import { FieldLabel } from '@/shared/ui/shadcn/field';

type FieldHeaderProps = {
  htmlFor: string;
  label: string;
  locked?: boolean;
  /** Right side of an editable field, e.g. a character counter. */
  aside?: React.ReactNode;
};

export function FieldHeader({ htmlFor, label, locked, aside }: FieldHeaderProps) {
  return (
    <div className="flex items-center justify-between gap-2">
      <FieldLabel htmlFor={htmlFor}>{locked ? label : `${label} (tùy chọn)`}</FieldLabel>
      {locked ? (
        <span className="bg-muted text-muted-foreground flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium">
          <Lock className="size-3" />
          Cố định
        </span>
      ) : (
        aside
      )}
    </div>
  );
}
