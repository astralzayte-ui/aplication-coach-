// Usage : node construire.mjs            → site d'essai dans sortie/site
//         node construire.mjs --final    → refuse de construire s'il manque une information
// Les prix et délais viennent d'offres.json : un seul endroit, donc jamais deux chiffres différents.
// La société vient de societe.prive.json, jamais envoyé sur le dépôt public.
import { cp, mkdir, readFile, readdir, writeFile, rm } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { QUOI } from './fonctions/compte.mjs';

const lancer = promisify(execFile);

const ICI = path.dirname(fileURLToPath(import.meta.url));
const SORTIE = path.join(ICI, 'sortie', 'site');
const VIDE = 'À REMPLIR';
const lire = async (f) => JSON.parse(await readFile(path.join(ICI, f), 'utf8'));
const net = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const euros = (n) => `${n.toLocaleString('fr-FR', { minimumFractionDigits: Number.isInteger(n) ? 0 : 2 })} €`;

const o = await lire('offres.json');
const liens = JSON.parse(await readFile(process.env.LIENS ?? path.join(ICI, 'liens.json'), 'utf8'));
const s = await lire(existsSync(path.join(ICI, 'societe.prive.json')) ? 'societe.prive.json' : 'societe.json');

// Un numéro marocain ou français compte 9 chiffres après l'indicatif : un numéro incomplet compte comme manquant.
const chiffres = String(s.telephone).replace(/\D/g, '');
const joignable = /^(212|33)\d{9}$/.test(chiffres);
const manque = Object.entries(s).filter(([k, v]) => !v || v === VIDE || (k === 'telephone' && !joignable)).map(([k]) => k);
const final = process.argv.includes('--final');
if (final) manque.push(...['digitale', '50', '100'].filter((k) => !liens.stripe[k]).map((k) => `lien de paiement ${k}`));
if (final && liens.paypal) manque.push(...['50', '100'].filter((k) => !liens.paypal[k]).map((k) => `lien PayPal ${k}`));
if (final && manque.length) {
  console.error(`Impossible de mettre en ligne, il manque : ${manque.join(', ')}`);
  process.exit(1);
}

const FIN = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(o.apercus_jusquau));
const valeurs = { marque: net(o.marque), retouches: o.retouches, en_ligne: o.en_ligne, fin_apercus: FIN,
  // On n'annonce PayPal que s'il est branché.
  moyens: liens.paypal ? 'Carte bancaire, Apple Pay, Google Pay ou PayPal' : 'Carte bancaire, Apple Pay ou Google Pay',
  encaisseurs: liens.paypal ? 'Stripe et PayPal' : 'Stripe',
};
for (const [k, v] of Object.entries(o.delais)) valeurs[`delai.${k}`] = v;
for (const [k, v] of Object.entries(o.offres)) {
  valeurs[`ht.${k}`] = euros(v.ht);
  if (Number(k)) valeurs[`unite.${k}`] = euros(v.ht / Number(k));
  valeurs[`lien.${k}`] = net(liens.stripe[k]?.url ?? '');
  valeurs[`paypal.${k}`] = net(liens.paypal?.[k] ?? '');
}
for (const [k, v] of Object.entries(s)) valeurs[`societe.${k}`] = manque.includes(k) ? '<mark>à venir</mark>' : net(v);

// Sur la page d'un restaurant et sur la commande, rien ne détourne : l'aperçu est déjà fait.
const entete = (nom, base) => `<header class="barre">
  <a class="logo" href="${base}index.html">${valeurs.marque}</a>
  ${['commande', 'restaurant'].includes(nom) ? '' : `<nav><a href="${base}index.html#exemples">Exemples</a><a href="${base}index.html#etapes">Étapes</a><a href="${base}index.html#prix">Prix</a><a href="${base}index.html#questions">Questions</a></nav>
  <a class="bouton" href="${base}index.html#apercu">Aperçu gratuit</a>`}
</header>`;

