# Site Salle & Chambre

- `public/` : le site (page, style, script, images, polices). Il s'ouvre sans installation.
- `cartes/` : la machine à cartes. Elle transforme un menu (`.json`) en PDF pour l'imprimeur (216 × 303 mm, 3 mm de fond perdu) et en images.
- `societe.json` : le modèle de fiche société pour les pages légales. Ce dépôt est public : les vraies informations vont dans `societe.prive.json`, qui n'est jamais envoyé ici.

```bash
node cartes/fabriquer.mjs cartes/exemples/bistrot.json sortie
```

```bash
node --test cartes/fabriquer.test.mjs
```

Pas encore fait : paiement et formulaire (adresses à remplir en haut de `public/site.js`), pages légales. Le site reste en `noindex` jusque-là.
