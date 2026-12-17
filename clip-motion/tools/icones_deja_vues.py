"""Vérifie que les logos/images d'un clip n'ont pas déjà servi dans les clips précédents.
python3 tools/icones_deja_vues.py projets/<nom>   -> liste les icônes déjà utilisées ailleurs (à remplacer)"""
import json, sys
from pathlib import Path
cible = Path(sys.argv[1]).resolve()
autres = {}
for f in sorted(cible.parent.glob("*/projet.json")):
    if f.parent == cible: continue
    for im in json.loads(f.read_text()).get("images", []):
        if im.get("icone"): autres.setdefault(im["icone"], set()).add(f.parent.name)
deja = [(im.get("sur") or im.get("temps"), im["icone"], sorted(autres[im["icone"]]))
        for im in json.loads((cible / "projet.json").read_text()).get("images", []) if im.get("icone") in autres]
for sur, ic, ou in deja: print(f"déjà vue : {ic} (sur {sur}) -> utilisée dans {', '.join(ou)}")
print("icônes déjà vues :", len(deja))
