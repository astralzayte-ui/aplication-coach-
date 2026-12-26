"""Deuxième contrôle des prix, sans Gemini : le prix d'un plat est-il bien le premier qui suit son nom ?

Usage : python controler_prix.py     retire les plats douteux de sortie/cartes/*.json et dit ce qu'il reste
"""

from __future__ import annotations

import json
import re
from pathlib import Path
from urllib.parse import urlparse

from mettre_en_carte import plat_net, prix_nets

SORTIE = Path(__file__).resolve().parent / "sortie"
MONTANT = re.compile(r"\d{1,3}(?:\s?[.,€]\s?\d{1,2})?(?=\s*(?:€|euros?|$|/|\s{2,}|\n))|\d{1,3}\s?€(?:\d{2})?", re.M)


def places(source: str, nom: str) -> list[int]:
    """Où finit chaque ligne qui commence le nom de ce plat, dans le texte d'origine."""
    debut = " ".join(plat_net(nom).split()[:4])
    fins, n = [], 0
    for ligne in source.splitlines(keepends=True):
        if debut and (i := plat_net(ligne).find(debut)) >= 0:
            fins.append((n, n + len(ligne), i))
        n += len(ligne)
    return fins


def suit(source: str, plat: dict) -> bool:
    voulus = prix_nets(plat["prix"])
    for debut, fin, _ in places(source, plat["nom"]):
        # sur la même ligne, puis dans les lignes qui suivent
        apres = source[debut:fin + 420]
        trouves = [prix_nets(m[0] if "€" in m[0] else m[0] + " €") for m in MONTANT.finditer(apres)]
        a_plat = [x for t in trouves for x in t][:max(4, 2 * len(voulus))]
        if all(v in a_plat for v in voulus):
            return True
    return False


def main() -> None:
    for f in sorted((SORTIE / "cartes").glob("*.json")):
        c = json.loads(f.read_text())
        if c["a_relire"] or c.get("prix_controles"):
            continue
        source = (SORTIE / "textes" / f"{urlparse(c['site']).netloc}.txt").read_text()
        tous = [p for r in c["rubriques"] for p in r["plats"]]
        doutes = [p for p in tous if not suit(source, p)]
        if doutes:
            print(f"{c['nom'][:34]:36}{len(doutes)}/{len(tous)}", "|", "; ".join(f"{p['nom'][:26]} {p['prix']}" for p in doutes[:3]))
        for r in c["rubriques"]:
            r["plats"] = [p for p in r["plats"] if p not in doutes]
        c["rubriques"] = [r for r in c["rubriques"] if r["plats"]]
        c |= {"prix_controles": True, "doutes": len(doutes)}
        f.write_text(json.dumps(c, ensure_ascii=False, indent=1))


if __name__ == "__main__":
    main()
