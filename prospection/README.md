# Prospection : trouver les restaurants à qui refaire la carte

```bash
python telecharger.py Bretagne "Pays de la Loire"          # liste officielle DATAtourisme, par région
python restaurants.py sortie/bretagne.jsonl sortie/regions/<fichier>.csv --max 700
python choisir.py --nombre 400                              # trie et vérifie que le domaine reçoit des mails
python verifier.py                                          # relit chaque carte, écarte fêtes, boutiques, étoilés
python relire.py 1 25 planche.png                           # planche pour regarder les cartes soi-même
python choisir.py --nombre 100                              # écrit sortie/liste.csv
```

- Seules les adresses générales affichées en clair sur le site du restaurant sont retenues (contact@, info@…).
- Le `robots.txt` de chaque site est respecté.
- `sortie/` contient des contacts : ce dossier n'est jamais envoyé sur GitHub, le dépôt est public.
- Un site ajouté à `sortie/ecartes.txt` ne revient plus dans la liste.
