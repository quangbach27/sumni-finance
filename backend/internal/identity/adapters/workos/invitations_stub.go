package workos

import (
	"context"
	"fmt"
	"slices"
	"sync"
	"time"

	common "github.com/quangbach27/golang-common"

	"backend/internal/identity/apps"
)

// InvitationProviderStub is an in-memory InvitationProvider for tests.
//
//   - NextCallError armed: the next call returns that error.
//   - SendInvitation stores a pending invitation; ResendInvitation returns it unchanged;
//     RevokeInvitation marks it revoked. Like WorkOS, it does no org or state checks (the app layer does).
type InvitationProviderStub struct {
	mu      sync.Mutex
	nextErr error
	seq     int
	byID    map[string]apps.Invitation
	order   []string
}

var _ apps.InvitationProvider = (*InvitationProviderStub)(nil)

func NewInvitationProviderStub() *InvitationProviderStub {
	return &InvitationProviderStub{byID: map[string]apps.Invitation{}}
}

// NextCallError makes the next call return err. The call after that succeeds again.
func (s *InvitationProviderStub) NextCallError(err error) {
	s.mu.Lock()
	defer s.mu.Unlock()

	s.nextErr = err
}

// SetState changes the state of an invitation, e.g. to test non-pending ones.
func (s *InvitationProviderStub) SetState(id string, state apps.InvitationState) {
	s.mu.Lock()
	defer s.mu.Unlock()

	if inv, ok := s.byID[id]; ok {
		inv.State = state
		s.byID[id] = inv
	}
}

func (s *InvitationProviderStub) takeErr() error {
	err := s.nextErr
	s.nextErr = nil
	return err
}

func (s *InvitationProviderStub) ListInvitations(_ context.Context, orgID string) ([]apps.Invitation, error) {
	s.mu.Lock()
	defer s.mu.Unlock()

	if err := s.takeErr(); err != nil {
		return nil, err
	}

	items := []apps.Invitation{}
	for _, id := range slices.Backward(s.order) {
		if inv := s.byID[id]; inv.OrgID == orgID {
			items = append(items, inv)
		}
	}

	return items, nil
}

func (s *InvitationProviderStub) GetInvitation(_ context.Context, id string) (apps.Invitation, error) {
	s.mu.Lock()
	defer s.mu.Unlock()

	if err := s.takeErr(); err != nil {
		return apps.Invitation{}, err
	}

	inv, ok := s.byID[id]
	if !ok {
		return apps.Invitation{}, common.NewNotFoundError("invitation-not-found", "invitation %s not found", id)
	}

	return inv, nil
}

func (s *InvitationProviderStub) SendInvitation(_ context.Context, params apps.SendInvitationParams) (apps.Invitation, error) {
	s.mu.Lock()
	defer s.mu.Unlock()

	if err := s.takeErr(); err != nil {
		return apps.Invitation{}, err
	}

	s.seq++
	now := time.Now().UTC().Truncate(time.Second)
	inv := apps.Invitation{
		ID:        fmt.Sprintf("invitation_%d", s.seq),
		Email:     params.Email,
		OrgID:     params.OrgID,
		State:     apps.InvitationStatePending,
		Role:      params.Role,
		CreatedAt: now,
		ExpiresAt: now.Add(7 * 24 * time.Hour),
	}
	s.byID[inv.ID] = inv
	s.order = append(s.order, inv.ID)

	return inv, nil
}

func (s *InvitationProviderStub) ResendInvitation(_ context.Context, id string) (apps.Invitation, error) {
	s.mu.Lock()
	defer s.mu.Unlock()

	if err := s.takeErr(); err != nil {
		return apps.Invitation{}, err
	}

	inv, ok := s.byID[id]
	if !ok {
		return apps.Invitation{}, common.NewNotFoundError("invitation-not-found", "invitation %s not found", id)
	}

	return inv, nil
}

func (s *InvitationProviderStub) RevokeInvitation(_ context.Context, id string) error {
	s.mu.Lock()
	defer s.mu.Unlock()

	if err := s.takeErr(); err != nil {
		return err
	}

	inv, ok := s.byID[id]
	if !ok {
		return common.NewNotFoundError("invitation-not-found", "invitation %s not found", id)
	}
	inv.State = apps.InvitationStateRevoked
	s.byID[id] = inv

	return nil
}
