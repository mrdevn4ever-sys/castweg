# Castaway • Verification and release limits

The checks ran on a Linux development host with Node.js 24.24.0. The raw results are in **tests.txt**. All account and match checks use temporary local data. No external server, hardware purchase, audience acquisition or store account was commissioned.

## What ran

| Area | Evidence |
| --- | --- |
| Rules | Four symmetric maps, opening through Sail, worker reassignment, refunds, reach, terrain, counters, combat, weather, fog, wildlife, captures, ties, AI, eight scripted voyages and replay |
| Harbor | Every free project, resource ceilings, plan cancellation, saved progress, seven-day benefits, second lane, shared 115% limit, timed expiry, pause, exact resumption and offline catch-up |
| Client | In-process input handlers for solo landing, placement, training, research, services, save state and replays. Simulated controls exercise a cold restart from a saved battle, harbor tour, camera gestures, placement, context loss and restoration. The client uses a test graphics adapter for command submission. |
| Online | Two isolated client instances, real local HTTP, compressed event streams, private duels, War vs Ranked matchmaking, rating and influence, streamed voyage, guest restrictions, reconnect, restart, backup and rollback checks |
| Season | 33-island graph, simultaneous claims, broken routes, ties, UTC rollover, chart awards and season resets with a synthetic clock |
| Packaging | Single-file asset completeness, script parsing, native asset staging, configured origins, local HTTP delivery, LAN address selection and service script preflight |
| 3D | Four maps, camera projection through both tide states, finite mesh buffers, actor motion, visibility checks and geometry for each unit and building. See [the 3D notes](3D-Design.md). |
| Audio | Synthesized music and effect scheduling, mute settings, reduced effects and page visibility with test audio and canvas adapters. |
| Artwork | Seven 1600 × 900 frames and a 16-second 1088 × 612 silent reel rendered through Mesa GLES 3 with game shaders and 4× MSAA. The harbor, farm, night and battle arrangements are staged. The camp uses an empty Home ledger. Landing uses player fog. No HUD is composited. Settlement-Concept is a painting. Camp, Lantern-Feast and Sounding-Bay are earlier Canvas studies. |

## Art review

The [read-only viewer](Castaway_Harbor.html) has its own JavaScript submission test. It exercises all four settlement stages, camera presets, zoom, orbit and time of day. The local test report includes this additional test. The 3D game and its hosted build use separate scripts, so the addition of the standalone viewer leaves their bytes unchanged. The offscreen tests and recorded footage do not establish phone frame rates.

## Build evidence

The [coastal graphics build](https://github.com/mrdevn4ever-sys/castweg/actions/runs/51290268807) packages game revision [a71feee](https://github.com/mrdevn4ever-sys/castweg/commit/a71feeedc4ac82cbd3f19fbe83dbfbc3d56e2c21). The hosted solo file matches the local build byte for byte. The Android debug package passed the workflow signature check and archive integrity checks. All 22 files in its web directory match the desktop source with the expected native bootstrap inserted. The Android package starts offline. Its SHA-256 digest is `4df4a768dfbf8dfd1048b42e48bae1ca2493bf142b8f3c631b0b10ad81de8d08`.

[GitHub Actions run 51288584824](https://github.com/mrdevn4ever-sys/castweg/actions/runs/51288584824) verified the mobile build pipeline with the earlier 3D art. An earlier run failed when the runner could not install SDK 37. Capacitor 8.7.2, SDK 36 and the macOS 26 runner built the Android debug APK and iOS Simulator application. The repository workflow repeats these checks on each public main push. Confirm that the run and downloadable packages match the current commit before testing. Debug keys are temporary. Simulator builds cannot run on a physical iPhone.

## Rendering stress check

An additional synthetic scene submitted the models for 84 Runners, 26 Lodges, four Docks and both Halls with everything visible. This intentionally exceeds the usual number of buildings. Across 100 geometry passes per setting, every buffer was finite and each transform stack returned to zero. Standard geometry reached 155,250 dynamic triangles, with a median CPU preparation time of 14.06 ms and a 95th percentile of 25.20 ms. Reduced effects reached 55,496 triangles and 5.05 ms median, 8.44 ms at the 95th percentile. These are Node.js measurements on the development host. They exclude GPU upload, shading, the HUD, audio and network activity. They cannot predict frame rate on a phone.

## Small-server sizing

| Rehearsal | 99th percentile for one batch | Slowest batch | Steps over 100 ms |
| --- | ---: | ---: | ---: |
| 8 AI games, 5,400 steps, peak 13 units per game | 8.49 ms | 81.58 ms | 0 |
| 2 dense games, 600 steps, 84 units per game | 7.60 ms | 10.24 ms | 0 |
| 4 dense games, 600 steps, 84 units per game | 18.46 ms | 70.20 ms | 0 |

The AI run includes uncompressed view serialization. The dense run repeatedly moves 42 Runners per side with eight workers, all six Lodges and full population. That deliberately constructed case stresses collisions. It includes independent gzip compression of side-filtered views. The two-game run averaged 68.73 KB/s raw and 15.92 KB/s compressed per player. Real streams reuse compression state and include additional event data. Results exclude real phones, internet, TLS and database writes. See the JSON reports for inputs and individual results.

An earlier 8-game collision test repeatedly missed the 100 ms target. The new logic limits searches around moving enemies to 48 grid cells and retains up to 2,400 cells for terrain. This trades long crowd detours for responsiveness. Under simultaneous host load, a separate four-game run still missed one step. Start at **two concurrent matches** and retest on the selected VPS. The number of active users the service can support over time is unknown.

## Before public release

1. On iOS Safari and Android Chrome, check small landscape screens, thumb reach, safe areas, selection while moving, zoom, audio after resume, local saves, interruption and reconnect. Verify Windows launcher behavior as well. Browser layout and touch behavior remain unverified.
2. On a provisioned host, repeat the dense load case, connect four real clients, confirm live stream flush over TLS, force network changes and measure latency, CPU, memory, event-loop delay and backup recovery. Check the service under worker restart and a nearly full disk. Rehearse a release rollback without incompatible replay rules.
3. Sign release builds and test both native clients on real devices. Validate device heat and frame rates across repeated 10-minute games. Instrument surrender frequency, spawn win rate, naval value, counter efficiency and actual battle length. Human balance still requires player matches.
4. Complete account recovery, server-verified purchases and refunds, Home reconciliation, account deletion and user safety workflows before accepting real payments or opening broad access. Review the working title and publish under cleared branding.
5. New personal Google Play accounts created after 13 November 2023 require at least 12 continuously opted-in testers over 14 days before applying for production access. See [Google’s testing requirements](https://support.google.com/googleplay/android-developer/answer/14151465?hl=en). The automated suite cannot satisfy that requirement.
