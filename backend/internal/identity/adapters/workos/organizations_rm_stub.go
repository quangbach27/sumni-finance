package workos

import (
	"context"
	"slices"
	"sync"

	common "github.com/quangbach27/golang-common"

	portHttp "backend/internal/identity/ports/http"
	"backend/internal/shared"
)

// OrganizationsReadModelStub is an in-memory OrganizationsReadModel for tests.
//
//   - NextCallError armed: the next call (of either method) returns that error.
//   - Otherwise ListOrganizationsByUser returns the organizations set for the user and
//     ListMembers the members set for the org filtered by role, or an empty list;
//     GetMember one of those members, or 404 `member-not-found`.
type OrganizationsReadModelStub struct {
	mu      sync.Mutex
	nextErr error
	byUser  map[string][]portHttp.Organization
	byOrg   map[string][]portHttp.OrganizationMember
}

var _ portHttp.OrganizationsReadModel = (*OrganizationsReadModelStub)(nil)

func NewOrganizationsReadModelStub() *OrganizationsReadModelStub {
	return &OrganizationsReadModelStub{
		byUser: map[string][]portHttp.Organization{},
		byOrg:  map[string][]portHttp.OrganizationMember{},
	}
}

// SetOrganizations replaces the organizations of userID. With no orgs the user has none.
func (s *OrganizationsReadModelStub) SetOrganizations(userID string, orgs ...portHttp.Organization) {
	s.mu.Lock()
	defer s.mu.Unlock()

	s.byUser[userID] = slices.Clone(orgs)
}

// SetMembers replaces the members of orgID. With no members the org has none.
func (s *OrganizationsReadModelStub) SetMembers(orgID string, members ...portHttp.OrganizationMember) {
	s.mu.Lock()
	defer s.mu.Unlock()

	s.byOrg[orgID] = slices.Clone(members)
}

// NextCallError makes the next call return err. The call after that succeeds again.
func (s *OrganizationsReadModelStub) NextCallError(err error) {
	s.mu.Lock()
	defer s.mu.Unlock()

	s.nextErr = err
}

func (s *OrganizationsReadModelStub) ListOrganizationsByUser(
	_ context.Context,
	userID string,
) (portHttp.ListOrganizationsResponse, error) {
	s.mu.Lock()
	defer s.mu.Unlock()

	if err := s.nextErr; err != nil {
		s.nextErr = nil
		return portHttp.ListOrganizationsResponse{}, err
	}

	items := slices.Clone(s.byUser[userID])
	if items == nil {
		items = []portHttp.Organization{}
	}

	return portHttp.ListOrganizationsResponse{Items: items}, nil
}

func (s *OrganizationsReadModelStub) ListMembers(
	_ context.Context,
	orgID string,
	role *shared.Role,
) (portHttp.ListOrganizationMembersResponse, error) {
	s.mu.Lock()
	defer s.mu.Unlock()

	if err := s.nextErr; err != nil {
		s.nextErr = nil
		return portHttp.ListOrganizationMembersResponse{}, err
	}

	items := []portHttp.OrganizationMember{}
	for _, m := range s.byOrg[orgID] {
		if role == nil || m.Role == role.String() {
			items = append(items, m)
		}
	}

	return portHttp.ListOrganizationMembersResponse{Items: items}, nil
}

func (s *OrganizationsReadModelStub) GetMember(
	_ context.Context,
	orgID, userID string,
) (portHttp.OrganizationMember, error) {
	s.mu.Lock()
	defer s.mu.Unlock()

	if err := s.nextErr; err != nil {
		s.nextErr = nil
		return portHttp.OrganizationMember{}, err
	}

	for _, m := range s.byOrg[orgID] {
		if m.UserId == userID {
			return m, nil
		}
	}

	return portHttp.OrganizationMember{}, common.NewNotFoundError("member-not-found", "member %s was not found", userID)
}
