#!/usr/bin/env bash
# Installs the files next to it on the backend server. Runs as root: on the first start (cloud-init),
# from update.sh, and as "sudo server-setup" after changing cloudflared.env. Safe to run again.
set -euo pipefail

APP_DIR=/opt/sumni-finance
CONFIG_DIR=/etc/sumni-finance

cd "$(dirname "$(readlink -f "$0")")"
[[ $EUID -eq 0 ]] || { echo "error: run as root" >&2; exit 1; }

ln -sf "$PWD/install.sh" /usr/local/sbin/server-setup
install -d -m 0755 "$APP_DIR"
install -d -m 0700 "$CONFIG_DIR"
# Written by cloud-init on the first start. The other env files come from the workflows.
if [[ ! -e "$CONFIG_DIR/cloudflared.env" ]]; then
  install -m 0600 cloudflared.env.example "$CONFIG_DIR/cloudflared.env"
fi

# The tunnel comes first, because SSH depends on it. A running one is not restarted: that would cut
# the SSH session this may run in.
UNIT=/etc/systemd/system/cloudflared.service
tunnel_changed=""
if ! cmp -s cloudflared.service "$UNIT" || [[ "$CONFIG_DIR/cloudflared.env" -nt "$UNIT" ]]; then
  tunnel_changed=yes
fi
install -m 0644 cloudflared.service block-metadata.service backup-db.service backup-db.timer /etc/systemd/system/
systemctl daemon-reload
if ! grep -q '^TUNNEL_TOKEN=.' "$CONFIG_DIR/cloudflared.env"; then
  echo "TODO: fill in $CONFIG_DIR/cloudflared.env (sudoedit), then run: sudo server-setup"
elif systemctl is-active --quiet cloudflared; then
  if [[ -n "$tunnel_changed" ]]; then
    echo "TODO: the tunnel has new settings. This cuts SSH connections through it: sudo systemctl restart cloudflared"
  fi
else
  systemctl enable --now cloudflared
fi

docker compose version > /dev/null || {
  echo "error: Docker is not installed, see /var/log/cloud-init-output.log" >&2
  exit 1
}

# Before any container starts. Docker brought iptables.
systemctl enable --now block-metadata

install -m 0644 compose.yml config.alloy "$APP_DIR/"
install -m 0755 deploy-backend.sh /usr/local/sbin/deploy-backend
install -m 0755 deploy-ssh.sh /usr/local/sbin/deploy-ssh
install -m 0755 rotate-keys.sh /usr/local/sbin/rotate-keys
install -m 0755 backup-db.sh /usr/local/sbin/backup-db

if grep -qs '^PROM_URL=.' "$CONFIG_DIR/alloy.env"; then
  docker compose --project-directory "$APP_DIR" up -d --no-deps alloy
  # config.alloy is mounted, so a change to it does not restart the container by itself.
  docker restart alloy > /dev/null
else
  # One that already runs keeps its old config until then.
  echo "TODO: run the Rotate Server Keys workflow (alloy), which starts Alloy with this config"
fi

if [[ -e "$CONFIG_DIR/backup.env" ]]; then
  systemctl enable --now backup-db.timer
else
  echo "Backups start with the first run of the Rotate Server Keys workflow"
fi

echo "installed"
