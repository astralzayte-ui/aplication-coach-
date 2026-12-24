# Étapes 7 et 8 — Chaque jour, puis le bilan

## 1. La tâche automatique

Au lancement de la pub, créer une tâche programmée (`create_trigger`), tous les jours vers 7 h 47 (`CRON_TZ=Europe/Paris 47 7 * * *`), avec les connecteurs Zapier, Shopify, Metricool. Son texte doit se suffire à lui-même : nom du produit, chemin du journal, dates, plafond, marge, « applique `references/5-analyse.md` ». **La supprimer au jour 22.** Sans tâche programmée disponible, lui dire qu'il doit écrire « bilan du jour » chaque matin.

## 2. Les chiffres à lire (toujours ceux d'hier, ceux du jour sont incomplets)

**Google Ads** — POST `…/v26/customers/{ID}/googleAds:search` (en GET ça ne marche pas) :

```json
{"query": "SELECT campaign.name, campaign.status, metrics.impressions, metrics.clicks, metrics.cost_micros, metrics.conversions, metrics.conversions_value, segments.date FROM campaign WHERE segments.date DURING LAST_14_DAYS"}
{"query": "SELECT search_term_view.search_term, metrics.clicks, metrics.cost_micros, metrics.conversions FROM search_term_view WHERE segments.date DURING LAST_14_DAYS ORDER BY metrics.cost_micros DESC LIMIT 50"}
```

**Shopify** — `graphql_query`. Bien garder `human_or_bot_session` : sur une vraie boutique, 3 paniers sur 4 venaient de robots.

```graphql
{ f: shopifyqlQuery(query: "FROM sessions SHOW sessions, sessions_with_cart_additions, sessions_that_reached_checkout, sessions_that_completed_checkout GROUP BY human_or_bot_session SINCE -7d UNTIL yesterday") { parseErrors tableData { columns { name } rows } } }
```

Refaire avec `GROUP BY session_device_type`, puis `GROUP BY landing_page_path`.

**Autres** : Clarity (clics dans le vide, clics de rage, où ils s'arrêtent), Metricool `getAnalyticsDataByMetrics`, messages clients, remboursements.

Google compte plus de clics que Shopify ne compte de visites (cookies refusés, page fermée trop vite). Notre repère : si l'écart dépasse un tiers, vérifier la vitesse et le suivi.

## 3. La décision

```bash
python3 scripts/decision_jour.py --jour 3 --depense 82 --clics 205 --paniers 6 --paiements 2 --ventes 0 --marge 45
```

`--depense` et les chiffres = depuis la **dernière réparation**. `--depense-totale` = depuis J1. `--deja-repare` après une première pause.

| Résultat | Quand | Ce qu'on fait |
|---|---|---|
| ⚪ TROP TÔT | moins de 2 ventes « au prix max » dépensées | Rien sur le produit. Bugs et mots à bloquer seulement |
| 🟢 CONTINUER | une vente coûte moins de 70 % de la marge | Ne pas toucher à ce qui marche |
| 🟠 RÉPARER | 0 vente après 2 × le max, ou presque plus de gain | Corriger **la** fuite indiquée |
| 🔴 PAUSE | 0 vente après 3 × le max, ou on perd sur chaque vente après 5 × le max | Couper la pub tout de suite, réparer, demander avant de relancer |
| 🔴 STOP PRODUIT | encore rouge après une réparation | On arrête ce produit et on garde le reste de l'argent |
| 🏁 FIN | 21 jours ou plafond atteint | Couper, faire le bilan |

**Pourquoi pas juger au jour 1 :** 0 vente sur 100 clics est encore possible avec un site qui vend à 3 %. C'est la dépense qui compte, pas le nombre de jours.

## 4. Quoi faire selon le jour

- **J1** : la pub s'affiche-t-elle ? Le lien marche ? Un achat remonte-t-il ? Bloquer les mots absurdes.
- **J2-J3** : regarder 10 vraies visites dans Clarity, réparer ce qui bloque, bloquer les mauvais mots. **Pas** de jugement sur le produit.
- **J4-J21** : une seule grosse correction à la fois, au moins 100 clics avant de la juger.
- **J7 et J14** : revoir les 3 concurrents (prix, offre, nouvelles pubs) et comparer.

## 5. Où ils bloquent, quoi changer

| Ils partent… | Regarder d'abord | Corriger |
|---|---|---|
| Pas d'affichage | enchère trop basse, produit refusé | +0,05 €, Merchant Center |
| Affiché, pas cliqué | photo et prix à côté des autres dans Shopping | photo principale, titre, prix |
| Cliqué, pas de panier | mots-clés, puis premier écran sur téléphone | promesse, photos, prix, avis |
| Panier, pas de paiement | frais, délai | livraison offerte dans le prix, date claire |
| Paiement, pas d'achat | refaire une commande test **sur téléphone** | bug, moyen de paiement, confiance |

Chaque correction s'appuie sur une **preuve** : un chiffre, une vidéo Clarity, un message client, ou ce que font au moins 2 concurrents sur 3. Pas de preuve = pas de changement.

Changer l'enchère ou la campagne trop souvent fait repartir l'apprentissage de Google (jusqu'à 7 jours). Corriger le site, oui. Secouer la campagne, non.

## 6. Le message du matin

```
🟠 Jour 3/21 — Réparer
💶 82 € dépensés sur 630 € · 0 vente
👀 205 clics → 6 paniers → 2 paiements → 0 achat
🔍 Ça bloque : la page produit
✅ Fait : 12 mots bloqués, photo n°1 changée
➡️ Demain : je regarde si les paniers montent
```

Une question seulement s'il doit décider. Si rien n'a changé : une ligne.

## 7. Le bilan (J21 ou stop)

1. **Le résultat** : ventes × marge − pub − abonnements − remboursements. En euros, gagné ou perdu, sans l'embellir.
2. Ce qui a le mieux et le moins bien marché (mots, vidéos, pages), avec les chiffres.
3. **La décision :**
   - 🟢 On gagne de l'argent : garder 30 €/jour, monter de 20 % par semaine maximum, avec un **nouveau feu vert**
   - 🟠 Presque à zéro : un seul nouvel essai avec un lot ou un prix différent
   - 🔴 On perd : **on arrête**. Couper la pub, résilier Higgsfield, Metricool et Shopify si la boutique ne sert plus, finir les commandes et les remboursements
4. 3 leçons au journal pour le prochain produit.

Rappel à lui faire : un seul produit qui rate, c'est normal. Le plan protège l'argent pour pouvoir en tester un autre.
