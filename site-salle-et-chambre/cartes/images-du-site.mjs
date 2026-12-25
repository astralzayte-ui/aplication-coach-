// Usage : node cartes/images-du-site.mjs
// Refait les images du site à partir des cartes d'exemple.
import { createRequire } from 'node:module';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { fabriquer } from './fabriquer.mjs';
import { avant } from './avant.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');
const ICI = path.dirname(fileURLToPath(import.meta.url));
const IMAGES = path.join(ICI, '..', 'public', 'images');
const lancer = promisify(execFile);
const tmp = await mkdtemp(path.join(tmpdir(), 'images-'));
const navigateur = await chromium.launch();
try {
  const lire = async (n) => JSON.parse(await readFile(path.join(ICI, 'exemples', `${n}.json`), 'utf8'));
  await Promise.all(['bistrot', 'pizzeria', 'mer'].map(async (n) => fabriquer(await lire(n), tmp, n, navigateur)));
  const onglet = await navigateur.newPage({ viewport: { width: 817, height: 1146 }, deviceScaleFactor: 2 });
  await onglet.setContent(avant(await lire('bistrot')));
  const mm = 96 / 25.4;
  await onglet.screenshot({ path: path.join(tmp, 'bistrot-avant.png'), clip: { x: 3 * mm, y: 3 * mm, width: 210 * mm, height: 297 * mm } });
  await Promise.all(['bistrot-avant', 'bistrot-recto', 'bistrot-verso', 'pizzeria-recto', 'mer-recto'].map((n) =>
    lancer('convert', [path.join(tmp, `${n}.png`), '-resize', '1000x', '-quality', '86', path.join(IMAGES, `${n}.webp`)])));
  console.log('images refaites');
} finally {
  await navigateur.close();
  await rm(tmp, { recursive: true, force: true });
}
