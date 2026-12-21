package auth

import (
	"context"
	"errors"
	"fmt"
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

// NewWorkOSVerifier fetches the JWKS of clientID once (bounded by ctx) so a wrong
// client id or an unreachable WorkOS fails startup. issuer is the expected iss
// claim; empty means the default WorkOS issuer for clientID (set it only when a
// custom auth domain is used).
func NewWorkOSVerifier(ctx context.Context, clientID, issuer string) (*WorkOSVerifier, error) {
	if clientID == "" {
		return nil, errors.New("workos client id is required")
	}
	if issuer == "" {
		issuer = workosAPIBaseURL + "/user_management/" + clientID
	}

	return newWorkOSVerifier(ctx, workosAPIBaseURL+"/sso/jwks/"+clientID, issuer)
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
