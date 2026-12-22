#!/bin/bash
# build.sh <dossier pub> <voix.wav> <timings.txt> <sortie.mp4>
set -e
D=$1; V=$2; S=$3; OUT=$4
F=/usr/share/fonts/opentype/inter/InterDisplay-Bold.otf
FIN=$(grep '^#FIN' $S | cut -d'|' -f2)
END=$(python3 -c "print(round($FIN+0.3+0.25,2))")
DUR=$(python3 -c "print(max(10.0, round($END+1.3,2)))")
FADE=$(python3 -c "print(round($DUR-0.8,2))")
mkdir -p $D/t2
TXT="fontfile=$F:fontcolor=white:borderw=5:bordercolor=black:x=(w-text_w)/2"
VF="[0:v]tpad=stop_mode=clone:stop_duration=3,scale=720:1280:force_original_aspect_ratio=increase,crop=720:1280,setsar=1"
VF="$VF,drawtext=$TXT:textfile=$D/t/hook.txt:fontsize=56:y=h*0.34:enable='between(t,0,2.2)'"
i=0
grep -v '^#' $S | while IFS='|' read txt a b; do echo -n "$txt" > $D/t2/s$i.txt; echo "$i|$a|$b"; i=$((i+1)); done > $D/t2/idx
while IFS='|' read i a b; do
  a2=$(python3 -c "print(round($a+0.3,2))"); b2=$(python3 -c "print(round($b+0.3,2))")
  VF="$VF,drawtext=$TXT:textfile=$D/t2/s$i.txt:fontsize=40:y=h*0.72:enable='gte(t,$a2)*lt(t,$b2)'"
done < $D/t2/idx
VF="$VF,drawtext=$TXT:textfile=$D/t/prix.txt:fontsize=58:y=h*0.34:enable='gte(t,$END)'"
VF="$VF,drawtext=$TXT:textfile=$D/t/marque.txt:fontsize=40:y=h*0.34+72:enable='gte(t,$END)'"
VF="$VF,drawtext=$TXT:textfile=$D/t/ia.txt:fontsize=22:borderw=3:y=h-70,fps=30,format=yuv420p[v]"
VEND=$(python3 -c "print(round($FIN+0.3,2))")
AF="[1:a]highpass=f=70,acompressor=ratio=2,loudnorm=I=-14,adelay=300|300[vo];[2:a]volume='if(lt(t,$VEND),0.09,0.22)':eval=frame,afade=t=out:st=$FADE:d=0.8[mu];[vo][mu]amix=inputs=2:normalize=0:duration=longest,alimiter=limit=0.85[a]"
if [ -n "$NOMUSIC" ]; then
  AF="[1:a]highpass=f=70,acompressor=ratio=2,loudnorm=I=-14,adelay=300|300,apad,alimiter=limit=0.85[a]"
  ffmpeg -hide_banner -loglevel error -y -i $D/brut.mp4 -i $V -filter_complex "$VF;$AF" -map "[v]" -map "[a]" -t $DUR -c:v libx264 -crf 20 -preset medium -c:a aac -b:a 192k -movflags +faststart $OUT
  echo "ok $OUT (sans musique) fin_voix=$FIN carte=$END"; exit 0
fi
ffmpeg -hide_banner -loglevel error -y -i $D/brut.mp4 -i $V -i $D/musique.mp3 -filter_complex "$VF;$AF" -map "[v]" -map "[a]" -t $DUR -c:v libx264 -crf 20 -preset medium -c:a aac -b:a 192k -movflags +faststart $OUT
echo "ok $OUT fin_voix=$FIN carte=$END"
