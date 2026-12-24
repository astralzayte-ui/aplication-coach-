# Les erreurs d'Ambre Noire — à ne jamais refaire

Chaque ligne : ce qui s'est passé → ce qu'on fait à la place.
Relis la partie de la phase où tu es avant de commencer cette phase.

---

## 1. Produit, prix, marge

- ❌ Marge de 13 à 16 € par vente, alors qu'une vente coûtait 48 à 66 € de pub.
  → ✅ Viser **30 à 40 € de bénéfice net**. Avant de choisir, calculer le coût
  d'un client : prix du clic (Planificateur) ÷ 1 % de clients qui achètent.
  S'il dépasse le bénéfice, le produit est éliminé.
- ❌ Frais de livraison fournisseur sous-estimés (15 à 48 $ par article en
  livraison rapide). → ✅ `scripts/marge.py` avec le vrai frais lu chez
  TeemDrop ; l'estimation du script n'est qu'un ordre d'idée.
- ❌ TVA oubliée dans les premiers calculs. → ✅ La TVA est dans le prix
  affiché : 1/6 du prix part à l'État (TeemDrop la paie via l'IOSS), plus
  **3 € de taxe UE par catégorie et par commande** chez TeemDrop.
- ❌ Variantes « bonnet seul » vendues au prix de l'ensemble complet.
  → ✅ Vérifier le prix **de chaque variante** contre son coût.
- ❌ Le même produit fournisseur importé deux fois, à deux prix (doublon du
  best-seller, moins cher). → ✅ `productVariants(query:"sku:REF*")` avant
  chaque import.
- ❌ Proposer la livraison offerte sur le best-seller (bénéfice 16 → 10 €).
  → ✅ Faire le calcul avant de proposer une offre ; ne pas la reproposer
  quand il a dit non.
- ❌ Un prix changé alors que des vidéos le montraient déjà. → ✅ **Jamais de
  prix dans les vidéos.**

## 2. Fournisseur (TeemDrop)

- ❌ Commencé chez CJ (demandes limitées à 5 par jour, photos refusées pour un
  logo), puis passé chez TeemDrop. → ✅ TeemDrop dès le départ, sauf produit
  absent de son catalogue.
- ❌ 255 produits créés à la main dans Shopify, puis reliés un par un dans
  TeemDrop : ~8 heures, 2 onglets Claude Chrome, recherches lentes, couleurs
  à apparier à la main. → ✅ Pousser les produits **depuis TeemDrop** vers la
  boutique (ils arrivent déjà reliés), puis franciser titres, couleurs, prix et
  descriptions par l'API Shopify. Tester sur 1 produit que la liaison tient
  après les modifications. Sinon : créer avec la référence TeemDrop en SKU et
  relier par lots, avec le prompt « ne t'arrête jamais » d'`outils.md`.
- ❌ La liaison TeemDrop refuse les produits en brouillon. → ✅ Produits en
  **Actif** mais pas publiés sur la boutique en ligne tant qu'ils ne sont pas
  reliés.
- ❌ 8 produits introuvables chez TeemDrop : cachés du site mais restés
  publiés sur Google, Facebook, Instagram, Shop. → ✅ Tout produit non relié
  passe en **Brouillon** (le retrait canal par canal est bloqué).
- ❌ Photos fournisseur avec logo de marque (La Chapelle, brombear, CANNER &
  HENA) ou texte (« genuine leather »). → ✅ Planche-contact de toutes les
  photos avant import ; aucune photo avec un logo.
- ❌ 18 variantes avec des photos sous 500 px → alerte Google. → ✅ Agrandir
  à 1000 px dès l'import (ffmpeg lanczos), avant d'envoyer à Google.
- ❌ Délai promis 5 à 10 jours ; vrai délai 2-5 j d'usine + 3-10 j de
  transport ; 1re commande arrivée en ~3 semaines. → ✅ Afficher **5 à 15
  jours** partout dès le premier jour.
- ❌ Téléphone de la cliente absent : colis bloqué, commande déjà partie,
  adresse plus modifiable. → ✅ Téléphone **obligatoire** au paiement dès
  l'ouverture.
