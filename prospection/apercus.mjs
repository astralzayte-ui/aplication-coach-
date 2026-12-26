// Fabriquer les aperçus à partir de sortie/cartes/*.json : une ou deux images par restaurant.
// Usage : node apercus.mjs [combien]     écrit sortie/apercus/*.webp et apercus.json (lu par construire.mjs)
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
const enseigne = (t) => t.replace(/^(h[ôo]tel[ -]restaurant|restaurant pizzeria|restaurant|brasserie restaurant)\s*(-\s*)?(?=\S)/i, '').replace(/\s+-\s+.+$/, '').replace(/^./, (x) => x.toUpperCase()).trim() || t;
const propre = (t) => t.replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}*]/gu, '').replace(/\s+/g, ' ').replace(/[\s.:;,–-]+$/, '').trim();

// Coupe les rubriques en deux faces de même poids, sans séparer une rubrique.
function faces(rubriques, deux) {
  if (!deux) return [{ rubriques }];
  const poids = rubriques.map((r) => 2 + r.plats.reduce((n, p) => n + 1 + (p.detail ? Math.ceil(p.detail.length / 55) * 0.8 : 0), 0));
  const total = poids.reduce((a, b) => a + b, 0);
  let mieux = [Infinity, 1];
  for (let i = 1, s = poids[0]; i < rubriques.length; s += poids[i++]) if (Math.abs(total - 2 * s) < mieux[0]) mieux = [Math.abs(total - 2 * s), i];
  return [{ rubriques: rubriques.slice(0, mieux[1]) }, { rubriques: rubriques.slice(mieux[1]) }];
}

const { chromium } = createRequire(import.meta.url)('playwright');
await mkdir(SORTIE, { recursive: true });
const index = path.join(SORTIE, 'apercus.json');
const deja = existsSync(index) ? JSON.parse(await readFile(index, 'utf8')) : [];
const faits = new Set(deja.map((a) => a.site));
const PLATS_MIN = 8;      // en dessous, le mail propose un aperçu au lieu d'en montrer un pauvre
// Cartes écartées à l'œil, une adresse de site par ligne.
const liste = path.join(ICI, 'sortie', 'sans-apercu.txt');
const ecartes = new Set(existsSync(liste) ? (await readFile(liste, 'utf8')).split(/\s+/) : []);
const fichiers = (await readdir(CARTES)).filter((f) => f.endsWith('.json')).sort();
const restent = [];
for (const f of fichiers) {
  const c = JSON.parse(await readFile(path.join(CARTES, f), 'utf8'));
  if (ecartes.has(c.site)) { console.log('sans aperçu :', c.nom, 'écarté à la relecture'); continue; }
  c.nom = enseigne(c.nom);
  const plats = c.rubriques.flatMap((r) => r.plats);
  const anglais = plats.filter((p) => /\b(with|and|cheese|beef|chicken|salad)\b/i.test(`${p.nom} ${p.detail ?? ''}`)).length;
  if (plats.length < PLATS_MIN || anglais > plats.length / 4) { console.log('sans aperçu :', c.nom, plats.length, 'plats', anglais, 'en anglais'); continue; }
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
  for (const deux of nombre > 24 && rubriques.length > 1 ? [true] : rubriques.length > 1 ? [false, true] : [false]) {
    try {
      await fabriquer({ nom: c.nom, style: c.style, faces: faces(rubriques, deux), mentions: [MENTION] }, temp, code, navigateur);
      const images = [];
      for (const cote of deux ? ['recto', 'verso'] : ['recto']) {
        const nom = `${code}-${cote}.webp`;
        await lancer('convert', [path.join(temp, `${code}-${cote}.png`), '-resize', '1000x', '-gravity', 'center', '-font', 'DejaVu-Sans', '-pointsize', '150',
          '-fill', 'rgba(90,60,85,0.10)', '-annotate', '55x55+0+0', 'APERÇU', '-quality', '82', path.join(SORTIE, nom)]);
        images.push(nom);
      }
      deja.push({ code, nom: c.nom, site: c.site, date, plats: nombre, images });
      return;
    } catch (e) { if (deux || rubriques.length < 2) rates.push(`${c.nom} : ${e.message.slice(0, 120)}`); }
  }
}
try {
  const file = restent.slice(0, Number(process.argv[2] ?? restent.length));
  await Promise.all([0, 1, 2, 3].map(async () => { while (file.length) await un(file.shift()); }));
} finally {
  await navigateur.close();
  await rm(temp, { recursive: true, force: true });
  await writeFile(index, JSON.stringify(deja, null, 1));
}
console.log(deja.length, 'aperçus,', rates.length, 'ratés');
for (const r of rates) console.log(' ', r);
