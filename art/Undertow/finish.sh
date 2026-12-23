#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p delivery
for f in raw/{000..374}.rgba; do
 test "$(stat -c%s "$f")" == 4608000 || { echo "Incomplete or missing frame $f"; exit 1; }
done
cat raw/{000..374}.rgba | ffmpeg -hide_banner -loglevel warning -y \
  -f rawvideo -pix_fmt rgba -video_size 1600x720 -framerate 30 -i pipe:0 \
  -i mist.wav -map 0:v:0 -map 1:a:0 \
  -vf 'scale=1440:648:flags=lanczos+accurate_rnd:out_color_matrix=bt709,format=yuv420p,fade=t=in:s=0:n=4,fade=t=out:s=362:n=12' \
  -c:v libx264 -preset medium -crf 15 -color_primaries bt709 -colorspace bt709 -color_trc bt709 \
  -c:a aac -b:a 224k -movflags +faststart -metadata title='Castaway | Undertow' \
  -metadata comment='An original choreographed duel on a wreck-strewn shore.' delivery/Castaway_Undertow.mp4
