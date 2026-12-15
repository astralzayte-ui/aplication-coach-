# Brief pour Claude : clip lyrics « L2B – Dedans » (1:52 → 3:07)

Ce dossier contient tout le travail déjà fait. Lis ce fichier en entier avant d'agir : l'utilisateur ne veut pas réexpliquer.

## 1. Ce que l'utilisateur veut
Faire des **clips lyrics en motion design** dans le style d'un clip qu'il aime : **« Josman – Décisions (Lyrics Video) » réalisé par Hurcle S** (https://youtu.be/eLzLkhwiURU). Les deux analyses faites par Gemini sont dans `analyse-gemini/`.

Premier projet réalisé : **L2B – « Dedans »**, extrait de **1:52 à 3:07** (75 s).

Règles de travail de l'utilisateur :
- Réponses **courtes, sans blabla**. S'il demande « oui ou non », répondre oui ou non.
- Paroles **calées au mot près** sur la musique, image qui réagit au **rythme** (kicks).
- **Le plus d'animations possible** : une animation par idée des paroles.
- **Paroles répétées = mêmes animations** (le refrain revient identique).
- Texte en **rouge un peu foncé** (il a refusé le bleu).
- Livrer la vidéo directement dans la conversation, dès qu'elle est finie.

## 2. Le style (ce qui fait l'identité du clip de Josman)
D'après Gemini et des images vérifiées de la vidéo, c'est de la **typographie animée 2.5D** (After Effects), **pas de la vraie 3D** :
- Fond noir profond, fumée rouge en arrière-plan, grain de film, vignettage.
- Police display **très grasse, condensée, inclinée, tout en majuscules**. Ici : *Saira Condensed 900* avec inclinaison -0.2 pour les mots clés, *Saira italique 900* pour les petits mots de liaison.
- Les **petits mots s'empilent par deux** devant le **gros mot clé**. Le mot qui vient d'arriver brille ; les précédents s'assombrissent et se floutent (effet de profondeur).
- Mot clé : apparition **« pop »** (échelle 1.5 → 1 avec léger dépassement), **glow néon** en double passe, qui **pulse sur les kicks**.
- **Caméra qui fonce d'un mot à l'autre** (ease out expo). Transitions entre écrans : coupe sèche + glitch, glissement rapide avec **flou de mouvement**, **rotation à 90°**, descente.
- **Secousses** sur les mots forts et les kicks ; **RGB split** et tranches d'image décalées sur les coupes.
- Une **icône animée par idée** des paroles (dans le clip de Josman : bouteille, cible, tapis roulant, rose, billets, etc.).
- Silhouette en **vision thermique** (dégradé noir → rouge → orange → jaune → blanc + lignes de balayage).
- Fin : **dézoom** qui révèle que tous les mots forment le **nom de l'artiste en mosaïque** (chez Josman « J.O.S », ici « L.2.B »), puis glitch et noir.

## 3. Le résultat obtenu
`L2B-Dedans-clip-lyrics.mp4` : 75 s, 1920×1080, 30 i/s, H.264, avec le son de l'extrait.
- 273 mots calés (Gemini + Whisper local) ; les secousses et le glow suivent 192 kicks détectés (≈126 BPM).
- 50 écrans, une icône animée par idée : tunnel (dedans), triangle danger + flash rouge + silhouette thermique féminine, cadenas, éclair, flèches qui tournent, deux personnages qui s'éloignent, cœur brisé, bouton « next », œil, deux doigts, boule disco, bulle barrée, tasse fumante, Range Rover qui arrive, pluie de billets, cintre, neige + flash blanc, masque, auréole, cornes, avion qui décolle, drapeau ivoirien (225), fissures, cœur de glace, silhouette thermique masculine, foule avec flashs de téléphones, glitch, cigare fumant, verre de vin, horloge sur 16 h, compteur jusqu'à 10 000 F, électrocardiogramme, avion qui atterrit, couronne, 5 impacts numérotés, bouteille de Clase Azul, mosaïque finale « L.2.B ».
- Les deux refrains utilisent exactement les mêmes animations.
- Limites : le calage a été vérifié à l'image, pas à l'oreille. Le passage 40–60 s (couplets de D2) est le moins sûr. Pour « Marco Mille… alloco », la transcription a entendu d'autres paroles ; c'est la version fournie par l'utilisateur qui est affichée.

## 4. Technologie
Motion design **codé** : JavaScript + Canvas 2D (`clip.html`), rendu image par image avec **Playwright** (Chromium), encodé avec **FFmpeg**, puis le son est remis dessus. Pas d'After Effects.

## 5. Contenu du dossier
| Fichier | Rôle |
|---|---|
| `clip.html` | Le moteur + le « script » du clip (gabarit avec `/*WORDS*/`, `/*KICKS*/`, `/*DUR*/` à remplir) |
| `donnees/extrait-1m52-3m07.mp3` | Le son de l'extrait (0 s = 1:52 du morceau) |
| `donnees/final_words.json` | **Temps de chaque mot** `[{"t":secondes,"w":"mot"}]` : c'est ce qu'on édite pour décaler un mot |
| `donnees/kicks.json` | Temps des kicks (secondes) |
| `donnees/words1.json`, `whisper_all.json` | Transcriptions brutes (Gemini, Whisper), pour référence |
| `scripts/build.py` | Remplit le gabarit → `build.html` |
| `scripts/frames.js` | Sort des images de contrôle à des instants donnés |
| `scripts/render.js` | Rend toutes les images (30 i/s) |
| `scripts/beats.py`, `whis.py`, `align.py`, `gem_audio.sh` | Pour refaire le calage sur un autre morceau |
| `analyse-gemini/` | Analyse du clip de Josman par Gemini |

## 6. Comment modifier la vidéo
Prérequis : Node + Playwright avec Chromium, Python 3, FFmpeg. Polices Google Fonts : il faut un accès réseau à fonts.googleapis.com.

**Où changer quoi**
- **Décaler un mot** : modifier son `t` dans `donnees/final_words.json`. Les temps doivent toujours augmenter.
- **Texte, style d'un mot, animation, transition** : constantes `CHORUS` (refrain, réutilisé deux fois) et `SCRIPT` dans `clip.html`. Une ligne = un écran : `[texte, effets, transition]`.
  - `*MOT` gros, `!MOT` gros et vif, `~MOT` contour néon, sans préfixe = petit mot, `_` lie des mots en une seule tuile, `/` passe à la ligne dans l'écran.
  - Suffixes : `^spread` (lettres qui s'écartent), `^stutter` (écho), `^shake` (lettres qui tremblent), `#r` / `#w` (flash rouge / blanc).
  - Effets (2ᵉ champ, séparés par des espaces) : tunnel danger cadenas eclair changer distance coeurcasse next oeil deux disco bulle tasse range billets cintre neige masque aureole cornes avion drapeau fissure coeurglace thermiqueF thermiqueM fumee foule glitch cigare verre horloge16 compteur pouls atterrir couronne coups bouteille. `effet@N` déclenche l'effet sur le N-ième mot de la ligne (0 = premier) ; sinon il part sur le dernier gros mot. Un nouvel effet s'ajoute comme une fonction dans l'objet `FX`.
  - Transitions (3ᵉ champ) : `cut`, `whip`, `rot`, `down`.
  - Les mots du script doivent suivre **exactement** l'ordre de `final_words.json` (un `_` consomme plusieurs mots). Vérifier que `clipInfo().warn` est vide (`frames.js` l'affiche).
- **Couleurs** : objet `C` en haut de `clip.html` (`big` = mot clé, `hot` = mot vif, `small` = petits mots, `out` = contour, `glow`).
- **Mosaïque finale** : `name='L.2.B'` ; elle commence 0,32 s après le dernier mot (`MOS`).
- **Cartouche du titre** (« L2B — DEDANS », 3 premières secondes) : fin de `renderScene`.
- **Taille du texte, cadrage** : calcul de `z` dans la boucle des images clés de la caméra (`K.push`) ; tailles de police dans `SZ`.

**Reconstruire** (depuis ce dossier) :
```bash
python3 -I scripts/build.py clip.html donnees/final_words.json donnees/kicks.json 75 build.html
```
```bash
node scripts/frames.js "$PWD/build.html" "$PWD/controle" "3.4,13.1,26.5,34.6,61.5,74.5"
```
Regarder les images de contrôle avant le rendu complet, puis :
```bash
node scripts/render.js "$PWD/build.html" "$PWD/out"
```
```bash
ffmpeg -y -framerate 30 -i out/seq/%05d.jpg -i donnees/extrait-1m52-3m07.mp3 -map 0:v -map 1:a -c:v libx264 -crf 22 -preset slow -pix_fmt yuv420p -c:a aac -b:a 192k -af "afade=t=out:st=74.4:d=0.6" -t 75 -movflags +faststart L2B-Dedans-clip-lyrics.mp4
```
Le rendu complet prend environ 10 minutes (2 250 images).

## 7. Refaire le même style sur un autre morceau
1. Demander le MP3, le début et la fin, les paroles, la couleur. Ne pas télécharger le son depuis YouTube et ne pas recopier soi-même des paroles protégées.
2. Découper : `ffmpeg -ss <début> -to <fin> -i son.mp3 seg.mp3`, plus `seg.wav` (mono 22 050 Hz) et `seg16.wav` (mono 16 kHz).
3. Kicks : `python3 -I scripts/beats.py seg.wav beats.json`, puis mettre la liste `kicks` dans `kicks.json`.
4. Temps des mots : Gemini (`scripts/gem_audio.sh seg.mp3 consigne.txt words1.json`, réponse JSON `{"words":[{"t","w"}]}`), puis Whisper local (`pip install faster-whisper` dans un venv, `whis.py seg16.wav whisper.json medium "mots rares"`). Gemini dérive jusqu'à ±0,4 s ; Whisper saute parfois un passage, qu'il faut alors retranscrire à part. Fusionner avec `align.py words1.json whisper.json aligned.json`, corriger à la main, puis enregistrer `final_words.json`.
5. Réécrire `CHORUS` / `SCRIPT`, `C`, `name`, le cartouche, puis reconstruire comme au §6.

## 8. Version 2 — verticale TikTok/Instagram (décembre 2026)
Demandes de l'utilisateur : format TikTok/Instagram, paroles corrigées et **comprises** (argot ivoirien, références), illustrations fidèles au sens, scènes avec des personnages qui marchent, courent et dansent (« effet waouh », les paroles racontent une histoire), meilleure synchro, fond sans « neige de vieille télé », clip raccourci : de « (de-de-dedans) / Tout le monde sait qu'elle est dedans » jusqu'à « elle a revu son ex ».

- Moteur : `template/clip-vertical.html` (1080×1920). Données : `exemple-l2b-dedans/words-vertical.json` et `kicks-vertical.json` (temps relatifs au début de la coupe = 14,0 s de l'extrait 1:52–3:07). Corrections et sens : `exemple-l2b-dedans/analyse-paroles.md`.
- Calage : alignement forcé CTC (`ctc-align.json`), recoupé avec Whisper medium ; écart médian de 0,07 s avec l'ancien calage, et les 11 écarts de plus de 0,3 s ont été tranchés un par un.
- Son : `atrim 14.0→71.8` net, puis `71.8→72.45` (le mot « ex ») avec écho et fondu (la phrase « Si t'es trop là-bas » qui suit est coupée) :
```bash
ffmpeg -i extrait-1m52-3m07.mp3 -filter_complex "[0:a]atrim=14:71.8,asetpts=N/SR/TB[a];[0:a]atrim=71.8:72.45,asetpts=N/SR/TB,apad=pad_dur=3,aecho=1:0.9:280|560|840:0.45|0.3|0.18,afade=t=out:st=1.2:d=2.1[b];[a][b]concat=n=2:v=0:a=1,afade=t=in:d=0.05,alimiter=limit=0.95" -t 61.08 -c:a aac -b:a 192k audio-v.m4a
```
- Fonds proposés : braise (retenu par défaut), bokeh, lasers, pagne wax (`?bg=` ou `setBG()`).
