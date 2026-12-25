"""Lire quelques pages publiques d'un site, en respectant son robots.txt."""

from __future__ import annotations

import re
from urllib.parse import urljoin, urlparse
from urllib.robotparser import RobotFileParser

import httpx
from bs4 import BeautifulSoup

from sellbird_teemdrop.besoins import Indice, sans_accents, trouver_indices

AGENT = "sellbird-teemdrop"
PAGES_MAX = 5
_UTILES = re.compile(
    r"terrasse|rooftop|carte|menu|restaurant|chambre|room|suite|spa|piscine|bien-?etre|wellness"
    r"|seminaire|mariage|evenement|event|wedding|banquet|privatis|groupe|\bbar\b|\bvins?\b|engagement|durable")


class SiteIllisible(RuntimeError):
    """Le site n'a rien donné à lire : on ne sait pas, on ne conclut rien."""


def _hote(url: str) -> str:
    return urlparse(url).netloc.lower().removeprefix("www.")


async def _robots(client: httpx.AsyncClient, base: str) -> RobotFileParser:
    regles = RobotFileParser()
    try:
        r = await client.get(urljoin(base, "/robots.txt"))
        regles.parse(r.text.splitlines() if r.status_code == 200 else [])
    except (httpx.HTTPError, ValueError):
        regles.parse([])
    return regles


async def _page(client: httpx.AsyncClient, url: str) -> tuple[str, str] | None:
    try:
        r = await client.get(url)
    except (httpx.HTTPError, ValueError):
        return None
    if r.status_code != 200 or "html" not in r.headers.get("content-type", ""):
        return None
    return str(r.url), r.text


def _texte(soupe: BeautifulSoup, url: str, *, sans_menu: bool = False) -> str:
    """Le texte visible. Le menu est le même partout : il ne compte qu'une fois,
    sur l'accueil, sinon chaque page « prouverait » tout ce que le menu cite."""
    menu = ["nav", "header", "footer"] if sans_menu else []
    for balise in soupe(["script", "style", "noscript", "template", "svg", *menu]):
        balise.decompose()
    # « Spa » écrit sur un lien vers un partenaire ne dit rien de cet hôtel.
    for lien in soupe.find_all("a", href=True):
        if _hote(urljoin(url, lien["href"])) not in ("", _hote(url)):
            lien.decompose()
    return soupe.get_text(" ", strip=True)


async def lire_indices(client: httpx.AsyncClient, site: str) -> list[Indice]:
    """Les indices de l'accueil et de quatre pages utiles au plus."""
    base = site if "://" in site else f"https://{site}"
    regles = await _robots(client, base)
    if not regles.can_fetch(AGENT, base):
        raise SiteIllisible("le robots.txt du site refuse la lecture")
    accueil = await _page(client, base)
    if accueil is None:
        raise SiteIllisible("la page d'accueil ne répond pas")
    url, html = accueil
    soupe = BeautifulSoup(html, "html.parser")
    suite = []
    for lien in soupe.find_all("a", href=True):
        cible = urljoin(url, lien["href"]).split("#")[0]
        if (cible.startswith(("http://", "https://")) and _hote(cible) == _hote(url)
                and cible.rstrip("/") != url.rstrip("/") and cible not in suite
                and _UTILES.search(sans_accents(f"{urlparse(cible).path} {lien.get_text(' ')}"))
                and regles.can_fetch(AGENT, cible)):
            suite.append(cible)
    pages = [(url, _texte(soupe, url))]
    for cible in suite[:PAGES_MAX - 1]:
        page = await _page(client, cible)
        if page is not None:
            interieur = _texte(BeautifulSoup(page[1], "html.parser"), page[0], sans_menu=True)
            pages.append((page[0], interieur))
    if not any(len(t) > 80 for _, t in pages):
        raise SiteIllisible("le site n'affiche presque aucun texte sans JavaScript")
    trouves: dict[str, Indice] = {}
    # Les pages intérieures d'abord : une phrase vaut mieux qu'un mot de menu.
    for adresse, texte in pages[1:] + pages[:1]:
        for indice in trouver_indices(texte, adresse):
            trouves.setdefault(indice.besoin.code, indice)
    return list(trouves.values())
