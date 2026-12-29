# Phase F — Google Ads (la toute dernière étape)

But : payer des clics seulement quand le site est 🟢, tester vite, garder ce
qui vend. Tout se fait par l'API Google Ads via Zapier (outil
`google_ads_make_api_mutating_request`). Skill `google-ads` pour aller plus
loin.

---

## Avant le premier euro

- [ ] Audit du site 🟢 (phase D).
- [ ] Merchant Center : 0 produit refusé, délais = ceux du site, photos
      ≥ 500 px, option Taille sur chaque vêtement, page « Qui sommes-nous ».
- [ ] Vérification de l'identité (Merchant) et de l'annonceur (Ads) finies.
- [ ] Conversion « Achat » branchée (appli Google & YouTube de Shopify) et
      testée par la commande test.
- [ ] Carte ou prépaiement en place ; il sait que Google peut dépenser
      **jusqu'à 2× le budget** certains jours.
- [ ] Son oui sur : produits testés, budget par jour, durée, total.

## Les réglages de la campagne

| Réglage | Valeur |
|---|---|
| Type | Shopping standard, réseau de recherche Google seulement |
| Enchère | maximiser les clics, plafond 0,50-0,60 € par clic |
| Zone | **le pays choisi, en entier** (codes dans `pays.md` ; France = 2250), présence |
| Horaires | **11 h – minuit, tous les jours** |
| Budget | **test : 70 € par semaine** = 10 €/jour (Google peut aller jusqu'à 20 € certains jours : le dire) |
| Durée | **test : 2 semaines** = 2 cycles de 7 jours pleins ; fin d'un cycle = départ + 6 jours, 23:59 heure du pays |
| Produits | ciblés par **identifiant produit** (item_id), tout le reste exclu |
| Textes automatiques / extension d'URL | désactivés : le clic va sur la fiche |

**Quels produits ?**
- Catalogue : **6 produits** parmi les 100-200 : les plus recherchés
  (phase A) avec la meilleure marge, photos parfaites. Après le test on en
  garde 1 ou 2, on remplace les autres, on booste le gagnant.
- Produit unique : ce produit, toutes ses variantes.

**Mots exclus dès la création** (puis complétés chaque jour) :
- Marques et grandes enseignes du secteur (pour la mode : zara, h&m, hm,
  mango, shein, temu, bershka, pull and bear, stradivarius, primark, kiabi,
  gemo, cache cache, camaïeu, decathlon, intersport, amazon, amazone,
  aliexpress, vinted, leboncoin ; pour un objet : les marques du produit).
- Hors cible : homme, enfant(s), fille(s), ado, bébé, garçon, gratuit,
  occasion, location, notice, réparation, pièce(s), tuto, comment.
- Langues étrangères vues dans les recherches (mots espagnols, portugais).
- Tout dans la **langue du pays** choisi (pour la France, en français).

## Chaque jour (3 lignes pour lui)

Requêtes (POST `.../customers/<id>/googleAds:search`) :

```
SELECT segments.product_item_id, segments.product_title, metrics.impressions,
       metrics.clicks, metrics.cost_micros, metrics.conversions
FROM shopping_performance_view
WHERE campaign.id = <id> AND segments.date DURING TODAY
ORDER BY metrics.clicks DESC

SELECT search_term_view.search_term, metrics.clicks, metrics.cost_micros
FROM search_term_view WHERE campaign.id = <id> AND segments.date DURING YESTERDAY
ORDER BY metrics.clicks DESC LIMIT 50
```

Message : « Hier : X clics, Y €, Z ventes. Top : produit A (n clics). »
Puis tu bloques tout de suite les nouvelles recherches inutiles.
Vérifie aussi ce qui reste sur le compte (`account_budget`) : préviens-le
quand il reste moins de 2 jours de budget.

## Les décisions (fin des 7 jours, ou plus tôt si évident)

| Ce qu'on voit | Ce qu'on fait |
|---|---|
| Des ventes, coût d'une vente < bénéfice | on garde, budget +20 % par étape |
| Beaucoup de clics, 0 vente | on revoit la fiche (prix total, délai, photos) avant de remettre de l'argent |
| Presque pas d'affichages | on remplace le produit |
| Coût d'une vente > bénéfice | on coupe ce produit |
| **2 semaines de test, 0 vente** | **on arrête ce produit et on en lance un autre** (retour phase A) |

Règles :
- Ne jamais changer plus de 1 ou 2 produits d'un coup (la campagne
  réapprend).
- Toute pause repousse la date de fin d'autant de jours ; on le lui dit.
- Mettre en **pause**, jamais supprimer : la mémoire de la campagne reste.
- Ne jamais promettre une date de rentabilité.
