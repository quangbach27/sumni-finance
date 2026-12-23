import type { Meta, StoryObj } from '@storybook/react-vite';
import { XIcon } from 'lucide-react';

import { TagChip } from '.';

const meta: Meta<typeof TagChip> = {
  title: 'shared/TagChip',
  component: TagChip,
  args: { children: 'Ăn uống' },
};

export default meta;

type Story = StoryObj<typeof TagChip>;

export const Default: Story = {};

export const LongLabel: Story = {
  args: { children: 'Chi phí sửa chữa nhà cửa' },
};

/** Several tags wrapping in a row, as on the category list. */
export const Group: Story = {
  render: (args) => (
    <div className="flex max-w-xs flex-wrap gap-1.5">
      {['Ăn uống', 'Đi chợ', 'Cà phê', 'Nhà hàng', 'Giao đồ ăn'].map((tag) => (
        <TagChip {...args} key={tag}>
          {tag}
        </TagChip>
      ))}
    </div>
  ),
};

/** With a remove button, as in the tags input. */
export const Removable: Story = {
  render: (args) => (
    <TagChip {...args} className="gap-1 pr-2">
      Ăn uống
      <button
        type="button"
        aria-label="Xóa thẻ Ăn uống"
        className="hover:text-primary/70 rounded-full outline-none focus-visible:ring-2"
      >
        <XIcon className="size-3" />
      </button>
    </TagChip>
  ),
};
