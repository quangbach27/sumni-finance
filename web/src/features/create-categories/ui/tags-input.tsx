import { type Ref, useState } from 'react';

import { X } from 'lucide-react';

import { TagChip } from '@/shared/ui/tag-chip';

type TagsInputProps = {
  value: string[];
  onChange: (tags: string[]) => void;
  onBlur?: () => void;
  ref?: Ref<HTMLInputElement>;
  id?: string;
  placeholder?: string;
  'aria-invalid'?: boolean;
  'aria-describedby'?: string;
};

export function TagsInput({
  value,
  onChange,
  onBlur,
  ref,
  id,
  placeholder = 'Nhập tên thẻ rồi nhấn Enter',
  ...aria
}: TagsInputProps) {
  const [draft, setDraft] = useState('');

  const commit = () => {
    const tag = draft.trim();
    setDraft('');
    if (!tag) return;
    if (value.some((existing) => existing.toLowerCase() === tag.toLowerCase())) return;
    onChange([...value, tag]);
  };

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {value.map((tag) => (
        <TagChip key={tag} className="gap-1 pr-2">
          {tag}
          <button
            type="button"
            aria-label={`Xóa thẻ ${tag}`}
            className="text-primary/70 hover:bg-primary/20 hover:text-primary focus-visible:ring-primary/40 -mr-1.5 flex size-4 items-center justify-center rounded-full transition-colors outline-none focus-visible:ring-2"
            onClick={() => onChange(value.filter((t) => t !== tag))}
          >
            <X className="size-3" strokeWidth={2.5} />
          </button>
        </TagChip>
      ))}
      <input
        {...aria}
        ref={ref}
        id={id}
        value={draft}
        placeholder={value.length === 0 ? placeholder : undefined}
        className="placeholder:text-muted-foreground min-w-24 flex-1 bg-transparent py-1 text-base outline-none md:text-sm"
        onChange={(event) => setDraft(event.target.value)}
        onBlur={() => {
          commit();
          onBlur?.();
        }}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ',') {
            event.preventDefault(); // Enter must not submit the form
            commit();
          } else if (event.key === 'Backspace' && !draft && value.length > 0) {
            onChange(value.slice(0, -1));
          }
        }}
      />
    </div>
  );
}
