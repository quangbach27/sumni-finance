import { useId } from 'react';

import { cn } from 'cn';
import type { Control, ControllerRenderProps, FieldValues, Path } from 'react-hook-form';
import { Controller } from 'react-hook-form';

import { Field, FieldDescription, FieldError, FieldLabel } from '../shadcn/field';

export type FormFieldRenderProps<
  T extends FieldValues = FieldValues,
  N extends Path<T> = Path<T>,
> = ControllerRenderProps<T, N> & {
  id: string;
  /** Use as `aria-labelledby` on non-labelable controls (groups, toggles). */
  labelid: string;
  'aria-invalid': boolean | undefined;
  'aria-describedby': string | undefined;
  'aria-required': boolean | undefined;
};

type FormFieldProps<T extends FieldValues, N extends Path<T>> = {
  control: Control<T>;
  name: N;
  /** Label content. Wrapped in `FieldLabel`. */
  label?: string;
  /** Marks the label with `*` and the control with `aria-required`. */
  required?: boolean;
  /** Right side of the label row (e.g. a "suggest" button). */
  labelAction?: React.ReactNode;
  description?: string;
  /** Class for the outer `Field` wrapper. */
  className?: string;
  /** Render the control. Spread (or pick from) the received props. */
  render: (props: FormFieldRenderProps<T, N>) => React.ReactNode;
};

export function FormField<T extends FieldValues, N extends Path<T>>({
  control,
  name,
  label,
  required,
  labelAction,
  description,
  className,
  render,
}: FormFieldProps<T, N>) {
  const id = useId();
  const labelId = `${id}-label`;
  const descriptionId = `${id}-description`;
  const errorId = `${id}-error`;

  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => {
        const { error, invalid } = fieldState;

        const describedBy =
          [description ? descriptionId : null, error ? errorId : null].filter(Boolean).join(' ') ||
          undefined;

        return (
          <Field data-invalid={invalid} className={className}>
            {/* Label */}
            {(label || labelAction) && (
              <div
                className={cn(
                  'flex items-center gap-2',
                  labelAction ? 'justify-between' : 'justify-start',
                )}
              >
                {label && (
                  <FieldLabel id={labelId} htmlFor={id} className="gap-1">
                    {label}
                    {required && (
                      <span className="text-destructive" aria-hidden="true">
                        *
                      </span>
                    )}
                  </FieldLabel>
                )}
                {labelAction}
              </div>
            )}

            {/* Input field*/}
            {render({
              ...field,
              id,
              labelid: labelId,
              'aria-invalid': invalid || undefined,
              'aria-describedby': describedBy,
              'aria-required': required || undefined,
            })}

            {/* Descption */}
            {description && <FieldDescription id={descriptionId}>{description}</FieldDescription>}

            {/* Error Field */}
            {error && <FieldError id={errorId} errors={[error]} />}
          </Field>
        );
      }}
    />
  );
}
