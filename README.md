# Castaway • The Broken Bell

An original mobile strategy game in development. Build a shelter, send out a runner and decide whether to spend your first wood on troops or a fleet. The Shoal floods twice. Owning the crossing at low tide is only half the problem.

[Watch the 16-second 3D reel](docs/Castaway_Reel.mp4) · [Game design document](docs/Castaway_GDD_1.1.pdf) · [3D design and controls](docs/3D-Design.md) · [Test report](docs/Verification.md)

![Coastal stronghold and shipwreck](docs/Village-3D.png)

The models, rigging, tide, shadows and lighting above come from the same JavaScript and shaders used in play. The village and skirmish are staged examples without the interface. The [opening scene](docs/Landing-3D.png) uses the first player's actual starting position and visibility.

[First camp](docs/Camp-3D.png) · [Working fields](docs/Fields-3D.png) · [Harbor at night](docs/Night-3D.png) · [Army and fleet](docs/Harbor-3D.png)

![Taking the signal fire](docs/Battle-3D.png)

## Rotate the island

Open **[Castaway_Harbor.html](docs/Castaway_Harbor.html)** after downloading it. Select Driftwood, Stone, Iron or Sail. Tap **Night** and **Orbit**, drag to explore or pinch to zoom. This standalone study uses the game’s 3D renderer and requires WebGL 2. It never opens the account, changes a saved harbor or contacts the server. Rebuild it with `node ops/gallery.mjs docs/Castaway_Harbor.html` after editing the models.

## Start on Windows

1. Download the repository with **Code → Download ZIP** and extract it. Open **web/index.html** in Edge, Chrome or Firefox for local solo play. The single-file edition from the packaging command below embeds all assets. Download it before opening. File preview apps may disable JavaScript.
2. For the server, use [Node.js 24](https://nodejs.org/). The server and web client need no npm install. Double-click **Start-Windows.cmd** and visit [the local game](http://127.0.0.1:8080/) after the listening message appears.
3. For two phones, use **Play-WiFi.cmd** instead. Put the computer and both phones on a trusted private network. Select the correct private adapter, review the address and type **START**. Open the displayed address on both phones in landscape. The same flow works with a computer and one phone. Use test guests. This LAN mode uses plain HTTP and a separate save file. Keep port 8080 off the public internet.
4. Keep the server window open while playing. Press **Ctrl+C** to stop. If the phones cannot reach the computer, check Wi-Fi client isolation, the adapter and the computer’s private-network firewall permission. The launcher never changes the firewall itself.

## Win the first match

- Choose **Set sail → The First Fire**. Your teal Runner is selected. Tap the guidance strip to locate the Ridge, tap its signal fire, then use **Build → Yard** and choose a lit foundation.
- Train a Guard. Capture the Cut with your next squad. Build a Lodge when housing runs low. Select **Crew** to move a worker using **−** and **+**. The button labeled with the current age opens research.
- Tap a friendly unit, then a destination or an enemy. **Advance** fights along the route. **Hold** protects the local position. Double-tap to select a type. Hold empty ground for 280 ms, then drag to select a group. Hold a numbered button to bind a group. Drag to pan, pinch or use the mouse wheel to zoom. Twist with two fingers or use **Q** and **E** to rotate. Tap **N** to face north. The layers symbol changes the view angle. Tap the minimap to jump across the island.
- Solo battles save to this browser every five simulation seconds. Use **Save and return home** to leave a checkpoint and **Continue** to restore it. Starting another local battle replaces the previous save. Leaving without saving or finishing clears it. Live matches use the server’s own recovery system.
- After the first minute, uncontested fires score once per second. Reach 720 points, break the opposing Hall once the shield drops at 5:00 or lead at 9:00. A tie allows one extra minute. Surrender or disconnection may end a game earlier. At high tide, ships can take the Shoal.
- **Harbor** is your persistent settlement. Tap **Explore in 3D** to see the restoration from four angles. The scene reflects work completed on your device. Tap **Night** to change the lighting. Its projects run independently of the match economy. The service test at the end of the list can simulate a second lane, faster work and faster extraction. These trials change the local save only. They never charge money. **Logbook** stores recent results and replays.

## Play with a friend

On the shared server, open **Multiplayer → Create room**. On the second phone or in a separate browser profile enter the six-digit code and choose **Join**. Tabs in a single profile share an identity. Private games do not change ratings. Ranked and Conquest need real opponents. No bot replaces a human during public matchmaking. For repeat games in a very small group, use private rooms because ranked matchmaking excludes recent opponents.

Joining or founding an alliance starts a 24-hour wait for War Orders. A reserve chart supports early exploration. A competitive chart requires eight qualifying crews. See the design document for the full 28-day cycle. Guest keys, Home and local progress depend on browser storage. Deleting site data can make a guest inaccessible. A different host, browser profile or file may have a separate save.

## Project layout

| Path | Purpose |
| --- | --- |
| `web/` | WebGL 2 client, Canvas fallback, models, original paintings and adaptive audio, shared combat rules, Home ledger and local assets |
| `server.mjs` | Node.js 24, SQLite persistence, match authority, event delivery and replay |
| `ops/README.md` | Hosting instructions, private service, HTTPS, backup, restore, capacity tests and limits |
| `native/README.md` | Capacitor configuration and native packaging procedure |
| `test/` | Reproducible tests for rules, client, server, packaging and Wi-Fi selection |
| `docs/` | Editable English design document, evidence and actual game renderer samples |
| `licenses/` | Font licenses for the bundled Barlow Condensed, DM Mono and DM Sans assets |

## Reproduce the checks

Run from the extracted Castaway directory in a POSIX shell with Node.js 24. Use the same commands for source after an edit. The deployment helper tests expect a POSIX shell. Neither solo nor ordinary Windows play requires one.

```sh
node --test test/*.test.mjs
node ops/solo.mjs Castaway_Solo.html
node ops/bench.mjs 8 5400
node ops/crowd.mjs 2 600
sh ops/install.sh --check
```

On Linux with EGL, Mesa GLES 3 and Python 3, `node ops/preview.mjs ./previews --width=1600` renders the design frames. Run `node ops/preview.mjs --reel=./previews/flight.mp4 --width=1088` with FFmpeg and libx264 installed to record the staged presentation. The main simulation runs at ten updates per second.

## Art and design

Read the [editable GDD](docs/Castaway_GDD_1.1.docx) together with the [3D addendum](docs/3D-Design.md), which updates the camera and rendering specifications. [The title painting](web/wreck.png) and [the settlement concept](docs/Settlement-Concept.png) are visual references. The terrain, buildings and people are constructed as geometry at runtime. The game uses an original synthesized score, ambience and effects.

## Release status

This project includes an implemented web client and a single-region game server. The GDD describes the intended full release. GitHub Actions builds a debug APK, an unsigned iOS Simulator app and the solo HTML. See [mobile test builds](native/README.md). Distribution, performance on physical devices and public hosting remain unverified. The store is limited to free local tests of the economy. There is no commercial checkout, server-side Home ledger, linked-account recovery, full cosmetic catalog, free-text chat, moderation service or device attestation. Please read **docs/Verification.md** before planning a public release.
