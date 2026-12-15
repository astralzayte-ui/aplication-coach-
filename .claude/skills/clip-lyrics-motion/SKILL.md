---
name: clip-lyrics-motion
description: Faire ou modifier un clip lyrics en motion design pour TikTok/Instagram (9:16), avec typographie néon rouge 2.5D, personnages animés qui racontent les paroles, paroles vérifiées et sens analysé (argot nouchi, références), calage mot à mot sur le MP3. À utiliser pour chaque nouveau clip de l'utilisateur. Exemple réalisé : L2B – Dedans.
---

# Clip lyrics motion — méthode obligatoire

L'utilisateur fait tous ses clips ici et poste un clip par jour sur TikTok et Instagram. Réponses courtes, sans blabla. S'il demande « oui ou non », répondre seulement oui ou non. Livrer la vidéo directement (SendUserFile) quand elle est finie.

## 1. Paroles : vérifier, puis comprendre (jamais seulement « ce qu'on entend »)
1. Partir des paroles envoyées par l'utilisateur. Les recouper avec Genius (firecrawl_scrape sur genius.com, curl est bloqué) et une écoute Gemini des passages douteux (`scripts/gem_audio.sh`). Les paroles envoyées contiennent souvent des fautes d'écoute (ex. « makia » au lieu de « l'maquis », « Marco Mille » au lieu de « Marcory »).
2. Analyser le **sens** de chaque ligne : argot (nouchi ivoirien, argot FR), lieux, personnes, marques, références culturelles. Voir `glossaire-nouchi.md`. Chercher sur le web ce qui est inconnu.
3. Écrire l'analyse ligne par ligne (`exemple-l2b-dedans/analyse-paroles.md` montre le format) : sens réel → image/scène choisie. Une image fausse (ex. une assiette pour « brunch » quand l'utilisateur veut un joint) est une erreur grave.
4. Si l'utilisateur affirme une version d'une parole, la suivre à l'écran et lui signaler en une ligne ce que disent Genius et Gemini.

## 2. Calage (synchro)
- Alignement forcé CTC sur les paroles corrigées : `scripts/ctc_align.py seg16k.wav mots.json sortie.json mms.onnx` (venv avec `ctc-forced-aligner` version ONNX ; le modèle se télécharge depuis huggingface.co/deskpai/ctc_forced_aligner).
- Recouper avec Whisper (`scripts/whis_words.py`, modèle medium) : là où CTC et Whisper diffèrent de plus de 0,25 s, écouter (Gemini) et trancher.
- `scripts/prep_cut.py` : coupe, décale les temps et les kicks sur l'extrait choisi.
- Kicks : `scripts/beats.py`.

## 3. Image : format et narration
- **Format par défaut : 1080×1920, 30 i/s** (TikTok = Instagram Reels). Moteur : `template/clip-vertical.html` (l'ancien 16:9 : `template/clip.html`).
- **Chaque ligne raconte une petite scène** avec les personnages articulés (`guy()` : poses walk, run, dance, cheer, throw, point, flex, carry, stand ; options fem, cap, glasses, chain, item bottle/phone). S'il parle d'hommes → des hommes qui marchent ou courent ; d'une foule → une foule qui court ; d'un lieu → le décor (maquis, scène, tapis rouge, panneau de rue…).
- Le héros (« moi ») est en rouge, les autres en blanc.
- Zones : A au-dessus du texte (icônes, panneaux), B sous le texte (scènes), libres (tunnel, billets, avion, drapeau…). Ancrer une scène sur un mot **tôt** dans la ligne (`fx@N`) pour qu'elle ait le temps de jouer. Vérifier les durées avec `scripts/blockinfo.js`.
- Texte rouge foncé (jamais bleu). Paroles répétées = mêmes animations.
- **Fond** : pas de neige ou de grain télé (refusé). Fonds disponibles avec `?bg=` : `braise` (par défaut), `bokeh`, `laser`, `wax` (pagne ivoirien). Proposer les fonds en image (`scripts/bgshots.js`) quand c'est pertinent.
- Fin : mosaïque verticale du nom de l'artiste et du titre (`ARTIST`, `TITLE`).

## 4. Construire et rendre
```bash
python3 - <<'EOF'
h=open('template/clip-vertical.html').read()
h=h.replace('/*WORDS*/[]',open('words.json').read()).replace('/*KICKS*/[]',open('kicks.json').read())
open('build-v.html','w').write(h)
EOF
```
1. Images de contrôle : `node scripts/frames.js "$PWD/build-v.html" controle "1,5,10"`. `warn` doit être vide.
2. Rendu sur 4 cœurs : `node scripts/render_range.js build-v.html out A B`, lancé 4 fois sur des plages différentes.
3. Encodage :
```bash
ffmpeg -framerate 30 -i out/seq/%05d.jpg -i audio.m4a -map 0:v -map 1:a -c:v libx264 -crf 20 -preset slow -pix_fmt yuv420p -c:a aac -b:a 192k -shortest -movflags +faststart clip.mp4
```
Le son est coupé avant la phrase suivante, avec une fin en écho (voir `BRIEF-L2B-DEDANS.md` §8).

Le son n'est pas dans le dépôt : le demander à l'utilisateur. Ne pas télécharger le son depuis YouTube.
Lire `BRIEF-L2B-DEDANS.md` pour l'historique et le détail du moteur.

## Préférences validées par l'utilisateur (L2B – Dedans)
- **Couleurs** : faire analyser le clip officiel par Gemini (palette hex), proposer 3 thèmes fond + sous-titres (`THEMES` dans le template, `?theme=`), l'utilisateur choisit. L2B – Dedans : thème `tropical` (vert palmier, lune, lucioles, texte blanc / sable / or).
- **Entrée des paroles = comme la vidéo de référence** (Josman « Décision », `analyse-gemini-josman-*.md`) : mot-clé = pop d'échelle 0 → 105 % → 100 % en 5 images + sursaut de glow ; punchline = pop + dédoublement glitch 4 images ; contour = révélation par masque gauche→droite en 5 images ; petit mot = glissé court avec flou de mouvement 4 images. Secousse 5 à 12 px seulement.
- Mot-titre (« dedans ») = **trou noir** (`tunnel`) : aspiration/zoom, traînées swoosh, onde de choc à chaque mot fort, sans cadres penchés.
- Pas de bruitages ajoutés sur la musique (le « swoosh » demandé concernait l'animation des sous-titres).
- Danses = pas du **clip officiel** (le faire analyser par Gemini avec `analyse-youtube`), synchronisées sur le BPM du morceau.
- Scènes racontées en actions calées sur le tempo (ex. il descend du jet marche par marche, la foule l'acclame et le prend en photo).
- Pas de nom de marque écrit quand l'objet suffit (voiture sans « Range Rover »).
- Garder les paroles réellement chantées (« brunch »), illustrer leur sens.
