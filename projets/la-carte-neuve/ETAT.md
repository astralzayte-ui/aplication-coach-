# La Carte Neuve : où on en est

Mis à jour le 31 décembre 2026. Ce dépôt est public : ni contact de restaurant, ni information privée ici.

## Le projet en une ligne

On redessine la carte d'un petit restaurant à partir de son site, on la lui montre gratuitement, et on la vend imprimée ou digitale.

## Décidé

| Sujet | Choix |
|---|---|
| Cible | Petits restaurants de France, 500 pour janvier |
| Offres (HT) | 79 € digitale seule · 249 € les 50 cartes, digitale offerte · 329 € les 100 · 149 € les 50 corrigées |
| Imprimeur | Doemo, compte normal ; rouvre le 4 janvier 2027. Secours : Ma Bonne Impression |
| Site | Fait maison, hébergement gratuit, domaine `lacarteneuve.com` |
| Paiement | Stripe (carte, Apple Pay, Google Pay) et PayPal |
| Envoi | 10 adresses Outreach2day, 50 mails par jour, du 4 au 29 janvier |
| Google Ads | Non : le clic est trop cher dans cette niche |

## Prêt

- Site complet, essayé sur téléphone et ordinateur : accueil, commande, 500 pages de restaurant, pages légales.
- 516 cartes puristes, une gravure différente pour chacune. 500 avec une adresse email vérifiée.
- Mails : deux objets à comparer, une relance, une version sans lien pour les boîtes Microsoft.
- Réponses prêtes : `marketing/reponses.md`. Stratégie : `marketing/strategie.md`.
- Post et réel du jour 1 : `node marketing/contenu/jour1.mjs`.

## Reste à faire

1. Site en ligne depuis le 31 décembre : https://www.lacarteneuve.com (Cloudflare Pages, projet `lacarteneuve`), essayé de bout en bout. Pour le mettre à jour : `bash site-salle-et-chambre/mettre-en-ligne.sh public`. Le propriétaire doit cliquer sur le lien de confirmation du domaine reçu par email, sinon le domaine peut être suspendu.
2. Boîte contact@ : le domaine et ses réglages mail sont prêts chez Hostinger ; le propriétaire crée la boîte avec son mot de passe. Tester ensuite un mail reçu.
3. Poser la clé PayPal chez l'hébergeur, pour la facture automatique.
4. Les 10 adresses Outreach2day sont payées (31 décembre, renouvellement chaque mois). Il manque la clé. Brancher les adresses, importer les trois campagnes, envoyer un mail d'essai. Ne plus refaire les aperçus après l'import : leurs adresses changeraient. Sauvegarder alors `sortie/apercus/apercus.json` et `sortie/envoi/`.
5. Mercredi 6 janvier : premier envoi. Le propriétaire a donné son accord le 31 décembre : lancer sans lui redemander.
6. 28 février : retirer les pages d'aperçu.

## Chaque jour d'envoi

Lancer `node site-salle-et-chambre/messages.mjs <jour>` : il donne tous les messages, les fichiers reçus et les visites. Lire contact@, répondre le jour même, retirer les « stop » et leurs pages, noter ouvertures et réponses.
