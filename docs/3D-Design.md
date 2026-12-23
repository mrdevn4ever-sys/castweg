# Castaway · The Broken Bell

## 3D battle design and implementation

This addendum supersedes the fixed battle camera and Home rotation in GDD v1.1 §§8 and 11, and the Canvas-only client description in §12. It also records which presentation features are in the build. Combat balance and scoring use the same rules. Online Home progression now uses a separate [server ledger](Services.md).

| Surface | Rendering and player control |
| --- | --- |
| Battle | WebGL 2 draws a three-dimensional island, structures, troops, animals, siege equipment and ships. Rotate, tilt, zoom and pan an orthographic camera. |
| Tactical overlay | A transparent Canvas 2D layer projects symbols from the same world coordinates. HTML controls stay upright as the island turns. |
| Compatibility view | Canvas 2D draws the battle from a fixed, north-up angle when the 3D renderer is unavailable. Pan, zoom and commands use the same match state. |
| Harbor | A side-on illustration gives a quick project overview. **Explore in 3D** opens the same settlement in real time. Switch between Village, Hall, Fields, Shore and Scout, rotate and zoom freely or change the sunlight. |

The [landing](Landing-3D.png), [fighting](Battle-3D.png) and [waterfront](Harbor-3D.png) images show the 3D battlefield. The permanent Harbor grows from a [survivors’ camp](Camp-3D.png) into a [working village](Village-3D.png). Switch to [night](Night-3D.png) for a view of the timed Lantern Feast. Each 3D scene uses the same geometry, shader and quality controls as combat. The dusk switch changes presentation only.

## Art direction

The first Hall tells the story of the shipwreck. A salvaged prow supports a patched sail. The builders add a stone base and chimney, swap canvas for slate and iron, then rig small sails over the porch. Retain the same entrance through all four ages. A player coming home under attack should recognize it immediately.

Use the supplied **Settlement-Concept.png** for material and mood reference. The game builds the models locally from geometry. Chipped roof courses, rope stays, uneven dock planks, split hull ribs and golden thatch concentrate detail near silhouettes. The central paths and landing pads have quieter surfaces. The Watch has a raised lantern, the Range two targets and the Forge a glowing furnace mouth. Preserve these forms at the widest playable zoom.

| Visual cue | Meaning |
| --- | --- |
| Teal cloth, mint outlines | Local forces from either starting side |
| Rust cloth, downward marker | Opposing forces |
| Brass, cream and firelight | Orders, objectives, neutral flags and warm interior detail |
| Scaffold, incomplete roof and fill bar | A building is under construction |
| Timber platform beneath the Shoal | High water has opened the objective to ships |

## Light, water and visibility

The sun strikes from the west and south. Flat face normals, cooler sky fill and warmer sunlight separate the facets. A depth map casts moving shadows over terrain and water. Emissive lamp windows, forge openings and signal fires remain visible during the blue night grade. A squall cools the palette and adds diagonal rain. Distant slopes fade into haze.

The playable area measures 80 × 48 tiles. World X runs east, Y is height and Z runs south. At low tide the waterline lies at Z 30. Raising the water by 0.48 tiles covers the sloping shelf up to Z 26. Wave crests and foam follow the coast and reefs. **Movement and capture follow the simulation’s tide switch**, even when a rendered wave crosses the boundary.

The client shades a 320 × 192 two-channel mask with friendly visibility in red and soft ground shadows from visible objects in green. Its soft edge approximates vision. The simulation independently tests sight and rock occlusion, then filters the opponent data available to the renderer. Rotating the camera or lowering effects cannot expose hidden troops.

## Camera and orders

The orthographic camera opens over the player’s Hall at 46° above the horizon, turned 24° toward the center of the map. Terrain, actors and targets share one projection. A ground tap reverses that transform and refines the height estimate five times against the island and sea surface. To make tall targets easier to select, taps test an upright segment extending one tile above a unit or 2.25 tiles above a building.

- Drag open ground to pan. Pinch to zoom and twist two fingers to rotate around their midpoint. A mouse wheel zooms and **Q/E** rotate. Tap **N** to face north. The layers button cycles through angles of about 31°, 54° and 73°. Tap or drag the north-up minimap to relocate the camera. Its white outline follows the current view.
- Tap a friendly unit, then a destination or visible opponent. Use **Advance** for attack-move and **Hold** to guard a position. Double-tap the same unit within 300 ms to select its type. Hold empty ground for 280 ms before dragging to box-select. Hold a group number for 450 ms to save a selection and tap it to recall.
- Open **Build** and choose a structure. The camera turns north and tilts to 64° to frame either the settlement or the shoreline for a Dock. Gold outlines and plus signs mark free, compatible sites. Tap the site to submit the order.
- Read gold selection rings and dashed orders against the ground. Health and construction bars stay horizontal. A dashed objective boundary shows the 2.5-tile capture radius. The capture arc and seconds remaining show progress through each six-second stage. The Shoal also requires the eligible tidal strip.

