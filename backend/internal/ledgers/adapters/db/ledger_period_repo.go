package db

import (
	"context"
	"errors"
	"fmt"
	"strconv"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
	common "github.com/quangbach27/golang-common"
	commonDb "github.com/quangbach27/golang-common/db"
	"github.com/quangbach27/golang-common/log"
	"github.com/shopspring/decimal"

	"backend/internal/ledgers/adapters/db/dbmodels"
	"backend/internal/ledgers/apps/models"
	"backend/internal/ledgers/domain"
)

type LedgerPeriodRepo struct {
	db *pgxpool.Pool
}

var _ domain.LedgerPeriodRepository = (*LedgerPeriodRepo)(nil)

func NewLedgerPeriodRepository(db *pgxpool.Pool) (*LedgerPeriodRepo, error) {
	if db == nil {
		return nil, errors.New("db can't be nil")
	}

	return &LedgerPeriodRepo{db: db}, nil
}

func (r *LedgerPeriodRepo) OpenLedgerPeriod(
	ctx context.Context,
	orgID string,
	fundSourceUUIDs []domain.FundSourceUUID,
	createFn func(fundSources []*domain.FundSource) (*domain.LedgerPeriod, error),
) error {
	err := commonDb.UpdateInSerializableTx(ctx, r.db, func(ctx context.Context, tx pgx.Tx) error {
		q := dbmodels.New(tx)

		unlocked, err := q.ExistsUnlockedLedgerPeriod(ctx, orgID)
		if err != nil {
			return err
		}
		if unlocked {
			return common.NewConflictError("unlocked-period-exists", "an unlocked ledger period already exists")
		}

		fundSources, err := listFundSourcesByUUIDs(ctx, q, orgID, fundSourceUUIDs)
		if err != nil {
			return err
		}

		period, err := createFn(fundSources)
		if err != nil {
			return err
		}
		if period == nil {
			return errors.New("createFn returned a nil ledger period")
		}

		if err := saveLedgerPeriod(ctx, q, orgID, period); err != nil {
			return err
		}

		return saveFundSourceStatements(ctx, q, period, fundSources)
	})
	if err != nil {
		var cerr common.Error
		if errors.As(err, &cerr) {
			return err
		}

		return fmt.Errorf("open ledger period: %w", err)
	}

	return nil
}

func (r *LedgerPeriodRepo) PostJournalEntries(
	ctx context.Context,
	orgID string,
	ledgerPeriodUUID domain.LedgerPeriodUUID,
	fundSourceUUIDs []domain.FundSourceUUID,
	postFn func(period *domain.LedgerPeriod, fundSources map[domain.FundSourceUUID]*domain.FundSource) ([]*domain.LedgerEntry, error),
) error {
	if ledgerPeriodUUID.IsZero() {
		return common.NewInvalidInputError("ledger-period-required", "ledger period is required")
	}
	err := commonDb.UpdateInSerializableTx(ctx, r.db, func(ctx context.Context, tx pgx.Tx) error {
		q := dbmodels.New(tx)

		period, err := getLedgerPeriodByUUID(ctx, q, orgID, ledgerPeriodUUID)
		if err != nil {
			return err
		}

		fundSources, err := listFundSourcesInPeriod(ctx, q, orgID, ledgerPeriodUUID, fundSourceUUIDs)
		if err != nil {
			return err
		}

		entries, err := postFn(period, fundSources)
		if err != nil {
			return err
		}

		if err := validateEntryCategories(ctx, q, orgID, entries); err != nil {
			return err
		}

		if err := validateEntryMembers(ctx, q, orgID, entries); err != nil {
			return err
		}

		if err := saveEntries(ctx, q, orgID, entries); err != nil {
			return err
		}

		return updateFundSourceBalances(ctx, q, orgID, fundSources)
	})
	if err != nil {
		var cerr common.Error
		if errors.As(err, &cerr) {
			return err
		}

		return fmt.Errorf("post journal entries: %w", err)
	}

	return nil
}

func getLedgerPeriodByUUID(
	ctx context.Context,
	q *dbmodels.Queries,
	orgID string,
	ledgerPeriodUUID domain.LedgerPeriodUUID,
) (*domain.LedgerPeriod, error) {
	row, err := q.GetLedgerPeriodByUUID(ctx, dbmodels.GetLedgerPeriodByUUIDParams{OrgID: orgID, Uuid: ledgerPeriodUUID})
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return nil, common.NewNotFoundError("ledger-period-not-found", "ledger period %s was not found", ledgerPeriodUUID.String())
		}

		return nil, err
	}

	return ledgerPeriodToDomain(row), nil
}

