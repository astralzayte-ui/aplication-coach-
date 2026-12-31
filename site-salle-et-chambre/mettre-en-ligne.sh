#!/bin/bash
# bash mettre-en-ligne.sh          version d'essai, à une adresse cachée : https://essai.lacarteneuve.pages.dev
# bash mettre-en-ligne.sh public   le vrai site : seulement après l'accord du propriétaire
# WRANGLER : chemin de l'outil de Cloudflare, sinon npx le télécharge. La clé reste dans le coffre de l'environnement.
set -euo pipefail
cd "$(dirname "$0")"
export CLOUDFLARE_API_TOKEN=${CLOUDFLARE_API_TOKEN:-dummy} WRANGLER_SEND_METRICS=false
CLOUDFLARE_ACCOUNT_ID=$(curl -sf https://api.cloudflare.com/client/v4/accounts/ -H "Authorization: Bearer $CLOUDFLARE_API_TOKEN" | python3 -I -c "import json,sys;print(json.load(sys.stdin)['result'][0]['id'])")
export CLOUDFLARE_ACCOUNT_ID
npm test
node construire.mjs --final
branche=essai
[ "${1:-}" = public ] && branche=main
${WRANGLER:-npx --yes wrangler@4} pages deploy sortie/site --project-name lacarteneuve --branch "$branche" --commit-dirty=true
