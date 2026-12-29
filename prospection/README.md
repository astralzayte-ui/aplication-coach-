# Prospection : trouver les restaurants à qui refaire la carte

```bash
python telecharger.py Bretagne "Pays de la Loire"          # liste officielle DATAtourisme, par région
python restaurants.py sortie/bretagne.jsonl sortie/regions/<fichier>.csv --max 700     # --part 1/4 : à plusieurs en même temps
python restaurants.py sortie/zrelu1.jsonl --reprendre      # relit les sites ratés (les nouveaux fichiers passent après les anciens)
python choisir.py --ajouter --nombre 1000                  # trie et complète la liste, sans toucher aux restaurants déjà choisis
python verifier.py                                          # relit chaque carte, écarte fêtes, boutiques, étoilés
python petits.py                                            # registre officiel : écarte les grands, les chaînes et les fermés
python choisir.py --ajouter --nombre 1000                  # retire les écartés, écrit sortie/liste.csv
python relire.py 1 25 planche.png                           # planche pour regarder les cartes soi-même
```

- Seules les adresses affichées en clair sur le site du restaurant sont retenues : contact@, info@…, ou une boîte
  gmail, outlook… qui porte le nom du restaurant. Jamais « prenom.nom@ ».
- Orange, Wanadoo et Free ne disent pas si une adresse existe : ces restaurants passent en dernier.
- Le `robots.txt` de chaque site est respecté.
- `sortie/` contient des contacts : ce dossier n'est jamais envoyé sur GitHub, le dépôt est public.
- Un site ajouté à `sortie/ecartes.txt` ne revient plus dans la liste.

## Des cartes aux mails

```bash
python mettre_en_carte.py      # range le texte de chaque carte (Gemini, quota gratuit)
python controler_prix.py       # deuxième contrôle, sans Gemini : retire les plats au prix douteux
node apercus.mjs               # fabrique les aperçus (--tout : refait aussi les anciens)
python mails.py --max 500      # écrit la campagne dans sortie/envoi/
node ../site-salle-et-chambre/construire.mjs --final   # met chaque aperçu sur sa page privée
```

- Personne ne reçoit de mail sans son propre aperçu. `apercus.mjs` refuse les cartes trop courtes, datées, en double ou
  gastronomiques. `sortie/sans-apercu.txt` : cartes écartées à l'œil.
- `mails.py` ne garde que les adresses vérifiées (`sortie/adresses-bonnes.txt`). `sortie/stop.txt` : ont dit stop, pour toujours.
- Les textes se changent dans `mails.txt`.

## L'envoi

L'outil d'envoi compris avec les adresses Outreach2day importe un tableau : la colonne `email`, et les autres
deviennent `{{nom}}`, `{{lien}}`, `{{domaine}}`. Il se pilote aussi par son connecteur (https://outreach2day.com/mcp/campaigns).

Avant de lancer : site en ligne, un aperçu ouvert depuis un vrai téléphone, un mail d'essai reçu, adresses vérifiées,
arrêt automatique dès qu'un restaurant répond. Avant la relance : retirer ceux qui ont utilisé la page de désinscription.
Rien ne part sans l'accord du propriétaire.
