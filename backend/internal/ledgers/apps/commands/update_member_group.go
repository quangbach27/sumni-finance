package commands

import (
	"context"

	common "github.com/quangbach27/golang-common"
	"github.com/quangbach27/golang-common/http/auth"
	"github.com/quangbach27/golang-common/log"

	"backend/internal/authorization/ports/module/client"
	"backend/internal/ledgers/apps/models"
	"backend/internal/shared"
)

// UpdateMemberGroup holds the optional changes to a group: a nil field is unchanged.
type UpdateMemberGroup struct {
	Session         *auth.Session
	MemberGroupUUID models.MemberGroupUUID

	GroupType   *models.MemberGroupType
	DisplayName *string
}

// UpdateMemberGroup changes the type and display name of a group.
func (h *Handlers) UpdateMemberGroup(ctx context.Context, cmd UpdateMemberGroup) error {
	principal, err := h.modules.Authorize(ctx, client.AuthorizeRequest{
		Session:  cmd.Session,
		Resource: shared.ResourceMemberGroup,
		Action:   shared.ActionUpdate,
	})
	if err != nil {
		return err
	}

	if cmd.MemberGroupUUID.IsZero() {
		return common.NewInvalidInputError("member-group-uuid-required", "member group uuid is required")
	}

	update, err := buildMemberGroupUpdate(cmd)
	if err != nil {
		return err
	}

	if err := h.memberRepo.UpdateMemberGroup(ctx, principal.OrgID, cmd.MemberGroupUUID, update); err != nil {
		return err
	}

	log.FromContext(ctx).With("memberGroupUUID", cmd.MemberGroupUUID.String()).Info("member group updated")

	return nil
}

// buildMemberGroupUpdate trims and validates the fields that are set. Failures are collected.
func buildMemberGroupUpdate(cmd UpdateMemberGroup) (models.MemberGroupUpdate, error) {
	var details []common.ErrorDetails

	add := func(slug, msg string) {
		details = append(details, common.ErrorDetails{EntityType: "member-group", ErrorSlug: slug, Message: msg})
	}

	update := models.MemberGroupUpdate{GroupType: cmd.GroupType, DisplayName: trimSet(cmd.DisplayName)}

	if update.GroupType != nil && update.GroupType.IsZero() {
		add("group-type-required", "group type is required")
	}
	if update.DisplayName != nil && *update.DisplayName == "" {
		add("display-name-required", "display name is required")
	}

	if len(details) > 0 {
		return models.MemberGroupUpdate{}, common.NewInvalidInputError("invalid-member-group", "invalid member group").WithDetails(details)
	}

	return update, nil
}
