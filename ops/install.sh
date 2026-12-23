#!/bin/sh
# Check locally or install a release into a private systemd service. Never opens a public port.
set -eu
cd "$(dirname "$0")/.."
case "${1:---check}" in
  --check|--install) ;;
  *) printf '%s\n' 'Usage: sh ops/install.sh [--check | --install]' >&2; exit 2 ;;
esac
node_bin=$(command -v node) || { echo 'Install Node.js 24 first.' >&2; exit 1; }
node -e 'if (process.versions.node.split(".")[0] !== "24") process.exit(1);require("node:sqlite")' ||
  { echo 'Node.js 24 with built-in SQLite is required.' >&2; exit 1; }
for f in web/index.html web/sim.js web/app.js web/art.js web/home.js web/style.css server.mjs ops/world.mjs; do
  test -s "$f" || { echo "Missing $f" >&2; exit 1; }
done
for f in server.mjs ops/*.mjs web/*.js; do node --check "$f"; done
node --test test/server.test.mjs
if [ "${1:---check}" = --check ]; then echo 'Local server checks passed. No installation performed.'; exit 0; fi
test "$(id -u)" = 0 || { echo 'Use root for --install.' >&2; exit 1; }
command -v systemctl >/dev/null
command -v curl >/dev/null
case "$node_bin" in /root/*|/home/*) echo 'Node must be installed outside a home directory.' >&2; exit 1 ;; esac
base=/opt/castaway
install -d -m 0755 "$base/releases"
release=$(mktemp -d "$base/releases/$(date -u +%Y%m%d-%H%M%S).XXXXXX")
install -d "$release/ops"
install -m 0644 server.mjs "$release"
install -m 0644 ops/world.mjs ops/accounts.mjs ops/purchases.mjs ops/backup.mjs "$release/ops"
install -d "$release/ops/billing"
install -m 0644 ops/billing/package*.json "$release/ops/billing"
if [ "${CASTAWAY_INSTALL_BILLING:-0}" = 1 ]; then (cd "$release/ops/billing" && npm ci --ignore-scripts --omit=dev --no-audit --no-fund); fi
cp -R web "$release/web"
chmod -R u=rwX,go=rX "$release"
ln -sfn "$node_bin" "$base/node"
ln -sfn "$release" "$base/current.new"
mv -Tf "$base/current.new" "$base/current"
install -m 0644 ops/castaway.service /etc/systemd/system/castaway.service
systemctl daemon-reload
systemctl enable castaway.service
systemctl restart castaway.service
i=0
until curl -fsS http://127.0.0.1:8080/health; do
  i=$((i+1))
  if [ "$i" -ge 15 ]; then echo 'Inspect journalctl -u castaway.service.' >&2; exit 1; fi
  sleep 1
done
printf '\n%s\n' "Running $release on loopback."
