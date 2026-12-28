package commands

import (
	"context"
	"strings"

	common "github.com/quangbach27/golang-common"
	"github.com/quangbach27/golang-common/http/auth"
	"github.com/quangbach27/golang-common/log"

	"backend/internal/authorization/ports/module/client"
	"backend/internal/ledgers/apps/models"
	"backend/internal/shared"
)

// UpdateMember holds the optional changes to a member: a nil field is unchanged.
type UpdateMember struct {
	Session    *auth.Session
	MemberUUID models.MemberUUID

	MemberGroupUUID *models.MemberGroupUUID
	FullName        *string
	Nickname        *string // blank removes the nickname
}

// UpdateMember changes the member's group, full name and nickname. The active
// flag is changed only by ActivateMember and DeactivateMember.
func (h *Handlers) UpdateMember(ctx context.Context, cmd UpdateMember) error {
	principal, err := h.modules.Authorize(ctx, client.AuthorizeRequest{
		Session:  cmd.Session,
		Resource: shared.ResourceMember,
		Action:   shared.ActionUpdate,
	})
	if err != nil {
		return err
	}

	if cmd.MemberUUID.IsZero() {
		return common.NewInvalidInputError("member-uuid-required", "member uuid is required")
	}

	update, err := buildMemberUpdate(cmd)
	if err != nil {
		return err
	}

	if err := h.memberRepo.UpdateMember(ctx, principal.OrgID, cmd.MemberUUID, update); err != nil {
		return err
	}

	log.FromContext(ctx).With("memberUUID", cmd.MemberUUID.String()).Info("member updated")

	return nil
}

// buildMemberUpdate trims and validates the fields that are set. Failures are collected.
func buildMemberUpdate(cmd UpdateMember) (models.MemberUpdate, error) {
	var details []common.ErrorDetails

	add := func(slug, msg string) {
		details = append(details, common.ErrorDetails{EntityType: "member", ErrorSlug: slug, Message: msg})
	}

	update := models.MemberUpdate{
		MemberGroupUUID: cmd.MemberGroupUUID,
		FullName:        trimSet(cmd.FullName),
		Nickname:        trimSet(cmd.Nickname),
	}

	if update.MemberGroupUUID != nil && update.MemberGroupUUID.IsZero() {
		add("member-group-required", "member group is required")
	}
	if update.FullName != nil && *update.FullName == "" {
		add("full-name-required", "full name is required")
	}

	if len(details) > 0 {
		return models.MemberUpdate{}, common.NewInvalidInputError("invalid-member", "invalid member").WithDetails(details)
	}

	return update, nil
}

// trimSet trims an optional field; nil (not set) stays nil.
func trimSet(s *string) *string {
	if s == nil {
		return nil
	}

	return new(strings.TrimSpace(*s))
}
