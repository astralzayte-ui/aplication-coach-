"""Réunir les gravures du domaine public qui correspondent aux idées : python gravures.py chercher | telecharger | noter

Sources : Openclipart (CC0 ; johnny_automatic et Firkin) et les dessins de dictionnaire Pearson Scott Foresman (domaine public, Wikimedia Commons).
Lit sortie/idees/ et les index de sortie/gravures/index/. Écrit sortie/gravures/ : candidats.json, brut/, vues/, notes.json.
"""

from __future__ import annotations

import base64
import collections
import io
import json
import re
import subprocess
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

SORTIE = Path(__file__).resolve().parent / "sortie"
G = SORTIE / "gravures"
UA = {"User-Agent": "CarteMenuTool/1.0 (offline illustration search)"}
PAR_SUJET = 9
SOURCES = {"P": 1.0, "J": 1.2, "F": 0.0}
NON = re.compile(r"\b(pattern|background|frame|silhouette|comic|cartoon|colou?r|colou?rful|colou?rised|flag|alphabet|poly|divider|font|map|stamp|cigarette|card|costume|skeleton|cell|anatomy|diagram|angle|icon|pictographs?|resolution|texture|border|emoji|logo|symbol|patterned|isometric|pixel|circuit|x ray|cross section|section|skull|bone|teeth|tooth|gun|rifle|nude|naked|bikini|swastika|es|fr|de|pt|it|ru)\b")
# Mots que le directeur artistique emploie et que les graveurs nomment autrement.
AUTRES = {"rooster": ["cock", "rooster", "cockerel"], "wine barrel": ["barrel", "cask", "keg"], "wine bottle": ["wine bottle", "wine", "decanter"], "wine glass": ["wineglass", "wine glass", "goblet"],
          "grapes": ["grape", "grapes", "vine"], "grape": ["grape", "grapes", "vine"], "grape bunch": ["grapes", "grape"], "grapevine": ["vine", "grapes"], "cow": ["cow", "bull", "ox", "cattle", "ayrshire", "holstein"], "pig": ["pig", "hog", "boar", "sow", "berkshire"], "crab": ["crab"],
          "cooking pot": ["kettle", "cauldron", "pot", "casserole", "saucepan"], "copper pot": ["saucepan", "kettle", "pot"], "cauldron": ["cauldron", "caldron", "kettle"], "sailboat": ["sailboat", "sailing", "catboat", "sloop", "schooner", "yawl", "ketch", "cutter"], "boat": ["boat", "dory", "rowboat", "skiff"], "fishing boat": ["fishing boat", "trawler", "dory", "smack", "boat"],
          "mill": ["windmill", "mill", "watermill", "waterwheel"], "water mill": ["watermill", "water wheel", "mill", "waterwheel"], "ship": ["ship", "brig", "frigate", "galleon", "clipper"], "chef hat": ["chef", "cook"], "chef's hat": ["chef", "cook"], "beef": ["bull", "ox", "steer", "cow"], "ox": ["ox", "oxen", "bull"], "chicken": ["chicken", "hen", "fowl", "poultry"],
          "shrimp": ["shrimp", "prawn"], "prawn": ["shrimp", "prawn"], "mussel": ["mussel", "clam"], "oyster": ["oyster", "oysters", "clam"], "scallop": ["scallop", "shell"], "trout": ["trout"], "olive branch": ["olive"], "olive tree": ["olive"], "wheat stalk": ["wheat"], "wheat sheaf": ["wheat", "sheaf"], "ear of wheat": ["wheat"], "bell": ["bell", "cowbell"], "horse carriage": ["carriage", "coach", "stagecoach"], "carriage": ["carriage", "coach", "landau", "brougham"], "stagecoach": ["stagecoach", "coach"],
          "house": ["house", "cottage", "chalet"], "farmhouse": ["farmhouse", "farm", "cottage"], "village house": ["house", "cottage"], "stone house": ["house", "cottage"], "building": ["building", "house"], "tower": ["tower", "keep", "turret", "belfry"], "church": ["church", "chapel", "belfry", "steeple"], "church tower": ["belfry", "steeple", "campanile"], "steak": ["beef", "bull"], "ham": ["ham", "pig"], "cheese wheel": ["cheese"], "raclette cheese": ["cheese"], "crepe": ["frying pan", "griddle", "buckwheat"], "crepe pan": ["griddle", "frying pan", "skillet"], "pizza": ["pizza"], "pizza oven": ["oven"], "oven": ["oven", "stove"], "stove": ["stove", "range"], "fork and knife": ["fork", "cutlery", "knife fork"], "cutlery": ["fork", "cutlery", "spoon"], "mountain": ["mountain", "alps", "peak"], "mountain peak": ["mountain", "alps", "peak"], "tomatoes": ["tomato"], "teapot": ["teapot", "tea"], "tea pot": ["teapot"], "tagine": ["tajine", "tagine"], "chili pepper": ["pepper", "chili", "chile"], "duck": ["duck", "mallard", "drake"], "goose": ["goose", "geese", "gander"], "bistro chair": ["chair"], "coffee cup": ["coffee", "cup"], "coffee grinder": ["coffee mill", "coffee grinder", "coffee"], "coffee mill": ["coffee mill", "coffee"], "herbs": ["thyme", "rosemary", "parsley", "sage"], "herb": ["thyme", "rosemary", "parsley", "sage"], "vineyard": ["vine", "grapes"], "fish": ["fish", "bass", "perch", "mackerel", "herring"], "sea bream": ["bream", "bass"], "sea bass": ["bass"], "tuna": ["tuna", "bonito", "albacore"], "chestnut": ["chestnut"], "truffle": ["truffle"], "fishing net": ["net", "dip net"], "wave": ["wave", "waves"], "squid": ["squid", "cuttlefish"], "beer mug": ["stein", "tankard", "mug", "beer"], "beer glass": ["beer", "tankard"], "tree": ["tree", "oak", "elm"], "plane tree": ["sycamore", "plane tree"], "linden tree": ["linden", "basswood", "lime tree"], "pine": ["pine"], "pine tree": ["pine", "fir"], "fir tree": ["fir", "spruce", "pine"], "fir": ["fir", "spruce"]}


