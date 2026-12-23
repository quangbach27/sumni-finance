package configs

import (
	"context"
	"errors"
	"strings"
	"testing"

	"github.com/digitalocean/godo"
)

func newTestConfig() *Config {
	return &Config{
		DB:   &DBConfig{Username: "user", Password: "password"},
		Auth: &AuthConfig{SecretKey: "local"},
	}
}

func TestLoadSecrets_keepsEnvValuesWithoutSecretName(t *testing.T) {
	t.Setenv(envDOSecretName, "")
	cfg := newTestConfig()

	if err := LoadSecrets(context.Background(), cfg); err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	if *cfg.DB != *newTestConfig().DB || cfg.Auth.SecretKey != "local" {
		t.Error("config should be unchanged")
	}
}

type fakeDOSecrets struct {
	values map[string]string
	err    error
}

func (f fakeDOSecrets) Get(_ context.Context, name, region string) (*godo.Secret, *godo.Response, error) {
	if f.err != nil {
		return nil, nil, f.err
	}
	return &godo.Secret{Name: name, Region: region, Values: f.values}, nil, nil
}

func doSecretValues() map[string]string {
	return map[string]string{
		"DB_HOST":         "db.example.com",
		"DB_PORT":         "25060",
		"DB_NAME":         "sumni_finance",
		"DB_USERNAME":     "doadmin",
		"DB_PASSWORD":     "p@ss",
		"DB_SSLMODE":      "require",
		"AUTH_SECRET_KEY": "sk_test_123",
	}
}

func TestLoadDOSecret_loadsAllKeys(t *testing.T) {
	cfg := newTestConfig()
	cfg.Auth.ClientID = "client_env"

	if err := loadDOSecret(context.Background(), cfg, fakeDOSecrets{values: doSecretValues()}, "app", "sgp1"); err != nil {
		t.Fatalf("unexpected error: %v", err)
	}

	wantDB := DBConfig{
		Host: "db.example.com", Port: "25060", Name: "sumni_finance",
		Username: "doadmin", Password: "p@ss", SSLMode: "require",
	}
	if *cfg.DB != wantDB {
		t.Errorf("db config = %+v, want %+v", *cfg.DB, wantDB)
	}
	if cfg.Auth.SecretKey != "sk_test_123" {
		t.Errorf("auth secret key not loaded: %q", cfg.Auth.SecretKey)
	}
	if cfg.Auth.ClientID != "client_env" {
		t.Errorf("client id should keep its env value: %q", cfg.Auth.ClientID)
	}
}

func TestLoadDOSecret_missingKey(t *testing.T) {
	for key := range doSecretValues() {
		t.Run(key, func(t *testing.T) {
			values := doSecretValues()
			delete(values, key)
			cfg := newTestConfig()

			err := loadDOSecret(context.Background(), cfg, fakeDOSecrets{values: values}, "app", "sgp1")
			if err == nil || !strings.Contains(err.Error(), key) {
				t.Fatalf("error should name %s, got: %v", key, err)
			}
			if *cfg.DB != *newTestConfig().DB || cfg.Auth.SecretKey != "local" {
				t.Error("config should be unchanged on error")
			}
		})
	}
}

func TestLoadDOSecret_clientError(t *testing.T) {
	err := loadDOSecret(context.Background(), newTestConfig(), fakeDOSecrets{err: errors.New("denied")}, "app", "sgp1")
	if err == nil {
		t.Fatal("expected error")
	}
}

func TestLoadSecrets_doSecretNeedsRegionAndToken(t *testing.T) {
	t.Setenv(envDOSecretName, "app")
	t.Setenv(envDOSecretRegion, "")
	t.Setenv(envDOSecretsToken, "")

	if err := LoadSecrets(context.Background(), newTestConfig()); err == nil {
		t.Fatal("expected error")
	}
}
