# Phase B — Étudier le concurrent n°1 et les clients

But : savoir comment vend celui qui vend le plus, ce que les clients
reprochent, et à quel prix vendre. Résultat dans `projets/<nom>/etude.md`.

---

## 1. Trouver le concurrent n°1 (pas n'importe lequel)

Croise 3 sources. Le n°1 = le plus de visites ; à égalité, le plus de pubs
actives.

**a. Les pubs actives (Meta, gratuit)** — `mcp__meta_ads__ads_library_search` :
`search_terms` = le mot principal dans la langue du pays, `countries` = [code du pays choisi],
`ad_active_status` = "ACTIVE", `limit` = 50. Compte les pubs par page.
Celui qui a le plus de pubs actives depuis longtemps gagne de l'argent
(sur Ambre Noire : Domelyah, le plus de pubs sur les ensembles polaires).
Refais avec 2 ou 3 variantes du mot.

**b. Google (Firecrawl, quelques crédits)** — `firecrawl_search` avec le mot
principal + « acheter » (ou « buy »), `location` = le pays choisi : note les boutiques en haut et
celles qu'on voit dans Google Shopping. Garde les sites qui vendent CE
produit (pas Amazon, pas les grandes marques).

**c. Les visites (Similarweb via Firecrawl, crédits)** — pour les 3 à 5 sites
trouvés :

```
{"provider":"similarweb","capability":"web/traffic","options":{"domain":"site.fr", ...}}
```

(lis le contrat exact avec `alexandria_library_search` :
`cat /library/digital-intelligence/similarweb/web/traffic.md`). Si l'accès
est refusé, on tranche avec les pubs actives et la présence Google.

## 2. Lire son site (Firecrawl)

`firecrawl_scrape` sur : l'accueil, la fiche du produit, le panier si
possible, la FAQ, la page livraison, la page retours. Remplis cette grille :

| Point | Chez lui | Chez nous, en mieux |
|---|---|---|
| Ordre des blocs de la fiche (de haut en bas) | | |
| Prix, prix barré (est-il vrai ?) | | |
| Offres : quantité, packs, cadeau, seuil de livraison offerte | | |
| Garantie, retours, délai annoncé | | |
| Avis : nombre, note, photos | | |
| Paiement : PayPal, Apple Pay, plusieurs fois | | |
| Barre d'achat collante sur téléphone | | |
| FAQ : questions traitées | | |
| Ce qui manque ou rassure mal | | |

**On copie l'ordre et les idées, jamais ses textes, ses photos ni son nom.**
Là où il est faible (délai flou, pas de guide des tailles, frais cachés),
c'est notre argument.

## 3. Ce que les clients reprochent

- Avis 1 et 2 étoiles : l'Amazon du pays (même type de produit), Trustpilot
  du concurrent, ses propres avis. `firecrawl_search` puis `firecrawl_scrape`.
- Garde les 5 reproches qui reviennent le plus (« trop petit », « arrivé en
  3 semaines », « bruyant », « la batterie ne tient pas »).
- Chaque reproche devient :
  1. une réponse sur la fiche (dimension, délai vrai, autonomie mesurée),
  2. une question de la FAQ et du chat,
  3. une accroche de vidéo (« Fini le café froid au bureau »).
- Ne jamais promettre ce que le produit ne fait pas.

## 4. Le prix

- Relève 5 à 10 prix réels du même produit **livré** (concurrent n°1 et
  Google Shopping du pays compris), avec lien, date et capture dans
  `projets/<nom>/preuves/`.
- Prix de vente : sous le n°1 si la marge tient ; sinon au même prix avec
  une meilleure offre (livraison offerte, pack, garantie).
- Un prix barré n'est possible que si ce prix a été pratiqué (le plus bas
  des 30 derniers jours). Au lancement : **pas de prix barré**.

## 5. Ce que tu lui envoies

5 lignes : le n°1 et pourquoi, ce qu'on lui prend, ce qu'on fait mieux,
le prix choisi, le bénéfice par vente. Pas de question, sauf si le prix
choisi change le produit retenu.
