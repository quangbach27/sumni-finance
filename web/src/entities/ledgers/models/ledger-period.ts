import type { FundSource } from '@/entities/fund-sources/@x/ledgers';

export type LedgerPeriodStatus = 'opened' | 'closed' | 'reconciled';

export type LedgerStatement = {
  uuid: string;
  openingBalance: number;
  closingBalance?: number;
  actualBalance?: number;
  reconciledBy?: string;
  reconciledAt?: Date;
  fundSource: FundSource;
};

export type CategorySummary = {
  categoryUuid?: string;
  entryCount: number;
  totalInflow: number;
  totalOutflow: number;
};

export type LedgerPeriod = {
  uuid: string;
  name: string;
  status: LedgerPeriodStatus;
  openingBalance: number;
  closingBalance?: number;
  openDate: Date;
  closeDate: Date;
  reopenReason?: string;
  reopenedAt?: Date;
  reconciledAt?: Date;
  reportUuid?: string;
};

export type LedgerPeriodDetail = LedgerPeriod & {
  totalInflow: number;
  totalOutflow: number;
  entryCount: number;
  statements: LedgerStatement[];
  categorySummaries: CategorySummary[];
};

export type LedgerPeriodPage = {
  items: LedgerPeriod[];
  pageInfo: {
    page: number;
    pageSize: number;
    totalCount: number;
  };
};
