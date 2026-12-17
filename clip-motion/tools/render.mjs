// Rendu d'un projet en MP4 (ou en images fixes pour vérifier).
//   node tools/render.mjs projets/<nom> [--echelle 0.5] [--debut 20 --fin 40] [--workers 3]
//   node tools/render.mjs projets/<nom> --images 18,25.5,66 [--echelle 0.5]
// Sortie : out/<nom>.mp4 (ou out/<nom>_images/)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf('--' + k); return i >= 0 ? args[i + 1] : d; };
const dossier = path.resolve(args[0] || 'projets/decisions');
const nom = path.basename(dossier);
const echelle = parseFloat(opt('echelle', '1'));
const nbWorkers = parseInt(opt('workers', '3'), 10);
const images = opt('images', null);

const cfg = JSON.parse(fs.readFileSync(path.join(dossier, 'projet.json'), 'utf8'));
const vertical = args.includes('--vertical') || cfg.format === 'vertical';
const projet = {
  ...cfg,
  // format vertical 9:16 (TikTok / Instagram) : "format": "vertical" dans projet.json ou --vertical
  W: Math.round((vertical ? 1080 : 1920) * echelle / 2) * 2, H: Math.round((vertical ? 1920 : 1080) * echelle / 2) * 2,
  mots: JSON.parse(fs.readFileSync(path.join(dossier, 'timeline.json'), 'utf8')),
  rythme: JSON.parse(fs.readFileSync(path.join(dossier, 'rythme.json'), 'utf8')),
  dossier_url: '/' + path.relative(RACINE, dossier).split(path.sep).join('/'),
};
const fps = projet.fps || 30;
const debut = parseFloat(opt('debut', '0')), fin = parseFloat(opt('fin', String(projet.duree)));

