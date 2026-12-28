//go:build component

package ledgers_test

import (
	"context"
	"testing"
	"time"

	openapi_types "github.com/oapi-codegen/runtime/types"
	common "github.com/quangbach27/golang-common"
	"github.com/shopspring/decimal"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"

	"backend/internal/ledgers/domain"
	ledgersClients "backend/internal/ledgers/ports/http/clients"
	"backend/internal/shared"
	"backend/tests/utils"
)

// Not parallel for the same reason as the period tests: one unlocked period at a time.

func entryInput(direction shared.Direction, amount int64) ledgersClients.LedgerEntryInput {
	return ledgersClients.LedgerEntryInput{
		Amount:      decimal.NewFromInt(amount),
		Direction:   direction,
		Description: "entry",
		OccurredAt:  time.Date(2026, 11, 2, 0, 0, 0, 0, time.UTC),
	}
}

// defaultCategory returns a category named "General", creating it when missing. Entries
// need a category, so postLedgerEntries uses it for entries that have none.
func defaultCategory(t *testing.T, clients *utils.TestClients, token string) domain.CategoryUUID {
	t.Helper()

	find := func() (domain.CategoryUUID, bool) {
		for _, c := range listCategories(t, clients, token) {
			if c.Name == "General" {
				return c.Uuid, true
			}
		}

		return domain.CategoryUUID{}, false
	}

	if id, ok := find(); ok {
		return id
	}

	require.Equal(t, 200, upsertCategories(t, clients, token, ledgersClients.CategoryInput{Name: "General"}).StatusCode())

	id, ok := find()
	require.True(t, ok, "default category was not created")

	return id
}

// postLedgerEntries posts the entries, giving the default category to those without one.
func postLedgerEntries(
	t *testing.T,
	clients *utils.TestClients,
	token string,
	period domain.LedgerPeriodUUID,
	fs domain.FundSourceUUID,
	entries ...ledgersClients.LedgerEntryInput,
) *ledgersClients.PostLedgerEntriesClientResponse {
	t.Helper()

	var fallback domain.CategoryUUID

	filled := make([]ledgersClients.LedgerEntryInput, len(entries))
	for i, e := range entries {
		if e.CategoryUuid.IsZero() {
			if fallback.IsZero() {
				fallback = defaultCategory(t, clients, token)
			}

			e.CategoryUuid = fallback
		}

		filled[i] = e
	}

	return postLedgerEntriesRaw(t, clients, token, period, fs, filled...)
}

// postLedgerEntriesRaw posts the entries as they are.
func postLedgerEntriesRaw(
	t *testing.T,
	clients *utils.TestClients,
	token string,
	period domain.LedgerPeriodUUID,
	fs domain.FundSourceUUID,
	entries ...ledgersClients.LedgerEntryInput,
) *ledgersClients.PostLedgerEntriesClientResponse {
	t.Helper()

	resp, err := clients.Ledgers.PostLedgerEntriesWithResponse(
		context.Background(), period, ledgersClients.PostLedgerEntriesJSONRequestBody{FundSourceUuid: fs, Entries: entries}, utils.AuthEditorFn(token))
	require.NoError(t, err)

	return resp
}

func fundSourceBalance(t *testing.T, clients *utils.TestClients, token string, id domain.FundSourceUUID) decimal.Decimal {
	t.Helper()

	for _, fs := range listFundSources(t, clients, token) {
		if fs.Uuid.String() == id.String() {
			return fs.Balance
		}
	}
	t.Fatalf("fund source %s not listed", id.String())

	return decimal.Zero
}

func openPeriod(t *testing.T, clients *utils.TestClients, token string, fs ...domain.FundSourceUUID) domain.LedgerPeriodUUID {
	t.Helper()

	resp := openLedgerPeriod(t, clients, token, novemberPeriodRequest(time.November, fs...))
	require.Equal(t, 201, resp.StatusCode(), "body: %s", string(resp.Body))

	return resp.JSON201.LedgerPeriodUuid
}

