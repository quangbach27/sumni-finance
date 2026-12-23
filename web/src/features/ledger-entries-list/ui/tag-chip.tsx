import { cn } from 'cn';

/** A sub-category ("thẻ") shown as a dashed pill. */
export function TagChip({ name, className }: { name: string; className?: string }) {
  return (
    <span
      className={cn(
        'text-foreground inline-flex rounded-full border border-dashed px-2 text-xs leading-5',
        className,
      )}
    >
      {name}
    </span>
  );
}
