---
name: clip-video
description: Fabrique un clip vidéo / lyrics video en motion design (typographie cinétique) à partir d'un mp3, en analysant puis en reproduisant le style d'un clip de référence (méthode mise au point sur « Josman - Décisions » de Hurcle S). Mots calés sur la voix, caméra qui file de mot en mot, piles, refrains en chaîne néon, images qui poppent sur les mots, 3 photos libres de droits, fin sur initiales géantes. Utiliser dès que l'utilisateur envoie une musique (mp3) pour un clip, demande « le même délire », envoie un clip à analyser ou veut reproduire le style d'une vidéo.
---

# Clip vidéo : analyser un clip de référence et faire le même sur une autre musique

Tout le code est dans `clip-motion/` (moteur canvas + scripts). Projet d'exemple complet : `clip-motion/projets/decisions/`.
Objectif : ressemblance maximale avec le style de référence, sans jamais copier ses images, photos, logo ni paroles.

## Déroulé quand l'utilisateur envoie une musique

1. **Demander ce qui manque, en une seule fois** : les paroles (à coller, jamais les taper soi-même), le clip de
   référence s'il en veut un autre que « Décisions » (fichier mp4 de préférence, YouTube bloque le téléchargement ici),
   le nom à mettre à la place de « TON NOM ».
