import * as React from 'react';

import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  InputGroupText,
} from '@/shared/ui/shadcn/input-group';

const formatter = new Intl.NumberFormat('vi-VN'); // 1000000 -> "1.000.000"

type MoneyInputProps = Omit<React.ComponentProps<'input'>, 'value' | 'onChange' | 'type'> & {
  value?: number;
  onChange: (value: number | undefined) => void;
  currency?: string;
};

export function MoneyInput({
  value,
  onChange,
  currency = 'đ',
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
        className="text-right"
        value={value === undefined ? '' : formatter.format(value)}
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
