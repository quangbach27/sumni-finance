package domain

import (
	"time"

	"github.com/shopspring/decimal"

	"backend/internal/shared"
)

// The Unmarshal* functions rebuild aggregates from persisted data. They skip
// validation because the values are trusted (they came from the database), so
// only adapters should call them. New aggregates must go through factories.

func UnmarshalFundSource(
	uuid FundSourceUUID,
	name string,
	balance decimal.Decimal,
	currency shared.Currency,
	details FundSourceDetails,
) *FundSource {
	return &FundSource{
		uuid:     uuid,
		name:     name,
		balance:  balance,
		currency: currency,
		details:  details,
	}
}

func UnmarshalBankDetails(
	bankCode string,
	bankBin int32,
	bankShortName, ownerName, accountNumber string,
) *BankDetails {
	return &BankDetails{
		bankCode:      bankCode,
		bankBin:       bankBin,
		bankShortName: bankShortName,
		ownerName:     ownerName,
		accountNumber: accountNumber,
	}
}

func UnmarshalCashDetails(ownerName string) *CashDetails {
	return &CashDetails{ownerName: ownerName}
}

func UnmarshalLedgerPeriod(
	uuid LedgerPeriodUUID,
	name string,
	openingBalance decimal.Decimal,
	closingBalance *decimal.Decimal,
	openDate, closeDate time.Time,
	status LedgerStatus,
	reopenReason *string,
	reopenedAt, reconciledAt *time.Time,
	reportUUID *ReportUUID,
) *LedgerPeriod {
	return &LedgerPeriod{
		uuid:           uuid,
		name:           name,
		openingBalance: openingBalance,
		closingBalance: closingBalance,
		openDate:       openDate,
		closeDate:      closeDate,
		status:         status,
		reopenReason:   reopenReason,
		reopenedAt:     reopenedAt,
		reconciledAt:   reconciledAt,
		reportUUID:     reportUUID,
	}
}

func UnmarshalFundSourceStatement(
	uuid FundSourceStatementUUID,
	ledgerPeriodUUID LedgerPeriodUUID,
	fundSourceUUID FundSourceUUID,
	openingBalance decimal.Decimal,
	closingBalance, actualBalance *decimal.Decimal,
	reconciledBy *string,
	reconciledAt *time.Time,
) *FundSourceStatement {
	return &FundSourceStatement{
		uuid:             uuid,
		ledgerPeriodUUID: ledgerPeriodUUID,
		fundSourceUUID:   fundSourceUUID,
		openingBalance:   openingBalance,
		closingBalance:   closingBalance,
		actualBalance:    actualBalance,
		reconciledBy:     reconciledBy,
		reconciledAt:     reconciledAt,
	}
}

func UnmarshalLedgerEntry(
	uuid LedgerEntryUUID,
	ledgerPeriodUUID LedgerPeriodUUID,
	fundSourceUUID FundSourceUUID,
	amount decimal.Decimal,
	direction shared.Direction,
	description string,
	occurredAt time.Time,
	categoryUUID CategoryUUID,
	memberUUID *MemberUUID,
	fsBalanceBefore, fsBalanceAfter decimal.Decimal,
	status EntryStatus,
	kind EntryKind,
	reversedByEntryID *LedgerEntryUUID,
	voidedReason, voidedBy *string,
	voidedAt *time.Time,
	createdBy string,
) *LedgerEntry {
	return &LedgerEntry{
		uuid:                      uuid,
		ledgerPeriodUUID:          ledgerPeriodUUID,
		fundSourceUUID:            fundSourceUUID,
		amount:                    amount,
		direction:                 direction,
		description:               description,
		occurredAt:                occurredAt,
		categoryUUID:              categoryUUID,
		memberUUID:                memberUUID,
		fsBalanceBefore:           fsBalanceBefore,
		fsBalanceAfter:            fsBalanceAfter,
		fsBalanceSnapshotRecorded: true,
		status:                    status,
		kind:                      kind,
		reversedByEntryID:         reversedByEntryID,
		voidedReason:              voidedReason,
		voidedBy:                  voidedBy,
		voidedAt:                  voidedAt,
		createdBy:                 createdBy,
	}
}
