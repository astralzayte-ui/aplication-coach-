"""La recherche publique de TeemDrop, lue comme un visiteur.

La page https://teemdrop.com/search-list est ouverte à tous, sans compte, mais
ses résultats sont chargés par JavaScript : il faut un navigateur. Une seule
page à la fois, une pause entre deux, et chaque réponse est gardée une semaine :
quelques lectures par semaine suffisent, quel que soit le nombre d'entreprises.

Cette page donne le titre et le prix d'achat, HORS livraison. Le stock, le délai
et le prix livré ne sont visibles qu'une fois connecté : ils passent par la
validation du produit (sellbird_teemdrop.produits).
"""

from __future__ import annotations

import asyncio
import json
import os
import re
import time
from dataclasses import asdict, dataclass
from pathlib import Path
from urllib.parse import quote

from sellbird_teemdrop.besoins import Besoin

RECHERCHE = "https://teemdrop.com/search-list?keyword="
VALIDITE_SECONDES = 7 * 24 * 3600
PAUSE_SECONDES = 2.0


class CatalogueIndisponible(RuntimeError):
    """TeemDrop n'a pas répondu : à ne jamais confondre avec « aucun produit »."""


@dataclass(frozen=True)
class Produit:
    titre: str
    prix_min: float
    prix_max: float
    recherche: str = ""


def lire_prix(texte: str) -> tuple[float, float] | None:
    """« $2.06-2.43 » donne (2.06, 2.43)."""
    nombres = [float(n) for n in re.findall(r"\d+(?:\.\d+)?", (texte or "").replace(",", ""))]
    return (min(nombres), max(nombres)) if nombres else None


def garder(besoin: Besoin, produits: list[Produit]) -> list[Produit]:
    """Les produits dont le titre correspond vraiment, dans l'ordre de TeemDrop."""
    return [p for p in produits
            if re.search(besoin.titre, p.titre, re.I)
            and not re.search(besoin.titre_exclu, p.titre, re.I)]


async def _lire_page(requete: str) -> list[Produit]:
    from playwright.async_api import Error, async_playwright

    url = RECHERCHE + quote(requete)
    try:
        async with async_playwright() as p:
            navigateur = await p.chromium.launch(
                executable_path=os.environ.get("TEEMDROP_NAVIGATEUR") or None)
            try:
                page = await navigateur.new_page(locale="en-US")
                # La réponse de la recherche, et pas seulement son affichage :
                # c'est elle qui distingue « rien trouvé » de « page en panne ».
                async with page.expect_response(
                        lambda r: "searchProduct" in r.url, timeout=30_000) as attendue:
                    await page.goto(url, wait_until="domcontentloaded", timeout=30_000)
                reponse = await attendue.value
                if not reponse.ok:
                    raise CatalogueIndisponible(f"TeemDrop a répondu {reponse.status}.")
                await page.wait_for_timeout(1500)
                fiches = await page.eval_on_selector_all(
                    ".product-item",
                    "e => e.map(x => [x.querySelector('.product-name')?.innerText || '',"
                    " x.querySelector('.product-price')?.innerText || ''])")
            finally:
                await navigateur.close()
    except Error as e:
        raise CatalogueIndisponible(f"TeemDrop est injoignable : {str(e).splitlines()[0]}") from e
    produits = []
    for titre, prix in fiches:
        bornes = lire_prix(prix)
        if titre.strip() and bornes:
            produits.append(Produit(titre.strip(), *bornes, recherche=url))
    if fiches and not produits:
        raise CatalogueIndisponible("La page TeemDrop a changé : aucun prix lisible.")
    return produits


class Catalogue:
    def __init__(self, dossier: Path, lire=_lire_page, horloge=time.time):
        self.fichier = Path(dossier) / "catalogue.json"
        self._lire, self._horloge = lire, horloge
        self._derniere = 0.0

    def _cache(self) -> dict:
        try:
            return json.loads(self.fichier.read_text(encoding="utf-8"))
        except (OSError, ValueError):
            return {}

    def en_memoire(self, requete: str) -> list[Produit] | None:
        """La réponse gardée, ou None si elle manque ou date de plus d'une semaine."""
        entree = self._cache().get(requete)
        if not entree or self._horloge() - entree["lu_le"] > VALIDITE_SECONDES:
            return None
        return [Produit(**p) for p in entree["produits"]]

    async def chercher(self, requete: str) -> list[Produit]:
        connus = self.en_memoire(requete)
        if connus is not None:
            return connus
        attente = PAUSE_SECONDES - (time.monotonic() - self._derniere)
        if self._derniere and attente > 0:
            await asyncio.sleep(attente)
        try:
            produits = await self._lire(requete)
        finally:
            self._derniere = time.monotonic()
        cache = self._cache()
        cache[requete] = {"lu_le": self._horloge(), "produits": [asdict(p) for p in produits]}
        ecrire_json(self.fichier, cache)
        return produits

    async def pour(self, besoin: Besoin) -> list[Produit]:
        return garder(besoin, await self.chercher(besoin.requete))


def ecrire_json(fichier: Path, donnees) -> None:
    fichier.parent.mkdir(parents=True, exist_ok=True)
    provisoire = fichier.with_suffix(".tmp")
    provisoire.write_text(json.dumps(donnees, ensure_ascii=False, indent=1), encoding="utf-8")
    provisoire.replace(fichier)
