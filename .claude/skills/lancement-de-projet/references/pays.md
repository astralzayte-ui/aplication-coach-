# Choisir le pays où vendre

Règle : **un seul pays au départ**, le plus favorable pour CE produit.
Par défaut la France (il parle français, le service client est en français).
On part ailleurs seulement si les chiffres le disent clairement.

---

## 1. Les pays comparés à chaque fois

France · Royaume-Uni · États-Unis. En plus si le produit s'y prête :
Allemagne, Belgique, Canada, Espagne, Italie, Pays-Bas.

## 2. La recherche (gratuite) : Planificateur de mots-clés, pays par pays

Même appel que `a-trouver.md` (`generateKeywordIdeas`), une fois par pays,
avec les mots **traduits dans la langue du pays** (« machine à café » →
« coffee machine » → « Kaffeemaschine »).

| Pays | geoTargetConstants | languageConstants |
|---|---|---|
| France | 2250 | 1002 (français) |
| Royaume-Uni | 2826 | 1000 (anglais) |
| États-Unis | 2840 | 1000 |
| Canada | 2124 | 1000 ou 1002 |
| Belgique | 2056 | 1002 |
| Allemagne | 2276 | 1001 (allemand) |
| Espagne | 2724 | 1003 |
| Italie | 2380 | 1004 |
| Pays-Bas | 2528 | 1010 |

Note pour chaque pays : recherches/mois du mot principal, prix du clic,
concurrence. Puis le **prix du marché** dans ce pays (Google Shopping du pays,
`firecrawl_search` avec `location` du pays, 5 à 10 prix relevés).

## 3. Le tableau de décision

| Critère | Ce qu'on regarde |
|---|---|
| Demande | recherches/mois du mot d'achat principal |
| Coût d'un client | prix du clic ÷ 1 % d'achat |
| Bénéfice | `scripts/marge.py --pays XX` au prix du marché du pays |
| Livraison | vrai délai du fournisseur vers ce pays (entrepôt local = gros plus) |
| Taxes et douane | partie 4 ci-dessous : ce que ça coûte et ce qu'il faut ouvrir |
| Langue | français ou anglais = OK ; autre langue = site traduit et relu |
| Concurrence locale | Amazon du pays à moitié prix livré demain = on oublie ce pays |

**Score** = (recherches × bénéfice) ÷ coût d'un client, puis on enlève les pays
où la livraison dépasse 15 jours ou où les taxes mangent la marge. À score
proche : la France.

## 4. Taxes, douane, règles (société US hors du pays de vente)

Toujours ajouter : « à confirmer avec un comptable avant la 1re vente ».

**Union européenne (France, Belgique, Allemagne…)**
- TVA dès la 1re vente. Colis ≤ 150 € : IOSS du fournisseur (TeemDrop) ;
  prix affichés TTC.
- Colis > 150 € : droits + TVA payés par la cliente à la livraison
  (mauvaise surprise) → garder la commande type sous 150 € ou vérifier.
- Droit de rétractation 14 jours, garantie légale 2 ans.

**Royaume-Uni**
- Colis ≤ 135 £ vendus en direct : le vendeur étranger doit **s'inscrire à la
  TVA britannique dès la 1re vente** et la facturer au paiement (20 %, prix
  affichés TTC). Sans numéro de TVA UK, on ne vend pas au Royaume-Uni.
- Colis > 135 £ : TVA et droits à l'import.
- Rétractation 14 jours (comme l'UE). Site en anglais, prix en £.

**États-Unis**
- Plus de franchise de 800 $ sur les petits colis importés (fin 2025) :
  un colis venant de Chine paie des **droits de douane**, souvent élevés et
  qui changent souvent. Demander au fournisseur le **coût livré droits
  payés** (DDP), ou prendre un fournisseur avec **entrepôt aux USA**.
- Taxe de vente par État : on doit la collecter dans un État seulement
  au-delà d'un seuil de ventes (souvent 100 000 $/an). Shopify Tax suit les
  seuils. Prix affichés **hors taxe** (la taxe s'ajoute au paiement).
- Pas de droit de rétractation légal, mais une politique de retour claire
  est attendue ; livrer dans le délai annoncé (sinon proposer l'annulation).
- Site en anglais, prix en $.

**Canada** : taxes (TPS/TVH) et droits à l'import ; inscription à la taxe
au-delà de 30 000 $ CA de ventes par an. À vérifier avant de choisir.

## 5. Ce qui change dans la boutique selon le pays

- Un **marché Shopify** pour ce pays seulement, sa langue, sa monnaie, sa
  livraison (réglée sur le marché).
- Pages légales dans la langue et le droit du pays (le modèle Ambre Noire
  est pour la France : `societe.md` partie 6).
- Google : Merchant Center et campagne ciblés sur ce pays
  (`f-google-ads.md`), mots exclus dans sa langue.
- Délais affichés = vrai délai du fournisseur **vers ce pays**.

## 6. Ce que tu lui envoies (3 lignes)

```
Meilleur pays : France — 45 000 recherches/mois, 35 € de bénéfice, livré en 8-15 j
2e : USA — 3× plus de recherches mais droits de douane (+12 $/colis)
Je lance en France ?
```

Écris le tableau complet dans `projets/<nom>/ETAT.md`.
