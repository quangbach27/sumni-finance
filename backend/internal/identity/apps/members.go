package apps

import (
	"context"

	common "github.com/quangbach27/golang-common"
	"github.com/quangbach27/golang-common/http/auth"

	"backend/internal/authorization/ports/module/client"
	"backend/internal/shared"
)

// Membership is a user's active membership of an organization at the identity
// provider. Role is the raw role slug (it may be unknown to us).
type Membership struct {
	ID     string
	UserID string
	Role   string
}

// MemberProvider reads and changes organization memberships at the identity provider
// (WorkOS in production, a stub in tests). It does no permission checks.
type MemberProvider interface {
	// GetMembership returns the user's active membership of orgID, or 404
	// `member-not-found`.
	GetMembership(ctx context.Context, orgID, userID string) (Membership, error)
	// UpdateMembershipRole replaces the role of the membership.
	UpdateMembershipRole(ctx context.Context, membershipID string, role shared.Role) error
}

// ChangeMemberRole switches a member of the caller's organization between
// accountant and viewer. Admin only. An organization has a single admin, so the
// admin role is never assigned and the admin's own role never changes. Demoting to
// viewer revokes all of the member's access grants first: grants apply whatever the
// role, and revoking first means a failed role update can't leave a viewer with
// write access.
func (s *Services) ChangeMemberRole(ctx context.Context, session *auth.Session, userID string, role shared.Role) error {
	principal, err := s.modules.Authorize(ctx, client.AuthorizeRequest{
		Session:  session,
		Resource: shared.ResourceAccessGrant,
		Action:   shared.ActionCreate,
	})
	if err != nil {
		return err
	}

	if role.IsZero() {
		return common.NewInvalidInputError("role-required", "role is required")
	}
	if role == shared.RoleOfficeAdmin {
		return common.NewInvalidInputError("role-not-assignable", "an organization has a single %s, it can't be assigned", role)
	}

	membership, err := s.members.GetMembership(ctx, principal.OrgID, userID)
	if err != nil {
		return err
	}
	if membership.Role == shared.RoleOfficeAdmin.String() {
		return common.NewConflictError("member-is-admin", "the role of the organization's admin can't be changed")
	}
	if membership.Role == role.String() {
		return nil
	}

	if role == shared.RoleOfficeViewer {
		if err := s.modules.RevokeUserAccessGrants(ctx, client.RevokeUserAccessGrantsRequest{
			Session: session,
			UserID:  userID,
		}); err != nil {
			return err
		}
	}

	return s.members.UpdateMembershipRole(ctx, membership.ID, role)
}
