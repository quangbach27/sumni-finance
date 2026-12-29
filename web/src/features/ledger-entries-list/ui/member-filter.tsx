import { useQuery } from '@tanstack/react-query';
import { cn } from 'cn';

import { MemberCombobox, memberQueries } from '@/entities/members';

import { ComboboxTrigger } from '@/shared/ui/shadcn/combobox';

type MemberFilterProps = {
  /** The member's uuid. */
  value: string | undefined;
  onChange: (value: string) => void;
  className?: string;
};

/** "Thành viên ⌄" at rest; "Thành viên: **Nguyễn An**" once applied. */
export function MemberFilter({ value, onChange, className }: MemberFilterProps) {
  // The URL holds only the uuid, and the member may not be on the picker's first page.
  const { data: member, isError } = useQuery({
    ...memberQueries.detail(value ?? ''),
    enabled: Boolean(value),
  });
  const name = member?.fullName ?? (isError ? 'Không rõ' : '…');

  return (
    <MemberCombobox
      value={(value && member) || null}
      onChange={(next) => onChange(next?.uuid ?? '')}
    >
      <ComboboxTrigger
        aria-label="Thành viên"
        title={value ? `Thành viên: ${name}` : 'Thành viên'}
        className={cn('flex min-w-0 flex-1 items-center gap-2 text-sm outline-none', className)}
      >
        {value ? (
          <>
            <span>Thành viên:</span>
            <span className="max-w-48 truncate font-semibold">{name}</span>
          </>
        ) : (
          <span className="flex-1 text-left">Thành viên</span>
        )}
      </ComboboxTrigger>
    </MemberCombobox>
  );
}
