#!/usr/bin/env bash
# Renders both cuts, moves the index to the front of the file (+faststart) and prints a report.
#   scripts/render.sh            # both
#   scripts/render.sh 16x9       # one
set -euo pipefail
cd "$(dirname "$0")/.."
OUT=../out
mkdir -p "$OUT"
FF="${FFMPEG:-$(python -c 'import imageio_ffmpeg; print(imageio_ffmpeg.get_ffmpeg_exe())')}"
FP=node_modules/@remotion/compositor-win32-x64-msvc/ffprobe.exe
[ -x "$FP" ] || FP=ffprobe
for v in ${@:-16x9 1x1}; do
  id="Promo${v}"
  tmp="$OUT/.tmp-$v.mp4"
  final="$OUT/hollow-crypt-promo-$v.mp4"
  # 1080x1080 has 56% of the pixels of 1920x1080, so it gets a lower bitrate.
  # 7 Mb/s x 45 s ~ 40 MB, comfortably under X's 50 MB.
  rate=$([ "$v" = "1x1" ] && echo 5000k || echo 7000k)
  maxrate=$([ "$v" = "1x1" ] && echo 8000k || echo 11000k)
  # 1. Remotion renders a near-lossless intermediate
  npx remotion render src/index.ts "$id" "$tmp" --codec=h264 --crf=10 --pixel-format=yuv420p --audio-codec=aac --audio-bitrate=320k --log=error
  # 2. Final encode: two-pass H.264 at a fixed size, yuv420p in TV range, AAC, exactly 45 s, +faststart
  common=(-i "$tmp" -t 45 -vf "scale=in_range=auto:out_range=tv,format=yuv420p" -color_range tv -colorspace bt709 -color_primaries bt709 -color_trc bt709
          -c:v libx264 -preset slow -profile:v high -b:v "$rate" -maxrate "$maxrate" -bufsize "$maxrate" -r 30 -g 60)
  "$FF" -v error -y "${common[@]}" -pass 1 -passlogfile "$OUT/.x264-$v" -an -f null -
  "$FF" -v error -y "${common[@]}" -pass 2 -passlogfile "$OUT/.x264-$v" -c:a aac -b:a 192k -ar 48000 -movflags +faststart "$final"
  rm -f "$OUT"/.x264-"$v"*
  rm -f "$tmp"
  echo "== $final"
  "$FP" -v error -show_entries stream=codec_name,profile,width,height,pix_fmt,r_frame_rate,sample_rate,channels -show_entries format=duration,size,bit_rate -of default=nw=1 "$final"
done
