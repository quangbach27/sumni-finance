package workos

import (
	"context"
	"sync"

	common "github.com/quangbach27/golang-common"

	"backend/internal/identity/apps"
	"backend/internal/shared"
)

// MemberProviderStub is an in-memory MemberProvider for tests. It reads and changes
// the members of an OrganizationsReadModelStub, so a role change shows up in the
// member list and lookup. The membership id is "<org id>/<user id>".
//
//   - NextCallError armed: the next call returns that error.
type MemberProviderStub struct {
	mu      sync.Mutex
	nextErr error
	orgs    *OrganizationsReadModelStub
}

var _ apps.MemberProvider = (*MemberProviderStub)(nil)

func NewMemberProviderStub(orgs *OrganizationsReadModelStub) *MemberProviderStub {
	return &MemberProviderStub{orgs: orgs}
}

// NextCallError makes the next call return err. The call after that succeeds again.
func (s *MemberProviderStub) NextCallError(err error) {
	s.mu.Lock()
	defer s.mu.Unlock()

	s.nextErr = err
}

func (s *MemberProviderStub) takeErr() error {
	s.mu.Lock()
	defer s.mu.Unlock()

	err := s.nextErr
	s.nextErr = nil
	return err
}

func (s *MemberProviderStub) GetMembership(_ context.Context, orgID, userID string) (apps.Membership, error) {
	if err := s.takeErr(); err != nil {
		return apps.Membership{}, err
	}

	s.orgs.mu.Lock()
	defer s.orgs.mu.Unlock()

	for _, m := range s.orgs.byOrg[orgID] {
		if m.UserId == userID {
			return apps.Membership{ID: orgID + "/" + userID, UserID: userID, Role: m.Role}, nil
		}
	}

	return apps.Membership{}, common.NewNotFoundError("member-not-found", "member %s was not found", userID)
}

func (s *MemberProviderStub) UpdateMembershipRole(_ context.Context, membershipID string, role shared.Role) error {
	if err := s.takeErr(); err != nil {
		return err
	}

	s.orgs.mu.Lock()
	defer s.orgs.mu.Unlock()

	for orgID, members := range s.orgs.byOrg {
		for i, m := range members {
			if orgID+"/"+m.UserId == membershipID {
				members[i].Role = role.String()
				return nil
			}
		}
	}

	return common.NewNotFoundError("member-not-found", "membership %s was not found", membershipID)
}
