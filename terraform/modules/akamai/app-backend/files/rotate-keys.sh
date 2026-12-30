#!/usr/bin/env bash
# Replaces the keys of the backup and of Alloy, on the backend server. Installed as
# /usr/local/sbin/rotate-keys and run by the Rotate Server Keys workflow. The first run creates the
# files. The backend is never touched: its variables belong to deploy-backend.
#
# Reads KEY=VALUE lines from stdin, so that no value shows in a command line: TARGET (backup, alloy
# or all) and every key of that target listed below.
set -euo pipefail
umask 077

APP_DIR="${APP_DIR:-/opt/sumni-finance}"
CONFIG_DIR="${CONFIG_DIR:-/etc/sumni-finance}"
ALLOY_WAIT="${ALLOY_WAIT:-10}"

BACKUP_KEYS=(R2_ENDPOINT R2_BUCKET R2_ACCESS_KEY_ID R2_SECRET_ACCESS_KEY AGE_RECIPIENT)
ALLOY_KEYS=(LOKI_URL LOKI_USER LOKI_PASSWORD PROM_URL PROM_USER PROM_PASSWORD)

fail() {
  echo "error: $*" >&2
  exit 1
}

compose() {
  docker compose --project-directory "$APP_DIR" -f "$APP_DIR/compose.yml" "$@"
}

# A lost SSH connection must not stop this half way.
trap '' HUP PIPE

# The lock of deploy-backend, so that the two never overlap.
exec 9> "$APP_DIR/.deploy.lock"
flock -n 9 || fail "a deploy or another rotation is running"

# Next to the files it replaces, so that mv is atomic.
WORK_DIR="$(mktemp -d -p "$CONFIG_DIR" .rotate.XXXXXX)"
trap 'rm -rf "$WORK_DIR"' EXIT

# 1. Read and check everything before touching anything. Never print a value.
declare -A values=()
line_number=0
while IFS= read -r line || [[ -n "$line" ]]; do
  line_number=$((line_number + 1))
  key="${line%%=*}"
  if [[ "$line" != *=* || " TARGET ${BACKUP_KEYS[*]} ${ALLOY_KEYS[*]} " != *" $key "* ]]; then
    fail "line $line_number of the input is not a known KEY=VALUE (does a value have a line break?)"
  fi
  [[ -z "${values[$key]+set}" ]] || fail "$key is given twice"
  value="${line#*=}"
  [[ "$value" != *[[:cntrl:]]* ]] || fail "$key has a control character"
  values[$key]="$value"
done

TARGET="${values[TARGET]:-}"
case "$TARGET" in
  backup) required=("${BACKUP_KEYS[@]}") ;;
  alloy) required=("${ALLOY_KEYS[@]}") ;;
  all) required=("${BACKUP_KEYS[@]}" "${ALLOY_KEYS[@]}") ;;
  *) fail "TARGET must be backup, alloy or all" ;;
esac
for key in "${required[@]}"; do
  [[ -n "${values[$key]:-}" ]] || fail "$key is missing or empty"
done
for key in "${!values[@]}"; do
  [[ " TARGET ${required[*]} " == *" $key "* ]] || fail "$key does not belong to the target $TARGET"
done

write_env() { # file key...
  local file="$1" key
  shift
  for key in "$@"; do
    printf '%s=%s\n' "$key" "${values[$key]}"
  done > "$WORK_DIR/$file"
}

# In double quotes, a curl config needs these two characters escaped.
curl_quote() {
  local text="${1//\\/\\\\}"
  printf '"%s"' "${text//\"/\\\"}"
}

# Pushes nothing, which is enough for the service to check the login.
check_login() { # LOKI|PROM curl-options...
  local name="$1" status
  shift
  status="$(
    {
      printf 'url = %s\n' "$(curl_quote "${values[${name}_URL]}")"
      printf 'user = %s\n' "$(curl_quote "${values[${name}_USER]}:${values[${name}_PASSWORD]}")"
    } | curl -sS --max-time 15 --output /dev/null --write-out '%{http_code}' --config - "$@"
  )" || true
  case "$status" in
    2?? | 400 | 422) ;; # 400 and 422: the login is fine, the empty push is not
    401 | 403) fail "${name}_URL refuses the login ($status), nothing was changed" ;;
    404) fail "there is nothing at ${name}_URL (404), nothing was changed" ;;
    *) echo "warning: could not check the login of ${name}_URL, it answered ${status:-nothing}" >&2 ;;
  esac
}

if [[ "$TARGET" != alloy ]]; then
  [[ "${values[R2_ENDPOINT]}" == https://* ]] || fail "R2_ENDPOINT must start with https://"
  # A private key (AGE-SECRET-KEY-...) must never be stored here.
  [[ "${values[AGE_RECIPIENT]}" == age1* ]] || fail "AGE_RECIPIENT must be a public key (age1...)"
  age --encrypt --recipient "${values[AGE_RECIPIENT]}" < /dev/null > /dev/null 2>&1 ||
    fail "age does not accept AGE_RECIPIENT"
  write_env backup.env "${BACKUP_KEYS[@]}"
fi

if [[ "$TARGET" != backup ]]; then
  [[ "${values[LOKI_URL]}" == https://*/loki/api/v1/push ]] ||
    fail "LOKI_URL must be the full push URL: https://<host>/loki/api/v1/push"
  [[ "${values[PROM_URL]}" == https://*/api/prom/push ]] ||
    fail "PROM_URL must be the full push URL: https://<host>/api/prom/push"
  check_login LOKI -H 'Content-Type: application/json' -d '{"streams":[]}'
  check_login PROM -H 'Content-Type: application/x-protobuf' -d ''
  write_env alloy.env "${ALLOY_KEYS[@]}"
fi

# 2. Alloy first: if it fails, nothing has changed.
start_alloy() {
  compose up -d --no-deps --force-recreate alloy > "$WORK_DIR/compose.log" 2>&1 || return 1
  sleep "$ALLOY_WAIT"
  # Docker restarts a container that crashes, so "running" alone is not enough.
  [[ "$(docker inspect --format '{{.State.Running}} {{.RestartCount}}' alloy 2> /dev/null)" == "true 0" ]]
}

if [[ "$TARGET" != backup ]]; then
  if [[ -f "$CONFIG_DIR/alloy.env" ]]; then
    cp "$CONFIG_DIR/alloy.env" "$WORK_DIR/previous.env"
  fi
  mv "$WORK_DIR/alloy.env" "$CONFIG_DIR/alloy.env"
  if ! start_alloy; then
    echo "error: Alloy does not start with the new keys (journalctl CONTAINER_NAME=alloy)" >&2
    cat "$WORK_DIR/compose.log" >&2
    if [[ ! -f "$WORK_DIR/previous.env" ]]; then
      compose rm --stop --force alloy > /dev/null 2>&1 || true
      rm -f "$CONFIG_DIR/alloy.env"
      fail "there are no previous keys to go back to, Alloy is stopped"
    fi
    mv "$WORK_DIR/previous.env" "$CONFIG_DIR/alloy.env"
    start_alloy || fail "went back to the previous keys, but Alloy does not start with them either"
    fail "went back to the previous keys"
  fi
fi

# 3. The next backup reads the new file.
if [[ "$TARGET" != alloy ]]; then
  mv "$WORK_DIR/backup.env" "$CONFIG_DIR/backup.env"
  systemctl enable --now backup-db.timer
fi

echo "rotated $TARGET"
