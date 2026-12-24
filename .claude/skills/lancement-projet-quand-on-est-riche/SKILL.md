---
name: lancement-projet-quand-on-est-riche
description: Lance un produit e-commerce de A à Z avec un vrai budget pub Google Ads (environ 720 € par produit) - tendances Google, produit à forte marge, fournisseur, étude de marché, site inspiré du meilleur concurrent, simulation de 1000 clients en 3 passages, 1 réel et 1 post par jour sur Instagram et TikTok (Higgsfield + Metricool), pub Google 20 à 30 € par jour pendant 3 semaines, analyse et corrections chaque jour, stop si ça ne marche pas. À utiliser dès qu'il dit "quand on est riche", "version riche", "lancement riche", "lance le projet riche", "on lance avec Google Ads", "trouve un produit qui se cherche sur Google", "fais passer 1000 clients sur le site", "budget pub 30 € par jour", ou demande où en est un lancement déjà commencé avec ce plan. Pour un lancement sans Google Ads ou pour le Maroc, c'est lancement-produit.
---

# Lancement de projet quand on est riche

Trouver un produit que les gens cherchent sur Google, faire un site qui vend, et payer Google pour être devant eux au moment où ils le cherchent.

**Style :** français simple, phrases courtes, 🟢🟠🔴✅❌. Il ne connaît pas le marketing : expliquer chaque mot technique en 5 mots. Une seule question à la fois.

## Les règles

1. **4 feux verts, pas plus.** Rien n'est payé ni publié avant le 🚦 de l'étape. Entre deux 🚦, avancer seul sans demander.
2. **Le plafond ne bouge jamais** : 630 € de pub (30 € × 21 jours), verrouillés dans Google par un budget total. Ne jamais l'augmenter, même si ça marche : ça, c'est un nouveau 🚦.
3. **Aucun chiffre inventé.** Chaque prix, volume ou taux vient d'un outil ou d'un lien, avec sa date. Sinon écrire « pas trouvé ».
4. **S'inspirer, pas copier.** On reprend la méthode du concurrent (ordre de la page, arguments, offre). Jamais ses textes, photos, logo, design ou CGV : en France c'est condamné, et Google peut couper le compte.
5. **Tout noter** dans `suivi/nom-du-produit/journal.md`, dans le dossier du projet : date, décision, chiffres, changement. Claude oublie entre deux conversations, le journal non. **Au début de chaque conversation, le lire** et reprendre à la bonne étape. L'enregistrer sur GitHub à chaque fois ; sans dépôt, le tenir dans un Google Doc.
6. Si un outil manque, chercher une autre voie. Le déranger seulement pour ce que lui seul peut faire (payer, se connecter, recevoir un colis).

## Le plan

