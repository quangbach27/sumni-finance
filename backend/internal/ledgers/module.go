package ledgers

import (
	"context"
	"embed"
	"errors"
	"fmt"
	"log"

	"github.com/jackc/pgx/v5/pgxpool"
	commonDb "github.com/quangbach27/golang-common/db"

	"backend/internal/configs/modules"
	"backend/internal/configs/modules/contracts"
	"backend/internal/ledgers/adapters/db"
	"backend/internal/ledgers/apps/commands"
	"backend/internal/ledgers/apps/queries"
	"backend/internal/ledgers/domain"
	portHttp "backend/internal/ledgers/ports/http"
	"backend/internal/ledgers/ports/module"
)

type Module struct {
	pgxDb *pgxpool.Pool

	commandHandlers *commands.Handlers
	queryHandlers   *queries.Handlers

	// External Service
	bankAccountVerifier domain.BankAccountVerifier

	// contracts of the modules initialized before ledgers (authorization).
	contracts *contracts.Contracts
}

var _ modules.Module = (*Module)(nil)

func NewModule(
	pgxDb *pgxpool.Pool,
	bankAccountVerifier domain.BankAccountVerifier,
	moduleContracts *contracts.Contracts,
) *Module {
	var errs []error
	if pgxDb == nil {
		errs = append(errs, errors.New("pgxDb can't be nil"))
	}

	if bankAccountVerifier == nil {
		errs = append(errs, errors.New("bankAccountVerifier can't be nil"))
	}

	if moduleContracts == nil {
		errs = append(errs, errors.New("moduleContracts can't be nil"))
	}

	if len(errs) > 0 {
		log.Fatalf("failed to create ledgers modules: %s", errors.Join(errs...))
	}

	return &Module{
		pgxDb:               pgxDb,
		bankAccountVerifier: bankAccountVerifier,
		contracts:           moduleContracts,
	}
}

func (m *Module) Name() modules.Name {
	return modules.LedgersModuleName
}

func (m *Module) Init(ctx context.Context) error {
	if err := m.runMigration(ctx); err != nil {
		return err
	}

	if m.contracts.Authorization == nil {
		return errors.New("authorization contract must be registered before ledgers is initialized")
	}

	fsRepo, err := db.NewFundSourceRepository(m.pgxDb)
	if err != nil {
		return err
	}

	fsFactory, err := domain.NewFundSourceFactory(m.bankAccountVerifier)
	if err != nil {
		return err
	}

	periodRepo, err := db.NewLedgerPeriodRepository(m.pgxDb)
	if err != nil {
		return err
	}

	categoryRepo, err := db.NewCategoryRepository(m.pgxDb)
	if err != nil {
		return err
	}

	memberRepo, err := db.NewMemberRepository(m.pgxDb)
	if err != nil {
		return err
	}

	commandHandlers, err := commands.NewHandlers(m.contracts, fsRepo, periodRepo, periodRepo, categoryRepo, memberRepo, fsFactory)
	if err != nil {
		return err
	}

	fsReadModel, err := db.NewFundSourceReadModel(m.pgxDb)
	if err != nil {
		return err
	}

	periodReadModel, err := db.NewLedgerPeriodReadModel(m.pgxDb)
	if err != nil {
		return err
	}

	statementReadModel, err := db.NewFundSourceStatementReadModel(m.pgxDb)
	if err != nil {
		return err
	}

	categoryReadModel, err := db.NewCategoryReadModel(m.pgxDb)
	if err != nil {
		return err
	}

	entryReadModel, err := db.NewLedgerEntryReadModel(m.pgxDb)
	if err != nil {
		return err
	}

	memberReadModel, err := db.NewMemberReadModel(m.pgxDb)
	if err != nil {
		return err
	}

	queryHandlers, err := queries.NewHandlers(m.contracts, fsReadModel, periodReadModel, statementReadModel, categoryReadModel, entryReadModel, memberReadModel)
	if err != nil {
		return err
	}

	m.commandHandlers = commandHandlers
	m.queryHandlers = queryHandlers

	return nil
}

//go:embed adapters/db/migrations/*.sql
var embedMigrations embed.FS

func (m *Module) runMigration(ctx context.Context) error {
	if err := commonDb.MigrateDatabaseUp(
		ctx,
		string(m.Name()),
		m.pgxDb,
		embedMigrations,
		"adapters/db/migrations",
	); err != nil {
		return fmt.Errorf("failed to run migrations: %w", err)
	}

	return nil
}

func (m *Module) RegisterHttp(ctx context.Context, router modules.EchoRouter) error {
	httpHandlers, err := portHttp.NewHandlers(m.commandHandlers, m.queryHandlers)
	if err != nil {
		return err
	}

	portHttp.Register(router, httpHandlers)
	return nil
}

func (m *Module) RegisterContracts(ctx context.Context, contracts *contracts.Contracts) error {
	ledgerContract, err := module.NewLedger()
	if err != nil {
		return fmt.Errorf("failed to register ledger module contract: %w", err)
	}

	contracts.Ledger = ledgerContract
	return nil
}
