// Usage : node cartes/images-du-site.mjs
// Refait les images du site à partir des cartes d'exemple : les cartes, la carte digitale, et l'image de partage.
import { createRequire } from 'node:module';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { fabriquer } from './fabriquer.mjs';
import { avant } from './avant.mjs';
import { photographier } from './telephone.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');
const ICI = path.dirname(fileURLToPath(import.meta.url));
const IMAGES = path.join(ICI, '..', 'public', 'images');
const EXEMPLES = ['bistrot', 'pizzeria', 'mer', 'creperie', 'liban', 'montagne'];
const lancer = promisify(execFile);
const tmp = await mkdtemp(path.join(tmpdir(), 'images-'));
const navigateur = await chromium.launch();
try {
  const lire = async (n) => JSON.parse(await readFile(path.join(ICI, 'exemples', `${n}.json`), 'utf8'));
  await Promise.all(EXEMPLES.map(async (n) => fabriquer(await lire(n), tmp, n, navigateur)));
  const onglet = await navigateur.newPage({ viewport: { width: 817, height: 1146 }, deviceScaleFactor: 2 });
  await onglet.setContent(avant(await lire('bistrot')));
  const mm = 96 / 25.4;
  await onglet.screenshot({ path: path.join(tmp, 'bistrot-avant.png'), clip: { x: 3 * mm, y: 3 * mm, width: 210 * mm, height: 297 * mm } });
  const b = await lire('bistrot');
  await photographier({ nom: b.nom, identite: b.identite, rubriques: b.faces[0].rubriques }, path.join(tmp, 'bistrot-tel.png'), navigateur);
  const sorties = [...EXEMPLES.map((n) => `${n}-recto`), 'bistrot-avant', 'bistrot-verso'];
  await Promise.all([
    ...sorties.map((n) => lancer('convert', [path.join(tmp, `${n}.png`), '-resize', '1000x', '-quality', '84', path.join(IMAGES, `${n}.webp`)])),
    ...[...EXEMPLES.slice(1).map((n) => `${n}-recto`), 'bistrot-verso'].map((n) => lancer('convert', [path.join(tmp, `${n}.png`), '-resize', '560x', '-quality', '82', path.join(IMAGES, `${n}-petit.webp`)])), // pour les vignettes : quatre fois plus léger
    lancer('convert', [path.join(tmp, 'bistrot-tel.png'), '-resize', '520x', '-quality', '84', path.join(IMAGES, 'bistrot-tel.webp')]),
  ]);
  // L'image qui s'affiche quand on partage le lien (WhatsApp, Facebook, SMS) : 1200 × 630.
  const police = (await readFile(path.join(ICI, '..', 'public', 'polices', 'gilda.woff2'))).toString('base64');
  const image = async (n) => `data:image/png;base64,${(await readFile(path.join(tmp, `${n}-recto.png`))).toString('base64')}`;
  await onglet.setViewportSize({ width: 1200, height: 630 });
  await onglet.setContent(`<style>@font-face{font-family:G;src:url(data:font/woff2;base64,${police})}*{margin:0}body{width:1200px;height:630px;overflow:hidden;background:#5b0f25;color:#fff;font-family:G;position:relative}
    h1{position:absolute;left:64px;top:150px;width:560px;font:400 66px/1.08 G}p{position:absolute;left:64px;bottom:64px;font:400 30px G}img{position:absolute;width:350px;box-shadow:0 20px 50px #0008}</style>
    <h1>Votre carte de restaurant, refaite, imprimée et livrée</h1><p>La Carte Neuve</p><img src="${await image('mer')}" style="left:640px;top:96px;transform:rotate(-5deg)"><img src="${await image('bistrot')}" style="left:830px;top:60px;transform:rotate(3deg)">`);
  await onglet.evaluate(async () => { await document.fonts.load('66px G'); await Promise.all([...document.images].map((i) => i.decode())); });
  await onglet.screenshot({ path: path.join(tmp, 'partage.png') });
  await lancer('convert', [path.join(tmp, 'partage.png'), '-resize', '1200x630', '-quality', '86', path.join(IMAGES, 'partage.jpg')]);
  console.log('images refaites');
} finally {
  await navigateur.close();
  await rm(tmp, { recursive: true, force: true });
}
