#!/usr/bin/env bash
# Build the pattern showcase media from portrait phone clips of the crystal:
#   <out_dir>/strip.gif    all clips side by side, seamless loop (README banner strip)
#   <out_dir>/strip.mp4    all clips side by side, 30 fps, fades in/out
#   <out_dir>/showcase.mp4 1920x1080, 30 fps: SETS of three clips side by side, crossfading
#                          from one set to the next (YouTube upload)
# Usage: docs/images/make_pattern_media.sh <clips_dir> <out_dir>
#   clips_dir: *.mp4, used in filename order; keep them out of git (media/ is ignored).
#   STARTS holds each clip's start offset in seconds. Each clip is trimmed to at most CLIP_D s
#   from there and stabilised on its pedestal with stabilise_clip.py (needs uv).
# Copy strip.gif to docs/images/pattern-strip.gif.
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
CLIPS="$1"; OUT="$2"
STARTS=(0.1 0.0 1.5 0.5 1.5 1.0)
CLIP_D=11
STRIP_D=8.5; STRIP_TW=320; STRIP_FPS=30
GIF_D=7;     GIF_TW=192;   GIF_FPS=10; GIF_COLOURS=96
SETS=("0 1 2" "3 4 5"); SET_D=(8.5 10.5); SET_TW=640; SET_TH=1080; SHOW_FPS=30
FADE=0.4; LOOP_X=0.8; SET_X=0.8
WORK="$OUT/work"; mkdir -p "$WORK"
FILES=(); while IFS= read -r f; do FILES+=("$f"); done < <(ls "$CLIPS"/*.mp4 | sort)

calc() { echo "$1" | bc; }

encode() {
  ffmpeg -v error -y "$@" -c:v libx264 -preset slow -pix_fmt yuv420p -movflags +faststart
}

# fit <tile_width> <tile_height> <fps>: filter scaling a stabilised clip to fill one tile.
# Any vertical excess is cut from the bottom (floor), never the crystal's apex.
fit() { echo "fps=$3,scale=$1:$2:force_original_aspect_ratio=increase,crop=$1:$2:(iw-ow)/2:0,format=yuv420p"; }

# strip <fades|loop> <duration> <tile_width> <fps> <output>
#   fades: fade each tile in from and out to black.
#   loop:  crossfade each tile's last LOOP_X s into its own start, so a looping GIF has no seam
#          (reads duration + LOOP_X s of each clip).
strip() {
  local mode="$1" d="$2" tw="$3" fps="$4" out="$5"
  local inputs=() filt="" labels="" f
  f=$(fit "$tw" $(( tw * 16 / 9 )) "$fps")
  for i in "${!FILES[@]}"; do
    inputs+=(-i "$WORK/stab_$i.mp4")
    case "$mode" in
      fades)
        filt+="[$i:v]trim=0:$d,setpts=PTS-STARTPTS,$f,"
        filt+="fade=t=in:st=0:d=$FADE,fade=t=out:st=$(calc "$d - $FADE"):d=$FADE[v$i];" ;;
      loop)
        filt+="[$i:v]$f,split[a$i][b$i];"
        filt+="[a$i]trim=$LOOP_X:$(calc "$d + $LOOP_X"),setpts=PTS-STARTPTS[t$i];"
        filt+="[b$i]trim=0:$LOOP_X,setpts=PTS-STARTPTS[h$i];"
        filt+="[t$i][h$i]xfade=transition=fade:duration=$LOOP_X:offset=$(calc "$d - $LOOP_X")[v$i];" ;;
      *) echo "strip: unknown mode '$mode'" >&2; exit 1 ;;
    esac
    labels+="[v$i]"
  done
  filt+="${labels}hstack=inputs=${#FILES[@]}[out]"
  encode "${inputs[@]}" -filter_complex "$filt" -map "[out]" -crf 23 "$out"
}

showcase() {
  local out="$1" inputs=() filt="" n=0 prev="" offset=0 total
  local f; f=$(fit "$SET_TW" "$SET_TH" "$SHOW_FPS")
  for s in "${!SETS[@]}"; do
    local labels="" k=0
    for i in ${SETS[$s]}; do
      inputs+=(-i "$WORK/stab_$i.mp4")
      filt+="[$n:v]trim=0:${SET_D[$s]},setpts=PTS-STARTPTS,$f[c$s$k];"
      labels+="[c$s$k]"; n=$((n + 1)); k=$((k + 1))
    done
    filt+="${labels}hstack=inputs=$k[s$s];"
    if [ -z "$prev" ]; then
      prev="s$s"; offset=$(calc "${SET_D[$s]} - $SET_X")
    else
      filt+="[$prev][s$s]xfade=transition=fade:duration=$SET_X:offset=$offset[x$s];"
      prev="x$s"; offset=$(calc "$offset + ${SET_D[$s]} - $SET_X")
    fi
  done
  total=$(calc "$offset + $SET_X")
  filt+="[$prev]fade=t=in:st=0:d=$FADE,fade=t=out:st=$(calc "$total - $FADE"):d=$FADE[out]"
  encode "${inputs[@]}" -filter_complex "$filt" -map "[out]" -crf 18 -r "$SHOW_FPS" "$out"
}

for i in "${!FILES[@]}"; do
  ffmpeg -v error -y -ss "${STARTS[$i]}" -t "$CLIP_D" -i "${FILES[$i]}" \
    -vf "fps=$SHOW_FPS,scale=1080:-2" -an -c:v libx264 -crf 12 "$WORK/trim_$i.mp4"
  uv run --quiet "$HERE/stabilise_clip.py" "$WORK/trim_$i.mp4" "$WORK/stab_$i.mp4"
done

strip fades "$STRIP_D" "$STRIP_TW" "$STRIP_FPS" "$OUT/strip.mp4"
strip loop "$GIF_D" "$GIF_TW" "$GIF_FPS" "$WORK/gif_src.mp4"
ffmpeg -v error -y -i "$WORK/gif_src.mp4" -vf "split[a][b];[a]palettegen=max_colors=$GIF_COLOURS:stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle" -loop 0 "$OUT/strip.gif"
showcase "$OUT/showcase.mp4"
ls -la "$OUT"/strip.* "$OUT"/showcase.mp4
