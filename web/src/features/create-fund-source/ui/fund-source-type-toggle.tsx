import { Banknote, Landmark } from 'lucide-react';

// import type { ComponentProps } from 'react';
import type { FundSourceType } from '@/entities/fund-sources';

import type { FormFieldRenderProps } from '@/shared/ui/form-field';
import { ToggleGroup, ToggleGroupItem } from '@/shared/ui/shadcn/toggle-group';

const TYPE_OPTIONS = [
  { value: 'bank', label: 'Ngân hàng', icon: Landmark },
  { value: 'cash', label: 'Tiền mặt', icon: Banknote },
] as const satisfies ReadonlyArray<{
  value: FundSourceType;
  label: string;
  icon: React.ElementType;
}>;

// type FundSourceType = (typeof TYPE_OPTIONS)[number]['value'];

type Props = Omit<FormFieldRenderProps, 'value' | 'onChange'> & {
  value?: FundSourceType;
  onChange: (value: FundSourceType) => void;
};

export function FundSourceTypeToggle({ value, onChange, disabled, ...props }: Props) {
  const handleValueChange = (groupValue: string[]) => {
    // Clicking the active item emits [], so ignore it to keep a value selected
    const next = TYPE_OPTIONS.find((o) => o.value === groupValue[0]);
    if (next) onChange(next.value);
  };

  return (
    <ToggleGroup
      {...props}
      value={value ? [value] : []}
      onValueChange={handleValueChange}
      disabled={disabled}
      variant="outline"
    >
      {TYPE_OPTIONS.map(({ value: optionValue, label, icon: Icon }) => (
        <ToggleGroupItem
          key={optionValue}
          value={optionValue}
          aria-label={label}
          className="data-pressed:border-primary data-pressed:bg-primary/10 data-pressed:text-primary hover:bg-primary/10 hover:text-primary hover:border-primary h-12 flex-1 gap-2 data-pressed:border-2"
        >
          <Icon />
          {label}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}
