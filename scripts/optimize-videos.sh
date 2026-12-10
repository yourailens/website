#!/usr/bin/env bash
# Make public/videos web-friendly: H.264 + AAC MP4 with the moov index at the front (faststart).
#
#   - H.264, index already at front, video bitrate <= MAX_KBPS  -> left alone
#   - H.264, index at end, bitrate <= MAX_KBPS                  -> remuxed only (lossless)
#   - HEVC, .mov, or bitrate above MAX_KBPS                     -> re-encoded (CRF, capped to 1920px)
#
# .mov inputs are written as .mp4 (or <name>-mov.mp4 if that name is taken) and the .mov is deleted;
# update code references (and next.config redirects) accordingly.
# Originals stay recoverable from git history.
#
# Usage: scripts/optimize-videos.sh [dir]   (default: public/videos)
set -euo pipefail

DIR="${1:-public/videos}"
MAX_KBPS="${MAX_KBPS:-5500}"
CRF="${CRF:-23}"
PRESET="${PRESET:-slow}"
MARK="yail-web-optimized"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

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

shopt -s nullglob
for src in "$DIR"/*.mp4 "$DIR"/*.mov "$DIR"/*.m4v; do
  name="$(basename "$src")"
  ext="${name##*.}"
  base="${name%.*}"
  dest="$DIR/$base.mp4"
  # A .mov must never overwrite a different video that already has the .mp4 name.
  [[ "$ext" != "mp4" && -e "$dest" ]] && dest="$DIR/$base-$ext.mp4"
  out="$TMP/$base.mp4"

  if [[ "$(ffprobe -v error -show_entries format_tags=comment -of csv=p=0 "$src")" == "$MARK" ]]; then
    printf "%-32s skip     (already optimized)\n" "$name"
    continue
  fi

  codec="$(ffprobe -v error -select_streams v:0 -show_entries stream=codec_name -of csv=p=0 "$src")"
  vbr="$(ffprobe -v error -select_streams v:0 -show_entries stream=bit_rate -of csv=p=0 "$src")"
  [[ "$vbr" =~ ^[0-9]+$ ]] || vbr="$(ffprobe -v error -show_entries format=bit_rate -of csv=p=0 "$src")"
  kbps=$(( ${vbr:-0} / 1000 ))
  has_audio="$(ffprobe -v error -select_streams a -show_entries stream=index -of csv=p=0 "$src" | head -1)"
  front="$(moov_first "$src")"

  if [[ "$codec" == "h264" && "$ext" != "mov" && "$kbps" -le "$MAX_KBPS" ]]; then
    if [[ "$front" == "yes" ]]; then
      printf "%-32s skip     (h264, %d kbps, faststart)\n" "$name" "$kbps"
      continue
    fi
    action="remux"
    ffmpeg -nostdin -v error -y -i "$src" -map 0 -c copy -metadata comment="$MARK" -movflags +faststart "$out"
  else
    action="encode"
    audio_args=(-an)
    [[ -n "$has_audio" ]] && audio_args=(-c:a aac -b:a 128k -ac 2)
    ffmpeg -nostdin -v error -y -i "$src" -map 0:v:0 -map '0:a:0?' \
      -c:v libx264 -preset "$PRESET" -crf "$CRF" -profile:v high -pix_fmt yuv420p \
      -maxrate 6M -bufsize 12M \
      -vf "scale=w='min(1920,iw)':h='min(1920,ih)':force_original_aspect_ratio=decrease:force_divisible_by=2" \
      "${audio_args[@]}" -metadata comment="$MARK" -movflags +faststart "$out"
  fi

  before=$(stat -c %s "$src")
  after=$(stat -c %s "$out")
  mv -f "$out" "$dest"
  [[ "$src" != "$dest" ]] && rm -f "$src"
  printf "%-32s %-8s %s -> %s  (%s, %d kbps)\n" "$name" "$action" \
    "$(numfmt --to=iec "$before")" "$(numfmt --to=iec "$after")" "$codec" "$kbps"
done
