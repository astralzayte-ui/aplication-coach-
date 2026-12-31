"""Préparer la campagne : python mails.py [--max 500]     lit mails.txt, écrit sortie/envoi/{avec-lien-a,avec-lien-b,sans-lien}.csv et .txt

Rien n'est envoyé. Un restaurant n'est gardé que s'il a son aperçu et une adresse vérifiée (sortie/adresses-bonnes.txt) ;
ceux de sortie/stop.txt ne reviennent jamais. Le nom, la société et l'adresse viennent du fichier privé du site.
Un restaurant sur deux reçoit l'objet B : son lien finit par ?v=b, et le compteur du site compare les deux.
Les boîtes Microsoft (sortie/mx.json : domaine → serveurs de mail) reçoivent la version sans lien. Les cartes faites
avec un outil du commerce (Canva, Word…) passent en premier : ce sont elles qui ont le plus à y gagner.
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
SITE = "https://www.lacarteneuve.com"


MICROSOFT = re.compile(r"outlook|hotmail|protection\.")
MAISON = re.compile(r"canva|word|publisher|powerpoint|excel|libreoffice|openoffice|google docs|pages|writer|scribus", re.I)
MOTS_MAX = 100      # au-delà, les mails de prospection reçoivent moins de réponses


def blocs(texte: str) -> dict[str, str]:
    morceaux = re.split(r"(?m)^== (.+?) ==$\n", texte)
    return dict(zip(morceaux[1::2], (m.strip() for m in morceaux[2::2])))


def remplir(modele: str, valeurs: dict[str, str]) -> str:
    texte = modele.replace("{signature}", valeurs["signature"]).replace("{signature_sans_lien}", valeurs["signature_sans_lien"])
    texte = re.sub(r"\{(\w+)\}", lambda m: valeurs.get(m[1], m[0]), texte)
    if reste := re.findall(r"(?<!\{)\{\w+\}(?!\})|À REMPLIR", texte):
        raise SystemExit(f"il manque une information : {', '.join(sorted(set(reste)))}")
    return texte


def objet(modele: str, version: str) -> str:
    """Garde un seul objet : « a » le premier, « b » celui de la ligne « Objet B »."""
    a, b = (re.search(rf"(?m)^{x} : (.+)$\n?", modele) for x in ("Objet", "Objet B"))
    choisi = b if version == "b" and b else a
    return f"Objet : {choisi[1]}\n" + re.sub(r"(?m)^Objet(?: B)? : .+$\n?", "", modele)


FIN_MOIS = "janvier février mars avril mai juin juillet août septembre octobre novembre décembre".split()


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
    lire = lambda f: json.loads((SORTIE / f).read_text()) if (SORTIE / f).exists() else {}      # noqa: E731
    mx, gravures = lire("mx.json"), lire("gravures/choix.json")
    # pareil pour tout le monde ; le reste change à chaque restaurant
    an, mois, jour = map(int, offres["apercus_jusquau"].split("-"))
    fixes = {"fin": f"{jour} {FIN_MOIS[mois - 1]}", "signature": modeles["signature"], "signature_sans_lien": modeles["signature sans lien"], "prix_digitale": f"{offres['offres']['digitale']['ht']} €",
             "expediteur": s["responsable"], "societe": s["nom_legal"], "adresse": s["adresse"], "desinscription": f"{SITE}/desinscription", "confidentialite": f"{SITE}/confidentialite"}
    stop, bonnes = une_par_ligne("stop.txt"), une_par_ligne("adresses-bonnes.txt")
    lignes, bilan, vus = [], Counter(), set()
    liste = json.loads((SORTIE / "liste.json").read_text())
    for r in sorted(liste, key=lambda r: not MAISON.search(r.get("outil") or "")):      # tri stable : l'ordre de la liste est gardé dans chaque groupe
        mail, a = r["email"].lower(), apercus.get(r["site"])
        g = gravures.get(urlparse(r["site"]).netloc)
        raison = ("a dit stop" if mail in stop else "adresse pas vérifiée" if mail not in bonnes else
                  "pas d'aperçu" if not a or not g else "adresse en double" if mail in vus else "en réserve" if len(lignes) == o.max else "")
        if raison:
            bilan[raison] += 1
            continue
        vus.add(mail)
        lignes.append({"email": mail, "nom": a["nom"], "ville": r["ville"], "domaine": urlparse(r["site"]).netloc.removeprefix("www."),
                       "gravure": f"{g['fr']} {g['lien']}", "lien": f"{SITE}/apercu/{a['code']}", "code": a["code"], "microsoft": bool(MICROSOFT.search(mx.get(mail.split("@")[1], "")))})

    # Les fichiers de l'outil d'envoi : un tableau, et les textes avec {{nom}}, {{lien}}…
    envoi = SORTIE / "envoi"
    envoi.mkdir(exist_ok=True)
    for x in lignes:
        x["sorte"] = "sans-lien" if x["microsoft"] else ""
    for i, x in enumerate(x for x in lignes if not x["sorte"]):      # un sur deux, dans l'ordre d'envoi : les deux groupes se valent
        x["sorte"] = "avec-lien-b" if i % 2 else "avec-lien-a"
        x["lien"] += f"?v={x['sorte'][-1]}"
    for sorte in ("avec-lien-a", "avec-lien-b", "sans-lien"):
        choisies = [x for x in lignes if x["sorte"] == sorte]
        genre = "sans lien" if sorte == "sans-lien" else "avec lien"
        colonnes = ["email", "nom", "ville", "domaine", "gravure"] + (["lien"] if genre == "avec lien" else [])
        textes = [remplir(objet(modeles[f"{quoi}, {genre}"], sorte[-1]), fixes | {c: "{{" + c + "}}" for c in colonnes}) for quoi in ("premier", "relance")]
        for x in choisies:               # aucun mail ne doit partir avec un trou, ni trop long
            for t in textes:
                fini = re.sub(r"\{\{(\w+)\}\}", lambda m: x[m[1]] or "TROU", t)      # noqa: B023
                corps = fini.split("\n", 1)[1].split(s["responsable"])[0]
                if "{{" in fini or "TROU" in fini or "Objet B" in fini:
                    raise SystemExit(f"mail incomplet pour {x['nom']}")
                if len(re.findall(r"\w[\w'’-]*", re.sub(r"https?://\S+", "", corps))) > MOTS_MAX:
                    raise SystemExit(f"mail trop long pour {x['nom']}")
                if sorte == "sans-lien" and re.search(r"https?://|www\.", fini):
                    raise SystemExit("la version sans lien contient un lien")
        (envoi / f"{sorte}.txt").write_text("\n\n=== RELANCE, 5 jours ouvrés après, sauf réponse ===\n\n".join(textes) + "\n")
        with (envoi / f"{sorte}.csv").open("w", newline="", encoding="utf-8") as f:
            w = csv.DictWriter(f, colonnes, extrasaction="ignore")
            w.writeheader()
            w.writerows(choisies)
        print(len(choisies), "restaurants →", f"sortie/envoi/{sorte}.csv")
    (envoi / "codes.txt").write_text("\n".join(x["code"] for x in lignes) + "\n")      # les aperçus à mettre en ligne (construire.mjs), boîtes Microsoft comprises
    for ancien in ("avec-apercu.csv", "avec-apercu.txt", "avec-lien.csv", "avec-lien.txt"):
        (envoi / ancien).unlink(missing_ok=True)
    print("laissés de côté :", dict(bilan))


if __name__ == "__main__":
    main()
