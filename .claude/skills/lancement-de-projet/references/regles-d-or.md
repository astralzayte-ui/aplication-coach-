# Les règles d'or — ce qu'on fait, à chaque projet

Tout ce qu'Ambre Noire nous a appris, écrit comme **la bonne façon de
faire**. Relis la partie de la phase où tu es avant de la commencer.
Entre parenthèses : ce qui l'a prouvé, pour comprendre pourquoi.

---

## 1. Produit, prix, marge

- Vise **30 à 40 € de bénéfice net par vente**. Avant de choisir, calcule le
  coût d'un client : prix du clic ÷ 1 % d'achat. Il doit rester sous le
  bénéfice. (Ambre Noire : 13-16 € de bénéfice pour 48-66 € de pub par vente.)
- Compare **notre prix livré** aux prix de Google Shopping du pays. Si le
  même produit est 2× moins cher livré en 1-2 jours (Amazon), prends un autre
  produit ou donne une vraie raison : pack, garantie, livraison rapide.
  (367 clics, 0 vente : jogging à 47,89 € livré en 5-15 j contre 20 € sur Amazon.)
- Prends le **vrai** frais de livraison chez le fournisseur ; l'estimation
  du script n'est qu'un ordre d'idée.
- La taxe du pays est dans le calcul (`scripts/marge.py --pays`).
- Vérifie le prix **de chaque variante** contre son coût (un « bonnet seul »
  était vendu au prix de l'ensemble).
- Calcule une offre avant de la proposer ; ce qu'il a refusé, ne le repropose pas.
- **Aucun prix dans les vidéos** : le prix peut changer, la vidéo reste.

## 2. Fournisseur et import

- Règle la **monnaie du compte fournisseur = monnaie de la boutique** avant
  de pousser un produit. (4 produits arrivés à 649-779 « € », en dirhams.)
- Pousse les produits **depuis l'appli du fournisseur** (ils arrivent déjà
  reliés), puis traduis tout de suite : prix, titre, options, valeurs,
  description, collections. Vérifie sur le vrai site. (255 produits reliés à
  la main = 8 heures et 2 onglets Claude Chrome.)
- Produit pas encore relié : actif mais non publié. Jamais relié : brouillon.
- Planche-contact de toutes les photos avant import : aucune avec un logo ou
  un texte de marque. Photos agrandies à **1000 px** dès l'import.
- Affiche le **délai réel maximum** dès le premier jour (Chine → France :
  « 5 à 15 jours »). (Promis 5-10 j, 1re commande arrivée en ~3 semaines.)
- **Téléphone obligatoire** au paiement (un colis bloqué sans téléphone,
  adresse plus modifiable une fois expédié).
- **Un seul** système de TVA : celui du fournisseur. Refuse toute demande
  d'accès « EAS ».
- Matière, dimensions, puissance : lues chez le fournisseur. Si elles n'y sont
  pas, on ne les invente pas.
- Un produit qui a des règles (électrique, cosmétique…) : papiers demandés
  **avant** de le choisir (`a-trouver.md` partie 5).

## 3. Shopify, côté technique

- Livraison réglée **sur le marché** (`marketUpdate` → delivery.shipping),
  puis vérifiée avec un vrai panier.
- Créer : `productSet` par lots de 5-10. Photos : `productUpdate(media:)` par
  paquets de 80. Photo d'une variante : `productVariantsBulkUpdate` + `mediaId`.
  Retirer une photo : `fileUpdate` avec `referencesToRemove`. Cacher : statut
  `DRAFT`. Prix de 100+ variantes : un seul `productVariantsBulkUpdate` par
  produit, les identifiants dans les variables.
- Options toujours nommées **Couleur** et **Taille** (ou le vrai nom :
  Contenance, Modèle…) sur toutes les fiches, sinon les filtres sont
  incomplets. Vêtement taille unique : « Taille : Taille unique ».
- L'API refuse un champ « obsolète » : cherche le nouveau dans le schéma
  (`graphql_schema`) et réessaie sans lui demander.
  Ex. `collectionUpdate(collection:)` et non `input:` ; collections : `sources`.
- Politiques Shopify, réglages du paiement, chat, Judge.me : Claude Chrome.
- Chat : la **nouvelle** Base de connaissances (Canaux de vente > Agentique >
  Base de connaissances > Faits supplémentaires).
- Thème : `theme_bash` est lent (attends 20-60 s entre deux appels) ;
  enregistrer n'est pas publier ; `theme_publish` seulement avec son oui.

## 4. Site et tunnel de vente

- Une photo par variante, et le lien de pub avec `?variant=` ouvre la bonne.
- Aucune option cochée d'office ; bouton grisé tant qu'elle n'est pas choisie ;
  paiement rapide caché tant qu'elle n'est pas choisie.
- Total **avec** la livraison sur la fiche et au panier.
- Date de livraison précise (« Livrée entre le mar. 29 déc. et le ven. 8 janv. »).
- Avis : bloc **et** appli Judge.me coupés jusqu'au 1er vrai avis (la page
  s'allège de 0,8 Mo), rallumés à ce moment-là. Aucun avis inventé.
