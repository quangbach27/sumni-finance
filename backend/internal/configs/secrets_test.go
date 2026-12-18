package configs

import (
	"context"
	"errors"
	"testing"

	"github.com/aws/aws-sdk-go-v2/service/secretsmanager"
)

type fakeSecrets struct {
	values map[string]string
}

func (f fakeSecrets) GetSecretValue(
	_ context.Context,
	in *secretsmanager.GetSecretValueInput,
	_ ...func(*secretsmanager.Options),
) (*secretsmanager.GetSecretValueOutput, error) {
	v, ok := f.values[*in.SecretId]
	if !ok {
		return nil, errors.New("not found")
	}
	return &secretsmanager.GetSecretValueOutput{SecretString: &v}, nil
}

func newTestConfig() *Config {
	return &Config{DB: &DBConfig{Username: "user", Password: "password"}}
}

func TestLoadSecrets_overridesFromSecretsManager(t *testing.T) {
	cfg := newTestConfig()
	client := fakeSecrets{values: map[string]string{
		"db": `{"username":"sumni","password":"p@ss:/w?rd"}`,
	}}

	if err := loadSecrets(context.Background(), cfg, client, "db"); err != nil {
		t.Fatalf("unexpected error: %v", err)
	}

	if cfg.DB.Username != "sumni" || cfg.DB.Password != "p@ss:/w?rd" {
		t.Errorf("db creds not loaded: %+v", cfg.DB)
	}
}

func TestLoadSecrets_skipsUnsetArns(t *testing.T) {
	cfg := newTestConfig()

	if err := loadSecrets(context.Background(), cfg, fakeSecrets{}, ""); err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	if cfg.DB.Username != "user" || cfg.DB.Password != "password" {
		t.Errorf("config should be unchanged: %+v", cfg.DB)
	}
}

func TestLoadSecrets_errors(t *testing.T) {
	tests := map[string]struct {
		values map[string]string
	}{
		"missing db secret":   {values: map[string]string{}},
		"invalid db json":     {values: map[string]string{"db": "not-json"}},
		"db without password": {values: map[string]string{"db": `{"username":"sumni"}`}},
		"db without username": {values: map[string]string{"db": `{"password":"p"}`}},
		"empty db secret":     {values: map[string]string{"db": ""}},
	}
	for name, tc := range tests {
		t.Run(name, func(t *testing.T) {
			err := loadSecrets(context.Background(), newTestConfig(), fakeSecrets{values: tc.values}, "db")
			if err == nil {
				t.Fatal("expected error")
			}
		})
	}
}

func TestDBConfigDsn_escapesCredentials(t *testing.T) {
	db := &DBConfig{Username: "u", Password: "p@ss:/w?rd#", Host: "h", Port: "5432", Name: "n", SSLMode: "require"}

	want := "postgres://u:p%40ss%3A%2Fw%3Frd%23@h:5432/n?sslmode=require"
	if got := db.Dsn(); got != want {
		t.Errorf("Dsn() = %q, want %q", got, want)
	}
}
