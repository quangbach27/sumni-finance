package workos

import (
	"context"
	"slices"
	"sync"

	portHttp "backend/internal/identity/ports/http"
)

// OrganizationsReadModelStub is an in-memory OrganizationsReadModel for tests.
//
//   - NextCallError armed: the next ListOrganizationsByUser returns that error.
//   - Otherwise it returns the organizations set for the user, or an empty list.
type OrganizationsReadModelStub struct {
	mu      sync.Mutex
	nextErr error
	byUser  map[string][]portHttp.Organization
}

var _ portHttp.OrganizationsReadModel = (*OrganizationsReadModelStub)(nil)

func NewOrganizationsReadModelStub() *OrganizationsReadModelStub {
	return &OrganizationsReadModelStub{byUser: map[string][]portHttp.Organization{}}
}

// SetOrganizations replaces the organizations of userID. With no orgs the user has none.
func (s *OrganizationsReadModelStub) SetOrganizations(userID string, orgs ...portHttp.Organization) {
	s.mu.Lock()
	defer s.mu.Unlock()

	s.byUser[userID] = slices.Clone(orgs)
}

// NextCallError makes the next ListOrganizationsByUser call return err. The call after that succeeds again.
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
