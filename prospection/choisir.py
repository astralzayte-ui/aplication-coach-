"""Garder les restaurants à qui l'offre convient le mieux, puis écrire la liste.

Usage : python choisir.py [--nombre 100]     lit sortie/*.jsonl, écrit sortie/liste.csv et sortie/liste.json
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

from restaurants import BUREAU, METIER, simple

SORTIE = Path(__file__).resolve().parent / "sortie"
PLATS_MIN, PLATS_MAX = 10, 80          # au-delà, une carte A4 recto verso devient illisible
AILLEURS = re.compile(r"food.?truck|traiteur|mobil|livraison|cave a|epicerie|boulangerie|cantine|cafeteria|creperie mobile|croisiere|bateau|chambre")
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


async def recoit_des_mails(c: httpx.AsyncClient, domaine: str) -> bool:
    for _ in range(3):
        try:
            r = (await c.get("https://dns.google/resolve", params={"name": domaine, "type": "MX"})).json()
            return r.get("Status") == 0 and any(a["type"] == 15 and a["data"].split()[-1] != "." for a in r.get("Answer", []))
        except (httpx.HTTPError, ValueError):
            await asyncio.sleep(1)
    return False


async def main() -> None:
    a = argparse.ArgumentParser()
    a.add_argument("--nombre", type=int, default=100)
    a.add_argument("--ecartes", type=Path, default=SORTIE / "ecartes.txt", help="un site par ligne, refusé après relecture")
    o = a.parse_args()
    lus = [json.loads(x) for f in sorted(SORTIE.glob("*.jsonl")) for x in f.read_text().splitlines()]
    ecartes = set(o.ecartes.read_text().split()) if o.ecartes.exists() else set()
    candidats, vus = [], Counter(r.get("email") for r in lus if r.get("email"))
    for r in lus:
        note, pourquoi = noter(r)
        if note > 0 and vus[r["email"]] == 1 and r["site"] not in ecartes:      # deux restaurants, une adresse : un groupe
            candidats.append(r | {"note": note, "pourquoi": pourquoi})
    candidats.sort(key=lambda r: (-r["note"], abs(r["prix"] - 35), r["site"]))
    async with httpx.AsyncClient(timeout=10) as c:
        ok = await asyncio.gather(*(recoit_des_mails(c, r["email"].split("@")[1]) for r in candidats))
    bons = [r for r, x in zip(candidats, ok) if x][:o.nombre]
    print(len(lus), "sites lus,", len(candidats), "candidats,", len(candidats) - sum(ok), "sans boîte mail,", len(bons), "gardés")
    print(Counter(r["pourquoi"] for r in bons))
    for i, r in enumerate(bons, 1):
        r["rang"] = i
    (SORTIE / "liste.json").write_text(json.dumps(bons, ensure_ascii=False, indent=1))
    with (SORTIE / "liste.csv").open("w", newline="", encoding="utf-8-sig") as f:
        w = csv.DictWriter(f, COLONNES, extrasaction="ignore", delimiter=";")
        w.writeheader()
        w.writerows(bons)


if __name__ == "__main__":
    asyncio.run(main())
