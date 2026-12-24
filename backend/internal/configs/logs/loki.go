package logs

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"os"
	"strconv"
	"sync"
	"sync/atomic"
	"time"
)

const (
	lokiServiceName    = "sumni-finance-backend"
	lokiQueueSize      = 10_000
	lokiBatchSize      = 100
	lokiFlushInterval  = 2 * time.Second
	lokiRequestTimeout = 5 * time.Second
	lokiMaxAttempts    = 3
	lokiRetryDelay     = 500 * time.Millisecond
)

// lokiWriter ships each written line to Loki in the background. It never blocks or fails the
// caller: lines are dropped when the queue is full or Loki keeps refusing them.
type lokiWriter struct {
	url, user, password string
	labels              map[string]string

	client *http.Client
	queue  chan [2]string // timestamp in nanoseconds, line
	// errOut receives shipping problems. They must not go through slog, which writes back here.
	errOut  io.Writer
	dropped atomic.Int64

	ctx       context.Context // canceled when Close runs out of time
	cancel    context.CancelFunc
	closeOnce sync.Once
	closing   chan struct{}
	done      chan struct{}
}

func newLokiWriter(url, user, password, env string) *lokiWriter {
	w := newIdleLokiWriter(url, user, password, env)
	go w.run()
	return w
}

// newIdleLokiWriter returns a writer whose background loop is not started yet.
func newIdleLokiWriter(url, user, password, env string) *lokiWriter {
	ctx, cancel := context.WithCancel(context.Background())

	return &lokiWriter{
		url:      url,
		user:     user,
		password: password,
		labels:   map[string]string{"service_name": lokiServiceName, "env": env},
		client:   &http.Client{Timeout: lokiRequestTimeout},
		queue:    make(chan [2]string, lokiQueueSize),
		errOut:   os.Stderr,
		ctx:      ctx,
		cancel:   cancel,
		closing:  make(chan struct{}),
		done:     make(chan struct{}),
	}
}

// Write queues one log line; slog handlers call it once per record.
func (w *lokiWriter) Write(p []byte) (int, error) {
	// string() copies: the caller reuses p.
	entry := [2]string{strconv.FormatInt(time.Now().UnixNano(), 10), string(bytes.TrimRight(p, "\n"))}

	select {
	case w.queue <- entry:
	default:
		w.dropped.Add(1)
	}
	return len(p), nil
}

// Close sends the queued lines, giving up when ctx expires. Lines written afterwards are not sent.
func (w *lokiWriter) Close(ctx context.Context) error {
	w.closeOnce.Do(func() { close(w.closing) })
	defer w.cancel()

	select {
	case <-w.done:
		return nil
	case <-ctx.Done():
		return fmt.Errorf("flush logs to loki: %w", ctx.Err())
	}
}

func (w *lokiWriter) run() {
	defer close(w.done)

	ticker := time.NewTicker(lokiFlushInterval)
	defer ticker.Stop()

	batch := make([][2]string, 0, lokiBatchSize)
	flush := func() {
		w.send(batch)
		batch = batch[:0]
	}

	for {
		select {
		case entry := <-w.queue:
			if batch = append(batch, entry); len(batch) == lokiBatchSize {
				flush()
			}
		case <-ticker.C:
			flush()
		case <-w.closing:
			// Only what is queued now: writers may still be running.
			for range len(w.queue) {
				if batch = append(batch, <-w.queue); len(batch) == lokiBatchSize {
					flush()
				}
			}
			flush()
			return
		}
	}
}

// send pushes a batch, retrying temporary failures, and drops it when it cannot be delivered.
func (w *lokiWriter) send(batch [][2]string) {
	if n := w.dropped.Swap(0); n > 0 {
		w.report("queue full, dropped %d lines", n)
	}
	if len(batch) == 0 {
		return
	}

	body, err := json.Marshal(lokiPush{Streams: []lokiStream{{Stream: w.labels, Values: batch}}})
	if err != nil {
		w.report("dropped %d lines: %v", len(batch), err)
		return
	}

	for attempt := 1; ; attempt++ {
		retry, err := w.push(body)
		if err == nil {
			return
		}
		if !retry || attempt == lokiMaxAttempts || w.ctx.Err() != nil {
			w.report("dropped %d lines: %v", len(batch), err)
			return
		}

		select {
		case <-time.After(time.Duration(attempt) * lokiRetryDelay):
		case <-w.ctx.Done():
		}
	}
}

type lokiPush struct {
	Streams []lokiStream `json:"streams"`
}

type lokiStream struct {
	Stream map[string]string `json:"stream"`
	Values [][2]string       `json:"values"`
}

// push does one request and tells whether a failure is worth retrying.
func (w *lokiWriter) push(body []byte) (retry bool, err error) {
	req, err := http.NewRequestWithContext(w.ctx, http.MethodPost, w.url, bytes.NewReader(body))
	if err != nil {
		return false, withoutURL(err)
	}
	req.Header.Set("Content-Type", "application/json")
	if w.user != "" || w.password != "" {
		req.SetBasicAuth(w.user, w.password)
	}

	resp, err := w.client.Do(req)
	if err != nil {
		return true, withoutURL(err)
	}
	defer func() { _ = resp.Body.Close() }()

	// Reading the body lets the connection be reused; Loki explains rejections in it.
	msg, _ := io.ReadAll(io.LimitReader(resp.Body, 512))
	if resp.StatusCode/100 == 2 {
		return false, nil
	}

	retry = resp.StatusCode == http.StatusTooManyRequests || resp.StatusCode >= http.StatusInternalServerError
	return retry, fmt.Errorf("status %d: %s", resp.StatusCode, bytes.TrimSpace(msg))
}

// withoutURL strips the Loki URL from err: it is a secret and may embed credentials.
func withoutURL(err error) error {
	if urlErr, ok := errors.AsType[*url.Error](err); ok {
		return urlErr.Err
	}
	return err
}

func (w *lokiWriter) report(format string, args ...any) {
	_, _ = fmt.Fprintf(w.errOut, "loki: "+format+"\n", args...)
}
