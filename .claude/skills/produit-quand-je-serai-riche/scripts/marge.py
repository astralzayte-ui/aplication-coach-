#!/usr/bin/env python3
"""Bénéfice net d'une vente, ou prix de vente pour un bénéfice voulu.

Bénéfice net = ce qui reste après : le produit TeemDrop, la livraison
TeemDrop, la TVA (1/6 du prix TTC, payée par TeemDrop via l'IOSS), la taxe
UE TeemDrop (3 € par catégorie et par commande) et les frais de paiement
(3 % + 0,30 €, réglage prudent). La pub n'est PAS comptée : on la compare à
part (coût d'un client).

Exemples :
  python3 marge.py --cout 23.22 --poids 985                 # prix pour 35 € net
  python3 marge.py --cout 23.22 --poids 985 --marge 40
  python3 marge.py --cout 23.22 --livraison 27.5 --prix 99.90
  python3 marge.py --cout 7.04 --poids 450 --prix 35.90 --port 8.99
"""
import argparse
import math

TAUX_USD_EUR = 0.925   # 1 $ = 0,925 €. Mettre à jour au lancement d'un projet.
FRAIS_PAIEMENT = 0.03  # Shopify Payments / PayPal, prudent
FRAIS_FIXE = 0.30      # € par commande
TAXE_UE = 3.0          # € par catégorie et par commande (TeemDrop, IOSS)
TVA = 1 / 6            # part de TVA dans un prix TTC à 20 %


def livraison_estimee(poids_kg):
    """Ordre d'idée ($) de la livraison rapide TeemDrop vers la France.

    Calé sur Ambre Noire (0,4 kg ≈ 16 $, 1,5 kg ≈ 37 $). Toujours remplacer
    par le vrai frais lu chez TeemDrop avant de fixer un prix.
    """
    return 8 + 20 * poids_kg


def poids_facture_kg(poids_g, l_mm=0, w_mm=0, h_mm=0):
    """Le plus lourd entre le poids réel et le poids volumique (L×l×h / 6000)."""
    volumique = (l_mm / 10) * (w_mm / 10) * (h_mm / 10) / 6000 if l_mm and w_mm and h_mm else 0
    return max(poids_g / 1000, volumique)


def benefice(prix, cout_usd, livraison_usd, port_client=0.0, n=1):
    """Bénéfice net (€) d'une commande de n articles au prix TTC `prix`."""
    encaisse = prix * n + port_client
    return (encaisse
            - encaisse * FRAIS_PAIEMENT - FRAIS_FIXE
            - encaisse * TVA
            - (cout_usd * n + livraison_usd) * TAUX_USD_EUR
            - TAXE_UE)


def arrondi_90(p):
    """Arrondi au-dessus, en ,90 (49,90 · 99,90)."""
    return math.floor(p) + 0.90 if p - math.floor(p) <= 0.90 else math.floor(p) + 1.90


def prix_pour_marge(cout_usd, livraison_usd, marge=35.0, port_client=0.0):
    """Prix TTC (arrondi en ,90) pour gagner au moins `marge` € sur 1 article."""
    k = 1 - FRAIS_PAIEMENT - TVA
    brut = (marge + FRAIS_FIXE + TAXE_UE + (cout_usd + livraison_usd) * TAUX_USD_EUR) / k - port_client
    return arrondi_90(brut)


def main():
    a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    a.add_argument('--cout', type=float, required=True, help='prix TeemDrop de la variante, en $')
    a.add_argument('--poids', type=float, default=0, help='poids emballé, en grammes')
    a.add_argument('--dims', default='', help='LxlxH en mm (ex. 280x240x80) pour le poids volumique')
    a.add_argument('--livraison', type=float, help='vrai frais de livraison TeemDrop en $ (sinon estimé)')
    a.add_argument('--marge', type=float, default=35, help='bénéfice net voulu en € (défaut 35)')
    a.add_argument('--prix', type=float, help='calculer le bénéfice de ce prix TTC au lieu du prix conseillé')
    a.add_argument('--port', type=float, default=0, help='frais de port payés par la cliente (défaut 0 = offerts)')
    a.add_argument('--sans-taxe-ue', action='store_true',
                   help="si le frais de livraison TeemDrop inclut déjà la taxe UE de 3 €")
    o = a.parse_args()
    if o.sans_taxe_ue:
        global TAXE_UE
        TAXE_UE = 0.0

    dims = [float(x) for x in o.dims.lower().split('x')] if o.dims else [0, 0, 0]
    kg = poids_facture_kg(o.poids, *dims)
    estime = o.livraison is None
    liv = livraison_estimee(kg) if estime else o.livraison

    print(f"Produit {o.cout:.2f} $ · livraison {liv:.2f} $" + (f" (ESTIMÉE pour {kg:.2f} kg : vérifier chez TeemDrop)" if estime else ""))
    if o.prix:
        b = benefice(o.prix, o.cout, liv, o.port)
        print(f"Prix {o.prix:.2f} € → bénéfice net {b:.2f} € par vente")
    else:
        p = prix_pour_marge(o.cout, liv, o.marge, o.port)
        print(f"Pour {o.marge:.0f} € net : prix {p:.2f} € (bénéfice réel {benefice(p, o.cout, liv, o.port):.2f} €)")


if __name__ == '__main__':
    main()
