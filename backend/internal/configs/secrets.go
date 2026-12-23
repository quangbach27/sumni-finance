package configs

import (
	"context"
	"fmt"
	"os"
	"strings"

	"github.com/digitalocean/godo"
)

// Env vars locating the DigitalOcean Secrets Manager secret. That one secret holds all DB_*
// keys and AUTH_SECRET_KEY. When envDOSecretName is unset it is not used.
const (
	envDOSecretName   = "DO_SECRET_NAME"
	envDOSecretRegion = "DO_SECRET_REGION"
	// envDOSecretsToken is an API token with the secret:read scope.
	envDOSecretsToken = "DO_SECRETS_TOKEN"
)

// DOSecretsGetter is the subset of the DigitalOcean Secrets Manager client used here.
type DOSecretsGetter interface {
	Get(ctx context.Context, name, region string) (*godo.Secret, *godo.Response, error)
}

// LoadSecrets overrides the secret fields of cfg with values from DigitalOcean Secrets Manager when
// DO_SECRET_NAME is set; otherwise cfg keeps its env values (local dev, tests).
// It is meant to run at startup, so a restart picks up rotated values.
func LoadSecrets(ctx context.Context, cfg *Config) error {
	name := os.Getenv(envDOSecretName)
	if name == "" {
		return nil
	}

	region := os.Getenv(envDOSecretRegion)
	token := os.Getenv(envDOSecretsToken)
	if region == "" || token == "" {
		return fmt.Errorf("%s and %s are required when %s is set", envDOSecretRegion, envDOSecretsToken, envDOSecretName)
	}

	return loadDOSecret(ctx, cfg, godo.NewFromToken(token).Secrets, name, region)
}

// loadDOSecret requires every key, so a missing one stops the startup instead of silently falling
// back to a local default (e.g. DB_HOST=localhost). Errors name keys, never values.
func loadDOSecret(ctx context.Context, cfg *Config, client DOSecretsGetter, name, region string) error {
	secret, _, err := client.Get(ctx, name, region)
	if err != nil {
		return fmt.Errorf("get secret %s in %s: %w", name, region, err)
	}

	fields := []struct {
		key string
		dst *string
	}{
		{"DB_HOST", &cfg.DB.Host},
		{"DB_PORT", &cfg.DB.Port},
		{"DB_NAME", &cfg.DB.Name},
		{"DB_USERNAME", &cfg.DB.Username},
		{"DB_PASSWORD", &cfg.DB.Password},
		{"DB_SSLMODE", &cfg.DB.SSLMode},
		{"AUTH_SECRET_KEY", &cfg.Auth.SecretKey},
	}

	var missing []string
	for _, f := range fields {
		if secret.Values[f.key] == "" {
			missing = append(missing, f.key)
		}
	}
	if len(missing) > 0 {
		return fmt.Errorf("secret %s is missing %s", name, strings.Join(missing, ", "))
	}

	for _, f := range fields {
		*f.dst = secret.Values[f.key]
	}

	return nil
}
