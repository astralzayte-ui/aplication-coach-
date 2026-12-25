# Lien Sellbird ↔ TeemDrop

Pour les restaurants et hôtels : lire un site, voir un besoin, trouver le produit TeemDrop, et n'écrire que si le produit est vraiment vendable.

## À qui on écrit

Quatre types d'entreprises, 100 chacun. Ils avancent ensemble, et une entreprise ne reçoit qu'une seule offre.

| Type | Produit proposé |
|---|---|
| Restaurants et hôtels qui reçoivent des groupes | Housses de table, porte-numéros |
| Hôtels | Chaussons jetables |
| Hôtels avec spa ou piscine | Peignoirs gaufrés |
| Restaurants avec carte des vins | Seaux à champagne et à vin |

Un type ne démarre que lorsque son produit est validé. Terrasses, supports de carte et distributeurs de savon attendent (`TYPES` dans `besoins.py`).

## Ce qui est automatique

1. Le lien ajoute les hôtels et restaurants de France, région par région, depuis la [liste officielle DATAtourisme](https://www.data.gouv.fr/datasets/datatourisme-la-plateforme-nationale-des-donnees-touristiques) (gratuite, Licence Ouverte). Les chaînes et les pages Facebook ou Booking sont écartées.
2. Le lien lit jusqu'à 5 pages publiques de chaque site et garde la phrase qui montre un besoin.
3. Il associe ce besoin à un produit TeemDrop **validé**.
4. Sellbird écrit le mail avec ce seul produit, son prix et son délai.
5. Tout mail de prospection sans produit validé et à jour est retenu.
6. Si un prix change, les mails déjà écrits avec l'ancien prix sont annulés et réécrits.

## Installer

```bash
./installer.sh
```

Rien n'est envoyé. Il faut ensuite remplir les « À REMPLIR » de `sellbird.local.yaml` (l'adresse email se remplit toute seule, voir plus bas). L'ordinateur doit rester allumé et avoir un trousseau de mots de passe : Mac, Windows ou Linux avec bureau.

## Vérifier les adresses des entreprises

Sellbird n'écrit qu'à une adresse vérifiée. Sans clé, presque aucune ne l'est et rien ne part. Créer un compte sur [Reoon](https://www.reoon.com/email-verifier/) : 100 vérifications offertes, puis 20 par jour à condition de s'y reconnecter chaque jour, ou 12 $ une seule fois pour 10 000. L'accès pour les logiciels (« Live API ») est ouvert après examen du compte, donc s'y prendre avant le lancement. Ensuite, mettre la clé dans `.env` à la ligne `REOON_API_KEY`. `sellbird teemdrop etat` prévient tant qu'elle manque.

Seules les adresses générales affichées sur le site (contact@, info@, accueil@…) sont utilisées. Une adresse de personne est toujours retenue.

## Brancher les 10 adresses

Elles viennent d'Outreach2day, déjà chauffées. Sur leur site : Mailboxes, tout sélectionner, Export, Download CSV. Puis :

```bash
sellbird teemdrop adresses export.csv
```

Chaque adresse est testée, puis branchée. Les mots de passe vont dans le trousseau de l'ordinateur, et dans `.env` pour l'adresse principale. Rien n'est envoyé. Il faut ensuite supprimer le fichier CSV.

Départ : 5 mails par adresse et par jour, soit 50. Après environ deux semaines sans problème, passer à 100 :

```bash
sellbird teemdrop adresses --par-adresse 10
```

La chauffe continue chez Outreach2day : ses messages arrivent dans les mêmes boîtes, et Sellbird les ignore. S'il y a trop de messages d'erreur (plus de 5 %), Sellbird coupe tous les envois.

## Commandes

| Commande | Effet |
|---|---|
| `sellbird teemdrop analyser <site>` | Les besoins vus sur un site et les produits qui correspondent |
| `sellbird teemdrop chercher` | Ce que TeemDrop propose pour les 10 besoins |
| `sellbird teemdrop etat` | L'avancement des 4 types et les produits prêts |
| `sellbird teemdrop entreprises` | Ajoute tout de suite 400 hôtels et restaurants (sinon c'est automatique) |
| `sellbird teemdrop valider <besoin> …` | Autorise un produit dans les mails |
| `sellbird teemdrop adresses [fichier.csv]` | Branche les adresses achetées, ou change le rythme |

## Pour qu'un produit soit accepté

- coût réel connu : achat, livraison, douane et TVA d'import ;
- marge d'au moins 30 % ;
- échantillon reçu, ou risque assumé avec `--sans-echantillon` ;
- certificat CE pour les produits électriques ;
- stock revérifié tous les 30 jours, sinon les mails attendent.

## Limites

- Un indice n'est pas une preuve : le mail pose une question, il n'affirme rien.
- Le stock et le prix livré de TeemDrop ne sont visibles que dans le compte client.
- Les sites sans texte hors JavaScript ne sont pas lus : ils sont retentés chaque semaine, aucun mail ne part.
