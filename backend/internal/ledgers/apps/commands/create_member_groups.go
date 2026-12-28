package commands

import (
	"context"
	"errors"
	"strconv"

	common "github.com/quangbach27/golang-common"
	"github.com/quangbach27/golang-common/http/auth"
	"github.com/quangbach27/golang-common/log"

	"backend/internal/authorization/ports/module/client"
	"backend/internal/ledgers/apps/models"
	"backend/internal/shared"
)

type MemberGroupInput struct {
	GroupType   models.MemberGroupType
	DisplayName string
}

type CreateMemberGroups struct {
	Session *auth.Session
	Groups  []MemberGroupInput
}

// CreateMemberGroups creates the groups, all or nothing. It returns their UUIDs
// in the order of cmd.Groups.
func (h *Handlers) CreateMemberGroups(ctx context.Context, cmd CreateMemberGroups) ([]models.MemberGroupUUID, error) {
	principal, err := h.modules.Authorize(ctx, client.AuthorizeRequest{
		Session:  cmd.Session,
		Resource: shared.ResourceMemberGroup,
		Action:   shared.ActionCreate,
	})
	if err != nil {
		return nil, err
	}

	if len(cmd.Groups) == 0 {
		return nil, common.NewInvalidInputError("member-groups-required", "at least one member group is required")
	}

	groups, err := buildMemberGroups(cmd.Groups)
	if err != nil {
		return nil, err
	}

	if err := h.memberRepo.CreateMemberGroups(ctx, principal.OrgID, groups); err != nil {
		return nil, err
	}

	uuids := make([]models.MemberGroupUUID, 0, len(groups))
	for _, g := range groups {
		uuids = append(uuids, g.UUID())
	}

	log.FromContext(ctx).With("memberGroupCount", len(groups)).Info("member groups created")

	return uuids, nil
}

// buildMemberGroups creates the models. Validation failures of all groups are
// returned together, each detail tagged with the index of its group.
func buildMemberGroups(inputs []MemberGroupInput) ([]*models.MemberGroup, error) {
	groups := make([]*models.MemberGroup, 0, len(inputs))

	var details []common.ErrorDetails

	for i, in := range inputs {
		group, err := models.NewMemberGroup(models.MemberGroupUUID{UUID: common.NewUUIDv7()}, in.GroupType, in.DisplayName)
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

		groups = append(groups, group)
	}

	if len(details) > 0 {
		return nil, common.NewInvalidInputError("invalid-member-groups", "invalid member groups").WithDetails(details)
	}

	return groups, nil
}
