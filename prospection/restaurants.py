"""Trouver les restaurants qui ont une carte à refaire et une adresse affichée sur leur site.

Usage : python restaurants.py sortie/lus.jsonl liste-region.csv [autre-region.csv …] [--max 1500] [--part 1/3]
        python restaurants.py sortie/relus.jsonl --reprendre     relit les sites où aucune adresse n'avait été trouvée

Les noms viennent de la liste officielle DATAtourisme ; la carte et l'adresse, du
site du restaurant, dans le respect de son robots.txt. Le résultat reste sur la
machine : ce dépôt est public et la liste contient des contacts.
"""

from __future__ import annotations

import argparse
import asyncio
import html
import json
import random
import re
import ssl
import sys
import tempfile
import unicodedata
import zlib
from pathlib import Path
from types import SimpleNamespace
from urllib.parse import unquote, urljoin, urlparse

import httpx
from bs4 import BeautifulSoup

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "sellbird-teemdrop"))
from sellbird_teemdrop.entreprises import lire  # noqa: E402
from sellbird_teemdrop.site import _robots  # noqa: E402

AGENT = "lecteur-de-cartes"
LECTURE = 2                              # à augmenter pour faire relire les sites ratés après une correction
POIDS_MAX = 8_000_000
CARTE = re.compile(r"\b(la-carte|nos-plats|cartes?|menus?)\b")
PAS_CARTE = re.compile(r"cadeau|visite|bancaire|grise|routiere|mailto:|tel:|javascript:|vins?\b|boisson|cocktail|traiteur|groupe|enfant|allerg|fidelite|acces|plan\b")
CONTACT = re.compile(r"contact|mentions|legal")
# Une adresse générale, jamais celle d'une personne.
GENERALE = re.compile(r"\b(contact|infos?|bonjour|hello|accueil|restaurant|reservations?|resa|reception)@([a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z]{2,})", re.I)
ADRESSE = re.compile(r"(?<![\w.+-])([a-z0-9][a-z0-9._+-]{1,40})@([a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z]{2,6})\b", re.I)
GRATUITE = re.compile(r"^(gmail|orange|wanadoo|hotmail|outlook|free|yahoo|ymail|sfr|laposte|live|msn|icloud|bbox|neuf|aol|numericable|club-internet|9online)\.")
PAS_POUR_NOUS = re.compile(r"no.?reply|ne.?pas.?repondre|webmaster|postmaster|admin|abuse|dpo|rgpd|gdpr|privacy|donnees|recrut|emploi|job|career|\brh\b|compta|factur|presse|press\b|support|technique|agence|studio|exemple|example|nom@|email@|votre|sentry|user@|\.(?:png|jpe?g|webp|gif|svg)$", re.I)
MOTS_VIDES = {"restaurant", "restaurants", "brasserie", "auberge", "hotel", "chez", "pizzeria", "bistrot", "bistro", "cafe", "table", "maison", "creperie", "saint", "sainte", "france", "ferme", "grill", "traiteur", "dans", "avec", "pour", "sous"}
PRIX = re.compile(r"(?<![\d.,])\d{1,3}(?:[.,]\d{1,2})?\s?(?:€|euros?\b)|(?<![\d.,])\d{1,2}[.,]\d{2}(?![\d%])")
CHANGE = re.compile(r"chang\w+ (?:tous les jours|chaque (?:jour|semaine|midi))|carte (?:du jour|change)|selon (?:le|l.arrivage|les arrivages|le marche)|a l.ardoise|notre ardoise|menu unique|carte blanche")
FERME = re.compile(r"ferme(?:e|ture)? definitive|definitivement ferme|cessation d.activite|site en construction|domaine (?:est )?a vendre")
BUREAU = re.compile(r"word|libreoffice|openoffice|writer|excel|publisher|powerpoint|pages|quartz|print to pdf|pdfcreator|scan|epson|canon|hp |konica|ricoh", re.I)
METIER = re.compile(r"indesign|illustrator|photoshop|canva|affinity|corel|quarkxpress|figma", re.I)


def simple(t: str) -> str:
    return unicodedata.normalize("NFD", t).encode("ascii", "ignore").decode().lower().replace("’", "'")


def marque(hote: str) -> str:
    """« www.chez-paul.fr » → « chezpaul » : deux adresses d'une même maison se reconnaissent ainsi."""
    morceaux = hote.lower().removeprefix("www.").split(".")
    return (morceaux[-2] if len(morceaux) > 1 else morceaux[0]).replace("-", "")


def adresse_generale(texte: str, hote: str) -> str:
    """La première adresse générale du même nom que le site : sinon c'est souvent celle de l'agence web."""
    for m in GENERALE.finditer(texte):
        if marque(m[2]) == marque(hote):
            return m[0].lower()
    return ""


