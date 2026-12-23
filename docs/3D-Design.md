# Castaway · The Broken Bell

## 3D battle design and implementation

This addendum supersedes the fixed battle camera and Home rotation in GDD v1.1 §§8 and 11, and the Canvas-only client description in §12. It also records which presentation features are in the build. The simulation, economy, scoring and server authority remain unchanged.

| Surface | Rendering and player control |
| --- | --- |
| Battle | WebGL 2 draws a three-dimensional island, structures, troops, animals, siege equipment and ships. Rotate, tilt, zoom and pan an orthographic camera. |
| Tactical overlay | A transparent Canvas 2D layer projects symbols from the same world coordinates. HTML controls stay upright as the island turns. |
| Compatibility view | Canvas 2D draws the battle from a fixed, north-up angle when the 3D renderer is unavailable. Pan, zoom and commands use the same match state. |
| Harbor | A side-on illustration gives a quick project overview. **Explore in 3D** opens the same settlement in real time. Switch between Village, Hall, Fields and Shore, rotate and zoom freely or change the sunlight. |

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

## Motion and sound

The simulation advances ten times per second. Normal rendering interpolates short movement updates over 90 milliseconds. Large position changes snap into place. The animation turns a model toward its visible target, then poses the hands, elbows, knees and feet around the weapon and stride. A Guard braces behind a shield, a Pike lowers the shaft and a Bow draws the string. The Ram beam travels inside its frame. The Sling basket swings about a pivot.

Ships pitch and roll over the water. The Skiff’s oars lift on recovery, fabric flexes between spars and the Bombard shows recoil. Projectile arcs and impact light explain attacks. They carry no collision or damage authority. Up to two visible workers per resource illustrate the Hall’s current assignments. The worker ledger determines output.

The 3D [fields](Fields-3D.png) feature raked soil, cabbage, barley and nine rows of grain. A cloth-sailed mill turns above the threshing ground. Up to five farmers, or two on reduced effects, represent the food workforce. Each side has a matching plot. These are scenery, so navigating through the plot cannot block access, spend resources or multiply production. Buildings on designated pads remain the player’s production sites.

The 2D Harbor overview caches the landscape and completed projects. It redraws gulls, glints, smoke, flame, working crews, pennants and moored vessels above that backdrop. All 19 permanent projects change the illustration. The Lantern Feast adds lights for seven days. Reduced effects hold decorative motion still.

The local audio system synthesizes surf, wind, rain, bell strikes, bowed fifths and plucked responses. A 72 BPM score adds percussion in battle and thins out at night. Warning sounds briefly lower the score and ambience. **Music and coast ambience** and **Audio cues** have separate switches. Audio starts after a user gesture.

## Measured geometry

Counts below are triangles emitted by the current JavaScript mesh builders. They cover both teams, stationary and moving poses, and attack cycles. Ranges reflect temporary geometry during attacks. They exclude shadows, UI and any separate projectile trails.

| Model | Standard | Reduced effects |
| --- | ---: | ---: |
| Worker | 411 | 286 |
| Runner | 373 | 245 |
| Guard | 510 | 350 |
| Pike | 431 | 271 |
| Axe | 410 | 253 |
| Bow | 499 | 350 |
| Bolt | 475 | 318 |
| Ram | 800 | 752 |
| Sling | 588–608 | 516–536 |
| Skiff | 556 | 540 |
| Cutter | 420 | 404 |
| Bombard | 628–644 | 612–628 |
| Boar | 194 | 192 |

| Structure or landmark | Standard | Reduced effects |
| --- | ---: | ---: |
| Hall · Driftwood / Stone / Iron / Sail | 4,700 / 5,108 / 5,558 / 5,634 | 1,276 / 1,312 / 1,294 / 1,370 |
| Lodge / Yard / Range | 3,772 / 3,537 / 3,084 | 922 / 1,407 / 1,164 |
| Watch / Forge / Dock | 2,757 / 3,694 / 4,670 | 803 / 1,122 / 1,634 |
| Signal fire · dry / flooded | 416–417 / 596–597 | 416–417 / 596–597 |
| Wreck, each | 1,758 | 1,758 |

| Island with trees, plants, farms and two wrecks | Standard | Reduced effects |
| --- | ---: | ---: |
| Sounding Bay | 250,208 | 111,442 |
| Split Teeth | 244,100 | 113,399 |
| Salt Steps | 248,351 | 112,069 |
| Bell Inlet | 243,882 | 112,178 |

Water adds 20,336 triangles on standard settings or 5,084 on reduced settings. The opening view of Sounding Bay adds 10,383 dynamic triangles or 5,221 reduced. The first main pass therefore submits **280,927 or 121,747 triangles**. In the standard 3D Harbor, the full village adds 57,280 dynamic triangles before the festival. A shadow refresh submits land and dynamic geometry again.

The renderer uploads fixed land and sea buffers when the map or quality changes. It combines individually cached buildings with visible dynamic geometry. Finished structures with animated fixtures refresh in staggered 86 ms windows. New construction stages and ages invalidate the cache immediately. Each vertex uses 28 bytes. The shadow depth texture is capped at 2,048 × 2,048. Shadow updates are spaced at least 65 ms apart, or 185 ms with reduced effects. Reduced effects also simplify actors and water and suppress extra rain, smoke and attack glows. The 3D camera remains available on this setting.

The battle overlay caps its pixel ratio at 2× on standard and 1.2× on reduced effects. The 3D surface also limits its area to approximately 2.4 million or 850,000 pixels, respectively. Projection, pointer input and HUD positions use CSS pixels at both settings. A lost WebGL context switches play to Canvas 2D. Restoring the context retries 3D and recenters the camera.

To reproduce the counts, divide the length of each populated `World3D.Mesh.data()` array by 21. Sample the four maps with `World3D.fixed` and the opening with `World3D.scene` using the first player’s filtered view at tick zero. Measure the individual constructors in `actors.js` and `structures.js` with an empty mesh for each pose.

## Release checks

A CPU test projected and recovered 4,200 positions across four maps, both tides, five headings and all three tilt presets. The largest error was under 0.0013 tile for the sampled building sites, objectives, structures and starting units. This checks the camera math. The following device tests remain open.

1. Run consecutive ten-minute battles on the minimum iOS and Android devices. Measure frame pacing, memory and heat during a full army fight, a squall and a camera rotation. The GDD targets 30 fps on entry devices, 60 fps on higher tiers and peak memory below 950 MB on entry devices. Evaluate those frame rates with standard effects. The reduced-effects setting deliberately spaces draws at least 48 ms apart, about 20 fps on a 60 Hz screen.
2. Test both starting sides, tilted shoreline placement, overlapping units, mirrored controls and touch input near screen cutouts. Verify the same orders and results in WebGL 2 and the Canvas fallback.
3. Force a graphics initialization failure, background the app during local play and verify recovery from a local checkpoint. Local saves and server-side match recovery are separate. Confirm an online reconnect uses the authoritative match.
4. Run muted and reduced-effects sessions in bright light. Confirm testers identify the opposing side, each objective’s owner, the capture clock, an exposed Hall and the next legal Shoal unit without audio.
