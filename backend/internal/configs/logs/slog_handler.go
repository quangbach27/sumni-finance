package logs

import (
	"cmp"
	"context"
	"io"
	"log/slog"
	"os"
)

// NewHandler returns a JSON handler writing to stderr and, when LOKI_URL is set, also to Loki.
// Call shutdown before exiting: it sends the lines still queued for Loki.
//
// It reads the environment itself because it must run before the config is loaded, so that
// config errors are shipped too.
func NewHandler(level slog.Leveler) (handler slog.Handler, shutdown func(ctx context.Context) error) {
	opts := &slog.HandlerOptions{Level: level}

	lokiURL := os.Getenv("LOKI_URL")
	if lokiURL == "" { // local development
		return slog.NewJSONHandler(os.Stderr, opts), func(context.Context) error { return nil }
	}

	env := cmp.Or(os.Getenv("APP_ENV"), "dev")
	loki := newLokiWriter(lokiURL, os.Getenv("LOKI_USER"), os.Getenv("LOKI_PASSWORD"), env)
	return slog.NewJSONHandler(io.MultiWriter(os.Stderr, loki), opts), loki.Close
}