func getLedgerEntryByUUID(
	ctx context.Context,
	q *dbmodels.Queries,
	orgID string,
	ledgerEntryUUID domain.LedgerEntryUUID,
) (*domain.LedgerEntry, error) {
	row, err := q.GetLedgerEntryByUUID(ctx, dbmodels.GetLedgerEntryByUUIDParams{OrgID: orgID, Uuid: ledgerEntryUUID})
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return nil, common.NewNotFoundError("ledger-entry-not-found", "ledger entry %s was not found", ledgerEntryUUID.String())
		}

		return nil, err
	}

	return ledgerEntryToDomain(row), nil
}

// listFundSourcesByUUIDs validates the UUIDs (not empty, not zero, no
// duplicates) and loads the fund sources, failing if any is missing.
func listFundSourcesByUUIDs(
	ctx context.Context,
	q *dbmodels.Queries,
	orgID string,
	fundSourceUUIDs []domain.FundSourceUUID,
) ([]*domain.FundSource, error) {
	if err := validateFundSourceUUIDs(fundSourceUUIDs); err != nil {
		return nil, err
	}

	uuids := toCommonUUIDs(fundSourceUUIDs)

	rows, err := q.ListFundSourcesByUUIDs(ctx, dbmodels.ListFundSourcesByUUIDsParams{OrgID: orgID, Uuids: uuids})
	if err != nil {
		return nil, err
	}
	if len(rows) != len(uuids) {
		return nil, common.NewNotFoundError("fund-source-not-found", "one or more fund sources were not found")
	}

	fundSources := make([]*domain.FundSource, 0, len(rows))
	for _, row := range rows {
		fs, err := fundSourceToDomain(row)
		if err != nil {
			return nil, err
		}

		fundSources = append(fundSources, fs)
	}

	return fundSources, nil
}

func toCommonUUIDs(ids []domain.FundSourceUUID) []common.UUID {
	uuids := make([]common.UUID, 0, len(ids))
	for _, id := range ids {
		uuids = append(uuids, id.UUID)
	}

	return uuids
}

func saveLedgerPeriod(ctx context.Context, q *dbmodels.Queries, orgID string, period *domain.LedgerPeriod) error {
	params := ledgerPeriodToCreateParams(period)
	params.OrgID = orgID

	return q.CreateLedgerPeriod(ctx, params)
}

// saveFundSourceStatements inserts one statement per fund source, opening at
// the fund source's current balance, in a single batch.
func saveFundSourceStatements(
	ctx context.Context,
	q *dbmodels.Queries,
	period *domain.LedgerPeriod,
	fundSources []*domain.FundSource,
) error {
	params := make([]dbmodels.InsertFundSourceStatementsParams, 0, len(fundSources))
	for _, fs := range fundSources {
		st, err := domain.NewFundSourceStatement(period.UUID(), fs.UUID(), fs.Balance())
		if err != nil {
			return err
		}

		params = append(params, fundSourceStatementToInsertParams(st))
	}

	_, err := q.InsertFundSourceStatements(ctx, params)

	return err
}

// listFundSourcesInPeriod validates the UUIDs (not empty, not zero, no
// duplicates) and loads the fund sources, failing unless each one has a
// statement in the period.
func listFundSourcesInPeriod(
	ctx context.Context,
	q *dbmodels.Queries,
	orgID string,
	ledgerPeriodUUID domain.LedgerPeriodUUID,
	fundSourceUUIDs []domain.FundSourceUUID,
) (map[domain.FundSourceUUID]*domain.FundSource, error) {
	if err := validateFundSourceUUIDs(fundSourceUUIDs); err != nil {
		return nil, err
	}

	uuids := toCommonUUIDs(fundSourceUUIDs)

	rows, err := q.ListFundSourcesByUUIDsInPeriod(ctx, dbmodels.ListFundSourcesByUUIDsInPeriodParams{
		OrgID:            orgID,
		LedgerPeriodUuid: ledgerPeriodUUID,
		Uuids:            uuids,
	})
	if err != nil {
		return nil, err
	}
	if len(rows) != len(uuids) {
		return nil, common.NewInvalidInputError("fund-source-not-in-period", "one or more fund sources do not belong to the ledger period")
	}

	fundSources := make(map[domain.FundSourceUUID]*domain.FundSource, len(rows))
	for _, row := range rows {
		fs, err := fundSourceToDomain(row)
		if err != nil {
			return nil, err
		}

		fundSources[fs.UUID()] = fs
	}

	return fundSources, nil
}

