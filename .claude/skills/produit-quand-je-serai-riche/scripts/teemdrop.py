#!/usr/bin/env python3
"""Catalogue public TeemDrop : chercher, lire un produit, classer par marge.

Pas de compte nécessaire. Le catalogue est en anglais : chercher en anglais
(« espresso machine », pas « machine à café »).

  python3 teemdrop.py chercher "espresso machine" [--pages 2]
  python3 teemdrop.py produit 2129036150072020992
  python3 teemdrop.py candidats "espresso machine" [--marge 35] [--max 15]

`candidats` lit chaque fiche (prix, poids, dimensions) et donne le prix de
vente qu'il faut pour le bénéfice voulu (voir marge.py). La livraison est
ESTIMÉE : lire le vrai frais chez TeemDrop pour les 3 finalistes.
"""
import argparse
import json
import os
import subprocess
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from marge import benefice, livraison_estimee, poids_facture_kg, prix_pour_marge  # noqa: E402

RECHERCHE = 'https://teemdrop.com/gateway/product/productSeach/searchProduct'
FICHE = 'https://seller.teemdrop.com/gateway/product/productSeach/getProductDetail'


def _post(url, corps):
    r = subprocess.run(
        ['curl', '-s', '-m', '40', '-X', 'POST', url,
         '-H', 'content-type: application/json', '-H', 'accept: application/json',
         '--data-raw', json.dumps(corps)],
        capture_output=True, text=True)
    try:
        return json.loads(r.stdout or '{}')
    except json.JSONDecodeError:
        return {}


def chercher(mot, pages=1, taille=50):
    """Liste de produits {id, spu, nameEn, productPrice, image}."""
    out = []
    for p in range(1, pages + 1):
        d = _post(RECHERCHE, {'pageNum': p, 'pageSize': taille, 'searchKeyword': mot})
        lot = ((d.get('data') or {}).get('data')) or []
        out += lot
        if len(lot) < taille:
            break
    return out


def produit(pid):
    """Fiche complète (variantList avec sku, variantPrice, packWeight, dimensions)."""
    return (_post(FICHE, {'id': str(pid)}).get('data')) or {}


def resume(fiche, marge=35.0):
    """Le pire cas des variantes : la plus chère et la plus lourde."""
    vs = fiche.get('variantList') or []
    if not vs:
        return None
    cout = max(float(v.get('variantPrice') or 0) for v in vs)
    kg = max(poids_facture_kg(float(v.get('packWeight') or v.get('weight') or 0),
                              float(v.get('length') or 0), float(v.get('width') or 0),
                              float(v.get('height') or 0)) for v in vs)
    liv = livraison_estimee(kg)
    prix = prix_pour_marge(cout, liv, marge)
    return {
        'id': fiche.get('id'), 'spu': fiche.get('spu'), 'nom': (fiche.get('nameEn') or '').strip(),
        'variantes': len(vs), 'cout_usd': cout, 'kg': round(kg, 2), 'livraison_estimee_usd': round(liv, 2),
        'prix_conseille': prix, 'benefice': round(benefice(prix, cout, liv), 2),
        'photo': fiche.get('image'),
    }


def main():
    a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    s = a.add_subparsers(dest='cmd', required=True)
    c = s.add_parser('chercher'); c.add_argument('mot'); c.add_argument('--pages', type=int, default=1)
    f = s.add_parser('produit'); f.add_argument('id')
    k = s.add_parser('candidats'); k.add_argument('mot'); k.add_argument('--marge', type=float, default=35)
    k.add_argument('--max', type=int, default=15); k.add_argument('--pages', type=int, default=1)
    for x in (c, f, k):
        x.add_argument('--json', action='store_true')
    o = a.parse_args()

    if o.cmd == 'chercher':
        r = chercher(o.mot, o.pages)
        if o.json:
            print(json.dumps(r, ensure_ascii=False)); return
        print(f"{len(r)} produits pour « {o.mot} »")
        for x in r:
            print(f"{x.get('spu')} | {x.get('productPrice')} $ | {(x.get('nameEn') or '')[:70]} | id {x.get('id')}")
    elif o.cmd == 'produit':
        print(json.dumps(produit(o.id), ensure_ascii=False, indent=1 if not o.json else None))
    else:
        lignes = []
        for x in chercher(o.mot, o.pages)[:o.max]:
            r = resume(produit(x['id']), o.marge)
            if r:
                lignes.append(r)
        lignes.sort(key=lambda r: r['prix_conseille'])
        if o.json:
            print(json.dumps(lignes, ensure_ascii=False)); return
        print(f"Prix pour {o.marge:.0f} € net (livraison ESTIMÉE, à vérifier chez TeemDrop) :")
        for r in lignes:
            print(f"{r['prix_conseille']:7.2f} € | coût {r['cout_usd']:6.2f} $ + liv ~{r['livraison_estimee_usd']:5.2f} $ "
                  f"({r['kg']} kg) | {r['spu']} | {r['nom'][:60]} | id {r['id']}")


if __name__ == '__main__':
    main()
