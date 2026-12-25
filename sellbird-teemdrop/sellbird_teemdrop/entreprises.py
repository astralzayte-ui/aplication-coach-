"""Les hôtels et restaurants de France, depuis la liste officielle DATAtourisme.

Un fichier public par région, mis à jour chaque jour sur data.gouv.fr (Licence
Ouverte). On n'y prend que le nom, la commune et le site web : l'adresse email
est lue ensuite sur le site de l'entreprise elle-même.

Les régions sont lues l'une après l'autre, par lots, seulement quand il manque
des entreprises : inutile de lire toute la France pour 400 mails.
"""

from __future__ import annotations

import asyncio
import csv
import logging
import re
import time
from collections import Counter
from dataclasses import dataclass
from itertools import chain, zip_longest
from pathlib import Path

import httpx

logger = logging.getLogger("sellbird.teemdrop")

ADRESSE = "https://www.data.gouv.fr/api/1/datasets/r/"
# Les adresses stables de data.gouv.fr. La Normandie (400 Mo) passe en dernier.
REGIONS = {
    "Auvergne-Rhône-Alpes": "5b3c2cee-44b7-48bd-b4e8-439a03ff6cd2",
    "Île-de-France": "b31a1eca-f2ff-495a-9b67-7c0bc281ea57",
    "Provence-Alpes-Côte d'Azur": "83a1f131-9e23-4c3b-b1c6-e58f33fe7b80",
    "Occitanie": "0c463ef6-c00a-48e2-b50a-d17cfe998b84",
    "Nouvelle-Aquitaine": "734a4e86-d571-48f6-bdc0-596914066606",
    "Bretagne": "ab746af8-d21a-42d1-acae-fdfb2e52ecd5",
    "Grand Est": "59956d74-969b-4c42-8ea4-9348f6a70f7a",
    "Hauts-de-France": "838b6af3-74e5-4d51-873d-d359af3f1855",
    "Pays de la Loire": "56d437a7-eb0c-4c31-9138-539be94bc490",
    "Bourgogne-Franche-Comté": "d92f0184-e9cb-4bc9-81b0-b43fbcf2a0d2",
    "Centre-Val de Loire": "6063e108-f8bd-4541-ba67-a5cadac804fb",
    "Corse": "2aefffc5-42f5-4e68-ba85-ba19c13fcb4c",
    "Normandie": "cb1ebc9c-73fb-43e8-9386-a7b3cf83a642",
}
LOT = 400                 # entreprises ajoutées à la fois
RESTE_MINIMUM = 40        # en dessous, on recharge
FICHIER_VALABLE = 30 * 24 * 3600
CHAINE = 3                # un site partagé par 3 établissements : une chaîne, qui achète ailleurs
SOURCE = "datatourisme"
ESSAIS, PAUSE = 3, 2.0    # téléchargement

_PAS_UN_RESTAURANT = {"Winery", "Store", "Bakery", "IceCreamShop", "BarOrPub", "CafeOrTeahouse",
                      "FastFoodRestaurant", "LocalProductsShop"}
_PAS_LEUR_SITE = re.compile(
    r"(^|\.)(facebook|instagram|booking|tripadvisor|google|goo|linktr|airbnb|expedia|hotels|"
    r"thefork|lafourchette|wixsite|business|youtube|tiktok|twitter|x)\.\w+$")


class ListeIndisponible(RuntimeError):
    """data.gouv.fr n'a pas répondu : à ne pas confondre avec « plus personne »."""


@dataclass(frozen=True)
class Etablissement:
    nom: str
    metier: str            # « hôtel » ou « restaurant »
    site: str
    domaine: str
    lieu: str
    fiche: str


