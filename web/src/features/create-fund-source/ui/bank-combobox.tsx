import { useMemo, useState } from 'react';

import { useQuery } from '@tanstack/react-query';
import { Check, ChevronsUpDown } from 'lucide-react';

import { type Bank, banksQueries } from '@/entities/banks';

import { Button } from '@/shared/ui/shadcn/button';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/shared/ui/shadcn/command';
import { Popover, PopoverContent, PopoverTrigger } from '@/shared/ui/shadcn/popover';

type BankComboboxProps = {
  value?: string; // bank code
  onChange: (bank: Bank) => void;
  invalid?: boolean;
  required?: boolean;
  placeholder?: string;
  disabled?: boolean;
};

function BankOption({ bank }: { bank: Bank }) {
  return (
    <div className="flex min-w-0 items-center gap-3 text-left">
      <div className="bg-muted flex h-8 w-14 shrink-0 items-center justify-center rounded-md">
        {bank.logos.rectangle.png && (
          <img
            src={bank.logos.rectangle.png}
            alt=""
            loading="lazy"
            className="max-h-6 max-w-12 object-contain"
          />
        )}
      </div>
      <div className="min-w-0">
        <div className="leading-tight font-semibold">{bank.code}</div>
        <div className="text-muted-foreground truncate text-sm">{bank.name}</div>
      </div>
    </div>
  );
}

// "Á Châu" -> "a chau", so searching without diacritics works
const normalize = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd');

export function BankCombobox({
  value,
  onChange,
  invalid,
  required,
  placeholder = 'Chọn ngân hàng',
  disabled,
}: BankComboboxProps) {
  const [open, setOpen] = useState(false);
  const { data: banks = [], isPending } = useQuery(banksQueries.list());

  const sortedBanks = useMemo(() => banks.sort((a, b) => a.code.localeCompare(b.code)), [banks]);

  const selectedBank = sortedBanks.find((bank) => bank.code === value);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button
            disabled={isPending || disabled}
            variant="outline"
            role="combobox"
            aria-invalid={invalid}
            aria-required={required}
            className="h-12 w-full justify-between"
          >
            {selectedBank ? (
              <BankOption bank={selectedBank} />
            ) : (
              <span className="text-muted-foreground">{placeholder}</span>
            )}
            <ChevronsUpDown className="opacity-50" />
          </Button>
        }
      />
      <PopoverContent align="start" className="w-(--anchor-width) p-0">
        <Command filter={(value, search) => (normalize(value).includes(search) ? 1 : 0)}>
          <CommandInput placeholder="Tìm ngân hàng..." />
          <CommandList className="mt-2">
            <CommandEmpty>Không tìm thấy ngân hàng.</CommandEmpty>
            <CommandGroup>
              {sortedBanks.map((bank) => (
                <CommandItem
                  key={bank.code}
                  value={`${bank.code} ${bank.shortName} ${bank.name}`}
                  onSelect={() => {
                    onChange(bank);
                    setOpen(false);
                  }}
                  className="data-selected:bg-primary/10 justify-between"
                >
                  <BankOption bank={bank} />
                  {bank.code === value && <Check className="text-primary size-5 font-bold" />}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