- Une seule bulle (chat), loin du bouton d'achat, « Chat » sur iPhone.
- Barre collante en bas sur téléphone : nom du produit + prix + bouton.
- Page d'erreur dans la langue du site, qui renvoie vers une recherche.
- Filtres (appli Search & Discovery) et tri ; le menu dans l'ordre des clics.
- Bloc saisonnier (Noël, fête des mères) : date de fin écrite dans ETAT.md,
  retiré à la date.
- Un guide de choix : tailles (taille habituelle ou cm → la bonne cochée)
  pour un vêtement ; dimensions, compatibilité, contenance pour un objet.
- Photo de mannequin IA : petite mention grise sous la photo « Mannequin
  virtuel (IA) · produit réel ».
- Survol des liens : texte qui passe en gras (on voit qu'on est dessus).

## 5. Être trouvé sur Google (gratuit)

- Search Console branchée et sitemap envoyé dès l'ouverture ; vérifie
  l'indexation (`site:domaine` dans Google).
- Chaque collection a son titre et sa description pour Google
  (`collectionUpdate(collection:{id, seo:{title, description}})`).
- Chaque image a une description (le nom du produit) : 0 image sans.
- La description de l'accueil donne le vrai délai et ce qu'on vend.
- Les fiches ont les données produit (le thème le fait : à vérifier).

## 6. Légal et confiance

- **Un seul délai**, écrit dans ETAT.md et recopié partout : fiche, panier,
  pages, politiques Shopify, Merchant Center, chat, **questions des fiches**
  (champs produit), description de l'accueil. Après chaque changement,
  cherche l'ancienne valeur partout (thème, champs des produits, pages).
- La page confidentialité décrit ce que le site fait **vraiment** (liste les
  pixels installés avant de l'écrire).
- `contact@<domaine>` partout dès le départ (`societe.md`).
- Ancien site éventuel redirigé vers le nouveau, clés de paiement supprimées.
- Relance de panier : seulement aux abonnées (Shopify Flow).
- Case newsletter **jamais** cochée d'avance.
- « Qui sommes-nous » vraie (société, pays, service client, d'où part le
  colis), mêmes infos partout, identité vérifiée chez Google **avant** la pub.
- Ce qu'il a dit d'oublier : listé une fois dans le rapport, jamais relancé.

## 7. Google Ads

- Cible les produits par **identifiant** (item_id) et vérifie chez Google
  qu'ils sont « éligibles ».
- **7 jours pleins** de diffusion : toute pause repousse la date de fin.
  Mettre en **pause**, jamais supprimer (la campagne garde sa mémoire).
- Google peut dépenser **jusqu'à 2× le budget** un jour donné : pour ne
  jamais dépasser X € par jour, mets un budget de X/2. Dis-le avant.
- Le pays entier, 11 h-minuit tous les jours.
- Mots exclus posés **à la création** (marques, hors cible, autres langues),
  puis complétés chaque jour en lisant les recherches.
- Produits du test choisis avant de lancer ; on n'en change que 1 ou 2 à la fois.
- Le budget va sur le produit qui clique le plus (Ambre Noire : le jogging
  polaire faisait 2× plus de clics que tout le reste).
- **Règle d'arrêt** : le test dure **2 semaines, à 70 € par semaine**
  (140 € en tout). Aucune vente au bout des 2 semaines → on arrête ce
  produit et on en lance un autre.
- Site 🟢 avant le premier euro.

## 8. Vidéos et posts

- On copie le **format** d'une vidéo à plus d'1 million de vues (la plus vue).
- Le texte du début = le nom de NOTRE produit (jamais celui de la créatrice).
- Voix seulement si l'originale parle ; chaque phrase sur l'image qui la
  montre ; coupe mot par mot ; mots écrits comme ils se prononcent (« pul »).
- Musique libre de droits **dans** le montage (compte pro TikTok = pas de
  musique ajoutée dans l'appli).
- Plein écran 9:16, sans bandes floues.
- « Vérifie » = on corrige seulement ce qui est signalé.

## 9. Travailler avec lui

- 3 à 5 lignes, la conclusion d'abord, zéro jargon.
- Prompt Claude Chrome : « fais toute la liste sans t'arrêter » + la liste
  complète d'un coup (`outils.md`). Quand c'est fini : « Ferme la page
  Claude Chrome ».
- Ne jamais demander à Claude Chrome de capturer des jetons ou le trafic réseau.
- Tout ce qu'il peut redemander (prompts, liens, listes) est dans ETAT.md.
- Liens complets et cliquables, rien à remplacer.
- Un message envoyé au fournisseur → tâche programmée qui vérifie la réponse
  toutes les 3 heures et s'arrête quand elle arrive.
- Tu montres ce que tu fais : capture iPhone + une ligne sur ce qui a changé.
