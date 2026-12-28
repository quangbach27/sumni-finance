package queries

import (
	"context"

	"github.com/quangbach27/golang-common/http/auth"

	"backend/internal/authorization/ports/module/client"
	"backend/internal/ledgers/domain"
	"backend/internal/shared"
)

type GetMember struct {
	Session    *auth.Session
	MemberUUID domain.MemberUUID
}

// GetMember returns one member of the org, active or not.
func (h *Handlers) GetMember(ctx context.Context, query GetMember) (Member, error) {
	principal, err := h.modules.Authorize(ctx, client.AuthorizeRequest{
		Session:  query.Session,
		Resource: shared.ResourceMember,
		Action:   shared.ActionRead,
	})
	if err != nil {
		return Member{}, err
	}

	return h.memberReadModel.GetMember(ctx, principal.OrgID, query.MemberUUID)
}
