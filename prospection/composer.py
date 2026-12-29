"""Composer l'identité puriste de chaque restaurant : python composer.py [hôte …]     (avec des hôtes : seulement ceux-là, sans toucher aux autres)

Ses couleurs, une écriture proche de la sienne, une mise en page et sa gravure. Lit sortie/fiches, idees, gravures/choix.json. Écrit sortie/identites/<hôte>.json.
"""

from __future__ import annotations

import collections
import colorsys
import hashlib
import json
import re
import sys
import unicodedata

from gravures import G, SORTIE

SANS = "outfit urbanist redhat questrial raleway montserrat josefin4 tenor julius spartan grotesk syne6 archivon barlowc oswald".split()
EMPAT = "cormorant garamond bodoni caslon forum marcellus prata bellefair cardo oldstandard rufina playfair5 didone baskerville instrument gloock vidaloka oranien upright lustria ovo belleza rosarivo arapey caudex quattro gilda dmserif unna".split()
MAIN = "pinyon greatvibes allura petitformal alexbrush italianno parisienne tangerine cormoranti playfairi garamondi casloni felli".split()
CAPITALES = "cinzel4 marcellussc forum cormorantsc tenor julius josefin4 belleza playfairsc matesc fellsc montserrat raleway".split()
PAR_REGISTRE = {
    "classique": EMPAT, "raffine": "cormorant italiana bodoni caslon forum marcellus prata bellefair didone upright belleza gilda tenor cormorantsc marcellussc cinzel4 cormoranti".split(),
    "rustique": "fell fellsc goudy goudybl cardo caudex zilla young respira matesc felli rosarivo vidaloka".split(), "moderne": SANS,
    "retro": "limelight abril yeseva vidaloka oswald bebas federo italiana playfair5 oranien julius".split(), "mediterranee": "forum marcellus philosopher rosarivo bellefair cinzel4 belleza garamondi quattro marcellussc".split(),
    "orient": "amiri mirza messiri reem philosopher aref".split(), "asie": "shippori zenantique kaisei hina".split(), "ludique": "young gloock spartan syne6 yeseva abril oswald outfit".split(),
}
TEXTE_EMPAT = "x-garamond x-lora x-spectral x-cardo x-alegreya crimson".split()
TEXTE_SANS = "x-karla x-sources x-alegsans x-franklin x-raleway x-montserrat lato mulish jost dmsans".split()
PAPIERS = ["#fbfaf6", "#fdfcf9", "#f8f4ea", "#f6f3ea", "#fffdf8", "#f7f5f0", "#faf6ef", "#f4f1e8", "#fcfaf5", "#f9f7f2"]
ENCRES = {      # quand la marque n'a pas de couleur vive : une encre d'imprimeur, selon le registre
    "classique": ["#6f1d2b", "#22384f", "#2f4a3a", "#7a4a1f"], "raffine": ["#8a6a2f", "#22384f", "#5a2333", "#33443f"], "rustique": ["#7b3f1d", "#4d5a2a", "#6f1d2b", "#5b4630"],
    "moderne": ["#1f1f1f", "#a33a22", "#1f5a63", "#3b4a8a"], "retro": ["#a33a22", "#1f4f4a", "#8a5a16", "#6f1d2b"], "mediterranee": ["#1f5a7a", "#9a4427", "#5f6b24", "#8a5a16"],
    "orient": ["#8a5a16", "#1f5a5a", "#7a2e35", "#9a4427"], "asie": ["#a3271f", "#22384f", "#2f4a3a", "#1f1f1f"], "ludique": ["#a33a22", "#1f5a7a", "#5f6b24", "#7a3a6a"]}
