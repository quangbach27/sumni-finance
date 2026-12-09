import type { FundSource } from '@/entities/fund-sources';

export const getFundSourceSubtitle = (fundSource: FundSource) =>
  fundSource.type === 'bank'
    ? `Ngân hàng ${fundSource.details.bankShortName ?? ''}`.trim()
    : `Giữ bởi ${fundSource.details.ownerName}`;
