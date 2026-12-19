import type { Meta, StoryObj } from '@storybook/react-vite';
import { FileSpreadsheet, Plus } from 'lucide-react';

import { Button } from '@/shared/ui/shadcn/button';

import { ScrollRevealBar, ScrollRevealBarSpacer } from '.';

const meta: Meta<typeof ScrollRevealBar> = {
  title: 'shared/ScrollRevealBar',
  component: ScrollRevealBar,
  argTypes: { children: { control: false } },
  // The bar is fixed to the viewport bottom: give it the whole canvas, sized like a phone.
  parameters: { layout: 'fullscreen' },
  globals: { viewport: { value: 'mobile1', isRotated: false } },
  render: (args) => (
    <div className="p-4">
      <p className="text-muted-foreground mb-4 text-sm">
        Cuộn xuống để ẩn thanh, cuộn lên để hiện lại.
      </p>
      <ul className="space-y-2">
        {Array.from({ length: 40 }, (_, i) => (
          <li key={i} className="rounded-md border p-3 text-sm">
            Dòng {i + 1}
          </li>
        ))}
      </ul>
      <ScrollRevealBarSpacer />
      <ScrollRevealBar {...args} />
    </div>
  ),
};

export default meta;

type Story = StoryObj<typeof ScrollRevealBar>;

/** Two equal-width actions, primary on the right. */
export const Default: Story = {
  args: {
    className: 'flex gap-3 *:flex-1',
    children: (
      <>
        <Button variant="outline" size="lg">
          <FileSpreadsheet data-icon="inline-start" />
          Xuất Excel
        </Button>
        <Button size="lg">
          <Plus data-icon="inline-start" />
          Ghi bút toán
        </Button>
      </>
    ),
  },
};

export const SingleAction: Story = {
  args: {
    className: 'flex *:flex-1',
    children: (
      <Button size="lg">
        <Plus data-icon="inline-start" />
        Thêm nguồn quỹ
      </Button>
    ),
  },
};
