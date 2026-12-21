import type { LedgerStatement } from '@/entities/ledgers';

/**
 * The balance the system expects. Closing the period fixes it, and the fund source
 * cannot move until the period is reopened, so its live balance is an equal fallback.
 */
export const getSystemBalance = ({ closingBalance, fundSource }: LedgerStatement) =>
  closingBalance ?? fundSource.balance;

export const getTotalSystemBalance = (statements: LedgerStatement[]) =>
  statements.reduce((total, statement) => total + getSystemBalance(statement), 0);
