package domain_test

import (
	"testing"
	"time"

	common "github.com/quangbach27/golang-common"
	"github.com/shopspring/decimal"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"

	"backend/internal/ledgers/domain"
	"backend/internal/shared"
)

func newEntry(t *testing.T) *domain.LedgerEntry {
	t.Helper()

	fs := newFundSource(t, 100)
	period := newPeriodUUID()
	cat := newID()
	e, err := domain.NewLedgerEntry(
		period, fs.UUID(), decimal.NewFromInt(50), shared.DirectionOutflow,
		"  lunch  ", time.Now().Add(-time.Hour), cat, nil, "  user-1  ",
	)
	require.NoError(t, err)

	return e
}

func TestNewLedgerEntry(t *testing.T) {
	t.Parallel()

	t.Run("success", func(t *testing.T) {
		t.Parallel()
		e := newEntry(t)

		assert.False(t, e.UUID().IsZero())
		assert.False(t, e.LedgerPeriodUUID().IsZero())
		assert.Equal(t, "lunch", e.Description())
		assert.True(t, e.Status().Equal(domain.EntryStatusPosted.Enum))
		assert.True(t, e.Kind().Equal(domain.EntryKindNormal.Enum))
		assert.False(t, e.IsVoided())
		assert.False(t, e.IsReversed())
		assert.Nil(t, e.ReversedByEntryID())
		assert.Nil(t, e.VoidedReason())
	})

	t.Run("invalid inputs", func(t *testing.T) {
		t.Parallel()
		_, err := domain.NewLedgerEntry(
			domain.LedgerPeriodUUID{}, domain.FundSourceUUID{}, decimal.Zero, shared.Direction{},
			"  ", time.Time{}, domain.CategoryUUID{}, nil, "  ",
		)
		require.Error(t, err)
	})

	t.Run("category is required", func(t *testing.T) {
		t.Parallel()
		fs := newFundSource(t, 100)
		_, err := domain.NewLedgerEntry(
			newPeriodUUID(), fs.UUID(), decimal.NewFromInt(1), shared.DirectionInflow,
			"lunch", time.Now().Add(-time.Hour), domain.CategoryUUID{}, nil, "user-1",
		)
		var cerr common.Error
		require.ErrorAs(t, err, &cerr)
		require.Len(t, cerr.Details, 1)
		assert.Equal(t, "category-required", cerr.Details[0].ErrorSlug)
	})

	t.Run("created by is required", func(t *testing.T) {
		t.Parallel()
		fs := newFundSource(t, 100)
		_, err := domain.NewLedgerEntry(
			newPeriodUUID(), fs.UUID(), decimal.NewFromInt(1), shared.DirectionInflow,
			"lunch", time.Now().Add(-time.Hour), newID(), nil, " ",
		)
		require.Error(t, err)
		var cerr common.Error
		require.ErrorAs(t, err, &cerr)
		require.Len(t, cerr.Details, 1)
		assert.Equal(t, "created-by-required", cerr.Details[0].ErrorSlug)
	})
}

func TestLedgerEntry_IsInflowOutflow(t *testing.T) {
	t.Parallel()

	e := newEntry(t) // outflow
	assert.True(t, e.IsOutflow())
	assert.False(t, e.IsInflow())

	reversal, err := e.Void("mistake", "user-1")
	require.NoError(t, err)
	assert.True(t, reversal.IsInflow())
	assert.False(t, reversal.IsOutflow())
}

