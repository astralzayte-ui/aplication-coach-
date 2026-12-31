# Site La Carte Neuve

- `pages/` : le texte de chaque page. `public/` : style, script, images et polices.
- `offres.json` : les prix, les délais et le nombre de retouches, à un seul endroit.
- `societe.json` : le modèle de fiche société. Ce dépôt est public : les vraies informations vont dans `societe.prive.json`, qui n'est jamais envoyé ici.
- `construire.mjs` : assemble le site dans `sortie/site`.
- `cartes/` : la machine à cartes. Elle transforme un menu (`.json`) en PDF pour l'imprimeur (216 × 303 mm, 3 mm de fond perdu) et en images.

Construire le site d'essai :

```bash
node construire.mjs
```

Construire pour la mise en ligne (refuse s'il manque une information sur la société) :

```bash
node construire.mjs --final
```

Fabriquer une carte :

```bash
node cartes/fabriquer.mjs cartes/exemples/bistrot.json sortie
```

Tester la machine à cartes, la facture PayPal et le compteur :

```bash
npm install && npm test
```

Refaire les images du site à partir des cartes d'exemple :

```bash
node cartes/images-du-site.mjs
```

Créer les pages de paiement Stripe (la clé reste dans le coffre de l'environnement, jamais ici) :

```bash
NODE_USE_ENV_PROXY=1 node paiement.mjs https://le-domaine.com
```

Les adresses créées vont dans `liens.json`. Le client y donne son adresse de livraison et son numéro de TVA, puis Stripe lui envoie sa facture.

PayPal : `fonctions/paypal.mjs` crée la facture au moment de la commande (numéro de TVA et autoliquidation compris), puis envoie le client la payer. Elle tourne chez l'hébergeur et lit deux secrets du projet Cloudflare, `PAYPAL_ID` et `PAYPAL_SECRET`, d'une application PayPal limitée à « Invoicing ».

Sans ces clés, ou si PayPal est en panne, le client paie avec les liens simples de `liens.json`. PayPal n'envoie alors pas de facture : il faut la faire à la main, avec le numéro de TVA reçu par le formulaire de commande.

En version `--final`, les quatre formulaires (`formulaire`, `commande`, `retour`, `desinscription`) et leurs fichiers arrivent dans la base Cloudflare D1 `lacarteneuve` (Europe). Ses tables sont dans `fonctions/base.sql`. `functions/api` contient les quatre adresses du site, `fonctions` leur contenu.

Mettre en ligne : `bash mettre-en-ligne.sh` (essai caché sur essai.lacarteneuve.pages.dev), puis `bash mettre-en-ligne.sh public` avec l'accord du propriétaire. C'est gratuit : 500 mises en ligne par mois, visites illimitées, 100 000 formulaires et comptages par jour.

Lire les messages : `NODE_USE_ENV_PROXY=1 node messages.mjs 2027-01-04`. Un message qui ressemble à celui d'un robot est gardé et marqué.

`fonctions/compte.mjs` : le compteur maison. Il compte les ouvertures de page, par jour et par objet de mail (A ou B). Ni cookie, ni adresse IP, ni nom de restaurant.

Carte digitale vendue : `telephone({ ..., mention: 'Carte par La Carte Neuve' })` dans `cartes/telephone.mjs` rend la page complète. La mention est annoncée dans les conditions de vente et se retire sur demande.

Les pages d'aperçu s'effacent à la date `apercus_jusquau` de `offres.json` : ce jour-là, les retirer de l'hébergement.

Seuls l'accueil et « Qui sommes-nous » sont ouverts à Google, et seulement en version `--final`. Les pages des restaurants n'y sont jamais.