func TestPostLedgerEntries(t *testing.T) {
	t.Run("posts a batch and updates fund source balances", func(t *testing.T) {
		utils.ResetLedgerPeriods(t)
		clients, token := utils.NewTestClients(t), newUserToken()
		_, fs1 := createFundSource(t, clients, token, domain.FundSourceTypeCash)
		_, fs2 := createFundSource(t, clients, token, domain.FundSourceTypeBank)
		period := openPeriod(t, clients, token, fs1, fs2)

		resp := postLedgerEntries(t, clients, token, period, fs1,
			entryInput(shared.DirectionOutflow, 300_000),
			entryInput(shared.DirectionInflow, 50_000),
		)
		require.Equal(t, 201, resp.StatusCode(), "body: %s", string(resp.Body))
		require.NotNil(t, resp.JSON201)
		assert.Len(t, resp.JSON201.LedgerEntryUuids, 2)

		assert.True(t, fundSourceBalance(t, clients, token, fs1).Equal(decimal.NewFromInt(750_000)))
		// The other fund source of the period is untouched.
		assert.True(t, fundSourceBalance(t, clients, token, fs2).Equal(decimal.NewFromInt(1_000_000)))
	})

	t.Run("insufficient balance rejects the whole batch", func(t *testing.T) {
		utils.ResetLedgerPeriods(t)
		clients, token := utils.NewTestClients(t), newUserToken()
		_, fs := createFundSource(t, clients, token, domain.FundSourceTypeCash)
		period := openPeriod(t, clients, token, fs)

		resp := postLedgerEntries(t, clients, token, period, fs,
			entryInput(shared.DirectionInflow, 1_000),
			entryInput(shared.DirectionOutflow, 5_000_000),
		)
		require.Equal(t, 400, resp.StatusCode(), "body: %s", string(resp.Body))
		require.NotNil(t, resp.JSON400)
		assert.Equal(t, "insufficient-balance", resp.JSON400.Slug)

		assert.True(t, fundSourceBalance(t, clients, token, fs).Equal(decimal.NewFromInt(1_000_000)))
	})

	t.Run("rejects invalid entries with the entry index", func(t *testing.T) {
		utils.ResetLedgerPeriods(t)
		clients, token := utils.NewTestClients(t), newUserToken()
		_, fs := createFundSource(t, clients, token, domain.FundSourceTypeCash)
		period := openPeriod(t, clients, token, fs)

		bad := entryInput(shared.DirectionInflow, 0)
		bad.Description = " "
		resp := postLedgerEntries(t, clients, token, period, fs, entryInput(shared.DirectionInflow, 1), bad)
		require.Equal(t, 400, resp.StatusCode(), "body: %s", string(resp.Body))
		require.NotNil(t, resp.JSON400)
		assert.ElementsMatch(t, []string{"amount-must-be-positive", "description-required"}, errorSlugs(resp.JSON400))
		for _, d := range *resp.JSON400.Details {
			require.NotNil(t, d.EntityId)
			assert.Equal(t, "1", *d.EntityId)
		}
	})

	t.Run("rejects an empty list", func(t *testing.T) {
		utils.ResetLedgerPeriods(t)
		clients, token := utils.NewTestClients(t), newUserToken()
		_, fs := createFundSource(t, clients, token, domain.FundSourceTypeCash)
		period := openPeriod(t, clients, token, fs)

		resp := postLedgerEntries(t, clients, token, period, fs)
		require.Equal(t, 400, resp.StatusCode(), "body: %s", string(resp.Body))
		assert.Equal(t, "entries-required", resp.JSON400.Slug)
	})

	t.Run("fund source outside the period statements is rejected", func(t *testing.T) {
		utils.ResetLedgerPeriods(t)
		clients, token := utils.NewTestClients(t), newUserToken()
		_, inPeriod := createFundSource(t, clients, token, domain.FundSourceTypeCash)
		_, outside := createFundSource(t, clients, token, domain.FundSourceTypeBank)
		period := openPeriod(t, clients, token, inPeriod)

		resp := postLedgerEntries(t, clients, token, period, outside, entryInput(shared.DirectionInflow, 1_000))
		require.Equal(t, 400, resp.StatusCode(), "body: %s", string(resp.Body))
		require.NotNil(t, resp.JSON400)
		assert.Equal(t, "fund-source-not-in-period", resp.JSON400.Slug)

		assert.True(t, fundSourceBalance(t, clients, token, outside).Equal(decimal.NewFromInt(1_000_000)))
	})

	t.Run("rejects a missing fund source", func(t *testing.T) {
		utils.ResetLedgerPeriods(t)
		clients, token := utils.NewTestClients(t), newUserToken()
		_, fs := createFundSource(t, clients, token, domain.FundSourceTypeCash)
		period := openPeriod(t, clients, token, fs)

		resp := postLedgerEntries(t, clients, token, period, domain.FundSourceUUID{}, entryInput(shared.DirectionInflow, 1))
		require.Equal(t, 400, resp.StatusCode(), "body: %s", string(resp.Body))
		assert.Equal(t, "fund-source-required", resp.JSON400.Slug)
	})

	t.Run("unknown period is not found", func(t *testing.T) {
		utils.ResetLedgerPeriods(t)
		clients, token := utils.NewTestClients(t), newUserToken()
		_, fs := createFundSource(t, clients, token, domain.FundSourceTypeCash)

		resp := postLedgerEntries(t, clients, token, domain.LedgerPeriodUUID{UUID: common.NewUUIDv7()}, fs, entryInput(shared.DirectionInflow, 1))
		require.Equal(t, 404, resp.StatusCode(), "body: %s", string(resp.Body))
		assert.Equal(t, "ledger-period-not-found", resp.JSON404.Slug)
	})

	t.Run("closed period conflicts", func(t *testing.T) {
		utils.ResetLedgerPeriods(t)
		clients, token := utils.NewTestClients(t), newUserToken()
		_, fs := createFundSource(t, clients, token, domain.FundSourceTypeCash)
		period := openPeriod(t, clients, token, fs)

		closeResp := closeLedgerPeriod(t, clients, token, period)
		require.Equal(t, 204, closeResp.StatusCode(), "body: %s", string(closeResp.Body))

		resp := postLedgerEntries(t, clients, token, period, fs, entryInput(shared.DirectionInflow, 1))
		require.Equal(t, 409, resp.StatusCode(), "body: %s", string(resp.Body))
		assert.Equal(t, "period-not-open", resp.JSON409.Slug)
	})
}

