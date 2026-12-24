# Étape 6 — La pub Google

## 1. Interdit de lancer si…

- [ ] Les 1000 clients : passage 3 🟢, commande test comprise
- [ ] L'achat test est arrivé dans Google Ads avec le bon montant
- [ ] Merchant Center : produit **approuvé**
- [ ] `budget.py` avec le vrai prix du clic : 🟢 ou 🟠 accepté par lui
- [ ] Stock du fournisseur vérifié aujourd'hui
- [ ] Aucune autre campagne ne dépense sur le même produit

## 2. Où mettre l'argent

**Tout dans Google Shopping par défaut** (630 €) : la photo et le prix s'affichent en haut quand la personne cherche. Elle a déjà vu le prix avant de cliquer, donc on paie moins de curieux.

**Ajouter la Recherche (texte)** seulement s'il y a des mots précis d'au moins 3 mots qui totalisent 1 000 recherches par mois, à un prix de clic que `budget.py` accepte. Alors : 420 € Shopping + 210 € Recherche. Pas plus de 2 campagnes : avec 30 € par jour, en faire plus empêche de voir ce qui marche.

Pas de Performance Max au début : on voit mal où part l'argent. Pas de réseau Display ni partenaires.

**Dans Shopping on ne choisit pas les mots**, Google les devine avec le **titre du produit**. Donc : titre = les mots tapés par le client en premier (« Lampe de chevet sans fil tactile rechargeable – blanc chaud »), et on bloque les mauvais mots chaque jour.

## 3. Créer la campagne (recettes testées à blanc le 24/12/2026)

Zapier `google_ads_make_api_mutating_request`, POST `https://googleads.googleapis.com/v26/customers/{ID}/googleAds:mutate`.

1. Envoyer avec `"validateOnly": true` : Google vérifie, **rien n'est créé**.
2. Même envoi sans `validateOnly` : la campagne est créée en **PAUSED**.
3. Relire : budget, dates, pays, produit, lien. Lui montrer. **🚦 4.**
4. Passer en `ENABLED`.

Remplacer `{ID}`, `{MERCHANT}` et les dates. Les montants sont en millionièmes : 630 € = `630000000`.

**Shopping, un seul produit** (mettre d'abord l'étiquette personnalisée 0 = `lancement` sur le produit, sinon **toute la boutique** part en pub) :

```json
{"validateOnly": true, "mutateOperations": [
 {"campaignBudgetOperation": {"create": {"resourceName": "customers/{ID}/campaignBudgets/-1", "name": "Lancement – 630 € max",
   "totalAmountMicros": "630000000", "period": "CUSTOM_PERIOD", "explicitlyShared": false}}},
 {"campaignOperation": {"create": {"resourceName": "customers/{ID}/campaigns/-2", "name": "Lancement – Shopping", "status": "PAUSED",
   "advertisingChannelType": "SHOPPING", "campaignBudget": "customers/{ID}/campaignBudgets/-1",
   "startDateTime": "2027-01-15 00:00:00", "endDateTime": "2027-02-04 23:59:59", "manualCpc": {},
   "networkSettings": {"targetGoogleSearch": true, "targetSearchNetwork": false, "targetContentNetwork": false},
   "geoTargetTypeSetting": {"positiveGeoTargetType": "PRESENCE"},
   "shoppingSetting": {"merchantId": "{MERCHANT}", "campaignPriority": 2},
   "containsEuPoliticalAdvertising": "DOES_NOT_CONTAIN_EU_POLITICAL_ADVERTISING"}}},
 {"campaignCriterionOperation": {"create": {"campaign": "customers/{ID}/campaigns/-2",
   "listingScope": {"dimensions": [{"productCustomAttribute": {"index": "INDEX0", "value": "lancement"}}]}}}},
 {"campaignCriterionOperation": {"create": {"campaign": "customers/{ID}/campaigns/-2", "location": {"geoTargetConstant": "geoTargetConstants/2250"}}}},
 {"campaignCriterionOperation": {"create": {"campaign": "customers/{ID}/campaigns/-2", "negative": true, "keyword": {"text": "gratuit", "matchType": "BROAD"}}}},
 {"adGroupOperation": {"create": {"resourceName": "customers/{ID}/adGroups/-3", "campaign": "customers/{ID}/campaigns/-2",
   "name": "Produit", "type": "SHOPPING_PRODUCT_ADS", "status": "ENABLED", "cpcBidMicros": "400000"}}},
 {"adGroupCriterionOperation": {"create": {"adGroup": "customers/{ID}/adGroups/-3", "status": "ENABLED", "listingGroup": {"type": "UNIT"}, "cpcBidMicros": "400000"}}},
 {"adGroupAdOperation": {"create": {"adGroup": "customers/{ID}/adGroups/-3", "status": "ENABLED", "ad": {"shoppingProductAd": {}}}}}]}
```

**Recherche :** même début, avec ces différences :

- campagne : `"advertisingChannelType": "SEARCH"`, `"targetSpend": {"cpcBidCeilingMicros": "600000"}` à la place de `manualCpc`, pas de `shoppingSetting`
- ciblage : ajouter `"language": {"languageConstant": "languageConstants/1002"}`
- groupe : `"type": "SEARCH_STANDARD"` ; mots : `"keyword": {"text": "…", "matchType": "EXACT"}` et `"PHRASE"`, jamais `BROAD`
- annonce : `"responsiveSearchAd"` avec `headlines` (30 caractères max, en mettre 10 ou plus) et `descriptions` (90 max, en mettre 4), `finalUrls` = **la page du produit**, jamais l'accueil

**Enchère de départ** : le plus petit des deux entre le prix du clic trouvé dans Keyword Planner et `marge × 0,7 × 1 %` (exemple : 50 € de marge → 0,35 €). Pas assez d'affichages après 48 h : monter de 0,05 € à la fois.

## 4. Pourquoi un « budget total »

Un budget **par jour** peut dépenser jusqu'au double certains jours. Le budget **total** (`totalAmountMicros`) ne facture jamais plus que le total. Certains jours feront 20 €, d'autres 40 € : c'est normal, seul le total compte. Durée possible : 3 à 90 jours.

## 5. Mots à bloquer dès le premier jour

gratuit, occasion, d'occasion, leboncoin, vinted, pdf, notice, réparer, réparation, pièce détachée, location, diy, tuto, grossiste, amazon, ikea, action, lidl, temu, shein, aliexpress, + les noms des grandes marques du secteur.

Garder « avis », « prix », « pas cher » : ces gens-là sont en train d'acheter.

## 6. Le bonus nouveau client

Google offre parfois du crédit pub aux **nouveaux** comptes (400 € annoncés fin 2026 par des sites spécialisés). Regarder sur la page d'accueil de Google Ads avant de payer. Ne pas le compter dans le budget tant qu'il n'est pas affiché dans son compte.

## 🚦 4 — Feu vert pub

« 630 € maximum, du JJ/MM au JJ/MM, France, produit X. Je coupe tout seul si ça perd de l'argent. On lance ? »
