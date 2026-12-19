import { useQuery } from '@tanstack/react-query';

import { type Bank, banksQueries } from '@/entities/banks';

import { normalizeText } from '@/shared/lib/normalize-text';
import { Button } from '@/shared/ui/shadcn/button';
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  ComboboxTrigger,
} from '@/shared/ui/shadcn/combobox';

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

// Search by code, short name or full name, with or without diacritics ("a chau" finds "Á Châu").
const matchesBank = (bank: Bank, query: string) =>
  normalizeText(`${bank.code} ${bank.shortName} ${bank.name}`).includes(normalizeText(query));

export function BankCombobox({
  value,
  onChange,
  invalid,
  required,
  placeholder = 'Chọn ngân hàng',
  disabled,
}: BankComboboxProps) {
  const { data: banks = [], isPending } = useQuery(banksQueries.list());

  const sortedBanks = [...banks].sort((a, b) => a.code.localeCompare(b.code));
  const selectedBank = sortedBanks.find((bank) => bank.code === value) ?? null;

  return (
    <Combobox
      items={sortedBanks}
      value={selectedBank}
      onValueChange={(bank) => bank && onChange(bank)}
      itemToStringLabel={(bank) => bank.code}
      isItemEqualToValue={(a, b) => a.code === b.code}
      filter={matchesBank}
      disabled={isPending || disabled}
      autoHighlight
    >
      <ComboboxTrigger
        render={
          <Button
            variant="outline"
            aria-invalid={invalid}
            aria-required={required}
            className="h-12 w-full justify-between"
          />
        }
      >
        {selectedBank ? (
          <BankOption bank={selectedBank} />
        ) : (
          <span className="text-muted-foreground">{placeholder}</span>
        )}
      </ComboboxTrigger>
      <ComboboxContent>
        <ComboboxInput showTrigger={false} placeholder="Tìm ngân hàng..." />
        <ComboboxEmpty>Không tìm thấy ngân hàng.</ComboboxEmpty>
        <ComboboxList className="mt-1">
          {(bank: Bank) => (
            <ComboboxItem key={bank.code} value={bank}>
              <BankOption bank={bank} />
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  );
}