func voidLedgerEntry(
	t *testing.T,
	clients *utils.TestClients,
	token string,
	entry openapi_types.UUID,
	reason string,
) *ledgersClients.VoidLedgerEntryClientResponse {
	t.Helper()

	resp, err := clients.Ledgers.VoidLedgerEntryWithResponse(
		context.Background(), entry, ledgersClients.VoidLedgerEntryJSONRequestBody{Reason: reason}, utils.AuthEditorFn(token))
	require.NoError(t, err)

	return resp
}

func TestVoidLedgerEntry(t *testing.T) {
	setup := func(t *testing.T) (*utils.TestClients, string, domain.LedgerPeriodUUID, domain.FundSourceUUID, openapi_types.UUID) {
		t.Helper()

		utils.ResetLedgerPeriods(t)
		clients, token := utils.NewTestClients(t), newUserToken()
		_, fs := createFundSource(t, clients, token, domain.FundSourceTypeCash)
		period := openPeriod(t, clients, token, fs)

		resp := postLedgerEntries(t, clients, token, period, fs, entryInput(shared.DirectionOutflow, 300_000))
		require.Equal(t, 201, resp.StatusCode(), "body: %s", string(resp.Body))

		return clients, token, period, fs, openapi_types.UUID(resp.JSON201.LedgerEntryUuids[0].UUID)
	}

	t.Run("voids the entry, adds a reversal and restores the balance", func(t *testing.T) {
		clients, token, _, fs, entry := setup(t)

		resp := voidLedgerEntry(t, clients, token, entry, "wrong amount")
		require.Equal(t, 204, resp.StatusCode(), "body: %s", string(resp.Body))

		assert.True(t, fundSourceBalance(t, clients, token, fs).Equal(decimal.NewFromInt(1_000_000)))

		got, err := clients.Ledgers.GetLedgerEntryWithResponse(context.Background(), entry, utils.AuthEditorFn(token))
		require.NoError(t, err)
		require.NotNil(t, got.JSON200)
		assert.Equal(t, "voided", got.JSON200.Entry.Status.String())
		assert.NotNil(t, got.JSON200.Entry.ReversedByEntryUuid)
	})

	t.Run("voiding twice is rejected", func(t *testing.T) {
		clients, token, _, _, entry := setup(t)

		require.Equal(t, 204, voidLedgerEntry(t, clients, token, entry, "dup").StatusCode())

		resp := voidLedgerEntry(t, clients, token, entry, "again")
		require.Equal(t, 400, resp.StatusCode(), "body: %s", string(resp.Body))
		assert.Equal(t, "ledger-entry-already-voided", resp.JSON400.Slug)
	})

	t.Run("a blank reason is rejected", func(t *testing.T) {
		clients, token, _, _, entry := setup(t)

		resp := voidLedgerEntry(t, clients, token, entry, "  ")
		require.Equal(t, 400, resp.StatusCode(), "body: %s", string(resp.Body))
	})

	t.Run("a closed period rejects the void", func(t *testing.T) {
		clients, token, period, fs, entry := setup(t)

		require.Equal(t, 204, closeLedgerPeriod(t, clients, token, period).StatusCode())

		resp := voidLedgerEntry(t, clients, token, entry, "late")
		require.Equal(t, 409, resp.StatusCode(), "body: %s", string(resp.Body))
		assert.Equal(t, "period-not-open", resp.JSON409.Slug)
		assert.True(t, fundSourceBalance(t, clients, token, fs).Equal(decimal.NewFromInt(700_000)))
	})

	t.Run("an unknown entry is not found", func(t *testing.T) {
		clients, token, _, _, _ := setup(t)

		resp := voidLedgerEntry(t, clients, token, openapi_types.UUID(common.NewUUIDv7()), "x")
		require.Equal(t, 404, resp.StatusCode(), "body: %s", string(resp.Body))
	})
}

