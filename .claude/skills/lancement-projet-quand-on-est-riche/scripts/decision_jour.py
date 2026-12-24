#!/usr/bin/env python3
"""Lit les chiffres du jour et dit quoi faire : continuer, réparer, pause ou stop.

Donner les chiffres cumulés DEPUIS LA DERNIÈRE RÉPARATION du site ou de la pub.
  python3 decision_jour.py --jour 3 --depense 82 --clics 205 --paniers 6 --paiements 2 --ventes 0 --marge 45
"""
import argparse

PART_PUB = 0.7
# Repères de départ. Panier→achat 30 % = 70 % d'abandon (Baymard 2026). Le 5 % est une hypothèse.
REPERES = {"clic → panier": 0.05, "panier → paiement": 0.55, "paiement → achat": 0.55}
CAUSES = {
    "clic → panier": "page produit : promesse de la pub, photos, prix, avis, vitesse sur téléphone — ou mauvais mots-clés",
    "panier → paiement": "panier : frais ajoutés, délai flou, retours pas clairs",
    "paiement → achat": "paiement : compte obligatoire, bug, moyen de paiement absent, confiance",
}


def eur(x):
    return f"{x:.2f}".replace(".", ",") + " €"


def decide(jour, jours, depense, depense_totale, plafond, ventes, marge, deja_repare):
    """Renvoie (couleur, titre, raison)."""
    cpa_max = marge * PART_PUB
    if depense_totale >= plafond:
        return "🏁", "FIN", f"plafond de {eur(plafond)} atteint : on coupe la pub et on fait le bilan"
    if jour > jours:
        return "🏁", "FIN", f"les {jours} jours sont passés : on coupe la pub et on fait le bilan"
    cout_vente = depense / ventes if ventes else None
    rouge = ("🔴", "STOP PRODUIT", "déjà réparé une fois et ça ne suffit pas") if deja_repare else \
            ("🔴", "PAUSE", "on coupe la pub, on répare, on relance une seule fois")
    if ventes == 0:
        if depense >= 3 * cpa_max:
            return rouge[0], rouge[1], f"{eur(depense)} dépensés sans vente (limite {eur(3 * cpa_max)}) : {rouge[2]}"
        if depense >= 2 * cpa_max:
            return "🟠", "RÉPARER", f"{eur(depense)} dépensés sans vente : corriger la fuite aujourd'hui"
        return "⚪", "TROP TÔT", f"attendre au moins {eur(2 * cpa_max)} de dépense avant de juger les ventes"
    if cout_vente <= cpa_max:
        return "🟢", "CONTINUER", f"une vente coûte {eur(cout_vente)} de pub, maximum {eur(cpa_max)}"
    if cout_vente <= marge:
        return "🟠", "RÉPARER", f"une vente coûte {eur(cout_vente)} : on gagne presque rien"
    if depense >= 5 * cpa_max:  # avec des ventes, on attend plus de chiffres avant de couper
        return rouge[0], rouge[1], f"une vente coûte {eur(cout_vente)}, plus que la marge ({eur(marge)}) : {rouge[2]}"
    return "🟠", "RÉPARER", f"une vente coûte {eur(cout_vente)}, plus que la marge, mais peu de chiffres"


def fuite(clics, paniers, paiements, ventes):
    """Étape la plus en dessous de son repère, si elle a assez de passage pour être jugée."""
    etapes = [("clic → panier", paniers, clics, 100), ("panier → paiement", paiements, paniers, 10),
              ("paiement → achat", ventes, paiements, 10)]
    pires = []
    for nom, sortis, entres, mini in etapes:
        if entres >= mini:
            ratio = (sortis / entres) / REPERES[nom]
            if ratio < 1:
                pires.append((ratio, nom))
    return min(pires)[1] if pires else None


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("--jour", type=int, required=True, help="jour de pub, 1 = premier jour")
    p.add_argument("--jours", type=int, default=21)
    p.add_argument("--depense", type=float, required=True)
    p.add_argument("--depense-totale", type=float, help="depuis le jour 1 (par défaut = --depense)")
    p.add_argument("--plafond", type=float, default=630.0)
    p.add_argument("--clics", type=int, required=True)
    p.add_argument("--paniers", type=int, required=True, help="visiteurs HUMAINS qui ajoutent au panier")
    p.add_argument("--paiements", type=int, required=True, help="visiteurs HUMAINS arrivés au paiement")
    p.add_argument("--ventes", type=int, required=True)
    p.add_argument("--marge", type=float, required=True, help="marge par vente avant pub (voir budget.py)")
    p.add_argument("--deja-repare", action="store_true", help="une pause-réparation a déjà eu lieu")
    a = p.parse_args()
    if a.marge <= 0:
        p.error("marge négative ou nulle : ce produit ne doit pas avoir de pub")
    if min(a.depense, a.clics, a.paniers, a.paiements, a.ventes) < 0:
        p.error("les chiffres ne peuvent pas être négatifs")
    totale = a.depense if a.depense_totale is None else a.depense_totale
    if totale < a.depense:
        p.error("--depense-totale ne peut pas être plus petite que --depense")

    couleur, titre, raison = decide(a.jour, a.jours, a.depense, totale, a.plafond, a.ventes, a.marge, a.deja_repare)
    print(f"{couleur} **{titre}** — {raison}\n")
    print(f"Jour {a.jour}/{a.jours} · {eur(totale)} sur {eur(a.plafond)}\n")
    print("| Étape | Passent | Taux | Repère |\n|---|---|---|---|")
    for nom, sortis, entres in (("clic → panier", a.paniers, a.clics), ("panier → paiement", a.paiements, a.paniers),
                                ("paiement → achat", a.ventes, a.paiements)):
        taux = f"{100 * sortis / entres:.1f} %".replace(".", ",") if entres else "—"
        print(f"| {nom} | {sortis}/{entres} | {taux} | {REPERES[nom] * 100:.0f} % |")
    if a.ventes == 0 and a.clics < 100:
        print("\nMoins de 100 clics : on ne peut rien conclure sur les ventes.")
    elif a.ventes == 0:
        borne = f"{300 / a.clics:.1f}".replace(".", ",")  # règle de trois, 95 % de confiance
        print(f"\n0 vente sur {a.clics} clics : le vrai taux d'achat est sûrement sous {borne} %.")
    f = fuite(a.clics, a.paniers, a.paiements, a.ventes)
    print(f"\nFuite principale : **{f}** → {CAUSES[f]}" if f else
          "\nPas de fuite prouvée (ou pas assez de passage pour la voir).")


if __name__ == "__main__":
    main()