UNE_COLONNE = {"purDebout", "purMarge"}
LARGES = ["purLarge", "purPied", "purCadre", "purCentre", "purGauche", "purCoins", "purGrand", "purLigne", "purBandeau", "purFond"]
HAUTES = ["purDebout", "purAxe", "purMarge", "purLigne", "purBandeau", "purMedaille", "purCentre", "purGauche", "purCoins"]
CARREES = ["purMedaille", "purCentre", "purLigne", "purGauche", "purBandeau", "purFond", "purCadre", "purCoins", "purAxe", "purPied", "purMarge"]
GOUTS = {"moderne": {"purGrand", "purLigne", "purMarge", "purGauche", "purBandeau"}, "raffine": {"purCentre", "purFond", "purPied", "purMedaille", "purLarge", "purAxe"}, "classique": {"purCadre", "purCentre", "purMedaille", "purCoins", "purLarge"},
         "rustique": {"purCadre", "purLigne", "purPied", "purAxe", "purGauche"}, "retro": {"purCoins", "purBandeau", "purCadre", "purMedaille"}, "mediterranee": {"purLarge", "purPied", "purMarge", "purBandeau", "purAxe"},
         "orient": {"purCoins", "purMedaille", "purFond", "purBandeau"}, "asie": {"purMarge", "purDebout", "purLigne", "purGrand"}, "ludique": {"purBandeau", "purGrand", "purMarge", "purLigne"}}


def rvb(h: str) -> tuple[float, float, float]:
    return tuple(int(h[i : i + 2], 16) / 255 for i in (1, 3, 5))


def hexa(c: tuple[float, float, float]) -> str:
    return "#" + "".join(f"{round(max(0, min(1, x)) * 255):02x}" for x in c)


def clarte(h: str) -> float:
    return sum(p * (x / 12.92 if x <= 0.03928 else ((x + 0.055) / 1.055) ** 2.4) for p, x in zip((0.2126, 0.7152, 0.0722), rvb(h)))


def contraste(a: str, b: str) -> float:
    x, y = sorted((clarte(a), clarte(b)), reverse=True)
    return (x + 0.05) / (y + 0.05)


def meler(a: str, b: str, part: float) -> str:
    return hexa(tuple(x * (1 - part) + y * part for x, y in zip(rvb(a), rvb(b))))


def poser(c: str) -> str:
    """Une couleur de marque très criarde est un peu calmée : on reste sobre."""
    t, l, s = colorsys.rgb_to_hls(*rvb(c))
    return hexa(colorsys.hls_to_rgb(t, l, min(s, 0.74)))


def lisible(c: str, fond: str, but: float) -> str:
    """Fonce (ou éclaircit sur fond sombre) la couleur jusqu'au contraste voulu, sans changer sa teinte."""
    t, l, s = colorsys.rgb_to_hls(*rvb(c))
    pas = -0.02 if clarte(fond) > 0.3 else 0.02
    while contraste(c, fond) < but and 0.02 < l < 0.98:
        l += pas
        c = hexa(colorsys.hls_to_rgb(t, l, s))
    return c


def hasard(h: str, sel: str) -> int:
    return int(hashlib.sha256(f"{sel}{h}".encode()).hexdigest()[:8], 16)


