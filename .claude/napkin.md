# Napkin Runbook — Ambre Noire

## Curation Rules
- Re-prioritize on every read.
- Keep recurring, high-value notes only.
- Max 10 items per category.
- Each item includes date + "Do instead".

## Execution & Validation (Highest Priority)
1. **[2026-11-30] Le scratchpad est vidé entre les sessions (vidéos, musiques, scripts perdus).**
   Do instead: noter chaque lien Higgs (vidéo brute, musique) dans ETAT.md dès qu'il est validé ; les reprendre là, pas dans l'historique Higgs.
2. **[2026-11-30] `show_generations` ouvre chez lui une fenêtre de 40+ générations qui l'inquiète.**
   Do instead: chercher les liens dans ETAT.md ou le transcript (`grep` sur le .jsonl) ; Higgs en dernier recours, et prévenir en une ligne.
3. **[2026-11-22] Stripe Checkout échoue dans mon Playwright (la clé du coffre est injectée sur api.stripe.com).**
   Do instead: ne pas tester un vrai paiement moi-même ; il fait l'achat test, je vérifie la base et le webhook.
4. **[2026-11-22] CJ limite à 10 requêtes/s par IP partagée Cloudflare.**
   Do instead: garder les reprises + réponse 503 du webhook (Stripe renvoie) ; ne jamais boucler sur CJ.
5. **[2026-11-22] L'API Cloudflare n'autorise que `/accounts/...` (pas `/zones`).**
   Do instead: DNS, redirections www → c'est lui qui clique ; moi : Pages, D1, secrets, `_headers`.
6. **[2026-12-06] Shopify MCP : l'import en masse (`bulkOperationRunMutation`) est bloqué.**
   Do instead: `productSet` par lots de 5 produits, photos/couleurs/tailles en variables réutilisées (script `td-scripts/lots.py`) ; packs = `productBundleCreate` + `productVariantsBulkUpdate` pour le prix.
7. **[2026-12-06] TeemDrop : la recherche publique par SPU donne toutes les photos ; certaines portent un logo (La Chapelle, brombear) ou du texte (« genuine leather »).**
   Do instead: planche-contact de toutes les photos avant création ; exclure ou recadrer via `?x-oss-process=image/crop,...` ; jamais de photo avec un filigrane de marque.

## Shell & Command Reliability
1. **[2026-11-30] Un `cd` dans un sous-dossier change le dossier de travail pour la suite.**
   Do instead: chemins absolus partout.
2. **[2026-11-30] Les outils installés dans le scratchpad disparaissent (rea-video, whisper, geo).**
   Do instead: réinstaller en 2 min — `python3 -m venv $S/venv-rea && pip install "rea-video[ocr,asr] @ git+https://github.com/JuneYaooo/rea-video"` (puis retirer opencv-python), `pip install faster-whisper`, `pip install -r .claude/skills/geo/requirements.txt`.
3. **[2026-11-30] La transcription de rea-video ne comprend pas le français (sort du charabia).**
   Do instead: transcrire avec faster-whisper `small`, `language="fr"`, `word_timestamps=True` (marche hors ligne après téléchargement, gratuit).
4. **[2026-11-22] Déployer le site.**
   Do instead: `cd boutique && node construire.cjs` puis `NODE_USE_ENV_PROXY=1 NODE_EXTRA_CA_CERTS=/root/.ccr/ca-bundle.crt CLOUDFLARE_API_TOKEN=remplace-par-le-proxy CLOUDFLARE_ACCOUNT_ID=d51d4afc16e78c0f5dc9460b0d944ee4 WRANGLER_SEND_METRICS=false npx -y wrangler@4 pages deploy dist --project-name onyx-boutique --branch main --commit-dirty=true`.

## Domain Behavior Guardrails
1. **[2026-11-30] Montage pub validé (« PARFAIT ») — le moule, on ne le recrée pas.**
   Do instead: 720×1280 · police InterDisplay-Bold blanc, contour noir 5 · accroche y=h*0.34 taille 66 (0–2,2 s) · **sous-titres TOUJOURS à y=h*0.72**, taille 38–40 · fin y=h*0.34 taille 58 + 40 · voix : atempo 1,08 + compresseur + loudnorm -14 LUFS (sinon « je chuchote »), décalée 0,3 s · musique 0,10 pendant la voix, 0,22 après, fondu 8,8 s · limiteur 0,79 · x264 crf 20, aac 160k.