func updateLedgerEntry(
	t *testing.T,
	clients *utils.TestClients,
	token string,
	entry openapi_types.UUID,
	description string,
	category domain.CategoryUUID,
) *ledgersClients.UpdateLedgerEntryClientResponse {
	t.Helper()

	resp, err := clients.Ledgers.UpdateLedgerEntryWithResponse(context.Background(), entry,
		ledgersClients.UpdateLedgerEntryJSONRequestBody{Description: description, CategoryUuid: category},
		utils.AuthEditorFn(token))
	require.NoError(t, err)

	return resp
}

// foodLunchCategory returns the "Food" category and its "Lunch" tag, creating them when missing.
func foodLunchCategory(t *testing.T, clients *utils.TestClients, token string) (domain.CategoryUUID, domain.CategoryUUID) {
	t.Helper()

	find := func() (domain.CategoryUUID, domain.CategoryUUID, bool) {
		for _, c := range listCategories(t, clients, token) {
			if c.Name != "Food" {
				continue
			}
			for _, sub := range c.SubCategories {
				if sub.Name == "Lunch" {
					return c.Uuid, sub.Uuid, true
				}
			}
		}

		return domain.CategoryUUID{}, domain.CategoryUUID{}, false
	}

	if category, tag, ok := find(); ok {
		return category, tag
	}

	resp := upsertCategories(t, clients, token, ledgersClients.CategoryInput{
		Name:          "Food",
		SubCategories: &[]ledgersClients.SubCategoryInput{{Name: "Lunch"}},
	})
	require.Equal(t, 200, resp.StatusCode(), "body: %s", string(resp.Body))

	category, tag, ok := find()
	require.True(t, ok, "food/lunch category was not created")

	return category, tag
}

