package configs

import (
	"fmt"
	"log/slog"
	"net"
	"net/url"
	"os"
	"strconv"
	"strings"
)

type AppConfig struct {
	Port               int
	Env                string
	CorsAllowedOrigins []string
	// RateLimitPerSecond is the sustained request rate allowed per client IP, counted per
	// instance. 0 turns rate limiting off.
	RateLimitPerSecond int
	// RateLimitBurst is how many requests a client can send at once.
	RateLimitBurst int
	// ClientIPHeader names the header holding the client IP. Set it only behind a proxy that
	// overwrites the header. Empty means the peer address.
	ClientIPHeader string
	// OriginSecret is sent by the proxy in front of the API; requests without it get a 403.
	// Empty turns the check off.
	OriginSecret string
}

type DBConfig struct {
	Username string
	Password string
	Host     string
	Name     string
	Port     string
	SSLMode  string
}

type AuthConfig struct {
	// ClientID is the identity provider client id; it selects the keys used to verify access
	// tokens. Required.
	ClientID string
	// Issuer is the expected iss claim. Empty means the one the provider publishes
	// for ClientID, read at startup; set it only to override that.
	Issuer string
	// SecretKey is the identity provider API key, used for server-side API calls
	// (e.g. listing a user's organizations). Backend only.
	SecretKey string
}

func (db *DBConfig) Dsn() string {
	u := url.URL{
		Scheme:   "postgres",
		User:     url.UserPassword(db.Username, db.Password),
		Host:     net.JoinHostPort(db.Host, db.Port),
		Path:     "/" + db.Name,
		RawQuery: url.Values{"sslmode": {db.SSLMode}}.Encode(),
	}
	return u.String()
}

type Config struct {
	App  *AppConfig
	DB   *DBConfig
	Auth *AuthConfig
}

func NewConfig() *Config {
	corsOrigins := getEnv("CORS_ALLOWED_ORIGINS", "http://localhost:3000")

	return &Config{
		App: &AppConfig{
			Port:               getIntEnv("PORT", 4000),
			Env:                getEnv("APP_ENV", "dev"),
			CorsAllowedOrigins: parseOrigins(corsOrigins),
			RateLimitPerSecond: getIntEnv("RATE_LIMIT_PER_SECOND", 20),
			RateLimitBurst:     getIntEnv("RATE_LIMIT_BURST", 60),
			ClientIPHeader:     getEnv("CLIENT_IP_HEADER", ""),
			OriginSecret:       getEnv("ORIGIN_SECRET", ""),
		},
		DB: &DBConfig{
			Username: getEnv("DB_USERNAME", "user"),
			Password: getEnv("DB_PASSWORD", "password"),
			Host:     getEnv("DB_HOST", "localhost"),
			Name:     getEnv("DB_NAME", "wild-workout"),
			Port:     getEnv("DB_PORT", "5432"),
			SSLMode:  getEnv("DB_SSLMODE", "disable"),
		},
		Auth: &AuthConfig{
			ClientID:  getEnv("AUTH_CLIENT_ID", ""),
			Issuer:    getEnv("AUTH_ISSUER", ""),
			SecretKey: getEnv("AUTH_SECRET_KEY", ""),
		},
	}
}

func getEnv(key string, fallback string) string {
	if value := os.Getenv(key); value != "" {
		return value
	}
	slog.Debug(fmt.Sprintf("Environment variable %s is not set. Using fallback value: %s", key, fallback))
	return fallback
}

func getIntEnv(key string, fallback int) int {
	value := os.Getenv(key)
	if value == "" {
		slog.Debug(fmt.Sprintf("Environment variable %s is not set. Using fallback value: %d", key, fallback))
		return fallback
	}

	intValue, err := strconv.Atoi(value)
	if err != nil {
		slog.Warn(fmt.Sprintf("Environment variable %s has invalid integer value %q. Using fallback value: %d", key, value, fallback))
		return fallback
	}

	return intValue
}

func parseOrigins(raw string) []string {
	parts := strings.Split(raw, ";")
	origins := make([]string, 0, len(parts))
	for _, part := range parts {
		if trimmed := strings.TrimSpace(part); trimmed != "" {
			origins = append(origins, trimmed)
		}
	}
	return origins
}
