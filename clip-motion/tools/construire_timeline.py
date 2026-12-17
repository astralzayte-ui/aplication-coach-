"""Construit la timeline des mots d'un projet : quel mot s'affiche, quand, dans quelle phrase.

Usage :
  python3 tools/construire_timeline.py projets/<nom>

Entrées (dans projets/<nom>/) :
  projet.json      réglages ; champ "mots_audio" = horodatage Whisper (tools/timing_mots.py)
  paroles.txt      optionnel : les paroles, une ligne = une phrase à l'écran
Sortie :
  timeline.json    [{t0, t1, txt, phrase}]

Sans paroles.txt : mode MODÈLE. Le rythme exact de la voix est gardé, mais le texte
affiché vient de tools/texte_modele.txt (texte original, libre de droits).
Avec paroles.txt : chaque mot des paroles est calé sur le mot entendu par Whisper
(alignement par similarité) ; les mots non entendus sont interpolés.
"""
import json, re, sys, unicodedata
from difflib import SequenceMatcher
from pathlib import Path

ICI = Path(__file__).resolve().parent


def norm(s):
    s = unicodedata.normalize("NFD", s.lower().replace("’", "'"))
    s = "".join(c for c in s if unicodedata.category(c) != "Mn")
    return re.sub(r"[^a-z0-9']", "", s)


def fusionner(tokens):
    """Recolle les morceaux coupés par Whisper : J + 'ai -> J'ai, contre + -courant, J + .O + .S."""
    out = []
    for w in tokens:
        txt = w["w"].strip()
        if not txt:
            continue
        if out and (txt[0] in "'’-." or out[-1]["w"].endswith(("'", "’"))):
            out[-1] = {**out[-1], "w": out[-1]["w"] + txt, "t1": w["t1"]}
        else:
            out.append({**w, "w": txt})
    return out


def phrases_depuis_audio(mots, coupures):
    """Découpe en phrases : majuscule de début de vers, silence, longueur max, changement de section."""
    ph, n, taille = [], 0, 0
    for i, w in enumerate(mots):
        if i:
            prev = mots[i - 1]
            gap = w["t0"] - prev["t1"]
            debut_vers = w["w"][:1].isupper() and taille >= 3
            section = any(prev["t0"] < c <= w["t0"] for c in coupures)
            if section or gap > 0.35 or taille >= 10 or debut_vers:
                n, taille = n + 1, 0
        ph.append(n)
        taille += 1
    return ph


def aligner(lyr, aud):
    """Needleman-Wunsch entre mots des paroles et mots entendus. Renvoie {i_lyr: i_aud}."""
    n, m = len(lyr), len(aud)
    GAP = -0.45
    sim = lambda a, b: SequenceMatcher(None, a, b).ratio()
    S = [[0.0] * (m + 1) for _ in range(n + 1)]
    B = [[0] * (m + 1) for _ in range(n + 1)]
    for i in range(1, n + 1):
        S[i][0], B[i][0] = S[i - 1][0] + GAP, 1
    for j in range(1, m + 1):
        S[0][j], B[0][j] = S[0][j - 1] + GAP, 2
    for i in range(1, n + 1):
        for j in range(1, m + 1):
            d = S[i - 1][j - 1] + (2 * sim(lyr[i - 1], aud[j - 1]) - 0.8)
            u = S[i - 1][j] + GAP
            l = S[i][j - 1] + GAP
            S[i][j], B[i][j] = max((d, 0), (u, 1), (l, 2))
    i, j, res = n, m, {}
    while i > 0 and j > 0:
        if B[i][j] == 0:
            if sim(lyr[i - 1], aud[j - 1]) >= 0.45:
                res[i - 1] = j - 1
            i, j = i - 1, j - 1
        elif B[i][j] == 1:
            i -= 1
        else:
            j -= 1
    return res


