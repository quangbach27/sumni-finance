package queries

import (
	"context"
	"strings"

	"github.com/quangbach27/golang-common/http/auth"

	"backend/internal/authorization/ports/module/client"
	"backend/internal/ledgers/apps/models"
	"backend/internal/shared"
)

type ListMembers struct {
	Session         *auth.Session
	MemberGroupUUID *models.MemberGroupUUID // nil = all groups
	Active          *bool                   // nil = both active and inactive
	Search          *string                 // part of the full name or nickname; nil or blank = no search
	Page            shared.PageRequest
}

// ListMembers returns a page of the org's members, sorted by full name. Search
// ignores case and accents.
func (h *Handlers) ListMembers(ctx context.Context, query ListMembers) (shared.PagedResult[Member], error) {
	principal, err := h.modules.Authorize(ctx, client.AuthorizeRequest{
		Session:  query.Session,
		Resource: shared.ResourceMember,
		Action:   shared.ActionRead,
	})
	if err != nil {
		return shared.PagedResult[Member]{}, err
	}

	if query.Search != nil {
		search := strings.TrimSpace(*query.Search)
		query.Search = &search
		if search == "" {
			query.Search = nil
		}
	}

	return h.memberReadModel.ListMembers(ctx, principal.OrgID, query)
}
