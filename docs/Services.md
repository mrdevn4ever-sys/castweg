# Running accounts and harbor services

This guide covers the single-region server in `server.mjs`, account storage in `ops/accounts.mjs`, the store adapters in `ops/purchases.mjs` and the connected mobile client. Start with the [server installation guide](../ops/README.md) and [mobile build instructions](../native/README.md).

## Choose an environment

| Edition | Home and progress | Checkout |
| --- | --- | --- |
| Solo HTML or default native artifact | Local to this installation. Free trials alter only this save. | Disabled |
| Browser connected to a region | Server account and server clock | Disabled |
| Connected native build | Server account and server clock | Available for a configured platform with a live catalog |

A player who signs in for the first time gets a new online harbor. A pre-existing regional account gets its first server ledger when the server upgrades. Neither process reads a local save. Returning to solo restores the separate device save.

Give sandbox and live deployments different HTTPS origins, databases, receipt keys and store credentials. Keep the server clock synchronized. Run one Node.js 24 process per database. In-memory match ownership, account indexes, tickets and reservations belong to that process. Store mode is fixed at startup.

### Set up the region

1. Run these checks from the project root before installing.

   ```sh
   node --test test/accounts.test.mjs test/server.test.mjs test/duel.test.mjs test/payments.test.mjs
   sh ops/install.sh --check
   ```

2. For a Linux systemd deployment that includes the store adapters, install the locked dependencies with the release. Keep this setting on subsequent service upgrades. An ordinary game-only installation can omit it.

   ```sh
   sudo env CASTAWAY_INSTALL_BILLING=1 sh ops/install.sh --install
   ```

   For a standalone development checkout, the equivalent dependency step is `npm ci --prefix ops/billing --ignore-scripts --no-audit --no-fund`. These libraries belong on the private server.

3. Place the region behind HTTPS. Keep port 8080 private. Allow only the required WebView origins. The paired setting is `ALLOW_ORIGINS=capacitor://localhost,https://localhost`. Leave request bodies, headers and event-ticket query strings out of logs. Keep the database, credentials, backups and service environment outside the served `web/` directory.

4. Set the following variables in the service's private environment. The supplied systemd unit reads `/etc/castaway.env`. Restrict the file to its administrator, and make the referenced files readable by the service identity. The stock unit uses a dynamic user and a persistent private state directory. Check file permissions as that identity after restarts.

| Setting | Value used by this build |
| --- | --- |
| `CASTAWAY_STORE_MODE` | Use `sandbox` for test transactions. Use `live` only in the separate production region. Unset disables the store adapters. |
| `CASTAWAY_PLAY_KEY` | Absolute path to the Google service-account JSON authorized to read purchases for the game package. |
| `CASTAWAY_APPLE_KEY` | Absolute path to the App Store server API signing private key. |
| `CASTAWAY_APPLE_KEY_ID` and `CASTAWAY_APPLE_ISSUER` | Key identifier and issuer for that key. |
| `CASTAWAY_APPLE_ID` | Positive numeric Apple app identifier. The code requires it even in sandbox. |
| `CASTAWAY_APPLE_ROOTS` | Comma-separated absolute paths to Apple root certificate files for the signed-data verifier. Use the certificate files directly. |
| `CASTAWAY_RECEIPT_KEY` | Optional base64-encoded 32-byte secret supplied from private key storage. Without it, a persistent region generates a private 32-byte file on the first verified grant. See backup requirements below. |

Only configure the providers this region will use. Ensure the service can reach the corresponding authenticated store APIs. Then restart and inspect service health.

```sh
sudo systemctl restart castaway.service
sudo journalctl -u castaway.service -n 30
curl -fsS http://127.0.0.1:8080/health
```

The health endpoint checks process availability. The signed-in `/api/status` response lists configured adapters under `stores`. These checks do not exercise a store account, product listing or real settlement. Verify them with the sandbox checklist below.

### Set up the products

The current package and bundle identifier is `ch.castaway.brokenbell`. Provision each product as a single-quantity, seven-day consumable in the applicable store. Product identifiers match the web catalog, both native implementations and the server allowlist.

| Product ID | Title | Design price in USD | Effect |
| --- | --- | ---: | --- |
| `ch.castaway.brokenbell.hands7` | Extra Hands | 1.99 | Two concurrent projects share the existing labor budget. |
| `ch.castaway.brokenbell.quick7` | Quick Rigging | 1.99 | Total labor rises from 1.00 to 1.15 hours per hour. |
| `ch.castaway.brokenbell.nets7` | Full Nets | 1.99 | All four gathering rates rise by 15%. Each material still caps at 2,400. |
| `ch.castaway.brokenbell.set7` | Harbor Set | 4.99 | Extends each of the three timers independently by seven days. |

