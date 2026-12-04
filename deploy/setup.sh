#!/usr/bin/env bash
# Sets up a fresh Ubuntu 24.04 VM to run Doomsday's always-on services: Herald behind HTTPS, the
# Tribunal, the Variants and the keeper, with Ollama serving qwen2.5:3b for judge C and Epsilon
# (DECISIONS 020). Safe to run again: re-running pulls the latest main and restarts the services.
#
#   sudo DOMAIN=<label>.<region>.cloudapp.azure.com bash setup.sh
#
# The keys never come from git: scp .env and .env.accounts to your home folder on the VM first; this
# moves them into place (deploy/README.md).
set -euo pipefail

: "${DOMAIN:?set DOMAIN to the DNS name of the VM}"
REPO=https://github.com/Nixon-CSE/doomsday.git
APP=/opt/doomsday
RUNAS=doomsday
SERVICES=(herald tribunal variants keeper)

log() { printf '\n== %s\n' "$*"; }

log "system packages"
apt-get update -q
apt-get install -y -q git curl ca-certificates gnupg debian-keyring debian-archive-keyring apt-transport-https

# Ollama and four Node processes fit in 4 GB with little to spare: swap keeps a spike from killing one.
if ! swapon --show | grep -q /swapfile; then
  log "4 GB swap"
  fallocate -l 4G /swapfile && chmod 600 /swapfile && mkswap /swapfile && swapon /swapfile
  echo '/swapfile none swap sw 0 0' >> /etc/fstab
fi

# The Hedera Agent Kit supports Node ^22.23.4 (DECISIONS 021).
node_ok() { node -e 'const [a,b,c]=process.versions.node.split(".").map(Number);process.exit(a>22||(a===22&&(b>23||(b===23&&c>=4)))?0:1)' 2>/dev/null; }
if ! node_ok; then
  log "Node 22"
  curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
  apt-get install -y -q nodejs
  node_ok || { echo "need Node 22.23.4 or newer, got $(node -v)" >&2; exit 1; }
fi

if ! command -v caddy >/dev/null; then
  log "Caddy (HTTPS for Herald)"
  curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' | gpg --dearmor -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
  curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' > /etc/apt/sources.list.d/caddy-stable.list
  apt-get update -q && apt-get install -y -q caddy
fi

if ! command -v ollama >/dev/null; then
  log "Ollama"
  curl -fsSL https://ollama.com/install.sh | sh
fi
# The installer starts the service; give it a moment to answer before pulling.
for _ in $(seq 30); do curl -fs http://127.0.0.1:11434/api/version >/dev/null && break; sleep 2; done
ollama pull qwen2.5:3b

log "app user and code"
id -u "$RUNAS" >/dev/null 2>&1 || useradd --system --create-home --shell /usr/sbin/nologin "$RUNAS"
if [ -d "$APP/.git" ]; then
  sudo -u "$RUNAS" git -C "$APP" pull --ff-only
else
  install -d -o "$RUNAS" -g "$RUNAS" "$APP"
  sudo -u "$RUNAS" git clone "$REPO" "$APP"
fi

HOME_OF_CALLER=$(getent passwd "${SUDO_USER:-root}" | cut -d: -f6)
for f in .env .env.accounts; do
  if [ -f "$HOME_OF_CALLER/$f" ]; then mv "$HOME_OF_CALLER/$f" "$APP/$f"; fi
  if [ ! -f "$APP/$f" ]; then
    echo "missing $f: scp it to your home folder on the VM first (deploy/README.md)" >&2
    exit 1
  fi
  chown "$RUNAS:$RUNAS" "$APP/$f" && chmod 600 "$APP/$f"
done

log "dependencies and contract ABIs"
sudo -u "$RUNAS" bash -c "cd $APP && npm ci --no-audit --no-fund"
# The services read the ABIs from contracts/out, which git doesn't carry: build them here.
if [ ! -x "/home/$RUNAS/.foundry/bin/forge" ]; then
  sudo -u "$RUNAS" bash -c 'curl -fsSL https://foundry.paradigm.xyz | bash && ~/.foundry/bin/foundryup'
fi
sudo -u "$RUNAS" bash -c "cd $APP/contracts && rm -rf lib && ~/.foundry/bin/forge install foundry-rs/forge-std@v1.17.0 --no-git \
  && ~/.foundry/bin/forge install OpenZeppelin/openzeppelin-contracts@v5.7.0 --no-git && ~/.foundry/bin/forge build"

log "services"
for s in "${SERVICES[@]}"; do install -m 644 "$APP/deploy/systemd/doomsday-$s.service" /etc/systemd/system/; done
systemctl daemon-reload
for s in "${SERVICES[@]}"; do systemctl enable "doomsday-$s" >/dev/null; systemctl restart "doomsday-$s"; done

log "HTTPS: https://$DOMAIN -> Herald"
printf '%s {\n\treverse_proxy localhost:4021\n}\n' "$DOMAIN" > /etc/caddy/Caddyfile
systemctl reload caddy || systemctl restart caddy

log "done"
systemctl --no-pager --lines=0 status "${SERVICES[@]/#/doomsday-}" | grep -E '●|Active:'
echo "Herald: https://$DOMAIN/health"
