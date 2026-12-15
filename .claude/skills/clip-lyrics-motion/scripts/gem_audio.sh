#!/usr/bin/env bash
# Envoie un extrait audio à Gemini (inline) avec une consigne. Usage : gem_audio.sh extrait.mp3 consigne.txt sortie.json
set -u
TMP=$(mktemp -d)
base64 -w0 "$1" > "$TMP/a.b64"
jq -n --rawfile d "$TMP/a.b64" --rawfile p "$2" '{contents:[{parts:[{inline_data:{mime_type:"audio/mp3",data:$d}},{text:$p}]}],generationConfig:{temperature:0.1}}' > "$TMP/body.json"
for m in gemini-3.8-flash gemini-3.7-flash gemini-3.6-flash gemini-3.5-flash gemini-3-flash-preview gemini-flash-latest; do
  R=$(curl -sS --max-time 300 "https://generativelanguage.googleapis.com/v1beta/models/$m:generateContent" -H "Content-Type: application/json" -d @"$TMP/body.json")
  C=$(echo "$R" | jq -r '.error.code // empty')
  if [ -z "$C" ]; then echo "$R" | jq -r '[.candidates[0].content.parts[]? | select(.thought != true) | .text // empty] | join("")' | sed '/^```/d' > "$3"; [ -s "$3" ] && { echo "modèle $m" >&2; exit 0; }; fi
  echo "$m erreur $C" >&2
done; exit 1
