export type TypeSummary = { totalBalance: number; count: number; percent: number };

export type FundSourceSummary = {
  totalBalance: number;
  count: number;
  bank: TypeSummary;
  cash: TypeSummary;
};
