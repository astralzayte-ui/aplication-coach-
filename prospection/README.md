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
node marques.mjs               # regarde chaque site : couleurs, écritures, textes
python identites.py            # résume l'identité du restaurant : cuisine, histoire, nom
python idees.py                # ce que sa gravure peut montrer, du plus personnel au plus général
python index_gravures.py johnny_automatic     # et Firkin : répertorie les gravures du domaine public (Openclipart)
python gravures.py chercher    # puis telecharger, puis noter
python attribuer.py            # donne une gravure à chaque restaurant, jamais deux fois la même
python composer.py [hôte…]     # couleurs, écriture et mise en page de chaque carte
node apercus.mjs --tout        # fabrique les aperçus : recto, verso, version téléphone (sans --tout : seulement les manquants)
python mails.py --max 500      # écrit les trois campagnes dans sortie/envoi/
node ../site-salle-et-chambre/construire.mjs --final   # met chaque aperçu sur sa page privée
```

- Refaire un aperçu change son adresse : relancer ensuite `mails.py`, puis `construire.mjs`.
- Personne ne reçoit de mail sans son propre aperçu. `apercus.mjs` refuse les cartes trop courtes, datées, en double,
  gastronomiques, et les images vides. `sortie/sans-apercu.txt` : cartes écartées à l'œil.
- `sortie/gravures/fixe.json` : les gravures choisies à l'œil. Elles passent avant le choix automatique.
- `mails.py` ne garde que les adresses vérifiées (`sortie/adresses-bonnes.txt`). `sortie/stop.txt` : ont dit stop, pour toujours.
- Trois campagnes : `avec-lien-a` et `avec-lien-b` (deux objets différents, un restaurant sur deux), et `sans-lien`. Les boîtes Microsoft classent souvent un premier mail avec lien en spam, donc
  ces restaurants reçoivent « Je vous l'envoie ? ». Leur page est quand même en ligne, prête pour la réponse.
- Les menus faits maison (Canva, Word…) partent en premier. La relance propose la version digitale.
- Les textes se changent dans `mails.txt`, les prix dans `../site-salle-et-chambre/offres.json`.

## L'envoi

L'outil d'envoi compris avec les adresses Outreach2day importe un tableau : la colonne `email`, et les autres
deviennent `{{nom}}`, `{{gravure}}`, `{{lien}}`, `{{domaine}}`. Il se pilote aussi par son connecteur (https://outreach2day.com/mcp/campaigns).

Avant de lancer : site en ligne, un aperçu ouvert depuis un vrai téléphone, un mail d'essai reçu, adresses vérifiées,
arrêt automatique dès qu'un restaurant répond. Avant la relance : retirer ceux qui ont utilisé la page de désinscription.
Rien ne part sans l'accord du propriétaire.
