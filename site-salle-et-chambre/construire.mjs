// Usage : node construire.mjs            → site d'essai dans sortie/site
//         node construire.mjs --final    → refuse de construire s'il manque une information
// Les prix et délais viennent d'offres.json : un seul endroit, donc jamais deux chiffres différents.
// La société vient de societe.prive.json, jamais envoyé sur le dépôt public.
import { cp, mkdir, readFile, readdir, writeFile, rm } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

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

const valeurs = { marque: net(o.marque), retouches: o.retouches, en_ligne: o.en_ligne,
  // On n'annonce PayPal que s'il est branché.
  moyens: liens.paypal ? 'Carte bancaire, Apple Pay, Google Pay ou PayPal' : 'Carte bancaire, Apple Pay ou Google Pay',
  encaisseurs: liens.paypal ? 'Stripe et PayPal' : 'Stripe',
};
for (const [k, v] of Object.entries(o.delais)) valeurs[`delai.${k}`] = v;
for (const [k, v] of Object.entries(o.offres)) {
  valeurs[`ht.${k}`] = euros(v.ht);
  valeurs[`lien.${k}`] = net(liens.stripe[k]?.url ?? '');
  valeurs[`paypal.${k}`] = net(liens.paypal?.[k] ?? '');
}
for (const [k, v] of Object.entries(s)) valeurs[`societe.${k}`] = manque.includes(k) ? '<mark>à venir</mark>' : net(v);

const entete = (nom, base) => `<header class="barre">
  <a class="logo" href="${base}index.html">${valeurs.marque}</a>
  <nav><a href="${base}index.html#avant-apres">Avant, après</a><a href="${base}index.html#etapes">Étapes</a><a href="${base}index.html#prix">Prix</a><a href="${base}index.html#questions">Questions</a></nav>
  ${nom === 'commande' ? '' : `<a class="bouton" href="${base}index.html#apercu">Créer ma carte</a>`}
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

const habiller = ({ nom, base, titre, resume, corps }) => `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8">
<title>${titre}</title>
<meta name="description" content="${resume}">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex">
<link rel="stylesheet" href="${base}style.css">
</head>
<body class="page-${nom}">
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

const typo = (t) => t.replace(/ (?=[?!:;»€%])/g, '\u00a0').replace(/« /g, '«\u00a0').replace(/€ (?=HT|TTC)/g, '€\u00a0').replace(/(\d) (?=ans?\b)/g, '$1\u00a0');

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
  // En ligne, Netlify reçoit les formulaires. En essai, rien n'est branché et le site le dit.
  const page = !final ? corps : corps.replace(/<form ([^>]*id="(formulaire|commande|desinscription)"[^>]*)>/g, (_, attributs, id) =>
    `<form ${attributs} name="${id}" method="post" action="/${id === 'desinscription' ? 'desinscription-faite' : 'merci-demande'}.html" enctype="multipart/form-data" data-netlify="true" netlify-honeypot="site-web"><input type="hidden" name="form-name" value="${id}"><p hidden><label>Ne pas remplir <input name="site-web" tabindex="-1" autocomplete="off"></label></p>`);
  await writeFile(path.join(SORTIE, f), habiller({ nom, base, titre, resume, corps: page }));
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
for (const a of apercus) {
  for (const i of [...a.images, ...(a.telephone ? [a.telephone] : [])]) await cp(path.join(APERCUS, i), path.join(SORTIE, 'apercu', i));
  const g = a.telephone && choix[new URL(a.site).host];
  await writeFile(path.join(SORTIE, 'apercu', `${a.code}.html`), habiller({
    nom: 'restaurant', base: '../', titre: `Votre carte, ${net(a.nom)}`, resume: 'Votre aperçu gratuit, à relire avant toute impression.',
    corps: typo(`<section class="large apercu">
  <div class="mot">
    <h1>${net(a.nom)} : votre carte, redessinée</h1>
    <p>On a repris les plats et les prix lus sur votre site en ${a.date.split(' ').slice(1).join(' ')}.${g ? ` La gravure ancienne, c'est ${net(g.fr)}, ${net(g.lien)}.` : ''}</p>
    <p>C'est un essai : on change ce que vous voulez, et rien n'est imprimé ni mis en ligne sans votre accord écrit.</p>
    <ul class="offres">
      <li><b>${valeurs['ht.50']} <small>HT</small></b><span>50 cartes A4 résistantes à l'eau, livrées en France, et la carte digitale offerte</span><a class="bouton" href="../commande.html#50">Commander 50 cartes</a></li>
      <li><b>${valeurs['ht.digitale']} <small>HT</small></b><span>La carte digitale seule : la page pour téléphone et son QR code, en ligne ${valeurs.en_ligne}, sans abonnement</span><a class="bouton" href="../commande.html#digitale">Prendre la carte digitale</a></li>
    </ul>
    <p>Un plat manque, ou un prix a changé ? Répondez simplement à notre email. ${valeurs.retouches} sont incluses.</p>
    <p class="mention">Vous préférez qu'on retire cette page ? <a href="../desinscription.html">Dites-le-nous ici</a>, et on ne vous écrira plus.</p>
  </div>
  <div class="feuilles">${a.images.map((i, n) => `<img src="${i}" width="1000" height="1415" alt="Aperçu de la carte de ${net(a.nom)}, ${n ? 'verso' : 'recto'}">`).join('')}${a.telephone ? `
    <figure class="portable"><img src="${a.telephone}" width="780" height="1560" loading="lazy" alt="La carte digitale de ${net(a.nom)}, sur un téléphone"><figcaption>La même carte en version digitale, comme vos clients la verraient sur leur téléphone</figcaption></figure>` : ''}</div>
</section>`) }));
}
if (apercus.length) console.log(`${apercus.length} aperçus ajoutés.`);
console.log(manque.length ? `Site d'essai construit. Il manque encore : ${manque.join(', ')}` : 'Site complet construit.');
