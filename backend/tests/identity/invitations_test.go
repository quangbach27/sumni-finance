//go:build component

package identity_test

import (
	"context"
	"net/http"
	"testing"

	common "github.com/quangbach27/golang-common"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"

	"backend/internal/identity/apps"
	identityClients "backend/internal/identity/ports/http/clients"
	"backend/internal/shared"
	"backend/tests/utils"
)

func sendInvitation(
	t *testing.T,
	clients *utils.TestClients,
	token, email string,
	role shared.Role,
) *identityClients.SendInvitationClientResponse {
	t.Helper()

	resp, err := clients.Identity.SendInvitationWithResponse(context.Background(), identityClients.SendInvitationRequest{
		Email: email,
		Role:  role,
	}, utils.AuthEditorFn(token))
	require.NoError(t, err)

	return resp
}

func TestInvitations(t *testing.T) {
	clients := utils.NewTestClients(t)
	ctx := context.Background()
	org := "org-" + common.NewUUIDv7().String()
	admin := utils.NewOrgSession("admin-1", org, shared.RoleOfficeAdmin.String())

	t.Run("admin sends then lists an invitation", func(t *testing.T) {
		sent := sendInvitation(t, clients, admin, "  New.Member@Example.com ", shared.RoleOfficeAccountant)
		require.Equal(t, http.StatusCreated, sent.StatusCode(), "body: %s", string(sent.Body))
		assert.NotEmpty(t, sent.JSON201.Id)

		list, err := clients.Identity.ListInvitationsWithResponse(ctx, utils.AuthEditorFn(admin))
		require.NoError(t, err)
		require.Equal(t, http.StatusOK, list.StatusCode(), "body: %s", string(list.Body))
		require.Len(t, list.JSON200.Items, 1)
		got := list.JSON200.Items[0]
		assert.Equal(t, sent.JSON201.Id, got.Id)
		assert.Equal(t, "new.member@example.com", got.Email)
		assert.Equal(t, identityClients.Pending, got.State)
		assert.Equal(t, shared.RoleOfficeAccountant, got.Role)
	})

	t.Run("an invalid email is rejected", func(t *testing.T) {
		resp := sendInvitation(t, clients, admin, "not-an-email", shared.RoleOfficeViewer)
		assert.Equal(t, http.StatusBadRequest, resp.StatusCode(), "body: %s", string(resp.Body))
	})

	t.Run("admin resends then revokes a pending invitation", func(t *testing.T) {
		sent := sendInvitation(t, clients, admin, "resend@example.com", shared.RoleOfficeViewer)
		require.Equal(t, http.StatusCreated, sent.StatusCode(), "body: %s", string(sent.Body))

		resent, err := clients.Identity.ResendInvitationWithResponse(ctx, sent.JSON201.Id, utils.AuthEditorFn(admin))
		require.NoError(t, err)
		assert.Equal(t, http.StatusNoContent, resent.StatusCode(), "body: %s", string(resent.Body))

		revoked, err := clients.Identity.RevokeInvitationWithResponse(ctx, sent.JSON201.Id, utils.AuthEditorFn(admin))
		require.NoError(t, err)
		assert.Equal(t, http.StatusNoContent, revoked.StatusCode(), "body: %s", string(revoked.Body))
	})

	t.Run("a non-pending invitation cannot be resent or revoked", func(t *testing.T) {
		sent := sendInvitation(t, clients, admin, "accepted@example.com", shared.RoleOfficeViewer)
		require.Equal(t, http.StatusCreated, sent.StatusCode(), "body: %s", string(sent.Body))
		utils.InvitationProvider.SetState(sent.JSON201.Id, apps.InvitationStateAccepted)

		resent, err := clients.Identity.ResendInvitationWithResponse(ctx, sent.JSON201.Id, utils.AuthEditorFn(admin))
		require.NoError(t, err)
		assert.Equal(t, http.StatusConflict, resent.StatusCode(), "body: %s", string(resent.Body))

		revoked, err := clients.Identity.RevokeInvitationWithResponse(ctx, sent.JSON201.Id, utils.AuthEditorFn(admin))
		require.NoError(t, err)
		assert.Equal(t, http.StatusConflict, revoked.StatusCode(), "body: %s", string(revoked.Body))
	})

	t.Run("another org's invitation is not found", func(t *testing.T) {
		sent := sendInvitation(t, clients, admin, "private@example.com", shared.RoleOfficeViewer)
		require.Equal(t, http.StatusCreated, sent.StatusCode(), "body: %s", string(sent.Body))

		otherAdmin := utils.NewOrgSession("admin-2", "org-"+common.NewUUIDv7().String(), shared.RoleOfficeAdmin.String())

		resent, err := clients.Identity.ResendInvitationWithResponse(ctx, sent.JSON201.Id, utils.AuthEditorFn(otherAdmin))
		require.NoError(t, err)
		assert.Equal(t, http.StatusNotFound, resent.StatusCode(), "body: %s", string(resent.Body))

		revoked, err := clients.Identity.RevokeInvitationWithResponse(ctx, sent.JSON201.Id, utils.AuthEditorFn(otherAdmin))
		require.NoError(t, err)
		assert.Equal(t, http.StatusNotFound, revoked.StatusCode(), "body: %s", string(revoked.Body))

		list, err := clients.Identity.ListInvitationsWithResponse(ctx, utils.AuthEditorFn(otherAdmin))
		require.NoError(t, err)
		require.Equal(t, http.StatusOK, list.StatusCode(), "body: %s", string(list.Body))
		assert.Empty(t, list.JSON200.Items)
	})

	t.Run("non-admins are forbidden", func(t *testing.T) {
		for _, role := range []shared.Role{shared.RoleOfficeAccountant, shared.RoleOfficeViewer} {
			token := utils.NewOrgSession("user-"+common.NewUUIDv7().String(), org, role.String())

			list, err := clients.Identity.ListInvitationsWithResponse(ctx, utils.AuthEditorFn(token))
			require.NoError(t, err)
			assert.Equal(t, http.StatusForbidden, list.StatusCode(), "role %s, body: %s", role, string(list.Body))

			sent := sendInvitation(t, clients, token, "x@example.com", shared.RoleOfficeViewer)
			assert.Equal(t, http.StatusForbidden, sent.StatusCode(), "role %s, body: %s", role, string(sent.Body))
		}
	})
}