func TestLedgerEntry_Void(t *testing.T) {
	t.Parallel()

	t.Run("success", func(t *testing.T) {
		t.Parallel()
		e := newEntry(t)

		rev, err := e.Void(" wrong amount ", "user-1")
		require.NoError(t, err)

		assert.True(t, e.IsVoided())
		assert.True(t, e.IsReversed())
		assert.Equal(t, "wrong amount", *e.VoidedReason())
		assert.Equal(t, "user-1", *e.VoidedBy())
		assert.NotNil(t, e.VoidedAt())
		assert.Equal(t, rev.UUID(), *e.ReversedByEntryID())

		assert.True(t, rev.IsReversal())
		assert.Equal(t, "user-1", rev.CreatedBy())
		assert.False(t, rev.IsVoided())
		require.NotNil(t, e.ReversedByEntryID())
		assert.Equal(t, rev.UUID(), *e.ReversedByEntryID())
		assert.Equal(t, e.LedgerPeriodUUID(), rev.LedgerPeriodUUID())
		assert.Equal(t, e.FundSourceUUID(), rev.FundSourceUUID())
		assert.True(t, e.Amount().Equal(rev.Amount()))
		assert.True(t, rev.Direction().Equal(shared.DirectionInflow.Enum))
		assert.Equal(t, e.CategoryUUID(), rev.CategoryUUID())
	})

	t.Run("errors leave entry unchanged", func(t *testing.T) {
		t.Parallel()
		e := newEntry(t)

		rev, err := e.Void(" ", "")
		require.Error(t, err)
		assert.Nil(t, rev)
		assert.False(t, e.IsVoided())
		assert.Nil(t, e.ReversedByEntryID())
	})

	t.Run("cannot void twice", func(t *testing.T) {
		t.Parallel()
		e := newEntry(t)
		_, err := e.Void("r", "u")
		require.NoError(t, err)

		_, err = e.Void("r", "u")
		require.Error(t, err)
	})

	t.Run("cannot void a reversal", func(t *testing.T) {
		t.Parallel()
		e := newEntry(t)
		rev, err := e.Void("r", "u")
		require.NoError(t, err)

		_, err = rev.Void("r", "u")
		require.Error(t, err)
		assert.False(t, rev.IsVoided())
	})
}

func newPeriodUUID() domain.LedgerPeriodUUID {
	return domain.LedgerPeriodUUID{UUID: common.NewUUIDv7()}
}

func TestLedgerEntry_RecordFundSourceSnapshot(t *testing.T) {
	t.Parallel()

	t.Run("records the snapshot once", func(t *testing.T) {
		t.Parallel()
		e := newEntry(t)
		assert.False(t, e.HasFundSourceSnapshot())

		snap := domain.FundSourceSnapshot{
			FundSourceUUID: e.FundSourceUUID(),
			Balance:        decimal.NewFromInt(100),
			BalanceAfter:   decimal.NewFromInt(50),
		}
		require.NoError(t, e.RecordFundSourceSnapshot(snap))

		assert.True(t, e.HasFundSourceSnapshot())
		assert.True(t, e.FundSourceBalanceBefore().Equal(decimal.NewFromInt(100)))
		assert.True(t, e.FundSourceBalanceAfter().Equal(decimal.NewFromInt(50)))

		err := e.RecordFundSourceSnapshot(snap)
		require.Error(t, err)
		assert.Contains(t, err.Error(), "fund-source-snapshot-already-recorded")
	})

	t.Run("rejects a snapshot of another fund source", func(t *testing.T) {
		t.Parallel()
		e := newEntry(t)
		other := newFundSource(t, 100)

		err := e.RecordFundSourceSnapshot(domain.FundSourceSnapshot{
			FundSourceUUID: other.UUID(),
			Balance:        decimal.NewFromInt(100),
			BalanceAfter:   decimal.NewFromInt(50),
		})
		require.Error(t, err)
		assert.Contains(t, err.Error(), "snapshot-fund-source-mismatch")
		assert.False(t, e.HasFundSourceSnapshot())
	})

	t.Run("works with the snapshot returned by Withdraw", func(t *testing.T) {
		t.Parallel()
		fs := newFundSource(t, 100)
		period := newPeriodUUID()

		e, err := domain.NewLedgerEntry(
			period, fs.UUID(), decimal.NewFromInt(30), shared.DirectionOutflow,
			"lunch", time.Now().Add(-time.Hour), newID(), nil, "user-1",
		)
		require.NoError(t, err)

		snap, err := fs.Withdraw(e.Amount())
		require.NoError(t, err)
		require.NoError(t, e.RecordFundSourceSnapshot(snap))

		assert.True(t, e.FundSourceBalanceBefore().Equal(decimal.NewFromInt(100)))
		assert.True(t, e.FundSourceBalanceAfter().Equal(decimal.NewFromInt(70)))
	})
}

