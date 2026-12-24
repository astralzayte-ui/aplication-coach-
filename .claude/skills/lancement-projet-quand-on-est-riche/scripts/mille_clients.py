#!/usr/bin/env python3
"""Simulation de 1000 clients : classe les blocages du site et compare les passages.

  python3 mille_clients.py modele > passage1.json          # liste à remplir en visitant le vrai site
  python3 mille_clients.py test passage1.json
  python3 mille_clients.py test passage2.json --avant passage1.json

C'est une note de blocage, PAS une prévision de ventes. Les 1000 clients sont les mêmes
à chaque passage : si la note bouge, c'est le site qui a changé, pas le hasard.
"""
import argparse
import json
import random
import sys

NB, GRAINE, PART_MOBILE = 1000, 2026, 0.75  # 75 % mobile : ordre de grandeur Google Shopping (smec, 12/2026)
B = "Baymard 2026"
H = "hypothèse"
ETATS = ("ok", "partiel", "ko", "non_verifie")

# id, étape, ce qui doit être vrai, poids (part des clients que ça bloque), source du poids
POINTS = [
    ("promesse", "Arrivée", "La page montre le même produit, le même prix et la même promesse que la pub", 0.30, H),
    ("vitesse", "Arrivée", "Page affichée en moins de 2,5 s sur téléphone", 0.15, H),
    ("premier_ecran", "Arrivée", "Photo, nom, prix, délai et bouton d'achat visibles sans descendre", 0.15, H),
    ("cookies", "Arrivée", "Le bandeau cookies ne cache pas le bouton d'achat", 0.05, H),
    ("prix_marche", "Produit", "Prix défendable face au même produit sur Google Shopping et Amazon", 0.30, H),
    ("photos", "Produit", "Au moins 5 vraies photos : usage, taille réelle, détail", 0.15, H),
    ("benefice", "Produit", "On comprend en 5 secondes à quoi ça sert et pourquoi celui-là", 0.15, H),
    ("preuves", "Produit", "Vrais avis, ou preuves honnêtes si la boutique est neuve", 0.15, H),
    ("questions", "Produit", "Taille, matière, compatibilité, entretien : réponses sur la page", 0.05, H),
    ("frais", "Panier", "Aucun frais surprise : livraison annoncée dès la page produit", 0.40, B),
    ("delai", "Panier", "Date de livraison claire et courte", 0.20, B),
    ("retours", "Panier", "Retours simples, expliqués en une phrase", 0.13, B),
    ("total", "Panier", "Total complet visible avant de payer", 0.12, B),
    ("confiance", "Paiement", "Le client ose mettre sa carte : adresse, contact, logos, site propre", 0.19, B),
    ("compte", "Paiement", "Achat possible sans créer de compte", 0.18, B),
    ("formulaire", "Paiement", "Paiement court, sans champ inutile", 0.17, B),
    ("bugs", "Paiement", "Aucun bug ni bouton mort, sur téléphone et ordinateur", 0.17, B),
    ("carte", "Paiement", "Si la carte est refusée, message clair et autre moyen proposé", 0.10, B),
    ("moyens", "Paiement", "Carte, PayPal, Apple Pay et Google Pay", 0.09, B),
]
# Un seul « pas ok » ici et on ne lance pas la pub.
OBLIGATOIRES = [
    ("commande_test", "Vraie commande passée, payée puis remboursée"),
    ("suivi_achat", "L'achat test est remonté dans Google Ads avec le bon montant"),
    ("legal", "Mentions légales, CGV, confidentialité, retours, médiateur, cookies"),
    ("retractation", "Bouton de rétractation en ligne qui marche"),
    ("identite", "Vraie adresse, même identité sur le site, Merchant Center et Google Ads"),
    ("honnetete", "Zéro faux avis, faux stock, faux compte à rebours, faux prix barré"),
    ("contenu_a_nous", "Aucun texte, photo ou visuel repris d'un concurrent"),
]


def modele():
    vide = {"etat": "non_verifie", "preuve": ""}
    return {
        "url": "", "date": "", "passage": 1,
        "changements": [{"type": "ajouté | amélioré | retiré", "quoi": "", "pourquoi": ""}],
        "points": {i: {**vide, "appareil": "tous", "attendu": txt} for i, _, txt, _, _ in POINTS},
        "obligatoires": {i: {**vide, "attendu": txt} for i, txt in OBLIGATOIRES},
    }


def lire(chemin):
    try:
        with open(chemin, encoding="utf-8") as f:
            data = json.load(f)
    except (OSError, json.JSONDecodeError) as e:
        sys.exit(f"Impossible de lire {chemin} : {e}")
    for bloc, connus in (("points", {p[0] for p in POINTS}), ("obligatoires", {o[0] for o in OBLIGATOIRES})):
        for cle, v in data.get(bloc, {}).items():
            if cle not in connus:
                sys.exit(f"{chemin} : point inconnu « {cle} »")
            if v.get("etat") not in ETATS:
                sys.exit(f"{chemin} : état « {v.get('etat')} » invalide pour {cle} (choix : {', '.join(ETATS)})")
            if v.get("appareil", "tous") not in ("tous", "mobile", "ordinateur"):
                sys.exit(f"{chemin} : appareil invalide pour {cle}")
    return data


