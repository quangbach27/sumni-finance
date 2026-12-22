//go:build integration

package db_test

import (
	"context"
	"testing"
	"time"

	"github.com/google/uuid"
	common "github.com/quangbach27/golang-common"
	"github.com/shopspring/decimal"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"

	"backend/internal/ledgers/adapters/bankverifier"
	ledgerdb "backend/internal/ledgers/adapters/db"
	"backend/internal/ledgers/domain"
	"backend/internal/shared"
)

// A voided entry and its reversal cancel out, so neither may count toward the period's totals.
func TestLedgerPeriodReadModel_GetLedgerPeriod_SkipsVoidedEntriesAndReversals(t *testing.T) {
	t.Parallel()

	ctx := context.Background()
	// Own org so the single-unlocked-period rule and other tests don't interfere.
	orgID := "org_period_rm_" + uuid.NewString()

	fsRepo, err := ledgerdb.NewFundSourceRepository(pgxDb)
	require.NoError(t, err)
	readModel, err := ledgerdb.NewLedgerPeriodReadModel(pgxDb)
	require.NoError(t, err)
	factory, err := domain.NewFundSourceFactory(bankverifier.NewBankAccountVerifierStub())
	require.NoError(t, err)

	details, err := factory.CreateCashDetails("An")
	require.NoError(t, err)
	// 1000 opening + 500 inflow - 200 outflow
	fs, err := factory.CreateFundSource("Cash (period rm)", decimal.NewFromInt(1_300), shared.CurrencyVND, details)
	require.NoError(t, err)
	require.NoError(t, fsRepo.CreateFundSource(ctx, orgID, fs))

	exec := func(sql string, args ...any) {
		t.Helper()
		_, err := pgxDb.Exec(ctx, sql, args...)
		require.NoError(t, err)
	}

	periodID, categoryID, tagID := uuid.New(), uuid.New(), uuid.New()
	now := time.Now().UTC().Truncate(time.Second)

	exec(`INSERT INTO ledgers.ledger_periods (uuid, org_id, name, opening_balance, open_date, close_date, status)
		VALUES ($1, $2, 'Tháng 12/2026', 1000, $3, $3, 'opened')`, periodID, orgID, now)
	exec(`INSERT INTO ledgers.fund_source_statements (uuid, ledger_period_uuid, fund_source_uuid, opening_balance)
		VALUES ($1, $2, $3, 1000)`, uuid.New(), periodID, fs.UUID().UUID)
	exec(`INSERT INTO ledgers.categories (uuid, org_id, name) VALUES ($1, $2, 'Vận hành')`, categoryID, orgID)
	exec(`INSERT INTO ledgers.categories (uuid, org_id, parent_uuid, name) VALUES ($1, $2, $3, 'Phí chung cư')`, tagID, orgID, categoryID)

	insert := func(kind, direction string, amount, before, after int) uuid.UUID {
		t.Helper()
		id := uuid.New()
		exec(`INSERT INTO ledgers.ledger_entries
			(uuid, org_id, ledger_period_uuid, fund_source_uuid, amount, direction, description, occurred_at, category_uuid,
			 fs_balance_before, fs_balance_after, status, kind, created_by)
			VALUES ($1, $2, $3, $4, $5, $6, 'entry', $7, $8, $9, $10, 'posted', $11, 'user_1')`,
			id, orgID, periodID, fs.UUID().UUID, amount, direction, now, tagID, before, after, kind)

		return id
	}
	void := func(entryID, reversalID uuid.UUID) {
		t.Helper()
		exec(`UPDATE ledgers.ledger_entries
			SET status = 'voided', reversed_by_entry_uuid = $1, voided_reason = 'typo', voided_by = 'user_1', voided_at = $2
			WHERE uuid = $3`, reversalID, now, entryID)
	}

	insert("normal", "inflow", 500, 1_000, 1_500)
	insert("normal", "outflow", 200, 1_500, 1_300)
	void(insert("normal", "outflow", 300, 1_300, 1_000), insert("reversal", "inflow", 300, 1_000, 1_300))
	void(insert("normal", "inflow", 70, 1_300, 1_370), insert("reversal", "outflow", 70, 1_370, 1_300))

	got, err := readModel.GetLedgerPeriod(ctx, orgID, domain.LedgerPeriodUUID{UUID: common.UUID(periodID)})
	require.NoError(t, err)

	assert.True(t, got.TotalInflow.Equal(decimal.NewFromInt(500)), "inflow %s", got.TotalInflow)
	assert.True(t, got.TotalOutflow.Equal(decimal.NewFromInt(200)), "outflow %s", got.TotalOutflow)
	assert.EqualValues(t, 2, got.EntryCount)

	require.Len(t, got.Statements, 1)
	current := got.OpeningBalance.Add(got.TotalInflow).Sub(got.TotalOutflow)
	assert.True(t, current.Equal(got.Statements[0].FundSource.Balance),
		"period balance %s, fund source balance %s", current, got.Statements[0].FundSource.Balance)

	require.Len(t, got.CategorySummaries, 1)
	summary := got.CategorySummaries[0]
	require.NotNil(t, summary.CategoryUUID)
	assert.Equal(t, categoryID.String(), *summary.CategoryUUID)
	assert.EqualValues(t, 2, summary.EntryCount)
	assert.True(t, summary.TotalInflow.Equal(decimal.NewFromInt(500)), "category inflow %s", summary.TotalInflow)
	assert.True(t, summary.TotalOutflow.Equal(decimal.NewFromInt(200)), "category outflow %s", summary.TotalOutflow)
}