// validateEntryCategories fails unless every category (or sub-category) used by
// the entries exists. Each failure carries the entry index.
func validateEntryCategories(
	ctx context.Context,
	q *dbmodels.Queries,
	orgID string,
	entries []*domain.LedgerEntry,
) error {
	var uuids []common.UUID
	for _, e := range entries {
		if e != nil {
			uuids = append(uuids, e.CategoryUUID().UUID)
		}
	}
	if len(uuids) == 0 {
		return nil
	}

	found, err := q.ListExistingCategoryUUIDs(ctx, dbmodels.ListExistingCategoryUUIDsParams{OrgID: orgID, Uuids: uuids})
	if err != nil {
		return err
	}

	existing := make(map[domain.CategoryUUID]struct{}, len(found))
	for _, id := range found {
		existing[id] = struct{}{}
	}

	var details []common.ErrorDetails
	for i, e := range entries {
		if e == nil {
			continue
		}
		if _, ok := existing[e.CategoryUUID()]; !ok {
			details = append(details, common.ErrorDetails{
				EntityType: "ledger-entry",
				EntityID:   strconv.Itoa(i),
				ErrorSlug:  "category-not-found",
				Message:    "category was not found",
			})
		}
	}
	if len(details) > 0 {
		return common.NewInvalidInputError("category-not-found", "one or more categories were not found").WithDetails(details)
	}

	return nil
}

// validateEntryMembers fails unless every member assigned to the entries exists
// and is active. Each failure carries the entry index.
func validateEntryMembers(
	ctx context.Context,
	q *dbmodels.Queries,
	orgID string,
	entries []*domain.LedgerEntry,
) error {
	var uuids []common.UUID
	for _, e := range entries {
		if e != nil && e.MemberUUID() != nil {
			uuids = append(uuids, e.MemberUUID().UUID)
		}
	}
	if len(uuids) == 0 {
		return nil
	}

	rows, err := q.ListMemberActiveStates(ctx, dbmodels.ListMemberActiveStatesParams{OrgID: orgID, Uuids: uuids})
	if err != nil {
		return err
	}

	activeByUUID := make(map[domain.MemberUUID]bool, len(rows))
	for _, row := range rows {
		activeByUUID[row.Uuid] = row.Active
	}

	var details []common.ErrorDetails
	for i, e := range entries {
		if e == nil || e.MemberUUID() == nil {
			continue
		}

		active, found := activeByUUID[*e.MemberUUID()]
		if active {
			continue
		}

		slug, message := "member-inactive", "member is inactive"
		if !found {
			slug, message = "member-not-found", "member was not found"
		}

		details = append(details, common.ErrorDetails{
			EntityType: "ledger-entry",
			EntityID:   strconv.Itoa(i),
			ErrorSlug:  slug,
			Message:    message,
		})
	}
	if len(details) > 0 {
		return common.NewInvalidInputError(details[0].ErrorSlug, "one or more members can't be assigned").WithDetails(details)
	}

	return nil
}

func isSameMember(a, b *domain.MemberUUID) bool {
	if a == nil || b == nil {
		return a == b
	}

	return *a == *b
}

// saveEntries inserts the entries. Each entry must have its fund source
// snapshot recorded.
func saveEntries(ctx context.Context, q *dbmodels.Queries, orgID string, entries []*domain.LedgerEntry) error {
	if len(entries) == 0 {
		return errors.New("postFn returned no ledger entries")
	}

	params := make([]dbmodels.InsertLedgerEntriesParams, 0, len(entries))
	for _, e := range entries {
		if e == nil {
			return errors.New("postFn returned a nil ledger entry")
		}
		if !e.HasFundSourceSnapshot() {
			return fmt.Errorf("ledger entry %s has no fund source snapshot", e.UUID().String())
		}

		params = append(params, ledgerEntryToInsertParams(orgID, e))
	}

	_, err := q.InsertLedgerEntries(ctx, params)

	return err
}

func updateFundSourceBalances(
	ctx context.Context,
	q *dbmodels.Queries,
	orgID string,
	fundSources map[domain.FundSourceUUID]*domain.FundSource,
) error {
	balances := make([]dbmodels.UpdateFundSourceBalanceParams, 0, len(fundSources))
	for _, fs := range fundSources {
		balances = append(balances, dbmodels.UpdateFundSourceBalanceParams{OrgID: orgID, Balance: fs.Balance(), Uuid: fs.UUID()})
	}

	var batchErr error
	q.UpdateFundSourceBalance(ctx, balances).Exec(func(_ int, err error) {
		batchErr = errors.Join(batchErr, err)
	})

	return batchErr
}

