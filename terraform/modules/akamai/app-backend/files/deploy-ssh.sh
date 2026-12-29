#!/usr/bin/env bash
# What the SSH key of GitHub Actions runs, whatever it asks for (see cloud-init.yaml.tftpl): one of
# the two commands below, exactly as written, or nothing. Installed as /usr/local/sbin/deploy-ssh.
set -euo pipefail

case "${SSH_ORIGINAL_COMMAND:-}" in
  "sudo /usr/local/sbin/deploy-backend") exec sudo /usr/local/sbin/deploy-backend ;;
  "sudo /usr/local/sbin/rotate-keys") exec sudo /usr/local/sbin/rotate-keys ;;
esac

echo "error: this key can only run deploy-backend and rotate-keys" >&2
exit 1
