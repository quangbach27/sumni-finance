import { mapFundSource } from '@/entities/fund-sources/@x/ledgers';

import type { LedgersComponents } from '@/shared/api';

import type {
  CategorySummary,
  LedgerPeriod,
  LedgerPeriodDetail,
  LedgerStatement,
} from '../models/ledger-period';

type LedgerPeriodDto = LedgersComponents['schemas']['LedgerPeriod'];
type LedgerPeriodDetailDto = LedgersComponents['schemas']['LedgerPeriodDetail'];
type LedgerStatementDto = LedgersComponents['schemas']['LedgerStatementDetail'];
type CategorySummaryDto = LedgersComponents['schemas']['CategorySummary'];

// Backend Decimal is serialized as a JSON string; normalize to number here.
const toOptionalNumber = (value?: number) =>
  value === undefined ? undefined : Number(value);

const toOptionalDate = (value?: string) =>
  value ? new Date(value) : undefined;

function mapLedgerStatement(dto: LedgerStatementDto): LedgerStatement {
  return {
    uuid: dto.uuid,
    openingBalance: Number(dto.opening_balance),
    closingBalance: toOptionalNumber(dto.closing_balance),
    actualBalance: toOptionalNumber(dto.actual_balance),
    reconciledBy: dto.reconciled_by,
    reconciledAt: toOptionalDate(dto.reconciled_at),
    fundSource: mapFundSource({ dto: dto.fund_source }),
  };
}

function mapCategorySummary(dto: CategorySummaryDto): CategorySummary {
  return {
    categoryUuid: dto.category_uuid,
    entryCount: dto.entry_count,
    totalInflow: Number(dto.total_inflow),
    totalOutflow: Number(dto.total_outflow),
  };
}

export function mapLedgerPeriod(dto: LedgerPeriodDto): LedgerPeriod {
  return {
    uuid: dto.uuid,
    name: dto.name,
    status: dto.status,
    openingBalance: Number(dto.opening_balance),
    closingBalance: toOptionalNumber(dto.closing_balance),
    openDate: new Date(dto.open_date),
    closeDate: new Date(dto.close_date),
    reopenReason: dto.reopen_reason,
    reopenedAt: toOptionalDate(dto.reopened_at),
    reconciledAt: toOptionalDate(dto.reconciled_at),
    reportUuid: dto.report_uuid,
  };
}

export function mapLedgerPeriodDetail(
  dto: LedgerPeriodDetailDto,
): LedgerPeriodDetail {
  return {
    ...mapLedgerPeriod(dto),
    totalInflow: Number(dto.total_inflow),
    totalOutflow: Number(dto.total_outflow),
    entryCount: dto.entry_count,
    statements: dto.statements.map(mapLedgerStatement),
    categorySummaries: dto.category_summaries.map(mapCategorySummary),
  };
}