// closeFundSourceStatements sets the closing balance of every statement of the
// period to the current balance of its fund source.
func closeFundSourceStatements(
	ctx context.Context,
	q *dbmodels.Queries,
	orgID string,
	ledgerPeriodUUID domain.LedgerPeriodUUID,
) error {
	rows, err := q.ListFundSourceStatementsByPeriod(ctx, ledgerPeriodUUID)
	if err != nil {
		return err
	}

	statements := make([]*domain.FundSourceStatement, 0, len(rows))
	fundSourceUUIDs := make([]domain.FundSourceUUID, 0, len(rows))
	for _, row := range rows {
		statements = append(statements, fundSourceStatementToDomain(row))
		fundSourceUUIDs = append(fundSourceUUIDs, row.FundSourceUuid)
	}

	fundSources, err := listFundSourcesInPeriod(ctx, q, orgID, ledgerPeriodUUID, fundSourceUUIDs)
	if err != nil {
		return err
	}

	params := make([]dbmodels.UpdateFundSourceStatementParams, 0, len(statements))
	for _, st := range statements {
		fs, ok := fundSources[st.FundSourceUUID()]
		if !ok {
			return fmt.Errorf("fund source %s of statement %s was not loaded", st.FundSourceUUID().String(), st.UUID().String())
		}

		if err := st.Close(fs.Balance()); err != nil {
			return err
		}

		params = append(params, dbmodels.UpdateFundSourceStatementParams{
			ClosingBalance: st.ClosingBalance(),
			Uuid:           st.UUID(),
		})
	}

	return updateFundSourceStatements(ctx, q, params)
}

// updateFundSourceStatements runs the statement updates as one batch and
// returns all failures joined.
func updateFundSourceStatements(
	ctx context.Context,
	q *dbmodels.Queries,
	params []dbmodels.UpdateFundSourceStatementParams,
) error {
	var batchErr error
	q.UpdateFundSourceStatement(ctx, params).Exec(func(_ int, err error) {
		batchErr = errors.Join(batchErr, err)
	})

	return batchErr
}

func validateFundSourceUUIDs(uuids []domain.FundSourceUUID) error {
	if len(uuids) == 0 {
		return common.NewInvalidInputError("fund-sources-required", "at least one fund source is required")
	}

	seen := make(map[domain.FundSourceUUID]struct{}, len(uuids))
	for _, id := range uuids {
		if id.IsZero() {
			return common.NewInvalidInputError("fund-source-required", "fund source is required")
		}
		if _, dup := seen[id]; dup {
			return common.NewInvalidInputError("duplicate-fund-source", "duplicate fund source id %s", id.String())
		}

		seen[id] = struct{}{}
	}

	return nil
}

