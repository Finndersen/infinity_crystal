#!/usr/bin/env bash
# Stitch the pattern videos side by side for the README, as both a looping GIF and an MP4.
# Usage: docs/images/make_pattern_strip.sh <clips_dir> <out_dir>
#   clips_dir: portrait phone videos (*.mp4), used in filename order; keep them out of git
#   (media/raw/ is ignored). STARTS holds each clip's start offset in seconds; each clip
#   must run at least STARTS + VIDEO_D seconds.
# Each clip is trimmed, then stabilised on its pedestal with stabilise_clip.py (needs uv).
# Writes <out_dir>/strip.mp4 (30 fps, VIDEO_D s, fades) and <out_dir>/strip.gif (GIF_FPS, GIF_D s,
# seamless loop); copy the GIF to docs/images/pattern-strip.gif.
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
CLIPS="$1"; OUT="$2"
STARTS=(0.1 0.0 1.5 2.0 1.5 1.0)
VIDEO_D=8.5; VIDEO_TW=320; VIDEO_FPS=30
GIF_D=7;     GIF_TW=192;   GIF_FPS=10; GIF_COLOURS=96
FADE=0.4; LOOP_X=0.8
WORK="$OUT/work"; mkdir -p "$WORK"
FILES=(); while IFS= read -r f; do FILES+=("$f"); done < <(ls "$CLIPS"/*.mp4 | sort)

# stack <fades|loop> <duration> <tile_width> <fps> <output>
#   fades: fade each tile in from and out to black.
#   loop:  crossfade each tile's last LOOP_X s into its own start, so a looping GIF has no seam
#          (reads duration + LOOP_X s of each clip).
stack() {
  local mode="$1" d="$2" tw="$3" fps="$4" out="$5" th=$(( $3 * 16 / 9 ))
  local inputs=() filt="" labels="" fmt
  for i in "${!FILES[@]}"; do
    inputs+=(-i "$WORK/stab_$i.mp4")
    fmt="fps=$fps,scale=$tw:$th:force_original_aspect_ratio=increase,crop=$tw:$th,format=yuv420p"
    case "$mode" in
      fades)
        filt+="[$i:v]trim=0:$d,setpts=PTS-STARTPTS,$fmt,"
        filt+="fade=t=in:st=0:d=$FADE,fade=t=out:st=$(echo "$d - $FADE" | bc):d=$FADE[v$i];" ;;
      loop)
        filt+="[$i:v]$fmt,split[a$i][b$i];"
        filt+="[a$i]trim=$LOOP_X:$(echo "$d + $LOOP_X" | bc),setpts=PTS-STARTPTS[t$i];"
        filt+="[b$i]trim=0:$LOOP_X,setpts=PTS-STARTPTS[h$i];"
        filt+="[t$i][h$i]xfade=transition=fade:duration=$LOOP_X:offset=$(echo "$d - $LOOP_X" | bc)[v$i];" ;;
      *) echo "stack: unknown mode '$mode'" >&2; exit 1 ;;
    esac
    labels+="[v$i]"
  done
  filt+="${labels}hstack=inputs=${#FILES[@]}[strip]"
  ffmpeg -v error -y "${inputs[@]}" -filter_complex "$filt" -map "[strip]" \
    -c:v libx264 -preset slow -crf 23 -pix_fmt yuv420p -movflags +faststart "$out"
}

for i in "${!FILES[@]}"; do
  ffmpeg -v error -y -ss "${STARTS[$i]}" -t "$VIDEO_D" -i "${FILES[$i]}" \
    -vf "fps=$VIDEO_FPS,scale=540:-2" -an -c:v libx264 -crf 14 "$WORK/trim_$i.mp4"
  uv run --quiet "$HERE/stabilise_clip.py" "$WORK/trim_$i.mp4" "$WORK/stab_$i.mp4"
done

stack fades "$VIDEO_D" "$VIDEO_TW" "$VIDEO_FPS" "$OUT/strip.mp4"
stack loop "$GIF_D" "$GIF_TW" "$GIF_FPS" "$WORK/gif_src.mp4"
ffmpeg -v error -y -i "$WORK/gif_src.mp4" -vf "split[a][b];[a]palettegen=max_colors=$GIF_COLOURS:stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle" -loop 0 "$OUT/strip.gif"
ls -la "$OUT"/strip.*
