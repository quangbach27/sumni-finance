package db

import (
	"fmt"

	common "github.com/quangbach27/golang-common"

	"backend/internal/ledgers/adapters/db/dbmodels"
	"backend/internal/ledgers/domain"
	"backend/internal/shared"
)

// fundSourceToDomain rebuilds a fund source from a row. Values are trusted
// (they came from the database), so no domain validation runs.
func fundSourceToDomain(row dbmodels.LedgersFundSource) (*domain.FundSource, error) {
	currency, err := common.NewEnum[shared.Currency](row.Currency)
	if err != nil {
		return nil, fmt.Errorf("fund source %s: invalid currency %q: %w", row.Uuid, row.Currency, err)
	}

	var details domain.FundSourceDetails

	switch {
	case row.Type.Equal(domain.FundSourceTypeBank.Enum):
		if row.BankCode == nil || row.BankBin == nil || row.BankShortName == nil || row.AccountNumber == nil {
			return nil, fmt.Errorf("fund source %s: bank details are incomplete", row.Uuid)
		}

		details = domain.UnmarshalBankDetails(
			*row.BankCode, *row.BankBin, *row.BankShortName, row.OwnerName, *row.AccountNumber,
		)
	case row.Type.Equal(domain.FundSourceTypeCash.Enum):
		details = domain.UnmarshalCashDetails(row.OwnerName)
	default:
		return nil, fmt.Errorf("fund source %s: unsupported type %q", row.Uuid, row.Type.String())
	}

	return domain.UnmarshalFundSource(row.Uuid, row.Name, row.Balance, currency, details), nil
}

func ledgerPeriodToCreateParams(p *domain.LedgerPeriod) dbmodels.CreateLedgerPeriodParams {
	return dbmodels.CreateLedgerPeriodParams{
		Uuid:           p.UUID(),
		Name:           p.Name(),
		OpeningBalance: p.OpeningBalance(),
		OpenDate:       p.OpenDate(),
		CloseDate:      p.CloseDate(),
		Status:         p.Status(),
	}
}

func fundSourceStatementToInsertParams(s *domain.FundSourceStatement) dbmodels.InsertFundSourceStatementsParams {
	return dbmodels.InsertFundSourceStatementsParams{
		Uuid:             s.UUID(),
		LedgerPeriodUuid: s.LedgerPeriodUUID(),
		FundSourceUuid:   s.FundSourceUUID(),
		OpeningBalance:   s.OpeningBalance(),
	}
}

// ledgerPeriodToDomain rebuilds a ledger period from a row (trusted, no validation).
func ledgerPeriodToDomain(row dbmodels.LedgersLedgerPeriod) *domain.LedgerPeriod {
	return domain.UnmarshalLedgerPeriod(
		row.Uuid,
		row.Name,
		row.OpeningBalance,
		row.ClosingBalance,
		row.OpenDate,
		row.CloseDate,
		row.Status,
		row.ReopenReason,
		row.ReopenedAt,
		row.ReconciledAt,
		row.ReportUuid,
	)
}

func ledgerEntryToInsertParams(orgID string, e *domain.LedgerEntry) dbmodels.InsertLedgerEntriesParams {
	return dbmodels.InsertLedgerEntriesParams{
		Uuid:             e.UUID(),
		OrgID:            orgID,
		LedgerPeriodUuid: e.LedgerPeriodUUID(),
		FundSourceUuid:   e.FundSourceUUID(),
		Amount:           e.Amount(),
		Direction:        e.Direction(),
		Description:      e.Description(),
		OccurredAt:       e.OccurredAt(),
		CategoryUuid:     e.CategoryUUID(),
		MemberUuid:       e.MemberUUID(),
		FsBalanceBefore:  e.FundSourceBalanceBefore(),
		FsBalanceAfter:   e.FundSourceBalanceAfter(),
		Status:           e.Status(),
		Kind:             e.Kind(),
		CreatedBy:        e.CreatedBy(),
	}
}

// fundSourceStatementToDomain rebuilds a statement from a row (trusted, no validation).
func fundSourceStatementToDomain(row dbmodels.LedgersFundSourceStatement) *domain.FundSourceStatement {
	return domain.UnmarshalFundSourceStatement(
		row.Uuid,
		row.LedgerPeriodUuid,
		row.FundSourceUuid,
		row.OpeningBalance,
		row.ClosingBalance,
		row.ActualBalance,
		row.ReconciledBy,
		row.ReconciledAt,
	)
}

// ledgerEntryToDomain rebuilds an entry from a row (trusted, no validation).
func ledgerEntryToDomain(row dbmodels.LedgersLedgerEntry) *domain.LedgerEntry {
	return domain.UnmarshalLedgerEntry(
		row.Uuid,
		row.LedgerPeriodUuid,
		row.FundSourceUuid,
		row.Amount,
		row.Direction,
		row.Description,
		row.OccurredAt,
		row.CategoryUuid,
		row.MemberUuid,
		row.FsBalanceBefore,
		row.FsBalanceAfter,
		row.Status,
		row.Kind,
		row.ReversedByEntryUuid,
		row.VoidedReason,
		row.VoidedBy,
		row.VoidedAt,
		row.CreatedBy,
	)
}
