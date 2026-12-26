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

## Des cartes aux mails

```bash
python mettre_en_carte.py      # range le texte de chaque carte (Gemini, quota gratuit)
python controler_prix.py       # deuxième contrôle, sans Gemini : retire les plats au prix douteux
node apercus.mjs               # fabrique les aperçus
python mails.py                # écrit les deux campagnes dans sortie/envoi/
node ../site-salle-et-chambre/construire.mjs --final   # met chaque aperçu sur sa page privée
```

- Un restaurant sans aperçu sûr reçoit le mail qui en propose un. `sortie/sans-apercu.txt` : cartes écartées à l'œil.
- Adresses laissées de côté par `mails.py` : `sortie/stop.txt` (ont dit stop), `sortie/adresses-refusees.txt` (la boîte
  n'existe pas), `sortie/adresses-incertaines.txt` (le serveur ne le dit pas : à écrire plus tard, en petit nombre).
- Les textes se changent dans `mails.txt`.

## L'envoi

L'outil d'envoi compris avec les adresses Outreach2day importe un tableau : la colonne `email`, et les autres
deviennent `{{nom}}`, `{{lien}}`, `{{domaine}}`. Il se pilote aussi par son connecteur (https://outreach2day.com/mcp/campaigns).

Avant de lancer : site en ligne, un aperçu ouvert depuis un vrai téléphone, un mail d'essai reçu, adresses vérifiées,
arrêt automatique dès qu'un restaurant répond. Avant la relance : retirer ceux qui ont utilisé la page de désinscription.
Rien ne part sans l'accord du propriétaire.
