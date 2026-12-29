# Phase E — Posts et vidéos (organique, chaque jour)

But : de la visibilité gratuite sur TikTok et Instagram. Les ventes viennent
surtout de Google ; on ne paie jamais de pub Meta ou TikTok.
Fabrication détaillée des vidéos : skill `pub` (et `rea-video` pour
décortiquer une vidéo).

---

## Le rythme

- Pays non francophone : texte, sous-titres, description et voix dans la
  langue du pays.

- **1 post + 1 vidéo par jour, le soir.**
- Quand il dit « la vidéo » / « la pub d'aujourd'hui » : une seule (la
  suivante de la liste), zéro blabla, tout d'un coup.

## Le post

- Les photos du site : mannequin Higgs pour un vêtement ; pour un objet,
  le produit en situation (dans la cuisine, au bureau…).
- Plusieurs produits → **carrousel**. Un seul produit → **une photo**.
- Livraison : les images + 1 bloc « description + 5 hashtags ».

## La vidéo

1. **Trouver le modèle** : la vidéo **la plus vue** possible (au moins
   1 million de vues) sur le même type de produit ou de mise en scène
   (TikTok, Reels). Outils : ScrapeCreators (`scrape_reseaux`, recherche
   par mot-clé triée par vues) ; si indisponible, Apify (acteur TikTok,
   plafond de dépense 0,50 $). Annoncer le coût.
2. **Copier le format, pas la vidéo** : mêmes plans, même rythme, même
   accroche visuelle — avec notre produit, notre mannequin, notre musique.
   Jamais le texte écrit à l'écran par la créatrice d'origine : le texte du
   début = le nom de notre produit.
3. **Voix** : seulement si quelqu'un parle dans l'originale. Voix de sa
   sœur (clonée, VoxCPM2, gratuit), chaque phrase calée sur l'image qui la
   montre, coupée mot par mot. « pull » s'écrit « pul » pour la voix.
4. **Sous-titres** en bas (y = 72 % de la hauteur), accroche en haut.
5. **Musique** libre de droits **dans** le montage (Epidemic Sound via
   Higgs), différente à chaque vidéo.
6. **Jamais de prix.** Fin : « Fonce sur le site, lien en bio ».
7. Plein écran 9:16, pas de bandes floues. Moule de montage fourni :
   `scripts/montage/` (build.sh, timings.py, voixsure.py ; voir README).
8. Coût Higgs d'une vidéo générée ≈ 18 crédits : plan + coût avant.

## Ce que tu lui envoies, à chaque vidéo

La vidéo, puis 3 blocs séparés, copiables un par un :

```
<description + 5 hashtags, moins de 2 200 caractères, l'essentiel au début>
```
```
Musique
```
```
Titre – Artiste
```

+ une ligne : « Active l'étiquette IA à la publication. »

## Les liens en bio

Liens courts qui ajoutent l'étiquette de suivi : `<domaine>/tiktok` et
`<domaine>/insta` (redirections Shopify). Un lien long avec `?utm_` affiche
une page blanche dans TikTok.