def singulier(m: str) -> str:
    return m[:-3] + "y" if m.endswith("ies") else m[:-2] if m.endswith(("shes", "ches", "oes")) else m[:-1] if m.endswith("s") and not m.endswith("ss") else m


def titres() -> list[tuple[str, str, str]]:
    """(source, identifiant, titre nettoyé) de toutes les gravures répertoriées."""
    T = []
    for source, nom in (("J", "index-johnny_automatic.json"), ("F", "index-Firkin.json")):
        T += [(source, i, re.sub(r"[-\d]+", " ", n).strip()) for i, n in json.loads((G / "index" / nom).read_text()).items()]
    for t in json.loads((G / "index" / "psf.json").read_text()):
        T.append(("P", t, re.sub(r"[^a-z ]+", " ", re.sub(r"\(PSF\)|\.\w+$|File:", " ", t).lower()).strip()))
    return [(s, i, re.sub(r"\s+", " ", t)) for s, i, t in T if not NON.search(t)]


def chercher() -> None:
    T = titres()
    par_mot: dict[str, set[int]] = collections.defaultdict(set)
    rang_de = {t[:2]: k for k, t in enumerate(T)}
    for k, (_, _, t) in enumerate(T):
        for m in t.split():
            par_mot[singulier(m)].add(k)
    sujets = collections.Counter()
    for f in (SORTIE / "idees").glob("*.json"):
        for s in json.loads(f.read_text())["sujets"]:
            sujets[s["en"].lower().strip()] += 1
    general = json.loads((G / "index" / "general.json").read_text()) if (G / "index" / "general.json").exists() else {}
    trouve = {}
    for s, n in sujets.items():
        vus: dict[tuple, float] = {}
        for rang, forme in enumerate(AUTRES.get(s, []) + [s]):
            mots = [singulier(m) for m in re.findall(r"[a-z]+", forme) if m not in ("of", "and", "a", "the", "with")]
            if not mots:
                continue
            for k in set.intersection(*(par_mot[m] for m in mots)):
                src, i, t = T[k]
                vus[(src, i, t)] = max(vus.get((src, i, t), -99), 10 - 1.5 * (len(t.split()) - len(mots)) - 0.4 * rang + SOURCES[src])
            for i, nom in general.get(forme, {}).items():      # tous auteurs, classés par la recherche du site
                t = re.sub(r"[-\d]+", " ", nom).strip()
                if not NON.search(t) and ("J", i) not in rang_de and ("F", i) not in rang_de and set(mots) <= {singulier(m) for m in t.split()}:
                    vus.setdefault(("O", i, nom), 8 - 1.5 * (len(t.split()) - len(mots)))
        trouve[s] = [list(x) for x, v in sorted(vus.items(), key=lambda x: -x[1])[: max(PAR_SUJET, min(60, 2 * n + 8))] if v > 1]
    (G / "candidats.json").write_text(json.dumps(trouve, ensure_ascii=False))
    uniques = {tuple(x[:2]) for v in trouve.values() for x in v}
    manque = sorted(((n, s) for s, n in sujets.items() if len(trouve[s]) < n), reverse=True)
    print(len(sujets), "sujets,", sum(1 for s in sujets if trouve[s]), "avec gravure,", len(uniques), "gravures à regarder", collections.Counter(x[0] for x in uniques))
    print("trop peu :", ", ".join(f"{s} ({len(trouve[s])}/{n})" for n, s in manque[:120]))


