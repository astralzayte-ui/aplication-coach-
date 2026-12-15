#!/usr/bin/env bash
# Génère une image avec Gemini et l'enregistre en JPG, prête pour "photo" dans projet.json.
# Usage : tools/gemini_image.sh "<prompt>" <sortie.jpg> [9:16|1:1|16:9|3:4]
# Clé : variable GEMINI_API_KEY, ou clé injectée par le proxy (cloud Claude Code) : rien à faire.
# Bascule de modèle automatique si l'un est saturé ou indisponible.
set -euo pipefail
PROMPT="$1"; OUT="$2"; RATIO="${3:-1:1}"
KEY="${GEMINI_API_KEY:-dummy}"
TMP=$(mktemp -d)
BODY=$(python3 -c 'import json,sys;print(json.dumps({"contents":[{"parts":[{"text":sys.argv[1]}]}],"generationConfig":{"responseModalities":["IMAGE"],"imageConfig":{"aspectRatio":sys.argv[2]}}}))' "$PROMPT" "$RATIO")
for M in gemini-3.1-flash-image gemini-3-pro-image gemini-3.1-flash-image-preview gemini-3-pro-image-preview gemini-2.5-flash-image; do
  CODE=$(curl -s -m 180 -o "$TMP/r.json" -w "%{http_code}" -H "x-goog-api-key: $KEY" -H "Content-Type: application/json" \
    -d "$BODY" "https://generativelanguage.googleapis.com/v1beta/models/$M:generateContent" || echo 000)
  if [ "$CODE" = "200" ] && python3 - "$TMP/r.json" "$TMP/img" <<'PY'
import json,sys,base64
d=json.load(open(sys.argv[1]))
for c in d.get("candidates",[]):
    for p in c.get("content",{}).get("parts",[]):
        b=p.get("inlineData") or p.get("inline_data")
        if b: open(sys.argv[2],"wb").write(base64.b64decode(b["data"])); sys.exit(0)
sys.exit(1)
PY
  then
    ffmpeg -v error -y -i "$TMP/img" -q:v 3 "$OUT"; echo "ok $OUT ($M)"; rm -rf "$TMP"; exit 0
  fi
  echo "modèle $M : HTTP $CODE, essai du suivant" >&2
done
echo "ÉCHEC : aucun modèle n'a rendu d'image" >&2; rm -rf "$TMP"; exit 1
