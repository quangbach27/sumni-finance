import type { LedgersComponents } from '@/shared/api';

import type { LedgerEntry } from '../models/ledger-entry';

type LedgerEntryDto = LedgersComponents['schemas']['LedgerEntryListItem'];

const toOptionalDate = (value?: string) => (value ? new Date(value) : undefined);

export function mapLedgerEntry(dto: LedgerEntryDto): LedgerEntry {
  return {
    uuid: dto.uuid,
    ledgerPeriod: {
      uuid: dto.ledger_period.uuid,
      name: dto.ledger_period.name,
      status: dto.ledger_period.status,
    },
    fundSource: {
      uuid: dto.fund_source.uuid,
      name: dto.fund_source.name,
      bankCode: dto.fund_source.bank_code,
      accountNumber: dto.fund_source.account_number,
    },
    occurredAt: new Date(dto.occurred_at),
    description: dto.description,
    direction: dto.direction,
    // Backend Decimal is serialized as a JSON string; normalize to number here.
    amount: Number(dto.amount),
    balanceBefore: Number(dto.balance_before),
    balanceAfter: Number(dto.balance_after),
    category: dto.category,
    tag: dto.tag,
    member: dto.member && { uuid: dto.member.uuid, fullName: dto.member.full_name },
    status: dto.status,
    kind: dto.kind,
    createdAt: new Date(dto.created_at),
    createdBy: dto.created_by,
    reversedByEntryUuid: dto.reversed_by_entry_uuid,
    voidedReason: dto.voided_reason,
    voidedBy: dto.voided_by,
    voidedAt: toOptionalDate(dto.voided_at),
  };
}
