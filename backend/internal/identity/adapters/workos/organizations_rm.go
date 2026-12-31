package workos

import (
	"context"
	"errors"
	"fmt"

	common "github.com/quangbach27/golang-common"
	"github.com/workos/workos-go/v11"
	"golang.org/x/sync/errgroup"

	portHttp "backend/internal/identity/ports/http"
	"backend/internal/shared"
)

const (
	membershipsPageSize = 100
	// maxConcurrentUserFetches bounds the parallel GET /users/{id} calls made
	// when a membership comes without its user.
	maxConcurrentUserFetches = 5
)

// OrganizationsReadModel reads organizations and their members from WorkOS
// organization memberships.
type OrganizationsReadModel struct {
	client *workos.Client
}

var _ portHttp.OrganizationsReadModel = (*OrganizationsReadModel)(nil)

// NewOrganizationsReadModel builds the read model on a WorkOS client authenticated
// with the backend-only secret key.
func NewOrganizationsReadModel(client *workos.Client) (*OrganizationsReadModel, error) {
	if client == nil {
		return nil, errors.New("workos client can't be nil")
	}

	return &OrganizationsReadModel{client: client}, nil
}

// ListOrganizationsByUser pages through the user's active memberships and returns
// their organizations in the order WorkOS lists them, without duplicates. The
// membership carries the organization name, so no organization is fetched.
func (rm *OrganizationsReadModel) ListOrganizationsByUser(
	ctx context.Context,
	userID string,
) (portHttp.ListOrganizationsResponse, error) {
	limit := membershipsPageSize
	it := rm.client.OrganizationMembership().List(ctx, &workos.OrganizationMembershipListParams{
		PaginationParams: workos.PaginationParams{Limit: &limit},
		UserID:           &userID,
		Statuses: []workos.UserManagementOrganizationMembershipStatuses{
			workos.OrganizationMembershipCreatedDataStatusActive,
		},
	})

	items := []portHttp.Organization{}
	seen := map[string]struct{}{}
	for it.Next() {
		m := it.Current()
		if _, dup := seen[m.OrganizationID]; dup {
			continue
		}
		seen[m.OrganizationID] = struct{}{}
		items = append(items, toOrganization(m))
	}
	if err := it.Err(); err != nil {
		return portHttp.ListOrganizationsResponse{}, fmt.Errorf("workos list organization memberships: %w", err)
	}

	return portHttp.ListOrganizationsResponse{Items: items}, nil
}

// toOrganization falls back to the organization id when WorkOS sends no name, so
// the organization can still be selected.
func toOrganization(m *workos.UserOrganizationMembership) portHttp.Organization {
	name := m.OrganizationID
	if n := nonEmpty(m.OrganizationName); n != nil {
		name = *n
	}

	return portHttp.Organization{Id: m.OrganizationID, Name: name}
}

// ListMembers pages through the active memberships of the organization and keeps
// those with role (all of them when role is nil), in the order WorkOS lists them.
func (rm *OrganizationsReadModel) ListMembers(
	ctx context.Context,
	orgID string,
	role *shared.Role,
) (portHttp.ListOrganizationMembersResponse, error) {
	limit := membershipsPageSize
	it := rm.client.OrganizationMembership().List(ctx, &workos.OrganizationMembershipListParams{
		PaginationParams: workos.PaginationParams{Limit: &limit},
		OrganizationID:   &orgID,
		Statuses: []workos.UserManagementOrganizationMembershipStatuses{
			workos.OrganizationMembershipCreatedDataStatusActive,
		},
	})

	type match struct {
		userID string
		role   string
		user   *workos.User
	}

	matches := []match{}
	seen := map[string]struct{}{}
	for it.Next() {
		m := it.Current()
		slug, ok := membershipRole(m, role)
		if !ok {
			continue
		}
		if _, dup := seen[m.UserID]; dup {
			continue
		}
		seen[m.UserID] = struct{}{}
		matches = append(matches, match{userID: m.UserID, role: slug, user: m.User})
	}
	if err := it.Err(); err != nil {
		return portHttp.ListOrganizationMembersResponse{}, fmt.Errorf("workos list organization memberships: %w", err)
	}

	items := make([]portHttp.OrganizationMember, len(matches))

	// The membership usually embeds its user; fetch the ones that do not.
	g, gctx := errgroup.WithContext(ctx)
	g.SetLimit(maxConcurrentUserFetches)
	for i, m := range matches {
		if m.user != nil {
			items[i] = toOrganizationMember(m.user, m.role)
			continue
		}

		g.Go(func() error {
			user, err := rm.client.UserManagement().Get(gctx, m.userID)
			if err != nil {
				return fmt.Errorf("workos get user %s: %w", m.userID, err)
			}

			items[i] = toOrganizationMember(user, m.role)
			return nil
		})
	}
	if err := g.Wait(); err != nil {
		return portHttp.ListOrganizationMembersResponse{}, err
	}

	return portHttp.ListOrganizationMembersResponse{Items: items}, nil
}

// GetMember finds the user's active membership in the organization, so a user of
// another organization is not found.
func (rm *OrganizationsReadModel) GetMember(
	ctx context.Context,
	orgID, userID string,
) (portHttp.OrganizationMember, error) {
	limit := 1
	it := rm.client.OrganizationMembership().List(ctx, &workos.OrganizationMembershipListParams{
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
		return portHttp.OrganizationMember{}, fmt.Errorf("workos list organization memberships: %w", err)
	}
	if membership == nil {
		return portHttp.OrganizationMember{}, common.NewNotFoundError("member-not-found", "member %s was not found", userID)
	}

	role, _ := membershipRole(membership, nil)

	user := membership.User
	if user == nil {
		u, err := rm.client.UserManagement().Get(ctx, userID)
		if err != nil {
			return portHttp.OrganizationMember{}, fmt.Errorf("workos get user %s: %w", userID, err)
		}
		user = u
	}

	return toOrganizationMember(user, role), nil
}

// membershipRole returns the role slug to report for the membership and whether it
// matches role. A nil role matches every membership and reports the primary role.
func membershipRole(m *workos.UserOrganizationMembership, role *shared.Role) (string, bool) {
	primary := ""
	if m.Role != nil {
		primary = m.Role.Slug
	}

	if role == nil {
		return primary, true
	}

	want := role.String()
	if primary == want {
		return want, true
	}
	for _, r := range m.Roles {
		if r != nil && r.Slug == want {
			return want, true
		}
	}

	return "", false
}

func toOrganizationMember(user *workos.User, role string) portHttp.OrganizationMember {
	return portHttp.OrganizationMember{
		UserId:            user.ID,
		Email:             user.Email,
		FirstName:         nonEmpty(user.FirstName),
		LastName:          nonEmpty(user.LastName),
		ProfilePictureUrl: nonEmpty(user.ProfilePictureURL),
		Role:              role,
	}
}

func nonEmpty(s *string) *string {
	if s == nil || *s == "" {
		return nil
	}

	return s
}
