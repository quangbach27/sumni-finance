package apps

import (
	"context"
	"net/mail"
	"strings"

	common "github.com/quangbach27/golang-common"
	"github.com/quangbach27/golang-common/http/auth"

	"backend/internal/authorization/ports/module/client"
	"backend/internal/shared"
)

// Managing invitations is admin-only; it is checked as creating access grants, the
// same permission used to choose whom to grant access to.
func (s *Services) authorizeInvitations(ctx context.Context, session *auth.Session) (client.AuthorizeResponse, error) {
	return s.modules.Authorize(ctx, client.AuthorizeRequest{
		Session:  session,
		Resource: shared.ResourceAccessGrant,
		Action:   shared.ActionCreate,
	})
}

// ListInvitations lists every invitation of the caller's organization.
func (s *Services) ListInvitations(ctx context.Context, session *auth.Session) ([]Invitation, error) {
	principal, err := s.authorizeInvitations(ctx, session)
	if err != nil {
		return nil, err
	}

	return s.invitations.ListInvitations(ctx, principal.OrgID)
}

// SendInvitation invites email to the caller's organization with role. The caller
// is the inviter.
func (s *Services) SendInvitation(
	ctx context.Context,
	session *auth.Session,
	email string,
	role shared.Role,
) (Invitation, error) {
	principal, err := s.authorizeInvitations(ctx, session)
	if err != nil {
		return Invitation{}, err
	}

	email, err = normalizeEmail(email)
	if err != nil {
		return Invitation{}, err
	}
	if role.IsZero() {
		return Invitation{}, common.NewInvalidInputError("role-required", "role is required")
	}

	return s.invitations.SendInvitation(ctx, SendInvitationParams{
		OrgID:         principal.OrgID,
		InviterUserID: principal.UserID,
		Email:         email,
		Role:          role,
	})
}

// ResendInvitation emails a pending invitation of the caller's organization again.
func (s *Services) ResendInvitation(ctx context.Context, session *auth.Session, id string) (Invitation, error) {
	principal, err := s.authorizeInvitations(ctx, session)
	if err != nil {
		return Invitation{}, err
	}

	if _, err := s.pendingInvitation(ctx, principal.OrgID, id); err != nil {
		return Invitation{}, err
	}

	return s.invitations.ResendInvitation(ctx, id)
}

// RevokeInvitation revokes a pending invitation of the caller's organization.
func (s *Services) RevokeInvitation(ctx context.Context, session *auth.Session, id string) error {
	principal, err := s.authorizeInvitations(ctx, session)
	if err != nil {
		return err
	}

	if _, err := s.pendingInvitation(ctx, principal.OrgID, id); err != nil {
		return err
	}

	return s.invitations.RevokeInvitation(ctx, id)
}

// pendingInvitation returns the invitation id of orgID. An invitation of another
// organization is reported as not found, so its existence is not revealed.
func (s *Services) pendingInvitation(ctx context.Context, orgID, id string) (Invitation, error) {
	inv, err := s.invitations.GetInvitation(ctx, id)
	if err != nil {
		return Invitation{}, err
	}

	if inv.OrgID != orgID {
		return Invitation{}, common.NewNotFoundError("invitation-not-found", "invitation %s not found", id)
	}

	if inv.State != InvitationStatePending {
		return Invitation{}, common.NewConflictError("invitation-not-pending", "invitation is %s, only pending invitations can be changed", inv.State)
	}

	return inv, nil
}

func normalizeEmail(email string) (string, error) {
	email = strings.ToLower(strings.TrimSpace(email))
	if email == "" {
		return "", common.NewInvalidInputError("email-required", "email is required")
	}

	addr, err := mail.ParseAddress(email)
	if err != nil || addr.Address != email {
		return "", common.NewInvalidInputError("email-invalid", "email is not a valid address")
	}

	return email, nil
}
