"""Préparer la campagne : python mails.py [--max 500]     lit mails.txt, écrit sortie/envoi/avec-apercu.csv et .txt

Rien n'est envoyé. Un restaurant n'est gardé que s'il a son aperçu et une adresse vérifiée (sortie/adresses-bonnes.txt) ;
ceux de sortie/stop.txt ne reviennent jamais. Le nom, la société et l'adresse viennent du fichier privé du site.
"""

from __future__ import annotations

import argparse
import csv
import json
import re
from collections import Counter
from pathlib import Path
from urllib.parse import urlparse

ICI = Path(__file__).resolve().parent
SORTIE = ICI / "sortie"
BOUTIQUE = ICI.parent / "site-salle-et-chambre"
SITE = "https://lacarteneuve.com"


def enseigne(nom: str) -> str:
    """Comme dans apercus.mjs : « Restaurant - Jeanjean » → « Jeanjean »."""
    court = re.sub(r"\s*\([^)]*\)", "", re.sub(r"['’`´]{2,}", "'", nom))
    court = re.sub(r"(?i)^(?:(?:bar|restaurant|brasserie|h[ôo]tel|auberge|pub|caf[ée]|pizzeria|cr[êe]perie|bistrot?)[\s,/&-]*)+-\s*(?=\S)", "", court)
    court = re.sub(r"(?i)^(h[ôo]tel[ -]restaurant|restaurant pizzeria|bar[ -]restaurant|restaurant|brasserie restaurant)\s*(-\s*)?(?=\S)(?!d['’]|(?:du|de|des|la poste)\s)", "", court)
    court = re.sub(r"\s+-\s+.+$", "", court).strip()
    court = re.sub(r"(?i)^([ld]['’])\s+", r"\1", court)
    return court[:1].upper() + court[1:] if court else nom


def blocs(texte: str) -> dict[str, str]:
    morceaux = re.split(r"(?m)^== (.+?) ==$\n", texte)
    return dict(zip(morceaux[1::2], (m.strip() for m in morceaux[2::2])))


def remplir(modele: str, valeurs: dict[str, str]) -> str:
    texte = modele.replace("{signature}", valeurs["signature"])
    texte = re.sub(r"\{(\w+)\}", lambda m: valeurs.get(m[1], m[0]), texte)
    if reste := re.findall(r"(?<!\{)\{\w+\}(?!\})|À REMPLIR", texte):
        raise SystemExit(f"il manque une information : {', '.join(sorted(set(reste)))}")
    return texte


def une_par_ligne(fichier: str) -> set[str]:
    f = SORTIE / fichier
    return {x.strip().lower() for x in f.read_text().splitlines() if x.strip()} if f.exists() else set()


def main() -> None:
    p = argparse.ArgumentParser()
    p.add_argument("--max", type=int, default=500)
    o = p.parse_args()
    offres = json.loads((BOUTIQUE / "offres.json").read_text())
    s = json.loads((BOUTIQUE / "societe.prive.json").read_text())
    modeles = blocs((ICI / "mails.txt").read_text())
    index = SORTIE / "apercus" / "apercus.json"
    apercus = {a["site"]: a for a in json.loads(index.read_text())} if index.exists() else {}
    # pareil pour tout le monde ; le reste change à chaque restaurant
    fixes = {"signature": modeles["signature"], "site": SITE, "prix": f"{offres['offres']['50']['ht']} €",
             "delai": offres["delais"]["apercu"], "expediteur": s["responsable"], "societe": s["nom_legal"], "adresse": s["adresse"],
             "desinscription": f"{SITE}/desinscription", "confidentialite": f"{SITE}/confidentialite"}
    stop, bonnes = une_par_ligne("stop.txt"), une_par_ligne("adresses-bonnes.txt")
    lignes, bilan, vus = [], Counter(), set()
    for r in json.loads((SORTIE / "liste.json").read_text()):
        mail, a = r["email"].lower(), apercus.get(r["site"])
        raison = ("a dit stop" if mail in stop else "adresse pas vérifiée" if mail not in bonnes else
                  "pas d'aperçu" if not a else "adresse en double" if mail in vus else "en réserve" if len(lignes) == o.max else "")
        if raison:
            bilan[raison] += 1
            continue
        vus.add(mail)
        lignes.append({"email": mail, "nom": enseigne(r["nom"]), "ville": r["ville"], "domaine": urlparse(r["site"]).netloc.removeprefix("www."),
                       "lien": f"{SITE}/apercu/{a['code']}"})

    # Les fichiers de l'outil d'envoi : un tableau, et les textes avec {{nom}}, {{lien}}…
    envoi = SORTIE / "envoi"
    envoi.mkdir(exist_ok=True)
    variables = {c: "{{" + c + "}}" for c in ("nom", "domaine", "lien")}
    textes = [remplir(modeles[f"{quoi}, avec aperçu"], fixes | variables) for quoi in ("premier", "relance")]
    for x in lignes:               # aucun mail ne doit partir avec un trou
        for t in textes:
            fini = re.sub(r"\{\{(\w+)\}\}", lambda m: x[m[1]] or "TROU", t)
            if "{{" in fini or "TROU" in fini:
                raise SystemExit(f"mail incomplet pour {x['nom']}")
    (envoi / "avec-apercu.txt").write_text("\n\n=== RELANCE, 5 jours ouvrés après, sauf réponse ===\n\n".join(textes) + "\n")
    with (envoi / "avec-apercu.csv").open("w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, ["email", "nom", "ville", "domaine", "lien"])
        w.writeheader()
        w.writerows(lignes)
    for f in ("sans-apercu.csv", "sans-apercu.txt"):        # ancienne campagne : personne ne reçoit plus de mail sans son aperçu
        (envoi / f).unlink(missing_ok=True)
    print(len(lignes), "prêts → sortie/envoi/ | laissés de côté :", dict(bilan))


if __name__ == "__main__":
    main()
