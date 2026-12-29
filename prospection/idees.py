"""Choisir ce que la gravure de chaque restaurant doit montrer : python idees.py [hôte …]

Lit sortie/fiches/ et sortie/cartes/. Écrit sortie/idees/<hôte>.json : dix sujets, du plus personnel au plus général, et le registre de la carte.
"""

from __future__ import annotations

import json
import re
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from identites import demander

SORTIE = Path(__file__).resolve().parent / "sortie"
REGISTRES = ["classique", "raffine", "rustique", "moderne", "retro", "mediterranee", "orient", "asie", "ludique"]
CONSIGNE = f"""Tu es directeur artistique. Chaque restaurant ci-dessous aura sa carte de menu, sobre et élégante, avec UNE gravure ancienne à l'encre (style planche de dictionnaire du XIXe siècle).
Pour chacun, choisis 10 sujets de gravure, du plus personnel (le nom du restaurant, son logo, son histoire, son bâtiment, son lieu) au plus général (sa spécialité, un ingrédient de sa carte, un ustensile).
Règles : un sujet = une chose concrète et seule qu'un graveur sait dessiner (animal, plante, fruit, poisson, plat, ustensile, bâtiment, bateau, outil, instrument, objet), jamais une idée abstraite, une scène compliquée, une marque, un personnage célèbre ou un signe religieux.
Les 10 sujets sont tous différents. Pas de plat trop moderne pour une gravure (burger, sushi) sauf si rien d'autre ne va : prends plutôt l'ingrédient ou l'ustensile.
Rends UNIQUEMENT un tableau JSON, un objet par restaurant, dans l'ordre, avec :
"n": le numéro du restaurant
"sujets": 10 objets {{"en": "sujet en anglais, 1 ou 2 mots, au singulier, le mot le plus simple (rooster, lighthouse, wine barrel…)", "fr": "le même en français avec son article (un coq)", "lien": "pourquoi, en français, 7 mots max, adressé au restaurateur (pour votre nom, pour vos huîtres, pour le port de votre ville)"}}
"registre": un mot parmi {", ".join(REGISTRES)}
"region": la région, le pays ou l'univers de la cuisine, 3 mots max"""


def resume(k: int, h: str, r: dict) -> str:
    f = json.loads((SORTIE / "fiches" / f"{h}.json").read_text()) if (SORTIE / "fiches" / f"{h}.json").exists() else {}
    c = json.loads((SORTIE / "cartes" / f"{h}.json").read_text())
    plats = ", ".join(p["nom"] for x in c["rubriques"] for p in x["plats"])[:420]
    champs = "\n".join(f"{x} : {f[x]}" for x in ("cuisine", "specialites", "logo", "facade", "lieu", "objets", "ambiance", "ecriture", "histoire", "sens") if f.get(x))
    return f"### Restaurant {k} : {f.get('nom') or r['nom']}, à {r['ville']}\n{champs}\nplats : {plats}"


def lot(rs: list[dict]) -> int:
    d = demander({"contents": [{"parts": [{"text": CONSIGNE + "\n\n" + "\n\n".join(resume(k, r["hote"], r) for k, r in enumerate(rs, 1))}]}],
                  "generationConfig": {"responseMimeType": "application/json", "temperature": 0.7}})
    faits = 0
    for x in d if isinstance(d, list) else d.get("restaurants", [d]):
        k = int(re.sub(r"\D", "", str(x.get("n", 0))) or 0)
        if 1 <= k <= len(rs) and len(x.get("sujets", [])) >= 6:
            (SORTIE / "idees" / f"{rs[k - 1]['hote']}.json").write_text(json.dumps({"hote": rs[k - 1]["hote"], **x}, ensure_ascii=False))
            faits += 1
    return faits


def main() -> None:
    (SORTIE / "idees").mkdir(exist_ok=True)
    voulus = set(sys.argv[1:])
    liste = [r for r in json.loads((SORTIE / "516.json").read_text()) if (r["hote"] in voulus if voulus else not (SORTIE / "idees" / f"{r['hote']}.json").exists())]
    lots = [liste[i : i + 4] for i in range(0, len(liste), 4)]
    total = 0
    with ThreadPoolExecutor(8) as x:
        for f in [x.submit(lot, b) for b in lots]:
            try:
                total += f.result()
            except Exception as e:  # noqa: BLE001 un lot raté se refait au passage suivant
                print("lot raté :", str(e)[:100], flush=True)
    print(total, "sur", len(liste))


if __name__ == "__main__":
    main()
