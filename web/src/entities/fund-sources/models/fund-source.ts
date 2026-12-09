export type FundSourceType = 'bank' | 'cash';

export type Currency = 'VND';

export type FundSourceDetails = {
  ownerName: string;
  bankCode?: string;
  bankBin?: number;
  bankShortName?: string;
  accountNumber?: string;
};

export type FundSource = {
  uuid: string;
  name: string;
  type: FundSourceType;
  balance: number;
  currency: Currency;
  details: FundSourceDetails;
  latestEntryAt?: Date;
};
