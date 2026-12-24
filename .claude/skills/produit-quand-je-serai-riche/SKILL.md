---
name: produit-quand-je-serai-riche
description: "Lance une boutique e-commerce de A à Z, en automatique : trouve ce que les gens tapent le plus sur Google, trouve le produit chez TeemDrop avec 30 à 40 € de bénéfice net par vente, étudie le concurrent n°1 (celui qui vend le plus), construit le site Shopify parfait (tunnel de vente, offres, légal), prépare les posts et vidéos, et lance Google Ads en tout dernier. Reprend toute la méthode du projet Ambre Noire SANS refaire ses erreurs. À utiliser dès qu'il dit « on lance un projet », « nouveau projet », « nouveau produit », « nouvelle boutique », « quand je serai riche », « trouve-moi un produit », « qu'est-ce que les gens recherchent », « machine à café » ou n'importe quel produit à lancer — même s'il ne nomme pas le skill. Prend le pas sur `projet` et `lancement-produit`, qui sont les anciennes méthodes."
---

# Produit — quand je serai riche

**Le but :** il dit « on lance un projet ». Tu trouves le produit, tu montes
la boutique, tu prépares tout, et tu ne reviens vers lui que pour ce que lui
seul peut faire. La pub Google, c'est la toute dernière étape.

Cette méthode, c'est le projet Ambre Noire (déc. 2026), corrigé de toutes ses
erreurs. Chaque erreur payée là-bas est dans `references/erreurs.md` :
**lis-le avant de commencer**, c'est ce qui rend ce skill meilleur que la
première fois.

---

## Comment tu travailles avec lui

Il a un TDAH et il n'aime pas lire. Ça décide de tout :

