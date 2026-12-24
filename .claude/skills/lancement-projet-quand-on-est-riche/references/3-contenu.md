# Étape 5 — 1 réel + 1 post par jour (Instagram + TikTok)

De J-7 à J21 : 28 jours, 28 réels, 28 posts, les mêmes sur les deux réseaux.

**À quoi ça sert vraiment :** quelqu'un clique sur la pub, hésite, va voir l'Instagram. S'il est vide, il part. Ne pas promettre de ventes grâce aux posts : un compte neuf fait peu de vues.

## 1. Les idées viennent de ce qui marche déjà

Avant de créer : 10 vidéos du même type de produit qui ont **beaucoup plus de vues que d'habitude** pour leur compte (TikTok, Instagram, `ads_library_search`). Noter la première phrase, la première image, la durée, la fin. Skill **pub** s'il est installé. On reprend le format, pas la vidéo.

Faire tourner 7 angles, un par jour :

1. Le problème, en vrai
2. La démonstration, sans parler
3. Avant / après **honnête**
4. La plainte n°1 chez les concurrents, et notre réponse
5. Comparaison avec la solution habituelle
6. Le déballage du vrai colis
7. Une vraie question de client

## 2. Le prix, avant de générer

- `balance`, puis `estimate_video_cost` / `estimate_image_cost`. Toujours.
- Repère au 24/12/2026 : 10 crédits la vidéo de 10 s verticale (`model: "auto"`, `use_case: "ugc"`), 0,75 crédit l'image. Le modèle par défaut sans `use_case` coûtait **70 crédits** : bien vérifier l'estimation.
- 28 vidéos + 28 images = environ 300 crédits. Avec 2 essais ratés par contenu : environ 900. Ça tient dans 1 000.
- Tout générer avant la fin du mois payé. Garder 100 crédits de réserve. À 100, prévenir au lieu de racheter.

## 3. Le prompt parfait

Appeler `get_memory` une fois. Envoyer les **vraies photos de l'échantillon** en référence (`media_upload`, puis envoi du fichier, puis `media_confirm`) : sinon l'IA invente un autre produit, et la pub devient trompeuse.

**Structure, dans cet ordre :**

```
[FORMAT] Vertical 9:16, 10 seconds, filmed on a phone, natural light, no filter.
[PRODUIT] The exact product from the reference images: <couleur, matière, taille, détails>. Do not change its shape, color or logo.
[PERSONNE] <âge adulte, style, vêtements simples>, real skin, no model look.
[LIEU] <pièce précise, heure, 3 objets du quotidien>.
[0-2 s ACCROCHE] <geste ou problème visible tout de suite, sans intro>.
[2-7 s DÉMO] <une seule action claire, étape par étape>.
[7-10 s FIN] <résultat visible, plan serré sur le produit>.
[CAMÉRA] <un seul mouvement>.
[SON] <bruit réel du produit, ou phrase en français entre guillemets, 12 mots maximum>.
[ÉVITER] on-screen text, extra fingers, warped product, brand logos, fake reviews.
```

**Relire avant d'envoyer. Un seul « non » = réécrire :**

- [ ] On comprend le problème dans les 2 premières secondes, même sans le son
- [ ] Une seule action, un seul lieu, un seul mouvement de caméra
- [ ] Le produit est décrit comme sur la photo de référence
- [ ] Rien que le produit ne fait pas en vrai
- [ ] Aucune marque, célébrité, musique connue ou enfant
- [ ] La personne créée par l'IA ne dit jamais « je l'ai acheté, j'adore » : ce serait un **faux avis**. Elle montre, elle ne témoigne pas
- [ ] Pas de texte demandé à l'IA (elle fait des fautes : on l'ajoute au montage)
- [ ] Format, durée et prix vérifiés

Générer **une** vidéo, la contrôler, puis seulement les suivantes.

## 4. Contrôle après génération

Regarder l'image du début, du milieu et de la fin, puis le son :

- [ ] Même produit que l'échantillon (forme, couleur, taille)
- [ ] Mains, visage, objets normaux
- [ ] Pas de texte bizarre, pas de logo inventé
- [ ] Français correct, prononciation correcte
- [ ] Même promesse et même prix que la page de vente
- [ ] `virality_predictor` : sert à comparer deux versions, pas à prédire les vues

Raté : changer **une** chose dans le prompt, 2 nouveaux essais maximum, puis changer d'idée. Noter au journal le prompt qui a marché.

Mélanger avec du vrai : au moins **2 vidéos par semaine filmées au téléphone** avec l'échantillon. C'est gratuit et plus crédible.

## 5. Publier avec Metricool

`getBrandSettings` (identifiant, fuseau, réseaux reliés), `getBestTimeToPostByNetwork` (horaires), puis `createScheduledPost`. Le champ `info` pour un réel :

```json
{"autoPublish": true, "draft": false, "text": "…", "media": ["https://…mp4"],
 "providers": [{"network": "instagram"}, {"network": "tiktok"}],
 "publicationDate": {"dateTime": "2027-01-08T18:30:00", "timezone": "Europe/Paris"},
 "instagramData": {"type": "REEL", "showReelOnFeed": true, "isAiGenerated": true},
 "tiktokData": {"privacyOption": "PUBLIC_TO_EVERYONE", "isAigc": true, "commercialContentOwnBrand": true}}
```

- Post du jour : `"type": "POST"`, image ou carrousel. TikTok accepte aussi les photos.
- Contenu fait par IA : `isAiGenerated` et `isAigc` à `true`, toujours. TikTok ne prend pas l'étiquette sur les photos : l'écrire dans le texte (« image créée avec l'IA »).
- **Le tout premier : `draft: true`**, lui montrer, puis publier. Vérifier ensuite avec `getScheduledPosts`.
- Texte : 1re ligne = l'accroche, 2 phrases, « lien en bio », 3 à 5 hashtags précis.
- L'offre gratuite de Metricool s'arrête à 20 posts par mois : trop peu ici.

## 🚦 3 — Feu vert contenus

Montrer les 7 réels et 7 posts de la première semaine d'un coup. Après son oui, les semaines suivantes partent seules **dans le même style**. Chaque dimanche : garder les 2 angles les plus vus jusqu'au bout, jeter les 2 pires.
