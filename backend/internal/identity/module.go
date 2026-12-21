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
	contracts     *contracts.Contracts
}

var _ modules.Module = (*Module)(nil)

// NewModule builds the identity module. organizations is an external service
// (WorkOS in production, a stub in tests), so it is built by the caller.
// moduleContracts must have the authorization contract registered before Init.
func NewModule(organizations portHttp.OrganizationsReadModel, moduleContracts *contracts.Contracts) *Module {
	var errs []error
	if organizations == nil {
		errs = append(errs, errors.New("organizations read model can't be nil"))
	}
	if moduleContracts == nil {
		errs = append(errs, errors.New("module contracts can't be nil"))
	}
	if len(errs) != 0 {
		log.Fatalf("failed to create identity module: %s", errors.Join(errs...))
	}

	return &Module{organizations: organizations, contracts: moduleContracts}
}

func (m *Module) Name() modules.Name {
	return modules.IdentityModuleName
}

func (m *Module) Init(_ context.Context) error {
	if m.contracts.Authorization == nil {
		return errors.New("authorization contract must be registered before identity is initialized")
	}

	return nil
}

func (m *Module) RegisterHttp(_ context.Context, router modules.EchoRouter) error {
	httpHandlers, err := portHttp.NewHandlers(m.organizations, m.contracts)
	if err != nil {
		return err
	}

	portHttp.Register(router, httpHandlers)
	return nil
}

func (m *Module) RegisterContracts(_ context.Context, _ *contracts.Contracts) error {
	return nil
}
