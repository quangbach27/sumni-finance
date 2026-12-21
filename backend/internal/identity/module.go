package identity

import (
	"context"
	"errors"
	"log"

	"backend/internal/configs/modules"
	"backend/internal/configs/modules/contracts"
	portHttp "backend/internal/identity/ports/http"
)

type Module struct {
	organizations portHttp.OrganizationsReadModel
}

var _ modules.Module = (*Module)(nil)

// NewModule builds the identity module. organizations is an external service
// (WorkOS in production, a stub in tests), so it is built by the caller.
func NewModule(organizations portHttp.OrganizationsReadModel) *Module {
	if organizations == nil {
		log.Fatalf("failed to create identity module: %s", errors.New("organizations read model can't be nil"))
	}

	return &Module{organizations: organizations}
}

func (m *Module) Name() modules.Name {
	return modules.IdentityModuleName
}

func (m *Module) Init(_ context.Context) error {
	return nil
}

func (m *Module) RegisterHttp(_ context.Context, router modules.EchoRouter) error {
	httpHandlers, err := portHttp.NewHandlers(m.organizations)
	if err != nil {
		return err
	}

	portHttp.Register(router, httpHandlers)
	return nil
}

func (m *Module) RegisterContracts(_ context.Context, _ *contracts.Contracts) error {
	return nil
}