func TestUpdateLedgerEntry(t *testing.T) {
	setup := func(t *testing.T) (*utils.TestClients, string, domain.LedgerPeriodUUID, domain.FundSourceUUID, openapi_types.UUID) {
		t.Helper()

		utils.ResetLedgerPeriods(t)
		clients, token := utils.NewTestClients(t), newUserToken()
		_, fs := createFundSource(t, clients, token, domain.FundSourceTypeCash)
		period := openPeriod(t, clients, token, fs)

		resp := postLedgerEntries(t, clients, token, period, fs, entryInput(shared.DirectionOutflow, 300_000))
		require.Equal(t, 201, resp.StatusCode(), "body: %s", string(resp.Body))

		return clients, token, period, fs, openapi_types.UUID(resp.JSON201.LedgerEntryUuids[0].UUID)
	}

	t.Run("changes the description and category, not the balance", func(t *testing.T) {
		clients, token, _, fs, entry := setup(t)
		category, tag := foodLunchCategory(t, clients, token)

		resp := updateLedgerEntry(t, clients, token, entry, "  lunch with team  ", tag)
		require.Equal(t, 204, resp.StatusCode(), "body: %s", string(resp.Body))

		got, err := clients.Ledgers.GetLedgerEntryWithResponse(context.Background(), entry, utils.AuthEditorFn(token))
		require.NoError(t, err)
		require.NotNil(t, got.JSON200)
		assert.Equal(t, "lunch with team", got.JSON200.Entry.Description)
		require.NotNil(t, got.JSON200.Entry.Category)
		require.NotNil(t, got.JSON200.Entry.Tag)
		assert.Equal(t, category.String(), got.JSON200.Entry.Category.Uuid.String())
		assert.Equal(t, tag.String(), got.JSON200.Entry.Tag.Uuid.String())
		assert.True(t, decimal.NewFromInt(300_000).Equal(got.JSON200.Entry.Amount))
		assert.True(t, fundSourceBalance(t, clients, token, fs).Equal(decimal.NewFromInt(700_000)))
	})

	t.Run("a blank description is rejected", func(t *testing.T) {
		clients, token, _, _, entry := setup(t)

		resp := updateLedgerEntry(t, clients, token, entry, "  ", defaultCategory(t, clients, token))
		require.Equal(t, 400, resp.StatusCode(), "body: %s", string(resp.Body))
		assert.Equal(t, "invalid-ledger-entry-edit", resp.JSON400.Slug)
	})

	t.Run("an unknown category is rejected", func(t *testing.T) {
		clients, token, _, _, entry := setup(t)

		resp := updateLedgerEntry(t, clients, token, entry, "x", domain.CategoryUUID{UUID: common.NewUUIDv7()})
		require.Equal(t, 400, resp.StatusCode(), "body: %s", string(resp.Body))
		assert.Equal(t, "category-not-found", resp.JSON400.Slug)
	})

	t.Run("a voided entry is rejected", func(t *testing.T) {
		clients, token, _, _, entry := setup(t)
		require.Equal(t, 204, voidLedgerEntry(t, clients, token, entry, "wrong").StatusCode())

		resp := updateLedgerEntry(t, clients, token, entry, "x", defaultCategory(t, clients, token))
		require.Equal(t, 400, resp.StatusCode(), "body: %s", string(resp.Body))
		assert.Equal(t, "ledger-entry-already-voided", resp.JSON400.Slug)
	})

	t.Run("a closed period rejects the edit", func(t *testing.T) {
		clients, token, period, _, entry := setup(t)
		require.Equal(t, 204, closeLedgerPeriod(t, clients, token, period).StatusCode())

		resp := updateLedgerEntry(t, clients, token, entry, "late", defaultCategory(t, clients, token))
		require.Equal(t, 409, resp.StatusCode(), "body: %s", string(resp.Body))
		assert.Equal(t, "period-not-open", resp.JSON409.Slug)
	})

	t.Run("an unknown entry is not found", func(t *testing.T) {
		clients, token, _, _, _ := setup(t)

		resp := updateLedgerEntry(t, clients, token, openapi_types.UUID(common.NewUUIDv7()), "x", defaultCategory(t, clients, token))
		require.Equal(t, 404, resp.StatusCode(), "body: %s", string(resp.Body))
	})
}

func TestListLedgerEntriesOrder(t *testing.T) {
	t.Run("same occurred_at lists the last posted entry first", func(t *testing.T) {
		utils.ResetLedgerPeriods(t)
		clients, token := utils.NewTestClients(t), newUserToken()
		_, fs := createFundSource(t, clients, token, domain.FundSourceTypeCash)
		period := openPeriod(t, clients, token, fs)

		// every entry has the same occurred_at, so only created_at can tell them apart
		resp := postLedgerEntries(t, clients, token, period, fs,
			entryInput(shared.DirectionInflow, 1_000),
			entryInput(shared.DirectionInflow, 2_000),
			entryInput(shared.DirectionInflow, 3_000),
		)
		require.Equal(t, 201, resp.StatusCode(), "body: %s", string(resp.Body))
		posted := resp.JSON201.LedgerEntryUuids
		require.Len(t, posted, 3)

		list, err := clients.Ledgers.ListLedgerEntriesWithResponse(context.Background(),
			&ledgersClients.ListLedgerEntriesParams{}, utils.AuthEditorFn(token))
		require.NoError(t, err)
		require.Equal(t, 200, list.StatusCode(), "body: %s", string(list.Body))
		require.Len(t, list.JSON200.Items, 3)

		for i, item := range list.JSON200.Items {
			assert.Equal(t, posted[len(posted)-1-i].UUID.String(), item.Uuid.String())
		}
	})
}

