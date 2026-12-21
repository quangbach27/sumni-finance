//go:build component

package ledgers_test

import (
	"context"
	"testing"

	common "github.com/quangbach27/golang-common"
	openapi_types "github.com/oapi-codegen/runtime/types"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"

	authzClients "backend/internal/authorization/ports/http/clients"
	"backend/internal/ledgers/domain"
	ledgersClients "backend/internal/ledgers/ports/http/clients"
	"backend/internal/shared"
	"backend/tests/utils"
)

// An accountant granted ledger_entry create+update scoped to one fund source can post,
// edit and void entries of that fund source only, until the grant is revoked.
func TestFundSourceAccountantGrant(t *testing.T) {
	utils.ResetLedgerPeriods(t)

	clients := utils.NewTestClients(t)
	orgID := "org-" + common.NewUUIDv7().String()
	accountantID := "accountant-" + common.NewUUIDv7().String()
	admin := newOrgRoleToken(orgID, shared.RoleOfficeAdmin)
	accountant := utils.NewOrgSession(accountantID, orgID, shared.RoleOfficeAccountant.String())

	_, granted := createFundSource(t, clients, admin, domain.FundSourceTypeCash)
	_, other := createFundSource(t, clients, admin, domain.FundSourceTypeBank)
	period := openPeriod(t, clients, admin, granted, other)
	// Entries need a category; the admin creates it so the accountant can find it.
	defaultCategory(t, clients, admin)

	scope, err := shared.NewResourceScope(shared.ResourceFundSource, granted.String())
	require.NoError(t, err)

	grant, err := clients.Authorization.GrantAccessWithResponse(context.Background(), authzClients.GrantAccessJSONRequestBody{
		UserId:   accountantID,
		Resource: shared.ResourceLedgerEntry,
		Actions:  []authzClients.Action{shared.ActionCreate, shared.ActionUpdate},
		Scope:    &scope,
	}, utils.AuthEditorFn(admin))
	require.NoError(t, err)
	require.Equal(t, 201, grant.StatusCode(), "body: %s", string(grant.Body))

	firstEntry := func(resp *ledgersClients.PostLedgerEntriesClientResponse) openapi_types.UUID {
		t.Helper()
		require.Equal(t, 201, resp.StatusCode(), "body: %s", string(resp.Body))

		return openapi_types.UUID(resp.JSON201.LedgerEntryUuids[0].UUID)
	}

	t.Run("posts, edits and voids on the granted fund source", func(t *testing.T) {
		resp := postLedgerEntries(t, clients, accountant, period, granted, entryInput(shared.DirectionOutflow, 100_000))
		entry := firstEntry(resp)

		edit := updateLedgerEntry(t, clients, accountant, entry, "edited", defaultCategory(t, clients, admin))
		assert.Equal(t, 204, edit.StatusCode(), "body: %s", string(edit.Body))

		void := voidLedgerEntry(t, clients, accountant, entry, "wrong amount")
		assert.Equal(t, 204, void.StatusCode(), "body: %s", string(void.Body))
	})

	t.Run("cannot post, edit or void on another fund source", func(t *testing.T) {
		resp := postLedgerEntries(t, clients, accountant, period, other, entryInput(shared.DirectionOutflow, 100_000))
		assert.Equal(t, 403, resp.StatusCode(), "body: %s", string(resp.Body))

		byAdmin := postLedgerEntries(t, clients, admin, period, other, entryInput(shared.DirectionOutflow, 100_000))
		entry := firstEntry(byAdmin)

		edit := updateLedgerEntry(t, clients, accountant, entry, "not mine", defaultCategory(t, clients, admin))
		assert.Equal(t, 403, edit.StatusCode(), "body: %s", string(edit.Body))

		void := voidLedgerEntry(t, clients, accountant, entry, "not mine")
		assert.Equal(t, 403, void.StatusCode(), "body: %s", string(void.Body))
		assert.True(t, fundSourceBalance(t, clients, admin, other).LessThan(fundSourceBalance(t, clients, admin, granted)),
			"the forbidden void must not restore the balance")
	})

	t.Run("revoking the grant removes the access and keeps posted entries", func(t *testing.T) {
		resp := postLedgerEntries(t, clients, accountant, period, granted, entryInput(shared.DirectionOutflow, 50_000))
		entry := firstEntry(resp)

		revoke, err := clients.Authorization.RevokeAccessWithResponse(context.Background(), grant.JSON201.Uuid, utils.AuthEditorFn(admin))
		require.NoError(t, err)
		require.Equal(t, 204, revoke.StatusCode(), "body: %s", string(revoke.Body))

		post := postLedgerEntries(t, clients, accountant, period, granted, entryInput(shared.DirectionOutflow, 1))
		assert.Equal(t, 403, post.StatusCode(), "body: %s", string(post.Body))

		void := voidLedgerEntry(t, clients, accountant, entry, "too late")
		assert.Equal(t, 403, void.StatusCode(), "body: %s", string(void.Body))

		got, err := clients.Ledgers.GetLedgerEntryWithResponse(context.Background(), entry, utils.AuthEditorFn(admin))
		require.NoError(t, err)
		require.NotNil(t, got.JSON200)
		assert.Equal(t, "posted", got.JSON200.Entry.Status.String())
	})
}
