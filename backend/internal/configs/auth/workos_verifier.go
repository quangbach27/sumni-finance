package auth

import (
	"context"
	"encoding/json/v2"
	"errors"
	"fmt"
	"net/http"
	"net/url"
	"time"

	"github.com/lestrrat-go/httprc/v3"
	"github.com/lestrrat-go/jwx/v3/jwk"
	"github.com/lestrrat-go/jwx/v3/jwt"
	commonAuth "github.com/quangbach27/golang-common/http/auth"
)

const (
	workosAPIBaseURL = "https://api.workos.com"
	// clockSkew tolerates small clock drift between WorkOS and this server on exp/nbf/iat.
	clockSkew = 30 * time.Second
	// organizationKey matches the session key the authorization module reads the org id from.
	organizationKey = "organization"
)

// WorkOSVerifier verifies WorkOS AuthKit access tokens (RS256 JWTs) against the
// client's JWKS and maps them to a session. The JWKS is cached and refreshed in
// the background, so WorkOS key rotation needs no restart.
type WorkOSVerifier struct {
	keys   jwk.Set
	issuer string
}

var _ commonAuth.TokenVerifier = (*WorkOSVerifier)(nil)

// NewWorkOSVerifier reads the OpenID configuration and the JWKS of clientID once
// (bounded by ctx) so a wrong client id or an unreachable WorkOS fails startup.
// issuer overrides the expected iss claim; empty means the one WorkOS publishes.
func NewWorkOSVerifier(ctx context.Context, clientID, issuer string) (*WorkOSVerifier, error) {
	if clientID == "" {
		return nil, errors.New("workos client id is required")
	}

	config, err := fetchOpenIDConfig(ctx, clientID)
	if err != nil {
		return nil, fmt.Errorf("failed to fetch workos openid configuration: %w", err)
	}
	if issuer == "" {
		issuer = config.Issuer
	}

	return newWorkOSVerifier(ctx, config.JWKSURI, issuer)
}

// openIDConfig is the part of the OpenID configuration needed to verify tokens.
type openIDConfig struct {
	Issuer  string `json:"issuer"`
	JWKSURI string `json:"jwks_uri"`
}

// fetchOpenIDConfig reads the OpenID configuration of clientID. Its values can't be
// built from clientID: they carry the client id of the WorkOS environment's default
// application, which may be another one.
func fetchOpenIDConfig(ctx context.Context, clientID string) (openIDConfig, error) {
	configURL := workosAPIBaseURL + "/user_management/" + url.PathEscape(clientID) + "/.well-known/openid-configuration"

	req, err := http.NewRequestWithContext(ctx, http.MethodGet, configURL, nil)
	if err != nil {
		return openIDConfig{}, err
	}

	resp, err := http.DefaultClient.Do(req)
	if err != nil {
		return openIDConfig{}, err
	}
	defer func() { _ = resp.Body.Close() }()

	if resp.StatusCode != http.StatusOK {
		return openIDConfig{}, fmt.Errorf("GET %s: unexpected status %d", configURL, resp.StatusCode)
	}

	var config openIDConfig
	if err := json.UnmarshalRead(resp.Body, &config); err != nil {
		return openIDConfig{}, fmt.Errorf("GET %s: invalid response: %w", configURL, err)
	}
	if config.Issuer == "" || config.JWKSURI == "" {
		return openIDConfig{}, fmt.Errorf("GET %s: issuer or jwks_uri is missing", configURL)
	}

	return config, nil
}

func newWorkOSVerifier(ctx context.Context, jwksURL, issuer string) (*WorkOSVerifier, error) {
	// The cache refreshes for the whole process lifetime, so it must not run on the
	// (short-lived) startup context.
	cache, err := jwk.NewCache(context.Background(), httprc.NewClient())
	if err != nil {
		return nil, fmt.Errorf("failed to create jwks cache: %w", err)
	}

	if err := cache.Register(ctx, jwksURL); err != nil {
		return nil, fmt.Errorf("failed to fetch workos jwks: %w", err)
	}

	keys, err := cache.CachedSet(jwksURL)
	if err != nil {
		return nil, fmt.Errorf("failed to load workos jwks: %w", err)
	}

	return &WorkOSVerifier{keys: keys, issuer: issuer}, nil
}

// Issuer returns the iss claim every token must carry.
func (v *WorkOSVerifier) Issuer() string {
	return v.issuer
}

func (v *WorkOSVerifier) Verify(_ context.Context, token string) (*commonAuth.Session, error) {
	tok, err := jwt.Parse(
		[]byte(token),
		jwt.WithKeySet(v.keys),
		jwt.WithValidate(true),
		jwt.WithIssuer(v.issuer),
		jwt.WithAcceptableSkew(clockSkew),
	)
	if err != nil {
		return nil, fmt.Errorf("%w: %w", commonAuth.ErrInvalidToken, err)
	}

	return sessionFromToken(tok), nil
}

func sessionFromToken(tok jwt.Token) *commonAuth.Session {
	subject, _ := tok.Subject()

	session := &commonAuth.Session{
		Subject:   subject,
		SessionID: stringClaim(tok, "sid"),
		Role:      stringClaim(tok, "role"),
	}
	if orgID := stringClaim(tok, "org_id"); orgID != "" {
		session.Extra = map[string]any{organizationKey: orgID}
	}

	return session
}

// stringClaim returns a private string claim, or "" when it is missing or not a string.
func stringClaim(tok jwt.Token, name string) string {
	var v string
	if err := tok.Get(name, &v); err != nil {
		return ""
	}

	return v
}
