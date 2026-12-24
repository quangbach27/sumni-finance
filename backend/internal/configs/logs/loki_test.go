package logs

import (
	"bytes"
	"context"
	"encoding/json"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"sync/atomic"
	"testing"
	"time"

	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

func startWriter(url string) (*lokiWriter, *bytes.Buffer) {
	w := newIdleLokiWriter(url, "user", "pass", "test")
	errOut := &bytes.Buffer{} // read it only after Close has succeeded
	w.errOut = errOut
	go w.run()
	return w, errOut
}

func closeWriter(t *testing.T, w *lokiWriter) {
	t.Helper()
	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()
	require.NoError(t, w.Close(ctx))
}

func TestLokiWriter_closeSendsQueuedLines(t *testing.T) {
	t.Parallel()

	pushes := make(chan lokiPush, 10)
	server := httptest.NewServer(http.HandlerFunc(func(rw http.ResponseWriter, r *http.Request) {
		user, password, _ := r.BasicAuth()
		assert.Equal(t, "user", user)
		assert.Equal(t, "pass", password)
		assert.Equal(t, "application/json", r.Header.Get("Content-Type"))

		var push lokiPush
		assert.NoError(t, json.NewDecoder(r.Body).Decode(&push))
		pushes <- push
		rw.WriteHeader(http.StatusNoContent)
	}))
	defer server.Close()

	w, errOut := startWriter(server.URL)
	logger := slog.New(slog.NewJSONHandler(w, nil))
	const lines = lokiBatchSize + 1
	for i := range lines {
		logger.Info("hello", "i", i)
	}
	closeWriter(t, w)
	close(pushes)

	got := 0
	for push := range pushes {
		require.Len(t, push.Streams, 1)
		assert.Equal(t, map[string]string{"service_name": lokiServiceName, "env": "test"}, push.Streams[0].Stream)
		for _, value := range push.Streams[0].Values {
			var line struct {
				Msg string
				I   int
			}
			require.NoError(t, json.Unmarshal([]byte(value[1]), &line))
			assert.Equal(t, "hello", line.Msg)
			assert.Equal(t, got, line.I)
			assert.Len(t, value[0], 19, "timestamp should be in nanoseconds")
			got++
		}
	}
	assert.Equal(t, lines, got)
	assert.Empty(t, errOut.String())

	// Late lines and a second Close are harmless.
	logger.Info("late")
	closeWriter(t, w)
}

func TestLokiWriter_retriesOnlyTemporaryFailures(t *testing.T) {
	t.Parallel()

	tests := map[string]struct {
		firstStatus  int
		wantRequests int32
		wantErrOut   string
	}{
		"server error": {http.StatusInternalServerError, 2, ""},
		"rate limited": {http.StatusTooManyRequests, 2, ""},
		"bad request":  {http.StatusBadRequest, 1, "loki: dropped 1 lines: status 400: nope\n"},
	}

	for name, tt := range tests {
		t.Run(name, func(t *testing.T) {
			t.Parallel()

			var requests atomic.Int32
			server := httptest.NewServer(http.HandlerFunc(func(rw http.ResponseWriter, _ *http.Request) {
				if requests.Add(1) == 1 {
					http.Error(rw, "nope", tt.firstStatus)
				}
			}))
			defer server.Close()

			w, errOut := startWriter(server.URL)
			_, err := w.Write([]byte("line\n"))
			require.NoError(t, err)
			closeWriter(t, w)

			assert.Equal(t, tt.wantRequests, requests.Load())
			assert.Equal(t, tt.wantErrOut, errOut.String())
		})
	}
}

func TestLokiWriter_dropsLinesWhenQueueIsFull(t *testing.T) {
	t.Parallel()

	// Never started, so nothing drains the queue: a blocking Write would hang the test.
	w := newIdleLokiWriter("http://unused", "", "", "test")
	for range lokiQueueSize + 5 {
		n, err := w.Write([]byte("line\n"))
		require.NoError(t, err)
		require.Equal(t, 5, n)
	}

	assert.EqualValues(t, 5, w.dropped.Load())
}

func TestLokiWriter_closeGivesUpAtDeadline(t *testing.T) {
	t.Parallel()

	release := make(chan struct{})
	server := httptest.NewServer(http.HandlerFunc(func(http.ResponseWriter, *http.Request) { <-release }))
	defer server.Close()
	defer close(release)

	w, errOut := startWriter(server.URL)
	_, err := w.Write([]byte("line\n"))
	require.NoError(t, err)

	ctx, cancel := context.WithTimeout(context.Background(), 50*time.Millisecond)
	defer cancel()
	require.ErrorIs(t, w.Close(ctx), context.DeadlineExceeded)

	// The hanging request is canceled, well before its own timeout.
	select {
	case <-w.done:
	case <-time.After(2 * time.Second):
		t.Fatal("background loop still running")
	}
	assert.NotContains(t, errOut.String(), server.URL)
}
