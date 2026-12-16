#!/usr/bin/env python3
"""Timeline quand Whisper ne sait pas aligner le texte (darija, langue mixte...).
Chaque ligne de paroles.txt a sa fenêtre de temps (projet.json "lignes_temps": [[t0,t1], ...], vérifiées avec Gemini
en audio) ; dans la fenêtre, les mots affichés sont posés sur les attaques de voix détectées par Whisper
(mots_audio, n'importe quelle langue : seul le temps sert).
"temps_mots": {"8": [t0, t1, ...]} impose les débuts de mots d'une ligne (refrains étirés). Usage : python3 tools/timeline_lignes.py projets/<nom>"""
import json, sys
from pathlib import Path

d = Path(sys.argv[1]).resolve()
cfg = json.loads((d / "projet.json").read_text())
aud = json.loads((d / cfg["mots_audio"]).read_text())
lignes = [l.split() for l in (d / "paroles.txt").read_text().splitlines() if l.strip()]
fen = cfg["lignes_temps"]
assert len(fen) == len(lignes), (len(fen), len(lignes))
out = []
for k, (ws, (a, b)) in enumerate(zip(lignes, fen)):
    att = sorted(w["t0"] for w in aud if a - 0.05 <= w["t0"] < b - 0.1) or [a]
    n, m = len(ws), len(att)
    if m >= n:   # plus d'attaques que de mots : on prend des attaques réparties
        t0s = [att[round(i * (m - 1) / max(n - 1, 1))] for i in range(n)]
    else:        # moins d'attaques : on intercale les mots manquants entre elles, au prorata
        t0s = []
        for i in range(n):
            x = i * (m - 1) / max(n - 1, 1) if m > 1 else 0
            j = int(x); f = x - j
            nxt = att[j + 1] if j + 1 < m else (b if m == 1 else att[j])
            t0s.append(att[j] + (nxt - att[j]) * f if m > 1 else a + (b - a) * i / n)
    t0s[0] = max(t0s[0], a)
    if str(k) in cfg.get("temps_mots", {}):  # attaques imposées à la main pour cette ligne
        t0s = cfg["temps_mots"][str(k)]; assert len(t0s) == n, (k, n)
    for i, w in enumerate(ws):
        t1 = t0s[i + 1] if i + 1 < n else b
        out.append({"t0": round(t0s[i], 3), "t1": round(max(t1 - 0.02, t0s[i] + 0.12), 3), "txt": w, "phrase": k})
(d / "timeline.json").write_text(json.dumps(out, ensure_ascii=False, indent=0))
print(f"{len(out)} mots, {len(lignes)} phrases")
