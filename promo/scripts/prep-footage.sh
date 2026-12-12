#!/usr/bin/env bash
# Converts the recorded clips in ../footage (variable frame rate WebM from MediaRecorder)
# into constant 30 fps H.264 in public/footage, which Remotion can seek frame-exactly.
set -euo pipefail
cd "$(dirname "$0")/.."
FF="${FFMPEG:-$(python -c 'import imageio_ffmpeg; print(imageio_ffmpeg.get_ffmpeg_exe())')}"
for f in ../footage/*.webm ../footage/*.mp4 ../footage/*.mov; do
  [ -e "$f" ] || continue
  n=$(basename "${f%.*}")
  size="1920:1080"
  [ "$n" = phone ] && size="1688:780"   # the phone clip keeps its own wide shape (844x390 at 2x)
  "$FF" -v error -y -i "$f" -an -vf "fps=30,scale=$size:flags=lanczos,format=yuv420p" \
    -c:v libx264 -preset slow -crf 14 -g 15 "public/footage/$n.mp4"
  echo "prepared $n"
done
