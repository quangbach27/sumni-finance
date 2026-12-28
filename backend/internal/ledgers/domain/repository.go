package domain

import "context"

type FundSourceRepository interface {
	CreateFundSource(ctx context.Context, orgID string, fundSource *FundSource) error
}

type LedgerPeriodRepository interface {
	// OpenLedgerPeriod loads the given fund sources, passes them to createFn,
	// then stores the new period and one period fund source per fund source.
	// It fails if an unlocked (not reconciled) period already exists.
	OpenLedgerPeriod(
		ctx context.Context,
		orgID string,
		fundSourceUUIDs []FundSourceUUID,
		createFn func(fundSources []*FundSource) (*LedgerPeriod, error),
	) error
	// CloseLedgerPeriod closes the period and sets the closing balance of every
	// fund source statement to the current balance of its fund source, all or
	// nothing.
	CloseLedgerPeriod(
		ctx context.Context,
		orgID string,
		ledgerPeriodUUID LedgerPeriodUUID,
	) error
	// ReconcileFundSourceStatements reconciles the given statements of a closed
	// period: each actual balance must match the statement's closing balance.
	// All statements are reconciled or none is; failures are returned together
	// with one detail per statement.
	ReconcileFundSourceStatements(
		ctx context.Context,
		orgID string,
		ledgerPeriodUUID LedgerPeriodUUID,
		reconciledBy string,
		balances []StatementActualBalance,
	) error
	ReopenLedgerPeriod(
		ctx context.Context,
		orgID string,
		ledgerPeriodUUID LedgerPeriodUUID,
		reason string,
	) error
	// ReconcileLedgerPeriod locks a closed period once every fund source
	// statement is reconciled. The period closing balance becomes the total of
	// the statements' closing balances.
	ReconcileLedgerPeriod(
		ctx context.Context,
		orgID string,
		ledgerPeriodUUID LedgerPeriodUUID,
	) error
	// PostJournalEntries posts many entries of one period at once. It loads the
	// period and the fund sources in a serializable transaction and passes them
	// to postFn, which applies the entries to the fund sources (recording each
	// fund source snapshot) and returns them. The repository then stores the
	// entries and the updated fund source balances, all or nothing. postFn can
	// run more than once (transaction retry), so it must build its entries on
	// every call.
	PostJournalEntries(
		ctx context.Context,
		orgID string,
		ledgerPeriodUUID LedgerPeriodUUID,
		fundSourceUUIDs []FundSourceUUID,
		postFn func(period *LedgerPeriod, fundSources map[FundSourceUUID]*FundSource) ([]*LedgerEntry, error),
	) error
	// VoidJournalEntry voids one entry in a serializable transaction (no row
	// locks; a concurrent change fails the transaction and it is retried). It
	// loads the entry, calls authorizeFn with the entry's fund source (its error
	// aborts the void), loads its period and its fund source, fails with 409
	// `period-not-open` unless the period is open, voids the entry, applies the
	// reversal to the fund source (recording the snapshot), then stores the
	// reversal, the voided entry and the fund source balance, all or nothing.
	VoidJournalEntry(
		ctx context.Context,
		orgID string,
		ledgerEntryUUID LedgerEntryUUID,
		reason, voidedBy string,
		authorizeFn func(ctx context.Context, fundSourceUUID FundSourceUUID) error,
	) error
	// UpdateJournalEntry loads an entry and its period in a serializable
	// transaction and passes them to updateFn, which checks the rules and changes
	// the entry. The repository then checks the entry's category exists and,
	// when the member changed, that the new one exists and is active, and stores
	// the description, category and member. updateFn can run more than once
	// (transaction retry).
	UpdateJournalEntry(
		ctx context.Context,
		orgID string,
		ledgerEntryUUID LedgerEntryUUID,
		updateFn func(ctx context.Context, entry *LedgerEntry, period *LedgerPeriod) error,
	) error
}

// MemberRepository saves members and their groups. Everything is limited to the
// given org: a group or member of another org counts as not found.
type MemberRepository interface {
	// CreateMemberGroups inserts the groups in one transaction.
	CreateMemberGroups(ctx context.Context, orgID string, groups []*MemberGroup) error
	// UpdateMemberGroup changes the fields that are set; 404 when the group does
	// not exist.
	UpdateMemberGroup(ctx context.Context, orgID string, groupUUID MemberGroupUUID, update MemberGroupUpdate) error
	// CreateMembers inserts the members in one transaction; 400 when a group does
	// not exist, with one detail per affected member (EntityID is its index).
	CreateMembers(ctx context.Context, orgID string, members []*Member) error
	// UpdateMember changes the fields that are set; 404 when the member does not
	// exist, 400 when its new group does not.
	UpdateMember(ctx context.Context, orgID string, memberUUID MemberUUID, update MemberUpdate) error
}

// MemberGroupUpdate holds the new values of a group; a nil field is unchanged.
type MemberGroupUpdate struct {
	GroupType   *MemberGroupType
	DisplayName *string
}

// MemberUpdate holds the new values of a member; a nil field is unchanged.
type MemberUpdate struct {
	MemberGroupUUID *MemberGroupUUID
	FullName        *string
	Nickname        *string // empty clears it
	Active          *bool
}
