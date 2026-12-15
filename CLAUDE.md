# Règles de travail

- **Réponse complète obligatoire** : pour chaque question ou recherche, chercher à fond avec tous les outils et ne revenir qu'avec une réponse finale qui respecte toutes les conditions. Revenir vers l'utilisateur seulement après avoir épuisé toutes les pistes, ou pour une action que lui seul peut faire. Détails : `.claude/skills/reponse-complete/SKILL.md`.
- **Vidéos YouTube** : les analyser nativement avec Gemini via `.claude/skills/analyse-youtube/` (bascule automatique de modèle si quota atteint).
- **Motion design** : 39 skills vidéo et animation dans `.claude/skills/`, toolkit Remotion dans `motion-studio/claude-motion/`. Guide : `motion-studio/README.md`.
- **Clips lyrics** : pour chaque clip, utiliser uniquement le skill `clip-video` (méthode « Décisions » : typographie cinétique rouge/blanc/noir, caméra qui file de mot en mot, icônes et 3 photos libres de droits). Code dans `clip-motion/`. Format vertical 9:16 TikTok/Instagram (`"format": "vertical"` dans `projet.json`), paroles fournies par l'utilisateur, carton de fin « EDITED BY LE DOUBLE J ». Exemple complet : `clip-motion/projets/dedans/`. Profil réseaux : `motion-studio/profil-reseaux.md`.
