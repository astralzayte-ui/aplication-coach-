"""Écrire les mails de chaque restaurant : python mails.py     lit mails.txt, écrit sortie/mails.csv

Rien n'est envoyé. Le nom, la société et l'adresse viennent du fichier privé du site.
"""

from __future__ import annotations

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
    court = re.sub(r"(?i)^(h[ôo]tel[ -]restaurant|restaurant pizzeria|restaurant|brasserie restaurant)\s*(-\s*)?(?=\S)", "", nom)
    court = re.sub(r"\s+-\s+.+$", "", court).strip()
    return court[:1].upper() + court[1:] if court else nom


def blocs(texte: str) -> dict[str, str]:
    morceaux = re.split(r"(?m)^== (.+?) ==$\n", texte)
    return dict(zip(morceaux[1::2], (m.strip() for m in morceaux[2::2])))


def remplir(modele: str, valeurs: dict[str, str]) -> str:
    texte = modele.replace("{signature}", valeurs["signature"])
    for cle, valeur in valeurs.items():
        texte = texte.replace("{" + cle + "}", valeur)
    if reste := re.findall(r"\{\w+\}|À REMPLIR", texte):
        raise SystemExit(f"il manque une information : {', '.join(sorted(set(reste)))}")
    return texte


def main() -> None:
    offres = json.loads((BOUTIQUE / "offres.json").read_text())
    s = json.loads((BOUTIQUE / "societe.prive.json").read_text())
    modeles = blocs((ICI / "mails.txt").read_text())
    index = SORTIE / "apercus" / "apercus.json"
    apercus = {a["site"]: a for a in json.loads(index.read_text())} if index.exists() else {}
    refus = {x.strip().lower() for x in (SORTIE / "stop.txt").read_text().splitlines()} if (SORTIE / "stop.txt").exists() else set()
    lignes, bilan = [], Counter()
    for r in json.loads((SORTIE / "liste.json").read_text()):
        if r["email"] in refus:
            bilan["a dit stop"] += 1
            continue
        a = apercus.get(r["site"])
        sorte = "avec aperçu" if a else "sans aperçu"
        valeurs = {
            "signature": modeles["signature"], "nom": enseigne(r["nom"]), "lien": f"{SITE}/apercu/{a['code']}" if a else "", "site": SITE,
            "prix": f"{offres['offres']['50']['ht']} €", "delai": offres["delais"]["apercu"], "expediteur": s["responsable"],
            "societe": s["nom_legal"], "adresse": s["adresse"], "domaine": urlparse(r["site"]).netloc.removeprefix("www."),
            "desinscription": f"{SITE}/desinscription", "confidentialite": f"{SITE}/confidentialite"}
        ligne = {"email": r["email"], "restaurant": r["nom"], "ville": r["ville"], "sorte": sorte}
        for nom, bloc in (("mail_1", f"premier, {sorte}"), ("relance", f"relance, {sorte}")):
            objet, corps = remplir(modeles[bloc], valeurs).split("\n", 1)
            ligne |= {f"{nom}_objet": objet.removeprefix("Objet : "), f"{nom}_texte": corps.strip()}
        lignes.append(ligne)
        bilan[sorte] += 1
    with (SORTIE / "mails.csv").open("w", newline="", encoding="utf-8-sig") as f:
        w = csv.DictWriter(f, list(lignes[0]))
        w.writeheader()
        w.writerows(lignes)
    print(dict(bilan), "→ sortie/mails.csv")


if __name__ == "__main__":
    main()
