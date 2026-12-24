# Étapes 1 et 2 — Trouver le produit, le fournisseur, la marge

But : passer de 40 idées à **1 produit** qui peut payer sa pub.

## 1. Ce que les gens cherchent (3 sources, dans cet ordre)

**A. Ce qui monte sur Google en ce moment.** Apify `data_xplorer/google-trends-trending-now` (environ 0,06 $) :

```json
{"geo": "FR", "timeframe": "168", "categories": ["2", "7", "8", "13", "16", "18"], "maxItems": 40}
```

Catégories : 2 beauté et mode, 7 santé, 8 loisirs, 13 animaux, 16 shopping, 18 technologie. Lire avec `get-dataset-items`. Gratuit en secours : `https://trends.google.com/trending/rss?geo=FR`.

Attention : c'est surtout de l'actu et des célébrités. C'est normal. Ne garder que ce qui mène à un **objet qu'on peut acheter**. S'il ne reste rien, passer à B.

**B. Ce que les gens tapent pour acheter.** Firecrawl `alexandria_library_read`, 5 crédits par mot :

```json
{"calls": [{"provider": "amazon-fr", "capability": "products/suggestions", "options": {"prefix": "lampe sans fil", "limit": 10}}]}
```

Sur Amazon, tout le monde est là pour acheter. Partir de 5 ou 6 besoins de tous les jours (dormir, ranger, douleur, animaux, voiture, enfants), garder les demandes précises.

**C. Le vrai nombre de recherches et le prix du clic.** Google Ads via Zapier `google_ads_make_api_mutating_request`, POST `https://googleads.googleapis.com/v26/customers/{ID}:generateKeywordIdeas` :

```json
{"language": "languageConstants/1002", "geoTargetConstants": ["geoTargetConstants/2250"],
 "keywordPlanNetwork": "GOOGLE_SEARCH", "pageSize": 30, "keywordSeed": {"keywords": ["lampe de chevet sans fil"]}}
```

Trouver l'ID par GET `customers:listAccessibleCustomers`. Ne jamais l'écrire dans un fichier public.

**D. Est-ce que ça dure ?** Apify `automationnation/google-trends-scraper` (0,001 $) :

```json
{"searchTerms": ["lampe de chevet"], "geo": "FR", "timeRange": "today 5-y", "compactOutput": true}
```

- Monte ou stable sur 5 ans : 🟢. Un seul pic cette année : 🔴 c'est une mode, on arrive trop tard.
- Produit de saison : 🟠, seulement si les 6 prochaines semaines sont **dans** la saison.
- « Pas assez de volume » : essayer un mot plus large.

## 2. Les filtres

Un seul 🔴 élimine le produit.

| Filtre | 🟢 Bon | 🔴 Non |
|---|---|---|
| Recherches par mois, tous mots précis ensemble | 3 000 et plus | moins de 1 000 |
| Prix de vente | 60 à 150 € | moins de 40 € |
| **Marge par vente avant pub** | **40 € et plus** | moins de 25 € |
| `budget.py` | 🟢 | 🔴 |
| Poids, taille | moins de 1 kg, tient dans une boîte à chaussures | fragile, lourd, liquide, grosse batterie |
| Tailles et modèles | 1 à 3 | tailles de vêtements (beaucoup de retours) |
| Problème réglé | on le comprend en 5 secondes de vidéo | il faut un long discours |
| Concurrents | 2 à 10 petites boutiques qui paient de la pub depuis des mois | seulement Amazon et des géants |

Pourquoi 40 € : à 0,40 € le clic et 1 visiteur sur 100 qui achète, une vente coûte 40 € de pub. Une grosse marge **en pourcentage** sur un produit à 15 € ne suffit pas.

Les seuils de recherches et de prix sont nos repères de départ, pas une loi : si un produit rate de peu, le dire et montrer le calcul.

**Interdits d'office :** marques, copies, personnages connus, santé avec promesse de guérir, compléments, cosmétiques sans dossier, jouets et électrique sans papiers CE, bébé, armes, vapotage, contenu adulte. Vérifier aussi qu'il n'y a pas de brevet ou modèle déposé évident (chercher le nom du produit + « breveté »).

## 3. L'étude de marché (sur les 3 finalistes)

Pour chaque produit, un tableau, avec un lien par ligne :

1. **Prix du marché** : Firecrawl `shopping_search` (`country: "fr"`), Amazon.fr. Prix bas, moyen, haut.
2. **Qui paie de la pub Google, et depuis quand** : Apify `silva95gustavo/google-ads-scraper` :
   ```json
   {"domains": ["concurrent.fr"], "region": "FR", "resultsLimit": 20, "platforms": ["SEARCH", "SHOPPING"]}
   ```
   Lire `numServedDays`. Une pub payée depuis **60 jours et plus** a de bonnes chances d'être rentable : personne ne paie des mois pour perdre.
3. **Pubs Instagram/Facebook** : `ads_library_search` (Meta).
4. **Avis 1, 2 et 3 étoiles** (Amazon, Trustpilot) : les 5 plaintes qui reviennent. Ce sont nos arguments de vente.
5. **Les mots exacts des clients** : forums, Reddit, commentaires TikTok. À réutiliser sur la page.
6. **Le client** : qui, quel problème, quand, ce qui le fait hésiter.

**Le meilleur concurrent** = petite boutique (pas Amazon), même produit, même pays, pubs les plus anciennes encore actives. En garder 3, dont 1 modèle principal.

## 4. Le fournisseur

1. CJ `search_products` avec `isWarehouse: true` et `countryCode: "FR"`, puis `"DE"` (beaucoup plus de choix), puis autres pays de l'UE.
2. `calculate_freight` vers la France, avec le vrai modèle choisi. Noter prix **et** délai.
3. Shopify `search-collective-product-candidates`, puis agent en Chine en dernier.

**Stock dans l'Union européenne en priorité** : livraison plus rapide et pas de douane. Depuis la Chine, un colis de 150 € ou moins coûte **5 € de plus par type d'article** (3 € de droits + 2 € de frais), et 1 abandon de panier sur 5 vient d'une livraison trop lente.

Avant de choisir : note et avis du fournisseur, stock réel, qui paie les retours, photos réelles du produit, papiers CE si besoin.

## 5. La marge, sans se mentir

```bash
python3 scripts/budget.py --prix 79 --cout 18 --livraison 5 --douane 0 --tva 0 --cpc 0.40
```

- `--cpc` : le vrai prix du clic trouvé en 1.C (haut de la fourchette).
- `--tva 20` s'il est assujetti à la TVA. En cas de doute, lancer les deux et le dire : c'est une question pour un comptable.
- Le paiement par carte et 5 % de réserve pour les retours sont déjà comptés.

## 🚦 1 — Feu vert produit

Montrer les 3 finalistes en un tableau : recherches/mois, prix, coût, marge, ventes pour rembourser, délai, risque. **Dire lequel choisir et pourquoi, en 2 lignes.** Demander l'accord pour ce produit et pour commander **1 échantillon** (prix exact).

L'échantillon sert à vérifier la qualité, tourner de vraies images et connaître le vrai délai. S'il est mauvais, on change de fournisseur ou de produit, on ne « fait pas avec ».