// petit serveur statique (les polices ne se chargent pas en file://)
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.json': 'application/json', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp' };
const serveur = http.createServer((req, res) => {
  const p = path.join(RACINE, decodeURIComponent(req.url.split('?')[0]));
  if (!p.startsWith(RACINE) || !fs.existsSync(p)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});
await new Promise(r => serveur.listen(0, '127.0.0.1', r));
const url = `http://127.0.0.1:${serveur.address().port}/engine/index.html`;

async function ouvrir() {
  const navigateur = await chromium.launch({ args: ['--disable-gpu-vsync', '--force-color-profile=srgb'] });
  const page = await navigateur.newPage({ viewport: { width: projet.W, height: projet.H } });
  page.on('pageerror', e => console.error('Erreur page :', e.message));
  await page.goto(url);
  const info = await page.evaluate(p => window.boot(p), projet);
  return { navigateur, page, info };
}
const image = (page, t, q) => page.evaluate(([t, q]) => { window.renderFrame(t); return document.getElementById('c').toDataURL(q ? 'image/jpeg' : 'image/png', q || undefined); }, [t, q]);

fs.mkdirSync(path.join(RACINE, 'out'), { recursive: true });
const t0 = Date.now();

if (args.includes('--cameras')) { const [a, b] = args[args.indexOf('--cameras') + 1].split(',').map(Number); const { navigateur, page } = await ouvrir(); console.log(JSON.stringify(await page.evaluate(([a, b]) => window.cameras(a, b), [a, b]), null, 0)); await navigateur.close(); serveur.close(); process.exit(0); }
if (args.includes('--audit')) { // vérification : rien ne doit rester à l'écran quand la phrase suivante commence
  const { navigateur, page } = await ouvrir();
  const pas = 0.1, mosT0 = projet.mosaique ? projet.mosaique.t0 : Infinity, pb = [];
  for (let t = 0; t <= projet.duree; t = Math.round((t + pas) * 1000) / 1000) {
    const r = await page.evaluate(t => window.audit(t), t);
    if (r.ph < 0 || t >= mosT0) continue;
    if (projet.survol && t >= projet.survol.t0 && t < projet.survol.t1 + 0.15) continue; // survol voulu des mots déjà chantés
    const vus = r.mots.filter(m => m.x > -0.02 && m.x < 1.02 && m.y > -0.02 && m.y < 1.02);
    const vieux = vus.filter(m => m.ph < r.ph), futurs = vus.filter(m => m.ph > r.ph);
    if (vieux.length) pb.push(`${t.toFixed(1)} s : ${vieux.length} mot(s) de la phrase ${vieux[0].ph} encore visibles (phrase en cours ${r.ph})`);
    if (futurs.length) pb.push(`${t.toFixed(1)} s : ${futurs.length} mot(s) d'une phrase pas encore chantée`);
    for (const im of r.images) if (im.ph !== undefined && im.ph !== r.ph) pb.push(`${t.toFixed(1)} s : logo/image « ${im.sur} » de la phrase ${im.ph} encore là (phrase en cours ${r.ph})`);
    for (const e of r.effets) if (e.ph !== undefined && e.ph !== r.ph) pb.push(`${t.toFixed(1)} s : effet ${e.type} de la phrase ${e.ph} encore là`);
  }
  console.log(pb.length ? pb.join('\n') : 'audit : aucun problème');
  console.log('problèmes :', pb.length);
  await navigateur.close(); serveur.close(); process.exit(0);
}
if (images) {
  const dir = path.join(RACINE, 'out', `${nom}_images`); fs.mkdirSync(dir, { recursive: true });
  const { navigateur, page, info } = await ouvrir();
  console.log('préparé :', info);
  for (const t of images.split(',').map(Number)) {
    const b64 = (await image(page, t)).split(',')[1];
    fs.writeFileSync(path.join(dir, `t${t.toFixed(2).padStart(7, '0')}.png`), Buffer.from(b64, 'base64'));
  }
  await navigateur.close();
  console.log('images dans', dir);
} else {
  const f0 = Math.round(debut * fps), f1 = Math.round(fin * fps), total = f1 - f0;
  const tranche = Math.ceil(total / nbWorkers);
  const tmp = path.join(RACINE, 'out', `${nom}_segments`); fs.mkdirSync(tmp, { recursive: true });
  let faits = 0;
  const travail = async (k) => {
    const a = f0 + k * tranche, b = Math.min(f1, a + tranche); if (a >= b) return null;
    const fichier = path.join(tmp, `seg${k}.mp4`);
    const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-',
      '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-pix_fmt', 'yuv420p', '-r', String(fps), fichier], { stdio: ['pipe', 'inherit', 'inherit'] });
    const { navigateur, page, info } = await ouvrir();
    if (k === 0) console.log('préparé :', info);
    for (let f = a; f < b; f++) {
      const b64 = (await image(page, f / fps, 0.93)).split(',')[1];
      if (!ff.stdin.write(Buffer.from(b64, 'base64'))) await new Promise(r => ff.stdin.once('drain', r));
      if (++faits % 150 === 0) console.log(`${faits}/${total} images (${Math.round((Date.now() - t0) / 1000)} s)`);
    }
    ff.stdin.end(); await new Promise(r => ff.on('close', r)); await navigateur.close();
    return fichier;
  };
  const segs = (await Promise.all([...Array(nbWorkers).keys()].map(travail))).filter(Boolean);
  const liste = path.join(tmp, 'liste.txt');
  fs.writeFileSync(liste, segs.map(s => `file '${s}'`).join('\n'));
  const suffixe = debut > 0 || fin < projet.duree ? `_${debut}-${fin}` : '';
  const sortie = opt('sortie', path.join(RACINE, 'out', `${nom}${echelle < 1 ? '_apercu' : ''}${suffixe}.mp4`));
  const audio = path.join(dossier, cfg.audio);
  await new Promise((r, j) => spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', liste,
    '-ss', String(debut), '-t', String(fin - debut), '-i', audio, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', sortie],
  { stdio: 'inherit' }).on('close', c => (c ? j(new Error('ffmpeg ' + c)) : r())));
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log(`vidéo : ${sortie} (${Math.round((Date.now() - t0) / 1000)} s)`);
}
serveur.close();
