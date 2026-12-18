---
name: pub-machine
description: La machine à pubs d'Ambre Noire — 10 vidéos sur 5 jours, on garde la gagnante, on en refait 10 variantes, et on recommence. À utiliser dès que Julien dit « commence la pub », « lance la machine », « la suite de la machine », « quelle vidéo a gagné », « fais les variantes », ou envoie sa liste de 10 vidéos choisies.
---

# La machine à pubs

Le principe, en une ligne : **10 vidéos sur 5 jours → on garde la meilleure → 10 variantes d'elle → on garde la meilleure → etc.**

## Les fichiers

- `marque/machine-pubs.md` : l'état de la machine (tour en cours, les 10 vidéos modèles choisies, ce qui est fait, ce qui a gagné). **Le lire avant tout. Le mettre à jour après chaque pub.**
- `marque/etiquettes-videos.md` : la liste des 76 vidéos concurrentes à plus d'1 million de vues (lien + vues), les pubs déjà faites et les musiques déjà utilisées.

## Tour 1 : les 10 vidéos

1. Julien choisit 10 vidéos dans la liste des 50 (marque/machine-pubs.md, « Les 50 »). Les noter dans « Tour en cours ».
2. Quand il dit **« commence la pub »** : prendre la 1re vidéo pas encore faite de la liste (n'importe laquelle, sauf s'il en nomme une).
3. Rythme : **2 vidéos par jour, 5 jours** (midi et 20 h).
4. Pour chaque vidéo, refaire **la même idée** avec un de nos produits, **jamais une copie à 100 %**. Choisir un produit qui va avec la vidéo (robe pour une vidéo robe…) et qui n'a pas encore eu sa pub dans ce tour.

## Fabriquer une pub (le moule validé)

- **Texte d'abord** : envoyer le texte de la voix à Julien, attendre son « validé ». Jamais de prix dans la voix, finir par « Disponible en bio, Ambre Noire Paris. »
- **Voix de la sœur** (`REF=ref/voix_soeur_hd.wav`, `voixsure.py`) ; écrire « pul » pour « pull ».
- **Vidéo** Higgs Field : image de départ (`gpt_image_2_6`, 1 crédit) puis `kling3_0` 10 s en 9:16 (20 crédits). Mannequin de la boutique en image de fin.
- Format déballage : le vêtement sort **plié** d'un **sachet gris simple**, on le déplie, puis la mannequin le porte.
- **Musique** Epidemic : une **nouvelle** à chaque pub (vérifier la liste des musiques déjà utilisées).
- Montage : `outils/pubs/build.sh` (sous-titres, titre du haut **20 caractères max**, carte « Lien en bio »).
- Vérifier les images clés et la voix avant d'envoyer. Envoyer la vidéo + description Insta/TikTok + 5 hashtags + texte alternatif. Rappeler de cocher « contenu IA ».
- Coût : environ **21 crédits Higgs par vidéo**. Annoncer le coût avant de lancer.

## Choisir la gagnante (fin du jour 5)

1. Relever les chiffres de chaque vidéo : vues, likes, partages, enregistrements, commentaires (Apify ou captures de Julien), et les visites du site (Shopify, `utm_source`).
2. **Gagnante = celle qui amène le plus de visites sur le site.** À égalité : le plus de partages + enregistrements par vue. Les vues seules ne suffisent pas.
3. Dire à Julien en 3 lignes : la gagnante, pourquoi, les chiffres.

## Tour suivant : les 10 variantes

À partir de la gagnante, faire 10 variantes en changeant **une seule chose à la fois** :
- 3 variantes de **la phrase d'accroche** (les 3 premières secondes)
- 3 variantes du **produit** (même idée, autre vêtement)
- 2 variantes du **décor** (rue de Paris, chambre, café…)
- 2 variantes de **la fin** (autre phrase, autre plan final)

Même rythme : 2 par jour, 5 jours. Puis on choisit la nouvelle gagnante, et on recommence.

## Règles

- Ne jamais dépenser de crédits sans le « vas-y » de Julien pour la pub du jour.
- Jamais de faux avis, de fausse cliente, de faux prix barré.
- Toujours mettre à jour `marque/machine-pubs.md`.
