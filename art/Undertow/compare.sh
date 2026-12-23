#!/bin/bash
# Optional review cut. Requires both renders' original 1600 x 720 RGBA frames.
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p delivery
old="$1"
new="$2"
font="$(fc-match -f '%{file}' 'Inter:style=Bold')"
label="drawtext=fontfile=$font:fontsize=23:fontcolor=0xF1F0E8:x=42:y=17"
note="drawtext=fontfile=$font:fontsize=19:fontcolor=0xB7C6CB:x=w-tw-30:y=18"
bar="scale=1080:486:flags=lanczos:out_color_matrix=bt709,format=yuv420p,pad=1080:540:0:54:0x10191E"
ffmpeg -v error -y \
 -f rawvideo -pixel_format rgba -video_size 1600x720 -framerate 12 -i <(cat "$old"/{060..083}.rgba "$old"/{116..143}.rgba "$old"/{180..207}.rgba "$old"/{264..291}.rgba) \
 -f rawvideo -pixel_format rgba -video_size 1600x720 -framerate 15 -i <(cat "$new"/{075..104}.rgba "$new"/{145..179}.rgba "$new"/{225..259}.rgba "$new"/{330..364}.rgba) \
 -filter_complex "[0:v]$bar,drawbox=x=23:y=16:w=6:h=23:c=0xd8ac70:t=fill,$label:text='ORIGINAL',$note:text='BREAKWATER    /    0.5x',fps=30[a];[1:v]$bar,drawbox=x=23:y=16:w=6:h=23:c=0x57d7c3:t=fill,$label:text='REVISED',$note:text='UNDERTOW    /    0.5x',fps=30[b];[a][b]vstack=inputs=2[v]" \
 -map '[v]' -an -c:v libx264 -preset veryfast -crf 17 -color_primaries bt709 -color_trc bt709 -colorspace bt709 -pix_fmt yuv420p -movflags +faststart -metadata title='Castaway | Motion comparison at half speed' delivery/Castaway_Motion_Compare.mp4
