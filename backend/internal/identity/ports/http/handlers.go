package http

import (
	"context"
	"errors"

	common "github.com/quangbach27/golang-common"
	"github.com/quangbach27/golang-common/http/auth"
)

// OrganizationsReadModel lists the organizations a user is a member of.
// It returns the HTTP response body directly; there is no app-layer model.
type OrganizationsReadModel interface {
	ListOrganizationsByUser(ctx context.Context, userID string) (ListOrganizationsResponse, error)
}

type Handlers struct {
	organizations OrganizationsReadModel
}

var _ StrictServerInterface = (*Handlers)(nil)

func NewHandlers(organizations OrganizationsReadModel) (*Handlers, error) {
	var errs []error
	if organizations == nil {
		errs = append(errs, errors.New("organizations read model can't be nil"))
	}
	if len(errs) != 0 {
		return nil, errors.Join(errs...)
	}

	return &Handlers{organizations: organizations}, nil
}

func Register(router EchoRouter, handlers *Handlers) {
	RegisterHandlers(
		router,
		NewStrictHandler(handlers, nil),
	)
}

// ListOrganizations lists the organizations of the caller. The user is always the
// session subject, so no permission check is needed.
func (h *Handlers) ListOrganizations(ctx context.Context, _ ListOrganizationsRequestObject) (ListOrganizationsResponseObject, error) {
	session, ok := auth.SessionFromContext(ctx)
	if !ok || session == nil || session.Subject == "" {
		return nil, common.NewUnauthorizedError("session-required", "authentication is required")
	}

	resp, err := h.organizations.ListOrganizationsByUser(ctx, session.Subject)
	if err != nil {
		return nil, err
	}

	return ListOrganizations200JSONResponse(resp), nil
}
