//go:build component

package identity_test

import (
	"context"
	"net/http"
	"testing"

	common "github.com/quangbach27/golang-common"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"

	identityHttp "backend/internal/identity/ports/http"
	identityClients "backend/internal/identity/ports/http/clients"
	"backend/internal/shared"
	apputils "backend/internal/utils"
	"backend/tests/utils"
)

func member(userID string, role shared.Role) identityHttp.OrganizationMember {
	return identityHttp.OrganizationMember{UserId: userID, Email: userID + "@example.com", Role: role.String()}
}

func listMembers(
	t *testing.T,
	clients *utils.TestClients,
	token string,
	params *identityClients.ListOrganizationMembersParams,
) *identityClients.ListOrganizationMembersClientResponse {
	t.Helper()

	resp, err := clients.Identity.ListOrganizationMembersWithResponse(context.Background(), params, utils.AuthEditorFn(token))
	require.NoError(t, err)

	return resp
}

func TestListOrganizationMembers(t *testing.T) {
	clients := utils.NewTestClients(t)
	org := "org-" + common.NewUUIDv7().String()
	admin := utils.NewOrgSession("admin-1", org, shared.RoleOfficeAdmin.String())

	utils.OrganizationsReadModel.SetMembers(org,
		member("admin-1", shared.RoleOfficeAdmin),
		member("accountant-1", shared.RoleOfficeAccountant),
		member("accountant-2", shared.RoleOfficeAccountant),
		member("viewer-1", shared.RoleOfficeViewer),
	)

	t.Run("admin lists every member", func(t *testing.T) {
		resp := listMembers(t, clients, admin, nil)
		require.Equal(t, http.StatusOK, resp.StatusCode(), "body: %s", string(resp.Body))
		assert.Len(t, resp.JSON200.Items, 4)
	})

	t.Run("admin filters by role", func(t *testing.T) {
		resp := listMembers(t, clients, admin, &identityClients.ListOrganizationMembersParams{
			Role: apputils.Ptr(shared.RoleOfficeAccountant),
		})
		require.Equal(t, http.StatusOK, resp.StatusCode(), "body: %s", string(resp.Body))

		ids := []string{}
		for _, m := range resp.JSON200.Items {
			ids = append(ids, m.UserId)
		}
		assert.ElementsMatch(t, []string{"accountant-1", "accountant-2"}, ids)
	})

	t.Run("members of another org are not listed", func(t *testing.T) {
		otherAdmin := utils.NewOrgSession("admin-2", "org-"+common.NewUUIDv7().String(), shared.RoleOfficeAdmin.String())

		resp := listMembers(t, clients, otherAdmin, nil)
		require.Equal(t, http.StatusOK, resp.StatusCode(), "body: %s", string(resp.Body))
		assert.Empty(t, resp.JSON200.Items)
	})

	t.Run("non-admins are forbidden", func(t *testing.T) {
		for _, role := range []shared.Role{shared.RoleOfficeAccountant, shared.RoleOfficeViewer} {
			token := utils.NewOrgSession("user-"+common.NewUUIDv7().String(), org, role.String())

			resp := listMembers(t, clients, token, nil)
			assert.Equal(t, http.StatusForbidden, resp.StatusCode(), "role %s, body: %s", role, string(resp.Body))
		}
	})

	t.Run("a session without org is rejected", func(t *testing.T) {
		noOrg := utils.NewSession("user-"+common.NewUUIDv7().String(), shared.RoleOfficeAdmin.String())

		resp := listMembers(t, clients, noOrg, nil)
		assert.Equal(t, http.StatusUnauthorized, resp.StatusCode(), "body: %s", string(resp.Body))
	})
}

func getMember(t *testing.T, clients *utils.TestClients, token, userID string) *identityClients.GetOrganizationMemberClientResponse {
	t.Helper()

	resp, err := clients.Identity.GetOrganizationMemberWithResponse(context.Background(), userID, utils.AuthEditorFn(token))
	require.NoError(t, err)

	return resp
}

func TestGetOrganizationMember(t *testing.T) {
	clients := utils.NewTestClients(t)
	org := "org-" + common.NewUUIDv7().String()

	utils.OrganizationsReadModel.SetMembers(org,
		member("admin-1", shared.RoleOfficeAdmin),
		member("accountant-1", shared.RoleOfficeAccountant),
		member("viewer-1", shared.RoleOfficeViewer),
	)

	t.Run("every role gets a member of its org", func(t *testing.T) {
		for _, role := range []shared.Role{shared.RoleOfficeAdmin, shared.RoleOfficeAccountant, shared.RoleOfficeViewer} {
			token := utils.NewOrgSession("user-"+common.NewUUIDv7().String(), org, role.String())

			resp := getMember(t, clients, token, "accountant-1")
			require.Equal(t, http.StatusOK, resp.StatusCode(), "role %s, body: %s", role, string(resp.Body))
			assert.Equal(t, "accountant-1", resp.JSON200.UserId)
			assert.Equal(t, "accountant-1@example.com", resp.JSON200.Email)
		}
	})

	t.Run("an unknown user is not found", func(t *testing.T) {
		token := utils.NewOrgSession("viewer-1", org, shared.RoleOfficeViewer.String())

		resp := getMember(t, clients, token, "nobody")
		assert.Equal(t, http.StatusNotFound, resp.StatusCode(), "body: %s", string(resp.Body))
	})

	t.Run("a member of another org is not found", func(t *testing.T) {
		other := utils.NewOrgSession("admin-2", "org-"+common.NewUUIDv7().String(), shared.RoleOfficeAdmin.String())

		resp := getMember(t, clients, other, "accountant-1")
		assert.Equal(t, http.StatusNotFound, resp.StatusCode(), "body: %s", string(resp.Body))
	})

	t.Run("a session without org is rejected", func(t *testing.T) {
		noOrg := utils.NewSession("user-"+common.NewUUIDv7().String(), shared.RoleOfficeAdmin.String())

		resp := getMember(t, clients, noOrg, "accountant-1")
		assert.Equal(t, http.StatusUnauthorized, resp.StatusCode(), "body: %s", string(resp.Body))
	})
}