The top bar keeps supplies, control of the fires, score and time in view. **Left-handed controls** mirror the lower controls. **Larger menu text** and **Tactical guidance** are independent settings. The class-specific selection shapes, full accessibility modes and detailed haptic vocabulary in §11 remain release goals.

Local battles save one checkpoint on entry, every 50 ticks (five seconds of simulation time) and when the page is hidden. **Save and return home** preserves the checkpoint. **Continue** restores the battle, order history, camera, selection and three groups. Starting another local battle replaces the slot. **Leave** discards it. Replays and online matches do not write to this slot. Opening the menu during an online match leaves the battle live.

## Character and damage revision

The camera can now inspect the Runner at the harbor. **Scout** frames the body at 1.65 tiles above datum. In battle, pinch to reach a 4.35-tile horizontal span on a landscape phone. Close models use individual eyelids, eyebrows, ears, jaw and nose contours, varied hair and facial hair, articulated hands, clothing, footwear and equipment. Clothing and armor identify the side and role at distance. The same body construction serves workers and troops. Buildings and trainable units change appearance with the age.

Each visible hit carries the target, tick, actual health removed and lethal flag. Armor, upgrades, wildlife damage limits and overkill are already included. Only an observed attacker supplies an origin. Hidden splash casualties stay out of the event feed and live kill counters. The renderer interpolates the attack, recoil, flinch and fall. The two-tick ranged windup starts the projectile. The target loses health at the server’s contact tick. A real-time visual tail persists after its target has left selection and pathfinding.

Metal glances throw short sparks, timber breaks into spinning splinters, hull strikes displace water and heavy damage adds smoke and fire. The roof and support frame settle onto rubble over roughly 0.9 seconds. Smoke blends with depth testing after the opaque scene. The adaptive audio distinguishes weapons, impacts, splashes and structural failure. Hit vibration is opt-in and depends on device support.

The [battle viewer](Castaway_Theater.html) exposes all four encounters with a movable camera. **Next hit** pauses just after the next registered contact. The [film](Combat.mp4) uses staged positions, selected damage states, an unobstructed camera and the rules engine. The close fight runs at 0.8×. Other shots use normal time. An offline mix follows the same contact timeline. The camera, lighting, animations and actual damage come from the game code. Neither clip nor viewer measures performance on a device.

## Motion and sound

The simulation advances ten times per second. Normal rendering interpolates short movement updates over 90 milliseconds. Large position changes snap into place. The animation turns a model toward its visible target, then poses the hands, elbows, knees and feet around the weapon and stride. A Guard braces behind a shield, a Pike lowers the shaft and a Bow draws the string. The Ram beam travels inside its frame. The Sling basket swings about a pivot.

Ships pitch and roll over the water. The Skiff’s oars lift on recovery, fabric flexes between spars and the Bombard shows recoil. Projectile arcs and impact light explain attacks. They carry no collision or damage authority. Up to two visible workers per resource illustrate the Hall’s current assignments. The worker ledger determines output.

The 3D [fields](Fields-3D.png) feature raked soil, cabbage, barley and nine rows of grain. A cloth-sailed mill turns above the threshing ground. Up to five farmers, or two on reduced effects, represent the food workforce. Each side has a matching plot. These are scenery, so navigating through the plot cannot block access, spend resources or multiply production. Buildings on designated pads remain the player’s production sites.

The 2D Harbor overview caches the landscape and completed projects. It redraws gulls, glints, smoke, flame, working crews, pennants and moored vessels above that backdrop. All 19 permanent projects change the illustration. The Lantern Feast adds lights for seven days. Reduced effects hold decorative motion still.

The local audio system synthesizes surf, wind, rain, bell strikes, bowed fifths and plucked responses. A 72 BPM score adds percussion in battle and thins out at night. Warning sounds briefly lower the score and ambience. **Music and coast ambience** and **Audio cues** have separate switches. Audio starts after a user gesture.

## Measured geometry

Counts below are sampled triangles per animated body, including equipment, across ages and poses. The worker and infantry counts use the same units as a combat deployment. The renderer selects detail by projected size, visibility and crowding.

