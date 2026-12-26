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

Tester la machine à cartes :

```bash
node --test cartes/fabriquer.test.mjs
```

Créer les pages de paiement Stripe (la clé reste dans le coffre de l'environnement, jamais ici) :

```bash
NODE_USE_ENV_PROXY=1 node paiement.mjs https://le-domaine.com
```

Les adresses créées vont dans `liens.json`. Le client y donne son adresse de livraison et son numéro de TVA, puis Stripe lui envoie sa facture.

PayPal : les liens se créent à la main dans le compte PayPal (« Payment Links »), puis s'ajoutent dans `liens.json` :

```json
"paypal": { "50": "https://www.paypal.com/ncp/payment/…", "100": "https://www.paypal.com/ncp/payment/…" }
```

Le choix « PayPal » n'apparaît sur la page de commande que si ces deux liens sont là. PayPal n'envoie pas de facture : il faut en faire une pour chaque vente PayPal, avec le numéro de TVA reçu par le formulaire de commande et la mention d'autoliquidation. Pour essayer avec d'autres liens : `LIENS=/chemin/essai.json node construire.mjs`.

En version `--final`, les deux formulaires (`formulaire` et `commande`) sont reçus par Netlify Forms. Il faut activer la détection des formulaires sur le site Netlify et la notification par email.

Le site reste en `noindex` tant qu'il n'est pas complet.