// VoidJournalEntry runs in a serializable transaction without row locks: a
// concurrent change makes the transaction fail and it is retried.
func (r *LedgerPeriodRepo) VoidJournalEntry(
	ctx context.Context,
	orgID string,
	ledgerEntryUUID domain.LedgerEntryUUID,
	reason, voidedBy string,
	authorizeFn func(ctx context.Context, fundSourceUUID domain.FundSourceUUID) error,
) error {
	if ledgerEntryUUID.IsZero() {
		return common.NewInvalidInputError("ledger-entry-required", "ledger entry is required")
	}

	if authorizeFn == nil {
		return errors.New("authorizeFn can't be nil")
	}

	err := commonDb.UpdateInSerializableTx(ctx, r.db, func(ctx context.Context, tx pgx.Tx) error {
		q := dbmodels.New(tx)

		entry, err := getLedgerEntryByUUID(ctx, q, orgID, ledgerEntryUUID)
		if err != nil {
			return err
		}

		if err := authorizeFn(ctx, entry.FundSourceUUID()); err != nil {
			return err
		}

		period, err := getLedgerPeriodByUUID(ctx, q, orgID, entry.LedgerPeriodUUID())
		if err != nil {
			return err
		}
		if !period.CanPostEntries() {
			return common.NewConflictError("period-not-open", "ledger period %s does not accept changes", period.UUID().String())
		}

		fundSources, err := listFundSourcesInPeriod(ctx, q, orgID, entry.LedgerPeriodUUID(), []domain.FundSourceUUID{entry.FundSourceUUID()})
		if err != nil {
			return err
		}
		fundSource, ok := fundSources[entry.FundSourceUUID()]
		if !ok {
			return common.NewNotFoundError("fund-source-not-found", "fund source %s was not found", entry.FundSourceUUID().String())
		}

		reversal, err := entry.Void(reason, voidedBy)
		if err != nil {
			return err
		}

		var snapshot domain.FundSourceSnapshot
		if reversal.IsInflow() {
			snapshot, err = fundSource.TopUp(reversal.Amount())
		} else {
			snapshot, err = fundSource.Withdraw(reversal.Amount())
		}
		if err != nil {
			return err
		}
		if err := reversal.RecordFundSourceSnapshot(snapshot); err != nil {
			return err
		}

		// The reversal goes first: the voided entry references it.
		if err := saveEntries(ctx, q, orgID, []*domain.LedgerEntry{reversal}); err != nil {
			return err
		}

		if err := q.MarkLedgerEntryVoided(ctx, dbmodels.MarkLedgerEntryVoidedParams{
			OrgID:               orgID,
			Uuid:                entry.UUID(),
			Status:              entry.Status(),
			ReversedByEntryUuid: entry.ReversedByEntryID(),
			VoidedReason:        entry.VoidedReason(),
			VoidedBy:            entry.VoidedBy(),
			VoidedAt:            entry.VoidedAt(),
		}); err != nil {
			return err
		}

		return updateFundSourceBalances(ctx, q, orgID, fundSources)
	})
	if err != nil {
		var cerr common.Error
		if errors.As(err, &cerr) {
			return err
		}

		return fmt.Errorf("void journal entry: %w", err)
	}

	return nil
}

func (r *LedgerPeriodRepo) CloseLedgerPeriod(
	ctx context.Context,
	orgID string,
	ledgerPeriodUUID domain.LedgerPeriodUUID,
) error {
	if ledgerPeriodUUID.IsZero() {
		return common.NewInvalidInputError("ledger-period-required", "ledger period is required")
	}

	err := commonDb.UpdateInSerializableTx(ctx, r.db, func(ctx context.Context, tx pgx.Tx) error {
		q := dbmodels.New(tx)

		period, err := getLedgerPeriodByUUID(ctx, q, orgID, ledgerPeriodUUID)
		if err != nil {
			return err
		}

		if err := period.Close(); err != nil {
			return err
		}

		if err := closeFundSourceStatements(ctx, q, orgID, ledgerPeriodUUID); err != nil {
			return err
		}

		return q.UpdateLedgerPeriod(ctx, dbmodels.UpdateLedgerPeriodParams{
			OrgID:  orgID,
			Status: period.Status(),
			Uuid:   period.UUID(),
		})
	})
	if err != nil {
		var cerr common.Error
		if errors.As(err, &cerr) {
			return err
		}

		return fmt.Errorf("close ledger period: %w", err)
	}

	return nil
}

func (r *LedgerPeriodRepo) ReconcileFundSourceStatements(
	ctx context.Context,
	orgID string,
	ledgerPeriodUUID domain.LedgerPeriodUUID,
	reconciledBy string,
	balances []domain.StatementActualBalance,
) error {
	if ledgerPeriodUUID.IsZero() {
		return common.NewInvalidInputError("ledger-period-required", "ledger period is required")
	}

	statementUUIDs := make([]domain.FundSourceStatementUUID, 0, len(balances))
	for _, b := range balances {
		statementUUIDs = append(statementUUIDs, b.StatementUUID)
	}
	if err := validateStatementUUIDs(statementUUIDs); err != nil {
		return err
	}

	err := commonDb.UpdateInSerializableTx(ctx, r.db, func(ctx context.Context, tx pgx.Tx) error {
		q := dbmodels.New(tx)

		period, err := getLedgerPeriodByUUID(ctx, q, orgID, ledgerPeriodUUID)
		if err != nil {
			return err
		}
		if !period.IsClosed() {
			return common.NewConflictError("period-not-closed", "ledger period %s is not closed", ledgerPeriodUUID.String())
		}

		uuids := make([]common.UUID, 0, len(statementUUIDs))
		for _, id := range statementUUIDs {
			uuids = append(uuids, id.UUID)
		}

		rows, err := q.ListFundSourceStatementsByUUIDsInPeriod(ctx, dbmodels.ListFundSourceStatementsByUUIDsInPeriodParams{
			LedgerPeriodUuid: ledgerPeriodUUID,
			Uuids:            uuids,
		})
		if err != nil {
			return err
		}
		if len(rows) != len(uuids) {
			return common.NewNotFoundError("fund-source-statement-not-found", "one or more fund source statements were not found in the ledger period")
		}

		statements := make(map[domain.FundSourceStatementUUID]*domain.FundSourceStatement, len(rows))
		for _, row := range rows {
			st := fundSourceStatementToDomain(row)
			statements[st.UUID()] = st
		}

		if err := reconcileStatements(statements, balances, reconciledBy); err != nil {
			return err
		}

		params := make([]dbmodels.UpdateFundSourceStatementParams, 0, len(statements))
		for _, st := range statements {
			params = append(params, dbmodels.UpdateFundSourceStatementParams{
				ActualBalance: st.ActualBalance(),
				ReconciledBy:  st.ReconciledBy(),
				ReconciledAt:  st.ReconciledAt(),
				Uuid:          st.UUID(),
			})
		}

		return updateFundSourceStatements(ctx, q, params)
	})
	if err != nil {
		var cerr common.Error
		if errors.As(err, &cerr) {
			return err
		}

		return fmt.Errorf("reconcile fund source statements: %w", err)
	}

	return nil
}