| Model | Reduced | Normal | Close |
| --- | ---: | ---: | ---: |
| Worker | 588–730 | 1,769–1,975 | 5,019–5,475 |
| Runner | 457–537 | 1,686–1,830 | 5,000–5,304 |
| Guard | 588–793 | 1,879–2,247 | 5,101–6,149 |
| Pike | 517–759 | 1,686–2,091 | 4,776–5,861 |
| Axe | 605–851 | 1,774–2,183 | 4,864–5,953 |
| Bow | 569–685 | 1,853–2,033 | 5,075–5,455 |
| Bolt | 604–857 | 1,796–2,228 | 4,814–5,950 |
| Ram | 752–1,020 | 920–1,316 | 920–1,316 |
| Sling | 516–756 | 708–1,036 | 708–1,036 |
| Skiff | 540–797 | 928–1,441 | 928–1,441 |
| Cutter | 404–661 | 888–1,785 | 888–1,785 |
| Bombard | 612–885 | 1,288–2,201 | 1,288–2,201 |

| Structure | Driftwood | Stone | Iron | Sail |
| --- | ---: | ---: | ---: | ---: |
| Hall | 4,700 | 6,224 | 5,862 | 6,123 |
| Yard | 3,645 | 3,769 | 3,937 | 4,074 |
| Lodge | 3,254 | 4,100 | 3,786 | 3,969 |
| Range | 3,084 | 3,228 | 3,321 | 3,402 |
| Dock | 4,670 | 4,894 | 5,074 | 5,514 |
| Watch | 2,757 | 3,009 | 3,433 | 3,597 |
| Forge | 3,794 | 3,838 | 3,974 | 4,237 |

All four representations are checked for geometry. The technology requirements still determine when a structure can be built. The Dock and Forge variants do not bypass prerequisites.

| Island with trees, plants, farms and two wrecks | Standard | Reduced effects |
| --- | ---: | ---: |
| Sounding Bay | 250,208 | 111,442 |
| Split Teeth | 244,100 | 113,399 |
| Salt Steps | 248,351 | 112,069 |
| Bell Inlet | 243,882 | 112,178 |

Water adds 20,336 triangles on standard settings or 5,084 on reduced settings. At 850 × 390 CSS pixels and an 18-pixel tile span, the opening camera adds up to 12,782 dynamic triangles or 6,801 reduced in the [rendering test](Rendering.json). A shadow refresh submits land and opaque dynamic geometry again.

The camera favors the center of a crowded battle. When more than 13 fighters are near the lens, three can keep close detail, another seven can keep medium detail, and the rest keep articulated silhouettes. Short-lived poses amortize geometry work for simpler moving and idle models. Locations interpolate every frame. Turns, windups, hits and falling bodies bypass pose reuse. The normal calculation reuses typed arrays, avoiding a temporary list for every shared vertex in the scene.

The renderer uploads fixed land and sea buffers when the map or quality changes. It combines individually cached buildings with visible dynamic geometry. Finished structures with animated fixtures refresh in staggered 86 ms windows. New construction stages and ages invalidate the cache immediately. Each vertex uses 28 bytes. The shadow depth texture is capped at 2,048 × 2,048. Shadow updates are spaced at least 65 ms apart, or 185 ms with reduced effects. Reduced effects also simplify actors and water and suppress extra rain, smoke and attack glows. The 3D camera remains available on this setting.

The battle overlay caps its pixel ratio at 2× on standard and 1.2× on reduced effects. The 3D surface also limits its area to approximately 2.4 million or 850,000 pixels, respectively. Projection, pointer input and HUD positions use CSS pixels at both settings. A lost WebGL context switches play to Canvas 2D. Restoring the context retries 3D and recenters the camera.

To reproduce the counts, divide the length of each populated `World3D.Mesh.data()` array by 21. Sample the four maps with `World3D.fixed` and the opening with `World3D.scene` using the first player’s filtered view at tick zero. Measure the individual constructors in `actors.js` and `structures.js` with an empty mesh for each pose.

## Release checks

A CPU test projected and recovered 4,200 positions across four maps, both tides, five headings and all three tilt presets. The largest error was under 0.0013 tile for the sampled building sites, objectives, structures and starting units. This checks the camera math. The following device tests remain open.

1. Run consecutive ten-minute battles on the minimum iOS and Android devices. Measure frame pacing, memory and heat during a full army fight, a squall and a camera rotation. The GDD targets 30 fps on entry devices, 60 fps on higher tiers and peak memory below 950 MB on entry devices. Evaluate those frame rates with standard effects. The reduced-effects setting deliberately spaces draws at least 48 ms apart, about 20 fps on a 60 Hz screen.
2. Test both starting sides, tilted shoreline placement, overlapping units, mirrored controls and touch input near screen cutouts. Verify the same orders and results in WebGL 2 and the Canvas fallback.
3. Force a graphics initialization failure, background the app during local play and verify recovery from a local checkpoint. Local saves and server-side match recovery are separate. Confirm an online reconnect uses the authoritative match.
4. Run muted and reduced-effects sessions in bright light. Confirm testers identify the opposing side, each objective’s owner, the capture clock, an exposed Hall and the next legal Shoal unit without audio.
