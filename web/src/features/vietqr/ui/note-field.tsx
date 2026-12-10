import { useId } from 'react';

import { cn } from 'cn';

import { Field, FieldDescription, FieldError } from '@/shared/ui/shadcn/field';
import { Input } from '@/shared/ui/shadcn/input';

import { NOTE_MAX_LENGTH } from '../model/schema';

import { FieldHeader } from './field-header';
import { LockedInput } from './locked-input';

type NoteFieldProps = {
  value: string;
  onChange: (value: string) => void;
  locked?: boolean;
  hint?: string;
  error?: string;
};

export function NoteField({ value, onChange, locked, hint, error }: NoteFieldProps) {
  const id = useId();
  const errorId = `${id}-error`;
  const errorProps = {
    'aria-invalid': !!error || undefined,
    'aria-describedby': error ? errorId : undefined,
  };

  return (
    <Field data-invalid={!!error}>
      <FieldHeader
        htmlFor={id}
        label="Nội dung chuyển khoản"
        locked={locked}
        aside={
          <span
            className={cn(
              'text-muted-foreground text-xs tabular-nums',
              value.length > NOTE_MAX_LENGTH && 'text-destructive',
            )}
          >
            {value.length}/{NOTE_MAX_LENGTH}
          </span>
        }
      />
      {locked ? (
        <LockedInput id={id} value={value} {...errorProps} />
      ) : (
        <Input
          id={id}
          value={value}
          {...errorProps}
          autoComplete="off"
          onChange={(event) => onChange(event.target.value)}
        />
      )}
      {hint && <FieldDescription>{hint}</FieldDescription>}
      {error && <FieldError id={errorId}>{error}</FieldError>}
    </Field>
  );
}
