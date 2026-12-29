# La société, les paiements, la banque

Toutes les boutiques sont au nom de la même société. Recopie ces infos
**à l'identique** partout (site, Google, Shopify, fournisseur) : Google a déjà
bloqué un compte pour « fausse déclaration » quand elles différaient.

---

## 1. La société

| | |
|---|---|
| Nom | **Onyx Street Wear LLC** |
| Forme | LLC (société américaine) |
| État | Wyoming, USA |
| Créée le | 07/08/2026 |
| Numéro d'enregistrement | 2026-002050731 |
| EIN (numéro fiscal US) | 98-1962343 |
| Adresse | 30 N Gould St Ste R, Sheridan, WY 82801, USA |
| Service client | depuis le Maroc · WhatsApp +212 786 496 999 |
| E-mail | `contact@<domaine de la boutique>` (voir partie 4) |

La marque (nom de la boutique) change à chaque projet ; la société reste.
Dans les pages : « <Marque> est une marque d'Onyx Street Wear LLC ».

## 2. Les papiers qui marchent (testés sur Ambre Noire)

- **Vérification de l'annonceur Google Ads** : lettre de l'IRS « 147C »
  (elle prouve l'EIN) + photo du passeport. Validée le 22/12/2026.
  - Type de compte : **organisation**. Mention publicitaire : « ONYX STREET
    WEAR LLC, United States ».
  - L'adresse est celle de la LLC (USA), même si sa pièce d'identité porte
    une adresse au Maroc : c'est normal, on ne la change pas.
- **Merchant Center** : vérification du visage (lui), page « Qui sommes-nous »
  vraie, mêmes nom, adresse et e-mail que le site.
- **Shopify Payments** : au nom de la LLC, adresse US, EIN, pièce d'identité.
- Ces fichiers sont chez lui. Quand il faut les envoyer, dis lequel en une
  ligne (« la lettre 147C + une photo du passeport, c'est tout »).

## 3. Encaisser l'argent (comme sur Ambre Noire)

Moyens de paiement à activer, tous, dès l'ouverture :
- **Shopify Payments** (cartes) — l'adresse de la boutique est l'adresse US
  de la LLC. Il le fait lui-même : pièce d'identité + compte bancaire de la
  LLC pour recevoir les versements.
- **Shop Pay, Apple Pay, Google Pay** : s'activent avec Shopify Payments.
- **PayPal** (compte Business au nom de la LLC) : déjà actif sur Ambre Noire,
  le même compte peut servir pour la nouvelle boutique.

Ce qui est à lui, toujours :
- **Brancher son compte bancaire** (versements Shopify, PayPal, Google Ads,
  carte du fournisseur). Tu lui donnes le lien direct de la page, lui tape.
- Tu n'as **jamais** accès à sa banque, et tu ne crées **jamais** de clé de
  paiement capable de déplacer de l'argent (Stripe ou autre). Lecture seule
  au maximum.
- Avant de dire qu'un moyen de paiement manque, regarde la vraie page de
  paiement de la boutique (PayPal était déjà actif alors qu'on croyait que non).

Vérifier ce qui est actif : `shop { paymentSettings { supportedDigitalWallets } }`
dans l'API Shopify, puis un vrai panier jusqu'à la page de paiement (Playwright).

## 4. L'e-mail pro (gratuit, Cloudflare)

`contact@<domaine>` → redirigé vers sa boîte Gmail par le routage e-mail de
Cloudflare. Mis **partout** dès le départ : thème, pages, politiques Shopify,
e-mail client Shopify (à vérifier par le lien reçu), chat, Merchant Center.
L'e-mail du **propriétaire** du compte Shopify reste son Gmail.
Prompt Claude Chrome : `outils.md`, partie « E-mail pro ».

## 5. Les taxes (à faire confirmer par un comptable, toujours le dire)

- **Union européenne** : TVA dès la 1re vente (société hors UE, aucun seuil).
  Colis jusqu'à 150 € : le fournisseur la paie via son **IOSS** (TeemDrop le
  fait). Un seul système : ne jamais accepter une demande d'accès « EAS »
  ou un 2e intermédiaire (TVA payée deux fois).
- **Royaume-Uni, USA, Canada** : voir `pays.md`.
- La société est imposée aux USA ; lui l'est là où il vit. Tu ne tranches
  pas : tu dis « à vérifier avec un comptable » en une ligne.

## 6. Les pages légales : partir du modèle

Les pages d'Ambre Noire sont validées. Pour une nouvelle boutique, lis-les
(Firecrawl ou curl) et recopie-les en changeant : marque, domaine, délais,
produit, pays, et ce que le site fait vraiment (pixels, newsletter).

- https://ambrenoireparis.com/pages/mentions-legales
- https://ambrenoireparis.com/pages/cgv
- https://ambrenoireparis.com/pages/formulaire-de-retractation
- https://ambrenoireparis.com/pages/confidentialite
- https://ambrenoireparis.com/pages/livraison
- https://ambrenoireparis.com/pages/retours-et-remboursements
- https://ambrenoireparis.com/pages/qui-sommes-nous
- https://ambrenoireparis.com/pages/contact

Hébergeur à citer dans les mentions légales (France / UE) : Shopify
International Limited, Victoria Buildings, 2e étage, 1-2 Haddington Road,
Dublin 4, D04 XN32, Irlande. Vérifie l'adresse sur le site de Shopify au
moment du lancement.

Hors France : les pages changent (langue, droit du pays). Voir `pays.md`.