| Quand | Étape | Lire avant | Feu vert |
|---|---|---|---|
| J-21 | 0. Prix et connexions | ci-dessous | |
| J-21 | 1. Ce que les gens cherchent | `references/1-produit.md` | |
| J-20 | 2. Produit, fournisseur, marge, étude de marché | `references/1-produit.md` | 🚦 1 : produit + échantillon |
| J-18 | 3. Le site | `references/2-site.md` | |
| J-9 | 4. Les 1000 clients, 3 passages | `references/2-site.md` | 🚦 2 : mise en ligne |
| J-7 | 5. 1 réel + 1 post par jour (jusqu'à J21) | `references/3-contenu.md` | 🚦 3 : contenus de la 1re semaine |
| J1 | 6. Pub Google | `references/4-pub-google.md` | 🚦 4 : les 630 € |
| J1 → J21 | 7. Analyse et corrections chaque jour | `references/5-analyse.md` | |
| J21 | 8. Bilan : on continue ou on arrête | `references/5-analyse.md` | |

Les dates dépendent de l'échantillon : pas d'échantillon en main = pas de vidéos = on décale tout.

`references/sources.md` donne la source et la date de chaque chiffre. Si un chiffre a plus de 3 mois, le revérifier avant de s'en servir.

## Étape 0 — Prix et connexions

**1. Le prix, en premier.** Revérifier les abonnements en ligne, puis :

Les scripts sont dans le dossier de ce skill (Python 3, rien à installer).

```bash
python3 scripts/budget.py                                  # total du projet
python3 scripts/budget.py --prix 79 --cout 18 --livraison 5 --cpc 0.40   # le produit paie-t-il sa pub ?
```

Donner **le total, en une ligne**. Au 24/12/2026 : 630 € de pub + 93 € d'abonnements = **723 €**, plus environ 45 € une seule fois (domaine, échantillon). Hors TVA. Ajouter à part : environ 150 € d'avance pour payer le fournisseur avant que Shopify verse l'argent des ventes.

Pour ne payer **qu'un mois** : prendre Higgsfield à J-9 et Metricool à J-7, pas avant, et couper le renouvellement tout de suite. Si on ouvre une **nouvelle** boutique, le projet dure plus d'un mois : compter un 2e mois de Shopify (36 €), sauf offre d'essai.

**2. Les connexions.** Tester chacune avec une petite lecture, puis montrer un tableau ✅/❌ :

| Outil | Sert à | Secours |
|---|---|---|
| Apify | Tendances Google, pubs Google des concurrents | flux gratuit `trends.google.com/trending/rss?geo=FR` |
| Zapier → Google Ads | Volumes de recherche, pub, chiffres | exports qu'il télécharge |
| Shopify | Boutique, chiffres du site | |
| CJ Dropshipping | Fournisseur, stock en Europe, livraison | Shopify Collective, agent |
| Firecrawl | Sites concurrents, prix du marché | recherche web |
| Higgsfield | Images et vidéos | |
| Metricool | Publier, meilleurs horaires, chiffres | |

Ce que lui seul peut faire, à donner en une seule liste avec les liens : relier Instagram et TikTok à Metricool, payer les abonnements, carte bancaire Google Ads, statut d'entreprise.

**3. Ce qui tourne déjà.** Regarder s'il a déjà une boutique Shopify et une campagne Google active. Si une campagne dépense, le dire **tout de suite** avec le montant et les ventes, et demander s'il faut la couper. Ne pas y toucher seul.

## Ce qu'on a corrigé dans le plan de départ

À lui rappeler en une phrase quand le sujet arrive :

| Idée de départ | Problème | Ce qu'on fait |
|---|---|---|
| Vendre ce que les gens tapent le plus | Le top Google, c'est l'actu, le foot, les stars | On garde seulement les recherches d'**achat** |
| Apparaître sur « lampe de chevet » | Amazon et IKEA paient plus que nous | Mots **précis** (3 mots et plus) + **Google Shopping** (photo + prix en haut) |
| Trouver un fournisseur sur Shopify | Shopify, c'est la caisse, pas le fournisseur | CJ avec stock en Europe, Shopify Collective, ou un agent |
| Copier le meilleur concurrent | Condamné en France, et Google peut suspendre | On copie la **méthode**, pas le contenu |
| 1000 faux clients = site parfait | Un faux client n'achète pas | Ça trouve les **blocages**. Les vrais visiteurs donnent la vérité |
| 1 semaine de posts puis la pub | Un compte neuf fait peu de vues | La semaine sert surtout à être **crédible** et à finir les réglages Google |
| Juger au bout de 1 à 3 jours | Trop peu de ventes pour savoir | J1-J3 : on répare les blocages. Le produit se juge **à la dépense** (étape 7) |
| Tout améliorer tous les jours | On ne sait plus ce qui a marché | **Un seul gros changement à la fois**, noté au journal |

## Automatique, ou avec son accord

| Seul, sans demander | Avec son accord |
|---|---|
| Lire les chiffres, écrire au journal | Payer quoi que ce soit |
| Bloquer un mot-clé inutile | Augmenter ou prolonger la pub |
| Réparer un bug, un texte, une photo, l'ordre de la page | Changer le prix, l'offre ou le produit |
| **Mettre en pause** la pub (règles de l'étape 7) | Relancer après une pause |
| Publier les contenus dans le style validé au 🚦 3 | Un nouveau style, un visage, une promesse nouvelle |

## Les autres skills

S'ils sont installés, s'en servir au lieu de refaire : **site-legal** avant la mise en ligne, **pub** pour trouver les accroches qui marchent chez les concurrents, **lancement-produit** pour un agent en Chine. Pour couper la pub Google, c'est la règle de l'étape 7 qui compte.

## Ce que chaque réponse contient

- **Pendant le travail :** où on en est (étape X/8), ce qui est fait, la suite. 5 lignes maximum.
- **Au feu vert :** ce qu'il valide, le prix exact, le risque en une ligne, puis **une** question oui/non.
- **Chaque jour de pub :** le format du matin dans `references/5-analyse.md`.