def lire(u: str, delai: int = 25) -> bytes:
    for k in range(3):
        try:
            return urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=delai).read()
        except urllib.error.HTTPError as e:
            if e.code == 404:
                return b""
            time.sleep(2 + 3 * k)
        except OSError:
            time.sleep(2 + 3 * k)
    return b""


def vue(cle: str, svg: str) -> str:
    """Une petite image en noir sur blanc ; dit pourquoi si la gravure ne convient pas (couleurs, image vide, photo cachée)."""
    import numpy as np
    import resvg_py
    from PIL import Image

    if "<image" in svg or "<text" in svg or "<filter" in svg:
        return "image, texte ou filtre"
    if re.search(r"(?s)<svg[^>]*\sviewBox=", svg):      # la taille écrite en millimètres empêche la lecture ; la zone de dessin suffit
        svg = re.sub(r"(?s)<svg[^>]*>", lambda m: re.sub(r"\s(width|height)=[\"'][^\"']*[\"']", "", m[0]), svg, count=1)
    try:
        im = Image.open(io.BytesIO(bytes(resvg_py.svg_to_bytes(svg_string=svg, width=600)))).convert("RGBA")
    except Exception:  # noqa: BLE001 fichier illisible
        return "illisible"
    fond = Image.new("RGBA", im.size, "white")
    fond.alpha_composite(im)
    a = np.asarray(fond.convert("RGB")).astype(int)
    if (a.max(2) - a.min(2) > 40).mean() > 0.004:
        return "couleurs"
    g = a.mean(2)
    lignes, colonnes = np.where(g < 235)
    if len(lignes) < 900:
        return "vide"
    g = g[lignes.min() : lignes.max() + 1, colonnes.min() : colonnes.max() + 1]
    encre, rapport = (g < 128).mean(), g.shape[1] / g.shape[0]
    traits = (np.abs(np.diff((g < 128).astype(int), axis=1)).sum(1)).mean()      # combien de fois une ligne change de couleur : une gravure fine en a beaucoup
    if not 0.35 < rapport < 3.2 or not 0.02 < encre < 0.62 or traits < 7:
        return f"forme ou finesse (rapport {rapport:.2f}, encre {encre:.2f}, traits {traits:.0f})"
    petit = Image.fromarray(g.astype("uint8"))
    petit.thumbnail((300, 300))
    petit.save(G / "vues" / f"{cle}.png")
    return ""


