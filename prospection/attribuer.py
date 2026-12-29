"""Donner à chaque restaurant une gravure à lui, jamais la même deux fois : python attribuer.py [--relire]

--relire : fait relire chaque couple par Gemini (est-ce que cette gravure va à ce restaurant ?), écarte les mauvais et recommence.

Lit sortie/idees/ (dix sujets par restaurant, du plus personnel au plus général) et sortie/gravures/notes.json. Écrit sortie/gravures/choix.json.
"""

from __future__ import annotations

import base64
import io
import json
import re
import sys
from concurrent.futures import ThreadPoolExecutor

import numpy as np
from scipy.optimize import linear_sum_assignment

from gravures import AUTRES, G, SORTIE, singulier, titres

POIDS = [1.0, 0.95, 0.88, 0.8, 0.72, 0.66, 0.6, 0.55, 0.5, 0.45]
VIDES = {"of", "and", "a", "the", "with", "old", "vintage", "small", "large", "wild", "wooden", "single", "whole", "french", "traditional", "rustic", "medieval", "antique", "ancient", "fresh"}
# Un mot qui change tout : « bull terrier » n'est pas un taureau, « sea horse » pas un cheval.
FAUX = {"bull": {"terrier", "bulldog", "sitting", "frog"}, "horse": {"sea", "chestnut", "shoe", "fly", "radish"}, "pepper": {"pot", "mill"}, "duck": {"decoy", "bill", "billed"}, "fish": {"star", "jelly", "bone", "hook"}, "bear": {"teddy", "polar"}, "lion": {"sea", "dandelion", "heraldic"}, "cat": {"fish", "boat"}, "dog": {"fish", "rose", "wood"}, "apple": {"pine", "custard"}, "bell": {"pepper", "flower"}, "tree": {"frog"}, "egg": {"plant", "dinosaur"}, "cock": {"tail", "pit"}, "rose": {"window"}, "castle": {"chess"}, "crab": {"apple", "spider", "horseshoe"}, "ox": {"musk"}, "wine": {"press"}, "barrel": {"organ"}, "fork": {"tuning", "pitch"}, "bass": {"clef", "drum", "viol"}, "ham": {"radio"}, "leek": set(), "pike": {"pole"}}


def mots(t: str) -> list[str]:
    return [singulier(m) for m in re.findall(r"[a-z]+", t.lower())]


def accord(sujet: str, vus: set[str], titre: set[str]) -> float:
    """À quel point une gravure (ce qu'on y voit, son titre) montre bien le sujet voulu."""
    mieux = 0.0
    for rang, forme in enumerate([sujet] + [x for x in AUTRES.get(sujet, []) if x != sujet]):
        m = [x for x in mots(forme) if x not in VIDES] or mots(forme)
        if not m or FAUX.get(m[-1], set()) & (vus - set(m)):
            continue
        base = 1.0 if not rang else 0.9 - 0.02 * rang
        if set(m) <= vus:
            mieux = max(mieux, base - 0.03 * max(0, len(vus - set(m)) - 1))
        elif set(m) <= vus | titre and (vus & set(m) or len(m) == 1):
            mieux = max(mieux, base - 0.15)
        elif m[-1] in vus and len(m) > 1:
            mieux = max(mieux, base - 0.4)
    return mieux


def choisir() -> dict:
    notes = {k: n for k, n in json.loads((G / "notes.json").read_text()).items() if n["note"] >= 7 and not n["souci"]}
    exclus = set((G / "exclues.txt").read_text().split()) if (G / "exclues.txt").exists() else set()
    noms = {f"{s}{i}": t for s, i, t in titres()}
    cles = [k for k in notes if k not in exclus]
    vus = [set(mots(notes[k]["sujet"])) for k in cles]
    tit = [set(mots(noms.get(k, ""))) for k in cles]
    fixe = json.loads((G / "fixe.json").read_text()) if (G / "fixe.json").exists() else {}      # choix faits à l'œil : {hôte: [gravure, sujet fr, lien]}
    liste = [r["hote"] for r in json.loads((SORTIE / "516.json").read_text())]
    idees = [json.loads((SORTIE / "idees" / f"{h}.json").read_text())["sujets"] for h in liste]
    memo: dict[str, np.ndarray] = {}
    M = np.zeros((len(liste), len(cles)))
    quel = np.zeros((len(liste), len(cles)), int)
    q = np.array([0.03 * (notes[k]["note"] - 7) for k in cles])
    for i, sujets in enumerate(idees):
        for r, s in enumerate(sujets[:10]):
            en = s["en"].lower().strip()
            if en not in memo:
                memo[en] = np.array([accord(en, v, t) for v, t in zip(vus, tit)])
            v = memo[en] * POIDS[r]
            quel[i] = np.where(v > M[i], r, quel[i])
            M[i] = np.maximum(M[i], v)
    M = np.where(M > 0, M + q, 0)
    for h, ks in (json.loads((G / "refuses.json").read_text()) if (G / "refuses.json").exists() else {}).items():
        for k in ks:
            if h in liste and k in cles:
                M[liste.index(h), cles.index(k)] = 0
    for h, (k, *_) in fixe.items():
        if h in liste and k in cles:
            M[:, cles.index(k)] = 0
            M[liste.index(h)] = 0
            M[liste.index(h), cles.index(k)] = 5
    L, C = linear_sum_assignment(-M)
    choix = {}
    for i, j in zip(L, C):
        if M[i, j] > 0.3:
            s = idees[i][quel[i, j]]
            fr, lien = fixe[liste[i]][1:] if liste[i] in fixe else (s["fr"], s["lien"])
            choix[liste[i]] = {"gravure": cles[j], "vu": notes[cles[j]]["sujet"], "voulu": s["en"], "rang": int(quel[i, j]) + 1, "fr": fr, "lien": lien, "score": round(float(M[i, j]), 2)}
    (G / "choix.json").write_text(json.dumps(choix, ensure_ascii=False, indent=0))
    s = [c["score"] for c in choix.values()]
    print(len(cles), "belles gravures |", len(choix), "restaurants servis sur", len(liste), "| score moyen", round(sum(s) / max(1, len(s)), 2), "| rang 1 à 3 :", sum(c["rang"] <= 3 for c in choix.values()))
    print("sans gravure :", [h for h in liste if h not in choix][:40])
    return choix


