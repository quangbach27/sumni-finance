import { useState } from 'react';

import type { Meta, StoryObj } from '@storybook/react-vite';
import { useForm } from 'react-hook-form';
import { fn } from 'storybook/test';

import { FormField } from '@/shared/ui/form-field';

import { type DateRange, DateRangePicker } from '.';
import { addDays, startOfDay } from './lib';

const today = startOfDay(new Date());

const meta: Meta<typeof DateRangePicker> = {
  title: 'shared/DateRangePicker',
  component: DateRangePicker,
  args: { onChange: fn() },
  // The picker is controlled, so the story holds the value to show what was applied.
  render: function Render(args) {
    const [value, setValue] = useState(args.value);

    return (
      <DateRangePicker
        {...args}
        value={value}
        onChange={(range) => {
          setValue(range);
          args.onChange(range);
        }}
      />
    );
  },
};

export default meta;

type Story = StoryObj<typeof DateRangePicker>;

export const Empty: Story = {};

export const WithValue: Story = {
  args: { value: { from: addDays(today, -12), to: addDays(today, -6) } },
};

export const Disabled: Story = {
  args: { value: { from: addDays(today, -6), to: today }, disabled: true },
};

/** With a label, as used in forms. */
export const InFormField: Story = {
  render: function Render() {
    const { control } = useForm<{ period?: DateRange }>();

    return (
      <div className="w-72">
        <FormField
          control={control}
          name="period"
          label="Khoảng ngày"
          render={(props) => <DateRangePicker {...props} />}
        />
      </div>
    );
  },
};
