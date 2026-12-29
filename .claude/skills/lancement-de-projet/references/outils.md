# Outils — appels exacts et textes pour Claude Chrome

Sommaire : 1. Comptes actuels · 2. Google Ads · 3. Tendances et concurrents ·
4. Fournisseurs · 5. Shopify · 6. Photos · 7. Ses étapes · 8. Prompts Claude Chrome

---

## 1. Comptes actuels (projet Ambre Noire, déc. 2026)

- Société, papiers, paiements, banque : `societe.md`.
- Google Ads : client `1321171397` (via Zapier, appli Google Ads, connexion
  par défaut). Un nouveau projet peut avoir son propre compte : le noter
  dans son ETAT.md.
- Merchant Center Ambre Noire : `5929351209`.
- Le moule de montage vidéo est fourni avec ce skill : `scripts/montage/`
  (voir son README). La traduction des couleurs : `scripts/couleurs.py`.

## 2. Google Ads (Zapier)

Appel générique : `execute_zapier_write_action`, `selected_api`
`GoogleAdsCLIAPI`, `action` `_zap_raw_request`, `tool_name`
`google_ads_make_api_mutating_request`, `params` :
`{"method":"POST","fail_on_errors":false,"url":"...","body":"<JSON en texte>"}`.

- Mots-clés : `:generateKeywordIdeas` (corps dans `a-trouver.md`).
- Lire : `/googleAds:search` avec `{"query":"SELECT ..."}`.
- Budget : `/campaignBudgets:mutate` (`amountMicros`, `updateMask`).
- Statut, date de fin : `/campaigns:mutate` (`status`, `endDateTime`
  "AAAA-MM-JJ 23:59:59").
- Mots exclus : `/campaignCriteria:mutate`, `negative: true`, `keyword`
  BROAD, `partialFailure: true`, par lots de 20-30.
- Produits : `/adGroupCriteria:mutate`, groupes de produits par
  `productItemId` (`shopify_zz_<produit>_<variante>`), le reste exclu.
- Grosse réponse : l'outil l'enregistre dans un fichier → la lire avec python.

## 3. Tendances, concurrents

- Tendances : `alexandria_library_read`, fournisseur `firecrawl-trends`
  (`interest_over_time`, `related_queries`, `trending_now`).
- Visites d'un site : fournisseur `similarweb`, `web/traffic`.
- Pubs actives : `mcp__meta_ads__ads_library_search` (FR, ACTIVE).
- Pages web : `firecrawl_search`, `firecrawl_scrape` (passer le
  `conversationId`).

## 4. Fournisseurs

Comparer et choisir : `fournisseurs.md`. CJ : outils `mcp__cj__*`.
AliExpress : Firecrawl `aliexpress-com/products/search`.

### TeemDrop (catalogue public, sans compte)

- Recherche : `POST https://teemdrop.com/gateway/product/productSeach/searchProduct`
  corps `{"pageNum":1,"pageSize":50,"searchKeyword":"espresso machine"}`
  → `data.data[]` (id, spu, nameEn, productPrice, images).
- Fiche : `POST https://seller.teemdrop.com/gateway/product/productSeach/getProductDetail`
  corps `{"id":"<id>"}` → `data` (description, variantList : sku,
  variantPrice, packWeight, length/width/height, propertyValue1/2, image).