def palette(h: str, f: dict, registre: str, sombre_ok: bool) -> dict:
    cs = [c.lower() for c in re.findall(r"#[0-9a-fA-F]{6}", str(f.get("couleurs", "")))]
    hls = {c: colorsys.rgb_to_hls(*rvb(c)) for c in cs}
    # Les couleurs toutes faites des outils de site (bleu et vert de Bootstrap ou WordPress) ne sont pas celles de la marque.
    outils = {"#0089f2", "#337ab7", "#337ab3", "#1863dc", "#007bff", "#0073aa", "#4caf50", "#32373c", "#212529", "#2ea3f2", "#0000ff", "#3452ff"}
    vives = sorted((c for c in cs if hls[c][2] > 0.22 and 0.12 < hls[c][1] < 0.8 and max(rvb(c)) - min(rvb(c)) > 0.13 and c not in outils), key=lambda c: -(max(rvb(c)) - min(rvb(c))))
    pales = [c for c in cs if hls[c][1] > 0.9 and c not in ("#ffffff",) and max(rvb(c)) - min(rvb(c)) > 0.012]
    sombres = [c for c in cs if clarte(c) < 0.03]
    nuit = sombre_ok and sombres and clarte(cs[0]) < 0.05 and registre in ("raffine", "moderne", "retro", "classique", "ludique")
    if nuit:
        fond = sombres[0] if sombres[0] != "#000000" else ["#15130f", "#14181c", "#1b1113", "#111511"][hasard(h, "nuit") % 4]
        accent = lisible(poser(vives[0]) if vives else ["#cfa964", "#d9b98a", "#c9b27c"][hasard(h, "or") % 3], fond, 5.5)
        encre = ["#f3eadb", "#f4efe6", "#efe9dc"][hasard(h, "encre") % 3]
        return {"fond": fond, "encre": encre, "accent": accent, "doux": meler(encre, fond, 0.32), "trait": meler(encre, accent, 0.25), "teinte": meler(fond, encre, 0.06), "nuit": True}
    fond = pales[0] if pales and hasard(h, "pale") % 4 else PAPIERS[hasard(h, "papier") % len(PAPIERS)]
    if clarte(fond) < 0.8:
        fond = meler(fond, "#ffffff", 0.45)
    accent = lisible(poser(vives[0]) if vives else ENCRES[registre][hasard(h, "vive") % 4], fond, 4.8)
    noirs = [c for c in sombres if max(rvb(c)) - min(rvb(c)) > 0.02]
    encre = noirs[0] if noirs and hasard(h, "noir") % 2 else meler(accent, "#17140f", 0.74)
    encre = lisible(encre, fond, 11)
    return {"fond": fond, "encre": encre, "accent": accent, "doux": lisible(meler(encre, fond, 0.34), fond, 4.7), "trait": [encre, accent, encre][hasard(h, "trait") % 3], "teinte": meler(fond, accent, 0.11), "nuit": False}


def sans_accent(t: str) -> str:
    return unicodedata.normalize("NFD", t.lower()).encode("ascii", "ignore").decode()


