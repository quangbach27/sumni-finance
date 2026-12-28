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

type CreateMember struct {
	Session         *auth.Session
	MemberGroupUUID models.MemberGroupUUID
	FullName        string
	Nickname        *string
}

// CreateMember adds an active member to an existing group and returns its UUID.
func (h *Handlers) CreateMember(ctx context.Context, cmd CreateMember) (models.MemberUUID, error) {
	principal, err := h.modules.Authorize(ctx, client.AuthorizeRequest{
		Session:  cmd.Session,
		Resource: shared.ResourceMember,
		Action:   shared.ActionCreate,
	})
	if err != nil {
		return models.MemberUUID{}, err
	}

	member, err := models.NewMember(models.MemberUUID{UUID: common.NewUUIDv7()}, cmd.MemberGroupUUID, cmd.FullName, cmd.Nickname)
	if err != nil {
		return models.MemberUUID{}, err
	}

	if err := h.memberRepo.CreateMember(ctx, principal.OrgID, member); err != nil {
		return models.MemberUUID{}, err
	}

	log.FromContext(ctx).With("memberUUID", member.UUID().String()).Info("member created")

	return member.UUID(), nil
}
