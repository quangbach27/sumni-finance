#!/usr/bin/env bash
# Sends files/ to the running backend server and installs it there. The first start does this through
# cloud-init, which Terraform does not apply again to an existing server. Safe to run again: it never
# changes an env file, and leaves the running backend alone.
# Usage: update.sh <user@host> [ssh options...]
set -euo pipefail

if [[ $# -lt 1 || "$1" == -* ]]; then
  echo "usage: $0 <user@host> [ssh options...]" >&2
  exit 2
fi
TARGET="$1"
shift

cd "$(dirname "$0")/files"

# The first start may still be running. "cloud-init status" also fails on warnings: install.sh checks
# what it needs.
# shellcheck disable=SC2016 # expanded on the server
COPYFILE_DISABLE=1 tar czf - --exclude '.*' -- * | ssh "$@" "$TARGET" '
  set -eu
  dir="$(mktemp -d)"
  trap "rm -rf \"$dir\"" EXIT
  tar xzf - -C "$dir"
  cloud-init status --wait > /dev/null || true
  sudo rm -rf /opt/sumni-finance/setup
  sudo install -d -m 0755 /opt/sumni-finance/setup
  sudo install -m 0755 "$dir"/* /opt/sumni-finance/setup/
  sudo bash /opt/sumni-finance/setup/install.sh
'
