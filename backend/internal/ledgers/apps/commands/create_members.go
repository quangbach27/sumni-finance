package commands

import (
	"context"
	"errors"
	"strconv"

	common "github.com/quangbach27/golang-common"
	"github.com/quangbach27/golang-common/http/auth"
	"github.com/quangbach27/golang-common/log"

	"backend/internal/authorization/ports/module/client"
	"backend/internal/ledgers/domain"
	"backend/internal/shared"
)

type MemberInput struct {
	MemberGroupUUID domain.MemberGroupUUID
	FullName        string
	Nickname        *string
}

type CreateMembers struct {
	Session *auth.Session
	Members []MemberInput
}

// CreateMembers adds active members to existing groups, all or nothing. It
// returns their UUIDs in the order of cmd.Members.
func (h *Handlers) CreateMembers(ctx context.Context, cmd CreateMembers) ([]domain.MemberUUID, error) {
	principal, err := h.modules.Authorize(ctx, client.AuthorizeRequest{
		Session:  cmd.Session,
		Resource: shared.ResourceMember,
		Action:   shared.ActionCreate,
	})
	if err != nil {
		return nil, err
	}

	if len(cmd.Members) == 0 {
		return nil, common.NewInvalidInputError("members-required", "at least one member is required")
	}

	members, err := buildMembers(cmd.Members)
	if err != nil {
		return nil, err
	}

	if err := h.memberRepo.CreateMembers(ctx, principal.OrgID, members); err != nil {
		return nil, err
	}

	uuids := make([]domain.MemberUUID, 0, len(members))
	for _, m := range members {
		uuids = append(uuids, m.UUID())
	}

	log.FromContext(ctx).With("memberCount", len(members)).Info("members created")

	return uuids, nil
}

// buildMembers creates the models. Validation failures of all members are
// returned together, each detail tagged with the index of its member.
func buildMembers(inputs []MemberInput) ([]*domain.Member, error) {
	members := make([]*domain.Member, 0, len(inputs))

	var details []common.ErrorDetails

	for i, in := range inputs {
		member, err := domain.NewMember(domain.MemberUUID{UUID: common.NewUUIDv7()}, in.MemberGroupUUID, in.FullName, in.Nickname)
		if err != nil {
			cerr, ok := errors.AsType[common.Error](err)
			if !ok {
				return nil, err
			}

			for _, d := range cerr.Details {
				d.EntityID = strconv.Itoa(i)
				details = append(details, d)
			}

			continue
		}

		members = append(members, member)
	}

	if len(details) > 0 {
		return nil, common.NewInvalidInputError("invalid-members", "invalid members").WithDetails(details)
	}

	return members, nil
}
