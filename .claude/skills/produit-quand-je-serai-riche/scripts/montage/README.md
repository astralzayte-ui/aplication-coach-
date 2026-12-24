# Fabriquer une pub

1. `voixsure.py sortie.wav "texte" "texte"` : 4 prises max de la voix clonée (VoxCPM2, réf. ref/voix_hd.wav), garde celle que Whisper entend à 100 %.
2. `timings.py voix.wav.json chunks.txt > subs.txt` : cale chaque sous-titre sur les mots entendus (chunks : texte affiché|texte dit).
3. `build.sh dossier voix.wav subs.txt sortie.mp4` : 720x1280, accroche, sous-titres, carte prix, mention IA, musique.

Le dossier contient brut.mp4, musique.mp3 et t/ (hook, prix, marque, ia). Toujours vérifier : le prix dit = le prix sur Shopify.