def lire(fichier: Path) -> list[Etablissement]:
    """Un établissement par site, hôtels et restaurants en alternance."""
    from sellbird.collectors.discover import normalize_domain

    csv.field_size_limit(10**9)          # certaines descriptions sont très longues
    par_domaine: dict[str, Etablissement] = {}
    vus: Counter = Counter()
    with open(fichier, encoding="utf-8-sig", errors="replace", newline="") as f:
        for ligne in csv.DictReader(f):
            classes = {c.rsplit("#", 1)[-1] for c in (ligne.get("Categories_de_POI") or "").split("|")}
            if "Hotel" in classes:
                metier = "hôtel"
            elif "FoodEstablishment" in classes and not classes & _PAS_UN_RESTAURANT:
                metier = "restaurant"
            else:
                continue
            site = re.search(r"https?://[^\s#|]+", ligne.get("Contacts_du_POI") or "")
            domaine = normalize_domain(site[0]) if site else ""
            nom = (ligne.get("Nom_du_POI") or "").strip()
            if not domaine or not nom or _PAS_LEUR_SITE.search(domaine):
                continue
            vus[domaine] += 1
            commune = (ligne.get("Code_postal_et_commune") or "").rpartition("#")[2].strip()
            par_domaine.setdefault(domaine, Etablissement(
                nom, metier, site[0], domaine, f"{commune}, France" if commune else "France",
                (ligne.get("URI_ID_du_POI") or "").strip()))
    seuls = [e for d, e in par_domaine.items() if vus[d] < CHAINE]
    hotels = [e for e in seuls if e.metier == "hôtel"]
    restaurants = [e for e in seuls if e.metier == "restaurant"]
    return [e for e in chain.from_iterable(zip_longest(hotels, restaurants)) if e]


async def _recevoir(region: str, vers: Path) -> None:
    async with httpx.AsyncClient(timeout=30.0, follow_redirects=True) as client:
        async with client.stream("GET", ADRESSE + REGIONS[region]) as reponse:
            reponse.raise_for_status()
            with open(vers, "wb") as f:
                async for morceau in reponse.aiter_bytes():
                    f.write(morceau)


async def telecharger(region: str, dossier: Path) -> Path:
    fichier = Path(dossier) / "regions" / f"{REGIONS[region]}.csv"
    if fichier.exists() and time.time() - fichier.stat().st_mtime < FICHIER_VALABLE:
        return fichier
    fichier.parent.mkdir(parents=True, exist_ok=True)
    provisoire = fichier.with_suffix(".tmp")
    for essai in range(ESSAIS):          # data.gouv.fr coupe parfois la connexion
        try:
            await _recevoir(region, provisoire)
            break
        except httpx.HTTPError as e:
            if essai == ESSAIS - 1:
                raise ListeIndisponible(
                    f"la liste de la région {region} est injoignable ({type(e).__name__})") from e
            await asyncio.sleep(PAUSE)
    provisoire.replace(fichier)
    return fichier


async def ajouter_lot(state, dossier: Path, lot: int = LOT, obtenir=telecharger) -> tuple[int, str]:
    """Ajoute les ``lot`` prochaines entreprises. Rend (nombre, région)."""
    from sellbird.models.company import Company

    async with state._connect() as db:
        async with db.execute("SELECT domain FROM companies WHERE domain != ''") as curseur:
            connus = {ligne[0] for ligne in await curseur.fetchall()}
    for region in REGIONS:
        liste = await asyncio.to_thread(lire, await obtenir(region, dossier))
        nouveaux = [e for e in liste if e.domaine not in connus][:lot]
        if not nouveaux:
            continue
        for e in nouveaux:
            await state.add_company(Company(
                name=e.nom, domain=e.domaine, website=e.site, industry=e.metier, location=e.lieu,
                source=SOURCE, source_url=e.fiche, external_id=f"{SOURCE}:{e.fiche}" if e.fiche else ""))
        return len(nouveaux), region
    return 0, ""


async def recharger(state, dossier: Path, *, a_lire: int, places: int, produits_prets: bool,
                    obtenir=telecharger) -> tuple[int, str]:
    """Un nouveau lot s'il reste des mails à écrire et presque plus de sites à lire.

    Sans produit prêt, un seul lot suffit pour mesurer la demande : la suite
    userait pour rien les vérifications d'adresses gratuites."""
    if places <= 0 or a_lire >= RESTE_MINIMUM:
        return 0, ""
    if not produits_prets:
        async with state._connect() as db:
            async with db.execute("SELECT COUNT(*) FROM companies WHERE source = ?", (SOURCE,)) as curseur:
                if (await curseur.fetchone())[0]:
                    return 0, ""
    return await ajouter_lot(state, dossier, obtenir=obtenir)