2. **Choisir la palette AVANT de commencer** (demande de l'utilisateur) : on ne reste pas toujours sur rouge/orange.
   Ordre des sources (règle de l'utilisateur) : **1) s'il existe un clip officiel, s'inspirer de ses couleurs** (demander
   à Gemini la palette dominante du clip via le lien YouTube, avec des hex) ; **2) sinon, la miniature YouTube / la
   pochette** (`https://img.youtube.com/vi/<id>/maxresdefault.jpg`, couleurs dominantes en k-means, on ne garde QUE les
   couleurs, jamais l'image) ; **3) s'il n'y a rien, inventer une palette** qui colle à l'ambiance du son.
   Relever 1 couleur principale (« accent »,
   remplace le rouge), 1 couleur secondaire (« accent2 », remplace le jaune/orange du feu) et 1 teinte de fond très sombre
   (« noir »). Dans projet.json : `"palette": {"accent":"#22c9b4","accent2":"#d4e04a","noir":"#06201b"}`.
   Le moteur (`palette()` dans engine.js) remplace les teintes de chaque image : rouge → accent, jaune → accent2, le feu
   devient un dégradé accent2 → accent, les roses suivent l'accent, le noir prend la teinte du fond ; blanc et gris ne
   bougent pas. On ne met JAMAIS la pochette elle-même dans le clip, seulement ses couleurs. Sans `palette` : rouge d'origine.
   Vérifier sur les images de test que le texte reste lisible (contraste) avec la nouvelle palette.
3. **Analyser la référence** (section « Analyser un clip de référence ») si c'est un nouveau style.
4. **Préparer l'audio et les paroles** (section « Refaire le délire »), vérifier les paroles avec Gemini en audio.
5. **Régler `projet.json`** : sections, piles, images et effets liés aux mots, 3 photos libres de droits.
6. **Comparer côte à côte** original / rendu aux mêmes instants, corriger, recommencer jusqu'à ce que ça colle.
7. **Rendu final 1080p**, vérifier durée + images prises tout au long, envoyer avec SendUserFile.
8. **Commit + push** du code et de la méthode, jamais les paroles, le mp3 ni `timeline.json`.

## 3 photos libres de droits (texture)

Le clip de référence glisse parfois de vraies photos. En mettre 3 : une un peu après le début (~15 % de la durée),
une au milieu (~50 %), une un peu avant la fin (~85 %), chacune sur un mot fort de la phrase à ce moment.
- Sources : Wikimedia Commons (domaine public / CC0 / CC BY), Pexels, Unsplash, Pixabay. Vérifier la licence sur la
  page de la photo, noter auteur + licence dans `projets/<nom>/credits.txt` (à mettre dans la description si publié).
- Jamais les photos du clip de référence ni des photos virales de personnes réelles.
- Traitement pour rester homogène : noir et blanc ou teinte rouge, contraste fort, grain, détourage ou cadre
  façon écran ; entrée pop/glissé 0,2 s, 1 à 1,5 s à l'écran, sortie écrasée.
- Dans `projet.json`, une photo est une image avec `photo` au lieu de `icone` :
  `{"photo":"photos/ville.jpg","sur":"<mot>","apres":20,"duree":1.3,"x":0.68,"y":0.5,"taille":0.55,"style":"nb","cadre":"polaroid","rot":-5,"anim":"pop","couche":"avant"}`
  (jpg dans `projets/<nom>/photos/`). `style` : nb, rouge, thermique, couleur. `cadre` : polaroid, blanc, ecran, rien.
  Le moteur ajoute grain, vignette et ombre. Télécharger la photo en taille moyenne (~1200 px de large).

## Ce qu'on demande à l'utilisateur, et ce qu'on lui dit

- Réponses courtes. Dire franchement le pourcentage de ressemblance possible (≈ 85 % avec le mp4 de référence,
  ≈ 70 % avec seulement un lien) et ce qui ne peut pas être copié (photos, vidéos, logo du créateur).
- Rappeler qu'une chanson du commerce publiée sans accord peut être bloquée ou monétisée par l'ayant droit.

## Normes obligatoires (validées par l'utilisateur)

**0. Hook : la première seconde doit accrocher (règle de l'utilisateur).** Sur TikTok/Reels on décide en 1 s.
- Image 0 déjà pleine : jamais d'écran noir ni de loading au tout début (sauf demande contraire, ex. intro TikTok de 7 s).
- Dans la 1re seconde : le mot-clé le plus fort du son (titre, gimmick du refrain) en ÉNORME (hauteur ~45 % de l'écran),
  entrée écrasée sur le 1er temps fort, flash + punch de zoom + tremblement, 1 logo/image qui claque, glitch couleur,
  puis enchaînement direct sur le 1er mot chanté. Démarrer l'extrait sur un temps fort (kick), idéalement sur le gimmick.
- Dans projet.json : `"hook": {"texte":"DON'T STEP","t1":1.0,"icone":"…"}` (le moteur le dessine au-dessus de tout de 0 à t1).
- Vérifier sur 10 images de 0 à 1 s (0,1 s d'écart) que chaque image est déjà forte.

**1. Rythme variable des sous-titres — jamais un débit uniforme.** Comme dans le clip de référence, le débit suit le son :
- passages rapides (mots espacés de < 0,19 s) : les mots tombent **par groupes de 2-3** presque en même temps,
  animation sèche (0,075 s, `ecrase`/`pop`), la caméra saute par groupe et pas à chaque mot ;
- mots tenus ou suivis d'une pause (> 0,5 s) et passages calmes : entrée **lente** (0,2 à 0,38 s, `grandit`),
  caméra qui glisse doucement (×1,7) puis **pousse** (zoom lent jusqu'à +12 %) tant que le mot est tenu ;
- entre les deux : durée normale modulée par l'énergie du son (calme = ×1,35, fort = ×0,8).
- C'est `rythmeVariable()` dans `engine/engine.js`, actif par défaut. Réglages : `"rythme_reglages": {"vite":0.19,"lent":0.5,"groupe":3}`,
  `"rythme_variable": false` pour couper. Vérifier sur des images à 0,1 s d'intervalle qu'on voit bien des groupes ET des mots seuls lents.

**2. Intro avec prod + loading (ou dédicace) : aucune coupure, ni au son ni à l'image.**
- Le son de l'intro est la **vraie musique qui mène au premier mot** : prendre les 8 temps (≈ 3 s) juste avant le début
  de l'extrait et **retirer la voix** avec Demucs (`pip install torch torchaudio --index-url https://download.pytorch.org/whl/cpu`
  puis `pip install demucs` ; `python3 -m demucs --two-stems vocals -n htdemucs -o sep fenetre.wav` → `no_vocals.wav`).
- Coupes **sur la grille des temps** (`beats` de `analyse_audio.py` sur le morceau entier) : début de l'extrait sur un temps
  juste avant le premier mot, intro = 8 temps exactement (multiple de 4), raccord en fondu enchaîné de 40 ms
  (`acrossfade=d=0.04`, segment d'intro rallongé de 0,04 s pour que l'extrait tombe pile sur le temps).
- Ne jamais coller un bout de prod pris ailleurs dans le morceau (autre harmonie, autre niveau : ça s'entend).
- Image : un seul fond continu (même fumée/braises de l'intro jusqu'à 2-3 s après le premier mot), le texte d'intro
  **zoome à travers l'écran** dans les 12 % finaux et l'intro se termine pile au premier mot (`intro.message` jusqu'à
  `t0` du 1er mot − 0,03). Pas de glitch couleur au raccord.
- Dédicace : `"message": "POUR TOI\nPRÉNOM"`, `"intro": {"message":[0, t_premier_mot-0.03], "loading":[0.25, D-0.12]}` ;
  les images avec `t0`/`t1` (ex. grand cœur rose `coeur_plein` style `rose`) s'affichent aussi pendant l'intro.
- Personnages protégés (Disney, mangas…) : jamais ; proposer un élément original à la place.

**3. Densité : plus d'animation, moins de sous-titres (mesuré sur le clip de référence avec Gemini, vérifié à la main sur 2 images/s).**

| Mesure | Clip de référence | Notre 1re version (trop « karaoké ») |
|---|---|---|
| Temps avec un visuel non-texte à l'écran | 60 à 88 % | ~45 à 65 % |
| Écran seulement du texte | ~12 % | ~42 % |
| Surface : texte / visuels | ~28 % / ~42 % | ~50 % / ~15 % |
| Événements visuels par minute, durée | ~38/min, ~1,4 s | ~19/min, ~3 s |
| Mots lisibles en même temps | 2-3 (max 8) | 7-8 (max ~20) |
| Hauteur du mot chanté | 30-45 % de l'écran | 15-22 % |
| Transitions par minute (dont graphiques) | ~48/min (~65 % graphiques : aplats, glitch, flash) | ~22/min (~20 %) |
| Moments plein cadre visuel (texte minime) | ~4/min | ~0,5/min |

À appliquer : murs de 2-3 phrases (`phrases_par_mur` [2,3]), caméra centrée sur le mot chanté (`zoom_mot` 0,7,
`hauteur_mot` 0,4), seules la phrase en cours et la précédente restent affichées (`blocs_visibles` 2), aplats en biais
sur 2 coupes sur 3 (`transitions_graphiques`, auto). Images : ~38 par minute, grosses (taille 0,9 à 1,35, couche `fond`
derrière le texte), 1 à 1,4 s chacune ; 3-4 moments plein cadre par minute (`plein` couleur + silhouette géante centrée).
Les petits mots (articles, pronoms) restent écrits mais minuscules ; la référence en saute ~15 %, on ne le fait pas
sans l'accord de l'utilisateur (il veut les vraies paroles).


**4. Placement des images : le mot chanté n'est JAMAIS caché** (analyse Gemini du clip de référence, déc. 2026, après le clip « Dedans » où des icônes et photos passaient devant les sous-titres)

Mesuré sur la référence :
- Le mot chanté est au premier plan 100 % du temps. Une image peut passer devant des mots déjà chantés (~20 % du temps), jamais devant le mot en cours.
- Place de l'image par rapport au mot : à côté 50 %, dans un espace vide de l'écran 25 %, en grand derrière (silhouette sombre) 15 %, au-dessus ou en dessous 10 %.
- Chevauchement avec le mot chanté : 0 %. Marge vide d'environ 5 % de la hauteur d'écran entre l'image et le mot.
- Grande image (plus de 30 % de l'écran) : derrière le texte, assombrie (opacité ~40 %). Le texte reste lisible à 100 %.
- 1 à 2 images à l'écran en même temps, au maximum. L'image apparaît pile sur le mot associé.
- Photos : 15-25 % de l'écran, cadrées, derrière le texte, 1 à 2 s.

Ce que fait le moteur tout seul (`placeImages()` dans engine.js, désactivable avec `"placement_auto": false`) :
- les icônes sont poussées hors de la boîte du mot chanté (et de son groupe de mots rapides) + 5 % de marge, du côté le plus proche qui reste dans l'écran ;
- les photos et les images de plus de 30 % de l'écran passent derrière le texte (couche `fond`) et s'assombrissent à 45 % quand le mot chanté passe dessus ;
- 3e image qui arrive : la plus ancienne disparaît ;
- vérification obligatoire : rendre des images fixes aux moments des images (`--images`) et contrôler qu'aucun mot chanté n'est caché.


**5. Format vertical plein écran (TikTok, Instagram Reels, YouTube Shorts) : même fichier pour les trois**

Les trois applis utilisent 1080×1920 (9:16) : on fait UNE seule version verticale, valable partout. Le clip de référence (Décisions) est un clip YouTube horizontal 1920×1080 : ses mesures (normes 3 et 4) se convertissent avec le calcul ci-dessous, elles ne se recopient pas telles quelles.

1. *Zone sûre* (les boutons et la légende de l'appli couvrent le reste) : on prend la plus grande marge des trois applis à chaque bord. Haut 10 % (192 px), bas 22 % (422 px, légende + musique), gauche 6 % (65 px), droite 13 % (140 px, colonne de boutons). Il reste une zone de 875×1306 px, centrée en x = 46,5 %, y = 44 %. Le moteur la gère tout seul quand `"format": "vertical"` est dans projet.json (modifiable avec `"zone_sure": {"h":…,"b":…,"g":…,"d":…}`).
2. *Sous-titres* : la caméra centre le mot chanté au milieu de la zone sûre (pas au milieu de l'écran). Largeur du mot chanté ≤ 80 % de la zone sûre (≈ 65 % de l'écran), hauteur ≤ 40 % de 1080 px. Les blocs de phrases sont 2 fois plus étroits qu'en horizontal.
3. *Taille des logos/images* : même nombre de pixels qu'en horizontal (les deux formats ont 2 073 600 px, donc même part de l'écran). Dans projet.json, `taille` est une fraction du PETIT côté (1080 px) dans les deux formats : une valeur reste valable quand on passe d'un format à l'autre.
4. *Position des logos/images* : en horizontal, la référence met 50 % des images À CÔTÉ du mot. En vertical, il n'y a pas la place sur les côtés, alors « à côté » devient « au-dessus / en dessous ». Conversion d'une position horizontale (x, y) en verticale : x' = 0,465 + (x − 0,5) × 0,55 ; y' = 0,44 + (y − 0,5) × 0,55 ± 0,17 (− si l'image était à gauche → au-dessus, + si elle était à droite → en dessous), puis bornée entre 0,14 et 0,74. Ensuite `placeImages()` pousse les logos/images hors du mot chanté et les garde dans la zone sûre. Les grands logos/images derrière le texte gardent leur centre dans la zone sûre.
5. *Faire les deux formats d'un même clip* : créer `projets/<nom>_9x16/` avec des liens vers les fichiers du projet horizontal (son, timeline, rythme, photos), un projet.json avec `"format": "vertical"` et les positions converties (formule du point 4). Rendu : `node tools/render.mjs projets/<nom>_9x16 --workers 4`.
6. *Vérification* : images de test avec la zone sûre dessinée par-dessus (`ffmpeg … -vf "drawbox=x=iw*0.06:y=ih*0.10:w=iw*0.81:h=ih*0.68:color=cyan:t=3"`). Le mot chanté et les logos/images importants doivent être dans le cadre.

## Erreurs à ne plus refaire (relevées par l'utilisateur)

Chaque erreur est écrite telle que je l'ai faite, puis la correction qui devient la règle. À relire avant chaque clip.

1. **J'ai oublié d'animer les cris et voix de fond (adlibs).** Sur « Don't step », le « Bleh » moqueur et les « Ah » n'avaient aucune animation.
   → Règle : chaque cri / voix de fond entre parenthèses dans les paroles est **montré** et **calé exactement** sur le moment où il est dit, en mesurant sur la voix isolée (demucs). Dans `paroles.txt`, écrire `~Ah` (mot de fond, affiché dans la couleur de la 2e voix). Un cri qui chevauche la phrase suivante (ex. « Bleh ») devient un logo/image qui illustre le cri, calé avec `"temps": [t0, t1]` dans `images` (juste le temps où il est dit, rien de plus). Pas d'icône libre qui colle ? On la dessine (ex. `langue_tiree` dans `tools/icones.cjs`, bloc `PERSO`).
2. **J'ai supprimé des mots chantés à l'écran.** « j'suis en » n'apparaissait pas avant « pétard », et « cup » disparaissait presque tout de suite.
   → Règle : **tout mot chanté doit être lisible au moins 0,25 s.** Après le calage, vérifier les mots qui se chevauchent (deux débuts à moins de 0,1 s) ou qui durent moins de 0,15 s avant la phrase suivante, et les recaler sur la voix isolée avec `"temps_mots"` (`{"ligne": {"position": t0}}`, ou la liste complète des débuts de la ligne).
3. **J'ai mis une icône qui ne correspond pas au sens du mot.** Pour « pixels », j'ai mis un carré coupé en 4 (une grille), alors que des pixels, c'est éparpillé.
   → Règle : le logo/image doit montrer **ce que le mot évoque vraiment**. Si aucune icône ne le montre bien, utiliser ou créer un effet (ex. effet `pixels` : petits carrés éparpillés qui clignotent) au lieu d'une icône approximative.
4. **J'ai mélangé les deux rappeurs dans le jeu de question / réponse.** Sur le refrain, un rappeur dit « don't step » et l'autre le répète, mais les sous-titres n'étaient ni séparés ni calés sur chaque voix (j'avais enlevé les répétitions entre parenthèses).
   → Règle : **ne jamais supprimer les répétitions / réponses entre parenthèses.** Quand deux voix se répondent : une **couleur par rappeur** (voix A = couleur d'accent de la palette, voix B = blanc), et chaque réplique calée sur SA voix. Dans `paroles.txt`, préfixer les mots de la 2e voix par `@`. Mesurer les débuts sur la voix isolée (creux d'énergie entre les répliques + Gemini sur le morceau entier), puis `"temps_mots"`.
5. **Mesurer sur la voix isolée, pas sur le mix.** Whisper sur le mix se trompe sur les adlibs et les répétitions ; Gemini sur un extrait coupé donne des temps faux (il recommence à 0). Méthode fiable : demucs (voix seule) → niveau toutes les 0,04 s (les creux = séparations) + Whisper sur la voix seule + Gemini sur le morceau entier, et on garde ce qui concorde.
6. **J'ai réutilisé des logos/images déjà vus dans les clips d'avant** (le poing de « Dedans » revenu presque pareil dans « Don't step »).
   → Règle : **varier les logos/images d'un clip à l'autre.** Avant le rendu, lancer `python3 tools/icones_deja_vues.py projets/<nom>` : toute icône déjà utilisée dans un autre clip est remplacée par une autre (nouvelle icône, autre angle, ou effet). Ajouter des icônes neuves à `tools/icones.cjs` si besoin.

7. **J'ai laissé un trou sans mouvement.** Sur « Don't step », de 47,5 s à 50,5 s la voix s'arrête (prod seule) et l'image restait figée sur la dernière phrase.
   → Règle : **chaque passage sans voix de plus de 1 s doit bouger.** Repérer les trous sur la voix isolée (niveau sous −40 dB), puis par défaut y mettre un **montage rapide** : effet `{"type": "montage", "t0", "t1", "coups": [temps du beat…], "images": [{"icone", "style"}…]}`, un logo/image plein écran qui claque à chaque temps avec un flash (reprendre les logos/images du clip). Attention : dans `images` et `effets`, la clé `temps` est réservée à `[début, fin]`.

   Autre choix (préféré par l'utilisateur sur « Don't step ») : le **survol** `"survol": {"t0", "t1", "coups": [temps du beat…]}` : la caméra recule, saute de groupe de mots en groupe de mots déjà chantés (sauts rapides de 0,18 s avec flou, puis elle plane au-dessus), et finit par plonger dans les initiales géantes juste avant la reprise de la voix. Les mots déjà chantés réapparaissent seulement pendant le survol.
8. **J'ai posé le mot suivant sur le cri, puis laissé un écran vide.** Au « Bleh », le mot de la phrase suivante arrivait sur la tête qui tire la langue ; ensuite il y avait une image vide entre le cri et la phrase suivante.
   → Règle : un cri qui se détache (Bleh, Beh, Skrrt…) est **seul à l'écran** : effet `{"type": "cri", "t0", "t1", "texte": "BEH", "icone": …}` (le cri en énorme + son logo/image, entrée sèche). La phrase suivante démarre juste après (`temps_mots`), et la sortie du cri se fait en fondu **pendant** que la phrase suivante arrive. **Jamais d'image vide entre deux phrases.**
9. **On voyait les « Han » avant de les entendre.** Ils étaient répartis à intervalles réguliers sur toute la fin au lieu d'être calés sur leur vrai début, et la mosaïque des initiales était remplie avec tous les mots, y compris ceux pas encore chantés.
   → Règle : chaque mot répété (Han, Yeah, Skrrt…) est calé sur **son** début mesuré sur la voix isolée, jamais réparti au hasard (pas de `calage` sur une longue fenêtre). La mosaïque ne se remplit qu'avec les mots déjà chantés (corrigé dans le moteur).

   Suite (même erreur refaite une 2e fois) : j'avais calé le 1er « Han » sur un bloc de voix qui n'était pas un « Han ». → **Compter les attaques** sur la voix isolée : il faut autant d'attaques nettes que de mots ; un bloc de voix qui ne correspond à aucun mot des paroles reste sans sous-titre (on le couvre avec le survol). Après le survol, les mots claquent (`ecrase`) pile sur leur début.
10. **Effets « illustration » disponibles** (demandés par l'utilisateur, à réutiliser quand le sens s'y prête, sans les répéter d'un clip à l'autre) : `trinque` (deux flûtes de champagne qui se tapent au temps `choc`, le champagne gicle), `cibleMouv` (cible qui bouge, viseur à côté, tir raté au temps `impact`), `danseurs` (petit bonhomme qui danse, debout sur un mot : `[{"sur", "apres", "style"}]`, 2-3 par clip, pas plus), `cri`, `pixels`, `montage`, `survol`.

## Chansons en arabe / darija (ou mélange de langues) : sous-titres mixtes

Méthode validée sur « Mghayer » (ElGrande Toto). L'utilisateur envoie 2 versions des paroles : (1) la partie voulue en
lettres latines, (2) les paroles complètes telles qu'écrites dans l'écriture d'origine (arabe + mots français en latin).
- **Ne faire QUE la partie demandée** (la version 1) : l'intro et les autres couplets restent dehors. Si les deux versions
  diffèrent sur un mot, suivre ce qui est chanté (vérifier avec Gemini en audio).
- **Écriture des sous-titres = la version 2, mot par mot** : darija en écriture arabe, mots français en lettres latines
  (« Salaire », « Bye-bye », « matraque »…). Ne JAMAIS tout mettre en arabe ni tout en latin. `paroles.txt` = version
  affichée ; `paroles_latin.txt` = version 1 (aide au calage). Les deux sont locales, jamais commitées.
- **Police** : Noto Kufi Arabic 900 (`engine/assets/fonts/noto-kufi-arabic-900.woff2`, licence OFL), en repli de chaque
  police latine (`Saira, Kufi`) : le moteur choisit tout seul la bonne police lettre par lettre.
- **Sens de lecture** : une phrase qui contient de l'arabe se lit de droite à gauche (le moteur inverse la ligne, la caméra
  va de droite à gauche) ; une suite de mots latins dedans (« 10 Juillet ») garde son ordre de gauche à droite.
- **Calage** : Whisper en français ne comprend pas la darija. Lancer Whisper en arabe (`language="ar"`) : seuls les TEMPS
  des attaques servent. Demander à Gemini (audio) le début et la fin de chaque ligne, croiser avec les attaques Whisper,
  écrire `"lignes_temps": [[t0,t1], ...]` dans projet.json, puis `python3 tools/timeline_lignes.py projets/<nom>`
  (pose les mots affichés sur les attaques de voix de chaque ligne). Refrains étirés (« mghayer… w mghayer ») :
  `"temps_mots": {"<n° ligne>": [t0 de chaque mot]}`.
- **Extrait** : début sur le temps juste avant le 1er mot de la partie, intro = 8 temps de la vraie prod sans voix (Demucs),
  fin = 8 temps de prod sans voix juste après le dernier mot (Demucs aussi, fondu de sortie), raccords 40 ms.
- Logos/images : `sur` accepte les mots arabes ; générer les liaisons par numéro de mot depuis `timeline.json`.
- Vérifier : images de test (arabe lisible, ordre des mots, titre dans la zone sûre), `--audit` = 0, puis rendu.

## Refaire le délire sur une nouvelle musique

```bash
cd clip-motion && npm install            # polices + icônes (une fois)
pip install librosa faster-whisper       # une fois
```

1. `mkdir projets/<nom>` et copier le mp3 en `projets/<nom>/audio.mp3`.
2. Rythme : `python3 tools/analyse_audio.py projets/<nom>/audio.mp3 projets/<nom>/rythme.json`
3. Voix, mot par mot : `python3 tools/timing_mots.py projets/<nom>/audio.mp3 projets/<nom>/mots_audio.json`
   (modèle `large-v3-turbo`, ~4 min ; s'il est déjà en cache : `HF_HUB_OFFLINE=1`). Si Whisper rate une
   partie (musique trop forte), vérifier avec Gemini en audio s'il y a de la voix à cet endroit.
4. `projet.json` : copier celui de `projets/decisions` et adapter :
   - `titre`, `artiste`, `signature` (nom du monteur), `monogramme` (2 lettres du logo), `duree`, `paroles_debut`
   - `intro` : finit juste avant le premier mot chanté
   - `sections` : couplet / refrain / mosaique (lire `mots_audio.json` : les lignes qui reviennent = refrain)
   - `mosaique` : `lettres` = initiales de l'artiste, sur le dernier refrain ; `dezoom` juste après la voix
   - `recap` et `fin` sur l'outro instrumentale
   - `images` / `effets` : 1 image toutes les 5 à 15 s, sur un mot fort (champ `mot` = mot imposé en mode modèle)
5. Paroles : si l'utilisateur les donne, les mettre dans `projets/<nom>/paroles.txt` (une ligne = une phrase à l'écran).
   Sinon le mode MODÈLE affiche `tools/texte_modele.txt` sur le rythme exact de la voix.
   Ne jamais taper soi-même les paroles d'une chanson du commerce : demander à l'utilisateur de les coller.
6. `python3 tools/construire_timeline.py projets/<nom>`
7. Vérifier des images fixes : `node tools/render.mjs projets/<nom> --echelle 0.5 --images 18,30,66,140` → `out/<nom>_images/`
8. Rendu final : `node tools/render.mjs projets/<nom> --workers 4` → `out/<nom>.mp4` (~5 min pour 3 min de son),
   puis l'envoyer avec SendUserFile. Extrait : `--debut 20 --fin 40`. Aperçu rapide : `--echelle 0.5`.

## La recette du style (ce que le moteur reproduit)

- **Fond** noir, grain léger, vignettage. Palette : blanc `#fff`, rouge `#d3121b`, rouge sombre `#7c0b10`, gris `#8d8d8d`, feu jaune→rouge.
- **Police** : Saira 900 italique élargie (≈ la police du clip original) ; variante condensée ; Permanent Marker pour quelques petits mots.
- **Mur de mots** : chaque phrase = un bloc, 3 tailles (mot fort 1, moyen 0,6, petit 0,33), petits mots empilés,
  1 bloc sur 3 avec un mot couché à 90° sur le côté. Les blocs se collent à droite ou dessous du précédent ;
  nouveau mur toutes les 4 à 7 phrases et à chaque section (coupe sèche + flash).
- **Mot chanté** : pop en 0,13 s (0,25 → 1,14 → 1, ou écrasé 1,6 → 1, ou glissé sous masque), blanc avec halo
  (rouge ou dégradé feu sur les mots forts des refrains).
- **Mot passé** : gris, rouge sombre, contour rouge, contour blanc ; en refrain : néon rouge (contour + halo).
- **Caméra** : glisse vers chaque mot (0,16 s dans le même bloc, 0,26 s vers le bloc suivant, easing expo) avec un
  petit recul pendant le trajet, contre-rotation des blocs tournés, rotation de 90° une fois sur deux sur un mot
  couché, punch de zoom +7 % sur les kicks, tremblement 2 à 13 px, flou de mouvement directionnel.
- **Images** : icônes détourées (game-icons.net CC BY 3.0, Phosphor MIT) en style thermique / feu / or / blanc ;
  entrée pop, glissé ou tourné en 0,22 s ; sortie écrasée en 0,1 s ; 1 à 2 s à l'écran.
- **Effets** : aplats rouges, taches, cercles, écran TV VHS, flammes, fumée, braises, stries, étincelles, bulles,
  herbe, neige, cible (`FX` dans `engine/engine.js`).
- **Intro** : crédit → logo monogramme (séparation RGB → néon cyan → blanc + nom) → barre LOADING → nom de
  l'artiste rouge flou dans la fumée → titre rouge usé qui pulse.
- **Fin** : dernier refrain rangé dans les initiales géantes, dézoom de 4 s, montage rapide calé sur les temps, titre rouge flou.

## Réglages avancés de `projet.json` (copiés du clip de référence)

- `piles` : `{"<n° ligne>": "haut"|"bas"}` → la phrase s'affiche un mot par ligne qui monte ou descend, les mots
  passés deviennent gris. Sans ça, ~15 % des phrases de couplet deviennent des piles (`part_piles`).
- Refrains : les blocs s'enchaînent en chaîne qui tourne de 0/±30/±90° (`part_chaines` pour les couplets, 0,3).
- Sections `refrainB` (contour néon rouge en police condensée) et `mosaique` (lettres géantes remplies des mots).
- `feu` : mots en dégradé feu (ex. `["SEUM"]`) ; `remplacements` : `{"CASH":"CA$H"}` ;
  `lettres_icones` : `{"FAUCON":"oeil"}` → le O devient une icône ; `part_accents` : 1 lettre rouge par mot (0,22).
- `calage` : `{"<n° ligne>": [début, fin]}` quand Whisper rate une phrase (on vérifie le temps avec Gemini en audio).
- Images et effets liés à un mot : `{"sur":"FAUCON","apres":12,"decal":-0.2,"duree":1.4,...}`
  (`apres` = temps mini pour viser la bonne occurrence). Styles d'image : thermique, feu, or, blanc, jaune, rose,
  sable, blancGris, grisFonce ; entrées pop/glisse-b/glisse-h/zoom/fondu.
- Effets ajoutés : `plein` (écran couleur + lignes), `titre`, `pluie` d'icônes, `ligne`, `damier`, `glitchrgb`,
  `fumee` (`couleur` sable/gris/rouge, `densite` > 1 = nuage épais).
- Paroles : `paroles.txt` et `timeline.json` contiennent les paroles → dans le `.gitignore`, ne jamais les commiter.

## Analyser un autre clip de référence

1. Retrouver la vidéo (recherche web ou `youtube-com/videos/channel_videos` via Firecrawl Alexandria).
2. Images réelles toutes les 2 s : `scrapecreators/youtube/video` donne `storyboardSpec` ; télécharger
   `https://i.ytimg.com/sb/<id>/storyboard3_L2/M<n>.jpg?sqp=...&sigh=<sigh du niveau L2>` (grilles 5×5 de 160×90),
   découper et étiqueter chaque case avec son temps (n × intervalle).
3. Gemini (`.claude/skills/analyse-youtube/`), deux questions précises, en demandant des chiffres et « incertain » si besoin :
   - **Style** : format, fond (hex), typo (style, police probable, casse, taille en % de l'image, position),
     animation des paroles (unité, type, durée, easing, sortie), images (nature, entrée/sortie, lien avec les mots,
     5 exemples horodatés), caméra, transitions, synchro musique, effets, intro, outro, recette en une phrase.
   - **Mécanique** (sans recopier les paroles) : mur de mots (placement, % de mots à 90°, hiérarchie des tailles),
     caméra (durées, rotations, zooms, tremblement, flou), états actif/passé, entrée d'un mot, styles par section
     avec plages de temps, décors non-texte horodatés, outro, intro.
4. Si l'utilisateur envoie le mp4 : planches de contact horodatées à 2 i/s
   (`ffmpeg -vf "fps=2,scale=320:180,drawtext=...%{pts}"` puis `tile=6x6`), et bandes à 25 i/s sur les passages rapides.
   Puis comparer côte à côte original / rendu (`--images t1,t2,...`) aux mêmes instants et corriger jusqu'à ce que ça colle.
5. Croiser Gemini avec les vraies images du storyboard (Gemini se trompe parfois) avant de régler `projet.json` et le moteur.

## Limites légales

Copier le style et la méthode, jamais les images, le logo ni les photos du clip d'origine. Les icônes sont libres
(mettre « Icônes : game-icons.net (CC BY 3.0) » dans la description si le clip est publié). Une vidéo sur une chanson
du commerce peut être bloquée ou monétisée par l'ayant droit (Content ID) : sans accord, la garder pour s'entraîner.
