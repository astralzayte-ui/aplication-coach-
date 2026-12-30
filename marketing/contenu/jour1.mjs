// Usage : node marketing/contenu/jour1.mjs     écrit marketing/contenu/sortie/ : le post (6 images 1080 × 1350) et le réel (1080 × 1920, sans son)
// Tout part des cartes d'exemple du site : aucun crédit, aucune photo d'un vrai restaurant.
import { createRequire } from 'node:module';
import { execFile } from 'node:child_process';
import { mkdir, mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const { chromium } = createRequire(import.meta.url)('playwright');
const lancer = promisify(execFile);
const ICI = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC = path.join(ICI, '..', '..', 'site-salle-et-chambre', 'public');
const SORTIE = path.join(ICI, 'sortie');
await mkdir(SORTIE, { recursive: true });
const en64 = async (f, type) => `data:${type};base64,${(await readFile(path.join(PUBLIC, f))).toString('base64')}`;
const img = Object.fromEntries(await Promise.all(['bistrot-avant', 'bistrot-recto', 'bistrot-tel', 'mer-recto', 'liban-recto', 'pizzeria-recto', 'creperie-recto', 'montagne-recto'].map(async (n) => [n, await en64(`images/${n}.webp`, 'image/webp')])));
const style = `@font-face{font-family:G;src:url(${await en64('polices/gilda.woff2', 'font/woff2')})}@font-face{font-family:F;src:url(${await en64('polices/figtree-400.woff2', 'font/woff2')})}
*{box-sizing:border-box;margin:0}body{overflow:hidden;background:#5b0f25;color:#fff;font:34px/1.4 F;position:relative}h1{font:400 96px/1.06 G;text-wrap:balance}img{display:block;box-shadow:0 30px 80px #0007}`;

const POST = [
  ['#5b0f25', `<h1 style="position:absolute;left:80px;top:84px;width:920px">Six restaurants, six cartes</h1><div style="position:absolute;left:80px;right:80px;top:350px;display:grid;grid-template-columns:repeat(3,1fr);gap:34px">${['mer', 'liban', 'pizzeria', 'creperie', 'bistrot', 'montagne'].map((n) => `<img src="${img[`${n}-recto`]}" width="284">`).join('')}</div>`],
  ...[['mer', '#1c3a4c', 'Un voilier pour un restaurant du port'], ['liban', '#39431f', 'Une branche d’olivier pour une table libanaise'], ['creperie', '#1f2a44', 'Un épi de blé pour une crêperie'], ['montagne', '#3a1416', 'Une cloche pour un restaurant de montagne']]
    .map(([n, fond, t]) => [fond, `<img src="${img[`${n}-recto`]}" width="740" style="position:absolute;left:170px;top:70px"><p style="position:absolute;left:80px;right:80px;bottom:62px;text-align:center;font:400 46px/1.2 G">${t}</p>`]),
  ['#5b0f25', `<h1 style="position:absolute;left:80px;top:360px;width:920px">Et la vôtre, elle ressemblerait à quoi ?</h1><p style="position:absolute;left:80px;top:740px;width:820px;font-size:42px">Envoyez-nous votre carte actuelle. On vous la montre redessinée, gratuitement. Lien en bio.</p><p style="position:absolute;left:80px;bottom:80px;font:400 46px G">La Carte Neuve</p>`],
];
const IMAGINAIRE = '<p style="position:absolute;right:28px;bottom:20px;font-size:20px;opacity:.75">Restaurants imaginaires, créés pour l’exemple</p>';

const navigateur = await chromium.launch();
const tmp = await mkdtemp(path.join(tmpdir(), 'reel-'));
try {
  await Promise.all(POST.map(async ([fond, corps], i) => {
    const o = await navigateur.newPage({ viewport: { width: 1080, height: 1350 } });
    await o.setContent(`<style>${style}body{background:${fond}}</style>${corps}${i < 5 ? IMAGINAIRE : ''}`);
    await o.evaluate(() => Promise.all([document.fonts.load('90px G'), document.fonts.load('30px F'), ...[...document.images].map((x) => x.decode())]));
    await o.screenshot({ path: path.join(SORTIE, `jour1-post-${i + 1}.jpg`), type: 'jpeg', quality: 90 });
    await o.close();
  }));

  // Le réel : l'ancienne carte, puis le trait qui descend et découvre la nouvelle, puis le téléphone.
  const [IPS, DUREE] = [30, 10];
  const scene = `<style>${style}.c{position:absolute;left:115px;top:430px;width:850px}.c img{width:850px}#n{position:absolute;inset:0;clip-path:inset(0 0 100% 0)}#t{position:absolute;left:0;right:0;height:5px;background:#fff;opacity:0}
    .m{position:absolute;left:90px;right:90px;top:170px;font:400 72px/1.12 G;text-align:center;text-wrap:balance;opacity:0}#tel{position:absolute;left:1100px;top:640px;width:430px;border:12px solid #14100f;border-radius:52px}#fin{position:absolute;inset:0;background:#5b0f25;display:grid;place-content:center;text-align:center;opacity:0;padding:90px}</style>
    <div class="c" id="c"><img src="${img['bistrot-avant']}"><img id="n" src="${img['bistrot-recto']}"><div id="t"></div></div><img id="tel" src="${img['bistrot-tel']}">
    <p class="m" id="m1">Vos clients lisent cette carte tous les jours</p><p class="m" id="m2">Mêmes plats, mêmes prix</p><p class="m" id="m3">Et la même sur leur téléphone</p>
    <p style="position:absolute;left:0;right:0;bottom:205px;text-align:center;font-size:26px;opacity:.85">Restaurant imaginaire, créé pour l’exemple</p>
    <div id="fin"><h1 style="font-size:120px">La Carte Neuve</h1><p style="margin-top:40px;font-size:50px">Votre carte redessinée,<br>aperçu gratuit : lien en bio</p></div>`;
  const part = Array.from({ length: 4 }, (_, k) => k);
  await Promise.all(part.map(async (k) => {
    const o = await navigateur.newPage({ viewport: { width: 1080, height: 1920 } });
    await o.setContent(scene);
    await o.evaluate(() => {
      const $ = (i) => document.getElementById(i);
      const p = (t, a, b) => { const x = Math.min(1, Math.max(0, (t - a) / (b - a))); return x * x * (3 - 2 * x); };
      const entre = (t, a, b) => p(t, a, a + 0.35) * (1 - p(t, b - 0.35, b));
      window.a = (t) => {
        const v = p(t, 2.3, 5.2);
        $('n').style.clipPath = `inset(0 0 ${100 - v * 100}% 0)`;
        $('t').style.top = `${v * 100}%`; $('t').style.opacity = v > 0 && v < 1 ? 1 : 0;
        const g = p(t, 6, 6.8);
        $('c').style.transform = `translateX(${-120 * g}px) scale(${1.04 - 0.04 * p(t, 0, 2.3) - 0.1 * g})`;
        $('tel').style.left = `${1100 - 530 * g}px`;
        $('m1').style.opacity = t < 0.4 ? 1 : 1 - p(t, 1.9, 2.3); // lisible dès la première image, qui sert de couverture
        $('m2').style.opacity = entre(t, 2.6, 5.9); $('m3').style.opacity = entre(t, 6.1, 8.2);
        $('fin').style.opacity = p(t, 8, 8.5);
      };
      return Promise.all([document.fonts.load('90px G'), document.fonts.load('30px F'), ...[...document.images].map((x) => x.decode())]);
    });
    for (let i = k; i < IPS * DUREE; i += part.length) {
      await o.evaluate((t) => window.a(t), i / IPS);
      await o.screenshot({ path: path.join(tmp, `${String(i).padStart(4, '0')}.jpg`), type: 'jpeg', quality: 92 });
    }
    await o.close();
  }));
  await lancer('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(IPS), '-i', path.join(tmp, '%04d.jpg'), '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', '-preset', 'fast', '-movflags', '+faststart', path.join(SORTIE, 'jour1-reel.mp4')]);
  console.log('post et réel du jour 1 prêts');
} finally {
  await navigateur.close();
  await rm(tmp, { recursive: true, force: true });
}