def main():
    dossier = Path(sys.argv[1]).resolve()
    cfg = json.loads((dossier / "projet.json").read_text())
    brut = json.loads((dossier / cfg["mots_audio"]).read_text())
    debut = cfg.get("paroles_debut", 0)
    fin = cfg.get("paroles_fin", 1e9)
    mots = [w for w in fusionner(brut) if debut <= w["t0"] <= fin]
    coupures = [s["t0"] for s in cfg.get("sections", [])]
    sortie = []

    paroles = dossier / "paroles.txt"
    if paroles.exists():
        lignes = [l.strip() for l in paroles.read_text().splitlines() if l.strip()]
        # marqueurs dans paroles.txt : @mot = 2e voix (l'autre rappeur), ~mot = cri / voix de fond (adlib, 2e voix)
        lyr, marques = [], []
        for k, l in enumerate(lignes):
            for w in l.split():
                m = {}
                while w[:1] in "@~":
                    m["voix"] = "B"
                    if w[0] == "~": m["adlib"] = True
                    w = w[1:]
                lyr.append((k, w)); marques.append(m)
        corresp = aligner([norm(w) for _, w in lyr], [norm(w["w"]) for w in mots])
        temps = [None] * len(lyr)
        for i, j in corresp.items():
            temps[i] = (mots[j]["t0"], mots[j]["t1"])
        connus = [i for i, t in enumerate(temps) if t]
        for i in range(len(lyr)):  # mots non calés : répartis entre les deux voisins calés
            if temps[i]:
                continue
            a = max([k for k in connus if k < i], default=None)
            b = min([k for k in connus if k > i], default=None)
            ta = temps[a][1] if a is not None else mots[0]["t0"]
            tb = temps[b][0] if b is not None else mots[-1]["t1"]
            na = a if a is not None else -1
            nb = b if b is not None else len(lyr)
            t0 = ta + (tb - ta) * (i - na) / (nb - na)
            temps[i] = (t0, t0 + 0.2)
        # calage à la main d'une ligne mal entendue : "calage": {"46": [t0, t1]} (n° de ligne à partir de 0)
        for ligne, (c0, c1) in cfg.get("calage", {}).items():
            idx = [i for i, (k, _) in enumerate(lyr) if k == int(ligne)]
            poids = [len(lyr[i][1]) + 2 for i in idx]
            t = c0
            for i, p in zip(idx, poids):
                d = (c1 - c0) * p / sum(poids)
                temps[i] = (t, t + d * 0.9)
                t += d
        # début exact de chaque mot d'une ligne : "temps_mots": {"17": [t0, t0, ...]} (mesuré sur la voix isolée)
        for ligne, t0s in cfg.get("temps_mots", {}).items():
            idx = [i for i, (k, _) in enumerate(lyr) if k == int(ligne)]
            if isinstance(t0s, dict):  # seulement certains mots : {"position dans la ligne (négatif = depuis la fin)": t0}
                for pos, t in t0s.items():
                    i = idx[int(pos)]; temps[i] = (t, max(t + 0.05, temps[i][1]))
                for a_, b_ in zip(idx, idx[1:]):
                    temps[a_] = (temps[a_][0], max(temps[a_][0] + 0.05, min(temps[a_][1], temps[b_][0] - 0.02)))
                continue
            assert len(idx) == len(t0s), f"ligne {ligne} : {len(idx)} mots, {len(t0s)} temps"
            for j, i in enumerate(idx):
                fin = t0s[j + 1] if j + 1 < len(t0s) else t0s[j] + 0.3
                temps[i] = (t0s[j], max(t0s[j] + 0.05, fin - 0.02))
        for (k, w), (t0, t1), m in zip(lyr, temps, marques):
            sortie.append({"t0": round(t0, 3), "t1": round(t1, 3), "txt": w, "phrase": k, **m})
        print(f"mode PAROLES : {len(lyr)} mots, {len(corresp)} calés sur la voix, {len(lignes)} phrases")
    else:
        pool = (ICI / "texte_modele.txt").read_text().split()
        ph = phrases_depuis_audio(mots, coupures)
        for k, (w, p) in enumerate(zip(mots, ph)):
            sortie.append({"t0": w["t0"], "t1": w["t1"], "txt": pool[k % len(pool)], "phrase": p})
        for cue in cfg.get("images", []):  # mot imposé au moment d'une image (globe -> MONDE)
            if cue.get("mot"):
                k = min(range(len(sortie)), key=lambda i: abs(sortie[i]["t0"] - cue["t0"]))
                sortie[k]["txt"] = cue["mot"]
        print(f"mode MODÈLE : {len(sortie)} mots, {ph[-1] + 1} phrases (texte de remplacement)")

    (dossier / "timeline.json").write_text(json.dumps(sortie, ensure_ascii=False, indent=0))


if __name__ == "__main__":
    main()