- ❌ Deux systèmes de TVA proposés en même temps (IOSS TeemDrop + accès EAS
  d'un autre) = TVA payée deux fois. → ✅ Un seul : celui de TeemDrop. Ne
  jamais accepter de demande d'accès EAS.
- ❌ Fiches « composition en cours de vérification ». → ✅ Matière lue dans la
  description TeemDrop ; si elle n'y est pas, on ne l'invente pas, on écrit
  la fibre connue sans pourcentage.
- ⚠️ IOSS = seulement pour les colis **jusqu'à 150 €**. Au-dessus, la cliente
  paie la TVA et des frais au livreur. → ✅ Produit unique cher : vérifier
  avec TeemDrop avant, ou garder la commande type sous 150 €.

## 3. Shopify (technique)

- ❌ Livraison changée dans les profils, mais le paiement affichait l'ancien
  tarif : la boutique est en « livraison par marché ». → ✅ `marketUpdate`
  (delivery.shipping) sur le marché France, puis vérifier avec un vrai panier.
- ❌ Import en masse (`bulkOperationRunMutation`) bloqué. → ✅ `productSet`
  par lots ; photos avec `productUpdate(media)` par paquets de 80, données
  dans les variables (requête limitée à 16 384 caractères).
- ❌ `productCreateMedia` / `productDeleteMedia` refusés (obsolètes). →
  ✅ Ajouter : `productUpdate(media:)`. Retirer : `fileUpdate` avec
  `referencesToRemove`. Photo d'une variante : `productVariantsBulkUpdate`
  avec `mediaId`.
- ❌ `publishableUnpublish` bloqué. → ✅ Statut `DRAFT`.
- ❌ `shopPolicyUpdate` refusé (droit manquant). → ✅ Politiques Shopify via
  Claude Chrome.
- ❌ L'ancienne appli « Knowledge Base » du chat est en fin de vie. →
  ✅ Nouvelle base : Canaux de vente > Agentique > Base de connaissances >
  Faits supplémentaires (question en titre, réponse en paragraphe).
- ❌ Filtres « Couleur » incomplets : l'option s'appelait « Color » ou
  « Coloris » selon les fiches. → ✅ Toujours nommer les options **Couleur**
  et **Taille**.
- ❌ Produit taille unique sans option Taille → Google « taille manquante ».
  → ✅ Option « Taille : Taille unique » sur tout vêtement ou accessoire.

## 4. Site et tunnel de vente

- ❌ La photo ne changeait pas avec la couleur ; le clic sur la pub arrivait
  sur la mauvaise couleur. → ✅ Photo par variante + lien de pub avec
  `?variant=` qui ouvre la bonne couleur.
- ❌ Une taille cochée d'office → mauvaises tailles commandées. → ✅ Aucune
  taille présélectionnée, bouton grisé tant qu'elle n'est pas choisie.
- ❌ Panier « livraison calculée au paiement » → surprise → abandon.
  → ✅ Total **avec** la livraison affiché au panier et sur la fiche.
- ❌ Pas de date de livraison. → ✅ « Livrée entre le mar. 29 déc. et le ven.
  8 janv. » calculé (jours ouvrés, heure limite).
- ❌ Bloc d'avis vide affiché (« 0 avis »). → ✅ Caché tant qu'il n'y a pas
  de vrai avis.
- ❌ Deux bulles flottantes (chat + WhatsApp) ; sur iPhone, le chat tombait
  en face du bouton payer. → ✅ Une seule bulle, placée loin du bouton
  d'achat, texte court (« Chat » sur iPhone).
- ❌ Sur téléphone, la barre d'achat collante sans nom de produit. → ✅ Nom
  du produit + prix + bouton dans la barre du bas.
- ❌ Page d'erreur en anglais. → ✅ Page en français qui renvoie vers une
  recherche du produit.
- ❌ Noms de couleurs mal traduits (« Couleur café 2 »). → ✅ Table de
  traduction (`outils.md`) et relecture.
- ❌ Pas de filtres ni de tri ; menu dans le mauvais ordre. → ✅ Filtres
  Taille/Couleur/Prix + tri ; la catégorie qui clique le plus en premier.
- ❌ Bloc « Idée cadeau » laissé après Noël. → ✅ Tout bloc saisonnier a une
  date de fin écrite dans ETAT.md.
- ❌ Pas de guide des tailles. → ✅ Guide simple : taille habituelle ou
  mesures en cm → la bonne taille cochée.
- ❌ Bouton de paiement rapide visible avant le choix de la taille. →
  ✅ Caché tant que la taille n'est pas choisie.

## 5. Légal et confiance

- ❌ Délais différents selon l'endroit (site, panier, Merchant Center, chat,
  politiques). → ✅ **Une seule valeur**, écrite dans ETAT.md, recopiée
  partout ; vérifier les 6 endroits après chaque changement.
