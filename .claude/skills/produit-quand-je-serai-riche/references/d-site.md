# Phase D — Le site parfait

But : quand une cliente clique sur la pub, elle comprend en 3 secondes,
choisit sans hésiter, voit le prix exact et le jour où elle reçoit, et paie
en 2 gestes. Tout est vrai et légal. Règles de conversion détaillées :
skill `site-qui-vend` ; légal : skill `site-legal`.

Sommaire : 1. Boutique · 2. Produits · 3. Fiche produit · 4. Panier et
paiement · 5. Offres · 6. Légal · 7. Service · 8. Audit final

---

## 1. La boutique

- Thème propre et rapide (base Horizon comme Ambre Noire), sections maison
  si besoin. Toujours sur un thème en brouillon, publication avec son oui.
- Domaine branché, marché **France seulement** au départ, euros, français,
  prix TTC.
- Livraison réglée **par marché** (`marketUpdate` → delivery.shipping), un
  seul tarif : nom « Livraison suivie (5 à 15 jours) ». Vérifier avec un vrai
  panier.
  - Produit unique cher : livraison **offerte** (incluse dans le prix).
  - Catalogue : 8,99 €, offerte dès 2 articles (1 commande = 1 colis chez
    TeemDrop, donc le 2e article coûte peu en livraison).
- Paiement : Shopify Payments + PayPal + Apple Pay + Google Pay. Téléphone
  **obligatoire**. Case newsletter **jamais pré-cochée**.
- Pages créées dès le départ (partie 6), e-mail `contact@<domaine>` partout.

## 2. Les produits

**Catalogue (vêtements, accessoires)** : 100 à 200 produits, le même
nombre par catégorie, importés dès la création du site.
**Produit unique** : 1 fiche, ses variantes, 1 ou 2 packs.

Pour chaque produit :
- Référence TeemDrop en SKU ; vérifier `sku:REF*` avant de créer (doublons).
- Titre français = ce que les gens tapent + le détail qui distingue
  (« Machine à espresso portable sans fil 20 bars », « Ensemble sweat à
  capuche doublé polaire femme »).
- Options nommées **Couleur** et **Taille** ; couleurs traduites avec
  `scripts/couleurs.py` ; « Taille unique » si une seule taille.
- Description en 4 blocs : la promesse en 1 ligne · 3 à 5 bénéfices ·
  Matière / dimensions / entretien (vrais, lus chez TeemDrop) · Livraison et
  retours en 2 lignes.
- Photos ≥ 1000 px, sans logo ni texte, une photo par couleur rattachée à sa
  variante. Vêtement : photo mannequin Higgs (toujours la même) en 1re
  image. Objet : photos fournisseur nettes, et une photo « en situation »
  seulement si elle montre exactement le produit.
- Prix en ,90 ; prix de chaque variante vérifié contre son coût.
- Collections : une par catégorie + Nouveautés + Meilleures ventes (remplie
  avec les vrais chiffres, sinon « Nos coups de cœur »).
- Produit non relié à TeemDrop = **Brouillon**.

## 3. La fiche produit (de haut en bas, pensée téléphone)

1. **Photos** : la photo suit la couleur choisie ; le lien de pub
   (`?variant=`) ouvre la bonne couleur. Vidéo si le fournisseur en a une.
2. **Titre** + note d'avis **seulement s'il y a de vrais avis**.
3. **Prix** + une ligne claire : « Livraison offerte » ou « + 8,99 € de
   livraison · offerte dès 2 articles ».