2. **[2026-11-30] « La musique est trop forte » avec musique à 0,35.**
   Do instead: musique ~17 dB sous la voix pendant qu'il parle (0,10).
3. **[2026-11-30] Coût d'une vidéo Higgs ≈ 17,75 crédits** (kling3_0 std 10 s 9:16 sans son = 15 · image gpt_image_2_6 = 0,75 · musique elevenlabs ≈ 2).
   Do instead: annoncer ce chiffre avant ; voix = gratuite (VoxCPM2 sur son PC) ; musique gratuite = son TikTok/Insta ajouté à la publication.
4. **[2026-12-08] Sa voix se fabrique DANS LE CLOUD : VoxCPM2 (pip voxcpm, Apache-2.0), CPU OK — 30 s de calcul pour 8 s de voix, gratuit.**
   Do instead: venv + `pip install torch torchaudio --index-url https://download.pytorch.org/whl/cpu` + `pip install voxcpm` ; `VoxCPM.from_pretrained("openbmb/VoxCPM2", load_denoiser=False, optimize=False, device="cpu")` ; `generate(text, reference_wav_path=<sa voix .wav>)`. Ne plus lui demander de faire les voix. Jamais OmniVoice (non commercial).
5. **[2026-11-30] Copier un concurrent = copier la recette, pas la vidéo.**
   Do instead: plusieurs concurrents, formats qui reviennent chez 3 marques ; jamais leurs images, musique, phrases.
6. **[2026-11-30] Chaque publication : « contenu généré par IA » coché.**
   Do instead: le mettre via Metricool (isAiGenerated / isAigc) à chaque post.

## User Directives
- **[2026-12-21] On refait TOUTES les pubs (11 : pubs 1-7 et 9-12), une par une, quand Julien dit « envoie-moi une vidéo ».** Do instead : ordre pub 1, 2, 3… ; voix + sous-titres, JAMAIS de prix (ni voix, ni texte), PAS de musique ; phrase de fin validée par Julien ; consulter Julien AVANT de mettre en place ; livrer : vidéo + bio Insta/TikTok avec hashtags + titre et artiste d'une musique officielle TikTok tendance.
- **[2026-12-18] Pubs : plus de musique dans la vidéo.** Julien met la musique à la main dans TikTok/Insta (son tendance). Do instead : livrer la vidéo avec voix + sous-titres SANS musique, et donner (1) le TITRE de la musique tendance conseillée (+ artiste), (2) la description + hashtags. NE PLUS donner de texte alternatif.
0. **[2026-12-08] Il sort d'un bac commerce, zéro informatique.** Do instead : aucun mot technique (cloud, serveur, fichier .wav, installer, connecter, moteur, Remote Control…). Dire « chez moi / sur ton PC », « un audio de ta voix ». Phrases de 5-10 mots, 3 lignes max.
1. **[2026-12-06] Réponses courtes, français simple ; « oui ou non » = un mot — mais un « non » qui bloque un projet prend sa raison.**
   Do instead: répondre le mot ; si c'est un « non » qui change ses plans (ex. TeemDrop = pas d'automatique sans Shopify), ajouter la raison en UNE ligne. Il a reproché : « pourquoi tu m'as pas dit ça plus tôt ».
2. **[2026-11-22] Jamais une clé Stripe qui peut bouger de l'argent. Jamais payer chez CJ sans son oui.**
   Do instead: clés restreintes uniquement ; commandes CJ créées sans paiement (payType 3).
3. **[2026-11-22] Plan + coût avant toute dépense de crédits ou d'argent.**
   Do instead: étapes, coût, point de validation, résultat — puis attendre le oui.
