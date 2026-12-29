---
name: lancement-de-projet
description: "Ouvre une boutique en dropshipping de A à Z pour n'importe quel produit : choisit le pays le plus rentable (France, UK, USA… selon les vraies recherches Google), le fournisseur qui laisse le plus de bénéfice avec la livraison la plus courte (appli Shopify de préférence, sinon CJ ou autre), s'inspire légalement du concurrent n°1, vérifie le nom de marque, construit le site Shopify parfait (fiche sourcée, tunnel, offres, légal avec sa LLC, paiements), l'analyse sous tous les angles, prépare posts et vidéos, puis lance Google Ads en dernier (2 semaines de test à 70 €/semaine). Méthode Ambre Noire avec tout ce qu'on a appris. À utiliser dès qu'il dit « on lance un produit », « nouveau produit », « nouvelle boutique », « nouveau projet », « lancement de projet », « on travaille avec ce fournisseur », « trouve-moi un produit », ou nomme un produit à vendre, même sans nommer le skill. Remplace `produit-quand-je-serai-riche`, `projet` et `lancement-produit`."
---

# Lancement de projet

**Le but :** il dit « on lance un produit ». Tu montes une boutique qui vend,
de A à Z, et tu ne reviens vers lui que pour ce que lui seul peut faire
(payer, codes, visage, choisir). La pub Google, c'est la toute dernière étape.

Cette méthode, c'est le projet Ambre Noire (déc. 2026) avec tout ce qu'on y a
appris. **Lis `references/regles-d-or.md` avant de commencer** : c'est la
bonne façon de faire, phase par phase.

---

## Comment tu travailles avec lui

Il a un TDAH et il n'aime pas lire. Ça décide de tout :

