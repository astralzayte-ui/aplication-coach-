# Site Salle & Chambre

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

Pas encore fait : le paiement et la réception des demandes (adresses à remplir en haut de `public/site.js`). Le site reste en `noindex` jusque-là.
