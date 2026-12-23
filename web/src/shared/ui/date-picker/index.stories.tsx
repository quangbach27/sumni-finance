import { useState } from 'react';

import type { Meta, StoryObj } from '@storybook/react-vite';
import { useForm } from 'react-hook-form';
import { fn } from 'storybook/test';

import { FormField } from '@/shared/ui/form-field';

import { DatePicker } from '.';

const meta: Meta<typeof DatePicker> = {
  title: 'shared/DatePicker',
  component: DatePicker,
  args: { onChange: fn() },
  // The picker is controlled, so the story holds the value to show what was picked.
  render: function Render(args) {
    const [value, setValue] = useState(args.value);

    return (
      <DatePicker
        {...args}
        value={value}
        onChange={(date) => {
          setValue(date);
          args.onChange(date);
        }}
      />
    );
  },
  decorators: [
    (Story) => (
      <div className="w-56">
        <Story />
      </div>
    ),
  ],
};

export default meta;

type Story = StoryObj<typeof DatePicker>;

export const Empty: Story = {};

export const WithValue: Story = {
  args: { value: new Date(2026, 11, 1) },
};

export const Invalid: Story = {
  args: { 'aria-invalid': true },
};

export const Disabled: Story = {
  args: { value: new Date(2026, 11, 1), disabled: true },
};

/** With a label, as used in forms. */
export const InFormField: Story = {
  render: function Render() {
    const { control } = useForm<{ openDate?: Date }>();

    return (
      <FormField
        control={control}
        name="openDate"
        label="Ngày mở kỳ"
        required
        render={(props) => <DatePicker {...props} />}
      />
    );
  },
};
