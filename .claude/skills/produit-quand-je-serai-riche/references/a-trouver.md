# Phase A — Trouver le produit

But : 3 produits que les gens tapent beaucoup sur Google, qui existent chez
TeemDrop, et qui laissent 30 à 40 € net par vente. Il en choisit un.

---

## 1. Ce que les gens tapent — Planificateur de mots-clés (gratuit)

C'est l'outil officiel de Google : **vrais volumes de recherche** en France,
mois par mois, plus le prix du clic. Testé le 24/12/2026 : « machine à café »
= 110 000 recherches/mois (201 000 en novembre).

Appel (Zapier, Google Ads, outil `google_ads_make_api_mutating_request`,
méthode POST — l'appel ne modifie rien) :

```
URL  : https://googleads.googleapis.com/v24/customers/1321171397:generateKeywordIdeas
Corps :
{"language":"languageConstants/1002",            ← français
 "geoTargetConstants":["geoTargetConstants/2250"], ← France
 "keywordPlanNetwork":"GOOGLE_SEARCH",
 "keywordSeed":{"keywords":["idée 1","idée 2","idée 3"]},  ← jusqu'à 10 idées
 "pageSize":100}
```

Enregistre la réponse dans `projets/<nom>/mots-cles-<date>.json`, puis :

```
python3 scripts/mots_cles.py projets/<nom>/mots-cles-<date>.json --exclure "marque1,marque2" --min 3000
```

**Les idées de départ :**
- Il donne une idée (« machine à café ») → part de là + 9 variantes.
- Il ne donne rien → fais 3 à 5 appels sur des familles de produits chers
  et légers que TeemDrop vend : cuisine, maison, rangement, bien-être,
  animaux, sport à la maison, voiture, outils, éclairage, mode femme.

**Lire le tableau :**
- On garde les mots d'**achat** : « machine à café à grain », « lampe
  sans fil », « ensemble polaire femme ». On écarte « comment », « notice »,
  « réparation », « pièce », « avis », « occasion », « pas cher » seul.
- Les noms de **marques** (Nespresso, DeLonghi, Zara) montrent qu'il y a de
  la demande, mais on ne vend jamais la marque : on les exclut du choix.
- Minimum conseillé : **5 000 recherches/mois** pour le mot principal.
- La « tendance » du script compare les 3 derniers mois aux 9 d'avant : elle
  gonfle avant Noël. Pour savoir si ça monte vraiment, regarde l'étape 2.
- Le **coût d'un client** = prix du clic ÷ 1 % d'achat. Sur Ambre Noire, en
  Shopping, le vrai clic coûtait 0,15 à 0,25 € et 0,3 à 1 % des clics
  achetaient. Si le coût « bas » dépasse déjà le bénéfice, on oublie.

## 2. Ce qui monte — Tendances Google (crédits Firecrawl, annonce-le)

Via `alexandria_library_read`, fournisseur `firecrawl-trends` :

```
{"provider":"firecrawl-trends","capability":"trends/interest_over_time",
 "options":{"geo":"FR","keywords":["mot 1","mot 2","mot 3"],"time":"today 5-y","property":"shopping"}}
{"provider":"firecrawl-trends","capability":"trends/related_queries",
 "options":{"geo":"FR","keywords":["mot 1"],"time":"today 12-m"}}
{"provider":"firecrawl-trends","capability":"trends/trending_now","options":{"geo":"FR"}}
```

- `interest_over_time` sur 5 ans, recherche **shopping** : on compare le même
  mois d'une année sur l'autre. On veut stable ou en hausse.
- `related_queries` : les recherches « en hausse » donnent souvent le produit
  précis (« machine à café portable », « mini », « sans fil »).
- `trending_now` : seulement pour trouver des idées, pas pour choisir (un
  pic d'actualité retombe avant que le colis arrive).

## 3. Le produit chez TeemDrop (gratuit)

Le catalogue est en **anglais**.

```
python3 scripts/teemdrop.py chercher "espresso machine" --pages 2
python3 scripts/teemdrop.py candidats "espresso machine" --marge 35 --max 15
python3 scripts/teemdrop.py produit <id>      ← fiche complète
```

Testé le 24/12 : 127 résultats pour « coffee machine », machines à espresso
portables à 21-23 $ (≈ 0,4 à 1,3 kg).

Pour chaque finaliste, regarde les photos (planche-contact) : pas de logo,
pas de marque, photos nettes, plusieurs angles.

## 4. La marge

```
python3 scripts/marge.py --cout 23.22 --poids 985 --dims 300x200x150 --marge 35
python3 scripts/marge.py --cout 23.22 --livraison 27.5 --prix 99.90
```

- Le script compte : produit + livraison TeemDrop + TVA (1/6 du prix) + taxe
  UE 3 € + frais de paiement 3 % + 0,30 €.
- La livraison est **estimée** au poids (plus lourd entre poids réel et
  poids volumique). Pour les 3 finalistes, lis le **vrai** frais de
  livraison rapide vers la France chez TeemDrop (fiche produit, bloc
  livraison) — par Claude Chrome si besoin — et refais le calcul.
- Prix de vente conseillé ≤ prix du concurrent n°1 (phase B). Sinon : un
  autre produit, ou un pack (2 + accessoire) qui monte la marge.

## 5. Les filtres qui éliminent

| Problème | Pourquoi | Décision |
|---|---|---|
| Marque, logo, design copié | contrefaçon | ❌ |
| Électrique / à batterie | marquage CE, notice en français, éco-participation DEEE, transport des batteries | ⚠️ seulement si TeemDrop fournit les papiers CE ; sinon ❌ |
| Jouet, puériculture | normes jouets, risque enfant | ❌ |
| Cosmétique, complément, alimentaire | déclarations obligatoires | ❌ |
| Promesse santé ou médicale | interdite sans preuve | ❌ |
| Fragile (verre, céramique) | casse, retours | ⚠️ |
| Commande type > 150 € | plus d'IOSS : la cliente paie la TVA au livreur | ⚠️ vérifier avec TeemDrop |
| Plus de 2 kg | livraison qui mange la marge | ⚠️ |
| Saison déjà passée | le pic retombe avant les ventes | ❌ |

Tout produit vendu en Europe doit aussi respecter la règle **GPSR** (sécurité
des produits) : nom et adresse du fabricant, et d'une personne responsable
dans l'UE pour un produit fabriqué hors UE. Demande-les à l'agent TeemDrop
avant de choisir un produit non textile.

## 6. Le barème (sur 10)

| Critère | 2 points | 1 point | 0 |
|---|---|---|---|
| Recherches/mois (mot principal) | ≥ 20 000 | 5 000 – 20 000 | < 5 000 |
| Tendance sur 5 ans | en hausse | stable | en baisse |
| Bénéfice au prix du marché | ≥ 35 € | 30 – 35 € | < 30 € |
| Coût d'un client (clic bas ÷ 1 %) | < moitié du bénéfice | < bénéfice | > bénéfice |
| Risque (filtres) | aucun | un ⚠️ | un ❌ = éliminé |

## 7. Ce que tu lui envoies (un seul message)

Une image avec les 3 photos côte à côte (A, B, C), puis :

```
A — Machine à espresso portable
   45 000 recherches/mois · en hausse
   Prix 99,90 € · bénéfice 35 € par vente
   Un client en pub : 12 à 50 €
B — …
C — …
Je conseille A. Lequel on lance ?
```

Écris le choix et tous les chiffres dans `projets/<nom>/ETAT.md`.
