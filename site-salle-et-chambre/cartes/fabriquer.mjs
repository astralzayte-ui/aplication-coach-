// Usage : node cartes/fabriquer.mjs <carte.json> <dossier de sortie>
// Sort le PDF pour l'imprimeur (avec fond perdu) et une image par face (coupée au format A4).
import { createRequire } from 'node:module';
import { mkdtemp, mkdir, readFile, writeFile, rm, cp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { page, PAGE, FOND_PERDU } from './page.mjs';

const ICI = path.dirname(fileURLToPath(import.meta.url));
const MIN = 0.78; // en dessous, le texte passe sous 9 points : illisible à table
const MAX = 1.3;

// Dans la page : range les rubriques sur deux colonnes de même hauteur, puis agrandit ou
// réduit le texte pour remplir la feuille sans déborder. Rend 0 pour une face trop pleine.
function ajuster([min, max]) {
  const chercher = (bas, haut, tient) => {
    if (tient(haut)) return haut;
    for (let i = 0; i < 12; i++) { const m = (bas + haut) / 2; if (tient(m)) bas = m; else haut = m; }
    tient(bas);
    return bas;
  };
  for (const titre of document.querySelectorAll('.titre')) {
    chercher(0.3, 1, (t) => {
      titre.style.setProperty('--t', t);
      const lignes = titre.firstElementChild.getClientRects().length;
      return lignes && titre.scrollHeight <= titre.clientHeight && titre.scrollWidth <= titre.clientWidth;
    });
  }
  return [...document.querySelectorAll('.cadre')].map((cadre) => {
    const corps = cadre.firstElementChild;
    const [gauche, droite] = corps.children;
    const blocs = droite ? [...gauche.children] : []; // une seule colonne : rien à répartir
    const h = blocs.map((b) => b.offsetHeight);
    const total = h.reduce((x, y) => x + y, 0);
    let mieux = [Infinity, 0];
    for (let c = 0; c < 2 ** (blocs.length - 1); c++) { // le premier bloc reste à gauche
      const aDroite = blocs.map((_, i) => (i ? (c >> (i - 1)) & 1 : 0));
      const hd = h.reduce((x, y, i) => x + y * aDroite[i], 0);
      let retours = 0; // une rubrique lue avant celle qui la précède
      aDroite.forEach((d, i) => { for (let j = 0; j < i; j++) if (aDroite[j] && !d) retours++; });
      const cout = Math.max(hd, total - hd) / total + 0.03 * retours;
      if (cout < mieux[0]) mieux = [cout, aDroite];
    }
    blocs.forEach((b, i) => { if (mieux[1][i]) droite.append(b); });
    const marge = getComputedStyle(cadre);
    const place = cadre.clientHeight - parseFloat(marge.paddingTop) - parseFloat(marge.paddingBottom);
    const tient = (nom) => (v) => {
      corps.style.setProperty(nom, v);
      return corps.offsetHeight <= place && corps.scrollWidth <= corps.clientWidth + 1;
    };
    if (!tient('--k')(min)) return 0;
    const k = chercher(min, max, tient('--k'));
    chercher(1, 2.4, tient('--g'));
    return Number(k.toFixed(3));
  });
}

export async function fabriquer(carte, sortie, nom, navigateur) {
  const dossier = await mkdtemp(path.join(tmpdir(), 'carte-'));
  const onglet = await navigateur.newPage({ viewport: { width: 817, height: 1146 }, deviceScaleFactor: 2 });
  try {
    await cp(path.join(ICI, 'polices'), path.join(dossier, 'polices'), { recursive: true });
    const fichier = path.join(dossier, 'carte.html');
    await writeFile(fichier, page(carte));
    await onglet.goto(pathToFileURL(fichier).href);
    const manque = await onglet.evaluate(async () => {
      await Promise.all([...document.fonts].map((f) => f.load()));
      return [...document.fonts].filter((f) => f.status !== 'loaded').map((f) => f.family);
    });
    if (manque.length) throw new Error(`polices non chargées : ${manque.join(', ')}`);
    const tailles = await onglet.evaluate(ajuster, [MIN, MAX]);
    if (tailles.includes(0)) throw new Error(`« ${carte.nom} » : trop de plats pour un A4, il faut une deuxième face ou un A3`);
    await mkdir(sortie, { recursive: true });
    await onglet.pdf({ path: path.join(sortie, `${nom}.pdf`), width: `${PAGE.l}mm`, height: `${PAGE.h}mm`, printBackground: true, preferCSSPageSize: true });
    const mm = 96 / 25.4;
    for (let i = 0; i < carte.faces.length; i++) {
      await onglet.screenshot({
        path: path.join(sortie, `${nom}-${i ? 'verso' : 'recto'}.png`), fullPage: true,
        clip: { x: FOND_PERDU * mm, y: (i * PAGE.h + FOND_PERDU) * mm, width: 210 * mm, height: 297 * mm },
      });
    }
    return tailles;
  } finally {
    await onglet.close();
    await rm(dossier, { recursive: true, force: true });
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [, , source, sortie = 'sortie'] = process.argv;
  if (!source) { console.error('Usage : node cartes/fabriquer.mjs <carte.json> <dossier>'); process.exit(1); }
  const { chromium } = createRequire(import.meta.url)('playwright');
  const navigateur = await chromium.launch();
  try {
    const nom = path.basename(source, '.json');
    const tailles = await fabriquer(JSON.parse(await readFile(source, 'utf8')), sortie, nom, navigateur);
    console.log(`${nom} : ok, taille du texte ${tailles.map((t) => `${Math.round(11.5 * t * 10) / 10} pt`).join(' / ')}`);
  } catch (e) { console.error(`Erreur : ${e.message}`); process.exitCode = 1; } finally { await navigateur.close(); }
}
