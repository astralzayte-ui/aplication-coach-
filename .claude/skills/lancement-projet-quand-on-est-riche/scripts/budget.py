#!/usr/bin/env python3
"""Prix total du projet + est-ce que le produit peut payer sa pub.

Exemples :
  python3 budget.py
  python3 budget.py --prix 79 --cout 18 --livraison 5 --cpc 0.40
  python3 budget.py --jours 14 --pub-jour 25 --abo "Shopify=36" --abo "Metricool=20"
"""
import argparse
import math

# Prix relevés le 24/12/2026, hors taxe, au mois. À revérifier avant chaque lancement.
ABOS = {"Higgsfield (1000 crédits)": 37.0, "Shopify Basic": 36.0, "Metricool Starter": 20.0}
UNIQUES = {"Nom de domaine": 15.0, "Échantillon": 30.0}
PART_PUB = 0.7  # on laisse au plus 70 % de la marge à la pub


def paires(valeurs, defaut):
    if not valeurs:
        return dict(defaut)
    out = {}
    for v in valeurs:
        nom, sep, montant = v.rpartition("=")
        if not sep or not nom:
            raise SystemExit(f"Format attendu NOM=MONTANT, reçu : {v}")
        out[nom.strip()] = float(montant.replace(",", "."))
    return out


def eur(x):
    x = round(x, 2) + 0.0
    return (f"{x:.0f}" if x == int(x) else f"{x:.2f}".replace(".", ",")) + " €"


def pct(x):
    return f"{x * 100:.1f}".replace(".", ",") + " %"


def marge_par_vente(prix, cout, livraison=0.0, douane=0.0, tva=0.0, frais_pct=1.5, frais_fixe=0.25, retours_pct=5.0):
    """Ce qui reste sur une vente AVANT la pub. Tous les coûts sont saisis par commande."""
    return (prix / (1 + tva / 100) - cout - livraison - douane
            - prix * frais_pct / 100 - frais_fixe - prix * retours_pct / 100)


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("--jours", type=int, default=21)
    p.add_argument("--pub-jour", type=float, default=30.0)
    p.add_argument("--abo", action="append", metavar="NOM=MONTANT", help="remplace la liste par défaut")
    p.add_argument("--unique", action="append", metavar="NOM=MONTANT", help="frais payés une seule fois")
    p.add_argument("--prix", type=float, help="prix de vente payé par le client")
    p.add_argument("--cout", type=float, help="prix d'achat du produit")
    p.add_argument("--livraison", type=float, default=0.0, help="livraison payée par nous, par commande")
    p.add_argument("--douane", type=float, default=0.0, help="droits et taxes par commande")
    p.add_argument("--tva", type=float, default=0.0, help="TVA à reverser sur la vente, en %% (20 si assujetti)")
    p.add_argument("--retours", type=float, default=5.0, help="réserve retours et casse, en %% du prix (hypothèse)")
    p.add_argument("--cpc", type=float, default=0.40, help="prix d'un clic, à remplacer par le vrai (Keyword Planner)")
    a = p.parse_args()
    if a.jours <= 0 or a.pub_jour <= 0 or a.cpc <= 0:
        p.error("--jours, --pub-jour et --cpc doivent être positifs")
    if (a.prix is None) != (a.cout is None):
        p.error("il faut --prix ET --cout")

    abos, uniques = paires(a.abo, ABOS), paires(a.unique, UNIQUES)
    pub = a.jours * a.pub_jour
    total_mois, total_unique = pub + sum(abos.values()), sum(uniques.values())
    total = total_mois + total_unique

    print("## Prix du projet (hors taxe)\n\n| Quoi | Prix |\n|---|---|")
    print(f"| Pub : {a.jours} jours × {eur(a.pub_jour)} | {eur(pub)} |")
    for nom, m in {**abos, **uniques}.items():
        print(f"| {nom} | {eur(m)} |")
    print(f"| **TOTAL** | **{eur(total)}** |")

    if a.prix is None:
        return

    marge = marge_par_vente(a.prix, a.cout, a.livraison, a.douane, a.tva, retours_pct=a.retours)
    print(f"\n## Est-ce que le produit peut payer sa pub ?\n\n- Marge par vente avant pub : **{eur(marge)}**")
    if marge <= 0:
        print("\n🔴 **NON** : on perd de l'argent à chaque vente, même sans pub.")
        return

    clics = pub / a.cpc
    besoin = total / (marge * clics)
    print(f"- Pub maximum par vente : **{eur(marge * PART_PUB)}** (70 % de la marge)")
    print(f"- {eur(pub)} de pub à {eur(a.cpc)} le clic = environ **{clics:.0f} visiteurs**")
    print(f"- Ventes pour tout rembourser : **{math.ceil(total / marge)}**, soit {pct(besoin)} des visiteurs\n")
    print("| Visiteurs qui achètent | Ventes | Résultat |\n|---|---|---|")
    for taux in (0.005, 0.01, 0.015, 0.02):
        ventes = math.floor(clics * taux)
        print(f"| {pct(taux)} | {ventes} | {ventes * marge - total:+.0f} € |")

    if besoin <= 0.01:
        print("\n🟢 **JOUABLE** : il suffit de 1 visiteur sur 100 (ou moins) qui achète.")
    elif besoin <= 0.02:
        print("\n🟠 **SERRÉ** : il faut un très bon site. Cherche plus de marge ou un clic moins cher.")
    else:
        print("\n🔴 **NON** : trop de ventes à faire pour ce budget. Change de produit ou de prix.")
    print("\n_Calcul, pas une promesse : le vrai taux d'achat se mesure, il ne se devine pas._")


if __name__ == "__main__":
    main()
