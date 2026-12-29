# Phase A — Trouver le produit

But : 3 produits que les gens tapent beaucoup sur Google, dans le pays le
plus favorable (`pays.md`), qu'un fournisseur branché à Shopify peut livrer
vite (`fournisseurs.md`), et qui laissent 30 à 40 € net par vente.
Il en choisit un. Les exemples ci-dessous sont pour la France ; les codes
des autres pays sont dans `pays.md`.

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
  et légers que les fournisseurs vendent : cuisine, maison, rangement,
  bien-être, animaux, sport à la maison, voiture, outils, éclairage, mode.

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

## 3. Le produit chez les fournisseurs (gratuit)

Comparaison complète (TeemDrop, CJ, DSers, autres) : `fournisseurs.md`.
Recherche rapide chez TeemDrop (catalogue en **anglais**) :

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
python3 scripts/marge.py --pays US --cout 12 --livraison 9 --marge 40
```

- Le script compte : produit + livraison du fournisseur + taxe du pays
  (`--pays`) + taxe fixe du fournisseur (TeemDrop UE : 3 €) + frais de
  paiement 3 % + 0,30.
- La livraison est **estimée** au poids (plus lourd entre poids réel et
  poids volumique). Pour les 3 finalistes, lis le **vrai** frais de
  livraison suivie vers le pays chez le fournisseur (fiche produit, bloc
  livraison, ou `mcp__cj__calculate_freight`) et refais le calcul.
- Compare le prix livré obtenu à **Google Shopping du pays** (5-10 prix
  réels) : si le même produit y est 2× moins cher livré en 1-2 jours, on
  change de produit ou on ajoute une vraie raison (pack, garantie).
- Prix de vente conseillé ≤ prix du concurrent n°1 (phase B). Sinon : un
  autre produit, ou un pack (2 + accessoire) qui monte la marge.

## 5. Les règles du produit (ce qu'il faut avoir avant de vendre)

| Produit | Ce qu'il faut | Décision |
|---|---|---|
| Marque, logo, design copié | — | ❌ contrefaçon |
| Électrique (sur secteur) | marquage CE, notice et avertissements dans la langue du pays, recyclage (DEEE en France), garantie 2 ans, **prise du pays** (prise UK au Royaume-Uni) | ⚠️ seulement si le fournisseur donne les papiers CE |
| À batterie | papiers CE + certificat de transport des batteries (souvent refusé en avion) | ⚠️ vérifier avec le fournisseur |
| Contact avec la nourriture (machine à café, gourde, ustensiles) | déclaration « apte au contact alimentaire » du fabricant | ⚠️ papiers demandés avant |
| Bijoux | règles nickel, plomb, cadmium | ⚠️ |
| Nettoyant, produit chimique | étiquette de danger dans la langue du pays | ⚠️ souvent ❌ |
| Jouet, puériculture | normes jouets, risque enfant | ❌ |
| Cosmétique, complément, alimentaire | personne responsable dans l'UE, déclarations obligatoires | ❌ en dropshipping |
| Promesse santé ou médicale | interdite sans preuve | ❌ |
| Couteau, laser, arme | interdit ou très encadré | ❌ |
| Textile | composition (fibres et %) affichée | ✅ lue chez le fournisseur |
| Fragile (verre, céramique) | casse, retours | ⚠️ |
| Commande type > 150 € (UE) | plus d'IOSS : le client paie la TVA au livreur | ⚠️ vérifier |
| Plus de 2 kg | livraison qui mange la marge | ⚠️ |
| Saison déjà passée | le pic retombe avant les ventes | ❌ |

Tout produit vendu en Europe respecte aussi la règle **GPSR** (sécurité des
produits) : nom et adresse du fabricant, et d'une personne responsable dans
l'UE pour un produit fabriqué hors UE, affichés sur la fiche. Demande-les à
l'agent du fournisseur avant de choisir un produit non textile.

## 6. Le barème (sur 12)

| Critère | 2 points | 1 point | 0 |
|---|---|---|---|
| Recherches/mois (mot principal) | ≥ 20 000 | 5 000 – 20 000 | < 5 000 |
| Tendance sur 5 ans | en hausse | stable | en baisse |
| Bénéfice au prix du marché | ≥ 35 € | 30 – 35 € | < 30 € |
| Coût d'un client (clic bas ÷ 1 %) | < moitié du bénéfice | < bénéfice | > bénéfice |
| Prix livré contre Google Shopping | moins cher ou égal | un peu plus cher avec une vraie raison | 2× plus cher |
| Risque (règles du produit) | aucun | un ⚠️ | un ❌ = éliminé |

## 7. Ce que tu lui envoies (un seul message)

Une image avec les 3 photos côte à côte (A, B, C), puis :

```
A — Machine à espresso portable · France (meilleur pays)
   45 000 recherches/mois · en hausse
   Prix 99,90 € · bénéfice 35 € par vente
   Un client en pub : 12 à 50 €
B — …
C — …
Je conseille A. Lequel on lance ?
```

Écris le choix et tous les chiffres dans `projets/<nom>/ETAT.md`.
