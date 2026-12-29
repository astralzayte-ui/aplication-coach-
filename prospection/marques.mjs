// Regarder l'identité de chaque restaurant : une photo de son accueil, ses couleurs, ses polices et ses textes.
// Usage : node marques.mjs [hôte …]     sans hôte : tous ceux de sortie/516.json (l'envoi et la réserve) pas encore regardés. Écrit sortie/marques/<hôte>.json et .jpg
import { createRequire } from 'node:module';
import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ICI = path.dirname(fileURLToPath(import.meta.url));
const SORTIE = path.join(ICI, 'sortie', 'marques');
const { chromium } = createRequire(import.meta.url)('playwright');

// Dans la page : ferme les bandeaux, puis relève ce qui fait la marque.
function relever() {
  const surface = new Map(); const ajoute = (c, n) => { if (c && !/, 0\)$/.test(c) && c !== 'transparent') surface.set(c, (surface.get(c) ?? 0) + n); };
  const polices = new Map();
  for (const e of [...document.querySelectorAll('body *')].slice(0, 4000)) {
    const r = e.getBoundingClientRect(); if (!r.width || !r.height || r.top > 4000) continue;
    const s = getComputedStyle(e);
    ajoute(s.backgroundColor, Math.min(r.width * r.height, 1.2e6));
    const texte = [...e.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent.trim()).join('');
    if (texte.length > 2) { ajoute(s.color, texte.length * parseFloat(s.fontSize) * 9); const f = s.fontFamily.split(',')[0].replace(/["']/g, ''); polices.set(f, (polices.get(f) ?? 0) + texte.length * (parseFloat(s.fontSize) > 24 ? 4 : 1)); }
  }
  const tri = (m, n) => [...m].sort((a, b) => b[1] - a[1]).slice(0, n).map(([k]) => k);
  const logo = [...document.images].find((x) => /logo/i.test(`${x.src} ${x.alt} ${x.className} ${x.parentElement?.className}`) && x.naturalWidth > 30);
  const boite = logo?.getBoundingClientRect();
  return {
    titre: document.title, description: document.querySelector('meta[name="description"],meta[property="og:description"]')?.content ?? '',
    couleurs: tri(surface, 14), polices: tri(polices, 5),
    logo: boite && boite.width > 20 ? { x: boite.x, y: boite.y + scrollY, l: boite.width, h: boite.height } : null,
    images: [...document.images].filter((x) => x.naturalWidth > 200).slice(0, 25).map((x) => x.alt).filter(Boolean),
    texte: document.body.innerText.replace(/\s+/g, ' ').slice(0, 5000),
  };
}

async function un(navigateur, hote, site, essai = 0) {
  const p = await navigateur.newPage({ viewport: { width: 1280, height: 900 }, locale: 'fr-FR' });
  try {
    await p.goto(new URL('/', site).href, { timeout: 20000, waitUntil: 'domcontentloaded' });
    await p.waitForTimeout(essai ? 9000 : 3000);
    for (const mot of [/^(tout )?refuser( tout)?$/i, /continuer sans accepter/i, /^(tout )?accepter( tout)?$/i, /^(ok|j'ai compris|fermer|×|x)$/i]) {
      const b = p.getByRole('button', { name: mot }).first();
      if (await b.isVisible().catch(() => false)) { await b.click({ timeout: 1500 }).catch(() => {}); await p.waitForTimeout(500); break; }
    }
    await p.keyboard.press('Escape');
    await p.evaluate(async () => { for (let y = 0; y < Math.min(document.body.scrollHeight, 5000); y += 700) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 120)); } scrollTo(0, 0); });
    await p.waitForTimeout(500);
    const infos = await p.evaluate(relever);
    const haut = Math.min(await p.evaluate(() => document.body.scrollHeight), 2700);
    await p.screenshot({ path: path.join(SORTIE, `${hote}.jpg`), type: 'jpeg', quality: 72, fullPage: true, clip: { x: 0, y: 0, width: 1280, height: Math.max(haut, 900) } });
    await writeFile(path.join(SORTIE, `${hote}.json`), JSON.stringify({ hote, site, ...infos }, null, 1));
    return true;
  } catch (e) {
    if (!essai) return await un(navigateur, hote, site, 1);      // page qui se recharge toute seule : on recommence une fois, plus patiemment
    console.log('raté :', hote, e.message.split('\n')[0].slice(0, 90)); return false;
  } finally { await p.close(); }
}

await mkdir(SORTIE, { recursive: true });
const cartes = JSON.parse(await readFile(path.join(ICI, 'sortie', '516.json'), 'utf8'));
const demandes = process.argv.slice(2);
const file = cartes.map((a) => [new URL(a.site).host, a.site]).filter(([h]) => (demandes.length ? demandes.includes(h) : !existsSync(path.join(SORTIE, `${h}.json`))));
const navigateur = await chromium.launch();
let bons = 0; const total = file.length;
await Promise.all(Array.from({ length: 9 }, async () => { while (file.length) if (await un(navigateur, ...file.shift())) bons++; }));
await navigateur.close();
console.log(bons, 'sur', total);