const whatsapp = `https://wa.me/${chiffres}?text=${encodeURIComponent("Bonjour, j'ai une question sur ma carte.")}`;
const bulle = joignable ? `<a class="bulle" href="${whatsapp}" target="_blank" rel="noopener" aria-label="Nous écrire sur WhatsApp"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h16v12H10l-5 4v-4H4z"/></svg><span>Une question ?</span></a>` : '';

const pied = (base) => `<footer>
  <div class="large">
    <a class="logo" href="${base}index.html">${valeurs.marque}</a>
    <p>${valeurs.marque}, une marque de ${valeurs['societe.nom_legal']}.</p>
    <ul>
      <li><a href="${base}qui-sommes-nous.html">Qui sommes-nous</a></li>
      <li><a href="${base}cgv.html">Conditions de vente</a></li>
      <li><a href="${base}mentions-legales.html">Mentions légales</a></li>
      <li><a href="${base}confidentialite.html">Confidentialité</a></li>${joignable ? `
      <li><a href="${whatsapp}" target="_blank" rel="noopener">WhatsApp</a></li>` : ''}
    </ul>
  </div>
</footer>`;

const DOMAINE = 'https://lacarteneuve.com';
const jours = (t) => parseInt(t, 10); // « 10 jours ouvrés » → 10
const reglages = `data-apercu="${jours(o.delais.apercu)}" data-cartes="${jours(o.delais.livraison)}" data-digitale="${jours(o.delais.digitale)}" data-retouche="${o.delais.retouche}" data-reprise="${o.imprimeur_reprend}"`;
// Google ne lit que l'accueil et « Qui sommes-nous », et seulement une fois le site en ligne.
const POUR_GOOGLE = ['index', 'qui-sommes-nous'];

const habiller = ({ nom, base, titre, resume, corps, partage = `${DOMAINE}/images/partage.jpg`, donnees = '' }) => `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8">
<title>${titre}</title>
<meta name="description" content="${resume}">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="${final && POUR_GOOGLE.includes(nom) ? 'index,follow' : 'noindex'}">
<meta name="theme-color" content="#ffffff">
<meta property="og:type" content="website"><meta property="og:locale" content="fr_FR"><meta property="og:site_name" content="${valeurs.marque}">
<meta property="og:title" content="${titre}"><meta property="og:description" content="${resume}"><meta property="og:image" content="${partage}">
<meta name="twitter:card" content="summary_large_image">${POUR_GOOGLE.includes(nom) ? `
<link rel="canonical" href="${DOMAINE}/${nom === 'index' ? '' : nom}">` : ''}
<link rel="icon" href="${base}images/icone.svg" type="image/svg+xml">
<link rel="preload" href="${base}polices/gilda.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${base}style.css">${donnees}
</head>
<body class="page-${nom}" ${reglages}${final && QUOI.has(nom) ? ' data-compte="oui"' : ''}>
${entete(nom, base)}
<main id="haut">
${corps.trim()}
</main>
${bulle}
${pied(base)}
<script src="${base}site.js"></script>
</body>
</html>
`;

// Ce que Google lit : la marque, le service et ses prix hors taxe.
const pourGoogle = `
<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'Service', name: 'Refonte et impression de cartes de restaurant', serviceType: 'Création et impression de menus de restaurant', areaServed: { '@type': 'Country', name: 'France' }, provider: { '@type': 'Organization', name: o.marque, url: DOMAINE, logo: `${DOMAINE}/images/icone.svg`, ...(manque.includes('email') ? {} : { email: s.email }) }, offers: ['digitale', '50', '100'].map((k) => ({ '@type': 'Offer', name: o.offres[k].nom, url: `${DOMAINE}/commande#${k}`, priceSpecification: { '@type': 'PriceSpecification', price: o.offres[k].ht, priceCurrency: 'EUR', valueAddedTaxIncluded: false } })) }).replace(/</g, '\\u003c')}</script>`;