// reconcileStatements reconciles each statement with its actual balance, in
// request order. Failures of all statements are returned together, each detail
// tagged with the statement UUID.
func reconcileStatements(
	statements map[domain.FundSourceStatementUUID]*domain.FundSourceStatement,
	balances []domain.StatementActualBalance,
	reconciledBy string,
) error {
	var details []common.ErrorDetails

	for _, b := range balances {
		st, ok := statements[b.StatementUUID]
		if !ok {
			return common.NewNotFoundError("fund-source-statement-not-found", "fund source statement %s was not found", b.StatementUUID.String())
		}

		err := st.Reconcile(b.ActualBalance, reconciledBy)
		if err == nil {
			continue
		}

		var cerr common.Error
		if !errors.As(err, &cerr) {
			return err
		}

		details = append(details, common.ErrorDetails{
			EntityType: "FundSourceStatement",
			EntityID:   b.StatementUUID.String(),
			ErrorSlug:  cerr.ErrorSlug,
			Message:    cerr.PublicError,
		})
	}

	if len(details) > 0 {
		return common.NewInvalidInputError("invalid-statement-reconciliation", "fund source statements could not be reconciled").WithDetails(details)
	}

	return nil
}

func validateStatementUUIDs(uuids []domain.FundSourceStatementUUID) error {
	if len(uuids) == 0 {
		return common.NewInvalidInputError("statements-required", "at least one fund source statement is required")
	}

	seen := make(map[domain.FundSourceStatementUUID]struct{}, len(uuids))
	for _, id := range uuids {
		if id.IsZero() {
			return common.NewInvalidInputError("statement-required", "fund source statement is required")
		}
		if _, dup := seen[id]; dup {
			return common.NewInvalidInputError("duplicate-statement", "duplicate fund source statement id %s", id.String())
		}

		seen[id] = struct{}{}
	}

	return nil
}

// ReopenLedgerPeriod reopens a closed period and clears the closing balance
// and reconciliation result of its statements.
func (r *LedgerPeriodRepo) ReopenLedgerPeriod(
	ctx context.Context,
	orgID string,
	ledgerPeriodUUID domain.LedgerPeriodUUID,
	reason string,
) error {
	if ledgerPeriodUUID.IsZero() {
		return common.NewInvalidInputError("ledger-period-required", "ledger period is required")
	}

	err := commonDb.UpdateInSerializableTx(ctx, r.db, func(ctx context.Context, tx pgx.Tx) error {
		q := dbmodels.New(tx)

		period, err := getLedgerPeriodByUUID(ctx, q, orgID, ledgerPeriodUUID)
		if err != nil {
			return err
		}

		if err := period.Reopen(reason); err != nil {
			return err
		}

		if err := q.ResetFundSourceStatements(ctx, ledgerPeriodUUID); err != nil {
			return err
		}

		return q.UpdateLedgerPeriod(ctx, dbmodels.UpdateLedgerPeriodParams{
			OrgID:        orgID,
			Status:       period.Status(),
			ReopenReason: period.ReopenReason(),
			ReopenedAt:   period.ReopenedAt(),
			Uuid:         period.UUID(),
		})
	})
	if err != nil {
		var cerr common.Error
		if errors.As(err, &cerr) {
			return err
		}

		return fmt.Errorf("reopen ledger period: %w", err)
	}

	return nil
}