The store's localized price controls checkout. The client requires a catalog match and a signed-in account before opening the platform purchase flow. The four products have no automatic renewal. A fresh purchase extends from the later of server time or the existing expiry. Multiple purchases never increase the rate cap.

Build the connected application using the intended HTTPS origin, run the post-sync registration for its platform and sign the device build according to the [native guide](../native/README.md). Default CI artifacts always start in solo mode. Changing identifiers requires coordinated edits to the app, platform projects, bridges, tests, server allowlist and store records.

## What the server accepts

Every protected call uses a session token in a JSON POST body. Only the account holder receives their own Home ledger and store-binding UUID. Except for the transient event ticket, keep credentials out of URLs.

| Route | Accepted action |
| --- | --- |
| `/api/login` | Create a guest, or supply an existing session token to resume or rename the account. |
| `/api/status` | Read the account, current queue or battle, season, history, Home, service expiries and configured stores. |
| `/api/home` | Use `status`, `plan` or `cancel` with project ID, `assign` with worker indexes, `preset` with a slot and save flag, or `split` with a percentage. |
| `/api/recovery` and `/api/recover` | Issue a new one-time code while signed in, then redeem a code on another installation. |
| `/api/purchase` | Present the platform and product with an iOS transaction ID or Play purchase token. |
| `/api/safety` | Block, unblock or report a player. |
| `/api/delete` | Delete the account after explicit confirmation. |

The server advances Home using its own time before each mutation. During a disconnect, it processes lane completions, changing affordability, service expiries and paused work in time order on the next access. The client displays a projection between responses. Changing the device clock, supplying stock totals or invoking a solo trial cannot grant an online benefit.

Builders split available labor 25/75, 50/50 or 75/25. A single running job receives the whole budget. If Extra Hands expires, paid-in work on the second lane pauses and is promoted when the first job finishes. Cancellation refunds its resource cost up to storage capacity, discards labor and clears dependent plans. Restoring the Net Loft unlocks two saved crew allocations. Home progress, crew assignments, time boosts and balances never enter the combat state. War Orders, matchmaking and ranked stats receive no purchase adjustment.

## Settlement, retries and refunds

1. The store associates the purchase with the signed-in region account's UUID. The iOS bridge uses the app account token. The Android bridge uses the obfuscated account identifier. Store account binding survives a game-session recovery.
2. The server retrieves the current transaction from the configured provider. It checks the package or bundle, product, quantity, environment, account association, state and time using the provider response. The device cannot choose the effect or duration. A session that changed during verification loses authorization.
3. A SQLite transaction writes the transaction fingerprint, encrypted proof and updated Home together. Repeating a verified transaction on that account returns its current outcome. Linking it to another account fails. The response has `verified`, `revoked`, `home`, `entitlements`, `accountId` and `stores`.
4. The native bridge finishes or consumes a successful payment after durable verification. Interrupted checkout remains in the platform's unfinished queue. Use **Harbor services → Check unfinished purchases** on the original game account. The app also retries on reconnect or resume. A retry reads unfinished transactions. It never initiates a new charge.
5. The server schedules each active proof for a fresh provider check after six hours. The background worker examines up to 12 due proofs per pass, starting at most once per minute. Checks are sequential. A failure schedules another attempt after 15 minutes. A verified reversal removes only the unused time attributable to that transaction. Subsequent extensions shift forward by the removed interval. Completed work and accrued materials remain. A repeated reversal has no further effect.

Expired or revoked proofs are cleared. The unique fingerprint continues to prevent replay. A deleted account's fingerprint loses its account association. The server has no public grant endpoint, refund button or payment-provider webhook receiver. Purchases and reversals can take time to reconcile during an outage or high backlog.

### Inspect the region

Use a restricted host session and a read-only SQLite connection. These queries need the SQLite CLI. Times are UTC milliseconds. The first query checks outstanding work. A persistent overdue count calls for checking provider availability, permissions and worker capacity before expanding sales.

```sh
sudo sqlite3 -readonly /var/lib/castaway/castaway.sqlite <<'SQL'
SELECT count(*) AS active_proofs,
       count(*) FILTER (WHERE nextCheck <= unixepoch()*1000) AS due,
       datetime(min(nextCheck)/1000,'unixepoch') AS earliest_check_utc
FROM purchases WHERE receipt IS NOT NULL;
SELECT kind, count(*) AS claims, sum(revoked) AS reversed
FROM purchases WHERE uid IS NOT NULL GROUP BY kind;
SELECT reason, count(*) AS reports
FROM reports GROUP BY reason;
SQL
```

The claim counts include expired transactions. Use these counts to monitor service activity only. Reconcile monetary totals directly against the applicable store reports. Do not print receipt blobs, bearer credentials, recovery digests or raw player records to support logs. A persistent verification failure warrants investigation against the original store account and region before any repeat purchase.

