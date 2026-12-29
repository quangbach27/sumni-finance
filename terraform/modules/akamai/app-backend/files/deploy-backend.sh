#!/usr/bin/env bash
# Runs a version of the backend, on the backend server. Installed as /usr/local/sbin/deploy-backend,
# one of the two commands the SSH key of GitHub Actions can run (see deploy-ssh.sh and the Deploy
# Akamai Backend workflow).
#
# Reads KEY=VALUE lines from stdin, so that no value shows in a command line: IMAGE_TAG, REGISTRY_USER
# and REGISTRY_TOKEN (to pull the image), and every variable of the backend listed below. If the new
# version does not become healthy, the previous one comes back with its previous variables.
set -euo pipefail
umask 077

APP_DIR="${APP_DIR:-/opt/sumni-finance}"
CONFIG_DIR="${CONFIG_DIR:-/etc/sumni-finance}"
HEALTH_URL="${HEALTH_URL:-http://127.0.0.1:4000/healthz}"
HEALTH_ATTEMPTS="${HEALTH_ATTEMPTS:-30}"
IMAGE=ghcr.io/quangbach27/sumni-finance/backend

DEPLOY_KEYS=(IMAGE_TAG REGISTRY_USER REGISTRY_TOKEN)
BACKEND_KEYS=(
  APP_ENV CORS_ALLOWED_ORIGINS CLIENT_IP_HEADER RATE_LIMIT_PER_SECOND RATE_LIMIT_BURST
  DB_HOST DB_PORT DB_NAME DB_USERNAME DB_PASSWORD DB_SSLMODE
  AUTH_CLIENT_ID AUTH_SECRET_KEY
)

ENV_FILE="$CONFIG_DIR/backend.env"
TAG_FILE="$APP_DIR/.env"

fail() {
  echo "error: $*" >&2
  exit 1
}

compose() {
  docker compose --project-directory "$APP_DIR" -f "$APP_DIR/compose.yml" "$@"
}

# Its output goes to a file, so that it cannot fail on a lost connection.
start_backend() {
  compose up -d --no-deps --force-recreate backend > "$WORK_DIR/compose.log" 2>&1
}

healthy() {
  local _
  for _ in $(seq "$HEALTH_ATTEMPTS"); do
    if curl -fsS --max-time 3 "$HEALTH_URL" > /dev/null 2>&1; then
      return 0
    fi
    sleep 2
  done
  return 1
}

# A lost SSH connection must not stop a deploy half way.
trap '' HUP PIPE

exec 9> "$APP_DIR/.deploy.lock"
flock -n 9 || fail "another deploy or a key rotation is running"

WORK_DIR="$(mktemp -d)"
trap 'rm -rf "$WORK_DIR"' EXIT

# 1. Read and check everything before touching anything. Never print a value.
declare -A values=()
line_number=0
while IFS= read -r line || [[ -n "$line" ]]; do
  line_number=$((line_number + 1))
  key="${line%%=*}"
  if [[ "$line" != *=* || " ${DEPLOY_KEYS[*]} ${BACKEND_KEYS[*]} " != *" $key "* ]]; then
    fail "line $line_number of the input is not a known KEY=VALUE (does a value have a line break?)"
  fi
  [[ -z "${values[$key]+set}" ]] || fail "$key is given twice"
  value="${line#*=}"
  [[ "$value" != *[[:cntrl:]]* ]] || fail "$key has a control character"
  values[$key]="$value"
done

for key in "${DEPLOY_KEYS[@]}" "${BACKEND_KEYS[@]}"; do
  [[ -n "${values[$key]:-}" ]] || fail "$key is missing or empty"
done
TAG="${values[IMAGE_TAG]}"
[[ "$TAG" =~ ^[0-9a-f]{40}$ ]] || fail "IMAGE_TAG must be a full commit SHA"

for key in "${BACKEND_KEYS[@]}"; do
  printf '%s=%s\n' "$key" "${values[$key]}"
done > "$WORK_DIR/backend.env"

# 2. Pull before stopping the running version. The login is only for this pull.
mkdir "$WORK_DIR/docker"
printf '%s' "${values[REGISTRY_TOKEN]}" |
  DOCKER_CONFIG="$WORK_DIR/docker" docker login ghcr.io \
    --username "${values[REGISTRY_USER]}" --password-stdin > /dev/null 2>&1 ||
  fail "cannot log in to ghcr.io"
DOCKER_CONFIG="$WORK_DIR/docker" docker pull --quiet "$IMAGE:$TAG" ||
  fail "cannot pull $IMAGE:$TAG, the running version is unchanged"

# 3. Switch.
previous_tag=""
if [[ -f "$TAG_FILE" && -f "$ENV_FILE" ]]; then
  previous_tag="$(sed -n 's/^BACKEND_TAG=//p' "$TAG_FILE")"
  cp "$TAG_FILE" "$WORK_DIR/previous.tag"
  cp "$ENV_FILE" "$WORK_DIR/previous.env"
fi

mv "$WORK_DIR/backend.env" "$ENV_FILE"
echo "BACKEND_TAG=$TAG" > "$TAG_FILE"

if start_backend && healthy; then
  echo "backend $TAG is running"
  # Keep the previous image for a quick rollback, and remove older ones.
  docker image ls "$IMAGE" --format '{{.Tag}}' | while read -r old_tag; do
    if [[ "$old_tag" != "$TAG" && "$old_tag" != "$previous_tag" ]]; then
      docker image rm "$IMAGE:$old_tag" > /dev/null || true
    fi
  done
  exit 0
fi

# 4. Roll back. The output of the failed version is in the logs, which may hold private data.
echo "error: backend $TAG did not become healthy, see its logs (journalctl CONTAINER_NAME=sumni-finance-backend, or Loki)" >&2 || true
cat "$WORK_DIR/compose.log" >&2 || true
if [[ -z "$previous_tag" ]]; then
  compose rm --stop --force backend > /dev/null 2>&1 || true
  rm -f "$ENV_FILE" "$TAG_FILE"
  fail "there is no previous version to go back to, the backend is stopped"
fi
mv "$WORK_DIR/previous.env" "$ENV_FILE"
mv "$WORK_DIR/previous.tag" "$TAG_FILE"
if start_backend && healthy; then
  fail "went back to $previous_tag"
fi
fail "went back to $previous_tag, but it is not healthy either"