def main() -> None:
    choix = json.loads((G / "choix.json").read_text())
    boites = json.loads((G / "boites.json").read_text())
    (SORTIE / "identites").mkdir(exist_ok=True)
    seuls = set(sys.argv[1:])
    uses: collections.Counter = collections.Counter()
    vues, n = set(), 0
    for x in (SORTIE / "identites").glob("*.json"):
        if not seuls or x.stem in seuls:
            x.unlink()
        else:
            i = json.loads(x.read_text())
            uses.update([("mise", i["mise"]), ("titre", i["titre"]), ("texte", i["texte"])])
            vues.add((i["mise"], i["titre"], i["couleurs"]["fond"], i["couleurs"]["accent"]))
    for r in json.loads((SORTIE / "516.json").read_text()):
        h = r["hote"]
        if h not in choix or (seuls and h not in seuls):
            continue
        f = json.loads((SORTIE / "fiches" / f"{h}.json").read_text())
        registre = sans_accent(json.loads((SORTIE / "idees" / f"{h}.json").read_text()).get("registre", "classique"))
        registre = registre if registre in PAR_REGISTRE else {"rafine": "raffine", "chaleureux": "rustique"}.get(registre, "classique")
        ecriture = sans_accent(str(f.get("ecriture", "")))
        moins = lambda cles, genre: min(cles, key=lambda k: (uses[genre, k], hasard(h, k)))      # noqa: E731 la moins servie jusqu'ici
        c = palette(h, f, registre, boites[choix[h]["gravure"]][4] < 0.3)      # une gravure très noire ferait un négatif sur fond sombre
        g = choix[h]["gravure"]
        x, y, l, ht, _, bord = boites[g]
        rapport = l / ht
        # La mise en page suit la forme de la gravure, le registre et la longueur de la carte.
        possibles = LARGES if rapport > 1.45 else HAUTES if rapport < 0.62 else CARREES
        if r["plats"] > 26:
            possibles = [m for m in possibles if m not in UNE_COLONNE]
        if bord > 0.6 or boites[g][4] > 0.5:
            possibles = [m for m in possibles if m != "purFond"]
        if c["nuit"]:
            possibles = [m for m in possibles if m not in ("purBandeau", "purFond", "purMarge")]
        mise = min(possibles, key=lambda m: (uses["mise", m] * (1 if m in GOUTS[registre] else 1.7), hasard(h, m)))
        main_ = re.search(r"manuscrit|cursi|calligra|script|italique", ecriture)
        capitales = re.search(r"majuscule|capitale", ecriture)
        if registre in ("orient", "asie"):
            pool = PAR_REGISTRE[registre]
        elif main_:
            pool = MAIN
        elif capitales:
            pool = CAPITALES
        elif re.search(r"sans|baton|moderne|geometri|futura|montserrat|epure", ecriture) and not re.search(r"empattements? (classique|elegant|fin)|\bserif eleg", ecriture):
            pool = SANS if registre in ("moderne", "ludique", "retro") else SANS + PAR_REGISTRE[registre][:6]
        else:
            pool = PAR_REGISTRE[registre] if hasard(h, "pool") % 3 else EMPAT
        titre = moins(pool, "titre")
        cursive = titre in MAIN[:8]
        texte = moins(TEXTE_SANS if titre in SANS else TEXTE_EMPAT if hasard(h, "corps") % 5 < 3 else TEXTE_SANS, "texte")
        nom = re.sub(r"\s+", " ", str(f.get("nom") or r["nom"])).strip()
        if cursive and nom.isupper():      # une écriture manuscrite tout en capitales ne se lit pas
            petits = {"de", "du", "des", "la", "le", "les", "del", "et", "en", "sur", "au", "aux", "à"}
            nom = " ".join(m if i and m in petits else re.sub(r"(^|['’-])(\w)", lambda x: x[1] + x[2].upper(), m) for i, m in enumerate(nom.lower().split()))
        long = len(nom)
        haut = 0 if cursive or titre in ("cormoranti", "playfairi", "garamondi", "casloni", "felli", "fellsc", "matesc", "playfairsc", "marcellussc", "cormorantsc", "amiri", "mirza") or long > 20 else (0.09 if capitales else 0.06 if titre in ("cinzel4", "julius", "tenor", "forum", "josefin4", "belleza") and hasard(h, "haut") % 2 else 0)
        sections = "petites" if cursive else ["titre", "titre", "petites", "filet"][hasard(h, "sections") % 4]
        prix = "centre" if mise in ("purCentre", "purFond", "purLarge", "purMedaille") and r["plats"] <= 34 and hasard(h, "prix") % 3 == 0 else "suite" if hasard(h, "prix") % 5 == 1 else "droite"
        sous = re.sub(r"[\s.]+$", "", str(f.get("sous_titre") or f"Restaurant à {r['ville']}"))
        ident = {"mise": mise, "titre": titre, "texte": texte, "nom": nom, "sous_titre": sous if len(sous) <= 78 else f"Restaurant à {r['ville']}", "haut": haut, "sections": sections, "prix": prix, "miroir": hasard(h, "miroir") % 2 == 1,
                 "gravure": {"fichier": f"gravures/brut/{g}.svg", "boite": [x, y, l, ht]}, "couleurs": {k: v for k, v in c.items() if k != "nuit"}}
        for genre, k in (("mise", mise), ("titre", titre), ("texte", texte)):
            uses[genre, k] += 1
        signature = (mise, titre, c["fond"], c["accent"])
        if signature in vues:
            print("deux cartes proches :", h, signature)
        vues.add(signature)
        (SORTIE / "identites" / f"{h}.json").write_text(json.dumps(ident, ensure_ascii=False))
        n += 1
    print(n, "identités |", {k: v for (g_, k), v in uses.most_common() if g_ == "mise"}, "|", sum(1 for (g_, _) in uses if g_ == "titre"), "écritures")


if __name__ == "__main__":
    main()
