import * as React from 'react';

import { cn } from 'cn';

import { formatNumber } from '@/shared/lib/format-money';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  InputGroupText,
} from '@/shared/ui/shadcn/input-group';

type MoneyInputProps = Omit<React.ComponentProps<'input'>, 'value' | 'onChange' | 'type'> & {
  value?: number;
  onChange: (value: number | undefined) => void;
  currency?: string;
};

export function MoneyInput({
  value,
  onChange,
  currency = 'đ',
  className,
  ...props // id, name, ref, onBlur, aria-invalid, aria-describedby, disabled...
}: MoneyInputProps) {
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const digits = e.target.value.replace(/\D/g, '');
    onChange(digits ? Number(digits) : undefined);
  };

  return (
    <InputGroup>
      <InputGroupInput
        {...props}
        inputMode="numeric"
        autoComplete="off"
        className={cn('text-right', className)}
        value={value === undefined ? '' : formatNumber(value)}
        onChange={handleChange}
      />
      <InputGroupAddon align="inline-end">
        <InputGroupText className="gap-3">
          <span className="bg-border h-5 w-px" aria-hidden />
          <span className="underline">{currency}</span>
        </InputGroupText>
      </InputGroupAddon>
    </InputGroup>
  );
}