def adresse_affichee(texte: str, hote: str, nom: str) -> tuple[int, str]:
    """(confiance, adresse) : 3 adresse générale du site, 2 autre adresse du site, 1 boîte gmail, orange… au nom du restaurant.

    Une boîte gratuite sans rapport avec le nom est laissée : c'est souvent celle de l'agence web ou d'un particulier.
    « prenom.nom@ » aussi : c'est une personne, pas le restaurant.
    """
    if mail := adresse_generale(texte, hote):
        return 3, mail
    colle = re.sub(r"[^a-z]", "", simple(nom))
    mots = {m for m in re.findall(r"[a-z]{4,}", simple(nom)) if m not in MOTS_VIDES} | ({m} if len(m := re.sub(r"[^a-z]", "", marque(hote))) > 3 else set())
    mieux = (0, "")
    for m in ADRESSE.finditer(texte):
        qui, ou = m[1].lower(), m[2].lower()
        if PAS_POUR_NOUS.search(m[0]):
            continue
        nu = re.sub(r"[^a-z]", "", qui)
        au_nom = any(x in nu for x in mots) or (len(nu) > 4 and nu in colle)
        if marque(ou) == marque(hote) and (au_nom or not re.fullmatch(r"[a-z]{2,}[._-][a-z]{2,}", qui)):
            note = 2
        elif au_nom and GRATUITE.search(ou):
            note = 1
        else:
            continue
        if note > mieux[0]:
            mieux = (note, m[0].lower())
    return mieux


async def commande(*args: str) -> str:
    p = await asyncio.create_subprocess_exec(*args, stdout=asyncio.subprocess.PIPE, stderr=asyncio.subprocess.DEVNULL)
    try:
        sortie, _ = await asyncio.wait_for(p.communicate(), 15)
    except TimeoutError:
        p.kill()
        await p.wait()
        return ""
    return sortie.decode("utf-8", "replace")


async def lire_pdf(contenu: bytes) -> dict:
    with tempfile.NamedTemporaryFile(suffix=".pdf") as f:
        f.write(contenu)
        f.flush()
        infos, texte = await asyncio.gather(commande("pdfinfo", f.name), commande("pdftotext", "-layout", f.name, "-"))
    champs = dict(re.findall(r"^(\w[\w ]*?):\s+(.*)$", infos, re.M))
    outil = f"{champs.get('Creator', '')} {champs.get('Producer', '')}".strip()
    annee = re.search(r"\b20\d\d\b", champs.get("ModDate", "") or champs.get("CreationDate", ""))
    return {"outil": outil[:80], "annee": int(annee[0]) if annee else 0, "pages": int(champs.get("Pages", 0) or 0),
            "prix": len(PRIX.findall(texte)), "texte": texte}


async def page(c: httpx.AsyncClient, url: str) -> tuple[str, str, bytes]:
    """(adresse finale, type, contenu), en s'arrêtant à 8 Mo."""
    async with c.stream("GET", url) as r:
        if r.status_code != 200:
            return "", "", b""
        morceaux, poids = [], 0
        async for m in r.aiter_bytes():
            morceaux.append(m)
            poids += len(m)
            if poids > POIDS_MAX:
                return "", "", b""
        return str(r.url), r.headers.get("content-type", ""), b"".join(morceaux)


async def lire_site(c: httpx.AsyncClient, e) -> dict:
    r = {"nom": e.nom, "ville": e.lieu.removesuffix(", France"), "site": e.site, "etat": "illisible"}
    regles = await _robots(c, e.site)
    if not regles.can_fetch(AGENT, e.site):
        return r | {"etat": "lecture refusée"}
    base, _, brut = await page(c, e.site)
    if not base:                                            # page disparue : l'accueil du site, lui, existe souvent encore
        base, _, brut = await page(c, urljoin(e.site, "/"))
    if not base:
        return r
    source = html.unescape(brut.decode("utf-8", "replace"))
    soupe = BeautifulSoup(source, "html.parser")
    hote = urlparse(base).netloc
    liens = []
    for a in soupe.find_all("a", href=True):
        cible = urljoin(base, a["href"]).split("#")[0]
        if cible.startswith("http"):
            liens.append((cible, simple(f"{unquote(urlparse(cible).path)} {a.get_text(' ')} {a.get('title') or ''}")))
    textes = [soupe.get_text(" ")]
    note, mail = adresse_affichee(source, hote, e.nom)
    if note < 3:
        contacts = [u for u, t in liens if CONTACT.search(t) and marque(urlparse(u).netloc) == marque(hote) and regles.can_fetch(AGENT, u)]
        for u in list(dict.fromkeys(contacts))[:3]:
            try:
                _, genre, b = await page(c, u)
            except (httpx.HTTPError, ValueError):
                continue
            if "html" in genre:
                note, mail = max((note, mail), adresse_affichee(html.unescape(b.decode("utf-8", "replace")), hote, e.nom), key=lambda x: x[0])
            if note == 3:
                break
    if not mail:
        return r | {"etat": "sans adresse générale"}
    r |= {"email": mail, "confiance": note, "etat": "sans carte lisible"}

    cartes = [(u, t) for u, t in liens if (CARTE.search(t.replace("_", "-")) and not PAS_CARTE.search(t))]
    cartes.sort(key=lambda x: ".pdf" not in x[0].lower())          # le PDF d'abord : c'est la vraie carte imprimée
    meilleure: dict = {}
    for u in list(dict.fromkeys(u for u, _ in cartes))[:3]:
        if urlparse(u).netloc == hote and not regles.can_fetch(AGENT, u):
            continue
        try:
            vu, genre, b = await page(c, u)
        except (httpx.HTTPError, ValueError):
            continue
        if b[:5] == b"%PDF-":
            d = await lire_pdf(b)
            essai = {"carte": vu, "forme": "PDF" if d["prix"] else "PDF image"} | {k: d[k] for k in ("outil", "annee", "pages", "prix")}
            textes.append(d["texte"])
        elif "html" in genre and marque(urlparse(vu).netloc) == marque(hote):
            s = BeautifulSoup(b, "html.parser")
            t = s.get_text(" ")
            textes.append(t)
            essai = {"carte": vu, "forme": "page", "prix": len(PRIX.findall(t))}
            pdf = next((urljoin(vu, a["href"]) for a in s.find_all("a", href=True) if ".pdf" in a["href"].lower()
                        and CARTE.search(simple(unquote(a["href"]) + " " + a.get_text(" ")).replace("_", "-"))
                        and not PAS_CARTE.search(simple(unquote(a["href"]) + " " + a.get_text(" ")))), "")
            if pdf:
                try:
                    vu, _, b = await page(c, pdf)
                except (httpx.HTTPError, ValueError):
                    b = b""
                if b[:5] == b"%PDF-":
                    d = await lire_pdf(b)
                    textes.append(d["texte"])
                    if d["prix"] >= 6 or essai["prix"] < 6:
                        essai = {"carte": vu, "forme": "PDF" if d["prix"] else "PDF image"} | {k: d[k] for k in ("outil", "annee", "pages", "prix")}
        else:
            continue
        if not meilleure or essai["prix"] > meilleure["prix"]:
            meilleure = essai
        if meilleure["forme"] == "PDF" and meilleure["prix"] >= 6:
            break
    tout = simple(" ".join(textes))
    if FERME.search(tout):
        return r | {"etat": "fermé"}
    if not meilleure:
        return r
    return r | meilleure | {"etat": "retenu" if meilleure["prix"] >= 6 else "carte sans prix lisible",
                            "change": bool(CHANGE.search(tout))}