def telecharger() -> None:
    """Télécharge chaque candidat d'Openclipart et garde ceux qui sont à l'encre, sans couleur ni texte."""
    for d in ("brut", "vues"):
        (G / d).mkdir(exist_ok=True)
    f = G / "refus.json"
    refus = json.loads(f.read_text()) if f.exists() else {}
    noms = {}
    for v in json.loads((G / "candidats.json").read_text()).values():
        for src, i, t in v:
            if src != "P":
                noms[f"{src}{i}"] = (i, t)
    index = {i: n for a in ("johnny_automatic", "Firkin") for i, n in json.loads((G / "index" / f"index-{a}.json").read_text()).items()}
    reste = [(c, i, index.get(i, t)) for c, (i, t) in noms.items() if c not in refus and not (G / "vues" / f"{c}.png").exists()]
    fin = time.time() + 50

    def un(x: tuple[str, str, str]) -> None:
        cle, i, nom = x
        if time.time() > fin:
            return
        b = lire(f"https://openclipart.org/download/{i}/{nom}.svg")
        if b"<svg" not in b or len(b) > 1_800_000:
            refus[cle] = "absent ou trop lourd"
            return
        svg = b.decode("utf-8", "ignore")
        r = vue(cle, svg)
        if r:
            refus[cle] = r
        else:
            (G / "brut" / f"{cle}.svg").write_text(svg)

    with ThreadPoolExecutor(12) as x:
        list(x.map(un, reste))
    f.write_text(json.dumps(refus, ensure_ascii=False))
    print("restait", len(reste), "| gardées", len(list((G / "vues").glob("*.png"))), "| refusées", collections.Counter(r.split(" (")[0] for r in refus.values()))


CONSIGNE = """Cette planche montre des dessins numérotés. On cherche des gravures anciennes ou des dessins à l'encre assez beaux pour la carte de menu, sobre et élégante, d'un vrai restaurant.
Pour CHAQUE numéro visible, rends un objet JSON : {"n": numéro, "sujet": ce qu'on voit, en anglais, 1 à 3 mots, le plus précis possible, "note": de 0 à 10, "souci": "" ou un mot}
Note : 9-10 gravure fine et détaillée, magnifique ; 7-8 beau dessin à l'encre, propre ; 5-6 correct mais simple ou un peu raide ; 0-4 dessin animé, enfantin, pictogramme, silhouette pleine, brouillon, coupé, illisible.
Mets 0 et un souci si on voit : du texte ou des lettres, un signe religieux ou politique, une arme pointée, du sang, de la nudité, une caricature, un visage moqué, une scène triste ou violente, un animal mort ou souffrant (sauf poisson, volaille ou viande de cuisine).
Rends UNIQUEMENT le tableau JSON, avec tous les numéros."""
PLANCHE = 24


