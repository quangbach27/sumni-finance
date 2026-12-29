package queries

import (
	"context"

	"github.com/quangbach27/golang-common/http/auth"

	"backend/internal/authorization/ports/module/client"
	"backend/internal/shared"
)

type ListMemberGroups struct {
	Session *auth.Session
}

// ListMemberGroups returns all groups of the org, sorted by display name, each
// with its number of active members and of all members.
func (h *Handlers) ListMemberGroups(ctx context.Context, query ListMemberGroups) ([]MemberGroup, error) {
	principal, err := h.modules.Authorize(ctx, client.AuthorizeRequest{
		Session:  query.Session,
		Resource: shared.ResourceMemberGroup,
		Action:   shared.ActionRead,
	})
	if err != nil {
		return nil, err
	}

	return h.memberReadModel.ListMemberGroups(ctx, principal.OrgID)
}