## Recovery and safety

- Under **Profile → Account and recovery**, create and save a private recovery code while signed in. It appears once. Only a digest is stored. A new issue replaces the preceding code, and a code expires after 180 days. The server accepts up to six issues per account per hour and 12 redemption attempts per address in ten minutes.
- On the destination installation, save its own account's code before switching. Redeeming a code consumes it and rotates the session token in the same transaction. Old stream tickets and active streams close. An active duel keeps its current reconnect deadline if it was already disconnected. Rejoin promptly. Generate a replacement code for the next transfer. A display name or payment reference cannot sign a player in.
- A block applies to new public and private duels in either direction. Existing matches, ranking entries and shared alliance records remain. Each player can block 250 accounts. The name filter covers reserved identities and a small list of prohibited phrases. Human review is still needed.
- **Player options** accepts reports of a name, abuse or suspected cheating. The service records the reporter, target, reason, target's displayed name and submission time. Repeating a category against the same player updates the existing report. Authorized staff should inspect the private `reports` table daily and track decisions separately. Reports expire after about 30 days at daily maintenance. There is no automatic penalty or staff moderation console.
- Account deletion requires the signed-in player to type `DELETE` after leaving a queue or finishing a battle. This removes the active identity, Home, recovery code, rating, personal results, reports involving that player and alliance membership. The next member inherits command. Used seasonal seats remain spent. Shared opponents keep an anonymized result and replay. Deletion does not initiate a store refund or alter separate solo progress.

## Backup and recovery drill

Use the SQLite backup command in the [operations guide](../ops/README.md). Back up the **receipt key separately**. A database backup alone is insufficient once a receipt has been encrypted.

- With the environment key, retain the same secret under protected backup control. For the default key file, protect `/var/lib/castaway/castaway.sqlite.receipts.key` separately from the database backup. The file is raw binary and requires owner-only permissions. The default name follows the database path plus `.receipts.key`.
- The service stores a key fingerprint. Once present, a missing, incorrect, linked or overly permissive key file prevents startup. A random replacement cannot recover prior data. Restore the original key and the intended database together. There is no automatic key rotation.
- Practice recovery on an isolated host with no public traffic, no provider credentials and a separate state directory. Restore the backup with its original key. Confirm the service starts, the test account can resume and its Home and match log agree with the backup. Never promote the drill database over a running region.
- For a real restore, stop writes first. Quarantine the current database and its WAL and shared-memory files, restore the verified snapshot and key, and start in isolation. A restore can roll back consumed codes, rotated tokens, deletions, claims and refunds. Independently reconcile changes since the snapshot before reopening authentication or sales. Expire backups according to the operator's retention schedule.

## Sandbox release checks

Test a signed build on each target device family against a sandbox-only region. Confirm localized prices and account binding. Exercise cancellation, pending approval, network loss following payment, app termination before native completion, repeated recovery of the same transaction, wrong-account rejection, an overlapping bundle, provider cancellation, an expired lane, account transfer and deletion. Check the on-device match state before and after. Run the restoration drill before switching to the separate production deployment. The local automated tests supply controlled provider responses and do not make purchases.

## Rebuild the combat film mix

From the project root, the optional Linux tools use Mesa GLES 3, Python 3 and FFmpeg. The Node mixer uses the same synthesizer as the game.

```sh
node ops/preview.mjs --combat=../film.mp4 --score=../combat.json
node ops/score.mjs ../combat.json ../score.wav
ffmpeg -i ../film.mp4 -i ../score.wav -map 0:v:0 -map 1:a:0 -c:v copy -c:a aac -b:a 192k -movflags +faststart -shortest ../combat-with-sound.mp4
```

The JSON timeline contains `duration` in seconds and a `cues` array. Each cue holds `time`, sound key `k`, stereo `pan` from −1 to 1 and optional `gain`. The mixer writes 48 kHz stereo PCM16. A final argument of `effects` or `music` renders an individual stem.

## Platform references

- [Google Play one-time product lifecycle](https://developer.android.com/google/play/billing/lifecycle/one-time)
- [Google Play ProductPurchaseV2 response](https://developers.google.com/android-publisher/api-ref/rest/v3/purchases.productsv2)
- [Apple App Store Server Library for Node.js](https://github.com/apple/app-store-server-library-node)
- [StoreKit unfinished transactions](https://developer.apple.com/documentation/storekit/transaction/unfinished)

Review partial refunds with real sandbox records. The current Apple adapter treats a signed revocation as reversal of the remaining time for that receipt. It does not prorate fractional revocations. Google purchase tokens must pass server-side size and character validation. Validate the accepted format against actual purchase samples before enabling checkout.
