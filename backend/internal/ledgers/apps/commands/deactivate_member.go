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

type DeactivateMember struct {
	Session    *auth.Session
	MemberUUID models.MemberUUID
}

// DeactivateMember marks a member inactive. It succeeds when the member already is.
func (h *Handlers) DeactivateMember(ctx context.Context, cmd DeactivateMember) error {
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

	if err := h.memberRepo.UpdateMember(ctx, principal.OrgID, cmd.MemberUUID, models.MemberUpdate{Active: new(false)}); err != nil {
		return err
	}

	log.FromContext(ctx).With("memberUUID", cmd.MemberUUID.String()).Info("member deactivated")

	return nil
}