async def main() -> None:
    a = argparse.ArgumentParser()
    a.add_argument("sortie", type=Path)
    a.add_argument("listes", nargs="*", type=Path)
    a.add_argument("--max", type=int, default=1500)
    a.add_argument("--reprendre", action="store_true", help="relire les sites restés illisibles, sans adresse ou sans carte")
    a.add_argument("--part", default="1/1", help="2/3 : le deuxième tiers, pour lire à plusieurs en même temps")
    o = a.parse_args()
    o.sortie.parent.mkdir(parents=True, exist_ok=True)
    lus = [json.loads(x) for f in o.sortie.parent.glob("*.jsonl") for x in f.read_text().splitlines()]
    if o.reprendre:
        fini = {r["site"] for r in lus if r.get("lecture") == LECTURE or r["etat"] in ("retenu", "lecture refusée", "fermé")}
        rate = {r["site"]: r for r in lus if r["site"] not in fini}
        tous = [SimpleNamespace(nom=r["nom"], lieu=r["ville"], site=r["site"], urgent=r["etat"] == "illisible") for r in rate.values()]
    else:
        faits = {r["site"] for r in lus}
        tous = list({e.site: e for f in o.listes for e in lire(f) if e.metier == "restaurant" and e.site not in faits}.values())
    part, parts = map(int, o.part.split("/"))
    tous = [e for e in tous if zlib.crc32(e.site.encode()) % parts == part - 1]      # toujours le même partage
    random.Random(4).shuffle(tous)
    tous.sort(key=lambda e: not getattr(e, "urgent", False))          # d'abord les sites jamais ouverts
    tous = tous[:o.max]
    print(len(lus), "déjà lus,", len(tous), "à lire", flush=True)
    places, securite = asyncio.Semaphore(40), ssl.create_default_context()
    with o.sortie.open("a") as f:
        async def un(e) -> None:
            async with places:
                # Un client par site : partagé, il gardait les connexions des sites trop lents et finissait par tout refuser.
                for essai in range(2):
                    try:
                        async with httpx.AsyncClient(timeout=15, follow_redirects=True, verify=securite,
                                                     headers={"User-Agent": f"Mozilla/5.0 (compatible; {AGENT})"}) as c:
                            r = await asyncio.wait_for(lire_site(c, e), 60)
                        break
                    except Exception as x:  # un site cassé ne doit pas arrêter les autres
                        r = {"nom": e.nom, "ville": e.lieu.removesuffix(", France"), "site": e.site, "etat": "illisible", "erreur": type(x).__name__}
                        if not isinstance(x, (httpx.ConnectTimeout, httpx.ReadTimeout, httpx.ProxyError, httpx.RemoteProtocolError)):
                            break
                f.write(json.dumps(r | {"lecture": LECTURE}, ensure_ascii=False) + "\n")
                f.flush()
        await asyncio.gather(*map(un, tous))
    print("fini")


if __name__ == "__main__":
    asyncio.run(main())
