"""Ranger le texte des cartes en données, prêtes pour le fabricant de cartes.

Usage : python mettre_en_carte.py [--de 1 --a 100]     écrit sortie/cartes/<domaine>.json

Gemini range le texte ; ensuite chaque plat, détail et prix est recherché dans le
texte d'origine. Ce qui ne s'y trouve pas est retiré : on n'invente rien.
La clé est ajoutée par l'environnement, elle n'est jamais dans le code.
"""

from __future__ import annotations

import argparse
import asyncio
import base64
import json
import re
from collections import Counter
from pathlib import Path
from urllib.parse import urlparse

import httpx

from restaurants import page, simple

SORTIE = Path(__file__).resolve().parent / "sortie"
MODELES = ["gemini-3.5-flash-lite", "gemini-3.6-flash", "gemini-3.7-flash"]     # quota gratuit : le léger d'abord
PLATS_MAX = 34
CONSIGNE = """Voici le texte de la carte d'un restaurant, copié depuis son site. Range-le pour une carte imprimée.
Règles :
- Garde seulement la nourriture servie à la carte : entrées, plats, pizzas, desserts, planches, menus enfant. Ni boissons, ni vins, ni formules sans plat nommé, ni menus de fêtes.
- Recopie les noms, les détails et les prix mot pour mot, avec leurs accents. N'invente rien, ne traduis rien, ne corrige rien. Si le texte est en deux langues, garde le français.
- Chaque plat a un nom court (le nom du plat) et, si le texte en donne, un détail (ingrédients, accompagnement).
- « prix » : seulement le nombre, par exemple « 14,50 ». Deux prix pour deux tailles : « 9 / 14 ». Un plat sans prix est laissé de côté.
- Garde l'ordre et les rubriques du restaurant. Si le texte est tout en capitales, passe-le en minuscules avec une majuscule au début et aux noms propres (Bourgogne, Saint-Marcellin, Label Rouge). Sinon garde les majuscules du texte. Remets les accents oubliés sur les capitales (ENTREES devient Entrées).
- « style » : « pizzeria » pour une pizzeria ou un italien, « mer » si la carte est surtout du poisson et des fruits de mer, sinon « bistrot ».
- « adapte » : faux si ce texte n'est pas la carte d'un restaurant à table, ou si c'est clairement celle d'un autre établissement que « {nom} » (un nom proche suffit)."""
SCHEMA = {"type": "OBJECT", "required": ["adapte", "style", "rubriques"], "properties": {
    "adapte": {"type": "BOOLEAN"}, "style": {"type": "STRING", "enum": ["bistrot", "mer", "pizzeria"]},
    "rubriques": {"type": "ARRAY", "items": {"type": "OBJECT", "required": ["nom", "plats"], "properties": {
        "nom": {"type": "STRING"}, "plats": {"type": "ARRAY", "items": {"type": "OBJECT", "required": ["nom", "prix"], "properties": {
            "nom": {"type": "STRING"}, "detail": {"type": "STRING"}, "prix": {"type": "STRING"}}}}}}}}}


def plat_net(t: str) -> str:
    return re.sub(r"[^a-z0-9]+", " ", simple(t.replace("œ", "oe").replace("Œ", "OE"))).strip()


def prix_nets(t: str) -> list[str]:
    """« 14,50 € / 9.00 » → ['14.5', '9'] : la même somme s'écrit de plusieurs façons."""
    return [str(float(p.replace(",", "."))).removesuffix(".0") for p in re.findall(r"\d+(?:[.,]\d{1,2})?", t.replace("€", ","))
            ] if "€" not in t else [str(float(f"{a}.{b or 0}")).removesuffix(".0") for a, b in re.findall(r"(\d+)(?:\s?[.,€]\s?(\d{1,2}))?", t)]


