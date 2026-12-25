#!/usr/bin/env bash
# Installe Sellbird et le lien TeemDrop. Relançable sans risque : rien n'est écrasé.
# Aucun mail n'est envoyé par ce script.
set -euo pipefail
ICI="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
CIBLE="${1:-$HOME/sellbird}"
VERSION="b9787e43dd06f75fb000b42aab8cd611fd93abb4"   # la version testée avec ce lien

PY=""
for p in python3.13 python3.12 python3.11 python3; do
  if command -v "$p" >/dev/null && "$p" -c 'import sys; sys.exit(sys.version_info < (3, 11))'; then PY="$p"; break; fi
done
[ -n "$PY" ] || { echo "Il faut Python 3.11 ou plus récent." >&2; exit 1; }

if [ ! -d "$CIBLE/.git" ]; then
  git init -q "$CIBLE"
  git -C "$CIBLE" remote add origin https://github.com/ethanplusai/sellbird.git
  git -C "$CIBLE" fetch -q --depth 1 origin "$VERSION"
  git -C "$CIBLE" checkout -q FETCH_HEAD
fi
[ -d "$CIBLE/.venv" ] || "$PY" -m venv "$CIBLE/.venv"
"$CIBLE/.venv/bin/pip" install -q --disable-pip-version-check -e "$CIBLE" -e "$ICI"
if [ -z "${TEEMDROP_NAVIGATEUR:-}" ]; then "$CIBLE/.venv/bin/playwright" install chromium; fi

[ -e "$CIBLE/.env" ] || { cp "$CIBLE/.env.example" "$CIBLE/.env"; chmod 600 "$CIBLE/.env"; }
[ -e "$CIBLE/sellbird.local.yaml" ] || cp "$ICI/sellbird.exemple.yaml" "$CIBLE/sellbird.local.yaml"
[ -e "$CIBLE/skills/regles_mails.md" ] || cp "$ICI/regles_mails.md" "$CIBLE/skills/regles_mails.md"

"$CIBLE/.venv/bin/sellbird" teemdrop --help >/dev/null
echo "Prêt dans $CIBLE. Rien n'est envoyé."
