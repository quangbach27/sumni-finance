import { type Ref, useState } from 'react';

import { CalendarIcon } from 'lucide-react';
import { vi } from 'react-day-picker/locale';

import { formatPlainDate } from '@/shared/lib/iso-date';
import { Button } from '@/shared/ui/shadcn/button';
import { Calendar } from '@/shared/ui/shadcn/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/shared/ui/shadcn/popover';

type DatePickerProps = {
  id?: string;
  /** Id of the field's label. With `id`, the button is read as label then date. */
  labelid?: string;
  value?: Date;
  onChange: (date: Date) => void;
  onBlur?: () => void;
  disabled?: boolean;
  ref?: Ref<HTMLButtonElement>;
  'aria-invalid'?: boolean;
  'aria-describedby'?: string;
};

export function DatePicker({
  id,
  labelid,
  value,
  onChange,
  onBlur,
  disabled,
  ref,
  'aria-invalid': ariaInvalid,
  'aria-describedby': ariaDescribedBy,
}: DatePickerProps) {
  const [open, setOpen] = useState(false);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button
            ref={ref}
            id={id}
            type="button"
            variant="outline"
            aria-labelledby={id && labelid ? `${labelid} ${id}` : undefined}
            aria-invalid={ariaInvalid}
            aria-describedby={ariaDescribedBy}
            onBlur={onBlur}
            disabled={disabled}
            className="h-10 w-full justify-between font-normal tabular-nums"
          />
        }
      >
        {value ? formatPlainDate(value) : <span className="text-muted-foreground">dd/mm/yyyy</span>}
        <CalendarIcon className="text-muted-foreground" />
      </PopoverTrigger>
      <PopoverContent align="start" className="w-auto p-0">
        <Calendar
          mode="single"
          required
          autoFocus
          locale={vi}
          selected={value}
          defaultMonth={value}
          onSelect={(date) => {
            onChange(date);
            setOpen(false);
          }}
        />
      </PopoverContent>
    </Popover>
  );
}
