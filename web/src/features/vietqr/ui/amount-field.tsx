import { useId } from 'react';

import { formatNumber, formatVnd } from '@/shared/lib/format-money';
import { MoneyInput } from '@/shared/ui/money-input';
import { Field, FieldDescription, FieldError } from '@/shared/ui/shadcn/field';
import { ToggleGroup, ToggleGroupItem } from '@/shared/ui/shadcn/toggle-group';

import { FieldHeader } from './field-header';
import { LockedInput } from './locked-input';

const PRESETS = [100_000, 200_000, 500_000, 1_000_000];
const MAX_AMOUNT = 9_999_999_999_999; // EMVCo allows 13 characters

type AmountFieldProps = {
  value?: number;
  onChange: (value: number | undefined) => void;
  locked?: boolean;
  hint?: string;
  error?: string;
};

export function AmountField({ value, onChange, locked, hint, error }: AmountFieldProps) {
  const id = useId();
  const errorId = `${id}-error`;
  const errorProps = {
    'aria-invalid': !!error || undefined,
    'aria-describedby': error ? errorId : undefined,
  };

  return (
    <Field data-invalid={!!error}>
      <FieldHeader htmlFor={id} label="Số tiền" locked={locked} />
      {locked ? (
        <LockedInput id={id} value={value === undefined ? '' : formatVnd(value)} {...errorProps} />
      ) : (
        <>
          <MoneyInput
            id={id}
            {...errorProps}
            className="text-left"
            placeholder="0"
            value={value}
            onChange={(next) => {
              if (next === undefined || next <= MAX_AMOUNT) onChange(next);
            }}
          />
          <ToggleGroup
            variant="outline"
            aria-label="Số tiền gợi ý"
            spacing={1}
            className="text-foreground w-full flex-wrap"
            value={value === undefined ? [] : [String(value)]}
            onValueChange={([next]) => onChange(next ? Number(next) : undefined)}
          >
            {PRESETS.map((preset) => (
              <ToggleGroupItem
                key={preset}
                value={String(preset)}
                className="aria-pressed:border-primary aria-pressed:bg-primary/10 aria-pressed:text-primary hover:border-primary hover:text-primary hover:bg-primary/10 rounded-full"
              >
                {formatNumber(preset)}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </>
      )}
      {hint && <FieldDescription>{hint}</FieldDescription>}
      {error && <FieldError id={errorId}>{error}</FieldError>}
    </Field>
  );
}