- Tout est dans `scripts/teemdrop.py`.
- Recadrer une photo TeemDrop : ajouter `?x-oss-process=image/crop,x_0,y_0,w_800,h_800`.
- Liaison des produits et commandes : interface TeemDrop seulement
  (https://seller.teemdrop.com/products/store-products), donc Claude Chrome.

## 5. Shopify (outils MCP)

- Créer des produits : `productSet` par lots (5 à 10 par requête, données
  dans les variables). L'import en masse est bloqué.
- Photos : `stagedUploadsCreate` → envoi curl (`--form-string` pour chaque
  paramètre, `-F file=@`) → `productUpdate(product:{id}, media:[{originalSource,
  mediaContentType: IMAGE, alt}])` par paquets de 80 → `productReorderMedia`
  pour la 1re place.
- Photo d'une variante : `productVariantsBulkUpdate(productId, variants:[{id, mediaId}])`.
- Retirer une photo : `fileUpdate(files:[{id, referencesToRemove:[produit]}])`.
- Cacher un produit : `productUpdate(status: DRAFT)`.
- Livraison : `marketUpdate(id, input:{delivery:{shipping:{optionDefinitionsToUpdate:[{flatRate:{id, name}}]}}})`.
- Pages : `pageUpdate(id, page:{body})` (le texte entier).
- Thème : `theme_bash` (lent, attendre entre deux appels), `theme_commit`,
  `theme_publish` seulement avec son oui.
- Politiques Shopify, réglages du paiement, Inbox, Judge.me : Claude Chrome.

**Traduire les couleurs, tailles, matières** : `scripts/couleurs.py`
(`fr_color`, `fr_size`, `matiere`). `fr_color` renvoie `None` quand un mot
est inconnu : le traduire à la main et l'ajouter à la table.

## 6. Photos

- Agrandir une petite photo : `ffmpeg -i in.jpg -vf "scale=-2:1000:flags=lanczos" -q:v 2 out.jpg`
  (le plus petit côté à 1000 px).
- Mannequin Higgs (vêtements) : toujours la même mannequin, noter dans
  ETAT.md l'identifiant et le prompt validés ; 1 crédit environ par photo ;
  plan + coût avant.

## 7. Ses étapes (ce qu'il fait lui-même)

1. Choisir le nom de marque (vérifié avant) puis payer le domaine ·
2. Codes Instagram et TikTok · 3. Abonnement Shopify · 4. Shopify Payments
(pièce d'identité, EIN, compte bancaire de la LLC) + PayPal Business ·
5. Compte et appli du fournisseur + carte, monnaie du compte = celle de la
boutique · 6. Commande test · 7. Visage (Merchant) + papiers (annonceur :
lettre 147C + passeport) · 8. Carte Google Ads · 9. Politiques Shopify
(Claude Chrome) · 10. Chat et base de connaissances (Claude Chrome) ·
11. Appli d'avis (Claude Chrome) · 12. Cloudflare, e-mail pro, Merchant
Center (Claude Chrome) · 13. Liaison chez le fournisseur si besoin
(Claude Chrome) · 14. Messages à l'agent du fournisseur (Claude Chrome) ·
15. Publier les vidéos et posts.

Regroupe-les : un seul message, les liens, les textes prêts.

## 8. Prompts Claude Chrome

Toujours la même structure (elle évite qu'il s'arrête toutes les 5 minutes) :

```
Onglet : <lien direct complet>
But : <une phrase>.
Fais TOUTE la liste ci-dessous, dans l'ordre, sans t'arrêter entre deux
éléments. Pose une question seulement si tu es vraiment bloqué.
Ne paie rien, ne tape aucun mot de passe, ne supprime rien d'autre que ce
qui est écrit.
1. …
2. …
À la fin : écris « Fait : … » et « Pas fait : … (pourquoi) », en 5 lignes max.
```

**Liaison TeemDrop (si les produits n'ont pas été poussés depuis TeemDrop)** :
donner la liste complète `n° · nom · référence TeemDrop · table des couleurs
Shopify = TeemDrop`, demander : correspondance automatique, vérifier chaque
paire couleur/taille contre la table, compléter à la main, « Confirmer »,
recharger et vérifier que le produit a quitté « Non connecté ». Partager la
liste en 2 à 4 onglets. Les tailles : 2XL = XXL, 3XL = XXXL.

**Délais partout** : politiques Shopify (Réglages > Politiques), Merchant
Center (Expédition et retours > service France : préparation + transport),
FAQ du chat. Une seule valeur, recopiée mot pour mot.

**E-mail pro** : Cloudflare > domaine > Email > Routage : activer, créer
`contact@` → la boîte Gmail, accepter les lignes DNS proposées, garder une
seule ligne SPF.

Quand il n'y a plus rien à faire dans l'onglet : « Ferme la page Claude Chrome ».
