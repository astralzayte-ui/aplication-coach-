"""Préparer les deux campagnes : python mails.py     lit mails.txt, écrit sortie/envoi/*.csv et *.txt

Rien n'est envoyé. Les adresses de sortie/stop.txt, adresses-refusees.txt et adresses-incertaines.txt sont laissées de côté. Le nom, la société et l'adresse viennent du fichier privé du site.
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
    texte = re.sub(r"\{(\w+)\}", lambda m: valeurs.get(m[1], m[0]), texte)
    if reste := re.findall(r"(?<!\{)\{\w+\}(?!\})|À REMPLIR", texte):
        raise SystemExit(f"il manque une information : {', '.join(sorted(set(reste)))}")
    return texte


def une_par_ligne(fichier: str) -> set[str]:
    f = SORTIE / fichier
    return {x.strip().lower() for x in f.read_text().splitlines() if x.strip()} if f.exists() else set()


def main() -> None:
    offres = json.loads((BOUTIQUE / "offres.json").read_text())
    s = json.loads((BOUTIQUE / "societe.prive.json").read_text())
    modeles = blocs((ICI / "mails.txt").read_text())
    index = SORTIE / "apercus" / "apercus.json"
    apercus = {a["site"]: a for a in json.loads(index.read_text())} if index.exists() else {}
    # pareil pour tout le monde ; le reste change à chaque restaurant
    fixes = {"signature": modeles["signature"], "site": SITE, "prix": f"{offres['offres']['50']['ht']} €",
             "delai": offres["delais"]["apercu"], "expediteur": s["responsable"], "societe": s["nom_legal"], "adresse": s["adresse"],
             "desinscription": f"{SITE}/desinscription", "confidentialite": f"{SITE}/confidentialite"}
    ecartees = {"a dit stop": une_par_ligne("stop.txt"), "adresse refusée": une_par_ligne("adresses-refusees.txt"),
                "adresse incertaine, en attente": une_par_ligne("adresses-incertaines.txt")}
    campagnes: dict[str, list[dict]] = {"avec aperçu": [], "sans aperçu": []}
    bilan = Counter()
    for r in json.loads((SORTIE / "liste.json").read_text()):
        if raison := next((k for k, v in ecartees.items() if r["email"].lower() in v), None):
            bilan[raison] += 1
            continue
        a = apercus.get(r["site"])
        campagnes["avec aperçu" if a else "sans aperçu"].append({
            "email": r["email"], "nom": enseigne(r["nom"]), "ville": r["ville"], "domaine": urlparse(r["site"]).netloc.removeprefix("www."),
            "lien": f"{SITE}/apercu/{a['code']}" if a else ""})

    # Les fichiers de l'outil d'envoi : un tableau par campagne, et les textes avec {{nom}}, {{lien}}…
    envoi = SORTIE / "envoi"
    envoi.mkdir(exist_ok=True)
    for sorte, lignes in campagnes.items():
        base = "avec-apercu" if sorte == "avec aperçu" else "sans-apercu"
        variables = {c: "{{" + c + "}}" for c in ("nom", "domaine", "lien")}
        textes = [remplir(modeles[f"{quoi}, {sorte}"], fixes | variables) for quoi in ("premier", "relance")]
        (envoi / f"{base}.txt").write_text("\n\n=== RELANCE, 5 jours ouvrés après, sauf réponse ===\n\n".join(textes) + "\n")
        for x in lignes:           # aucun mail ne doit partir avec un trou
            for t in textes:
                fini = re.sub(r"\{\{(\w+)\}\}", lambda m: x[m[1]] or "TROU", t)
                if "{{" in fini or "TROU" in fini:
                    raise SystemExit(f"mail incomplet pour {x['nom']}")
        with (envoi / f"{base}.csv").open("w", newline="", encoding="utf-8") as f:
            w = csv.DictWriter(f, ["email", "nom", "ville", "domaine", "lien"])
            w.writeheader()
            w.writerows(lignes)
        bilan[sorte] = len(lignes)
    print(dict(bilan), "→ sortie/envoi/")


if __name__ == "__main__":
    main()
