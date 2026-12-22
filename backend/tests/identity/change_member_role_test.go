//go:build component

package identity_test

import (
	"context"
	"net/http"
	"testing"

	common "github.com/quangbach27/golang-common"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"

	authzClients "backend/internal/authorization/ports/http/clients"
	identityClients "backend/internal/identity/ports/http/clients"
	"backend/internal/shared"
	apputils "backend/internal/utils"
	"backend/tests/utils"
)

func changeRole(
	t *testing.T,
	clients *utils.TestClients,
	token, userID string,
	role shared.Role,
) *identityClients.ChangeOrganizationMemberRoleClientResponse {
	t.Helper()

	resp, err := clients.Identity.ChangeOrganizationMemberRoleWithResponse(
		context.Background(), userID,
		identityClients.ChangeOrganizationMemberRoleJSONRequestBody{Role: role},
		utils.AuthEditorFn(token),
	)
	require.NoError(t, err)

	return resp
}

func grantEntryAccess(t *testing.T, clients *utils.TestClients, token, userID, fundSourceID string) {
	t.Helper()

	scope, err := shared.NewResourceScope(shared.ResourceFundSource, fundSourceID)
	require.NoError(t, err)

	resp, err := clients.Authorization.GrantAccessWithResponse(context.Background(), authzClients.GrantAccessJSONRequestBody{
		UserId:   userID,
		Resource: shared.ResourceLedgerEntry,
		Actions:  []authzClients.Action{shared.ActionCreate},
		Scope:    &scope,
	}, utils.AuthEditorFn(token))
	require.NoError(t, err)
	require.Equal(t, http.StatusCreated, resp.StatusCode(), "body: %s", string(resp.Body))
}

func grantsOf(t *testing.T, clients *utils.TestClients, token, userID string) []authzClients.AccessGrant {
	t.Helper()

	resp, err := clients.Authorization.ListAccessGrantsWithResponse(context.Background(),
		&authzClients.ListAccessGrantsParams{UserId: apputils.Ptr(userID)}, utils.AuthEditorFn(token))
	require.NoError(t, err)
	require.Equal(t, http.StatusOK, resp.StatusCode(), "body: %s", string(resp.Body))

	return resp.JSON200.Items
}

func TestChangeOrganizationMemberRole(t *testing.T) {
	clients := utils.NewTestClients(t)

	newOrg := func(t *testing.T) (org, admin string) {
		t.Helper()

		org = "org-" + common.NewUUIDv7().String()
		utils.OrganizationsReadModel.SetMembers(org,
			member("admin-1", shared.RoleOfficeAdmin),
			member("accountant-1", shared.RoleOfficeAccountant),
			member("viewer-1", shared.RoleOfficeViewer),
		)

		return org, utils.NewOrgSession("admin-1", org, shared.RoleOfficeAdmin.String())
	}

	t.Run("demoting an accountant to viewer revokes their grants", func(t *testing.T) {
		org, admin := newOrg(t)
		grantEntryAccess(t, clients, admin, "accountant-1", common.NewUUIDv7().String())
		grantEntryAccess(t, clients, admin, "accountant-1", common.NewUUIDv7().String())
		grantEntryAccess(t, clients, admin, "viewer-1", common.NewUUIDv7().String())

		resp := changeRole(t, clients, admin, "accountant-1", shared.RoleOfficeViewer)
		require.Equal(t, http.StatusNoContent, resp.StatusCode(), "body: %s", string(resp.Body))

		assert.Empty(t, grantsOf(t, clients, admin, "accountant-1"))
		assert.Len(t, grantsOf(t, clients, admin, "viewer-1"), 1, "other members keep their grants")

		got := getMember(t, clients, utils.NewOrgSession("viewer-1", org, shared.RoleOfficeViewer.String()), "accountant-1")
		require.Equal(t, http.StatusOK, got.StatusCode())
		assert.Equal(t, shared.RoleOfficeViewer.String(), got.JSON200.Role)
	})

	t.Run("promoting a viewer to accountant", func(t *testing.T) {
		_, admin := newOrg(t)

		resp := changeRole(t, clients, admin, "viewer-1", shared.RoleOfficeAccountant)
		require.Equal(t, http.StatusNoContent, resp.StatusCode(), "body: %s", string(resp.Body))

		got := getMember(t, clients, admin, "viewer-1")
		require.Equal(t, http.StatusOK, got.StatusCode(), "body: %s", string(got.Body))
		assert.Equal(t, shared.RoleOfficeAccountant.String(), got.JSON200.Role)
	})

	t.Run("the same role is a no-op that keeps grants", func(t *testing.T) {
		_, admin := newOrg(t)
		grantEntryAccess(t, clients, admin, "accountant-1", common.NewUUIDv7().String())

		resp := changeRole(t, clients, admin, "accountant-1", shared.RoleOfficeAccountant)
		require.Equal(t, http.StatusNoContent, resp.StatusCode(), "body: %s", string(resp.Body))
		assert.Len(t, grantsOf(t, clients, admin, "accountant-1"), 1)
	})

	t.Run("the admin role can't be assigned", func(t *testing.T) {
		_, admin := newOrg(t)

		resp := changeRole(t, clients, admin, "accountant-1", shared.RoleOfficeAdmin)
		require.Equal(t, http.StatusBadRequest, resp.StatusCode(), "body: %s", string(resp.Body))
		assert.Equal(t, "role-not-assignable", resp.JSON400.Slug)
	})

	t.Run("the admin's role can't be changed", func(t *testing.T) {
		_, admin := newOrg(t)

		resp := changeRole(t, clients, admin, "admin-1", shared.RoleOfficeViewer)
		require.Equal(t, http.StatusConflict, resp.StatusCode(), "body: %s", string(resp.Body))
		assert.Equal(t, "member-is-admin", resp.JSON409.Slug)
	})

	t.Run("an unknown or other-org user is not found", func(t *testing.T) {
		_, admin := newOrg(t)
		utils.OrganizationsReadModel.SetMembers("org-"+common.NewUUIDv7().String(), member("stranger", shared.RoleOfficeAccountant))

		resp := changeRole(t, clients, admin, "stranger", shared.RoleOfficeViewer)
		assert.Equal(t, http.StatusNotFound, resp.StatusCode(), "body: %s", string(resp.Body))

		resp = changeRole(t, clients, admin, "nobody", shared.RoleOfficeViewer)
		assert.Equal(t, http.StatusNotFound, resp.StatusCode(), "body: %s", string(resp.Body))
	})

	t.Run("non-admins are forbidden", func(t *testing.T) {
		org, _ := newOrg(t)
		for _, role := range []shared.Role{shared.RoleOfficeAccountant, shared.RoleOfficeViewer} {
			token := utils.NewOrgSession("user-"+common.NewUUIDv7().String(), org, role.String())

			resp := changeRole(t, clients, token, "viewer-1", shared.RoleOfficeAccountant)
			assert.Equal(t, http.StatusForbidden, resp.StatusCode(), "role %s, body: %s", role, string(resp.Body))
		}
	})
}
