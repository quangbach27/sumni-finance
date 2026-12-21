package http

import (
	"context"
	"errors"

	common "github.com/quangbach27/golang-common"
	"github.com/quangbach27/golang-common/http/auth"

	"backend/internal/authorization/ports/module/client"
	"backend/internal/identity/apps"
	"backend/internal/shared"
)

// OrganizationsReadModel reads organizations and their members from the identity
// provider. It returns the HTTP response bodies directly; there is no app-layer model.
type OrganizationsReadModel interface {
	// ListOrganizationsByUser lists the organizations a user is a member of.
	ListOrganizationsByUser(ctx context.Context, userID string) (ListOrganizationsResponse, error)
	// ListMembers lists the active members of an organization; with a role, only
	// the members that have it.
	ListMembers(ctx context.Context, orgID string, role *shared.Role) (ListOrganizationMembersResponse, error)
	// GetMember returns one active member of an organization; 404
	// `member-not-found` when the user is not one.
	GetMember(ctx context.Context, orgID, userID string) (OrganizationMember, error)
}

// ModulesContract is the part of the module contracts the identity HTTP port uses.
type ModulesContract interface {
	client.Authorization
}

type Handlers struct {
	organizations OrganizationsReadModel
	services      *apps.Services
	modules       ModulesContract
}

var _ StrictServerInterface = (*Handlers)(nil)

func NewHandlers(organizations OrganizationsReadModel, services *apps.Services, modules ModulesContract) (*Handlers, error) {
	var errs []error
	if organizations == nil {
		errs = append(errs, errors.New("organizations read model can't be nil"))
	}
	if services == nil {
		errs = append(errs, errors.New("services can't be nil"))
	}
	if modules == nil {
		errs = append(errs, errors.New("modules contract can't be nil"))
	}
	if len(errs) != 0 {
		return nil, errors.Join(errs...)
	}

	return &Handlers{organizations: organizations, services: services, modules: modules}, nil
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

// ListOrganizationMembers lists the members of the caller's organization. Only
// admins may call it: it is used to choose whom to grant access to, and the
// organization is the one the authorization module verified from the session.
func (h *Handlers) ListOrganizationMembers(
	ctx context.Context,
	request ListOrganizationMembersRequestObject,
) (ListOrganizationMembersResponseObject, error) {
	session, _ := auth.SessionFromContext(ctx)

	principal, err := h.modules.Authorize(ctx, client.AuthorizeRequest{
		Session:  session,
		Resource: shared.ResourceAccessGrant,
		Action:   shared.ActionCreate,
	})
	if err != nil {
		return nil, err
	}

	var role *shared.Role
	if r := request.Params.Role; r != nil && !r.IsZero() {
		role = r
	}

	resp, err := h.organizations.ListMembers(ctx, principal.OrgID, role)
	if err != nil {
		return nil, err
	}

	return ListOrganizationMembers200JSONResponse(resp), nil
}

// GetOrganizationMember returns one member of the caller's organization. Every role
// may call it (it is used to show who recorded an entry); access grant read is
// in every role's baseline policy.
func (h *Handlers) GetOrganizationMember(
	ctx context.Context,
	request GetOrganizationMemberRequestObject,
) (GetOrganizationMemberResponseObject, error) {
	session, _ := auth.SessionFromContext(ctx)

	principal, err := h.modules.Authorize(ctx, client.AuthorizeRequest{
		Session:  session,
		Resource: shared.ResourceAccessGrant,
		Action:   shared.ActionRead,
	})
	if err != nil {
		return nil, err
	}

	member, err := h.organizations.GetMember(ctx, principal.OrgID, request.UserId)
	if err != nil {
		return nil, err
	}

	return GetOrganizationMember200JSONResponse(member), nil
}

// ChangeOrganizationMemberRole changes a member's role (admin only, checked by the
// service) and returns the member as the identity provider now reports it.
func (h *Handlers) ChangeOrganizationMemberRole(
	ctx context.Context,
	request ChangeOrganizationMemberRoleRequestObject,
) (ChangeOrganizationMemberRoleResponseObject, error) {
	session, _ := auth.SessionFromContext(ctx)

	if request.Body == nil {
		return nil, common.NewInvalidInputError("body-required", "request body is required")
	}

	if err := h.services.ChangeMemberRole(ctx, session, request.UserId, request.Body.Role); err != nil {
		return nil, err
	}

	// The service has already authorized the caller as an admin of this org.
	principal, err := h.modules.Authorize(ctx, client.AuthorizeRequest{
		Session:  session,
		Resource: shared.ResourceAccessGrant,
		Action:   shared.ActionRead,
	})
	if err != nil {
		return nil, err
	}

	member, err := h.organizations.GetMember(ctx, principal.OrgID, request.UserId)
	if err != nil {
		return nil, err
	}

	return ChangeOrganizationMemberRole200JSONResponse(member), nil
}

func (h *Handlers) ListInvitations(ctx context.Context, _ ListInvitationsRequestObject) (ListInvitationsResponseObject, error) {
	session, _ := auth.SessionFromContext(ctx)

	invitations, err := h.services.ListInvitations(ctx, session)
	if err != nil {
		return nil, err
	}

	items := make([]Invitation, len(invitations))
	for i, inv := range invitations {
		items[i] = toInvitationResponse(inv)
	}

	return ListInvitations200JSONResponse{Items: items}, nil
}

func (h *Handlers) SendInvitation(ctx context.Context, request SendInvitationRequestObject) (SendInvitationResponseObject, error) {
	session, _ := auth.SessionFromContext(ctx)

	if request.Body == nil {
		return nil, common.NewInvalidInputError("body-required", "request body is required")
	}

	inv, err := h.services.SendInvitation(ctx, session, request.Body.Email, request.Body.Role)
	if err != nil {
		return nil, err
	}

	return SendInvitation201JSONResponse(toInvitationResponse(inv)), nil
}

func (h *Handlers) ResendInvitation(ctx context.Context, request ResendInvitationRequestObject) (ResendInvitationResponseObject, error) {
	session, _ := auth.SessionFromContext(ctx)

	inv, err := h.services.ResendInvitation(ctx, session, request.InvitationId)
	if err != nil {
		return nil, err
	}

	return ResendInvitation200JSONResponse(toInvitationResponse(inv)), nil
}

func (h *Handlers) RevokeInvitation(ctx context.Context, request RevokeInvitationRequestObject) (RevokeInvitationResponseObject, error) {
	session, _ := auth.SessionFromContext(ctx)

	if err := h.services.RevokeInvitation(ctx, session, request.InvitationId); err != nil {
		return nil, err
	}

	return RevokeInvitation204Response{}, nil
}

func toInvitationResponse(inv apps.Invitation) Invitation {
	return Invitation{
		Id:        inv.ID,
		Email:     inv.Email,
		State:     InvitationState(inv.State),
		Role:      inv.Role,
		CreatedAt: inv.CreatedAt,
		ExpiresAt: inv.ExpiresAt,
	}
}
