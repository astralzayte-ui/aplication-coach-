#!/usr/bin/env bash
# Pose la carte de fin "EDITED BY LE DOUBLE J" après le dernier mot et sort une vidéo de 1:00 pile.
# Usage : tools/finaliser.sh projets/<nom> <coupe_en_s> <sortie.mp4>
#   coupe_en_s = moment juste après le dernier mot (dedans : 58.25). Lancer d'abord : node tools/render.mjs projets/<nom> --workers 4
set -euo pipefail
P="$1"; CUT="$2"; OUT="$3"; NOM=$(basename "$P"); ICI=$(cd "$(dirname "$0")/.." && pwd)
CARTE="$ICI/engine/assets/carte_fin.jpg"; FIN=60
ffmpeg -v error -y -i "$ICI/out/$NOM.mp4" -loop 1 -framerate 30 -i "$CARTE" -i "$P/audio.mp3" -filter_complex \
"[0:v]trim=0:$CUT,tpad=stop_mode=clone:stop_duration=3[b];[1:v]scale=1080:1920,setpts=PTS+$CUT/TB,scale=w='trunc(1080*(1.06-0.04*min(1,max(0,(t-$CUT)/1.75)))/2)*2':h=-2:eval=frame,crop=1080:1920,format=rgba,fade=in:st=$CUT:d=0.18:alpha=1[e];[b][e]overlay=0:0:enable='gte(t,$CUT)',format=yuv420p[v]" \
-map "[v]" -map 2:a -frames:v $((FIN*30)) -c:v libx264 -crf 19 -preset medium \
-af "afade=t=out:st=$(python3 -c "print($CUT-0.08)"):d=0.08,atrim=0:$FIN" -c:a aac -b:a 192k -t $FIN -movflags +faststart "$OUT"
ffprobe -v error -show_entries format=duration -of csv=p=0 "$OUT"
