// Usage : node construire.mjs            → site d'essai dans sortie/site
//         node construire.mjs --final    → refuse de construire s'il manque une information
// Les prix et délais viennent d'offres.json : un seul endroit, donc jamais deux chiffres différents.
// La société vient de societe.prive.json, jamais envoyé sur le dépôt public.
import { cp, mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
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
const s = await lire(existsSync(path.join(ICI, 'societe.prive.json')) ? 'societe.prive.json' : 'societe.json');

const manque = Object.entries(s).filter(([, v]) => !v || v === VIDE).map(([k]) => k);
if (process.argv.includes('--final') && manque.length) {
  console.error(`Impossible de mettre en ligne, il manque : ${manque.join(', ')}`);
  process.exit(1);
}

const valeurs = { marque: net(o.marque), retouches: o.retouches, tva: `${o.tva} %` };
for (const [k, v] of Object.entries(o.delais)) valeurs[`delai.${k}`] = v;
for (const [k, v] of Object.entries(o.offres)) {
  valeurs[`ht.${k}`] = euros(v.ht);
  valeurs[`ttc.${k}`] = euros(Math.round(v.ht * (100 + o.tva)) / 100);
  valeurs[`montant_tva.${k}`] = euros(Math.round(v.ht * o.tva) / 100);
}
for (const [k, v] of Object.entries(s)) valeurs[`societe.${k}`] = manque.includes(k) ? '<mark>à venir</mark>' : net(v);

const entete = (nom, base) => `<header class="barre">
  <a class="logo" href="${base}index.html">${valeurs.marque}</a>
  <nav><a href="${base}index.html#avant-apres">Avant, après</a><a href="${base}index.html#etapes">Étapes</a><a href="${base}index.html#prix">Prix</a><a href="${base}index.html#questions">Questions</a></nav>
  ${nom === 'commande' ? '' : `<a class="bouton" href="${base}index.html#apercu">Créer ma carte</a>`}
</header>`;

const pied = (base) => `<footer>
  <div class="large">
    <a class="logo" href="${base}index.html">${valeurs.marque}</a>
    <p>${valeurs.marque}, une marque de ${valeurs['societe.nom_legal']}.</p>
    <ul>
      <li><a href="${base}qui-sommes-nous.html">Qui sommes-nous</a></li>
      <li><a href="${base}cgv.html">Conditions de vente</a></li>
      <li><a href="${base}mentions-legales.html">Mentions légales</a></li>
      <li><a href="${base}confidentialite.html">Confidentialité</a></li>
    </ul>
  </div>
</footer>`;

await mkdir(SORTIE, { recursive: true });
await cp(path.join(ICI, 'public'), SORTIE, { recursive: true });

for (const f of (await readdir(path.join(ICI, 'pages'))).filter((x) => x.endsWith('.html'))) {
  const nom = f.replace('.html', '');
  const base = nom === '404' ? '/' : ''; // la page 404 s'affiche à n'importe quelle adresse
  const source = await readFile(path.join(ICI, 'pages', f), 'utf8');
  const [, titre] = source.match(/<!-- titre : (.+) -->/) ?? [];
  const [, resume] = source.match(/<!-- résumé : (.+) -->/) ?? [];
  if (!titre || !resume) throw new Error(`${f} : il manque le titre ou le résumé`);
  const corps = source
    .replace(/<!-- (titre|résumé) : .+ -->\n/g, '')
    .replace(/\{\{([\w.]+)\}\}/g, (_, k) => {
      if (valeurs[k] === undefined) throw new Error(`${f} : valeur inconnue ${k}`);
      return valeurs[k];
    })
    .replace(/ (?=[?!:;»€%])/g, '\u00a0').replace(/« /g, '«\u00a0').replace(/€ (?=HT|TTC)/g, '€\u00a0');
  await writeFile(path.join(SORTIE, f), `<!DOCTYPE html>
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
${pied(base)}
<script src="${base}site.js"></script>
</body>
</html>
`);
}
console.log(manque.length ? `Site d'essai construit. Il manque encore : ${manque.join(', ')}` : 'Site complet construit.');
