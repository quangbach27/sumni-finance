import type { FundSource } from '../models/fund-source';

export const getFundSourceSubtitle = (fundSource: FundSource) =>
  fundSource.type === 'bank'
    ? `Ngân hàng ${fundSource.details.bankShortName ?? ''}`.trim()
    : `Giữ bởi ${fundSource.details.ownerName}`;