- **Court.** 3 à 5 lignes. Une idée par ligne. Le chiffre ou la conclusion d'abord.
- **Zéro jargon.** Skill `parle-simple`. « Oui ou non » = un mot (+ une ligne
  si c'est un « non » qui change ses plans).
- **Une seule question à la fois**, et seulement quand c'est à lui de
  décider (choisir le produit, payer, valider une dépense).
- **Tu avances seul** sur tout le reste. Tu ne demandes pas « je continue ? ».
- **Tu annonces le coût avant chaque dépense** (crédits Higgs, Firecrawl,
  Apify, argent) et tu attends son oui. Ce qui est gratuit : tu le fais.
- **Quand il doit agir** : un seul message avec les liens directs cliquables
  et, si besoin, le texte prêt à coller dans Claude Chrome. Quand Claude
  Chrome n'a plus rien à faire : « Ferme la page Claude Chrome ».
- **Tu montres ce que tu produis** : capture iPhone (Playwright) envoyée avec
  `SendUserFile` + une ligne sur ce qui a changé. Skill `montre-moi`.
- **Le site n'est mis en ligne qu'avec son oui** (`theme_publish`).
  Enregistrer un thème n'est pas le publier.

Si un skill cité ici (`site-legal`, `site-qui-vend`, `pub`, `parle-simple`,
`montre-moi`, `google-ads`, `marketing-psychology`) n'est pas installé dans la
session : suis seulement ce skill et ses fichiers, l'essentiel y est.

### Le carnet du projet

Au lancement, crée `projets/<nom-du-projet>/ETAT.md` (dis-le en une ligne).
Tu y écris chaque décision, chiffre, lien et identifiant tout de suite (pays,
fournisseur, produits, campagne, prompts Claude Chrome envoyés). Ce qui n'est
pas dans ETAT.md est perdu à la session suivante. Commit + push après chaque phase.

---

## Les deux départs

**Départ 1 — « On lance <produit> » (avec ou sans fournisseur choisi).**
1. Trois vérifications express, gratuites, rendues en un seul message :
   - le produit a-t-il des règles en plus ? (`a-trouver.md` partie 5)
   - le meilleur pays (`pays.md`)
   - le meilleur fournisseur et le bénéfice par vente (`fournisseurs.md`,
     `scripts/marge.py`)
   Un 🔴 (produit interdit, bénéfice sous 30 €, livraison au-delà de 15 jours,
   Amazon 2× moins cher) : tu le dis en 2 lignes et tu proposes mieux.
2. Puis directement le site : concurrent n°1 (C) → nom de marque (D) → site (E).

**Départ 2 — « Trouve-moi un produit ».** Phase A en entier (3 produits
proposés) → il en choisit un → départ 1.

## Les phases

```
A  PRODUIT + PAYS     ce que les gens tapent, dans quels pays → le meilleur couple
B  FOURNISSEUR        le plus de bénéfice + la livraison la plus courte, branché Shopify
C  CONCURRENT N°1     celui qui vend le plus → on s'en inspire, légalement
D  MARQUE + COMPTES   nom libre (marque, domaine, réseaux) ; ses étapes à lui
E  SITE PARFAIT       boutique, fiches sourcées, tunnel, offres, légal, service
F  ANALYSE            tous les angles → 🟢 → son oui → mise en ligne
G  CONTENU            1 post + 1 vidéo par jour (gratuit)
H  GOOGLE ADS         en dernier : 2 semaines de test à 70 € par semaine
I  ROUTINE            chiffres, commandes, colis, fournisseur
```

**Règle d'or :** pas un euro de pub avant que l'analyse F soit 🟢.

---

## PHASE A — Le produit et le pays

**Détail : `references/a-trouver.md` et `references/pays.md`.**

1. **Ce que les gens tapent** (gratuit) : Planificateur de mots-clés Google,
   vrais volumes mensuels, **pays par pays** (France, Royaume-Uni, USA, + les
   pays qui s'y prêtent), avec les mots traduits.
2. **Ce qui monte** (quelques crédits Firecrawl, annonce-le) : Tendances
   Google sur 5 ans. Demande stable ou en hausse.
3. **Le prix du marché livré** dans chaque pays (Google Shopping). Notre prix
   livré doit tenir la comparaison.
4. **Le bénéfice** : `scripts/marge.py --pays XX` → 30 à 40 € net par vente.
5. **Les règles du produit** : électrique, batterie, contact alimentaire,
   cosmétique, jouet… (`a-trouver.md` partie 5).
6. **Tu lui présentes 3 produits** (photo, pays conseillé, recherches/mois,
   prix, bénéfice, coût d'un client). Il choisit. Seule vraie question.

**Un seul produit ou un catalogue ?** Produit unique (gadget, appareil) :
site mono-produit, une fiche parfaite qui sert d'accueil, des packs.
Famille de produits (mode, accessoires, déco) : catalogue de 100 à 200
produits, le même nombre par catégorie.

## PHASE B — Le fournisseur

**Détail : `references/fournisseurs.md`.**

Le même produit chez 2 à 4 fournisseurs (applis Shopify d'abord : TeemDrop,
CJ, DSers, autres), comparés sur : bénéfice, délai vers le pays, envoi
automatique des commandes, taxes gérées, retours. On garde le plus gros
bénéfice ; à 3 € près, le plus rapide. S'il a imposé un fournisseur, on fait
seulement les vérifications. Message à l'agent du fournisseur (délais,
retours, papiers, photos) + commande test avant la pub.

## PHASE C — Le concurrent n°1

**Détail : `references/b-etudier.md`.**

Celui qui vend le plus (pubs actives, visites, Google Shopping), pas le
premier venu. On lit son site bloc par bloc et on prend **l'ordre, les idées
et les preuves qu'il donne**, jamais ses textes, ses photos, son nom ni son
logo. Ses clients mécontents (avis 1-2 étoiles) nous donnent la FAQ, les
arguments et les accroches. On fait mieux là où il est faible.

## PHASE D — La marque et les comptes

1. **Le nom** : 3 propositions courtes, faciles à dire dans la langue du
   pays, sans mot d'une marque connue. Pour chacune, vérifie **avant** qu'il
   achète le domaine :
   - qu'elle n'est pas déposée dans la catégorie du produit : France
     https://data.inpi.fr · Europe https://www.tmdn.org/tmview · Royaume-Uni
     https://trademarks.ipo.gov.uk · USA https://tmsearch.uspto.gov
     (Firecrawl ; si la recherche ne passe pas, lien prêt pour Claude Chrome) ;
   - que le domaine (.com et celui du pays) est libre ;
   - que le nom est libre sur Instagram et TikTok.
   Tu lui donnes le nom conseillé + 1 de secours. Il choisit.
2. **Ses étapes à lui**, toutes d'un coup, chacune avec son lien direct
   (liste dans `outils.md` partie 7) : domaine, Shopify, paiements et banque
   (`societe.md` partie 3), appli du fournisseur + carte, e-mail pro,
   Google Merchant Center + Google Ads (vérifications à lancer **tout de
   suite** : elles prennent des jours ; papiers : `societe.md` partie 2),
   Instagram et TikTok.
   Pendant ce temps, tu avances sur le site.

Nouvelle boutique = nouvelle connexion Shopify : l'outil de changement de
boutique (`switch-shop`), sinon il la connecte dans claude.ai.

## PHASE E — Le site parfait

**Détail : `references/d-site.md`. Légal : skill `site-legal` +
`references/societe.md`. Pays : `references/pays.md` partie 5.**

1. **La boutique** : thème rapide, domaine, un marché pour le pays choisi
   (langue, monnaie, livraison réglée sur le marché), un seul tarif clair.
2. **Les produits** : poussés depuis l'appli du fournisseur (monnaie réglée
   avant), puis traduits et vérifiés sur le vrai site tout de suite.
3. **La fiche produit, tirée de sources** : chaque phrase vient d'une source
   écrite dans `projets/<nom>/preuves/` (fiche fournisseur, mesures, avis
   clients, page du concurrent pour la structure). Rien d'inventé : ni
   matière, ni puissance, ni avis, ni « le plus vendu ».
4. **Le tunnel** : bouton visible, photo qui suit la variante, aucune option
   cochée d'office, total avec livraison, date de livraison précise,
   paiement rapide, 3 icônes de confiance, questions-réponses.
5. **Les offres** : quantité, seuil de livraison offerte, packs, code de
   bienvenue réel et limité. Tout est vrai.
6. **Le légal** : pages du modèle Ambre Noire adaptées (`societe.md`
   partie 6), délai identique partout, case newsletter jamais cochée,
   téléphone obligatoire, relance panier seulement aux abonnées.
7. **Être trouvé** : Search Console, textes des collections, descriptions
   d'images (`regles-d-or.md` partie 5).
8. **Le service** : chat avec 15 réponses prêtes, WhatsApp en secours,
   avis demandés quand le client a reçu (appli d'avis coupée tant qu'il n'y
   a pas d'avis).

## PHASE F — L'analyse sous tous les angles

**Détail : `references/analyse-angles.md`.**

13 angles (vrais chiffres, parcours iPhone et ordinateur, prix à côté des
autres, concurrent n°1, confiance, leviers d'achat, vitesse, légal, Google,
service, règles d'or). Tu ne modifies rien pendant l'analyse : tu rends la
liste 🔴 🟠, il choisit, tu corriges. Tout 🟢 → son oui → mise en ligne.

## PHASE G — Contenu (gratuit, chaque jour)

**Détail : `references/e-contenu.md`. Fabrication des vidéos : skill `pub`.**

1 post + 1 vidéo par jour, le soir, sur TikTok et Instagram (il ne paie
jamais de pub dessus). Vidéo = le format d'une vidéo à plus d'1 million de
vues, avec notre produit, jamais de prix, fin « Fonce sur le site, lien en
bio ». Chaque livraison : la vidéo + 3 blocs à copier (description,
`Musique`, `Titre – Artiste`).

## PHASE H — Google Ads (en dernier)

**Détail : `references/f-google-ads.md`.**

- Merchant Center propre, conversion « achat » branchée, vérifications
  finies, analyse 🟢.
- Campagne Shopping sur **le pays choisi**, 11 h-minuit, mots et marques
  exclus dès la création, produits ciblés par identifiant.
- **Le test : 2 semaines, 70 € par semaine** (budget journalier réglé pour
  ne jamais dépasser ce qu'il a validé : Google peut dépenser 2× le budget
  certains jours). 7 jours pleins par cycle : toute pause repousse la fin.
- Chaque jour : clics, coût et ventes par produit, en 3 lignes.
- **Au bout des 2 semaines, aucune vente → on arrête ce produit et on en
  lance un autre.** Des ventes → on garde le gagnant et on monte le budget
  par paliers.

## PHASE I — Routine

Tâche programmée quotidienne (avec son oui) : chiffres Google par produit,
nouvelles commandes, colis en retard, réponses du fournisseur.
Après-vente : `references/g-apres-vente.md`.

---

## Ce qui reste à lui, quoi qu'on fasse

Payer (domaine, Shopify, commande test, pub, carte fournisseur), brancher
sa banque, codes SMS, vérification du visage et des papiers, choisir (produit,
nom), et ce que tu ne peux pas faire par l'API : politiques Shopify, réglages
du paiement, chat, appli d'avis, Merchant Center, Cloudflare, liaison chez
le fournisseur si besoin, publication des vidéos, messages au fournisseur.
Pour chacune : lien + texte prêt pour Claude Chrome, en une fois
(`references/outils.md`).

---

## Fichiers du skill

| Fichier | Quand le lire |
|---|---|
| `references/regles-d-or.md` | **Avant de commencer**, puis avant chaque phase |
| `references/a-trouver.md` | Phase A (produit, recherches, règles du produit) |
| `references/pays.md` | Phase A (choisir le pays, taxes par pays) |
| `references/fournisseurs.md` | Phase B (choisir et importer) |
| `references/b-etudier.md` | Phase C (concurrent n°1, avis clients, prix) |
| `references/societe.md` | Phases D et E (LLC, papiers, paiements, banque, pages légales) |
| `references/d-site.md` | Phase E (site, fiche, tunnel, offres, légal, service) |
| `references/analyse-angles.md` | Phase F, et à chaque « analyse le site » |
| `references/e-contenu.md` | Phase G |
| `references/f-google-ads.md` | Phase H |
| `references/g-apres-vente.md` | Phase I |
| `references/outils.md` | Appels exacts (Google, fournisseurs, Shopify, Higgs), prompts Claude Chrome |
| `scripts/marge.py` | Prix pour X de bénéfice net, ou bénéfice d'un prix, par pays |
| `scripts/mots_cles.py` | Trier la réponse du Planificateur de mots-clés |
| `scripts/teemdrop.py` | Chercher un produit chez TeemDrop, lire son prix et son poids |
| `scripts/couleurs.py` | Couleurs, tailles, matières en français |
| `scripts/montage/` | Moule de montage des vidéos (voix, sous-titres, musique) |
