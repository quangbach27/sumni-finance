import { cn } from 'cn';

import { ClearableControl, HIDE_TRAILING_CHEVRON, TRIGGER_IN_CONTROL } from './clearable-control';
import type { FilterConfig } from './model';

type CustomFilterControlProps = {
  filter: Extract<FilterConfig, { type: 'custom' }>;
  value: string | undefined;
  /** `''` clears the filter. */
  onChange: (value: string) => void;
  className?: string;
};

/** The feature's own control, framed like the other filters. */
export function CustomFilter({ filter, value, onChange, className }: CustomFilterControlProps) {
  return (
    <ClearableControl
      active={Boolean(value)}
      clearLabel={`Bỏ lọc ${filter.label}`}
      onClear={() => onChange('')}
      className={className}
    >
      {filter.render({
        value: value || undefined,
        onChange,
        className: cn(TRIGGER_IN_CONTROL, value && HIDE_TRAILING_CHEVRON),
      })}
    </ClearableControl>
  );
}
