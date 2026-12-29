"""Garder les petits restaurants : python petits.py     complète sortie/tailles.json et sortie/ecartes.txt

Cherche chaque restaurant de la liste dans le registre officiel des entreprises (recherche-entreprises.api.gouv.fr,
gratuit). Écarte les sociétés de 20 salariés et plus, celles qui ont plusieurs restaurants et celles qui sont fermées.
Un restaurant introuvable est gardé : son enseigne n'est souvent pas le nom de sa société.
"""

from __future__ import annotations

import asyncio
import json
import re
from collections import Counter
from pathlib import Path

import httpx

from restaurants import simple

SORTIE = Path(__file__).resolve().parent / "sortie"
API = "https://recherche-entreprises.api.gouv.fr/search"
SALARIES = {"NN": 0, "00": 0, "01": 1, "02": 3, "03": 6, "11": 10, "12": 20, "21": 50, "22": 100}     # au-delà : grand
VIDES = {"restaurant", "brasserie", "auberge", "hotel", "chez", "pizzeria", "bistrot", "cafe", "le", "la", "les", "l", "du", "de", "des", "d", "au", "aux", "et", "a", "bar"}


def mots(t: str) -> set[str]:
    return set(re.findall(r"[a-z0-9]+", simple(t))) - VIDES


def le_bon(nom: str, ville: str, trouves: list[dict]) -> dict | None:
    """La société dont l'enseigne ou le nom contient tous les mots du restaurant, dans la même commune.

    Une société ouverte passe avant une société fermée : après une vente, l'ancienne garde la même enseigne."""
    voulus, bons = mots(nom), []
    for e in trouves if voulus else []:
        for lieu in e.get("matching_etablissements") or [e["siege"]]:
            noms = " ".join([e.get("nom_complet") or "", *(lieu.get("liste_enseignes") or []), lieu.get("nom_commercial") or ""])
            if voulus <= mots(noms) and simple(ville).replace("-", " ") in simple(lieu.get("adresse") or "").replace("-", " "):
                bons.append({"salaries": SALARIES.get(e.get("tranche_effectif_salarie") or "NN", 250), "lieux": e.get("nombre_etablissements_ouverts") or 0,
                        "ferme": e.get("etat_administratif") == "C" or lieu.get("etat_administratif") == "F"})
    return min(bons, key=lambda x: x["ferme"], default=None)


def refus(t: dict | None) -> str:
    if not t:
        return ""
    return "fermé" if t["ferme"] else "20 salariés ou plus" if t["salaries"] >= 20 else "plusieurs restaurants" if t["lieux"] > 3 else ""


async def main() -> None:
    fichier = SORTIE / "tailles.json"
    tailles = json.loads(fichier.read_text()) if fichier.exists() else {}
    a_voir = [r for r in json.loads((SORTIE / "liste.json").read_text()) if r["site"] not in tailles]
    depart = asyncio.Lock()
    async with httpx.AsyncClient(timeout=15) as c:
        async def un(r: dict) -> None:
            nom = re.sub(r"\s+-\s+.+$", "", re.sub(r"(?i)^restaurant\s*-\s*", "", r["nom"]))
            ville = re.sub(r"\s+(?:\d+|cedex).*$", "", r["ville"], flags=re.I)
            for essai in range(4):
                async with depart:         # le service accepte 7 demandes par seconde
                    await asyncio.sleep(0.2)
                try:
                    rep = await c.get(API, params={"q": f"{nom} {ville}", "section_activite_principale": "I", "per_page": 10})
                    if rep.status_code == 200:
                        tailles[r["site"]] = le_bon(nom, ville, rep.json()["results"])
                        return
                except (httpx.HTTPError, ValueError):
                    pass
                await asyncio.sleep(1 + essai)
        await asyncio.gather(*map(un, a_voir))
    fichier.write_text(json.dumps(tailles, ensure_ascii=False, indent=1))
    deja = set((SORTIE / "ecartes.txt").read_text().split())
    dehors = {s: x for s, t in tailles.items() if (x := refus(t)) and s not in deja}
    with (SORTIE / "ecartes.txt").open("a") as f:
        f.writelines(s + "\n" for s in sorted(dehors))
    print(len(a_voir), "cherchés,", sum(t is not None for t in tailles.values()), "retrouvés sur", len(tailles), "| écartés :", dict(Counter(dehors.values())))


if __name__ == "__main__":
    asyncio.run(main())