func TestLedgerEntryMember(t *testing.T) {
	ctx := context.Background()

	utils.ResetLedgerPeriods(t)
	clients, token := utils.NewTestClients(t), newUserToken()
	auth := utils.AuthEditorFn(token)
	_, fs := createFundSource(t, clients, token, domain.FundSourceTypeCash)
	period := openPeriod(t, clients, token, fs)

	group := createMemberGroup(t, clients, token, "Campus")
	created := createMembers(t, clients, token,
		ledgersClients.MemberInput{MemberGroupUuid: group, FullName: "Nguyễn An"},
		ledgersClients.MemberInput{MemberGroupUuid: group, FullName: "Trần Bình"})
	require.Equal(t, 201, created.StatusCode(), "body: %s", string(created.Body))
	an, binh := created.JSON201.MemberUuids[0], created.JSON201.MemberUuids[1]

	member, err := clients.Ledgers.GetMemberWithResponse(ctx, an, auth)
	require.NoError(t, err)
	require.NotNil(t, member.JSON200, "body: %s", string(member.Body))
	assert.Equal(t, "Nguyễn An", member.JSON200.Member.FullName)

	unknown, err := clients.Ledgers.GetMemberWithResponse(ctx, domain.MemberUUID{UUID: common.NewUUIDv7()}, auth)
	require.NoError(t, err)
	require.Equal(t, 404, unknown.StatusCode())
	assert.Equal(t, "member-not-found", unknown.JSON404.Slug)

	assigned := entryInput(shared.DirectionOutflow, 100_000)
	assigned.MemberUuid = &an
	posted := postLedgerEntries(t, clients, token, period, fs, assigned, entryInput(shared.DirectionOutflow, 100_000))
	require.Equal(t, 201, posted.StatusCode(), "body: %s", string(posted.Body))
	entry := posted.JSON201.LedgerEntryUuids[0]

	listOf := func(id domain.MemberUUID) []ledgersClients.LedgerEntryListItem {
		resp, err := clients.Ledgers.ListLedgerEntriesWithResponse(ctx, &ledgersClients.ListLedgerEntriesParams{MemberUuid: &id}, auth)
		require.NoError(t, err)
		require.NotNil(t, resp.JSON200, "body: %s", string(resp.Body))

		return resp.JSON200.Items
	}
	items := listOf(an)
	require.Len(t, items, 1)
	require.NotNil(t, items[0].Member)
	assert.Equal(t, "Nguyễn An", items[0].Member.FullName)

	edit := func(id *domain.MemberUUID) *ledgersClients.UpdateLedgerEntryClientResponse {
		resp, err := clients.Ledgers.UpdateLedgerEntryWithResponse(ctx, openapi_types.UUID(entry.UUID),
			ledgersClients.UpdateLedgerEntryJSONRequestBody{
				Description: "x", CategoryUuid: defaultCategory(t, clients, token), MemberUuid: id,
			}, auth)
		require.NoError(t, err)

		return resp
	}
	require.Equal(t, 204, edit(&binh).StatusCode())
	assert.Empty(t, listOf(an))
	assert.Len(t, listOf(binh), 1)

	require.Equal(t, 204, edit(nil).StatusCode())
	assert.Empty(t, listOf(binh))

	status, _, body := setMemberActive(t, clients, an, false, auth)
	require.Equal(t, 204, status, "body: %s", string(body))
	rejected := postLedgerEntries(t, clients, token, period, fs, entryInput(shared.DirectionOutflow, 1), assigned)
	require.Equal(t, 400, rejected.StatusCode(), "body: %s", string(rejected.Body))
	assert.Equal(t, "member-inactive", rejected.JSON400.Slug)
	assert.True(t, fundSourceBalance(t, clients, token, fs).Equal(decimal.NewFromInt(800_000)))
}
