package apps

import (
	"context"
	"errors"
	"time"

	"backend/internal/authorization/ports/module/client"
	"backend/internal/shared"
)

// InvitationState is the lifecycle state of an invitation at the identity provider.
type InvitationState string

const (
	InvitationStatePending  InvitationState = "pending"
	InvitationStateAccepted InvitationState = "accepted"
	InvitationStateExpired  InvitationState = "expired"
	InvitationStateRevoked  InvitationState = "revoked"
)

// Invitation is an invitation to join an organization with a role.
type Invitation struct {
	ID        string
	Email     string
	OrgID     string
	State     InvitationState
	Role      shared.Role
	CreatedAt time.Time
	ExpiresAt time.Time
}

// SendInvitationParams describes an invitation to send.
type SendInvitationParams struct {
	OrgID         string
	InviterUserID string
	Email         string
	Role          shared.Role
}

// InvitationProvider sends and manages invitations at the identity provider
// (WorkOS in production, a stub in tests). It does no permission or ownership checks.
type InvitationProvider interface {
	// ListInvitations lists the invitations of an organization, newest first.
	ListInvitations(ctx context.Context, orgID string) ([]Invitation, error)
	// GetInvitation returns an invitation, or a not-found error.
	GetInvitation(ctx context.Context, id string) (Invitation, error)
	// SendInvitation sends an invitation and returns its id.
	SendInvitation(ctx context.Context, params SendInvitationParams) (string, error)
	ResendInvitation(ctx context.Context, id string) error
	RevokeInvitation(ctx context.Context, id string) error
}

// ModulesContract is the part of the module contracts the identity services use.
type ModulesContract interface {
	client.Authorization
}

// Services holds the identity use cases. Each resource's methods live in their own
// file (invitations.go, members.go).
type Services struct {
	invitations InvitationProvider
	members     MemberProvider
	modules     ModulesContract
}

func NewServices(invitations InvitationProvider, members MemberProvider, modules ModulesContract) (*Services, error) {
	var errs []error
	if invitations == nil {
		errs = append(errs, errors.New("invitation provider can't be nil"))
	}
	if members == nil {
		errs = append(errs, errors.New("member provider can't be nil"))
	}
	if modules == nil {
		errs = append(errs, errors.New("modules contract can't be nil"))
	}
	if len(errs) != 0 {
		return nil, errors.Join(errs...)
	}

	return &Services{invitations: invitations, members: members, modules: modules}, nil
}
