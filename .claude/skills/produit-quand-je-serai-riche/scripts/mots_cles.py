#!/usr/bin/env python3
"""Trie la réponse du Planificateur de mots-clés Google (generateKeywordIdeas).

Enregistre la réponse JSON de l'appel (telle que Zapier la renvoie, ou juste
son « body ») dans un fichier, puis :

  python3 mots_cles.py reponse.json [--exclure "delonghi,nespresso"] [--min 1000]

Pour chaque mot : recherches par mois (moyenne 12 mois), tendance (3 derniers
mois contre les 9 d'avant), mois du pic, concurrence, prix du clic (bas-haut)
et coût estimé d'un client (prix du clic bas ÷ 1 % d'achat, puis haut).
"""
import argparse
import json

MOIS = {'JANUARY': 'janv', 'FEBRUARY': 'févr', 'MARCH': 'mars', 'APRIL': 'avr', 'MAY': 'mai',
        'JUNE': 'juin', 'JULY': 'juil', 'AUGUST': 'août', 'SEPTEMBER': 'sept', 'OCTOBER': 'oct',
        'NOVEMBER': 'nov', 'DECEMBER': 'déc'}


def idees(obj):
    """Trouve la liste des idées (éléments avec keywordIdeaMetrics), où qu'elle soit."""
    if isinstance(obj, dict):
        if isinstance(obj.get('results'), list) and obj['results'] and 'keywordIdeaMetrics' in obj['results'][0]:
            return obj['results']
        for v in obj.values():
            r = idees(v)
            if r:
                return r
    elif isinstance(obj, list):
        for v in obj:
            r = idees(v)
            if r:
                return r
    return []


def main():
    a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    a.add_argument('fichier')
    a.add_argument('--exclure', default='', help='mots à écarter (marques…), séparés par des virgules')
    a.add_argument('--min', type=int, default=0, help='recherches par mois minimum')
    a.add_argument('--achat', type=float, default=0.01, help="part des clics qui achètent (défaut 1 %%)")
    o = a.parse_args()

    exclus = [x.strip().lower() for x in o.exclure.split(',') if x.strip()]
    lignes = []
    for i in idees(json.load(open(o.fichier))):
        mot = i.get('text', '')
        if any(e in mot.lower() for e in exclus):
            continue
        m = i.get('keywordIdeaMetrics') or {}
        vols = [(v.get('month'), int(v.get('monthlySearches') or 0)) for v in m.get('monthlySearchVolumes') or []]
        moy = int(m.get('avgMonthlySearches') or 0)
        if moy < o.min:
            continue
        tend = 0
        if len(vols) >= 12:
            avant = sum(v for _, v in vols[:9]) / 9 or 1
            tend = round((sum(v for _, v in vols[9:]) / 3 / avant - 1) * 100)
        pic = MOIS.get(max(vols, key=lambda x: x[1])[0], '?') if vols else '?'
        bas = int(m.get('lowTopOfPageBidMicros') or 0) / 1e6
        haut = int(m.get('highTopOfPageBidMicros') or 0) / 1e6
        lignes.append((moy, mot, tend, pic, m.get('competition', '?'), bas, haut))

    lignes.sort(reverse=True)
    print(f"{'recherches/mois':>15} | {'tendance':>8} | pic   | concurrence | clic (€)    | coût d'un client (€) | mot")
    for moy, mot, tend, pic, conc, bas, haut in lignes:
        print(f"{moy:>15,} | {tend:>+7}% | {pic:<5} | {conc:<11} | {bas:4.2f}-{haut:4.2f} | "
              f"{bas / o.achat:6.0f} à {haut / o.achat:4.0f}        | {mot}".replace(',', ' '))


if __name__ == '__main__':
    main()