5. **[2026-12-07] Toujours dire À QUOI ÇA SERT, en une phrase, avant le détail.**
   Do instead: commencer par le but concret pour lui (ex. « on corrige le site pour qu'il soit vrai, sinon un client paie et ne reçoit jamais sa commande »). Pas de jargon (variantes, liaison, SPU) sans cette phrase. Il a dit : « parle-moi comme ça ».
4. **[2026-11-30] Code minimal (Ponytail).**
   Do instead: sur toute tâche de code, appliquer le skill `ponytail` (le plus petit changement complet).
6. **[2026-12-08] « Les étapes » = liste numérotée de 3-4 mots, sans blabla ni durée.**
   Do instead: quand il demande où on en est, ressortir uniquement les étapes restantes (retirer celles finies), 3-4 mots chacune. Liste actuelle (Ambre Noire, avant pubs) : Médiateur de la consommation · Intermédiaire IOSS · Réponse mail TeemDrop · TeemDrop en euros · Vérifier Wise · Lancer les pubs.
7. **[2026-12-08] TDAH : réponses ULTRA courtes, toujours. 3-5 lignes max.**
   Do instead: aller direct à l'essentiel, zéro explication non demandée, zéro tableau si une ligne suffit. Il l'a redemandé plusieurs fois (« tu lis trop », « j'aime pas lire »).

- **Pubs : la réserve des 80 vidéos** est dans `marque/etiquettes-videos.md`, colonne `case`. Quand il dit « fais N pubs » : tirer N produits au hasard, piocher dans la case du produit (sinon « tout »), refaire la même idée avec notre vêtement. Ne pas lui envoyer la liste. Do instead : ne jamais copier à 100 %, ne jamais reprendre une vidéo déjà utilisée (cocher la colonne « lien publié » du haut).
- **Pubs, le rituel du jour (08/12, version finale)** : 1. il dit « sors les 2 textes » → tirer 2 produits + leur vidéo dans la réserve, lui envoyer 2 textes de ~8 s (que ce qu on verra + fiche produit). 2. il corrige → j applique. 3. textes validés = son go pour ~16 crédits/pub : vidéo Higgs (prompt calé sur le texte), voix VoxCPM2, sous-titres, musique. 4. lui envoyer les 2 pubs. Do instead : MUSIQUE DIFFÉRENTE À CHAQUE PUB (nouvelle musique elevenlabs_music_v2 ~0,8 crédit, noter le lien dans le tableau « musiques ») ; jamais de recyclage (on en génère une neuve à chaque fois).
- **[2026-12-08] Pub jogging : le texte parlait d un « jean » qu on ne voit pas.** Do instead : écrire la voix APRÈS avoir vu la vidéo, ne dire que ce qu on voit + la fiche produit (matière, tailles, couleurs). Accroche ≤ 20 caractères à taille 56.
- **[2026-12-08] Prix = coût TeemDrop + livraison rapide (15 à 48 $ par article !) ; cible 13 € de gain sur 1 article avec 8,99 € de port ; formule P=(coût€+13)/0,803-8,99.** Do instead : tout nouveau produit passe par ce calcul (scratchpad prix/calc.py) ; accessoires gardés bas, vendus en complément (port offert dès 2 articles, 1 commande = 1 colis chez TeemDrop).
- **[2026-12-09] Voix : « soubreloque » entendu, voix « modifiée ».** Do instead : référence = ref/voix_hd.wav (48 kHz, pas 16 kHz) ; scratchpad vox/voixsure.py fait 4 prises max et garde celle que Whisper medium retranscrit à 100 % ; éviter les mots rares (breloque → petite peluche) ; montage léger (highpass 70, compresseur 2:1, loudnorm -14, PAS d atempo) ; retranscrire la pub finie avant de l envoyer.
- **[2026-12-09] Comptes : Insta = @ambrenoireparis (avec e), TikTok = @ambrenoirparis (sans e), mail ambrenoirparis00@gmail.com, WhatsApp +212 786 496 999.** Do instead : suivi des vues sans Metricool via Apify (clockworks/tiktok-scraper profil, apify/instagram-profile-scraper / instagram-reel-scraper), maxTotalChargeUsd 0,5 minimum ; ventes par réseau via utm_source dans Shopify.
- **[2026-12-09] Livraison : le paiement affichait encore 4,99 € / 7 à 18 jours alors que le profil disait 8,99 €.** Cause : boutique en « market-driven shipping », les profils de livraison sont ignorés. Do instead : changer la livraison avec `marketUpdate` → `delivery.shipping` (marché France, Market/102959677742), puis vérifier en vrai avec un panier Storefront sans token (`cartCreate` FR sur ambrenoireparis.com/api/2025-01/graphql.json). `shopPolicyUpdate` est refusé (droit manquant) : les politiques du paiement se changent via Claude Chrome.
- **[2026-12-09] Pub 1 disait 33,90 € après la hausse du jogging à 35,90 €.** Do instead : à chaque changement de prix, revérifier les pubs déjà faites. Les scripts de montage sont dans `outils/pubs/`.
- **[2026-12-09] Fin de chaque pub, demandée par Julien.** Do instead : la voix finit TOUJOURS par « [prix]. Disponible en bio, Ambre Noire Paris. » (plus « sur Ambre Noire Paris »). Sous-titres : « 35,90 €. » / « Disponible en bio, » / « Ambre Noire Paris. »
- **[2026-12-09] Pubs : bandes floues en haut et en bas sur Insta/TikTok (vidéo Kling en 3:4 posée sur un fond flou).** Do instead : TOUJOURS remplir tout l écran 9:16 (scale cover + crop 720x1280, plus de fond flou) — c est le réglage par défaut de outils/pubs/build.sh. Idéalement générer la vidéo directement en 9:16.
- **[2026-12-09] Rotation des produits en pub.** Do instead : avant de tirer les produits du jour, lire le tableau « Pubs déjà faites » de marque/etiquettes-videos.md et ne tirer QUE des produits actifs pas encore passés en pub. Quand tous y sont passés, on recommence un tour. Ajouter chaque pub au tableau (n°, date, produit, musique).
- **[2026-12-09] Lien TikTok en bio = page blanche (lien long avec ?utm_source=…).** Do instead : liens courts Shopify (redirections) ambrenoireparis.com/tiktok et ambrenoireparis.com/insta, qui ajoutent eux-mêmes l étiquette utm. Vérifier les visites avec ShopifyQL : FROM sessions SHOW sessions GROUP BY referrer_source, referrer_name, utm_source, utm_medium SINCE today.
- **[2026-12-09] Avec chaque pub, Julien veut le texte prêt à coller.** Do instead : donner (1) la description + 5 hashtags (moins de 2 200 caractères, l essentiel dans les 55 premiers) et (2) le TEXTE ALTERNATIF Insta (mots-clés : produit + couleur + matière + « tenue hiver mode femme »), pour Paramètres avancés > Accessibilité.
- **[2026-12-09] Musique des pubs : Julien a aimé 2 morceaux Epidemic Sound (via Higgs, search_sound_effects / preview gratuits).** Do instead : prendre la musique dans Epidemic Sound (pas ElevenLabs « IA »). Pub du jour 2 : « Musical, Loop, Beat, Funky, Intro, Logo 01 » (epidemic_sound:9dbf26fb-c8ab-431d-b4dd-b9be4fdc6da9) et « Musical, Loop, Jazz, Simple Beat, Piano, Celest, Bass » (epidemic_sound:d30e7278-764d-4a48-9eb5-129d0b8eb0f3). Ensuite, chercher des morceaux du même style (funky, jazz piano), toujours un nouveau. Mettre en avant d abord les produits que les gens aiment (robes, ensembles, pulls) avant les accessoires.
- **[2026-12-09] Pubs : plus JAMAIS de prix dans la voix ni à l écran** (un prix fait fuir avant de voir le site). Do instead : fin = « Disponible en bio, Ambre Noire Paris. ». Marge max 14 € par article.
- **[2026-12-10] Julien : « pas logique, sois plus direct ».** Do instead : 1re réponse = la conclusion d abord, en 1 phrase, puis 2-3 puces max. Jamais un « oui » suivi d une nuance qui le contredit. Exemple concret, zéro terme technique (« Shopping », « PMax »…).
- **[2026-12-10] Le format qu il comprend du 1er coup** (validé par lui) : 1 phrase réponse, 1 image du quotidien (« c est comme une vitrine »), liste ✅ / ❌ de ce qu on peut faire, 1 phrase qui rassure. Do instead : utiliser ce format dès la 1re réponse.
- **[2026-12-10] Toujours donner le lien cliquable.** Dès qu une étape se passe dans un autre onglet ou site qui n est sans doute pas déjà ouvert, donner le lien direct (https://…) pour qu il n ait rien à taper. Guider étape par étape, une à la fois.
- **[2026-12-10] Skills Instagram ig-* (13) installés.** Ils lisent ~/.claude/instagram/voice.md, qui disparaît entre les sessions. Do instead : la vraie copie est marque/instagram-voice.md ; avant un /ig-*, faire `mkdir -p ~/.claude/instagram && cp marque/instagram-voice.md ~/.claude/instagram/voice.md`. Textes toujours en français.
- **[2026-12-10] « On utilise le skill, qu est-ce qu on poste aujourd hui ? »** = les 13 outils ig-*. Do instead : jour sans pub → /ig-plan (idée du jour pour l audience), puis /ig-reel ou /ig-carousel, /ig-caption, /ig-human. Charger d abord marque/instagram-voice.md. Ne pas répondre à l enregistrement de cette règle.
- **[2026-12-10] Plus de « Contenu généré par IA » écrit sur les pubs.** Julien active l étiquette IA de TikTok et d Instagram à la publication. Do instead : t/ia.txt vide, et rappeler d activer « Contenu généré par IA » (TikTok) / « Étiquette IA » (Insta) dans la description de chaque pub.
- **[2026-12-10] Chaque vidéo envoyée = description prête à coller (Insta + TikTok) + hashtags + texte alternatif, AUTOMATIQUEMENT**, sans qu il le demande. Une seule description valable pour les 2 (moins de 2 200 caractères, 5 hashtags max), + rappel d activer l étiquette IA.
- **[2026-12-10] Même forme pour TOUTES les pubs** (les gens doivent reconnaître le format). MODÈLE = pub 3 robe satinée v2 : accroche en haut au début, sous-titres en bas, carte de fin au milieu « Lien en bio » + « Ambre Noire Paris », pas de mention IA écrite. Do instead : copier exactement ce format.
- **[2026-12-10] La voix lit « pull » comme « poule ».** Do instead : dans le texte donné à la voix, écrire « pul » (le texte attendu et les sous-titres gardent « pull »). Vérifier à l oreille les mots anglais/courts.
- **[2026-12-15] Pubs « déballage » : le vêtement doit sortir PLIÉ du sachet gris puis être déplié** (une jupe déjà étalée = « pas normal », pub refusée). Do instead : image de départ = vêtement plié en petit rectangle qui sort du sachet ; vidéo Kling start_image = cette image, end_image = photo mannequin de la boutique (on finit sur la tenue portée). Jamais de boîte de luxe, jamais de faux avis de cliente.
- **[2026-12-22] « Fais-moi la pub d'aujourd'hui » = ZÉRO blabla, tout en une fois.** Do instead : envoyer les vidéos, puis pour CHAQUE pub 3 blocs de code séparés, copiables un par un : (1) la description + hashtags, (2) le mot `Musique` seul, (3) `Titre – Artiste` seul. Il les colle tels quels dans WhatsApp à sa sœur.
- **[2026-12-22] Une campagne de 7 jours = 7 jours PLEINS de diffusion.** Do instead : à chaque pause, repousser la date de fin d'autant de jours ; au lancement, régler la fin = jour de départ + 6, 23:59 (heure de Paris), et le lui dire.
- **[2026-12-22] Pubs : la musique reste DANS la vidéo** (compte TikTok pro = musiques à droits interdites). Do instead : musique Epidemic dans le montage, pas de prix, fin « Fonce sur le site, lien en bio ». Pour refaire une vieille pub : garder sa voix, couper après la dernière info, coller fin_bio.wav (scratchpad/vox), 0 crédit.
- **[2026-12-22] Pubs = copies du format de vidéos à +1M de vues, 100 %.** Do instead : jamais de style inventé ; même format, on change voix (sœur), musique, produit, mannequin. Skill pub mis à jour.
- **[2026-12-22] Shopify : ajouter des photos à beaucoup de produits.** productCreateMedia est refusé (obsolète) et bulkOperationRunMutation est bloqué. Do instead : productUpdate(product:$p,media:$m) avec les données dans les variables (le texte de la requête est limité à 16 384 caractères), par paquets de 80 (limite de coût 1000) ; puis productReorderMedia newPosition "0" pour la mettre en 1re photo.
- **[2026-12-23] Mot-clé « refait » = lancer le GRAND AUDIT, mis de côté par Julien.** Contenu : (1) faire comme si 1000 clientes entraient sur le site, chercher ce qui cloche sous tous les angles (vitesse, mobile, confiance, tailles, livraison Chine, prix, photos, panier/paiement, frais surprises, relance panier abandonné, chat) ; (2) comparer avec le MEILLEUR concurrent (Domelyah, le plus de pubs actives sur les ensembles polaires) ; (3) sources solides seulement (Baymard 2026 : 40 % partent pour les frais en plus, 20 % livraison trop lente, 19 % méfiance carte ; Deloitte : -0,1 s sur mobile = +8,4 % de ventes) ; (4) chercher tout ce qui peut encore améliorer la campagne Google. Do instead : quand il dit « refait », tout faire d'une traite et revenir avec une liste courte classée par gain.
- **[2026-12-23] Pubs copiées : ne JAMAIS recopier le texte écrit à l'écran par la créatrice d'origine** (« PARIS OOTD », « OOTD », « Inspo tenue d'hiver », « Je veux un essayage !! »). Do instead : le texte du début = le nom de NOTRE produit. Voix seulement si la vidéo d'origine a quelqu'un qui parle, et chaque phrase calée sur l'image qui la montre (pas d'une traite). Quand Julien dit « vérifie », on vérifie et on corrige le problème signalé, on ne refait pas tout.
- **[2026-12-23] Montage voix + musique : mettre le volume de la voix (loudnorm) sur le fichier voix AVANT de couper/placer les phrases.** Sinon la dernière phrase disparaît au mixage. Do instead : voix normalisée → atrim/adelay → amix avec la musique.
- **[2026-12-23] Couper une voix : vérifier mot par mot (whisper medium + niveau sonore), pas seulement les blancs.** Le fichier voix peut avoir un blanc AU MILIEU d'une phrase (« elle … est trop belle »). Do instead : couper aux mots, et recoller les morceaux d'une même phrase.
- **[2026-12-23] PayPal est déjà actif au paiement (vérifié).** Do instead : regarder la vraie page de paiement avant de dire qu'il faut ajouter un moyen de paiement.
- **[2026-12-23] Avant d'importer un produit fournisseur, vérifier que sa référence (SKU, ex. SUWOCSA00389) n'existe pas déjà dans la boutique.** Le lot3 n°1 était le best-seller en double, moins cher. Do instead : `productVariants(query:"sku:REF*")` avant chaque import.
- **[2026-12-23] Julien ne paie QUE Google Ads. Tout le reste (TikTok, Instagram) est organique.** Do instead : ne jamais proposer de pub payante Meta/TikTok ; les pubs concurrentes servent seulement à trouver des angles pour ses vidéos organiques.
- **[2026-12-24] Claude Chrome qui pose une question sans importance.** Do instead : si rien d'autre n'est à faire dans cet onglet, dire juste « Ferme la page Claude Chrome » (pas de message de réponse à lui recoller).
- **[2026-12-24] Rythme des vidéos : 1 par jour, le soir.** Do instead : quand il demande « la pub / la vidéo », n'envoyer QU'UNE vidéo (la suivante de la liste) + sa description, pas 2.
- **[2026-12-24] Refashion et la demande d'accès EAS : Julien a dit « oublie ».** Do instead : ne plus les proposer ni les rappeler (comme le médiateur). Ne jamais accepter la demande EAS de moi-même.
- **[2026-12-30] Vérif auto du mail de Tanya (toutes les 3 h) : sans réponse, NE RIEN écrire.** Mes « Tanya n'a toujours pas répondu » répétés l'ont perdu (il a répondu « ? »). Do instead : ne parler que quand elle répond, ou le 31/12 pour dire que la vérif s'arrête.
