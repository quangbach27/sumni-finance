package workos

import (
	"context"
	"errors"
	"fmt"

	common "github.com/quangbach27/golang-common"
	"github.com/workos/workos-go/v11"

	"backend/internal/identity/apps"
	"backend/internal/shared"
)

// MemberProvider reads and changes organization memberships through WorkOS user
// management.
type MemberProvider struct {
	client *workos.Client
}

var _ apps.MemberProvider = (*MemberProvider)(nil)

// NewMemberProvider builds the provider on a WorkOS client authenticated with the
// backend-only secret key.
func NewMemberProvider(client *workos.Client) (*MemberProvider, error) {
	if client == nil {
		return nil, errors.New("workos client can't be nil")
	}

	return &MemberProvider{client: client}, nil
}

func (p *MemberProvider) GetMembership(ctx context.Context, orgID, userID string) (apps.Membership, error) {
	limit := 1
	it := p.client.OrganizationMembership().List(ctx, &workos.OrganizationMembershipListParams{
		PaginationParams: workos.PaginationParams{Limit: &limit},
		OrganizationID:   &orgID,
		UserID:           &userID,
		Statuses: []workos.UserManagementOrganizationMembershipStatuses{
			workos.OrganizationMembershipCreatedDataStatusActive,
		},
	})

	var membership *workos.UserOrganizationMembership
	if it.Next() {
		membership = it.Current()
	}
	if err := it.Err(); err != nil {
		return apps.Membership{}, fmt.Errorf("workos list organization memberships: %w", err)
	}
	if membership == nil {
		return apps.Membership{}, common.NewNotFoundError("member-not-found", "member %s was not found", userID)
	}

	role, _ := membershipRole(membership, nil)

	return apps.Membership{ID: membership.ID, UserID: membership.UserID, Role: role}, nil
}

func (p *MemberProvider) UpdateMembershipRole(ctx context.Context, membershipID string, role shared.Role) error {
	_, err := p.client.OrganizationMembership().Update(ctx, membershipID, &workos.OrganizationMembershipUpdateParams{
		Role: workos.OrganizationMembershipRoleSingle{Slug: role.String()},
	})
	if err != nil {
		return fmt.Errorf("workos update organization membership %s: %w", membershipID, err)
	}

	return nil
}
