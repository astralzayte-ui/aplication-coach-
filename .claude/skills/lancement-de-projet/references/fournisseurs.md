# Choisir le fournisseur

But : le fournisseur qui laisse **le plus de bénéfice** avec **la livraison la
plus courte** vers le pays choisi, et qui envoie les commandes **tout seul**.
De préférence une appli **branchée à Shopify** (commande envoyée et numéro de
suivi renvoyé automatiquement). Ailleurs seulement si le gain est net.

S'il a déjà choisi le fournisseur (« on travaille avec X »), tu prends X et tu
fais seulement les vérifications de la partie 4.

---

## 1. Où chercher (dans cet ordre)

| Fournisseur | Branché à Shopify | Points forts | À savoir |
|---|---|---|---|
| **TeemDrop** | oui (appli) | catalogue large, TVA UE payée (IOSS), agent personnel, produits poussés déjà reliés, entrepôts locaux (« Local Fulfillment ») | délais Chine 5-15 j vers la France ; catalogue en anglais ; recherche publique sans compte (`outils.md`) |
| **CJ Dropshipping** | oui (appli) | entrepôts Allemagne et USA, outils `mcp__cj__*` dans cette session (recherche, variantes, frais de port) | recherche par mots-clés faible (comparer les photos) ; demandes de sourcing limitées par jour |
| **DSers (AliExpress)** | oui (appli) | énormément de produits | vendeurs inégaux, délais variables ; recherche via Firecrawl (`aliexpress-com/products/search`) |
| **Autres applis du Shopify App Store** (Spocket, Syncee, Zendrop…) | oui | fournisseurs avec stock en Europe ou aux USA, livraison 2-7 j | plus chers ; vérifier qu'ils livrent le pays choisi |
| Hors Shopify (grossiste, usine) | non | prix bas en volume | commandes à passer à la main → seulement si le gain est très net |

Le Shopify App Store compte ~560 applis de dropshipping : `firecrawl_scrape`
sur `https://apps.shopify.com/categories/sourcing-and-selling-products-dropshipping/all`
pour vérifier les noms et les notes au moment du lancement.

## 2. Trouver LE MÊME produit chez 2 à 4 fournisseurs

- Cherche avec les mots anglais + 2 ou 3 variantes.
- Compare **les photos** (planche-contact : `montage -label '%t' ... -tile 8x`),
  pas les titres : « identique » = même photo ou même produit à l'œil.
  Un « proche à 85 % » n'est pas le même produit.
- Note pour chacun : prix du produit, frais de livraison **suivie** vers le
  pays, délai annoncé, entrepôt de départ, stock.

## 3. Le choix

1. On élimine : pas branché à Shopify (sauf gain très net), livraison
   > 15 jours vers le pays, pas de suivi, taxes non gérées (pas d'IOSS en UE,
   pas de « droits payés » aux USA), photos avec logo sans autre photo.
2. Pour chaque survivant : `scripts/marge.py --pays XX --cout <$> --livraison <$>`
   au prix du marché.
3. On garde **le plus gros bénéfice**. À 3 € près : **le plus rapide**.
4. Un produit peut venir d'un fournisseur et un autre d'un autre : une
   boutique Shopify accepte plusieurs fournisseurs, chaque produit relié au sien.

Ce que tu lui envoies : 3 lignes (fournisseur gagnant, bénéfice, délai), le
2e en une ligne, et la question seulement si c'est serré.

## 4. Les vérifications avant de signer (messages à l'agent du fournisseur)

Un seul message (par Claude Chrome ou e-mail), puis une tâche programmée
qui vérifie la réponse toutes les 3 heures :
- vrai délai vers le pays (préparation + transport) ;
- un retour : adresse, qui paie ; un colis perdu ou abîmé : ce qu'ils
  remboursent ;
- papiers du produit s'il en faut (CE, notice, fabricant et responsable UE
  pour la règle GPSR — `a-trouver.md` partie 5) ;
- accord écrit pour utiliser leurs photos ;
- taxes : IOSS (UE) ou livraison droits payés (USA).

Puis **une commande test** livrée chez lui (c'est lui qui paie) avant la pub.

## 5. Importer les produits dans la boutique

- **Avant de pousser** depuis l'appli du fournisseur : la **monnaie du
  compte fournisseur = la monnaie de la boutique**. (Ambre Noire : TeemDrop
  réglé en dirhams → 4 produits arrivés à 649-779 « € » en ligne.)
- Un produit poussé arrive **actif, publié et dans la langue du
  fournisseur** (et parfois rangé d'office dans une collection). Tout de
  suite après : prix, titre, options **Couleur/Taille** (ou le nom qui
  convient), valeurs traduites, description, collections. Vérifie sur le
  vrai site (`/products/<handle>.js`).
- Les applis remplissent souvent le **coût par article** dans Shopify
  (produit + livraison) : bonne base pour vérifier la marge de chaque variante.
- Référence fournisseur en SKU ; `productVariants(query:"sku:REF*")` avant
  chaque import pour ne jamais créer un doublon.
- Liaison refusée pour un produit en brouillon (TeemDrop) : actif mais non
  publié tant qu'il n'est pas relié ; non relié au bout du compte = brouillon.
- Tester sur 1 produit que la liaison tient après tes modifications.

## 6. Notes par fournisseur

**TeemDrop** — catalogue public et fiche produit : `outils.md` partie 4 et
`scripts/teemdrop.py`. Agent : page « Mon profil » (e-mail, WhatsApp). Taxe UE
3 € par catégorie et par commande (comptée par `marge.py`). Ne jamais
accepter une demande d'accès « EAS ».

**CJ** — `mcp__cj__search_products` (puis vérifier les photos),
`get_product_variants`, `calculate_freight` (ex. CJPacket Ordinary 4-10 j
vers l'UE), `list_service_warehouses` / `get_service_warehouse_fees`
(entrepôt Allemagne, montants en centimes de $). Rien payer sans son oui.

**AliExpress** — `alexandria_library_read`, fournisseur `aliexpress-com`,
`products/search` (pays du site, 60 résultats par page) ; miniatures en
`_220x220.jpg` pour les planches.

**Livraison rapide** = stock dans le pays : TeemDrop Local Fulfillment ou
entrepôt CJ. Il faut acheter du stock d'avance : seulement pour un produit
qui a **déjà** prouvé qu'il se vend.
