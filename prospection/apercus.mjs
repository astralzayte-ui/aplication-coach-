// Fabriquer les aperçus à partir de sortie/cartes/*.json : une ou deux images par restaurant.
// Usage : node apercus.mjs [combien | --tout]     (--tout refait aussi les aperçus déjà prêts) écrit sortie/apercus/*.webp et apercus.json (lu par construire.mjs)
import { createRequire } from 'node:module';
import { execFile } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { fabriquer } from '../site-salle-et-chambre/cartes/fabriquer.mjs';

const lancer = promisify(execFile);
const ICI = path.dirname(fileURLToPath(import.meta.url));
const CARTES = path.join(ICI, 'sortie', 'cartes');
const SORTIE = path.join(ICI, 'sortie', 'apercus');
const MENTION = 'Aperçu réalisé par La Carte Neuve, à relire par le restaurant avant toute impression.';

const prix = (t) => t.split('/').map((x) => {
  const n = Number(x.trim().replace(',', '.'));
  return Number.isNaN(n) ? x.trim() : Number.isInteger(n) ? String(n) : n.toFixed(2).replace('.', ',');
}).join(' / ');
// « Restaurant - Jeanjean » → « Jeanjean », « O'Raven - Bar à Tapas » → « O'Raven »
const GENRE = /^(?:(?:bar|restaurant|brasserie|h[ôo]tel|auberge|pub|caf[ée]|pizzeria|cr[êe]perie|bistrot?)[\s,/&-]*)+-\s*(?=\S)/i;
const enseigne = (t) => t.replace(/['’`´]{2,}/g, "'").replace(/\s*\([^)]*\)/g, '').replace(GENRE, '').replace(/^(h[ôo]tel[ -]restaurant|restaurant pizzeria|bar[ -]restaurant|restaurant|brasserie restaurant)\s*(-\s*)?(?=\S)(?!d['’]|(?:du|de|des|la poste)\s)/i, '').replace(/\s+-\s+.+$/, '')
  .replace(/^([ld]['’])\s+/i, '$1').replace(/^./, (x) => x.toUpperCase()).trim() || t;
const propre = (t) => t.replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}*]/gu, '').replace(/\s+/g, ' ').replace(/[\s.:;,–-]+$/, '').trim();

// Garde au plus « max » plats, en prenant dans chaque rubrique à proportion de sa taille.
function extrait(rubriques, max) {
  const total = rubriques.reduce((n, r) => n + r.plats.length, 0);
  return rubriques.map((r) => ({ ...r, plats: r.plats.slice(0, Math.max(1, Math.floor((r.plats.length * max) / total))) })).slice(0, max > 24 ? 10 : 6);
}

const poidsPlat = (p) => 1 + (p.detail ? Math.ceil(p.detail.length / 55) * 0.8 : 0);
const poids = (r) => 2 + r.plats.reduce((n, p) => n + poidsPlat(p), 0);

// Une rubrique qui prend presque toute la face laisserait une colonne vide : on la continue dans l'autre colonne.
function equilibrer(rubriques) {
  const total = rubriques.reduce((n, r) => n + poids(r), 0);
  const i = rubriques.findIndex((r) => poids(r) > total * 0.62 && r.plats.length >= 4);
  if (i < 0) return rubriques;
  const r = rubriques[i];
  let somme = 2 + rubriques.slice(0, i).reduce((n, x) => n + poids(x), 0), ici = 0;
  while (ici < r.plats.length - 2 && (ici < 2 || somme + poidsPlat(r.plats[ici]) / 2 < (total + 2) / 2)) somme += poidsPlat(r.plats[ici++]);
  return [...rubriques.slice(0, i), { ...r, plats: r.plats.slice(0, ici) }, { ...r, nom: `${r.nom} (suite)`, plats: r.plats.slice(ici) }, ...rubriques.slice(i + 1)];
}

// Coupe les rubriques en deux faces de même poids, sans séparer une rubrique.
function faces(rubriques, deux) {
  if (!deux) return [{ rubriques: equilibrer(rubriques) }];
  const p = rubriques.map(poids);
  const total = p.reduce((a, b) => a + b, 0);
  let mieux = [Infinity, 1];
  for (let i = 1, s = p[0]; i < rubriques.length; s += p[i++]) if (Math.abs(total - 2 * s) < mieux[0]) mieux = [Math.abs(total - 2 * s), i];
  return [rubriques.slice(0, mieux[1]), rubriques.slice(mieux[1])].map((r) => ({ rubriques: equilibrer(r) }));
}

const { chromium } = createRequire(import.meta.url)('playwright');
await mkdir(SORTIE, { recursive: true });
const index = path.join(SORTIE, 'apercus.json');
const deja = existsSync(index) && process.argv[2] !== '--tout' ? JSON.parse(await readFile(index, 'utf8')) : [];
const faits = new Set(deja.map((a) => a.site));
// Un menu de fête ou daté est périmé quand le restaurant ouvre le mail.
const PASSE = /\b\d{1,2}(er)?\s+(janvier|f[ée]vrier|mars|avril|mai|juin|juillet|ao[ûu]t|septembre|octobre|novembre|d[ée]cembre)\b|no[ëe]l|\bf[êe]tes\b|sylvestre|r[ée]veillon|nouvel an|jour de l['’]an|(lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche)\s*:?\s*\d{1,2}[\/.-]\d{1,2}\b/i;
const PLATS_MIN = 8;      // en dessous, le mail propose un aperçu au lieu d'en montrer un pauvre
// Cartes écartées à l'œil, une adresse de site par ligne.
const liste = path.join(ICI, 'sortie', 'sans-apercu.txt');
const ecartes = new Set(existsSync(liste) ? (await readFile(liste, 'utf8')).split(/\s+/) : []);
const fichiers = (await readdir(CARTES)).filter((f) => f.endsWith('.json')).sort();
const restent = [];
const gardes = new Set();
for (const f of fichiers) {
  // Accents écrits en deux signes (« e » puis « ´ ») et caractères invisibles : certains sites en ont, l'image les montrait mal.
  const c = JSON.parse(await readFile(path.join(CARTES, f), 'utf8'), (_, v) => (typeof v === 'string' ? v.replace(/ \u0301/g, ' ').normalize('NFC').replace(/[\u00ad\u200b-\u200f\ufeff]/g, '') : v));
  if (ecartes.has(c.site)) { console.log('sans aperçu :', c.nom, 'écarté à la relecture'); continue; }
  c.nom = enseigne(c.nom);
  const vus = new Set();
  c.rubriques = c.rubriques.filter((r) => !PASSE.test(r.nom)).map((r) => ({ ...r, plats: r.plats.filter((p) => {
    const cle = [p.nom, p.detail ?? '', p.prix].join('|').toLowerCase();
    return !PASSE.test(p.nom) && !vus.has(cle) && vus.add(cle);
  }) })).filter((r) => r.plats.length);
  const plats = c.rubriques.flatMap((r) => r.plats);
  const anglais = plats.filter((p) => /\b(with|and|cheese|beef|chicken|salad)\b/i.test(`${p.nom} ${p.detail ?? ''}`)).length;
  if (plats.length < PLATS_MIN || anglais > plats.length / 4) { console.log('sans aperçu :', c.nom, plats.length, 'plats', anglais, 'en anglais'); continue; }
  // La moitié des plats au-dessus de 28 € : une table gastronomique, pas un petit restaurant.
  const montants = plats.map((p) => parseFloat(p.prix.replace(',', '.'))).filter((x) => x > 0).sort((x, y) => x - y);
  if (montants[Math.floor(montants.length / 2)] < 4) { console.log('sans aperçu :', c.nom, 'prix douteux'); continue; }
  if (montants[Math.floor(montants.length / 2)] > 28 || montants[Math.floor(montants.length * 0.75)] > 45) { console.log('sans aperçu :', c.nom, 'table gastronomique', montants[Math.floor(montants.length / 2)]); continue; }
  // Des rubriques prises pour des plats (« Les entrées … 48 ») : ce n'est pas une carte à montrer.
  const nus = c.rubriques.reduce((n, r) => n + r.plats.filter((p) => p.nom.toLowerCase() === r.nom.toLowerCase()).length, 0);
  if (nus > plats.length / 4 || new Set(plats.map((p) => p.nom.toLowerCase())).size < PLATS_MIN) { console.log('sans aperçu :', c.nom, 'plats sans nom'); continue; }
  // « Simple … 14, Double … 17, Simple … 15 » : sans le nom du plat, la carte ne veut plus rien dire.
  const memes = new Map();
  for (const p of plats) { const k = `${p.nom}|${p.detail ?? ''}`.toLowerCase(); memes.set(k, (memes.get(k) ?? 0) + 1); }
  if (plats.length - memes.size > plats.length * 0.15) { console.log('sans aperçu :', c.nom, 'plats en double'); continue; }
  gardes.add(c.site);
  if (!faits.has(c.site)) restent.push(c);
}
const date = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Paris' }).format(new Date());
const navigateur = await chromium.launch();
const temp = await mkdtemp(path.join(tmpdir(), 'apercu-'));
const rates = [];
async function un(c) {
  const rubriques = c.rubriques.map((r) => ({ nom: propre(r.nom), plats: r.plats.map((p) => ({ nom: propre(p.nom), prix: prix(p.prix), ...(p.detail ? { detail: propre(p.detail) } : {}) })) }));
  const nombre = rubriques.reduce((n, r) => n + r.plats.length, 0);
  const court = c.nom.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 30);
  const code = `${court}-${randomBytes(4).toString('hex')}`;
  const essais = (nombre > 24 && rubriques.length > 1 ? [true] : rubriques.length > 1 ? [false, true] : [false]).map((deux) => [rubriques, deux, MENTION]);
  // Carte trop longue pour un recto verso : on montre un extrait, et on le dit.
  for (const max of [44, 32, 24, 16]) if (nombre > max) essais.push([extrait(rubriques, max), rubriques.length > 1 && max > 24, `Extrait de votre carte. ${MENTION}`]);
  let erreur = '';
  for (const [choix, deux, mention] of essais) {
    const cotes = faces(choix, deux);
    // Une face avec deux plats a l'air vide : on passe à l'essai suivant.
    if (deux && cotes.some((f) => f.rubriques.reduce((n, r) => n + r.plats.length, 0) < 5)) { erreur = 'une face presque vide'; continue; }
    try {
      await fabriquer({ nom: c.nom, style: c.style, faces: cotes, mentions: [mention] }, temp, code, navigateur);
      const images = [];
      for (const cote of deux ? ['recto', 'verso'] : ['recto']) {
        const nom = `${code}-${cote}.webp`;
        await lancer('convert', [path.join(temp, `${code}-${cote}.png`), '-resize', '1000x', '-gravity', 'center', '-font', 'DejaVu-Sans', '-pointsize', '150',
          '-fill', 'rgba(90,60,85,0.10)', '-annotate', '55x55+0+0', 'APERÇU', '-quality', '82', path.join(SORTIE, nom)]);
        images.push(nom);
      }
      deja.push({ code, nom: c.nom, site: c.site, date, plats: choix.reduce((n, r) => n + r.plats.length, 0), ...(choix === rubriques ? {} : { extrait: true }), images });
      return;
    } catch (e) { erreur = e.message.slice(0, 120); }
  }
  rates.push(`${c.nom} : ${erreur}`);
}
try {
  const file = restent.slice(0, Number(process.argv[2] === '--tout' ? restent.length : process.argv[2] ?? restent.length));
  await Promise.all([0, 1, 2, 3].map(async () => { while (file.length) await un(file.shift()); }));
} finally {
  await navigateur.close();
  await rm(temp, { recursive: true, force: true });
  await writeFile(index, JSON.stringify(deja.filter((a) => gardes.has(a.site)), null, 1));      // un aperçu qui ne passe plus les règles est retiré
}
console.log(deja.length, 'aperçus,', rates.length, 'ratés');
for (const r of rates) console.log(' ', r);
