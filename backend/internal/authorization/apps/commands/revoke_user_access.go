package commands

import (
	"context"

	common "github.com/quangbach27/golang-common"
	"github.com/quangbach27/golang-common/log"

	"backend/internal/authorization/apps/models"
	"backend/internal/shared"
)

type RevokeUserAccess struct {
	Actor  models.Principal
	UserID string
}

// RevokeUserAccess removes every grant of a user in the actor's organization, e.g.
// when the user is demoted to a role that must not write anything. A user with no
// grants is not an error.
func (h *Handlers) RevokeUserAccess(ctx context.Context, cmd RevokeUserAccess) error {
	if err := h.requireAccessGrantPermission(ctx, cmd.Actor, shared.ActionDelete); err != nil {
		return err
	}

	if cmd.UserID == "" {
		return common.NewInvalidInputError("user-id-required", "user id is required")
	}

	revoked, err := h.grantRepo.DeleteUserAccessGrants(ctx, cmd.Actor.OrgID, cmd.UserID)
	if err != nil {
		return err
	}

	log.FromContext(ctx).With(
		"user_id", cmd.UserID,
		"org_id", cmd.Actor.OrgID,
		"revoked_by", cmd.Actor.UserID,
		"revoked", revoked,
	).Info("user access revoked")

	return nil
}
