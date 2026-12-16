import { useState } from 'react';

import type { Meta, StoryObj } from '@storybook/react-vite';
import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
  RouterProvider,
} from '@tanstack/react-router';

import { FilterBar } from './filter-bar';
import type { FilterConfig } from './model';
import { TableParamsProvider } from './table-params-provider';

// Module constants: a stable config, as the provider expects.
const entriesConfig: FilterConfig[] = [
  { type: 'search', key: 'search', placeholder: 'Tìm theo nội dung hoặc thẻ...' },
  { type: 'dateRange' },
  {
    type: 'select',
    key: 'status',
    label: 'Trạng thái',
    options: [
      { value: 'posted', label: 'Đã ghi sổ' },
      { value: 'voided', label: 'Đã hủy' },
    ],
  },
  {
    type: 'select',
    key: 'categoryUuid',
    label: 'Danh mục',
    options: [
      { value: 'operations', label: 'Vận Hành' },
      { value: 'marketing', label: 'Marketing' },
      { value: 'salary', label: 'Lương' },
    ],
  },
];

/** A different table with its own filters, e.g. fund source entries. */
const fundSourceConfig: FilterConfig[] = [
  { type: 'search', key: 'search', placeholder: 'Tìm theo nội dung...' },
  { type: 'dateRange' },
  {
    type: 'select',
    key: 'direction',
    label: 'Loại',
    options: [
      { value: 'inflow', label: 'Thu' },
      { value: 'outflow', label: 'Chi' },
    ],
  },
];

type StoryArgs = { config: FilterConfig[]; initialUrl: string };

/** Runs the bar against a real (in-memory) router, so the URL logic is the app's own. */
function RouterStory({ config, initialUrl }: StoryArgs) {
  // Created once per story mount, not on every render.
  const [router] = useState(() =>
    createRouter({
      routeTree: createRootRoute({
        component: () => (
          <div className="w-[56rem] max-w-full">
            <TableParamsProvider config={config}>
              <FilterBar />
            </TableParamsProvider>
          </div>
        ),
      }),
      history: createMemoryHistory({ initialEntries: [initialUrl] }),
    }),
  );

  return <RouterProvider router={router} />;
}

const meta: Meta<StoryArgs> = {
  title: 'shared/TableFilters/FilterBar',
  render: (args) => <RouterStory {...args} />,
  args: { config: entriesConfig, initialUrl: '/' },
};

export default meta;

type Story = StoryObj<StoryArgs>;

export const Empty: Story = {};

/** The design's state: a range and one category applied. */
export const WithFilters: Story = {
  args: { initialUrl: '/?fromDate=2026-12-09&toDate=2026-12-15&categoryUuid=operations' },
};

export const Mobile: Story = {
  ...WithFilters,
  globals: { viewport: { value: 'mobile1' } },
};

/** The same bar with another table's config and options. */
export const OtherTable: Story = {
  args: { config: fundSourceConfig, initialUrl: '/?direction=inflow' },
};