4. **Couleur** (pastilles) et **Taille** (aucune cochée d'office) + lien
   « Guide des tailles » (taille habituelle ou mesures en cm → la bonne
   taille cochée).
5. **Offre en quantité** : 1 · 2 · 3, avec la vraie économie affichée.
6. **Bouton « Ajouter au panier »** grand et contrasté ; paiement rapide
   (Shop Pay, Apple Pay, Google Pay) juste dessous, caché tant que la taille
   n'est pas choisie.
7. **Date de livraison** : « Livrée entre le mar. 29 déc. et le ven. 8 janv. »
   (jours ouvrés, heure limite 14 h).
8. **3 icônes** : Livraison suivie · Retours 14 jours · Paiement sécurisé.
9. **Description** (4 blocs ci-dessus).
10. **Questions fréquentes** du produit : les 5 reproches clients de la
    phase B, avec des réponses vraies.
11. **Avis** (Judge.me), bloc caché tant qu'il est vide.
12. **Barre collante en bas sur téléphone** : nom du produit, prix, bouton.

**Produit unique, en plus** : en haut, la promesse en une phrase et une
démo (vidéo courte ou GIF) ; un tableau « avec / sans » ; les packs ;
la garantie ; la fiche sert d'accueil (le logo et « Acheter » y mènent).

## 4. Panier et paiement

- Total **avec** la livraison, jamais « calculée au paiement ».
- Barre « Plus que X € pour la livraison offerte » (catalogue).
- 1 accessoire proposé (pas plus), champ code promo.
- Même date de livraison que sur la fiche.
- Au paiement : « Livraison suivie (5 à 15 jours) », téléphone obligatoire,
  aucune case cochée d'avance, logos de paiement.
- Page d'erreur en français qui renvoie vers une recherche du produit.

## 5. Les offres (vraies et légales)

- Quantité : -10 % sur le 2e, -15 % sur le 3e (ou livraison offerte dès 2).
  L'économie affichée doit être exacte.
- Packs : produit + accessoire, ou 2 couleurs ; marge recalculée.
- Code de bienvenue (ex. BIENVENUE10) : limité en utilisations, une fois par
  cliente, et la même promo déclarée dans Google Merchant Center.
- Interdits : prix barré jamais pratiqué, compte à rebours ou « stock
  limité » faux, faux avis, « le plus vendu » sans ventes.
- Bloc saisonnier (Noël, fête des mères) : date de fin écrite dans ETAT.md.

## 6. Le légal (passe le skill `site-legal` en entier)

Pages : Mentions légales (société, adresse, e-mail pro, hébergeur Shopify)
· CGV · Formulaire de rétractation · Confidentialité · Livraison · Retours
et remboursements · Qui sommes-nous (marque, société, pays, service client,
expédition depuis la Chine). Liées en bas de chaque page.

À vérifier en plus (leçons d'Ambre Noire) :
- **Délais identiques aux 6 endroits** : fiche, panier, pages, politiques
  Shopify, Merchant Center, réponses du chat.
- Retours : 14 jours sans motif, **frais de retour à la charge de la
  cliente, écrit noir sur blanc** (sinon c'est nous), remboursement sous
  14 jours livraison aller comprise.
- Confidentialité = ce que le site fait vraiment (lister les pixels
  installés avant d'écrire), bandeau cookies si pixel Google.
- Relance de panier : Shopify Flow, seulement si « abonné marketing ».
- Textile : composition. Objet : fabricant + personne responsable UE (GPSR),
  notice et avertissements en français.
- Ancien site éventuel redirigé (301) et son paiement coupé.
- Médiateur, Refashion : listés une fois dans le rapport, pas relancés.

## 7. Le service

- **Chat IA** (Shopify Inbox) : bouton « Posez vos questions », accueil
  « Bonjour ! Je suis l'assistante IA de <marque> ✨ Taille, livraison,
  retours… je vous réponds tout de suite. ». S'il ne sait pas → WhatsApp.
- **15 réponses** dans la Base de connaissances (Agentique > Faits) :
  délai · où voir le suivi (e-mail « Votre commande est en route » + compte
  client) · numéro de suivi · pays livrés · frais de livraison · retours ·
  délai de remboursement · choisir sa taille · matière · moyens de
  paiement · paiement sécurisé · parler à un humain (WhatsApp) · modifier
  ou annuler · colis non reçu · taxes ou douane (aucune, TVA déjà payée).
- **Avis Judge.me** : demande envoyée quand la cliente **a reçu** la
  commande (si l'option « livrée » n'existe pas : « traitée » + le délai
  maximum). Modération manuelle, aucun avis importé ou inventé.

## 8. L'audit « 2000 clientes » (avant toute pub)

1. **Parcours réel sur iPhone** (Playwright, appareil « iPhone 14 », FR) :
   lien de pub avec `?variant=` → fiche → taille → panier → paiement
   (s'arrêter avant de payer). Captures à chaque écran, envoyées.
2. **Vitesse** : chargement de la fiche sur téléphone, poids des images.
3. **La liste d'erreurs** : chaque ligne des parties 3, 4 et 5 de
   `erreurs.md` cochée ✅ ou ❌.
4. **Le légal** : verdict du skill `site-legal`.
5. **Les chiffres** (après les premières visites) : ShopifyQL
   `FROM sessions SHOW sessions, sessions_with_cart_additions,
   sessions_that_reached_checkout, sessions_that_completed_checkout SINCE -30d`.
   Repères : ajout au panier 5-8 %, achat ~1 % en mode.

Verdict : 🟢 tout est bon → tu lui demandes son oui pour mettre en ligne ·
🟠 détails sans risque → tu corriges puis 🟢 · 🔴 → rien ne part.
