# Castaway • The Broken Bell

An original mobile strategy game in development. Build a shelter, send out a runner and decide whether to spend your first wood on troops or a fleet. The Shoal floods twice. Owning the crossing at low tide is only half the problem.

[Android gameplay screen](docs/Android.png) · [Build menu](docs/Android-Build.png) · [See damage at half speed](docs/Impacts.mp4) · [Watch the combat film with sound](docs/Combat.mp4) · [Explore a fight](docs/Castaway_Theater.html) · [Game design document](docs/Castaway_GDD_1.1.pdf) · [3D design and controls](docs/3D-Design.md) · [Test report](docs/Verification.md)

![Shield bearer, archer and axe fighter](docs/Sentinels-3D.png)

Download and open **[Castaway_Theater.html](docs/Castaway_Theater.html)** in a browser with WebGL 2. Try **Next hit**. Drag around the paused scene, pinch to inspect the soldiers, or set the speed to ¼×. The readout shows the health actually removed. **Patrol**, **Melee**, **Siege** and **Fleet** are repeatable encounters. The theater works offline and never touches a player save.

[Watchtower breach](docs/Breach-3D.png) · [Naval guns](docs/Broadside-3D.png) · [Close combat](docs/Clash-3D.png)

![Coastal stronghold and shipwreck](docs/Village-3D.png)

The models, rigging, tide, shadows and lighting above come from the same JavaScript and shaders used in play. The village and skirmish are staged examples without the interface. The [opening scene](docs/Landing-3D.png) uses the first player's actual starting position and visibility.

[First camp](docs/Camp-3D.png) · [Working fields](docs/Fields-3D.png) · [Harbor at night](docs/Night-3D.png) · [Army and fleet](docs/Harbor-3D.png)

![Taking the signal fire](docs/Battle-3D.png)

## Rotate the island

Open **[Castaway_Harbor.html](docs/Castaway_Harbor.html)** after downloading it. Select Driftwood, Stone, Iron or Sail. Tap **Night** and **Orbit**, drag to explore or pinch to zoom. This standalone study uses the game’s 3D renderer and requires WebGL 2. It never opens the account, changes a saved harbor or contacts the server. Rebuild it with `node ops/gallery.mjs docs/Castaway_Harbor.html` after editing the models.

## Start on Windows

The small PC and private-network kit includes both viewers, the game, Windows launchers and a single-region server. Read [Play.txt](docs/Play.txt). To package the kit from a source checkout with Python 3, run `python ops/package-play.py Castaway_Play.zip` once in the root. The packager accepts an explicit list of runtime files and checks archive integrity.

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
- **Harbor** is your persistent settlement. Tap **Explore in 3D** to see the restoration from five angles. Use **Scout** for a close view. The scene reflects your current harbor. Tap **Night** to change the lighting. Its projects run independently of the match economy. Solo service trials are free and local. Connected builds check the platform store and the server before displaying a purchase action. Ranked duels and War Orders always use the same match rules. **Logbook** stores recent results and replays.

## Play with a friend

On the shared server, open **Multiplayer → Create room**. On the second phone or in a separate browser profile enter the six-digit code and choose **Join**. Tabs in a single profile share an identity. Private games do not change ratings. Ranked and Conquest need real opponents. No bot replaces a human during public matchmaking. For repeat games in a very small group, use private rooms because ranked matchmaking excludes recent opponents.

Joining or founding an alliance starts a 24-hour wait for War Orders. A reserve chart supports early exploration. A competitive chart requires eight qualifying crews. See the design document for the full 28-day cycle. Open **Profile → Account and recovery** before switching devices. Save the one-use code privately. Using it replaces the guest sign-in key and transfers access to that region’s account. The server owns online progress. Solo saves and device preferences stay local.

## Through the fourth age

A match opens in Driftwood. Add a Yard for Stone, then a Range or Dock for Iron. To reach Sail, build both the Forge and Dock, gather iron and keep your Hall queue clear after 5:00. At home, complete Stone Hearth, Iron Slip and Sail Hall to change the appearance of the restored port. No ranked start inherits a Home age.

**Voyages** has eight linked battles. After Last Safe Water, choose **Seven ships home** to see the ending. The journal preserves the chapters you have reached. **Pilot of the Sound** rewards all eight brass seals. Completing the 19 permanent harbor projects unlocks **Keeper of the Light** and the repeatable Lantern Feast. Equip profile marks under **Captain’s marks**.

## Project layout

| Path | Purpose |
| --- | --- |
| `web/` | WebGL 2 client, Canvas fallback, models, original paintings and adaptive audio, shared combat rules, Home ledger and local assets |
| `docs/Services.md` | Online account recovery, reports, deletion, purchase verification, refunds and operating requirements |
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
node ops/theater.mjs Castaway_Theater.html
node ops/render-check.mjs
node ops/economy-check.mjs
node ops/bench.mjs 8 5400
node ops/crowd.mjs 2 600
sh ops/install.sh --check
```

On Linux with EGL, Mesa GLES 3 and Python 3, `node ops/preview.mjs ./previews --width=1600` renders the design frames. Use the [film and sound commands](docs/Services.md) with FFmpeg and libx264 for the new 14-second sequence. The original coastal reel remains an archive of the earlier character models. The main simulation runs at ten updates per second.

## Art and design

Read the [editable GDD](docs/Castaway_GDD_1.1.docx) together with the [3D addendum](docs/3D-Design.md), which updates the camera and rendering specifications. [The title painting](web/wreck.png) and [the settlement concept](docs/Settlement-Concept.png) are visual references. The terrain, buildings and people are constructed as geometry at runtime. The game uses an original synthesized score, ambience and effects.

## Release status

The [combat workflow](https://github.com/mrdevn4ever-sys/castweg/actions/runs/51301318554) targets a solo HTML file, Android debug APK and unsigned iOS Simulator build. The standard packages operate offline. Run the included region for live matches. A connected native build needs a configured HTTPS origin. No public region, store listing, production signing, live billing or physical device certification is implied.

[Running accounts and harbor services](docs/Services.md) describes the isolated server ledger, account transfer, report intake and store integrations. Store transactions require signed device tests against provider sandboxes. The project includes profile decorations, block controls and reports. A staffed moderation operation, platform attestation and public service availability remain outside the tested build. Read the [release limits](docs/Verification.md) before operating a public region.
