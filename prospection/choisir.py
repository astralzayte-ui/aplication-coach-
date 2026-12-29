"""Garder les restaurants à qui l'offre convient le mieux, puis écrire la liste.

Usage : python choisir.py [--nombre 100]     lit sortie/*.jsonl, écrit sortie/liste.csv et sortie/liste.json
        python choisir.py --ajouter --nombre 700     garde la liste en place et la complète
"""

from __future__ import annotations

import argparse
import asyncio
import csv
import json
import re
from collections import Counter
from pathlib import Path
from urllib.parse import urlparse

import httpx

from restaurants import BUREAU, METIER, marque, simple

SORTIE = Path(__file__).resolve().parent / "sortie"
PLATS_MIN, PLATS_MAX = 10, 160         # vins et boissons compris ; l'aperçu, lui, se limite aux plats qui tiennent sur la carte
AILLEURS = re.compile(r"food.?truck|traiteur|mobil|livraison|cave a|epicerie|boulangerie|cantine|cafeteria|creperie mobile|croisiere|bateau|chambre")
PAS_A_TABLE = re.compile(r"golf|thalasso|royal|padel|tennis|karting|bowl|volcan|zoo\\b|casino|snack|coffee|rapide|\bspa\b|resort|camping|club|bowling|glacier|glaces|salon de the|bar a vins?|brasseur|domaine|musee|parc\b|refuge|piscine|theatre|cinema|sushi|burger|tacos|kebab|crous|ecole|lycee|franchise")
MUETTE = re.compile(r"@(orange|wanadoo|free)\.fr$", re.I)     # ces boîtes ne disent jamais si l'adresse existe : en dernier choix
COLONNES = ["rang", "nom", "ville", "email", "site", "carte", "forme", "prix", "pourquoi"]


def noter(r: dict) -> tuple[int, str]:
    """(note, ce qu'on a constaté). Une note négative écarte le restaurant."""
    scan = r.get("forme") == "PDF image" and 0 < r.get("pages", 0) <= 8
    if r.get("change") or not (scan or (r["etat"] == "retenu" and PLATS_MIN <= r["prix"] <= PLATS_MAX)):
        return -1, ""
    if AILLEURS.search(simple(f"{r['nom']} {urlparse(r['site']).netloc}")):
        return -1, ""
    if scan:
        return 6, "carte mise en ligne comme une image"
    outil, annee = r.get("outil", ""), r.get("annee", 0)
    if r["forme"] == "PDF":
        if METIER.search(outil) and not re.search("canva", outil, re.I) and annee >= 2024:
            return -1, ""              # carte récente, faite par un graphiste
        if BUREAU.search(outil) and not METIER.search(outil):
            return 9, "carte faite avec un logiciel de bureau"
        if 0 < annee <= 2024:
            return 7, f"fichier de la carte daté de {annee}"
        return 5, "carte en PDF"
    return 4, "carte affichée en texte sur le site"


def noter_sans_carte(r: dict) -> tuple[int, str]:
    """Pour le mail qui propose un aperçu : une adresse suffit, si c'est bien un restaurant à table."""
    if not r.get("email") or r.get("change") or r["etat"] == "fermé" or r.get("prix", 0) > PLATS_MAX:
        return -1, ""
    if r["etat"] == "retenu" and r.get("prix", 0) >= PLATS_MIN:
        return -1, ""                  # carte récente faite par un graphiste
    nom = simple(f"{r['nom']} {urlparse(r['site']).netloc}")
    if AILLEURS.search(nom) or PAS_A_TABLE.search(nom):
        return -1, ""
    return (2, "carte peu lisible sur le site") if r.get("carte") else (1, "pas de carte trouvée sur le site")


async def recoit_des_mails(c: httpx.AsyncClient, domaine: str, places: asyncio.Semaphore) -> bool:
    async with places:                     # tout demander d'un coup faisait passer la moitié des domaines pour vides
        for essai in range(4):
            try:
                r = (await c.get("https://dns.google/resolve", params={"name": domaine, "type": "MX"})).json()
                if r.get("Status") in (0, 3):
                    return r["Status"] == 0 and any(a["type"] == 15 and a["data"].split()[-1] != "." for a in r.get("Answer", []))
            except (httpx.HTTPError, ValueError):
                pass
            await asyncio.sleep(1 + essai)
    return False


async def main() -> None:
    a = argparse.ArgumentParser()
    a.add_argument("--nombre", type=int, default=100)
    a.add_argument("--ajouter", action="store_true", help="garder les restaurants déjà choisis, avec leur rang")
    a.add_argument("--sans-carte", action="store_true", help="compléter avec des restaurants dont la carte n'est pas lisible")
    a.add_argument("--ecartes", type=Path, default=SORTIE / "ecartes.txt", help="un site par ligne, refusé après relecture")
    o = a.parse_args()
    par_site: dict[str, dict] = {}         # un site relu remplace sa première lecture
    for r in (json.loads(x) for f in sorted(SORTIE.glob("*.jsonl")) for x in f.read_text().splitlines()):
        if r["site"] not in par_site or r.get("email"):
            par_site[r["site"]] = r
    lus = list(par_site.values())
    ecartes = set(o.ecartes.read_text().split()) if o.ecartes.exists() else set()
    deja = [r for r in json.loads((SORTIE / "liste.json").read_text()) if r["site"] not in ecartes] if o.ajouter else []
    pris = {marque(urlparse(r["site"]).netloc) for r in deja}
    candidats, vus = [], Counter(r.get("email") for r in lus if r.get("email"))
    for r in lus:
        note, pourquoi = noter(r)
        if note < 0 and o.sans_carte:
            note, pourquoi = noter_sans_carte(r)
            r = r | {"prix": r.get("prix", 0), "sans_carte": True}
        if note > 0 and (marque(urlparse(r["site"]).netloc) in pris or PAS_A_TABLE.search(simple(f"{r['nom']} {urlparse(r['site']).netloc}"))):
            continue
        if note > 0 and vus[r["email"]] == 1 and r["site"] not in ecartes:      # deux restaurants, une adresse : un groupe
            candidats.append(r | {"note": note, "pourquoi": pourquoi})
    candidats.sort(key=lambda r: (bool(MUETTE.search(r["email"])), -r["note"], abs(r["prix"] - 35), r["site"]))
    domaines, places = sorted({r["email"].split("@")[1].lower() for r in candidats}), asyncio.Semaphore(20)
    async with httpx.AsyncClient(timeout=15) as c:
        recoit = dict(zip(domaines, await asyncio.gather(*(recoit_des_mails(c, d, places) for d in domaines))))
    ok = [recoit[r["email"].split("@")[1].lower()] for r in candidats]
    bons = [r for r, x in zip(candidats, ok) if x][:max(0, o.nombre - len(deja))]
    print(len(lus), "sites lus,", len(candidats), "candidats,", len(candidats) - sum(ok), "sans boîte mail,", len(bons), "gardés,", len(deja), "déjà dans la liste")
    print(Counter(r["pourquoi"] for r in bons))
    for i, r in enumerate(bons, max((r["rang"] for r in deja), default=0) + 1):
        r["rang"] = i
    bons = deja + bons
    (SORTIE / "liste.json").write_text(json.dumps(bons, ensure_ascii=False, indent=1))
    with (SORTIE / "liste.csv").open("w", newline="", encoding="utf-8-sig") as f:
        w = csv.DictWriter(f, COLONNES, extrasaction="ignore", delimiter=";")
        w.writeheader()
        w.writerows(bons)


if __name__ == "__main__":
    asyncio.run(main())
