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
import { photographier } from '../site-salle-et-chambre/cartes/telephone.mjs';
import { enseigne, extrait, faces, formules, majuscule, prix, propre } from './decoupe.mjs';

const lancer = promisify(execFile);
const ICI = path.dirname(fileURLToPath(import.meta.url));
const CARTES = path.join(ICI, 'sortie', 'cartes');
const ESSAI = process.argv.find((a) => a.startsWith('--essai='))?.slice(8).split(',');      // --essai=hôte,hôte : seulement ceux-là, dans sortie/essai/
const SORTIE = path.join(ICI, 'sortie', ESSAI ? 'essai' : 'apercus');
const MENTION = 'Aperçu réalisé par La Carte Neuve, à relire par le restaurant avant toute impression.';

const { chromium } = createRequire(import.meta.url)('playwright');
await mkdir(SORTIE, { recursive: true });
const index = path.join(SORTIE, 'apercus.json');
const deja = existsSync(index) && process.argv[2] !== '--tout' && !ESSAI ? JSON.parse(await readFile(index, 'utf8')) : [];
const faits = new Set(deja.map((a) => a.site));
// Un menu de fête ou daté est périmé quand le restaurant ouvre le mail.
const PASSE = /\b\d{1,2}(er)?\s+(janvier|f[ée]vrier|mars|avril|mai|juin|juillet|ao[ûu]t|septembre|octobre|novembre|d[ée]cembre)\b|no[a-zà-ÿ]?[eéèêë]l\b|\bf[êe]tes\b|sylvestre|r[ée]veillon|nouvel an|jour de l['’]an|(lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche)\s*:?\s*\d{1,2}[\/.-]\d{1,2}\b/i;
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
  const hote = new URL(c.site).host;
  if (ESSAI ? !ESSAI.includes(hote) : !existsSync(path.join(ICI, 'sortie', 'identites', `${hote}.json`))) continue;      // seulement ceux qui ont leur identité
  if (ecartes.has(c.site)) { console.log('sans aperçu :', c.nom, 'écarté à la relecture'); continue; }
  c.nom = enseigne(c.nom);
  const vus = new Set();
  c.rubriques = c.rubriques.filter((r) => !PASSE.test(r.nom) && !/\b20[12]\d\b/.test(r.nom)).map((r) => ({ ...r, plats: r.plats.filter((p) => {
    const cle = [p.nom, p.detail ?? '', p.prix].join('|').toLowerCase();
    return !PASSE.test(p.nom) && !/^\s*0+([.,]0+)?\s*€?\s*$/.test(p.prix) && !vus.has(cle) && vus.add(cle);
  }) })).filter((r) => r.plats.length);
  // « Simple 15,50, Double 18,50 » plusieurs fois : le nom du plat s'est perdu à la lecture, on ne garde que ceux qui en ont un.
  const ANONYME = /^(simple|double|triple)$/i;
  if (c.rubriques.flatMap((r) => r.plats).filter((p) => ANONYME.test(p.nom.trim())).length > 2) { c.rubriques = c.rubriques.map((r) => ({ ...r, plats: r.plats.filter((p) => !ANONYME.test(p.nom.trim())) })).filter((r) => r.plats.length); c.partiel = true; }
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
// Une image presque unie : le texte ou la gravure ne s'est pas dessiné.
async function pleine(fichier) {
  const { stdout } = await lancer('convert', [fichier, '-colorspace', 'Gray', '-format', '%[fx:standard_deviation]', 'info:']);
  if (Number(stdout) < 0.03) throw new Error('image vide');
}
// L'identité puriste du restaurant (composer.py) : couleurs, écriture, mise en page, gravure. Sans elle, l'ancien style commun.
async function identite(c) {
  const f = path.join(ICI, 'sortie', 'identites', `${new URL(c.site).host}.json`);
  if (!existsSync(f)) return null;
  const id = JSON.parse(await readFile(f, 'utf8'));
  if (id.gravure?.fichier) id.gravure.fichier = path.join(ICI, 'sortie', id.gravure.fichier);
  return id;
}
const sombre = (h) => parseInt(h.slice(1, 3), 16) + parseInt(h.slice(3, 5), 16) + parseInt(h.slice(5, 7), 16) < 300;
async function un(c, mise) {
  const id = await identite(c);
  if (mise) id.mise = mise;
  const rubriques = formules(c.rubriques.map((r) => ({ nom: propre(r.nom), plats: r.plats.map((p) => ({ nom: majuscule(propre(p.nom)), prix: prix(p.prix), ...(p.detail ? { detail: propre(p.detail) } : {}) })) })));
  const nom = id?.nom ?? c.nom;
  const nombre = rubriques.reduce((n, r) => n + r.plats.length, 0);
  const court = nom.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 30);
  const code = `${court}-${randomBytes(4).toString('hex')}`;
  const seule = /purDebout|purMarge/.test(id?.mise ?? '') ? 17 : 24;      // plats qu'une face porte sans se serrer
  const plusieurs = rubriques.length > 1;
  const essais = (nombre > seule && plusieurs ? [true] : plusieurs ? [false, true] : [false]).map((deux) => [rubriques, deux, c.partiel ? `Extrait de votre carte. ${MENTION}` : MENTION]);
  // Carte trop longue pour un recto verso : on montre un extrait, et on le dit.
  for (const max of [44, 32, 24, 16, 11]) if (nombre > max) essais.push([extrait(rubriques, max), plusieurs && max > seule, `Extrait de votre carte. ${MENTION}`]);
  let erreur = '';
  for (const [choix, deux, mention] of essais) {
    const cotes = faces(choix, deux, /purDebout|purMarge|purGrand/.test(id?.mise ?? ''));
    // Une face avec deux plats a l'air vide : on passe à l'essai suivant.
    if (deux && cotes.some((f) => f.rubriques.reduce((n, r) => n + r.plats.length, 0) < 5)) { erreur = 'une face presque vide'; continue; }
    try {
      await fabriquer({ nom, style: c.style, ...(id ? { identite: id } : {}), faces: cotes, mentions: [mention] }, temp, code, navigateur);
      const images = [];
      for (const cote of deux ? ['recto', 'verso'] : ['recto']) {
        const image = `${code}-${cote}.webp`;
        await lancer('convert', [path.join(temp, `${code}-${cote}.png`), '-resize', '1000x', '-gravity', 'center', '-font', 'DejaVu-Sans', '-pointsize', '150',
          '-fill', id && sombre(id.couleurs.fond) ? 'rgba(255,255,255,0.09)' : 'rgba(70,60,60,0.10)', '-annotate', '55x55+0+0', 'APERÇU', '-quality', '82', path.join(SORTIE, image)]);
        await pleine(path.join(SORTIE, image));
        images.push(image);
      }
      let telephone;
      if (id) {      // la même carte en version digitale, pour montrer l'offre à petit prix
        telephone = `${code}-tel.webp`;
        await photographier({ nom, identite: id, rubriques }, path.join(temp, `${code}-tel.png`), navigateur);
        await lancer('convert', [path.join(temp, `${code}-tel.png`), '-gravity', 'center', '-font', 'DejaVu-Sans', '-pointsize', '120', '-fill', sombre(id.couleurs.fond) ? 'rgba(255,255,255,0.09)' : 'rgba(70,60,60,0.09)', '-annotate', '55x55+0+120', 'APERÇU', '-quality', '82', path.join(SORTIE, telephone)]);
        await pleine(path.join(SORTIE, telephone));
      }
      deja.push({ code, nom, site: c.site, date, plats: choix.reduce((n, r) => n + r.plats.length, 0), ...(choix === rubriques && !c.partiel ? {} : { extrait: true }), images, ...(telephone ? { telephone } : {}) });
      return;
    } catch (e) { erreur = e.message.slice(0, 160); }
  }
  if (id && !mise) return un(c, 'purCentre');      // trop de plats pour une seule colonne : la mise en page la plus souple
  rates.push(`${nom} : ${erreur}`);
}
try {
  const file = restent.slice(0, Number(process.argv[2] === '--tout' || ESSAI ? restent.length : process.argv[2] ?? restent.length));
  await Promise.all([0, 1, 2, 3].map(async () => { while (file.length) await un(file.shift(), ''); }));
} finally {
  await navigateur.close();
  await rm(temp, { recursive: true, force: true });
  await writeFile(index, JSON.stringify(deja.filter((a) => gardes.has(a.site)), null, 1));      // un aperçu qui ne passe plus les règles est retiré
}
console.log(deja.length, 'aperçus,', rates.length, 'ratés');
for (const r of rates) console.log(' ', r);
