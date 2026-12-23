# Castaway | Breakwater

[Watch the duel with sound](Preview.mp4) · 12.5 s · 1280 × 576 preview

![Two blades meet on the shore](Contact.jpg)

A 12.5-second cinematic study of an Iron Age encounter. The Mariner in blue meets Cinder in red beside a wrecked barque. After a high block, a shield check and a blade bind, the Mariner changes levels, counters a return strike and stops short of the kneeling opponent.

## Open the scene

Open **Breakwater.blend** in Blender 4.3.2. Keep **mist.wav** beside the scene. The file opens at the first bind. Press Shift + Left Arrow, then Space to play from the start. Numpad 0 toggles the camera. The 300-frame timeline runs at 24 fps. Its ten markers name the camera shots.

The 30 animated character meshes are separate pieces, with keyed transforms at every frame. Select an individual piece to adjust its motion. The source pose solver fixes the feet during each plant and solves elbows and knees from wrist, grip and ankle paths. The mesh setup uses rigid armour segments and a pivoting mantle. There is no cloth simulation. Film lighting, fine surface textures, sea movement, contact glints and colour grading are applied in a separate OpenGL ES pass. The Blender viewport and a direct Cycles render will look different from the finished film.

## Review the beats

| Blender frame | Action |
| ---: | --- |
| 65 | Cinder catches a high strike |
| 81 | Cinder pushes back with the shield |
| 98 | First bind and hold |
| 132 | Low cut meets Cinder's shield |
| 188 | The Mariner blocks overhead |
| 207 | The Mariner checks Cinder's shield |
| 227 | Short parry |
| 249 | Counter to the chest harness |
| 273 | Cinder on one knee |

## Rebuild from the source

Work in a fresh copy. Running the bake replaces the scene and animation cache. Save hand edits to a different file. The tested environment is Linux with Blender 4.3.2, Python 3, NumPy, Mesa EGL and GLES 3.1 with llvmpipe, Bash and FFmpeg with libx264 and AAC. Allow 2 GB of temporary disk space.

```sh
python3 duel_audio.py battle.json mist.wav
blender -b --factory-startup --python-exit-code 1 -t 8 -P bake.py
python3 film.py 64 97 131 187 248
OPENBLAS_NUM_THREADS=1 python3 shoot.py
bash finish.sh
```

The preview command writes stills into probes. Script frame indices start at zero. The film pass reads duel.npz from the bake. The capture script resumes from the existing raw folder. Start a new raw folder after changing the scene, lighting or animation. The encoder writes delivery/Castaway_Duel.mp4 in 1440 × 648 with stereo sound at 48 kHz.

## Source map

- **smith.py**, **helms.py** and **isle.py** generate the warriors, arms and shore.
- **first.py** defines the stance, pose tracks and footfalls. **motion.py** solves the contact poses and camera movement.
- **bake.py** creates the Blender scene, timeline and evaluated geometry cache.
- **engine.py**, **film.py** and **sparksfx.py** implement the renderer, lens and impact effects.
- **battle.json** drives the sound synthesis in **duel_audio.py**.
- **shoot.py** and **finish.sh** capture and encode the film.

This is a choreographed art reference. It does not change combat rules, models or rendering in the mobile client.
