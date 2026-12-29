#!/usr/bin/env python3
"""Bénéfice net d'une vente, ou prix de vente pour un bénéfice voulu.

Bénéfice net = ce qui reste après : le produit (prix fournisseur), la
livraison fournisseur, la taxe du pays de vente (TVA incluse dans le prix en
Europe et au Royaume-Uni ; aux USA et au Canada la taxe s'ajoute au paiement,
donc 0 ici), la taxe fixe du fournisseur (TeemDrop UE : 3 € par catégorie et
par commande) et les frais de paiement (3 % + 0,30, réglage prudent).
La pub n'est PAS comptée : on la compare à part (coût d'un client).
Montants fournisseur en $ ; résultat dans la monnaie du pays (--pays).

Exemples :
  python3 marge.py --cout 23.22 --poids 985                 # prix pour 35 € net
  python3 marge.py --cout 23.22 --poids 985 --marge 40
  python3 marge.py --cout 23.22 --livraison 27.5 --prix 99.90
  python3 marge.py --cout 7.04 --poids 450 --prix 35.90 --port 8.99
  python3 marge.py --pays US --cout 12 --livraison 9 --marge 40   # vente aux USA, en $
  python3 marge.py --pays UK --cout 12 --livraison 11 --taxe-fixe 0
"""
import argparse
import math

TAUX_USD_EUR = 0.925   # 1 $ = 0,925 €. Mettre à jour au lancement d'un projet.
FRAIS_PAIEMENT = 0.03  # Shopify Payments / PayPal, prudent
FRAIS_FIXE = 0.30      # € par commande
TAXE_UE = 3.0          # € par catégorie et par commande (TeemDrop, IOSS)
TVA = 1 / 6            # part de TVA dans un prix TTC à 20 %
MONNAIE = '€'

# pays : (part de taxe dans le prix affiché, taxe fixe fournisseur, 1 $ = x, monnaie)
# Taux de change à remettre à jour au lancement. Taxe : à confirmer par un comptable.
PAYS = {
    'FR': (1 / 6, 3.0, 0.925, '€'),
    'BE': (21 / 121, 3.0, 0.925, '€'),
    'DE': (19 / 119, 3.0, 0.925, '€'),
    'ES': (21 / 121, 3.0, 0.925, '€'),
    'IT': (22 / 122, 3.0, 0.925, '€'),
    'NL': (21 / 121, 3.0, 0.925, '€'),
    'UK': (1 / 6, 0.0, 0.79, '£'),
    'US': (0.0, 0.0, 1.0, '$'),
    'CA': (0.0, 0.0, 1.37, 'CA$'),
}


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
    a.add_argument('--pays', default='FR', choices=sorted(PAYS), help='pays de vente (défaut FR)')
    a.add_argument('--taxe-fixe', type=float, help='taxe fixe du fournisseur par commande (défaut selon le pays)')
    a.add_argument('--cout', type=float, required=True, help='prix fournisseur de la variante, en $')
    a.add_argument('--poids', type=float, default=0, help='poids emballé, en grammes')
    a.add_argument('--dims', default='', help='LxlxH en mm (ex. 280x240x80) pour le poids volumique')
    a.add_argument('--livraison', type=float, help='vrai frais de livraison du fournisseur en $ (sinon estimé)')
    a.add_argument('--marge', type=float, default=35, help='bénéfice net voulu en € (défaut 35)')
    a.add_argument('--prix', type=float, help='calculer le bénéfice de ce prix TTC au lieu du prix conseillé')
    a.add_argument('--port', type=float, default=0, help='frais de port payés par la cliente (défaut 0 = offerts)')
    a.add_argument('--sans-taxe-ue', action='store_true',
                   help="si le frais de livraison TeemDrop inclut déjà la taxe UE de 3 €")
    o = a.parse_args()
    global TVA, TAXE_UE, TAUX_USD_EUR, MONNAIE
    TVA, TAXE_UE, TAUX_USD_EUR, MONNAIE = PAYS[o.pays]
    if o.taxe_fixe is not None:
        TAXE_UE = o.taxe_fixe
    if o.sans_taxe_ue:
        TAXE_UE = 0.0

    dims = [float(x) for x in o.dims.lower().split('x')] if o.dims else [0, 0, 0]
    kg = poids_facture_kg(o.poids, *dims)
    estime = o.livraison is None
    liv = livraison_estimee(kg) if estime else o.livraison

    print(f"Produit {o.cout:.2f} $ · livraison {liv:.2f} $" + (f" (ESTIMÉE pour {kg:.2f} kg : lire le vrai frais chez le fournisseur)" if estime else ""))
    if o.prix:
        b = benefice(o.prix, o.cout, liv, o.port)
        print(f"[{o.pays}] Prix {o.prix:.2f} {MONNAIE} → bénéfice net {b:.2f} {MONNAIE} par vente")
    else:
        p = prix_pour_marge(o.cout, liv, o.marge, o.port)
        print(f"[{o.pays}] Pour {o.marge:.0f} {MONNAIE} net : prix {p:.2f} {MONNAIE} (bénéfice réel {benefice(p, o.cout, liv, o.port):.2f} {MONNAIE})")


if __name__ == '__main__':
    main()
