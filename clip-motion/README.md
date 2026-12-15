# clip-motion

Lyrics video en motion design (typographie cinétique) à partir d'un mp3. Le mode d'emploi complet et la recette
du style sont dans `.claude/skills/clip-motion/SKILL.md`.

```bash
npm install
pip install librosa faster-whisper
python3 tools/analyse_audio.py projets/<nom>/audio.mp3 projets/<nom>/rythme.json
python3 tools/timing_mots.py   projets/<nom>/audio.mp3 projets/<nom>/mots_audio.json
python3 tools/construire_timeline.py projets/<nom>
node tools/render.mjs projets/<nom> --echelle 0.5 --images 20,40,70   # vérifier
node tools/render.mjs projets/<nom> --workers 4                       # → out/<nom>.mp4
```

- `engine/` : moteur canvas (mur de mots, caméra, images, effets, intro, fin), rendu image par image.
- `tools/` : analyse du rythme, timing des mots (Whisper), alignement des paroles, rendu vidéo (Playwright + ffmpeg).
- `projets/<nom>/projet.json` : tout le réglage d'un clip (sections, images, effets, textes).

La musique, la transcription et les paroles restent en local (voir `.gitignore`).
Icônes : game-icons.net (CC BY 3.0) et Phosphor (MIT). Polices : Saira, Bebas Neue, Permanent Marker (OFL).
