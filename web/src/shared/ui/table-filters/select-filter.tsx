import { cn } from 'cn';

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/shared/ui/shadcn/select';

import { ClearableControl, HIDE_TRAILING_CHEVRON, TRIGGER_IN_CONTROL } from './clearable-control';
import { type FilterConfig, getOptionLabel } from './model';

export const ALL_LABEL = 'Tất cả';

type SelectFilterProps = {
  filter: Extract<FilterConfig, { type: 'select' }>;
  value: string | undefined;
  /** `''` clears the filter. */
  onChange: (value: string) => void;
  className?: string;
};

/** "Danh mục ⌄" at rest; "Trạng thái: **Đã ghi sổ** ×", highlighted, once applied. */
export function SelectFilter({ filter, value, onChange, className }: SelectFilterProps) {
  const items = [
    { value: null, label: filter.allLabel ?? ALL_LABEL, count: filter.allCount },
    ...filter.options,
  ];
  // Counts need more room than the trigger's width.
  const hasCounts = items.some((item) => item.count !== undefined);
  const selectedLabel = getOptionLabel(filter, value);
  const shownLabel = selectedLabel ?? (filter.showAllLabel ? filter.allLabel : undefined);
  const fullText = shownLabel ? `${filter.label}: ${shownLabel}` : filter.label;

  return (
    <ClearableControl
      active={Boolean(selectedLabel)}
      clearLabel={`Bỏ lọc ${filter.label}`}
      onClear={() => onChange('')}
      className={className}
    >
      <Select
        items={items}
        value={selectedLabel ? value : null}
        onValueChange={(next) => onChange(next ?? '')}
      >
        <SelectTrigger
          aria-label={filter.label}
          title={fullText}
          className={cn(
            TRIGGER_IN_CONTROL,
            'data-placeholder:text-inherit data-[size=default]:h-full',
            selectedLabel && HIDE_TRAILING_CHEVRON,
          )}
        >
          <SelectValue>
            {() =>
              shownLabel ? (
                <>
                  <span>{filter.label}:</span>
                  <span className="max-w-48 truncate font-semibold">{shownLabel}</span>
                </>
              ) : (
                filter.label
              )
            }
          </SelectValue>
        </SelectTrigger>
        <SelectContent
          align="start"
          alignItemWithTrigger={false}
          className={cn(hasCounts && 'w-auto min-w-(--anchor-width)')}
        >
          {items.map((item) => (
            <SelectItem key={item.value ?? ''} value={item.value} className="py-2">
              {item.label}
              {item.count !== undefined && (
                <span className="text-muted-foreground ml-auto pl-6 tabular-nums">
                  {item.count}
                </span>
              )}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </ClearableControl>
  );
}