def noter() -> None:
    """Fait regarder chaque gravure par Gemini, par planches de 24 : ce qu'on voit, une note, un souci éventuel."""
    from PIL import Image, ImageDraw

    from identites import demander

    f = G / "notes.json"
    notes = json.loads(f.read_text()) if f.exists() else {}
    reste = [p for p in sorted((G / "vues").glob("*.png")) if p.stem not in notes]
    planches = [reste[i : i + PLANCHE] for i in range(0, len(reste), PLANCHE)]
    fin = time.time() + 280

    def une(ps: list[Path]) -> None:
        if time.time() > fin:
            return
        im = Image.new("RGB", (6 * 230, 4 * 250), "white")
        d = ImageDraw.Draw(im)
        for k, p in enumerate(ps):
            v = Image.open(p).convert("RGB")
            v.thumbnail((206, 206))
            x, y = k % 6 * 230, k // 6 * 250
            im.paste(v, (x + (230 - v.width) // 2, y + 34 + (206 - v.height) // 2))
            d.rectangle((x, y, x + 229, y + 249), outline="#bbbbbb")
            d.text((x + 6, y + 4), str(k + 1), fill="red", font_size=24)
        b = io.BytesIO()
        im.save(b, "PNG")
        r = demander({"contents": [{"parts": [{"text": CONSIGNE}, {"inline_data": {"mime_type": "image/png", "data": base64.b64encode(b.getvalue()).decode()}}]}],
                      "generationConfig": {"responseMimeType": "application/json", "temperature": 0.1}})
        for x in r if isinstance(r, list) else next(iter(r.values())):
            k = int(re.sub(r"\D", "", str(x.get("n", 0))) or 0)
            if 1 <= k <= len(ps):
                notes[ps[k - 1].stem] = {"sujet": str(x.get("sujet", "")).lower(), "note": float(x.get("note") or 0), "souci": x.get("souci") or ""}
        f.write_text(json.dumps(notes, ensure_ascii=False))

    with ThreadPoolExecutor(8) as x:
        for t in [x.submit(une, ps) for ps in planches if len(ps) >= 6 or len(planches) == 1]:
            try:
                t.result()
            except Exception as e:  # noqa: BLE001 une planche ratée se refait au passage suivant
                print("planche ratée :", str(e)[:100], flush=True)
    print(len(notes), "gravures notées, dont", sum(1 for n in notes.values() if n["note"] >= 7 and not n["souci"]), "belles")


def mesurer(k: str) -> tuple[str, list[float]]:
    """La zone dessinée d'une gravure (x, y, largeur, hauteur), sa part d'encre, et l'encre le long de ses bords."""
    import numpy as np
    import resvg_py
    from PIL import Image

    unite = {"pt": 4 / 3, "mm": 96 / 25.4, "cm": 96 / 2.54, "in": 96, "px": 1, "": 1}
    svg = (G / "brut" / f"{k}.svg").read_text()
    tete = re.search(r"(?s)<svg[^>]*>", svg)[0]
    v = re.search(r"\sviewBox=[\"']([^\"']+)[\"']", tete)
    if v:
        x0, y0, l, h = (float(t) for t in re.split(r"[\s,]+", v[1].strip()))
    else:
        l, h = ((lambda m: float(m[1]) * unite.get(m[2], 1))(re.search(rf"\s{n}=[\"']([\d.]+)([a-z]*)", tete)) for n in ("width", "height"))
        x0 = y0 = 0.0
    svg = svg.replace(tete, re.sub(r"\s(width|height|viewBox)=[\"'][^\"']*[\"']", "", tete)[:-1] + f' viewBox="{x0} {y0} {l} {h}">', 1)
    im = Image.open(io.BytesIO(bytes(resvg_py.svg_to_bytes(svg_string=svg, width=1000)))).convert("RGBA")
    fond = Image.new("RGBA", im.size, "white")
    fond.alpha_composite(im)
    g = np.asarray(fond.convert("L"))
    ys, xs = np.where(g < 215)
    e = l / im.width
    g = g[ys.min() : ys.max() + 1, xs.min() : xs.max() + 1]
    d, b = g < 160, max(2, g.shape[0] // 40)      # une scène dans un cadre a de l'encre sur au moins trois bords : elle ferait une boîte grise en fond de page
    bords = sorted(float(x) for x in (d[:b].any(0).mean(), d[-b:].any(0).mean(), d[:, :b].any(1).mean(), d[:, -b:].any(1).mean()))
    return k, [round(x, 3) for x in (x0 + xs.min() * e, y0 + ys.min() * e, g.shape[1] * e, g.shape[0] * e, float((g < 128).mean()), bords[1])]


def cadrer() -> None:
    """Mesure la zone vraiment dessinée de chaque gravure choisie, pour la centrer au plus juste."""
    from concurrent.futures import ProcessPoolExecutor

    f = G / "boites.json"
    boites = json.loads(f.read_text()) if f.exists() else {}
    with ProcessPoolExecutor(4) as x:
        boites |= dict(x.map(mesurer, sorted({c["gravure"] for c in json.loads((G / "choix.json").read_text()).values()} - set(boites)), chunksize=8))
    f.write_text(json.dumps(boites))
    print(len(boites), "gravures mesurées")


if __name__ == "__main__":
    {"chercher": chercher, "telecharger": telecharger, "noter": noter, "cadrer": cadrer}[sys.argv[1]]()
