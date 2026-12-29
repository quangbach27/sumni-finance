#!/usr/bin/env bash
# Dumps the database, encrypts the dump and uploads it to R2 as daily/<time>.dump.age, on the backend
# server. Installed as /usr/local/sbin/backup-db and run every night by backup-db.timer. Rules of the
# bucket keep a dump from being changed or deleted for some weeks, then delete it.
#
# The database login is the backend's (backend.env). backup.env holds the rest. Only the owner of the
# private age key, which is not on this server, can read an uploaded dump.
set -euo pipefail
umask 077

CONFIG_DIR="${CONFIG_DIR:-/etc/sumni-finance}"
POSTGRES_IMAGE=postgres:18-alpine # the major version of the server
RCLONE_IMAGE=rclone/rclone:1.76.1

# The files are read as they are, like Docker does: quotes and "$" are part of the value.
setting() { # file key
  sed -n "s/^$2=//p" "$CONFIG_DIR/$1" | tail -n 1
}

# Posts to Slack. A problem with Slack never fails the backup. No data or secrets in the text.
notify() { # text
  local webhook
  webhook="$(setting backup.env SLACK_WEBHOOK_URL || true)"
  [[ -n "$webhook" ]] || return 0
  # The URL is a secret: pass it on stdin, not in the command line.
  curl -fsS --max-time 15 --output /dev/null --config - \
    -H 'Content-Type: application/json' -d "{\"text\": \"sumni-finance: $1\"}" \
    <<< "url = \"$webhook\"" || echo "error: cannot post to Slack" >&2
}

WORK_DIR="$(mktemp -d -p "${TMPDIR:-/var/tmp}" backup-db.XXXXXX)"
NAME="$(date -u +%Y-%m-%dT%H%M%SZ).dump"

finish() {
  local status=$?
  trap - EXIT
  rm -rf "$WORK_DIR"
  if [[ $status -ne 0 ]]; then
    echo "error: the database backup $NAME failed" >&2
    notify ":x: database backup $NAME failed after ${SECONDS}s. See: journalctl -u backup-db"
  fi
  exit "$status"
}
trap finish EXIT
trap 'exit 143' TERM # systemd stops it, for example after a timeout

notify "database backup $NAME started"

for item in backend.env:DB_{HOST,PORT,NAME,USERNAME,PASSWORD,SSLMODE} \
  backup.env:R2_{ENDPOINT,BUCKET,ACCESS_KEY_ID,SECRET_ACCESS_KEY} backup.env:AGE_RECIPIENT; do
  if [[ -z "$(setting "${item%%:*}" "${item#*:}")" ]]; then
    echo "error: ${item#*:} is missing in $CONFIG_DIR/${item%%:*}" >&2
    exit 1
  fi
done

PGHOST="$(setting backend.env DB_HOST)"
PGPORT="$(setting backend.env DB_PORT)"
PGDATABASE="$(setting backend.env DB_NAME)"
PGUSER="$(setting backend.env DB_USERNAME)"
PGPASSWORD="$(setting backend.env DB_PASSWORD)"
PGSSLMODE="$(setting backend.env DB_SSLMODE)"
RCLONE_CONFIG_R2_ENDPOINT="$(setting backup.env R2_ENDPOINT)"
RCLONE_CONFIG_R2_ACCESS_KEY_ID="$(setting backup.env R2_ACCESS_KEY_ID)"
RCLONE_CONFIG_R2_SECRET_ACCESS_KEY="$(setting backup.env R2_SECRET_ACCESS_KEY)"
R2_BUCKET="$(setting backup.env R2_BUCKET)"
AGE_RECIPIENT="$(setting backup.env AGE_RECIPIENT)"
export PGHOST PGPORT PGDATABASE PGUSER PGPASSWORD PGSSLMODE \
  RCLONE_CONFIG_R2_ENDPOINT RCLONE_CONFIG_R2_ACCESS_KEY_ID RCLONE_CONFIG_R2_SECRET_ACCESS_KEY

# "-e NAME" takes the value from the environment. The dump goes through stdout, which must not reach
# the log driver: it would put the whole database in the logs.
docker run --rm --log-driver none \
  -e PGHOST -e PGPORT -e PGDATABASE -e PGUSER -e PGPASSWORD -e PGSSLMODE \
  "$POSTGRES_IMAGE" pg_dump --format=custom > "$WORK_DIR/$NAME"

# Read and unpack all of it, which fails if the dump is cut off or damaged. (--list would only read
# the table of contents at the start.)
docker run --rm --interactive --log-driver none "$POSTGRES_IMAGE" \
  pg_restore --file=/dev/null < "$WORK_DIR/$NAME" || {
  echo "error: the dump is cut off or damaged" >&2
  exit 1
}
docker run --rm --interactive --log-driver none "$POSTGRES_IMAGE" \
  pg_restore --list < "$WORK_DIR/$NAME" > "$WORK_DIR/contents.txt"
grep -q 'TABLE DATA' "$WORK_DIR/contents.txt" || {
  echo "error: the dump has no data" >&2
  exit 1
}

mkdir "$WORK_DIR/upload"
age --encrypt --recipient "$AGE_RECIPIENT" --output "$WORK_DIR/upload/$NAME.age" "$WORK_DIR/$NAME"
rm "$WORK_DIR/$NAME"

# rclone compares the checksum after the upload. The key cannot list or create buckets.
docker run --rm --log-driver none -v "$WORK_DIR/upload:/upload:ro" \
  -e RCLONE_CONFIG_R2_TYPE=s3 -e RCLONE_CONFIG_R2_PROVIDER=Cloudflare \
  -e RCLONE_CONFIG_R2_NO_CHECK_BUCKET=true \
  -e RCLONE_CONFIG_R2_ENDPOINT -e RCLONE_CONFIG_R2_ACCESS_KEY_ID -e RCLONE_CONFIG_R2_SECRET_ACCESS_KEY \
  "$RCLONE_IMAGE" copyto "/upload/$NAME.age" "r2:$R2_BUCKET/daily/$NAME.age"

SIZE="$(stat -c %s "$WORK_DIR/upload/$NAME.age" | numfmt --to=iec)"
echo "uploaded daily/$NAME.age ($SIZE)"
notify ":white_check_mark: database backup succeeded: daily/$NAME.age ($SIZE, ${SECONDS}s)"
