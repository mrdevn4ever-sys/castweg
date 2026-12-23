# Castaway • Verification and release limits

The checks ran on a Linux development host with Node.js 24.24.0. The raw results are in **tests.txt**. All account and match checks use temporary local data. No external server, hardware purchase, audience acquisition or store account was commissioned.

## Combat build

[Workflow 51301318554](https://github.com/mrdevn4ever-sys/castweg/actions/runs/51301318554) packages [2530575](https://github.com/mrdevn4ever-sys/castweg/commit/253057566f17284bff383fcd6fdf600de09a1117). **131 of 131** local tests passed. The CI solo HTML matched the standalone package byte for byte. Its SHA-256 digest is `0c4846eaa4684357b23b3d17376f818f89771bb88e0a4bcad92acba56e947ce7`. The offline builds have no configured region or active payment bridge.

The Android debug build passed APK signature verification on the runner. A separate archive check compared all 23 web files with this source revision, accounting for the native bootstrap. The APK digest is `299ebe095f42f4536b29f8848d2fdfc7d40c973ca45169c2ec3aecc53bb45bee`. The 37-file LAN kit passed a clean extraction test, served its linked assets and paired two distinct guest identities in a private room on loopback. Its Windows launchers and phone networking require a hardware check.

The packaged application reported a cold launch on the API 34 virtual device in 4.56 seconds. That emulator process crashed while acquiring a screenshot. See the [separate device check](https://github.com/mrdevn4ever-sys/castweg/actions/runs/51302451255) for a repeat with direct SwiftShader and on-device capture. That test passed and recorded the [first voyage](Android.png) on a 720 × 1440 Android 14 emulator. The earlier triangular material artifacts are absent. The capture seven seconds after the Build tap still showed the battle, so that tap alone does not prove the menu opened. The [repeat check](https://github.com/mrdevn4ever-sys/castweg/actions/runs/51303551039) used exactly the same signed debug package. The [construction screen](Android-Build.png) now shows the available Yard at 60 wood for 15 seconds and Lodge at 40 wood for 10 seconds. Range, Dock and Watch require Stone. The Android UiAutomation helper recorded a file descriptor error and did not read the live menu, so this finding comes from reviewing the screenshot. The app remained running. The capture sequence includes deliberate waits and software rendering. It does not establish device input latency.

The package digest above distinguishes this build from the previous version whose terrain shader interpolated material IDs. The new shader passes a flat integer surface type. The iOS Simulator job in run 51301318554 was cancelled while queued for a macOS runner. No Apple artifact was produced for this revision.

## What ran

| Area | Evidence |
| --- | --- |
| Rules | Four symmetric maps, opening through Sail, worker reassignment, refunds, reach, terrain, counters, combat, weather, fog, wildlife, captures, ties, AI, eight scripted voyages and replay |
| Campaign | Eight mission-specific strategies each win and earn their optional brass seal through legal orders. A separate end-of-campaign checkpoint tests the journal, ending, mark and reload. |
| Combat | Hand and weapon pose checks, four ages, net damage and overkill, hidden casualties, double release, buffered contact deduplication, partial visibility, death, rubble, dust and shader input. |
| Accounts | Online restoration, transfer between clients, recovery expiry, deletion, reports, bans from mutual matchmaking, SQL rollback, key restoration and migration. |
| Commerce | Mobile bridge tests and synthetic provider responses cover all four products, identity, exact quantity, environment, revocation, duplicate claims, interrupted fulfillment and expiry. No transactions were placed. See [Services](Services.md). |
| Harbor | Every free project, resource ceilings, plan cancellation, saved progress, seven-day benefits, second lane, shared 115% limit, timed expiry, pause, exact resumption and offline catch-up |
| Client | In-process input handlers for solo landing, placement, training, research, services, save state and replays. Simulated controls exercise a cold restart from a saved battle, harbor tour, camera gestures, placement, context loss and restoration. The client uses a test graphics adapter for command submission. |
| Online | Two isolated client instances, real local HTTP, compressed event streams, private duels, War vs Ranked matchmaking, rating and influence, streamed voyage, guest restrictions, reconnect, restart, backup and rollback checks |
| Season | 33-island graph, simultaneous claims, broken routes, ties, UTC rollover, chart awards and season resets with a synthetic clock |
| Packaging | Single-file asset completeness, script parsing, native asset staging, configured origins, local HTTP delivery, LAN address selection and service script preflight |
| 3D | Four maps, camera projection through both tide states, finite mesh buffers, actor motion, visibility checks and geometry for each unit and building. See [the 3D notes](3D-Design.md). |
| Audio | Synthesized music and effect scheduling, mute settings, reduced effects and page visibility with test audio and canvas adapters. |
| Artwork | Eleven 1600 × 900 frames and a 14-second 1600 × 900 combat master at 24 fps with stereo sound rendered through Mesa GLES 3 with game shaders and 4× MSAA. The harbor, farm, night and battle arrangements are staged. The camp uses an empty Home ledger. Landing uses player fog. No HUD is composited. Settlement-Concept is a painting. Camp, Lantern-Feast and Sounding-Bay are earlier Canvas studies. |

## Balance and coherence

| Check | Finding and consequence |
| --- | --- |
| Match and Home age | Players can finish the campaign before the permanent port reaches Sail. Battles open with equal supplies and independent research. |
| Seven-day service set | Extra Hands shares one budget. Quick Rigging permits 1.15 total hours of construction per real hour. Full Nets permits 1.15 times extraction. Concurrent bottlenecks can move. There is no measured guarantee about the time saved on every sequence of individual projects. |
| Ratings | No store grant enters combat stats, War Orders, XP or matchmaking. A cosmetic mark cannot change the simulation. |
| Match length | Normal scoring and Hall destruction cannot decide a match before 5:00. Concessions, network removals and local time controls affect elapsed wall time. The simulator caps game time at 10:00. |
| Damage | One hundred percent effective health loss means death. A lethal hit can display less than attack power because the HUD shows only HP actually lost. Unseen splash victims stay out of the live hit log. |
| Live balance | Winning routes prove reachability. They do not determine human win rates. Test early Guard massing against Pike and Bow, the value of the flooded Shoal, and whether Sail research has enough time to affect a late match. |
| Service operations | Real transactions, provider chargeback and partial refund cases, staff response time, and public network resilience require an operated region. Do not enable live billing until the sandbox checklist is complete. |

## Art review

The [read-only viewer](Castaway_Harbor.html) has its own JavaScript submission test. It exercises all four settlement stages, camera presets, zoom, orbit and time of day. The local test report includes this additional test. The 3D game and its hosted build use separate scripts, so the addition of the standalone viewer leaves their bytes unchanged. The offscreen tests and recorded footage do not establish phone frame rates.

The [combat viewer](Castaway_Theater.html) includes the current renderer and the same staged scenarios as the [combat reel](Combat.mp4). It runs without account access or networking. The reel is a compressed copy of the 336-frame master. Its mix contains 81 timed sound cues. The captures predate the last crowd and memory optimization. The combat viewer includes those changes. The original 16-second silent film documents the preceding models.

### How to read the impact replay

[Impacts.mp4](Impacts.mp4) runs for 18 seconds at half speed. The film uses three staged encounters with partly damaged targets, the combat simulation, a closer camera and an offline mix. The two health bars and the center label belong to this film. The live game uses its own health bars and floating damage. The center label identifies the target and shows only the points it lost.

| Film time | Tracked target | Verified health |
| --- | --- | --- |
| 0:00–0:07 | Guard | 62 → 27 → 0. The axe removes 35 HP on first contact and takes the last 27 on the next. |
| 0:07–0:13 | Watchtower | 177 → 48 → 0. The ram removes 129 HP, then a sling projectile brings down the structure. |
| 0:13–0:18 | Cutter | 72 → 0. The broadside breaks the hull and the cutter lists into the water. |

The [capture log](Impact-log.json) stores the original take before cutting one second between the duel and siege. Each shot contains a pair of tracked objects, with the starting and maximum health of each. Hit times are local to their shot. Run `node docs/replay/check.mjs` to execute the three scenarios and compare every tracked contact with the log. The [film script](replay/render.sh) recreates the production frames and captions in a new working directory. It uses Node.js 24, Python 3, Mesa GLES and FFmpeg with libx264 and drawtext.

## Earlier build evidence

The [coastal graphics build](https://github.com/mrdevn4ever-sys/castweg/actions/runs/51290268807) packages game revision [a71feee](https://github.com/mrdevn4ever-sys/castweg/commit/a71feeedc4ac82cbd3f19fbe83dbfbc3d56e2c21). The hosted solo file matches the local build byte for byte. The Android debug package passed the workflow signature check and archive integrity checks. All 22 files in its web directory match the desktop source with the expected native bootstrap inserted. The Android package starts offline. Its SHA-256 digest is `4df4a768dfbf8dfd1048b42e48bae1ca2493bf142b8f3c631b0b10ad81de8d08`.

[GitHub Actions run 51288584824](https://github.com/mrdevn4ever-sys/castweg/actions/runs/51288584824) verified the mobile build pipeline with the earlier 3D art. An earlier run failed when the runner could not install SDK 37. Capacitor 8.7.2, SDK 36 and the macOS 26 runner built the Android debug APK and iOS Simulator application. The repository workflow repeats these checks on eligible public main pushes. Confirm that the run and downloadable packages match the current commit before testing. Debug keys are temporary. Simulator builds cannot run on a physical iPhone.

## Rendering stress check

[Current measurements](Rendering.json) and [baseline](Rendering-Baseline.json) use an 850 × 390 CSS pixel window on the same development host. Each camera receives 12 warm-up frames and 50 timed frames. The stress fixture has 84 moving Runners in two formations, 12 Lodges, four Docks and two Halls. Frustum culling remains active. An elapsed time covers world mesh preparation on Node.js. It excludes simulation, draw calls, shader time, audio, network, HUD and validation. The baseline used the earlier thread accounting code, so the table compares wall time.

| Scene | Tile width | Detail | Median | 95th percentile | Peak dynamic triangles |
| --- | ---: | --- | ---: | ---: | ---: |
| Opening | 18 px | Standard | 3.50 ms | 5.06 ms | 12,782 |
| Opening | 110 px | Standard | 11.69 ms | 13.40 ms | 33,248 |
| Formation | 18 px | Standard | 9.41 ms | 16.01 ms | 108,196 |
| Formation | 110 px | Standard before | 178.18 ms | 304.26 ms | 374,626 |
| Formation | 110 px | Standard after | 17.64 ms | 24.86 ms | 69,132 |
| Formation | 110 px | Reduced after | 6.80 ms | 14.70 ms | 46,356 |

Reusing normal buffers, ranking nearby bodies and caching distant poses reduces median elapsed preparation time for this close formation by 90%. A long outlier of 196 ms occurred in the wide formation test. These numbers make no claim about frame rate on an actual phone. Reproduce with `node ops/render-check.mjs`.

## Small-server sizing

| Rehearsal | 99th percentile for one batch | Slowest batch | Steps over 100 ms |
| --- | ---: | ---: | ---: |
| 8 AI games, 5,400 steps, peak 13 units per game | 6.86 ms | 57.67 ms | 0 |
| 2 dense games, 600 steps, 84 units per game | 9.85 ms | 31.86 ms | 0 |
| 4 dense games, 600 steps, 84 units per game | 21.09 ms | 45.26 ms | 0 |

The AI run includes uncompressed view serialization. The dense run repeatedly moves 42 Runners per side with eight workers, all six Lodges and full population. That deliberately constructed case stresses collisions. It includes independent gzip compression of side-filtered views. The two-game run averaged 72.61 KB/s raw and 16.30 KB/s compressed per player. Real streams reuse compression state and include additional event data. Results exclude real phones, internet, TLS and database writes. See the JSON reports for inputs and individual results.

An earlier 8-game collision test repeatedly missed the 100 ms target. The new logic limits searches around moving enemies to 48 grid cells and retains up to 2,400 cells for terrain. This trades long crowd detours for responsiveness. Under simultaneous host load, a separate four-game run still missed one step. Start at **two concurrent matches** and retest on the selected VPS. The number of active users the service can support over time is unknown.

## Before public release

1. On iOS Safari and Android Chrome, check small landscape screens, thumb reach, safe areas, selection while moving, zoom, audio after resume, local saves, interruption and reconnect. Verify Windows launcher behavior as well. Browser layout and touch behavior remain unverified.
2. On a provisioned host, repeat the dense load case, connect four real clients, confirm live stream flush over TLS, force network changes and measure latency, CPU, memory, event-loop delay and backup recovery. Check the service under worker restart and a nearly full disk. Rehearse a release rollback without incompatible replay rules.
3. Sign release builds and test both native clients on real devices. Validate device heat and frame rates across repeated 10-minute games. Instrument surrender frequency, spawn win rate, naval value, counter efficiency and actual battle length. Human balance still requires player matches.
4. Validate recovery and deletion on real devices, settle sandbox purchases and refunds with both providers, verify the reconciled Home state and staff the report queue before accepting real payments or opening broad access. Review the working title and publish under cleared branding.
5. New personal Google Play accounts created after 13 November 2023 require at least 12 continuously opted-in testers over 14 days before applying for production access. See [Google’s testing requirements](https://support.google.com/googleplay/android-developer/answer/14151465?hl=en). The automated suite cannot satisfy that requirement.

## Home economy audit

[Thirty-six runs](Home.json) cover three login cadences, all three work splits where applicable, and free, single-service, bundle and continuously renewed configurations. All reach Sail, all 19 permanent works and a lit Lantern Feast with the original 4/4/2/2 crew. The scripted player fills the plan in project order and never cancels. Reproduce with `node ops/economy-check.mjs`. These controlled scenarios measure game timing. Player retention requires a live study.

| Service | Sail, hourly checks | First feast, hourly checks | First feast, checks every 8 h | First feast, daily checks |
| --- | ---: | ---: | ---: | ---: |
| None | 114 h | 332 h | 336 h | 336 h |
| Extra Hands, once | 114 h | 332 h | 336 h | 336 h |
| Quick Rigging, once | 111 h | 328 h | 328 h | 336 h |
| Full Nets, once | 102 h | 320 h | 320 h | 336 h |
| Harbor Set, once | 99 h | 307 h | 312 h | 312 h |
| Harbor Set, renewed weekly | 99 h | 289 h | 296 h | 312 h |

A single Harbor Set saves 25 observed hours through the first feast with hourly visits. Keeping all benefits active saves 43 hours, about 13% of the free time. The maximum effective rate observed for that route is 332/289, roughly 1.149 times baseline. Different visits round the reported times to a different interval. A second lane alone changes the timing of individual projects without shortening this entire itinerary. Explain the shared budget at checkout. Treat a lack of perceived value in Extra Hands as a product risk.

**Catalog decision.** Four fixed-duration services are implemented. The paid Bell Log, Slate Sails and Wreckside offers in the v1.1 design document remain design proposals. The shipping code has no paid cosmetic track, random item sales or tradable currency. The 20 earned marks dress the local profile and are distinct from the 19 permanent settlement works. Players can complete the full itinerary for free.

