import type { Meta, StoryObj } from '@storybook/react-vite';
import { CheckIcon, LockOpenIcon } from 'lucide-react';

import { Button } from '@/shared/ui/shadcn/button';

import { LedgerPeriodOverview } from '.';

const meta: Meta<typeof LedgerPeriodOverview> = {
  title: 'shared/LedgerPeriodOverview',
  component: LedgerPeriodOverview,
  // The card takes its width from its container, so it can't use the centered layout.
  parameters: { layout: 'padded' },
};

export default meta;

type Story = StoryObj<typeof LedgerPeriodOverview>;

const balances = {
  openingBalance: 1_250_122,
  currentBalance: 6_427_528,
  totalInflow: 7_750_000,
  totalOutflow: 2_572_594,
};

const period = {
  ...balances,
  name: 'Tháng 12/2026',
  openDate: new Date(2026, 11, 1),
  closeDate: new Date(2026, 11, 31),
  reconciledCount: 0,
  fundSourceCount: 1,
};

const closedActions = (
  <>
    <Button variant="outline" size="lg">
      <LockOpenIcon data-icon="inline-start" />
      Mở lại kỳ
    </Button>
    <Button size="lg">
      <CheckIcon data-icon="inline-start" />
      Đối soát
    </Button>
  </>
);

// The layout follows the card's width, so a narrow wrapper shows the mobile design.
const narrow: Story['decorators'] = [
  (Story) => (
    <div className="max-w-sm">
      <Story />
    </div>
  ),
];

// Relative to the current day, so the deadline warning shows or hides as named.
const daysFromToday = (days: number) => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date;
};

export const Open: Story = {
  args: { ...period, status: 'opened', openDate: daysFromToday(-9), closeDate: daysFromToday(21) },
};

export const DueSoon: Story = {
  args: { ...period, status: 'opened', openDate: daysFromToday(-28), closeDate: daysFromToday(3) },
};

export const DueToday: Story = {
  args: { ...period, status: 'opened', closeDate: daysFromToday(0) },
};

export const Overdue: Story = {
  args: { ...period, status: 'opened', openDate: daysFromToday(-34), closeDate: daysFromToday(-3) },
};

export const Closed: Story = {
  args: { ...period, status: 'closed', actions: closedActions },
};

export const Reconciled: Story = {
  args: { ...period, status: 'reconciled', reconciledCount: 1 },
};

export const OpenNarrow: Story = { ...Open, decorators: narrow };

export const ClosedNarrow: Story = { ...Closed, decorators: narrow };

export const Compact: Story = {
  args: { ...balances, compact: true },
};

export const CompactNarrow: Story = { ...Compact, decorators: narrow };

export const Overspent: Story = {
  args: { ...balances, compact: true, currentBalance: 250_122, totalOutflow: 8_750_000 },
};

export const NoActivity: Story = {
  args: {
    ...balances,
    compact: true,
    currentBalance: balances.openingBalance,
    totalInflow: 0,
    totalOutflow: 0,
  },
};