- ❌ Page confidentialité qui parlait d'un pixel Meta absent du site.
  → ✅ La page décrit ce que le site fait **vraiment** (vérifier les pixels
  installés avant de l'écrire).
- ❌ Adresse Gmail sur le site et dans les e-mails. → ✅ `contact@<domaine>`
  dès le départ, partout (thème, pages, politiques, chat, expéditeur Shopify).
- ❌ Ancien site resté en ligne avec un paiement actif. → ✅ Ancien site
  redirigé (301) vers le nouveau et clés de paiement supprimées.
- ❌ Relance de panier envoyée à tout le monde = prospection sans accord.
  → ✅ Seulement les abonnées (Shopify Flow, condition « abonné marketing »).
- ❌ Google a bloqué le compte pour « fausse déclaration » au début.
  → ✅ Page « Qui sommes-nous » vraie (société, pays, service client, envoi
  depuis la Chine), mêmes infos partout, identité vérifiée **avant** la pub.
- Ce qu'il a dit « oublie » (médiateur, Refashion, accès EAS) : listé **une
  fois** dans le rapport légal, jamais relancé.

## 6. Google Ads

- ❌ Produits ciblés par une étiquette (custom_label) jamais arrivée chez
  Google → « tous les produits exclus ». → ✅ Cibler par identifiant produit
  (item_id), vérifier dans Google que les produits sont bien « éligibles ».
- ❌ Campagne mise en pause sans repousser la fin → moins de 7 jours.
  → ✅ 7 jours pleins : toute pause repousse la date de fin d'autant.
- ❌ Budget 10 €/jour mais 20 € dépensés un jour. → ✅ Le dire avant :
  Google peut dépenser jusqu'à 2× le budget certains jours.
- ❌ Zone trop petite (Sud-Est sans les grandes villes), pub le week-end
  seulement. → ✅ France entière, 11 h-minuit tous les jours.
- ❌ Clics payés sur des recherches de marques (Zara, H&M, Mango…), d'enfants
  (fille, ado), en espagnol ou portugais. → ✅ Liste de mots exclus posée **dès
  la création** (`f-google-ads.md`), revue chaque jour dans les recherches.
- ❌ 80 % des produits changés d'un coup → la campagne réapprend. → ✅ Choisir
  les produits du test avant de lancer, garder le gagnant quand on change.
- ❌ Aucune vente les premiers jours alors que le site avait encore des
  défauts. → ✅ Site 🟢 avant le premier euro.

## 7. Vidéos et posts

- ❌ Styles inventés. → ✅ Copie du format d'une vidéo à +1 million de vues.
- ❌ Texte écrit à l'écran par la créatrice d'origine recopié (« PARIS
  OOTD »). → ✅ Texte du début = le nom de NOTRE produit.
- ❌ Voix ajoutée sur une vidéo où personne ne parlait ; voix pas calée sur
  les images ; mot coupé (« elle… »). → ✅ Voix seulement si l'originale
  parle ; chaque phrase sur l'image qui la montre ; coupe mot par mot.
- ❌ Musique ajoutée par lui dans TikTok : interdit sur un compte pro.
  → ✅ Musique libre de droits **dans** le montage.
- ❌ Bandes floues en haut et en bas. → ✅ Plein écran 9:16.
- ❌ La voix lit « pull » comme « poule ». → ✅ Écrire « pul » pour la voix.
- « Vérifie » ≠ « refais » : on corrige seulement ce qui est signalé.

## 8. Travailler avec lui

- ❌ Réponses longues, jargon. → ✅ 3 à 5 lignes, la conclusion d'abord.
- ❌ Sessions Claude Chrome qui s'arrêtent toutes les 5 minutes en demandant
  « continue ». → ✅ Prompt avec « ne t'arrête pas, fais toute la liste, pose
  une question seulement si tu es bloqué » + la liste complète d'un coup.
- ❌ Demander à Claude Chrome de capturer des jetons ou le trafic réseau
  (refusé). → ✅ Ne jamais le demander.
- ❌ Lui faire chercher un ancien message. → ✅ Tout ce qu'il peut redemander
  (prompts, liens, listes) est dans ETAT.md.
- ❌ Lui envoyer un lien « bizarre » avec des crochets. → ✅ Liens complets,
  cliquables, sans rien à remplacer.
