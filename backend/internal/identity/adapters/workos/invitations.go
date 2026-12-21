package workos

import (
	"context"
	"errors"
	"fmt"
	"time"

	common "github.com/quangbach27/golang-common"
	"github.com/workos/workos-go/v11"

	"backend/internal/identity/apps"
	"backend/internal/shared"
)

const invitationsPageSize = 100

// InvitationProvider sends and manages organization invitations through WorkOS
// user management.
type InvitationProvider struct {
	client *workos.Client
}

var _ apps.InvitationProvider = (*InvitationProvider)(nil)

// NewInvitationProvider builds the provider on a WorkOS client authenticated with
// the backend-only secret key.
func NewInvitationProvider(client *workos.Client) (*InvitationProvider, error) {
	if client == nil {
		return nil, errors.New("workos client can't be nil")
	}

	return &InvitationProvider{client: client}, nil
}

func (p *InvitationProvider) ListInvitations(ctx context.Context, orgID string) ([]apps.Invitation, error) {
	limit := invitationsPageSize
	it := p.client.UserManagement().ListInvitations(ctx, &workos.UserManagementListInvitationsParams{
		PaginationParams: workos.PaginationParams{Limit: &limit},
		OrganizationID:   &orgID,
	})

	items := []apps.Invitation{}
	for it.Next() {
		inv, err := toInvitation(it.Current())
		if err != nil {
			return nil, err
		}
		items = append(items, inv)
	}
	if err := it.Err(); err != nil {
		return nil, fmt.Errorf("workos list invitations: %w", err)
	}

	return items, nil
}

func (p *InvitationProvider) GetInvitation(ctx context.Context, id string) (apps.Invitation, error) {
	inv, err := p.client.UserManagement().GetInvitation(ctx, id)
	if err != nil {
		var notFound *workos.NotFoundError
		if errors.As(err, &notFound) {
			return apps.Invitation{}, common.NewNotFoundError("invitation-not-found", "invitation %s not found", id)
		}

		return apps.Invitation{}, fmt.Errorf("workos get invitation %s: %w", id, err)
	}

	return toInvitation(inv)
}

func (p *InvitationProvider) SendInvitation(ctx context.Context, params apps.SendInvitationParams) (apps.Invitation, error) {
	role := params.Role.String()
	inv, err := p.client.UserManagement().SendInvitation(ctx, &workos.UserManagementSendInvitationParams{
		Email:          params.Email,
		OrganizationID: &params.OrgID,
		RoleSlug:       &role,
		InviterUserID:  &params.InviterUserID,
	})
	if err != nil {
		if rejected, ok := rejectedInvitationError(err); ok {
			return apps.Invitation{}, rejected
		}

		return apps.Invitation{}, fmt.Errorf("workos send invitation: %w", err)
	}

	return toInvitation(inv)
}

func (p *InvitationProvider) ResendInvitation(ctx context.Context, id string) (apps.Invitation, error) {
	inv, err := p.client.UserManagement().ResendInvitation(ctx, id, nil)
	if err != nil {
		return apps.Invitation{}, fmt.Errorf("workos resend invitation %s: %w", id, err)
	}

	return toInvitation(inv)
}

func (p *InvitationProvider) RevokeInvitation(ctx context.Context, id string) error {
	if _, err := p.client.UserManagement().RevokeInvitation(ctx, id); err != nil {
		return fmt.Errorf("workos revoke invitation %s: %w", id, err)
	}

	return nil
}

// rejectedInvitationError turns a WorkOS 4xx answer to a send (the email is already
// a member, already invited, not allowed...) into an invalid input error carrying
// WorkOS's message.
func rejectedInvitationError(err error) (error, bool) {
	var apiErr *workos.APIError
	if !errors.As(err, &apiErr) || apiErr.StatusCode < 400 || apiErr.StatusCode >= 500 {
		return nil, false
	}

	msg := apiErr.Message
	if msg == "" {
		msg = apiErr.ErrorDescription
	}
	if msg == "" {
		msg = "the invitation was rejected"
	}

	return common.NewInvalidInputError("invitation-rejected", "%s", msg), true
}

func toInvitation(inv *workos.UserInvite) (apps.Invitation, error) {
	createdAt, err := time.Parse(time.RFC3339, inv.CreatedAt)
	if err != nil {
		return apps.Invitation{}, fmt.Errorf("workos invitation %s: parse created_at: %w", inv.ID, err)
	}

	expiresAt, err := time.Parse(time.RFC3339, inv.ExpiresAt)
	if err != nil {
		return apps.Invitation{}, fmt.Errorf("workos invitation %s: parse expires_at: %w", inv.ID, err)
	}

	if inv.RoleSlug == nil {
		return apps.Invitation{}, fmt.Errorf("workos invitation %s: no role", inv.ID)
	}
	role, err := common.NewEnum[shared.Role](*inv.RoleSlug)
	if err != nil {
		return apps.Invitation{}, fmt.Errorf("workos invitation %s: role %q: %w", inv.ID, *inv.RoleSlug, err)
	}

	orgID := ""
	if inv.OrganizationID != nil {
		orgID = *inv.OrganizationID
	}

	return apps.Invitation{
		ID:        inv.ID,
		Email:     inv.Email,
		OrgID:     orgID,
		State:     apps.InvitationState(inv.State),
		Role:      role,
		CreatedAt: createdAt,
		ExpiresAt: expiresAt,
	}, nil
}
