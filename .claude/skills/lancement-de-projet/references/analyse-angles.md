# L'analyse sous tous les angles (« 2000 clientes »)

Quand : avant la première pub (obligatoire), puis chaque fois qu'il dit
« fais comme si 1000 / 2000 clientes rentraient », « analyse le site »,
« pourquoi personne n'achète », ou « refait ».

Règles :
- Tu ne modifies **rien** pendant l'analyse. Tu rends la liste, il choisit.
- Chaque point s'appuie sur une preuve : un chiffre, une capture, une source
  (lien). Rien d'inventé.
- Tu cherches à fond, puis tu reviens **une seule fois** avec le résultat.

---

## Les angles, dans l'ordre

**1. Les vrais chiffres** (dès qu'il y a des visites)
- ShopifyQL : `FROM sessions SHOW sessions, sessions_with_cart_additions,
  sessions_that_reached_checkout, sessions_that_completed_checkout SINCE -30d`,
  puis la même chose par page d'arrivée (`GROUP BY landing_page_path`).
- Repères : ajout au panier 5-8 %, achat 1-3 %. Où ça casse : fiche, panier
  ou paiement ?

**2. La cliente qui arrive de la pub, sur iPhone** (Playwright, appareil
« iPhone 14 », langue et pays de la boutique)
- Lien de pub avec `?variant=` → fiche → option → panier → paiement
  (s'arrêter avant de payer). Capture à chaque écran.
- Elle comprend en 3 secondes ? Elle voit le prix total et la date de
  livraison ? Le bouton est visible sans chercher ? Rien ne gêne le bouton ?

**3. La même chose sur ordinateur.**

**4. Le prix, à côté des autres** (Google Shopping du pays,
`firecrawl_search`) : notre prix livré contre 5-10 prix réels du même produit.
Plus cher → il faut une raison visible (pack, garantie, rapidité).

**5. Le concurrent n°1** (`b-etudier.md`) : sa fiche bloc par bloc contre la
nôtre. Ce qu'il a et pas nous, ce qu'on fait mieux.

**6. La confiance** : avis (vrais ou bloc caché), « Qui sommes-nous »,
moyens de paiement visibles, e-mail pro, délai clair, retours clairs, photos
nettes et sans logo, mention IA si mannequin IA.

**7. Les leviers d'achat** (skill `marketing-psychology` s'il existe) :
offre en quantité, livraison offerte dès un seuil, pack, garantie,
réponse aux 5 reproches clients. Jamais de fausse urgence ni de faux prix barré.

**8. La vitesse** : temps de chargement de la fiche sur téléphone, poids de
la page, plus grosses images et applis. (Le préchargement du paiement par
Shopify pèse lourd mais ne gêne pas.)

**9. Le légal** : skill `site-legal` en entier + `regles-d-or.md` partie 6.

**10. Être trouvé** : `regles-d-or.md` partie 5 (Search Console,
indexation, textes des collections, descriptions d'images).

**11. Google Ads et Merchant Center** (si la pub tourne) : recherches qui ont
coûté (marques, hors cible, autres langues), produits refusés, délais et prix
identiques au site.

**12. Le service** : la bulle de chat (placement, réponses), les 15 réponses
de la base de connaissances, WhatsApp.

**13. Les règles d'or** : chaque ligne des parties 2, 4 et 6 de
`regles-d-or.md` cochée ✅ ou ❌.

---

## Ce que tu lui rends

Uniquement ce qui est à changer, trié, une ligne par point :

```
🔴 Le total au panier n'inclut pas la livraison → l'afficher (vu sur 4 paniers sur 6)
🔴 …
🟠 3 photos sous 500 px → les agrandir
🟢 Rien à signaler sur : légal, vitesse, paiement
```

Puis la question : « Je corrige les 🔴 ? » (une seule question).
Si tout est bon : « On a cherché partout, rien à changer. »
