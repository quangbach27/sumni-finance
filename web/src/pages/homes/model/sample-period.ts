import { APP_TIME_ZONE } from '@/shared/lib/format-date';

/**
 * Illustrative data for the homepage mocks. One period told consistently across the hero card
 * and every feature section, so the numbers add up wherever they appear.
 */

export type SampleFundSource = {
  name: string;
  type: 'bank' | 'cash';
  openingBalance: number;
  totalInflow: number;
  totalOutflow: number;
  isReconciled: boolean;
};

export const SAMPLE_FUND_SOURCES: SampleFundSource[] = [
  {
    name: 'Techcombank',
    type: 'bank',
    openingBalance: 200_000,
    totalInflow: 4_500_000,
    totalOutflow: 0,
    isReconciled: true,
  },
  {
    name: 'Vietcombank',
    type: 'bank',
    openingBalance: 150_000,
    totalInflow: 1_250_000,
    totalOutflow: 0,
    isReconciled: true,
  },
  {
    name: 'Tiền mặt',
    type: 'cash',
    openingBalance: 450_000,
    totalInflow: 2_000_000,
    totalOutflow: 2_300_000,
    isReconciled: false,
  },
  {
    name: 'ACB',
    type: 'bank',
    openingBalance: 100_122,
    totalInflow: 0,
    totalOutflow: 0,
    isReconciled: false,
  },
  {
    name: 'MB Bank',
    type: 'bank',
    openingBalance: 350_000,
    totalInflow: 0,
    totalOutflow: 272_594,
    isReconciled: false,
  },
];

export const getClosingBalance = (fundSource: SampleFundSource) =>
  fundSource.openingBalance + fundSource.totalInflow - fundSource.totalOutflow;

const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);

export const SAMPLE_TOTALS = {
  openingBalance: sum(SAMPLE_FUND_SOURCES.map((f) => f.openingBalance)),
  totalInflow: sum(SAMPLE_FUND_SOURCES.map((f) => f.totalInflow)),
  totalOutflow: sum(SAMPLE_FUND_SOURCES.map((f) => f.totalOutflow)),
  closingBalance: sum(SAMPLE_FUND_SOURCES.map(getClosingBalance)),
  reconciledCount: SAMPLE_FUND_SOURCES.filter((f) => f.isReconciled).length,
  fundSourceCount: SAMPLE_FUND_SOURCES.length,
};

export type SampleCategory = {
  name: string;
  tags: string[];
  totalInflow: number;
  totalOutflow: number;
};

export const SAMPLE_CATEGORIES: SampleCategory[] = [
  {
    name: 'Hiệp Thông',
    tags: ['Thu quỹ', 'Tài trợ'],
    totalInflow: SAMPLE_TOTALS.totalInflow,
    totalOutflow: 0,
  },
  {
    name: 'Vận Hành',
    tags: ['Điện nước', 'Văn phòng phẩm', 'Sửa chữa'],
    totalInflow: 0,
    totalOutflow: SAMPLE_TOTALS.totalOutflow,
  },
];

/** The backend report's share: (inflow + outflow) / the same sum over all categories. */
export const getCategoryShare = (category: SampleCategory) =>
  (category.totalInflow + category.totalOutflow) /
  sum(SAMPLE_CATEGORIES.map((c) => c.totalInflow + c.totalOutflow));

export const SAMPLE_ENTRIES = [
  {
    day: 8,
    description: 'Thu quỹ lớp A',
    category: 'Hiệp Thông',
    tag: 'Thu quỹ',
    fundSource: 'Techcombank',
    amount: 1_500_000,
    direction: 'inflow' as const,
  },
  {
    day: 10,
    description: 'Tiền điện văn phòng',
    category: 'Vận Hành',
    tag: 'Điện nước',
    fundSource: 'Tiền mặt',
    amount: 842_594,
    direction: 'outflow' as const,
  },
];

const monthParts = Object.fromEntries(
  new Intl.DateTimeFormat('en-US', { year: 'numeric', month: 'numeric', timeZone: APP_TIME_ZONE })
    .formatToParts(new Date())
    .map(({ type, value }) => [type, Number(value)]),
);

/**
 * A sample month, `offset` months from the current one in Vietnam. Dates are noon in Vietnam, so
 * they fall on the same day whatever the browser's timezone.
 */
export function getSampleMonth(offset = 0) {
  const year = monthParts.year!;
  const monthIndex = monthParts.month! - 1 + offset;
  const openDate = new Date(Date.UTC(year, monthIndex, 1, 5));
  const closeDate = new Date(Date.UTC(year, monthIndex + 1, 0, 5));
  const month = String(openDate.getUTCMonth() + 1).padStart(2, '0');

  return {
    name: `Tháng ${month}/${openDate.getUTCFullYear()}`,
    month,
    openDate,
    closeDate,
  };
}
