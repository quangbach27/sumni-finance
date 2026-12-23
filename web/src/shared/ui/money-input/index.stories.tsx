import { useState } from 'react';

import type { Meta, StoryObj } from '@storybook/react-vite';
import { useForm } from 'react-hook-form';
import { fn } from 'storybook/test';

import { FormField } from '@/shared/ui/form-field';

import { MoneyInput } from '.';

const meta: Meta<typeof MoneyInput> = {
  title: 'shared/MoneyInput',
  component: MoneyInput,
  args: { onChange: fn(), placeholder: '0' },
  // The input is controlled, so the story holds the value to show the formatting.
  render: function Render(args) {
    const [value, setValue] = useState(args.value);

    return (
      <MoneyInput
        {...args}
        value={value}
        onChange={(next) => {
          setValue(next);
          args.onChange(next);
        }}
      />
    );
  },
  decorators: [
    (Story) => (
      <div className="w-64">
        <Story />
      </div>
    ),
  ],
};

export default meta;

type Story = StoryObj<typeof MoneyInput>;

export const Empty: Story = {};

export const WithValue: Story = {
  args: { value: 12_500_000 },
};

export const CustomCurrency: Story = {
  args: { value: 1_250, currency: 'USD' },
};

export const Invalid: Story = {
  args: { value: 0, 'aria-invalid': true },
};

export const Disabled: Story = {
  args: { value: 12_500_000, disabled: true },
};

/** With a label, as used in forms. */
export const InFormField: Story = {
  render: function Render() {
    const { control } = useForm<{ openingBalance?: number }>();

    return (
      <FormField
        control={control}
        name="openingBalance"
        label="Số dư đầu kỳ"
        required
        render={(props) => <MoneyInput {...props} />}
      />
    );
  },
};
