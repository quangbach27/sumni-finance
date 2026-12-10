import type { LedgersComponents } from '@/shared/api';

import type { FundSource, FundSourceDetails } from '../models/fund-source';

type FundSourceDto = LedgersComponents['schemas']['FundSource'];

export function mapFundSource({
  dto,
  latestEntryAt,
}: {
  dto: FundSourceDto;
  latestEntryAt?: string;
}): FundSource {
  return {
    uuid: dto.uuid,
    name: dto.name,
    type: dto.type,
    // Backend Decimal is serialized as a JSON string; normalize to number here.
    balance: Number(dto.balance),
    currency: dto.currency,
    details: {
      ownerName: dto.details.owner_name,
      accountNumber: dto.details.account_number,
      bankCode: dto.details.bank_code,
      bankBin: dto.details.bank_bin,
      bankShortName: dto.details.bank_short_name,
    } as FundSourceDetails,
    latestEntryAt: latestEntryAt ? new Date(latestEntryAt) : undefined,
  } as FundSource;
}
