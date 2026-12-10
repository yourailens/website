#!/usr/bin/env bash
# Fail if any given video is not web-ready. Used by .githooks/pre-commit on staged videos.
#
# Web-ready means: .mp4 with H.264 video and AAC or no audio (or .webm with VP9/AV1 + Opus as an extra source), moov index before the media (faststart),
# no side longer than 1920px, video bitrate <= MAX_KBPS.
# Fix failures with: scripts/optimize-videos.sh
#
# Usage: scripts/check-videos.sh file [file...]
set -uo pipefail

MAX_KBPS="${MAX_KBPS:-6500}"
fail=0

moov_first() {
  python3 -I - "$1" <<'PY'
import struct, sys
order = []
with open(sys.argv[1], "rb") as f:
    while True:
        h = f.read(8)
        if len(h) < 8:
            break
        size, kind = struct.unpack(">I4s", h)
        hl = 8
        if size == 1:
            size = struct.unpack(">Q", f.read(8))[0]
            hl = 16
        order.append(kind)
        if size == 0:
            break
        f.seek(size - hl, 1)
print("yes" if b"moov" in order and b"mdat" in order and order.index(b"moov") < order.index(b"mdat") else "no")
PY
}

if ! command -v ffprobe >/dev/null; then
  echo "check-videos: ffprobe not found; install ffmpeg to check videos." >&2
  exit 1
fi

for f in "$@"; do
  [[ -f "$f" ]] || continue
  problems=()
  ext="${f##*.}"
  # .webm (VP9/AV1) is allowed only as an extra <source> next to an .mp4 fallback.
  [[ "${ext,,}" == "mp4" || "${ext,,}" == "webm" ]] || problems+=(".$ext is not served reliably; use .mp4")

  read -r codec width height vbr < <(ffprobe -v error -select_streams v:0 \
    -show_entries stream=codec_name,width,height,bit_rate -of csv=p=0 "$f" | tr ',' ' ')
  [[ "$vbr" =~ ^[0-9]+$ ]] || vbr="$(ffprobe -v error -show_entries format=bit_rate -of csv=p=0 "$f")"
  kbps=$(( ${vbr:-0} / 1000 ))
  audio="$(ffprobe -v error -select_streams a:0 -show_entries stream=codec_name -of csv=p=0 "$f")"

  if [[ "${ext,,}" == "webm" ]]; then
    [[ "$codec" == "vp9" || "$codec" == "av1" ]] || problems+=("webm video codec is $codec; use vp9 or av1")
    [[ -z "$audio" || "$audio" == "opus" ]] || problems+=("webm audio codec is $audio; use opus")
  else
    [[ "$codec" == "h264" ]] || problems+=("video codec is $codec; browsers need h264")
    [[ -z "$audio" || "$audio" == "aac" ]] || problems+=("audio codec is $audio; use aac")
  fi
  (( ${width:-0} <= 1920 && ${height:-0} <= 1920 )) || problems+=("${width}x${height} is larger than 1920px")
  (( kbps <= MAX_KBPS )) || problems+=("video bitrate ${kbps} kbps is above ${MAX_KBPS}")
  [[ "${ext,,}" != "mp4" || "$(moov_first "$f")" == "yes" ]] || problems+=("moov index is at the end (not faststart): cannot play until fully downloaded")

  if (( ${#problems[@]} )); then
    fail=1
    echo "✗ $f"
    printf '    - %s\n' "${problems[@]}"
  fi
done

if (( fail )); then
  echo
  echo "Fix with: scripts/optimize-videos.sh   (re-encodes public/videos in place)"
  echo "Bypass once (not recommended): git commit --no-verify"
fi
exit "$fail"
