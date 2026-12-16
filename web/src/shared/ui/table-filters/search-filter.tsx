import { useEffect, useEffectEvent, useState } from 'react';

import { cn } from 'cn';
import { SearchIcon } from 'lucide-react';

import { useDebouncedValue } from '@/shared/lib/hooks/use-debounced-value';
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/shared/ui/shadcn/input-group';

type SearchFilterProps = {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
};

export function SearchFilter({
  value,
  onChange,
  placeholder,
  disabled,
  className,
}: SearchFilterProps) {
  const [text, setText] = useState(value);
  const debounced = useDebouncedValue(text);

  // Follow changes made outside, such as "Xóa tất cả".
  const [prevValue, setPrevValue] = useState(value);
  if (value !== prevValue) {
    setPrevValue(value);
    setText(value);
  }

  const commit = useEffectEvent((next: string) => {
    if (next !== value) onChange(next);
  });

  useEffect(() => {
    // Wait until typing settles.
    if (debounced === text) commit(debounced.trim());
  }, [debounced, text]);

  return (
    <InputGroup className={cn('bg-background h-10', className)}>
      <InputGroupAddon>
        <SearchIcon />
      </InputGroupAddon>
      <InputGroupInput
        type="search"
        aria-label={placeholder ?? 'Tìm kiếm'}
        placeholder={placeholder}
        disabled={disabled}
        value={text}
        onChange={(event) => setText(event.target.value)}
      />
    </InputGroup>
  );
}
