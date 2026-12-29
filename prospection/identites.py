"""Résumer l'identité de chaque restaurant pour le dessinateur : python identites.py [hôte …]

Lit sortie/516.json, la photo et les textes de sortie/marques/, la carte de sortie/cartes/. Écrit sortie/fiches/<hôte>.json.
"""

from __future__ import annotations

import base64
import json
import sys
import threading
import time
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

SORTIE = Path(__file__).resolve().parent / "sortie"
MODELES = ["gemini-3.5-flash-lite", "gemini-3.1-flash-lite", "gemini-2.5-flash-lite"]
CONSIGNE = """Tu prépares le travail d'un illustrateur qui va dessiner la carte de menu de ce petit restaurant français.
Regarde la photo de son site et lis les textes. Rends UNIQUEMENT un objet JSON avec ces clés, en français, très court, sans rien inventer (chaîne vide si tu ne sais pas) :
"cuisine": type de cuisine précis et région ou pays, 6 mots max
"specialites": 3 plats ou produits phares, pris dans les textes ou la carte
"logo": ce que montre le logo ou l'enseigne (objets, animaux, formes), 15 mots max
"facade": le bâtiment si on le voit : étages, couleur des murs, couleur des volets et des portes, toit, terrasse, plantes, 25 mots max
"lieu": paysage ou quartier autour (mer, port, montagne, lac, place de village, rue de Paris…), 12 mots max
"objets": 3 à 5 choses marquantes et dessinables vues sur le site ou racontées dans l'histoire du lieu
"ambiance": 5 mots max
"couleurs": 3 à 5 couleurs de la marque en hexadécimal (fond, titres, logo ; pas les couleurs des photos)
"ecriture": style des lettres du nom ou du logo, 5 mots max
"histoire": un fait vrai et précis écrit dans les textes (date, famille, origine du nom, ancien métier du bâtiment), 25 mots max
"sous_titre": une phrase de 25 à 55 caractères pour la carte, seulement des faits écrits sur le site, sans superlatif, ville comprise si possible
"nom": le nom du restaurant tel qu'il l'écrit lui-même, majuscules normales
"sens": ce que le nom évoque, à quoi il fait penser, 12 mots max"""
verrou = threading.Lock()
pause = {m: 0.0 for m in MODELES}
finis: set[str] = set()


def demander(corps: dict) -> dict:
    """Essaie chaque modèle gratuit tour à tour et attend quand le quota de la minute est plein."""
    for _ in range(40):
        with verrou:
            libres = [m for m in MODELES if m not in finis]
            if not libres:
                raise SystemExit("quota du jour épuisé sur tous les modèles")
            m = min(libres, key=lambda x: pause[x])
            attente = max(0.0, pause[m] - time.time())
            pause[m] = max(time.time(), pause[m]) + 4.2
        time.sleep(attente)
        r = urllib.request.Request(f"https://generativelanguage.googleapis.com/v1beta/models/{m}:generateContent",
                                   json.dumps(corps).encode(), {"Content-Type": "application/json", "x-goog-api-key": "x"})
        try:
            d = json.load(urllib.request.urlopen(r, timeout=90))
            return json.loads(d["candidates"][0]["content"]["parts"][-1]["text"])
        except urllib.error.HTTPError as e:
            texte = e.read().decode(errors="ignore")
            if e.code == 429 and "PerDay" in texte or e.code in (400, 403, 404):
                with verrou:
                    if m not in finis:
                        print("modèle épuisé ou absent :", m, e.code, texte[:160].replace("\n", " "), flush=True)
                    finis.add(m)
            elif e.code == 429:
                with verrou:
                    pause[m] = max(pause[m], time.time() + 20)
            else:
                time.sleep(5)
        except (ValueError, KeyError, IndexError, OSError):
            time.sleep(2)
    raise RuntimeError("pas de réponse")


def un(r: dict) -> None:
    h = r["hote"]
    m = json.loads((SORTIE / "marques" / f"{h}.json").read_text()) if (SORTIE / "marques" / f"{h}.json").exists() else {}
    carte = json.loads((SORTIE / "cartes" / f"{h}.json").read_text())
    menu = " | ".join(f"{x['nom']} : " + ", ".join(p["nom"] for p in x["plats"][:7]) for x in carte["rubriques"][:9])
    texte = (f"Nom : {r['nom']}\nVille : {r['ville']}\nTitre du site : {m.get('titre', '')}\nDescription : {m.get('description', '')[:400]}\n"
             f"Couleurs relevées : {m.get('couleurs', [])[:8]}\nPolices : {m.get('polices', [])}\nTextes de l'accueil : {m.get('texte', '')[:3500]}\nCarte : {menu[:1500]}")
    parts: list[dict] = [{"text": CONSIGNE + "\n\n" + texte}]
    photo = SORTIE / "marques" / f"{h}.jpg"
    if photo.exists():
        parts.append({"inline_data": {"mime_type": "image/jpeg", "data": base64.b64encode(photo.read_bytes()).decode()}})
    d = demander({"contents": [{"parts": parts}], "generationConfig": {"responseMimeType": "application/json", "temperature": 0.3}})
    if isinstance(d, list):
        d = d[0]
    (SORTIE / "fiches" / f"{h}.json").write_text(json.dumps({"hote": h, "ville": r["ville"], **d}, ensure_ascii=False))


def main() -> None:
    (SORTIE / "fiches").mkdir(exist_ok=True)
    voulus = set(sys.argv[1:])
    liste = [r for r in json.loads((SORTIE / "516.json").read_text())
             if (r["hote"] in voulus if voulus else not (SORTIE / "fiches" / f"{r['hote']}.json").exists() and (SORTIE / "marques" / f"{r['hote']}.json").exists())]
    faits = 0
    with ThreadPoolExecutor(8) as x:
        for r, f in [(r, x.submit(un, r)) for r in liste]:
            try:
                f.result()
                faits += 1
            except Exception as e:  # noqa: BLE001 un site raté ne doit pas arrêter les autres
                print("raté :", r["hote"], str(e)[:100], flush=True)
    print(faits, "fiches sur", len(liste))


if __name__ == "__main__":
    main()
