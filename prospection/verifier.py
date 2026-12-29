"""Relire le texte de chaque carte choisie et écarter ce qui n'est pas la carte d'un restaurant à table.

Usage : python verifier.py     lit sortie/liste.json, garde les textes dans sortie/textes/, complète sortie/ecartes.txt
"""

from __future__ import annotations

import asyncio
import json
import re
import ssl
from collections import Counter
from pathlib import Path
from urllib.parse import unquote, urljoin, urlparse

import httpx
from bs4 import BeautifulSoup

from restaurants import AGENT, PRIX, lire_pdf, page, simple

SORTIE = Path(__file__).resolve().parent / "sortie"
BOUTIQUE = re.compile(r"ajouter au panier|votre commande|commandez en ligne|commander en ligne|add to cart|votre panier|click (?:and|&) collect")
FETES = re.compile(r"fin d'annee|reveillon|saint.?sylvestre|menus? de noel|menus? des? fetes|commandes? avant le|colis|plateaux? repas")
AUTRE_CARTE = re.compile(r"fetes?\b|sylvestre|nouvel.?an|noel|nye\b|soins|\bspa\b|\bvins?\b|semaine|bebidas|brunch")
LUXE = re.compile(r"etoiles? (?:au guide )?michelin|guide michelin.{0,40}etoile|relais ?& ?chateaux")
OPPOSITION = re.compile(r"(?:refus|oppos|interdi|pas de|aucun|stop)[^.]{0,80}(?:prospection|demarchage|sollicitation|spam|publicit)")
RAPIDE = re.compile(r"\btacos\b|kebab|o.?tacos|snack|fast.?food|burger king|distributeur|scooter|pizza a emporter|yves.?rocher|camping|escape|jeux")


def refus(r: dict, texte: str) -> str:
    t = simple(texte)
    if RAPIDE.search(simple(f"{r['nom']} {urlparse(r['site']).netloc}")):
        return "pas un restaurant à table"
    if BOUTIQUE.search(t):
        return "boutique en ligne"
    if AUTRE_CARTE.search(re.sub(r"[-_+/]", " ", simple(unquote(urlparse(r["carte"]).path)))):
        return "autre chose que la carte"
    if LUXE.search(t):
        return "maison étoilée"
    if r.get("pages", 0) > 7:
        return "livret trop long"
    if FETES.search(simple(unquote(r["carte"]))) or (r["forme"] != "page" and len(FETES.findall(t)) >= 1 and "emporter" in t):
        return "menu de fêtes"
    if r["forme"] != "PDF image" and len(PRIX.findall(texte)) < 10:
        return "carte illisible à la relecture"
    return ""


async def soppose(c: httpx.AsyncClient, site: str) -> str:
    """Le passage où le restaurant dit refuser le démarchage, sur l'accueil, le contact ou les mentions légales."""
    try:
        base, _, b = await page(c, site)
        s = BeautifulSoup(b, "html.parser")
        suite = [urljoin(base, a["href"]).split("#")[0] for a in s.find_all("a", href=True)
                 if re.search(r"contact|mentions|legal", simple(a["href"] + " " + a.get_text(" ")))]
        textes = [s.get_text(" ")]
        for u in [u for u in dict.fromkeys(suite) if urlparse(u).netloc == urlparse(base).netloc][:3]:
            _, genre, b = await page(c, u)
            if "html" in genre:
                textes.append(BeautifulSoup(b, "html.parser").get_text(" "))
    except (httpx.HTTPError, ValueError):
        return ""
    m = OPPOSITION.search(re.sub(r"\s+", " ", simple(" ".join(textes))))
    return m[0] if m else ""


async def main() -> None:
    liste = [r for r in json.loads((SORTIE / "liste.json").read_text())      # un texte déjà gardé = déjà vérifié
             if not (SORTIE / "textes" / f"{urlparse(r['site']).netloc}.txt").exists()]
    (SORTIE / "textes").mkdir(exist_ok=True)
    places, bilan = asyncio.Semaphore(40), Counter()

    def ecarter(site: str) -> None:        # tout de suite, pour ne rien perdre si on s'arrête en route
        with (SORTIE / "ecartes.txt").open("a") as f:
            f.write(site + "\n")

    securite = ssl.create_default_context()

    async def un(r: dict) -> None:
        # Un client par restaurant, comme dans restaurants.py : partagé, il finissait par tout déclarer introuvable.
        async with places, httpx.AsyncClient(timeout=15, follow_redirects=True, verify=securite,
                                             headers={"User-Agent": f"Mozilla/5.0 (compatible; {AGENT})"}) as c:
            if r.get("sans_carte"):
                raison = "pas un restaurant à table" if RAPIDE.search(simple(f"{r['nom']} {urlparse(r['site']).netloc}")) else ""
                if not raison and (phrase := await soppose(c, r["site"])):
                    raison = "refuse le démarchage"
                    print(r["nom"], ":", phrase)
                bilan[raison or "gardé sans carte"] += 1
                if raison:
                    ecarter(r["site"])
                return
            b = b""
            for _ in range(2):
                try:
                    _, _, b = await page(c, r["carte"])
                    break
                except (httpx.HTTPError, ValueError):
                    await asyncio.sleep(1)
            if b[:5] == b"%PDF-":
                texte = (await lire_pdf(b))["texte"]
            else:
                s = BeautifulSoup(b, "html.parser")
                for x in s(["script", "style", "noscript", "svg"]):
                    x.decompose()
                texte = "\n".join(s.stripped_strings)
            raison = refus(r, texte) if b else "carte introuvable à la relecture"
            if not raison and (phrase := await soppose(c, r["site"])):
                print(r["nom"], ":", phrase)
            bilan[raison or "gardé"] += 1
            if raison:
                ecarter(r["site"])
            else:
                (SORTIE / "textes" / f"{urlparse(r['site']).netloc}.txt").write_text(texte)
    await asyncio.gather(*map(un, liste))
    print(bilan)


if __name__ == "__main__":
    asyncio.run(main())
