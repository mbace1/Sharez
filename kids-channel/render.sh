#!/bin/bash
# render.sh [en fi]: Remotion render per language, then loudness-normalise to -14 LUFS (video stream copied); logs timings
cd "$(dirname "$0")/hh-video"; mkdir -p ../renders ../work
for l in ${@:-en fi}; do
  s=$(date +%s)
  npx remotion render proof-$l ../work/tmc_${l}_raw.mp4 --gl=swangle --concurrency=6 --codec=h264 --crf=18 --audio-codec=aac --log=error
  m=$(date +%s)
  ffmpeg -v error -y -i ../work/tmc_${l}_raw.mp4 -c:v copy -af loudnorm=I=-13.2:TP=-1.0:LRA=11 -ar 48000 -c:a aac -b:a 192k ../renders/tmc_proof_${l}.mp4
  e=$(date +%s); echo "render_$l remotion=$((m-s))s loudnorm=$((e-m))s" >> ../render_times_tmc.log
done
echo RENDER_DONE >> ../render_times_tmc.log