def etat(data, bloc, cle):
    """Un « ok » sans preuve compte comme non vérifié : on ne coche pas de mémoire."""
    v = data.get(bloc, {}).get(cle, {})
    e = v.get("etat", "non_verifie")
    return "non_verifie" if e in ("ok", "partiel") and not v.get("preuve", "").strip() else e


def simuler(data, repare=()):
    """Renvoie (clients sans blocage, pertes par étape). `repare` = points supposés corrigés."""
    rng = random.Random(GRAINE)
    libres, pertes = 0, {}
    for _ in range(NB):
        mobile = rng.random() < PART_MOBILE
        tirages = [rng.random() for _ in POINTS]  # toujours tirés : mêmes clients à chaque passage
        for (cle, etape, _txt, poids, _src), u in zip(POINTS, tirages):
            e = "ok" if cle in repare else etat(data, "points", cle)
            ou = data.get("points", {}).get(cle, {}).get("appareil", "tous")
            concerne = e == "non_verifie" or ou == "tous" or (ou == "mobile") == mobile
            seuil = {"ok": 0, "partiel": poids / 2}.get(e, poids)
            if concerne and u < seuil:
                pertes[etape] = pertes.get(etape, 0) + 1
                break
        else:
            libres += 1
    return libres, pertes


def rapport(data, avant=None):
    libres, pertes = simuler(data)
    print(f"# Passage {data.get('passage', '?')} — {data.get('url') or 'site non précisé'}\n")
    print(f"**{libres} clients sur {NB} passent sans blocage.**")
    if avant:
        l0, _ = simuler(avant)
        print(f"Passage d'avant : {l0}. Différence : **{libres - l0:+d}**.")
    print("\n| Étape | Clients bloqués |\n|---|---|")
    for et in dict.fromkeys(p[1] for p in POINTS):
        print(f"| {et} | {pertes.get(et, 0)} |")

    a_faire = []
    for cle, _et, txt, _poids, src in POINTS:
        e = etat(data, "points", cle)
        if e != "ok":
            gain = simuler(data, repare=(cle,))[0] - libres
            a_faire.append((gain, cle, e, txt, src))
    a_faire.sort(key=lambda x: (-x[0], x[1]))
    if a_faire:
        print("\n## À corriger, dans cet ordre\n\n| # | Il faut que… | État | Clients gagnés si corrigé seul | Source |\n|---|---|---|---|---|")
        for n, (gain, _c, e, txt, src) in enumerate(a_faire, 1):
            print(f"| {n} | {txt} | {e.replace('_', ' ')} | +{gain} | {src} |")

    manquants = [(txt, etat(data, "obligatoires", c)) for c, txt in OBLIGATOIRES if etat(data, "obligatoires", c) != "ok"]
    if manquants:
        print("\n## Obligatoire, pas encore bon\n")
        for txt, e in manquants:
            print(f"- ❌ {txt} ({e.replace('_', ' ')})")

    if avant:
        lignes = []
        for bloc, liste in (("points", [(p[0], p[2]) for p in POINTS]), ("obligatoires", OBLIGATOIRES)):
            for cle, txt in liste:
                e0, e1 = etat(avant, bloc, cle), etat(data, bloc, cle)
                if e0 != e1:
                    rang = {"ok": 2, "partiel": 1}
                    signe = "✅" if rang.get(e1, 0) > rang.get(e0, 0) else "⚠️"
                    lignes.append(f"- {signe} {txt} : {e0.replace('_', ' ')} → {e1.replace('_', ' ')}")
        print("\n## Ce qui a changé depuis le passage d'avant\n")
        print("\n".join(lignes) if lignes else "- Rien.")
    faits = [c for c in data.get("changements", []) if c.get("quoi")]
    if faits:
        print("\n## Ajouté, amélioré, retiré\n\n| Type | Quoi | Pourquoi |\n|---|---|---|")
        for c in faits:
            print(f"| {c.get('type', '')} | {c['quoi']} | {c.get('pourquoi', '')} |")

    graves = [a for a in a_faire if a[2] in ("ko", "non_verifie")]
    print("\n## Verdict\n")
    if manquants:
        print("🔴 **ON NE LANCE PAS** : il manque de l'obligatoire.")
    elif graves:
        print(f"🟠 **PAS ENCORE** : {len(graves)} point(s) cassé(s) ou non vérifié(s).")
    elif a_faire:
        print(f"🟢 **PRÊT**, avec {len(a_faire)} point(s) encore améliorable(s).")
    else:
        print("🟢 **PRÊT**.")
    print("\n_Note de blocage, pas une prévision de ventes : seuls de vrais visiteurs diront combien achètent._")


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sp = p.add_subparsers(dest="cmd", required=True)
    sp.add_parser("modele", help="affiche la liste à remplir")
    t = sp.add_parser("test", help="simule les 1000 clients")
    t.add_argument("fichier")
    t.add_argument("--avant", help="fichier du passage précédent")
    a = p.parse_args()
    if a.cmd == "modele":
        print(json.dumps(modele(), ensure_ascii=False, indent=2))
    else:
        rapport(lire(a.fichier), lire(a.avant) if a.avant else None)


if __name__ == "__main__":
    main()