// Apostrophes et espaces comme à l'imprimerie.
const typo = (t) => t.replace(/(\p{L})'(?=\p{L})/gu, '$1’').replace(/ (?=[?!:;»€%])/g, '\u00a0').replace(/« /g, '«\u00a0').replace(/€ (?=HT|TTC)/g, '€\u00a0').replace(/(\d) (?=ans?\b)/g, '$1\u00a0');

// En ligne, Netlify reçoit les formulaires. En essai, rien n'est branché et le site le dit.
const brancher = (corps) => (!final ? corps : corps.replace(/<form ([^>]*id="(formulaire|commande|desinscription|retour)"[^>]*)>/g, (_, attributs, id) =>
  `<form ${attributs} name="${id}" method="post" action="/${id === 'desinscription' ? 'desinscription-faite' : 'merci-demande'}.html" enctype="multipart/form-data" data-netlify="true" netlify-honeypot="site-web"><input type="hidden" name="form-name" value="${id}"><p hidden><label>Ne pas remplir <input name="site-web" tabindex="-1" autocomplete="off"></label></p>`));

await rm(SORTIE, { recursive: true, force: true }); // sinon d'anciens aperçus partiraient en ligne avec les nouveaux
await mkdir(SORTIE, { recursive: true });
await cp(path.join(ICI, 'public'), SORTIE, { recursive: true });

for (const f of (await readdir(path.join(ICI, 'pages'))).filter((x) => x.endsWith('.html'))) {
  const nom = f.replace('.html', '');
  const base = nom === '404' ? '/' : ''; // la page 404 s'affiche à n'importe quelle adresse
  const source = await readFile(path.join(ICI, 'pages', f), 'utf8');
  const [, titre] = source.match(/<!-- titre : (.+) -->/) ?? [];
  const [, resume] = source.match(/<!-- résumé : (.+) -->/) ?? [];
  if (!titre || !resume) throw new Error(`${f} : il manque le titre ou le résumé`);
  const corps = typo(source
    .replace(/<!-- (titre|résumé) : .+ -->\n/g, '')
    .replace(/\s*<!-- si paypal -->([\s\S]*?)<!-- fin paypal -->/g, liens.paypal ? '$1' : '')
    .replace(/\{\{([\w.]+)\}\}/g, (_, k) => {
      if (valeurs[k] === undefined) throw new Error(`${f} : valeur inconnue ${k}`);
      return valeurs[k];
    }));
  await writeFile(path.join(SORTIE, f), habiller({ nom, base, titre, resume, corps: brancher(corps), donnees: nom === 'index' ? pourGoogle : '' }));
}

// Les aperçus envoyés aux restaurants : une page par restaurant, à une adresse impossible à deviner.
// Ils viennent de prospection/sortie, jamais envoyé sur le dépôt public.
const APERCUS = path.join(ICI, '..', 'prospection', 'sortie', 'apercus');
// Seulement les restaurants qui reçoivent un mail : inutile de mettre en ligne la carte des autres.
const ENVOI = path.join(APERCUS, '..', 'envoi', 'codes.txt');
const envoyes = new Set(existsSync(ENVOI) ? (await readFile(ENVOI, 'utf8')).split(/\s+/).filter(Boolean) : []);
const apercus = existsSync(path.join(APERCUS, 'apercus.json')) ? JSON.parse(await readFile(path.join(APERCUS, 'apercus.json'), 'utf8')).filter((a) => envoyes.has(a.code)) : [];
if (apercus.length) await mkdir(path.join(SORTIE, 'apercu'), { recursive: true });
// Ce que montre la gravure de chaque restaurant, et pourquoi (attribuer.py).
const CHOIX = path.join(APERCUS, '..', 'gravures', 'choix.json');
const choix = existsSync(CHOIX) ? JSON.parse(await readFile(CHOIX, 'utf8')) : {};
const pageRestaurant = (a) => {
  const nom = net(a.nom);
  const g = a.telephone && choix[new URL(a.site).host];
  const commander = (quoi) => `../commande.html?r=${encodeURIComponent(a.nom).replace(/'/g, '%27')}#${quoi}`;
  return `<section class="large maison">
  <header>
    <h1>${nom}<br>Votre carte, redessinée</h1>
    <p>${a.extrait ? 'Un extrait de votre carte : vos' : 'Vos'} plats et vos prix, lus sur votre site en ${a.date.split(' ').slice(1).join(' ')}.${g ? ` La gravure ancienne, c'est ${net(g.fr)}, ${net(g.lien)}.` : ''}</p>
  </header>
  <div class="feuilles">${a.images.map((i, n) => `<a href="${i}"><img src="${i}" width="1000" height="1415" alt="Aperçu de la carte de ${nom}, ${n ? 'verso' : 'recto'}. Toucher pour agrandir"></a>`).join('')}</div>
  <div class="choisir">
    <ul class="offres">
      <li class="fort"><b>${valeurs['ht.50']} <small>HT</small></b><span>50 cartes A4 résistantes à l'eau, imprimées et livrées en France, soit ${valeurs['unite.50']} la carte. La carte digitale est offerte.</span><a class="bouton" href="${commander('50')}">Commander 50 cartes</a></li>
      <li><b>${valeurs['ht.digitale']} <small>HT</small></b><span>La carte digitale seule : la page pour téléphone et son QR code, en ligne ${valeurs.en_ligne}, sans abonnement.</span><a class="bouton creux" href="${commander('digitale')}">Prendre la carte digitale</a></li>
    </ul>
    <p>Un plat manque, un prix a changé ? <a href="#retour">Dites-le ici</a>, ${valeurs.retouches} sont incluses. Rien n'est imprimé ni mis en ligne sans votre accord écrit.</p>
    <p class="mention">Il vous en faut 100 ? C'est <a href="${commander('100')}">${valeurs['ht.100']} HT</a>, soit ${valeurs['unite.100']} la carte.</p>
  </div>
</section>
${a.telephone ? `<section class="clair">
  <div class="large deux">
    <figure class="portable"><img src="${a.telephone}" width="780" height="1560" loading="lazy" alt="La carte digitale de ${nom}, sur un téléphone"></figure>
    <div>
      <h2>La même carte, sur le téléphone de vos clients</h2>
      <p>Ils l'ouvrent avec un QR code sur la table, depuis votre site ou depuis votre fiche Google. Un prix change : vous nous écrivez, on le corrige. C'est compris une fois par mois, pendant ${valeurs.en_ligne}.</p>
      <p>Elle est offerte avec les cartes imprimées, ou seule pour ${valeurs['ht.digitale']} HT, une seule fois.</p>
    </div>
  </div>
</section>` : ''}
<section class="vin">
  <div class="large">
    <h2>Ce qu'on vous garantit par écrit</h2>
    <ul class="trois">
      <li><h3>Vous validez avant de payer</h3><p>Vous relisez chaque plat et chaque prix. Tant que vous n'avez pas dit oui, rien ne part à l'impression.</p></li>
      <li><h3>Abîmée ou différente, on la refait</h3><p>Une photo dans les 7 jours suffit. On réimprime et on livre à nos frais.</p></li>
      <li><h3>Une vraie date</h3><p>Validées et payées aujourd'hui, vos cartes arrivent <b data-date="cartes">en ${valeurs['delai.livraison']}</b>. Au-delà de 10 jours ouvrés de retard, vous pouvez annuler et être remboursé, tant qu'elles ne sont pas arrivées.</p></li>
    </ul>
  </div>
</section>
<section class="large">
  <form class="fiche" id="retour" novalidate>
    <h2>Qu'en pensez-vous ?</h2>
    <p>Une réponse en un geste, sans engagement.</p>
    <input type="hidden" name="restaurant" value="${nom}"><input type="hidden" name="page" value="${a.code}">
    <label class="option"><input type="radio" name="avis" id="r-oui" value="oui"><span><b>Elle me plaît</b> expliquez-moi la suite</span></label>
    <label class="option"><input type="radio" name="avis" id="r-corrections" value="corrections"><span><b>J'ai des corrections</b> un plat, un prix, une couleur</span></label>
    <label class="option"><input type="radio" name="avis" id="r-non" value="non"><span><b>Non merci</b> retirez la page et ne m'écrivez plus</span></label>
    <div id="r-details">
      <label for="r-texte">Votre message</label><textarea id="r-texte" name="message"></textarea>
      <label for="r-email">Votre email, pour vous répondre</label><input id="r-email" name="email" type="email" autocomplete="email">
    </div>
    <button class="bouton" id="r-bouton">Envoyer ma réponse</button>
    <p class="mention">Cette page est privée et ne sort pas sur Google. On l'efface le ${FIN}. On a trouvé votre carte sur votre site public ; <a href="../confidentialite.html">vos droits sont ici</a>.</p>
    <p class="etat" id="etat-retour" role="status"></p>
  </form>
</section>
<div class="colle"><p><b>50 cartes, ${valeurs['ht.50']} HT</b> livraison comprise</p><a class="bouton" href="${commander('50')}">Commander</a></div>`;
};

// L'image qui s'affiche quand le patron transfère le lien à son associé : le haut de sa carte. Gardée d'une fois sur l'autre.
const partager = async (a) => {
  const f = `${a.code}-partage.jpg`;
  if (!existsSync(path.join(APERCUS, f))) await lancer('convert', [path.join(APERCUS, a.images[0]), '-gravity', 'north', '-crop', '1000x525+0+0', '+repage', '-quality', '82', path.join(APERCUS, f)]);
  return f;
};
const file = [...apercus];
await Promise.all([0, 1, 2, 3].map(async () => {
  while (file.length) {
    const a = file.shift();
    const partage = await partager(a);
    for (const i of [...a.images, partage, ...(a.telephone ? [a.telephone] : [])]) await cp(path.join(APERCUS, i), path.join(SORTIE, 'apercu', i));
    await writeFile(path.join(SORTIE, 'apercu', `${a.code}.html`), habiller({ nom: 'restaurant', base: '../', titre: `Votre carte redessinée, ${net(a.nom)}`, resume: 'Votre aperçu gratuit, à relire avant toute impression.', corps: brancher(typo(pageRestaurant(a))), partage: `${DOMAINE}/apercu/${partage}` }));
  }
}));
if (apercus.length) console.log(`${apercus.length} aperçus ajoutés.`);

// Réglages de l'hébergeur : les aperçus restent hors de Google, et les liens courts des réseaux sociaux.
await writeFile(path.join(SORTIE, '_headers'), `/*
  X-Content-Type-Options: nosniff
  X-Frame-Options: SAMEORIGIN
  Referrer-Policy: strict-origin-when-cross-origin
/apercu/*
  X-Robots-Tag: noindex, nofollow, noarchive
/polices/*
  Cache-Control: public, max-age=31536000, immutable
/images/*
  Cache-Control: public, max-age=604800
`);
await writeFile(path.join(SORTIE, '_redirects'), '/insta /?v=insta 302\n/tiktok /?v=tiktok 302\n');
await writeFile(path.join(SORTIE, 'robots.txt'), final ? `User-agent: *\nAllow: /\nSitemap: ${DOMAINE}/sitemap.xml\n` : 'User-agent: *\nDisallow: /\n');
await writeFile(path.join(SORTIE, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${POUR_GOOGLE.map((n) => `<url><loc>${DOMAINE}/${n === 'index' ? '' : n}</loc></url>`).join('')}</urlset>\n`);
console.log(manque.length ? `Site d'essai construit. Il manque encore : ${manque.join(', ')}` : 'Site complet construit.');
