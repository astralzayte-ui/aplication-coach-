# Étapes 3 et 4 — Le site, puis les 1000 clients

But : le client clique sur la pub, voit **exactement** ce qu'il cherchait, et rien ne l'empêche de payer.

## 1. Décortiquer les 3 concurrents

Ouvrir chaque site sur téléphone (390 px) puis ordinateur, aller **jusqu'au paiement sans payer**, faire des captures. Remplir :

| Point | Concurrent 1 | 2 | 3 | Chez nous, en mieux |
|---|---|---|---|---|
| Premier écran | | | | |
| Ordre des blocs de la page | | | | |
| Arguments, dans l'ordre | | | | |
| Offre (lot, livraison, garantie) | | | | |
| Preuves (avis, photos clients) | | | | |
| Réponses aux doutes | | | | |
| Paiement (étapes, moyens) | | | | |
| **Ce qui énerve leurs clients** (avis 1-3★) | | | | |

On reprend **l'idée**, on réécrit tout : « ils rassurent sur le délai juste sous le bouton » = oui. Leur phrase, leur photo, leur page à l'identique = non. Paris, 7 octobre 2015 : 8 000 € pour un site qui avait repris la présentation et les fonctions d'un autre.

Test simple : les deux sites côte à côte, est-ce qu'un client pourrait croire que c'est la même boutique ? Si oui, refaire.

## 2. Construire

Dire d'abord si on ajoute le produit à sa boutique actuelle ou si on en ouvre une autre (36 €/mois de plus). Boutique actuelle si le produit colle à sa marque, sinon une nouvelle.

Shopify : charger ses guides (`use_skill` : `starting-a-store`, `editing-themes`, `admin-graphql`) avant de toucher au site. Travailler sur une **copie du thème**, jamais sur celui en ligne. Vérifier avec `theme_screenshot`.

**La page produit, dans cet ordre (téléphone d'abord) :**

1. Vraie photo du produit en usage, puis 5 à 8 autres (détail, taille avec un objet connu, contenu du colis) et une vidéo courte
2. Nom avec **les mots que le client a tapés**
3. Prix tout compris, livraison et **date d'arrivée**
4. Une phrase : le problème réglé
5. Bouton d'achat, visible sans descendre, qui reste en bas de l'écran
6. Sous le bouton : retours, paiement sécurisé, contact
7. 3 bénéfices, puis comment ça marche en 3 images
8. Vrais avis (ou, si boutique neuve : garantie, vraie vidéo, qui on est. Jamais de faux avis)
9. Comparaison honnête avec la solution habituelle
10. Questions fréquentes = les 5 plaintes trouvées chez les concurrents

**L'offre :** proposer un lot (2 pièces, ou produit + accessoire). La pub coûte pareil et la marge monte. Ça peut suffire à rendre le projet rentable.

**Paiement :** sans compte, carte + PayPal + Apple Pay + Google Pay.

**À brancher avant la pub (souvent oublié) :**
- Suivi des achats vers Google Ads (application Google & YouTube de Shopify) + bandeau cookies avec le mode consentement
- Google Merchant Center validé, avec les **mêmes** prix, livraison, retours et adresse que le site. À lancer dès J-10, la validation prend plusieurs jours
- Email de panier abandonné, email de confirmation, page de suivi de colis
- Microsoft Clarity (gratuit) : vidéos des visiteurs et zones cliquées, seulement après accord cookies
- Une adresse email de contact, réponse sous 24 h

## 3. Le légal

Lancer **site-legal** s'il est installé. Sinon, vérifier au minimum : mentions légales, CGV, confidentialité, cookies avec un vrai « Refuser », livraison, retours 14 jours, médiateur de la consommation, prix TTC, et le **bouton de rétractation en ligne** (obligatoire en France depuis le 19 juin 2026 : « renoncer au contrat ici », puis « confirmer la rétractation », puis accusé de réception).

Dire d'où part le colis si ce n'est pas la France. Cacher l'expédition ou l'adresse réelle, inventer une rareté ou des avis = compte Google Merchant suspendu **sans avertissement**.

## 4. Les 1000 clients, 3 passages

Le script ne visite pas le site. **C'est Claude qui visite**, avec un vrai navigateur, et le script compte.

**À chaque passage, jouer ces 10 clients** (chacun en représente 100), du clic sur la pub jusqu'au paiement :

| # | Client | Appareil | Il teste |
|---|---|---|---|
| 1 | Pressé, dans le métro | téléphone, réseau lent | vitesse, premier écran |
| 2 | Méfiant, déjà arnaqué | téléphone | adresse, avis, contact, retours |
| 3 | Comparateur | ordinateur | prix face à Google Shopping et Amazon |
| 4 | Offre un cadeau | téléphone | date de livraison, emballage |
| 5 | 60 ans, lit mal | téléphone, texte agrandi | lisibilité, taille des boutons |
| 6 | Vient de TikTok | téléphone | même produit et même promesse que la vidéo |
| 7 | Pose plein de questions | ordinateur | taille, matière, garantie |
| 8 | Carte refusée | téléphone | message clair, autre moyen de paiement |
| 9 | Change d'avis | ordinateur | rétractation, remboursement |
| 10 | Refuse les cookies | téléphone | tout marche quand même |

**Le déroulé :**

```bash
python3 scripts/mille_clients.py modele > suivi/nom-du-produit/passage1.json
# visiter le site, remplir chaque point : etat = ok | partiel | ko, preuve = capture ou phrase vue
python3 scripts/mille_clients.py test suivi/nom-du-produit/passage1.json
```

- Un « ok » sans preuve est compté « non vérifié ». Ne jamais remplir de mémoire.
- `appareil` : `mobile` si le problème n'existe que sur téléphone.

| Passage | Ce qu'on fait |
|---|---|
| 1 | Tout visiter, noter, corriger **tout** dans l'ordre donné par le script |
| 2 | Repartir de zéro et **revisiter** (une correction casse souvent autre chose). `--avant passage1.json`. Corriger |
| 3 | Dernière visite + **vraie commande test** payée puis remboursée, sur téléphone. `--avant passage2.json` |

Remplir `changements` à chaque passage (ajouté, amélioré, retiré, et pourquoi) : c'est le compte rendu à lui montrer.

Si le passage 3 n'est pas 🟢, continuer jusqu'à 🟢. Le dire tel quel : c'est une **note de blocage**, pas une promesse de ventes.

## 🚦 2 — Feu vert mise en ligne

Montrer : lien d'aperçu, 2 captures (téléphone, ordinateur), notes des 3 passages, tableau ajouté/amélioré/retiré, verdict légal. Puis une question : on met en ligne ?
