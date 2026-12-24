# Sources des chiffres

Relevé le **24 décembre 2026**. Plus de 3 mois : revérifier.

## Prix

| Quoi | Prix | Source |
|---|---|---|
| Metricool Starter | 20 €/mois au mois (16 € à l'année). Gratuit = 20 posts/mois | metricool.com/pricing |
| Shopify Basic France | 36 €/mois au mois, 27 € à l'année | shopify.com/fr/tarifs (prix au mois : source secondaire) |
| Shopify, frais de carte | environ 1,5 % + 0,25 € (carte européenne) | source secondaire : sonhoagency.com. À lire dans les réglages Shopify |
| Higgsfield Plus | 39 $/mois = 1 000 crédits, environ 37 € | outil `show_plans_and_credits` |
| Domaine et échantillon | 15 € et 30 € | estimation, à remplacer par le vrai prix |

Tous les prix sont hors TVA.

## Marché

| Quoi | Chiffre | Source |
|---|---|---|
| Clic en Europe, médiane | Shopping 0,38 €, Recherche 0,43 € | smarter-ecommerce.com/en/smec-market-observer/metrics/cpc/ |
| Achats Shopping sur téléphone | environ 75 % | même site, /conversions-and-cost/ |
| Paniers abandonnés | 70 % | baymard.com/lists/cart-abandonment-rate |
| Raisons d'abandon | frais 40 %, livraison lente 20 %, pas confiance 19 %, compte obligatoire 18 %, trop long 17 %, bugs 17 %, retours 13 %, total caché 12 %, carte refusée 10 %, moyens de paiement 9 % | même page (sondage États-Unis) |

Taux d'achat d'une boutique : les moyennes publiées (1,4 à 2,8 %) viennent surtout de blogs américains et de boutiques déjà connues. Une boutique neuve fait souvent moins. **Toujours remplacer par le vrai taux mesuré.**

## Règles

| Quoi | Source |
|---|---|
| Colis hors UE de 150 € ou moins : 3 € par type d'article (depuis le 01/07/2026) + 2 € de frais (depuis le 01/11/2026) | douane.gouv.fr/petits-colis-ce-qui-change-pour-vos-achats-en-ligne |
| Bouton de rétractation, 19/06/2026, articles L.221-21 et D.221-5 du Code de la consommation | entreprises.cci-paris-idf.fr |
| Copier la présentation d'un site = parasitisme, 8 000 € (CA Paris, 07/10/2015, n° 10/11257) | cms.law |
| Fausse identité, expédition cachée, frais cachés = suspension Merchant Center | support.google.com/merchants/answer/6150127 |
| Budget total de campagne | support.google.com/google-ads/answer/15137812 |
| Clarity et cookies en Europe | learn.microsoft.com/en-us/clarity/faq |
| Contenu fait par IA à signaler (règlement européen sur l'IA, article 50) | vérifier aussi les règles de TikTok et Instagram du moment |

## Ce qui est une hypothèse à nous

Les poids « hypothèse » de `mille_clients.py`, le repère de 5 % clic → panier, la réserve de 5 % pour les retours, la part de 70 % de la marge pour la pub, les seuils de recherches et de prix. Les remplacer par ses propres chiffres dès le deuxième lancement.
