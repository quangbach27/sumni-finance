import { Lock } from 'lucide-react';

import { InputGroup, InputGroupAddon, InputGroupInput } from '@/shared/ui/shadcn/input-group';

type LockedInputProps = Pick<
  React.ComponentProps<'input'>,
  'id' | 'aria-invalid' | 'aria-describedby'
> & { value: string };

export function LockedInput(props: LockedInputProps) {
  return (
    <InputGroup className="bg-muted">
      <InputGroupInput {...props} readOnly className="font-medium" />
      <InputGroupAddon align="inline-end">
        <Lock aria-hidden />
      </InputGroupAddon>
    </InputGroup>
  );
}