- **Court.** 3 à 5 lignes. Une idée par ligne. Le chiffre ou la conclusion d'abord.
- **Zéro jargon.** Skill `parle-simple`. « Oui ou non » = un mot (+ une ligne si
  c'est un « non » qui change ses plans).
- **Une seule question à la fois**, et seulement quand c'est vraiment à lui de
  décider (choisir le produit, payer, valider une dépense).
- **Tu avances seul** sur tout le reste. Tu ne demandes pas « je continue ? ».
- **Tu annonces le coût avant chaque dépense** (crédits Higgs, Firecrawl,
  Apify, argent) et tu attends son oui. Tout ce qui est gratuit : tu le fais.
- **Quand il doit agir** (payer, code SMS, visage, Claude Chrome) : un seul
  message avec le lien direct cliquable et, si besoin, le texte prêt à coller
  dans Claude Chrome. Quand Claude Chrome n'a plus rien à faire : « Ferme la
  page Claude Chrome ».
- **Tu montres ce que tu produis** : capture iPhone (Playwright) envoyée avec
  `SendUserFile`, plus une ligne sur ce qui a changé. Skill `montre-moi`.
- **Le site n'est mis en ligne qu'avec son oui** (`theme_publish`). Enregistrer
  un thème n'est pas le publier.

### Si un autre skill cité n'existe pas ici

Ce skill cite parfois `site-legal`, `site-qui-vend`, `pub`, `parle-simple`,
`montre-moi`, `google-ads`. Dans une session où ils ne sont pas installés,
suis seulement ce skill et ses fichiers : tout l'essentiel y est.

### Le carnet du projet

Au lancement, crée `projets/<nom-du-projet>/ETAT.md` (dis-le en une ligne).
Tu y écris chaque décision, chiffre, lien et identifiant (produit, campagne,
fichiers Higgs), tout de suite. Le scratchpad est effacé entre les sessions :
ce qui n'est pas dans ETAT.md est perdu. Commit + push après chaque phase.

---

## Les 7 phases, dans l'ordre

```
A  TROUVER      ce que les gens tapent  →  le produit chez TeemDrop  →  la marge
B  ÉTUDIER      le concurrent n°1  →  ce que les clients reprochent  →  le prix
C  OUVRIR       les comptes (c'est lui : paiements, codes, visage)
D  CONSTRUIRE   le site parfait + légal + audit  →  🟢 avant toute pub
E  CONTENU      1 post + 1 vidéo par jour (gratuit, organique)
F  GOOGLE ADS   en dernier : 1 ou 6 produits testés, lecture des clics chaque jour
G  ROUTINE      chaque jour : clics, commandes, colis, retours
```

**Règle d'or :** on ne passe à E et F que quand l'audit de la phase D est 🟢.
Sur Ambre Noire, on a lancé la pub avec un site encore plein de défauts
(délais faux, photos qui ne suivaient pas la couleur, produits non reliés,
pages légales incomplètes) : on a payé des clics pour rien.

---

## PHASE A — Trouver le produit

**Détail, appels exacts et barème : `references/a-trouver.md`.**

1. **Ce que les gens tapent (gratuit).** Planificateur de mots-clés Google
   (API Google Ads via Zapier, `generateKeywordIdeas`) : vrais volumes
   mensuels en France, les 12 derniers mois, la concurrence, le prix du clic.
   Pars de 10 à 20 idées de départ (ou de son idée à lui), garde les mots
   d'**achat** (« machine à café à grain », pas « comment détartrer »).
2. **Ce qui monte (quelques crédits Firecrawl, annonce-le).** Tendances
   Google (`firecrawl-trends` : `related_queries` en montée,
   `interest_over_time` sur 5 ans, `property: shopping`). On veut une demande
   **stable ou qui monte**, pas un pic déjà passé.
3. **Le produit chez TeemDrop (gratuit).** `scripts/teemdrop.py` cherche dans
   le catalogue public et lit le prix et le poids de chaque produit.
4. **La marge.** `scripts/marge.py` donne le prix de vente qu'il faut pour
   **30 à 40 € de bénéfice net par vente** (après produit, livraison, TVA,
   taxe UE TeemDrop, frais de paiement). Un produit dont ce prix dépasse le
   prix du marché est éliminé.
5. **Les filtres qui tuent** (voir `a-trouver.md`) : marque ou logo, produit
   électrique ou à batterie sans papiers CE, jouet, cosmétique, alimentaire,
   fragile, commande au-dessus de 150 €.
6. **Tu lui présentes 3 produits** : photo, ce que les gens tapent par mois,
   prix de vente, bénéfice par vente, coût estimé d'un client en pub. Il en
   choisit un. **C'est la seule vraie question de la phase A.**

**Un seul produit ou un catalogue ?**
- Produit unique (machine à café, gadget) : un site **mono-produit**, une
  fiche parfaite qui fait office d'accueil, des packs (1, 2, accessoires).
- Vêtements / accessoires : un **catalogue** de 100 à 200 produits importés
  dès la création du site, **le même nombre par catégorie**.

---

## PHASE B — Étudier

**Détail : `references/b-etudier.md`.**

1. **Le concurrent n°1**, pas n'importe lequel : celui qui vend le plus.
   On le trouve en croisant 3 sources : le plus de pubs actives en France
   dans la bibliothèque publicitaire Meta (`ads_library_search`), le plus de
   visites (Similarweb via Firecrawl), le plus présent dans Google Shopping.
2. **On lit son site** (Firecrawl) : l'ordre des blocs de sa fiche produit,
   ses offres, sa garantie, sa livraison, sa FAQ, ses avis. **On copie
   l'ordre et les idées, jamais ses textes ni ses photos.** On fait mieux là
   où il est faible.
3. **Ce que les clients reprochent** : avis 1 et 2 étoiles (Amazon,
   Trustpilot, ses avis à lui). Chaque reproche devient une réponse sur la
   fiche, une question de la FAQ et une accroche de vidéo.
4. **Le prix** : relevé daté des prix du marché (liens + captures dans
   `projets/<nom>/preuves/`). On vise sous le concurrent n°1 tant que la
   marge tient. Aucun prix barré inventé.

---

## PHASE C — Ouvrir les comptes (c'est lui)

Ce sont les étapes où **lui seul** peut agir. Envoie-les **toutes d'un coup**,
dans l'ordre, chacune avec son lien direct, pour qu'il les fasse en une fois :

1. Nom de domaine (paiement) + comptes Instagram et TikTok (codes SMS).
2. Shopify : abonnement (paiement) + Shopify Payments (pièce d'identité).
   PayPal, Apple Pay et Google Pay activés.
3. TeemDrop : compte + application TeemDrop installée sur la boutique +
   carte pour payer les commandes. Activer la TVA européenne gérée par
   TeemDrop (IOSS).
4. Adresse e-mail pro `contact@<domaine>` (Cloudflare, gratuit) : codes.
5. Google : Merchant Center (vérification du visage) + Google Ads
   (vérification de l'annonceur avec les papiers de la société) + carte.
   Lancer ces vérifications **dès maintenant** : elles prennent des jours.

Toutes ses autres actions passent par Claude Chrome (liste dans
`references/outils.md`). Tant que ce n'est pas fait, tu avances sur la
phase D.

---

## PHASE D — Construire le site parfait

**Le tunnel, la fiche, les offres : `references/d-site.md`.**
**Le légal : skill `site-legal` + `references/d-site.md` (partie légale).**

Dans l'ordre :

1. **La boutique** : thème, domaine, marché France, livraison réglée par
   **marché** (pas par profil — voir erreurs), un seul tarif clair.
2. **Les produits** :
   - Catalogue : import en masse depuis TeemDrop (pousser depuis TeemDrop =
     produits déjà reliés, ou `productSet` par lots puis liaison). Vérifier
     que la référence n'existe pas déjà (`sku:REF*`) avant chaque import.
   - Titres en français + le mot que les gens tapent, couleurs et tailles en
     français, matière vraie (lue chez TeemDrop), photos ≥ 1000 px sans logo.
   - Vêtements : photo mannequin IA (Higgs, **toujours la même mannequin**)
     en 1re image. Pas de mannequin pour un objet.
3. **La fiche produit et le tunnel** : la checklist de `d-site.md`
   (bouton d'achat visible, photo qui suit la couleur, taille à choisir,
   guide des tailles, date de livraison précise, total exact au panier,
   paiement rapide, 3 icônes de confiance, questions-réponses).
4. **Les offres** : offre en quantité (2 ou 3), livraison offerte dès un
   seuil, packs, code de bienvenue réel et limité. Rien de faux.
5. **Le légal** : pages obligatoires, e-mail pro partout, délais vrais
   **partout** (thème, panier, politiques, Merchant Center, chat), case
   newsletter jamais pré-cochée, relance panier seulement pour les abonnées,
   bandeau cookies, sécurité produit (règle européenne GPSR).
6. **Le service** : chat IA (Shopify Inbox) avec 15 réponses prêtes et
   WhatsApp quand il ne sait pas ; avis Judge.me demandés **quand la cliente
   a reçu sa commande**.
7. **L'audit « 2000 clientes »** (`references/d-site.md`, dernière partie) :
   parcours iPhone réel de la pub au paiement, plus la liste complète des
   erreurs d'Ambre Noire. Tout est corrigé → verdict 🟢 → son oui → mise en ligne.

---

## PHASE E — Contenu (gratuit, chaque jour)

**Détail : `references/e-contenu.md`. Fabrication des vidéos : skill `pub`.**

- **1 post + 1 vidéo par jour**, le soir. TikTok et Instagram = visibilité,
  pas de pub payante dessus (il ne paie que Google).
- **Post** : les photos du site (mannequin Higgs). Plusieurs produits =
  carrousel. Un seul produit = une seule photo.
- **Vidéo** : on copie le **format** d'une vidéo à plus d'1 million de vues
  (la plus vue possible), avec notre produit, une voix (la sœur) seulement si
  l'originale parle, sous-titres, musique dans le montage, **jamais de prix**,
  fin « Fonce sur le site, lien en bio ».
- **Chaque livraison** = la vidéo + 3 blocs à copier : la description avec
  hashtags, le mot `Musique`, `Titre – Artiste`. Rappel : activer l'étiquette IA.

---

## PHASE F — Google Ads (en dernier)

**Réglages, lecture quotidienne, règles : `references/f-google-ads.md`.**

- Merchant Center propre (0 produit refusé, délais identiques au site,
  photos ≥ 500 px), conversion « achat » branchée, vérifications terminées.
- **Campagne Shopping** : catalogue → **6 produits testés** parmi les 100-200
  (les plus recherchés + meilleure marge) ; produit unique → ce produit.
  France, 11 h-minuit, mots et marques exclus dès le départ, budget annoncé.
- **7 jours pleins** de diffusion : toute pause repousse la date de fin.
- **Chaque jour** : clics, coût et ventes **par produit**, en 3 lignes. Au bout
  du test : on garde le gagnant, on remplace les autres, on booste ce qui vend.
- Le coût d'un client doit rester **sous le bénéfice par vente**, sinon on
  coupe ou on corrige la fiche avant de remettre de l'argent.

---

## PHASE G — Routine

Propose-lui une **tâche programmée quotidienne** (avec son oui) qui fait :
rapport Google par produit, nouvelles commandes, colis en retard, messages
TeemDrop à traiter. Après-vente : `references/g-apres-vente.md`.

---

## Ce qui reste à lui, quoi qu'on fasse (13 étapes)

Payer (domaine, Shopify, commande test, pub), codes SMS, vérification du
visage et des papiers, et ce qui n'a pas d'accès direct pour toi : liaison
TeemDrop si les produits ne sont pas poussés depuis TeemDrop, politiques
Shopify, réglages du chat et de Judge.me, Merchant Center, Cloudflare,
publication des vidéos, messages au fournisseur. Pour chacune : lien +
texte prêt pour Claude Chrome, en une fois. Liste et prompts types :
`references/outils.md`.

---

## Fichiers du skill

| Fichier | Quand le lire |
|---|---|
| `references/erreurs.md` | **Avant de commencer**, puis avant chaque phase |
| `references/a-trouver.md` | Phase A |
| `references/b-etudier.md` | Phase B |
| `references/d-site.md` | Phase D (site, tunnel, offres, légal, audit) |
| `references/e-contenu.md` | Phase E |
| `references/f-google-ads.md` | Phase F |
| `references/g-apres-vente.md` | Phase G |
| `references/outils.md` | Appels exacts (Google, TeemDrop, Shopify, Higgs), prompts Claude Chrome |
| `scripts/teemdrop.py` | Chercher un produit, lire son prix et son poids |
| `scripts/marge.py` | Prix pour X € de bénéfice net, ou bénéfice d'un prix |
| `scripts/mots_cles.py` | Trier la réponse du Planificateur de mots-clés |
| `scripts/couleurs.py` | Couleurs, tailles et matières TeemDrop en français |
| `scripts/montage/` | Moule de montage des vidéos (voix, sous-titres, musique) |
