# Phase G — Routine et après-vente

## La tâche programmée (à proposer une fois Google lancé)

Une tâche quotidienne (avec son oui, `create_trigger`) qui :
1. lit les chiffres Google de la veille par produit (`f-google-ads.md`) ;
2. liste les nouvelles commandes Shopify et leur état d'envoi ;
3. repère les colis sans suivi après 5 jours ou sans mouvement après
   10 jours ;
4. résume tout en 3 lignes, et ne le dérange que s'il y a quelque chose à
   faire.

## Une commande, du début à la fin

1. Le client paie → la commande part chez le fournisseur (produit relié,
   carte ou solde du fournisseur en place).
2. Le fournisseur prépare (TeemDrop : 2 à 5 jours) puis expédie : le
   numéro de suivi arrive dans Shopify, la cliente reçoit « Votre commande
   est en route ».
3. Transport 3 à 10 jours (dernier kilomètre souvent Colissimo).
4. Livrée → Judge.me demande un avis.

Une adresse ne se modifie plus une fois la commande expédiée par le fournisseur :
les corrections (téléphone, numéro de rue) se font **avant**.

## Réponses toutes prêtes (à adapter)

- **Où est ma commande ?** « Bonjour <prénom> ! Votre commande n° X est
  partie le <date>. Suivi : <lien>. Livraison prévue entre le <date> et le
  <date>. »
- **Retard** : excuse simple, nouveau délai vrai, suivi.
- **Retour (changement d'avis)** : 14 jours sans motif, frais de retour à sa
  charge, adresse donnée par l'agent du fournisseur (souvent en Chine),
  remboursement sous 14 jours livraison aller comprise.
- **Produit abîmé ou faux** : photo demandée, remboursement ou renvoi sans
  retour du produit ; on réclame ensuite au fournisseur.
- **Colis perdu** : enquête auprès de l'agent du fournisseur, remboursement ou
  renvoi si pas de mouvement après 30 jours.

**On rembourse toujours le client d'abord**, puis on réclame au fournisseur.

## Le contact du fournisseur

- Agent personnel (TeemDrop : page « Mon profil », e-mail et WhatsApp ;
  CJ : agent dans le compte). Les retours et le SAV passent par lui.
- Un message envoyé → tâche programmée qui vérifie la réponse toutes les
  3 heures et la résume en 3 lignes, puis s'arrête.
