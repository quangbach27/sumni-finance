import { useState } from 'react';

import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';

import { TablePagination } from '.';

const meta: Meta<typeof TablePagination> = {
  title: 'shared/TablePagination',
  component: TablePagination,
  args: {
    page: 1,
    pageSize: 20,
    totalCount: 134,
    itemLabel: 'bút toán',
    onPageChange: fn(),
    onPageSizeChange: fn(),
  },
  // Controlled: the story holds page and page size to show the result.
  render: function Render(args) {
    const [page, setPage] = useState(args.page);
    const [pageSize, setPageSize] = useState(args.pageSize);

    return (
      <TablePagination
        {...args}
        page={page}
        pageSize={pageSize}
        onPageChange={(next) => {
          setPage(next);
          args.onPageChange(next);
        }}
        onPageSizeChange={(next) => {
          setPageSize(next);
          setPage(1);
          args.onPageSizeChange(next);
        }}
      />
    );
  },
};

export default meta;

type Story = StoryObj<typeof TablePagination>;

export const FirstPage: Story = {};

export const MiddlePage: Story = { args: { page: 4, totalCount: 240 } };

export const LastPage: Story = { args: { page: 7 } };

export const SinglePage: Story = { args: { totalCount: 8 } };

export const Disabled: Story = { args: { page: 3, disabled: true } };

export const Mobile: Story = {
  args: { page: 4, totalCount: 240 },
  globals: { viewport: { value: 'mobile1' } },
};