RELIRE = """Chaque case montre une gravure choisie pour la carte de menu d'un restaurant. La liste dit pour lequel, et ce qu'on voulait montrer.
Pour CHAQUE numéro rends {"n": numéro, "va": de 0 à 10, "fr": ce que la gravure montre VRAIMENT, en français simple avec son article (« un coq », « des grappes de raisin »), 5 mots max, "lien": pourquoi elle va à ce restaurant, 8 mots max, commence par « pour » (« pour votre nom », « pour vos huîtres », « pour les vignes autour de Juliénas »)}
"va" : 9-10 lien évident et personnel ; 6-8 lien naturel avec la cuisine, le lieu ou l'histoire ; 3-5 lien tiré par les cheveux ; 0-2 absurde, triste, moqueur ou gênant pour le restaurateur (animal sans rapport, objet laid, scène étrange, dessin raté, autre pays).
Le lien doit être vrai d'après la liste : n'invente rien. Rends UNIQUEMENT le tableau JSON."""


def relire(choix: dict) -> int:
    """Rend le nombre de couples écartés ; les autres gardent les mots français du relecteur."""
    from PIL import Image, ImageDraw

    from identites import demander

    f, r = G / "relus.json", G / "refuses.json"
    relus = json.loads(f.read_text()) if f.exists() else {}
    refuses = json.loads(r.read_text()) if r.exists() else {}
    reste = [(h, c) for h, c in choix.items() if f"{h}|{c['gravure']}" not in relus]
    lots = [reste[i : i + 12] for i in range(0, len(reste), 12)]

    def un(lot: list) -> None:
        im = Image.new("RGB", (4 * 330, 3 * 350), "white")
        d = ImageDraw.Draw(im)
        lignes = []
        for k, (h, c) in enumerate(lot):
            v = Image.open(G / "vues" / f"{c['gravure']}.png").convert("RGB")
            x, y = k % 4 * 330, k // 4 * 350
            im.paste(v, (x + (330 - v.width) // 2, y + 40 + (300 - v.height) // 2))
            d.rectangle((x, y, x + 329, y + 349), outline="#bbbbbb")
            d.text((x + 8, y + 5), str(k + 1), fill="red", font_size=28)
            q = json.loads((SORTIE / "fiches" / f"{h}.json").read_text())
            lignes.append(f"{k + 1}. {q.get('nom')} à {q['ville']} ; cuisine : {q.get('cuisine')} ; spécialités : {q.get('specialites')} ; logo : {q.get('logo')} ; lieu : {q.get('lieu')} ; nom : {q.get('sens')} ; histoire : {q.get('histoire')} ; on voulait : {c['fr']}, {c['lien']}")
        b = io.BytesIO()
        im.save(b, "PNG")
        rep = demander({"contents": [{"parts": [{"text": RELIRE + "\n\n" + "\n".join(lignes)}, {"inline_data": {"mime_type": "image/png", "data": base64.b64encode(b.getvalue()).decode()}}]}],
                        "generationConfig": {"responseMimeType": "application/json", "temperature": 0.2}})
        for x in rep if isinstance(rep, list) else next(iter(rep.values())):
            k = int(re.sub(r"\D", "", str(x.get("n", 0))) or 0)
            if 1 <= k <= len(lot):
                h, c = lot[k - 1]
                relus[f"{h}|{c['gravure']}"] = {"va": float(x.get("va") or 0), "fr": x.get("fr", ""), "lien": x.get("lien", "")}

    with ThreadPoolExecutor(8) as x:
        for t in [x.submit(un, lot) for lot in lots]:
            try:
                t.result()
            except Exception as e:  # noqa: BLE001 un lot raté se refait au passage suivant
                print("lot raté :", str(e)[:100], flush=True)
    f.write_text(json.dumps(relus, ensure_ascii=False))
    ecartes = 0
    for h, c in choix.items():
        a = relus.get(f"{h}|{c['gravure']}")
        if a and a["va"] < 6 and c["score"] < 4:
            refuses.setdefault(h, [])
            if c["gravure"] not in refuses[h]:
                refuses[h].append(c["gravure"])
                ecartes += 1
        elif a and c["score"] < 4:
            c |= {"va": a["va"], "fr": a["fr"] or c["fr"], "lien": a["lien"] or c["lien"]}
    r.write_text(json.dumps(refuses))
    (G / "choix.json").write_text(json.dumps(choix, ensure_ascii=False, indent=0))
    return ecartes


def main() -> None:
    choix = choisir()
    if "--relire" in sys.argv:
        for tour in range(4):
            n = relire(choix)
            print("tour", tour + 1, ":", n, "couples écartés", flush=True)
            if not n:
                break
            choix = choisir()
        relire(choix)


if __name__ == "__main__":
    main()