func TestLedgerEntry_Edit(t *testing.T) {
	t.Parallel()

	t.Run("success", func(t *testing.T) {
		t.Parallel()
		e := newEntry(t)
		amount, direction, occurredAt := e.Amount(), e.Direction(), e.OccurredAt()
		cat := newID()

		require.NoError(t, e.Edit("  dinner  ", cat, nil))

		assert.Equal(t, "dinner", e.Description())
		assert.Equal(t, cat, e.CategoryUUID())
		assert.True(t, amount.Equal(e.Amount()))
		assert.True(t, direction.Equal(e.Direction().Enum))
		assert.Equal(t, occurredAt, e.OccurredAt())
	})

	t.Run("invalid inputs leave entry unchanged", func(t *testing.T) {
		t.Parallel()
		e := newEntry(t)
		cat := e.CategoryUUID()

		err := e.Edit("  ", domain.CategoryUUID{}, nil)
		require.Error(t, err)
		assert.ElementsMatch(t, []string{"description-required", "category-required"}, slugs(t, err))
		assert.Equal(t, "lunch", e.Description())
		assert.Equal(t, cat, e.CategoryUUID())
	})

	t.Run("voided entry cannot be edited", func(t *testing.T) {
		t.Parallel()
		e := newEntry(t)
		_, err := e.Void("r", "u")
		require.NoError(t, err)

		err = e.Edit("dinner", newID(), nil)
		require.Error(t, err)
		assert.Equal(t, "lunch", e.Description())
	})

	t.Run("reversal cannot be edited", func(t *testing.T) {
		t.Parallel()
		e := newEntry(t)
		rev, err := e.Void("r", "u")
		require.NoError(t, err)

		desc := rev.Description()
		err = rev.Edit("dinner", newID(), nil)
		require.Error(t, err)
		assert.Equal(t, desc, rev.Description())
	})
}

func TestLedgerEntry_Member(t *testing.T) {
	t.Parallel()

	newMemberUUID := func() *domain.MemberUUID { return &domain.MemberUUID{UUID: common.NewUUIDv7()} }
	create := func(member *domain.MemberUUID) (*domain.LedgerEntry, error) {
		return domain.NewLedgerEntry(
			newPeriodUUID(), newFundSource(t, 100).UUID(), decimal.NewFromInt(1), shared.DirectionInflow,
			"lunch", time.Now().Add(-time.Hour), newID(), member, "user-1",
		)
	}

	t.Run("is optional", func(t *testing.T) {
		t.Parallel()
		e, err := create(nil)
		require.NoError(t, err)
		assert.Nil(t, e.MemberUUID())
	})

	t.Run("an empty uuid is rejected", func(t *testing.T) {
		t.Parallel()
		_, err := create(&domain.MemberUUID{})
		assert.Equal(t, []string{"member-required"}, slugs(t, err))

		member := newMemberUUID()
		e, err := create(member)
		require.NoError(t, err)
		assert.Equal(t, []string{"member-required"}, slugs(t, e.Edit("dinner", newID(), &domain.MemberUUID{})))
		assert.Equal(t, member, e.MemberUUID())
	})

	t.Run("edit sets, changes and removes it", func(t *testing.T) {
		t.Parallel()
		e, err := create(nil)
		require.NoError(t, err)

		for _, member := range []*domain.MemberUUID{newMemberUUID(), newMemberUUID(), nil} {
			require.NoError(t, e.Edit("dinner", newID(), member))
			assert.Equal(t, member, e.MemberUUID())
		}
	})

	t.Run("void copies it to the reversal", func(t *testing.T) {
		t.Parallel()
		member := newMemberUUID()
		e, err := create(member)
		require.NoError(t, err)

		reversal, err := e.Void("typo", "user-1")
		require.NoError(t, err)
		assert.Equal(t, member, reversal.MemberUUID())
	})
}
