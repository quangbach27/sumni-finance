import { Trash2 } from 'lucide-react';
import type { Control } from 'react-hook-form';

import { FormField } from '@/shared/ui/form-field';
import { Button } from '@/shared/ui/shadcn/button';
import { Input } from '@/shared/ui/shadcn/input';
import { TableCell, TableRow } from '@/shared/ui/shadcn/table';

import type { CreateCategoriesSchema } from '../model/schema';

import { TagsInput } from './tags-input';

type CategoryRowProps = {
  control: Control<CreateCategoriesSchema>;
  index: number;
  canRemove: boolean;
  onRemove: () => void;
  /** Enter pressed in a text cell: move to the next row (the form decides to append). */
  onEnter: (column: 'name' | 'description') => void;
};

const cellInput = 'h-full rounded-none border-0 bg-transparent px-3 py-3 dark:bg-transparent';

export function CategoryRow({ control, index, canRemove, onRemove, onEnter }: CategoryRowProps) {
  const handleEnterKeyDown = (column: 'name' | 'description') => (event: React.KeyboardEvent) => {
    if (event.key !== 'Enter') return;
    event.preventDefault();
    onEnter(column);
  };

  return (
    <TableRow className="hover:bg-transparent [&>*:not(:last-child)]:border-r">
      <TableCell className="text-muted-foreground w-12 text-center">{index + 1}</TableCell>

      <TableCell className="w-[30%] p-0 align-top">
        <FormField
          control={control}
          name={`rows.${index}.name`}
          errorDisplay="popover"
          render={(props) => (
            <Input
              {...props}
              aria-label={`Tên danh mục ${index + 1}`}
              placeholder="Tên danh mục…"
              className={cellInput}
              onKeyDown={handleEnterKeyDown('name')}
            />
          )}
        />
      </TableCell>

      <TableCell className="w-[30%] p-0 align-top">
        <FormField
          control={control}
          name={`rows.${index}.description`}
          errorDisplay="popover"
          render={(props) => (
            <Input
              {...props}
              aria-label={`Mô tả ${index + 1}`}
              placeholder="Mô tả…"
              className={cellInput}
              onKeyDown={handleEnterKeyDown('description')}
            />
          )}
        />
      </TableCell>

      <TableCell className="px-3 py-2 align-top whitespace-normal">
        <FormField
          control={control}
          name={`rows.${index}.tags`}
          errorDisplay="popover"
          render={({ value, onChange, onBlur, ref, id, ...aria }) => (
            <TagsInput
              value={value}
              onChange={onChange}
              onBlur={onBlur}
              ref={ref}
              id={id}
              aria-invalid={aria['aria-invalid']}
              aria-describedby={aria['aria-describedby']}
            />
          )}
        />
      </TableCell>

      <TableCell className="w-12 text-center">
        <Button
          type="button"
          variant="destructive"
          size="icon"
          aria-label={`Xóa dòng ${index + 1}`}
          disabled={!canRemove}
          onClick={onRemove}
        >
          <Trash2 />
        </Button>
      </TableCell>
    </TableRow>
  );
}
