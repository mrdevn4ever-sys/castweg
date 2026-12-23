#!/usr/bin/env bash
# Run in an empty directory with Node.js 24, Linux Mesa, Python and FFmpeg.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
base=$(cd "$here/../.." && pwd)
node "$here/check.mjs"
mkdir replay-work
cd replay-work
mkdir ops
cp "$here/combat.mjs" "$base/ops/preview.mjs" "$base/ops/preview_gl.py" ops/
ln -s "$base/web" web
node ops/preview.mjs --width=1280 --combat=slow.mp4 --score=slow.json
node "$base/ops/score.mjs" slow.json audio.wav
node "$here/panels.mjs"
# Cut the last second of the first shot after the Guard has fallen.
printf ",select='not(between(n,168,191))',settb=1/24,setpts=N" >> panel.filter
ffmpeg -v error -y -i slow.mp4 -i audio.wav -filter_script:v panel.filter -filter_complex "[1:a]asplit=2[b1][b2];[b1]atrim=end_sample=336000,afade=t=out:st=6.96:d=0.04,asetpts=PTS-STARTPTS[b3];[b2]atrim=start_sample=384000,afade=t=in:st=8:d=0.01,asetpts=PTS-STARTPTS[b4];[b3][b4]concat=n=2:v=0:a=1[a]" -map 0:v -map "[a]" -c:v libx264 -preset veryfast -crf 17 -pix_fmt yuv420p -threads 4 -c:a aac -b:a 192k -metadata title="Castaway • The Broken Bell | Impacts" -movflags +faststart impacts.mp4
ffprobe -v error -show_entries stream=index,codec_name,width,height,r_frame_rate,nb_frames,channels,duration:format=size -of default=noprint_wrappers=1 impacts.mp4
ffmpeg -v error -y -i impacts.mp4 -vf "select='eq(n,0)+eq(n,62)+eq(n,145)+eq(n,167)+eq(n,216)+eq(n,258)+eq(n,373)+eq(n,427)',scale=576:-2,tile=2x4" -frames:v 1 verify.png
ffmpeg -v error -y -i impacts.mp4 -c:a copy -c:v libx264 -threads 4 -preset fast -crf 22 -movflags +faststart Impacts.mp4
