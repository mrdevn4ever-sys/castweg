#!/bin/sh
# Print an explicit Caddy v2 site block to stdout. The operator chooses whether to activate it.
set -eu
if [ "$#" -ne 1 ] || [ "${#1}" -gt 253 ] || ! printf '%s\n' "$1" | LC_ALL=C grep -E -q '^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$'; then
  echo 'Supply one lowercase public DNS host name.' >&2
  exit 2
fi
case "$1" in *[!a-z0-9.-]*) exit 2 ;; esac
cat <<CADDY
$1 {
    header {
        Referrer-Policy no-referrer
        X-Content-Type-Options nosniff
        X-Frame-Options SAMEORIGIN
    }
    request_body {
        max_size 8KB
    }
    reverse_proxy 127.0.0.1:8080 {
        flush_interval -1
    }
}
CADDY
