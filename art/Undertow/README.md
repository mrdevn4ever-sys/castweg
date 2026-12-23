# Castaway | Undertow

[Watch the duel](Preview.mp4) · 12.5 seconds, 30 fps, stereo

![First shield block](Contact.jpg)

This second pass revises the choreography of [Breakwater](../Breakwater/) while keeping the characters, beach and sound cues. It is an offline cinematic study for the mobile game.

## Motion

The front foot lands before the overhead strike. The attacker's rear heel lifts as the hips come forward. The wrist leads the blade through an arc that ends on the shield. The shield then yields, followed by the torso and head. During a blade bind the crossing point moves between the fighters. When Cinder drops to a knee the rear boot pivots on the toe and the greave settles into the sand.

The elbow solver transports a bend direction from a neutral guard. This avoids flipping the arm around a fixed world axis. Each mantle has separate motion along its length, with an anchored collar and a delayed hem. A damped procedural model applies gravity-like drape, wind and clearance constraints to the cloth. Armour is segmented and the hand grip is fixed. All performance is procedurally choreographed.

## Inspect the shot

Open **Undertow.blend** in Blender 4.3.2. The file opens at the first blade bind. Shift + Left Arrow goes to the beginning and Space starts playback. The camera has ten marked shots. The Blender scene includes the audio track, keyed mesh transforms and cape shape keys. The film's lens effects, sparks, motion blur and shading are rendered separately.

| Blender frame | Contact |
| ---: | --- |
| 81 | Mariner strikes Cinder's shield |
| 101 | Cinder drives the shields together |
| 122 | The blades bind |
| 165 | A low cut meets the shield |
| 235 | Mariner blocks the overhead blow |
| 259 | Mariner pushes Cinder back |
| 284 | The blades cross again |
| 311 | Mariner catches Cinder on the breast harness |
| 341 | Cinder drops to one knee |

## Rebuild

Use a clean working copy so manual edits remain intact. The scripts write over the blend file, sound track and render cache. Tested with Blender 4.3.2, Python 3 with NumPy, Mesa EGL, OpenGL ES 3.1, Bash and FFmpeg with libx264 and AAC on Linux. Allow about 2.5 GB for the source cache and captured frames.

```sh
python3 duel_audio.py battle.json mist.wav
blender -b --factory-startup --python-exit-code 1 -t 8 -P bake.py
python3 verify_motion.py
OPENBLAS_NUM_THREADS=1 python3 shoot.py
bash finish.sh
```

Start a new raw directory after changing the animation or rendering. The capture script skips complete frames by default. Script indices are zero-based. The encoder writes delivery/Castaway_Undertow.mp4 at 1440 × 648. The optional comparison needs both the old and new 1600 × 720 RGBA frame folders. With both renders present, run `bash compare.sh ../Breakwater/raw raw`. It uses fontconfig and FFmpeg drawtext.

## What the checks cover

The verification script reads the evaluated Blender cache. It tests arm rotation increments, limb lengths, sole and hem height relative to the ground plane, blade centreline crossings of the shield discs and the eight intended contacts. The tests do not check every triangle of the armour, cloth or terrain. The result is a film reference and does not change live combat or the mobile client.