// GenerateLedgerPeriodReport generates the report of a reconciled period and links it to
// the period. A period gets one report: when it already has one, that report UUID is
// returned. A period that is not reconciled fails with 409 period-not-reconciled.
func (r *LedgerPeriodRepo) GenerateLedgerPeriodReport(
	ctx context.Context,
	orgID string,
	ledgerPeriodUUID domain.LedgerPeriodUUID,
) (domain.ReportUUID, error) {
	if ledgerPeriodUUID.IsZero() {
		return domain.ReportUUID{}, common.NewInvalidInputError("ledger-period-required", "ledger period is required")
	}

	var reportUUID domain.ReportUUID

	err := commonDb.UpdateInSerializableTx(ctx, r.db, func(ctx context.Context, tx pgx.Tx) error {
		q := dbmodels.New(tx)

		period, err := getLedgerPeriodByUUID(ctx, q, orgID, ledgerPeriodUUID)
		if err != nil {
			return err
		}

		if existing := period.ReportUUID(); existing != nil {
			reportUUID = *existing
			log.FromContext(ctx).
				With("report_uuid", reportUUID).
				With("ledger_period_uuid", ledgerPeriodUUID).
				Info("report already generated, returning existing report")

			return nil
		}

		if !period.IsReconciled() {
			return common.NewConflictError("period-not-reconciled", "a report can only be generated for a reconciled ledger period")
		}

		fundSourceRows, err := q.ListReportFundSourceRows(ctx, dbmodels.ListReportFundSourceRowsParams{OrgID: orgID, LedgerPeriodUuid: ledgerPeriodUUID})
		if err != nil {
			return err
		}

		categoryRows, err := q.ListReportCategoryRows(ctx, dbmodels.ListReportCategoryRowsParams{OrgID: orgID, LedgerPeriodUuid: ledgerPeriodUUID})
		if err != nil {
			return err
		}

		reportUUID = domain.ReportUUID{UUID: common.NewUUIDv7()}

		snapshot := models.BuildReportSnapshot(
			reportUUID,
			models.ReportPeriod{UUID: period.UUID(), OpeningBalance: period.OpeningBalance(), ClosingBalance: *period.ClosingBalance()},
			toReportFundSourceRows(fundSourceRows),
			toReportCategoryRows(categoryRows),
		)

		report, err := models.NewLedgerPeriodReport(snapshot)
		if err != nil {
			return err
		}

		if err := q.CreateLedgerPeriodReport(ctx, dbmodels.CreateLedgerPeriodReportParams{
			Uuid:     report.UUID(),
			OrgID:    orgID,
			Snapshot: report.Snapshot(),
		}); err != nil {
			return err
		}

		return q.UpdateLedgerPeriodReportUUID(ctx, dbmodels.UpdateLedgerPeriodReportUUIDParams{
			OrgID:      orgID,
			ReportUuid: &reportUUID,
			Uuid:       ledgerPeriodUUID,
		})
	})
	if err != nil {
		var cerr common.Error
		if errors.As(err, &cerr) {
			return domain.ReportUUID{}, err
		}

		return domain.ReportUUID{}, fmt.Errorf("generate ledger period report: %w", err)
	}

	return reportUUID, nil
}

func toReportFundSourceRows(rows []dbmodels.ListReportFundSourceRowsRow) []models.FundSourceRow {
	out := make([]models.FundSourceRow, 0, len(rows))

	for _, row := range rows {
		closing := decimal.Zero
		if row.ClosingBalance != nil {
			closing = *row.ClosingBalance
		}

		out = append(out, models.FundSourceRow{
			FundSourceUUID: row.FundSourceUuid,
			Name:           row.FundSourceName,
			OpeningBalance: row.OpeningBalance,
			ClosingBalance: closing,
			TotalInflow:    row.TotalInflow,
			TotalOutflow:   row.TotalOutflow,
			ReconciledBy:   row.ReconciledBy,
			ReconciledAt:   row.ReconciledAt,
		})
	}

	return out
}

func toReportCategoryRows(rows []dbmodels.ListReportCategoryRowsRow) []models.CategoryRow {
	out := make([]models.CategoryRow, 0, len(rows))

	for _, row := range rows {
		out = append(out, models.CategoryRow{
			CategoryUUID: row.CategoryUuid,
			Name:         row.CategoryName,
			ParentUUID:   row.ParentUuid,
			ParentName:   row.ParentName,
			TotalInflow:  row.TotalInflow,
			TotalOutflow: row.TotalOutflow,
		})
	}

	return out
}

