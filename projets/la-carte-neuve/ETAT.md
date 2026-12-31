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

1. Domaine et boîte contact@ : achetés le 31 décembre chez Hostinger. Le domaine attend une vérification manuelle de Hostinger (24 h en général). Ensuite : rattacher la boîte mail au domaine, puis créer contact@ (le propriétaire choisit le mot de passe).
2. Mettre en ligne sur Cloudflare Pages, projet `lacarteneuve` (choix du propriétaire, 31 décembre) : `bash site-salle-et-chambre/mettre-en-ligne.sh public`. Relier `www.lacarteneuve.com` (CNAME chez Hostinger vers lacarteneuve.pages.dev) et renvoyer l'adresse sans www dessus, puis `node paiement.mjs https://www.lacarteneuve.com`. Tester avec un vrai téléphone.
3. Poser la clé PayPal chez l'hébergeur, pour la facture automatique.
4. Lundi 4 ou mardi 5 janvier : le propriétaire paie Outreach2day (10 adresses, carte refusée le 31 décembre) et donne la clé. Brancher les adresses, importer les trois campagnes, envoyer un mail d'essai. Ne plus refaire les aperçus après l'import : leurs adresses changeraient. Sauvegarder alors `sortie/apercus/apercus.json` et `sortie/envoi/`.
5. Mercredi 6 janvier : premier envoi. Le propriétaire a donné son accord le 31 décembre : lancer sans lui redemander.
6. 28 février : retirer les pages d'aperçu.

## Chaque jour d'envoi

Lancer `node site-salle-et-chambre/messages.mjs <jour>` : il donne tous les messages, les fichiers reçus et les visites. Lire contact@, répondre le jour même, retirer les « stop » et leurs pages, noter ouvertures et réponses.
