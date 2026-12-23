# Operating a Castaway server

This build uses one Node.js 24 process, a single SQLite file and the shared simulation in `web/sim.js`. The same process serves the client. No package installation, payment account, third-party database or external analytics service is needed. Start with a private group on a trusted network. The scripts do not buy hosting, register a name, modify a firewall or contact a cloud account.

## Run locally

Run these commands from the Castaway folder.

```sh
node --version
node --test test/server.test.mjs
node server.mjs
```

Open [the local game](http://127.0.0.1:8080/). Use a separate browser profile or a private window for a second guest. Create a Private duel on one device and join with the six-digit code on the other. A single browser profile shares its guest identity across tabs. Check the connection at [the health endpoint](http://127.0.0.1:8080/health).

A local file opened without the server runs solo. Start the server for the shared account, multiplayer and War Chart. The default database is `data/castaway.sqlite`, relative to the working directory. For a temporary test using no disk data, run `CASTAWAY_DB=:memory: node server.mjs` in a POSIX shell.

For a private Wi-Fi session, bind HOST to the computer's LAN IP and use that same IP with port 8080 in both browsers. Plain HTTP exposes guest credentials to anyone able to intercept the connection. Use test accounts and a network you control. Do not forward port 8080 to the internet.

| Variable | CLI default | Purpose |
| --- | --- | --- |
| HOST | 127.0.0.1 | Address to listen on. Keep loopback behind the reverse proxy. |
| PORT | 8080 | TCP port. Zero selects a free ephemeral port in local tests. |
| CASTAWAY_DB | ./data/castaway.sqlite | SQLite file controlled by the server user. |
| MAX_GAMES | 2 | Upper bound on simultaneous simulations. The managed service starts at two. This is a guard, not measured capacity. |
| TRUST_PROXY | 0 | Set to 1 only behind a local trusted reverse proxy on IPv4 loopback that overwrites the client address. |
| ALLOW_ORIGINS | Empty | Optional comma-separated exact CORS origins for controlled clients. The shipped web client needs no entry. |

## Install the service on Debian or Ubuntu

Use a clean Linux machine with systemd, curl and a system-wide Node.js 24 installation. Keep the installation outside a home directory. The installer runs the server tests and syntax checks before copying a release. Review the script before executing it as root. Do not run two processes on the same database.

```sh
sh ops/install.sh --check
sudo sh ops/install.sh --install
sudo systemctl status castaway.service
sudo journalctl -u castaway.service -n 50
curl -fsS http://127.0.0.1:8080/health
```

The second command writes a versioned release to `/opt/castaway/releases`, points `/opt/castaway/current` to it, installs a locked-down service and starts it on loopback. SQLite lives in `/var/lib/castaway/castaway.sqlite` under a systemd-managed identity. Keep default HOST and PORT for the installation health probe. Optional `/etc/castaway.env` accepts one variable per line. Restart the service after edits. The service and database remain separate from the release files.

## Optional HTTPS

Provision a domain and point its DNS to the host. Install Caddy v2 separately. The following commands prompt for the real DNS host and print a site block. Review it, merge it into the existing Caddy configuration without overwriting other sites, then validate and reload. Do this only on a host you control.

```sh
read -r -p 'Public game hostname: ' game_host
sh ops/proxy.sh "$game_host"
sudo caddy validate --config /etc/caddy/Caddyfile
sudo systemctl reload caddy
curl -fsS "https://$game_host/health"
```

Allow inbound HTTPS and the HTTP traffic required for certificate issuance. Restrict administration separately. Leave the game process bound to loopback. Enable `TRUST_PROXY=1` in the service environment for per-address limits behind Caddy. Keep response buffering off on the event stream. Exclude query strings and request bodies from proxy logs. Rehearse a real private duel, wireless reconnect and replay on two devices. A local health check alone does not verify mobile streaming.

## Backup, restore and maintenance

Back up nightly and before each update. This command uses SQLite's backup API, includes committed WAL changes, validates the result and prints a unique path.

```sh
sudo /opt/castaway/node /opt/castaway/current/ops/backup.mjs /var/lib/castaway/castaway.sqlite /var/backups/castaway
```

Keep an encrypted copy off the host with restricted access. Test the copy in an isolated temporary directory and verify a disposable account's history. For a restore, stop the service, retain the old database and both sidecar files together under a separate directory, then install the verified backup as the sole database under the original state directory with mode 0600. Preserve the state directory and its existing ownership. Start the service and verify the guest and season. A restore rolls progress back to the backup time. Never overlay a live WAL.

Deploy updates between matches. The process writes checkpoints every five simulation seconds and on clean shutdown. A hard crash may lose up to five seconds of input. The in-memory search queue and private room codes clear on restart. Active games resume from disk with a fresh 60-second reconnect grace period. Replays require the matching simulation code, so archive the matching release with each backup. Live matches and old replays cannot safely span incompatible rules changes. To roll back application code, stop the service, point the current symlink at the previous compatible release, then start and test. Do not roll code back across incompatible data-format changes.

## Authority and limits

- The server uses a 10 Hz simulation, 5 Hz side-filtered snapshots, one active match per guest and single-use 15-second stream tickets. Store the guest token privately. Only its digest is stored in SQLite. Deleting browser data can remove access. No account linking, password recovery or device attestation is provided.
- Public duels start automatically on pairing. Search widens by 50 Elo every 15 seconds from 75 to 275 and expires after 90 seconds. The three previous public opponents are excluded. Use repeatable private rooms for small groups. No robot fills a public seat. Public results and order effects commit once in one database transaction. Players may surrender a public match after 60 seconds.
- Guest accounts can found or join an open crew. Up to 24 members use a captain's pin. Joining starts a 24-hour order delay. Personal and crew orders are reserved while searching. A successful pairing spends them at match creation. An unresolved war match at midnight is voided. Territory settles in UTC. Reserve crews need more than six influence to take a neutral island, using actual duels. On season days 1 through 7 eligible groups of eight crews can be seated together.
- A guest receives up to 120 match XP plus three 20-XP tasks per UTC day. The server stores the last 30 days of matches, shows 20 in the Logbook and restricts replays to participants. A replay contains both sides' accepted inputs only after the match ends.
- This is a small, single-region deployment. There is no automatic scaling, multi-region latency routing, high-availability failover, device identity or commercial store. Before opening admission broadly, load-test simultaneous late-game armies and network churn. Measure event-loop lag, snapshot traffic and CPU headroom. Reduce MAX_GAMES whenever a simulation step risks exceeding 100 ms. Check database space, backup health and restart frequency. Public operations also need account recovery, abuse controls, moderation and deletion procedures.

## Capacity rehearsal

Run `node ops/bench.mjs 8 5400` from the source directory to simulate eight concurrent battles over nine game minutes. The harness cycles all four maps, uses two Hard computer captains and serializes both private views every second tick. It reports step latency, peak units, mean view bytes and payload rate per player. A 100 ms step exhausts the tick budget. The harness omits TLS, request handling, database commits, framing, and connection management. Its AI armies may be smaller than player armies, so use it only for preliminary comparisons. Confirm capacity on the intended host with real devices and a worst-case population before raising the process limit.


Run `node ops/crowd.mjs 2 600` for a synthetic traffic stress case. Each side has 42 Runners and 8 workers, with both armies receiving formation orders every 25 ticks. The script measures serialized private views and the size of independent level-one gzip streams. The actual server streams gzip with a flush per update when the client requests it and advertises support. Exact network bytes vary. Re-run both tests on the intended host. A two-match admission limit allows four players in two duels, with server-run Voyages also consuming match slots. Local practice consumes none. Keep encrypted backups off-host and track disk usage with a small volume.