func (r *LedgerPeriodRepo) ReconcileLedgerPeriod(
	ctx context.Context,
	orgID string,
	ledgerPeriodUUID domain.LedgerPeriodUUID,
) error {
	if ledgerPeriodUUID.IsZero() {
		return common.NewInvalidInputError("ledger-period-required", "ledger period is required")
	}

	err := commonDb.UpdateInSerializableTx(ctx, r.db, func(ctx context.Context, tx pgx.Tx) error {
		q := dbmodels.New(tx)

		period, err := getLedgerPeriodByUUID(ctx, q, orgID, ledgerPeriodUUID)
		if err != nil {
			return err
		}
		if !period.IsClosed() {
			return common.NewConflictError("period-not-closed", "ledger period %s is not closed", ledgerPeriodUUID.String())
		}

		rows, err := q.ListFundSourceStatementsByPeriod(ctx, ledgerPeriodUUID)
		if err != nil {
			return err
		}
		if len(rows) == 0 {
			return common.NewConflictError("statements-not-reconciled", "ledger period %s has no fund source statements", ledgerPeriodUUID.String())
		}

		var details []common.ErrorDetails
		total := decimal.Zero

		for _, row := range rows {
			st := fundSourceStatementToDomain(row)
			if !st.IsReconciled() || st.ClosingBalance() == nil {
				details = append(details, common.ErrorDetails{
					EntityType: "FundSourceStatement",
					EntityID:   st.UUID().String(),
					ErrorSlug:  "fund-source-statement-not-reconciled",
					Message:    "fund source statement is not reconciled",
				})

				continue
			}

			total = total.Add(*st.ClosingBalance())
		}

		if len(details) > 0 {
			return common.NewConflictError("statements-not-reconciled", "all fund source statements must be reconciled").WithDetails(details)
		}

		if err := period.Reconcile(total); err != nil {
			return err
		}

		return q.UpdateLedgerPeriod(ctx, dbmodels.UpdateLedgerPeriodParams{
			OrgID:          orgID,
			Status:         period.Status(),
			ClosingBalance: period.ClosingBalance(),
			ReconciledAt:   period.ReconciledAt(),
			Uuid:           period.UUID(),
		})
	})
	if err != nil {
		var cerr common.Error
		if errors.As(err, &cerr) {
			return err
		}

		return fmt.Errorf("reconcile ledger period: %w", err)
	}

	return nil
}

func (r *LedgerPeriodRepo) UpdateJournalEntry(
	ctx context.Context,
	orgID string,
	ledgerEntryUUID domain.LedgerEntryUUID,
	updateFn func(ctx context.Context, entry *domain.LedgerEntry, period *domain.LedgerPeriod) error,
) error {
	if ledgerEntryUUID.IsZero() {
		return common.NewInvalidInputError("ledger-entry-required", "ledger entry is required")
	}

	if updateFn == nil {
		return errors.New("updateFn can't be nil")
	}

	err := commonDb.UpdateInSerializableTx(ctx, r.db, func(ctx context.Context, tx pgx.Tx) error {
		q := dbmodels.New(tx)

		entry, err := getLedgerEntryByUUID(ctx, q, orgID, ledgerEntryUUID)
		if err != nil {
			return err
		}

		period, err := getLedgerPeriodByUUID(ctx, q, orgID, entry.LedgerPeriodUUID())
		if err != nil {
			return err
		}

		memberBefore := entry.MemberUUID()

		if err := updateFn(ctx, entry, period); err != nil {
			return err
		}

		if err := validateEntryCategories(ctx, q, orgID, []*domain.LedgerEntry{entry}); err != nil {
			return err
		}

		// An unchanged member may have been deactivated since; that must not block
		// editing the other fields.
		if !isSameMember(memberBefore, entry.MemberUUID()) {
			if err := validateEntryMembers(ctx, q, orgID, []*domain.LedgerEntry{entry}); err != nil {
				return err
			}
		}

		return q.UpdateLedgerEntryDetails(ctx, dbmodels.UpdateLedgerEntryDetailsParams{
			OrgID:        orgID,
			Uuid:         entry.UUID(),
			Description:  entry.Description(),
			CategoryUuid: entry.CategoryUUID(),
			MemberUuid:   entry.MemberUUID(),
		})
	})
	if err != nil {
		var cerr common.Error
		if errors.As(err, &cerr) {
			return err
		}

		return fmt.Errorf("update journal entry: %w", err)
	}

	return nil
}
