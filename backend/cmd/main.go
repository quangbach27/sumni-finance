package main

import (
	"context"
	"errors"
	"fmt"
	"log/slog"
	"os"
	"os/signal"
	"syscall"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"
	workosSDK "github.com/workos/workos-go/v11"

	"backend/internal"
	"backend/internal/configs"
	configsAuth "backend/internal/configs/auth"
	"backend/internal/configs/logs"
	"backend/internal/identity/adapters/workos"
	"backend/internal/ledgers/adapters/bankverifier"
)

func main() {
	logHandler, shutdownLogs := logs.NewHandler(slog.LevelInfo)
	slog.SetDefault(slog.New(logHandler))

	err := run()
	if err != nil {
		slog.Error("backend stopped", "error", err)
	}

	// os.Exit skips defers, so send the queued logs first: they explain the failure.
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()
	if shutdownErr := shutdownLogs(ctx); shutdownErr != nil {
		fmt.Fprintln(os.Stderr, shutdownErr)
	}

	if err != nil {
		cancel()
		os.Exit(1)
	}
}

func run() error {
	config := configs.NewConfig()
	slog.Info("starting backend", "env", config.App.Env, "port", config.App.Port)

	startCtx, cancelStart := context.WithTimeout(context.Background(), 30*time.Second)
	defer cancelStart()

	if err := configs.LoadSecrets(startCtx, config); err != nil {
		return fmt.Errorf("failed to load secrets: %w", err)
	}

	pgxDb, err := newDbConn(startCtx, config.DB)
	if err != nil {
		return fmt.Errorf("failed to create db conn: %w", err)
	}

	tokenVerifier, err := configsAuth.NewWorkOSVerifier(startCtx, config.Auth.ClientID, config.Auth.Issuer)
	if err != nil {
		return fmt.Errorf("failed to create workos verifier: %w", err)
	}
	slog.Info("workos verifier ready", "issuer", tokenVerifier.Issuer())

	if config.Auth.SecretKey == "" {
		return errors.New("workos secret key is required")
	}
	// One WorkOS client (secret key, backend only) shared by the identity adapters.
	workosClient := workosSDK.NewClient(config.Auth.SecretKey)

	organizationsReadModel, err := workos.NewOrganizationsReadModel(workosClient)
	if err != nil {
		return fmt.Errorf("failed to create workos organizations read model: %w", err)
	}

	invitationProvider, err := workos.NewInvitationProvider(workosClient)
	if err != nil {
		return fmt.Errorf("failed to create workos invitation provider: %w", err)
	}

	memberProvider, err := workos.NewMemberProvider(workosClient)
	if err != nil {
		return fmt.Errorf("failed to create workos member provider: %w", err)
	}

	svc, err := internal.New(
		startCtx,
		config,
		pgxDb,
		internal.ExternalServices{
			TokenVerifier:          tokenVerifier,
			BankAccountVerifier:    bankverifier.NewBankAccountVerifierStub(),
			OrganizationsReadModel: organizationsReadModel,
			InvitationProvider:     invitationProvider,
			MemberProvider:         memberProvider,
		},
	)
	if err != nil {
		return fmt.Errorf("failed to create svc: %w", err)
	}
	slog.Info("service initialised")

	ctx, cancelRun := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer cancelRun()

	slog.Info("service listening", "port", config.App.Port)
	if err = svc.Run(ctx); err != nil {
		return fmt.Errorf("failed to run svc: %w", err)
	}

	return nil
}

func newDbConn(ctx context.Context, dbConfig *configs.DBConfig) (*pgxpool.Pool, error) {
	cfg, err := pgxpool.ParseConfig(dbConfig.Dsn())
	if err != nil {
		return nil, fmt.Errorf("failed to parse db config: %w", err)
	}

	cfg.MaxConns = 10                      // max connections in the pool
	cfg.MinConns = 2                       // keep this many open
	cfg.MaxConnLifetime = time.Hour        // recycle connections after this
	cfg.MaxConnIdleTime = 30 * time.Minute // close idle ones after this
	cfg.HealthCheckPeriod = time.Minute    // background check interval

	pool, err := pgxpool.NewWithConfig(ctx, cfg)
	if err != nil {
		return nil, fmt.Errorf("failed to create pool: %w", err)
	}

	if err := pool.Ping(ctx); err != nil {
		pool.Close()
		return nil, fmt.Errorf("failed to ping db: %w", err)
	}

	return pool, nil
}