def controler(carte: dict, source: str) -> tuple[dict, Counter]:
    """Ne garde que ce qui est écrit sur le site, prix compris et à côté du bon plat."""
    lignes = [x for x in source.splitlines() if x.strip()]
    nets = [plat_net(x) for x in lignes]
    texte = " ".join(nets)
    # où commence chaque ligne dans le texte nettoyé, pour retrouver les prix voisins
    debuts, n = [], 0
    for x in nets:
        debuts.append(n)
        n += len(x) + 1
    bilan, rubriques = Counter(), []
    for r in carte["rubriques"]:
        plats = []
        for p in r["plats"]:
            nom, voulus = plat_net(p["nom"]), prix_nets(p["prix"])
            ou = [m.start() for m in re.finditer(re.escape(nom), texte)] if nom else []
            if nom and not ou:         # un nom sur deux lignes, coupé par la colonne d'à côté
                mots = [m for m in nom.split() if len(m) > 3] or nom.split()
                ou = [m.start() for m in re.finditer(rf"\b{re.escape(mots[0])}\b", texte)
                      if all(x in texte[m.start():m.start() + 260] for x in mots)]
            if not ou or not voulus:
                bilan["plat retiré : nom absent du site"] += 1
                continue
            bon = False
            for o in ou:
                i = max(k for k, d in enumerate(debuts) if d <= o)
                autour = "\n".join(lignes[max(0, i - 3):i + 9])
                proches = set(prix_nets(autour + " €")) | set(prix_nets(autour.replace("€", " ")))
                if all(v in proches for v in voulus):
                    bon = True
                    break
            if not bon:
                bilan["plat retiré : prix introuvable à côté"] += 1
                continue
            propre = {"nom": p["nom"].strip(), "prix": " / ".join(x.strip().rstrip("€ ").strip() for x in p["prix"].split("/"))}
            detail = (p.get("detail") or "").strip()
            if detail and all(m in texte for m in [plat_net(x) for x in re.split(r"[,;.()\n–-]", detail)] if m):
                propre["detail"] = detail
            elif detail:
                bilan["détail retiré"] += 1
            plats.append(propre)
            bilan["plat gardé"] += 1
        if plats:
            rubriques.append({"nom": r["nom"].strip(), "plats": plats})
    return carte | {"rubriques": rubriques}, bilan


async def demander(c: httpx.AsyncClient, parties: list[dict]) -> dict:
    corps = {"contents": [{"parts": parties}], "generationConfig": {
        "temperature": 0, "responseMimeType": "application/json", "responseSchema": SCHEMA, "maxOutputTokens": 16000}}
    derniere = ""
    for essai in range(9):
        modele = MODELES[essai % len(MODELES)]
        corps["generationConfig"]["thinkingConfig"] = {"thinkingLevel": "low"}
        try:
            r = await c.post(f"https://generativelanguage.googleapis.com/v1beta/models/{modele}:generateContent",
                             json=corps, headers={"x-goog-api-key": "proxy-injected"})
            if r.status_code == 200:
                return json.loads(r.json()["candidates"][0]["content"]["parts"][-1]["text"])
            derniere = f"{modele} {r.status_code}"
        except (httpx.HTTPError, ValueError, KeyError, IndexError) as e:
            derniere = f"{modele} {type(e).__name__}"
        await asyncio.sleep(2 + 2 * essai)
    raise RuntimeError(derniere)


async def main() -> None:
    a = argparse.ArgumentParser()
    a.add_argument("--de", type=int, default=1)
    a.add_argument("--a", type=int, default=100)
    o = a.parse_args()
    (SORTIE / "cartes").mkdir(exist_ok=True)
    liste = [r for r in json.loads((SORTIE / "liste.json").read_text()) if o.de <= r["rang"] <= o.a and not r.get("sans_carte")]
    places, total = asyncio.Semaphore(5), Counter()
    async with httpx.AsyncClient(timeout=40, follow_redirects=True, headers={"User-Agent": "Mozilla/5.0"}) as c:
        async def un(r: dict) -> None:
            domaine = urlparse(r["site"]).netloc
            fichier = SORTIE / "cartes" / f"{domaine}.json"
            if fichier.exists():
                total["déjà fait"] += 1
                return
            async with places:
                source = (SORTIE / "textes" / f"{domaine}.txt").read_text()
                parties = [{"text": CONSIGNE.format(nom=r["nom"])}]
                image = len(source.strip()) < 200
                try:
                    if image:
                        _, _, b = await page(c, r["carte"])
                        parties.append({"inlineData": {"mimeType": "application/pdf", "data": base64.b64encode(b).decode()}})
                    else:
                        parties.append({"text": source[:30000]})
                    brute = await demander(c, parties)
                except (RuntimeError, httpx.HTTPError) as e:
                    total["raté"] += 1
                    print(r["rang"], r["nom"], ":", e)
                    return
            if not brute["adapte"]:
                total["pas sa carte"] += 1
                print(r["rang"], r["nom"], ": pas la carte de ce restaurant")
                return
            carte, bilan = (brute, Counter()) if image else controler(brute, source)
            total.update(bilan)
            nombre = sum(len(x["plats"]) for x in carte["rubriques"])
            if nombre < 8:
                total["trop peu de plats sûrs"] += 1
                print(r["rang"], r["nom"], ":", nombre, "plats sûrs", dict(bilan))
                return
            total["carte prête"] += 1
            fichier.write_text(json.dumps({"nom": r["nom"], "site": r["site"], "a_relire": image, "style": carte["style"],
                                           "rubriques": carte["rubriques"]}, ensure_ascii=False, indent=1))
        await asyncio.gather(*map(un, liste))
    print(dict(total))


if __name__ == "__main__":
    asyncio.run(main())
