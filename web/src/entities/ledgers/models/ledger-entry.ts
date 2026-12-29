import type { LedgerPeriodStatus } from './ledger-period';

export type LedgerEntryDirection = 'inflow' | 'outflow';

export type LedgerEntryStatus = 'posted' | 'voided';

export type LedgerEntryKind = 'normal' | 'reversal';

export type LedgerEntryCategoryRef = {
  uuid: string;
  name: string;
};

export type LedgerEntryMemberRef = {
  uuid: string;
  fullName: string;
};

export type LedgerEntry = {
  uuid: string;
  ledgerPeriod: {
    uuid: string;
    name: string;
    status: LedgerPeriodStatus;
  };
  fundSource: {
    uuid: string;
    name: string;
    bankCode?: string;
    accountNumber?: string;
  };
  occurredAt: Date;
  description: string;
  direction: LedgerEntryDirection;
  amount: number;
  balanceBefore: number;
  balanceAfter: number;
  category?: LedgerEntryCategoryRef;
  /** The sub-category, when the entry has one. */
  tag?: LedgerEntryCategoryRef;
  /** The member the entry is assigned to, when it has one. */
  member?: LedgerEntryMemberRef;
  status: LedgerEntryStatus;
  kind: LedgerEntryKind;
  createdAt: Date;
  createdBy: string;
  /** Set on a voided entry; its reversal entry. */
  reversedByEntryUuid?: string;
  voidedReason?: string;
  voidedBy?: string;
  voidedAt?: Date;
};

export type LedgerEntryPage = {
  items: LedgerEntry[];
  pageInfo: {
    page: number;
    pageSize: number;
    totalCount: number;
  };
};
