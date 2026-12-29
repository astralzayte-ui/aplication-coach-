// La carte digitale : une page faite pour le téléphone, avec l'identité de la carte imprimée (même gravure, mêmes lettres, mêmes couleurs).
// page web : telephone(carte) rend le HTML complet ; image : photographier(carte, fichier, navigateur) rend une capture de téléphone.
import { mkdtemp, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { POLICES } from './mises.mjs';
import { net } from './page.mjs';
import { gravure } from './puristes.mjs';

const ICI = path.dirname(fileURLToPath(import.meta.url));
const cle = (t, i) => `r${i}-${t.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '')}`.slice(0, 30);

const plat = (p, unique) => `<li><b>${net(p.nom)}</b>${unique ? '' : `<span>${net(p.prix)}${p.prix2 ? ` / ${net(p.prix2)}` : ''}</span>`}${p.detail ? `<small>${net(p.detail)}</small>` : ''}</li>`;

export function telephone({ nom, identite: id, rubriques, mention = '' }) {
  const c = id.couleurs;
  const [ft, fx] = [POLICES[id.titre], POLICES[id.texte]];
  const long = Math.max(...nom.split(/\s+/).map((m) => m.length));      // le mot le plus long doit tenir sur un petit écran
  return `<!DOCTYPE html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${net(nom)} : la carte</title>
<style>${ft.f}${fx.f}
:root{--fond:${c.fond};--encre:${c.encre};--accent:${c.accent};--doux:${c.doux}}*{box-sizing:border-box}html{scroll-behavior:smooth;scroll-padding-top:64px}
body{margin:0;background:var(--fond);color:var(--encre);font:16px/1.42 ${fx.nom},sans-serif;-webkit-text-size-adjust:100%}header{padding:34px 26px 22px;text-align:center}
header svg{display:block;margin:0 auto 18px;width:min(74vw,300px);height:122px}h1,h2{font:${ft.css};margin:0;overflow-wrap:break-word}
h1{font-size:${long > 13 ? 32 : nom.length > 18 ? 36 : 42}px;line-height:1.06${id.haut ? `;text-transform:uppercase;letter-spacing:${id.haut}em;font-size:${long > 10 ? 27 : 33}px` : ''}}header p{margin:12px 0 0;color:var(--doux);font-size:14px}
nav{position:sticky;top:0;z-index:1;display:flex;gap:24px;overflow-x:auto;padding:0 26px;background:var(--fond);border-block:1px solid color-mix(in srgb,var(--encre) 22%,transparent);scrollbar-width:none}nav a{flex:none;display:flex;align-items:center;min-height:48px;color:var(--accent);text-decoration:none;font-size:15px}
main{max-width:640px;margin:0 auto;padding:4px 26px 40px}section{padding-top:28px}h2{color:var(--accent);font-size:28px;line-height:1.15;margin-bottom:8px}h2 span{font:700 18px ${fx.nom},sans-serif;margin-left:.4em}
ul{list-style:none;margin:0;padding:0}li{display:grid;grid-template-columns:1fr auto;gap:2px 16px;padding:9px 0}li b{font-weight:600}li span{color:var(--accent);font-variant-numeric:tabular-nums}li small{grid-column:1/-1;color:var(--doux);font-size:14px;padding-right:44px}
footer{padding:0 26px 40px;text-align:center;color:var(--doux);font-size:12.500px}:focus-visible{outline:2px solid var(--accent);outline-offset:3px}@media(prefers-reduced-motion:reduce){html{scroll-behavior:auto}}</style></head>
<body><header>${gravure(id.gravure, c.trait ?? c.encre, c.fond)}<h1>${net(nom)}</h1>${id.sous_titre ? `<p>${net(id.sous_titre)}</p>` : ''}</header>
<nav aria-label="Rubriques">${rubriques.map((r, i) => `<a href="#${cle(r.nom, i)}">${net(r.nom)}</a>`).join('')}</nav>
<main>${rubriques.map((r, i) => `<section id="${cle(r.nom, i)}"><h2>${net(r.nom)}${r.prix_unique ? `<span>${net(r.prix_unique)}</span>` : ''}</h2><ul>${r.plats.map((p) => plat(p, r.prix_unique)).join('')}</ul></section>`).join('')}</main>
${mention ? `<footer>${net(mention)}</footer>` : ''}</body></html>`;
}

export async function photographier(carte, fichier, navigateur, ecran = { width: 390, height: 780 }) {
  const dossier = await mkdtemp(path.join(tmpdir(), 'tel-'));
  const onglet = await navigateur.newPage({ viewport: ecran, deviceScaleFactor: 2 });
  try {
    await symlink(path.join(ICI, 'polices'), path.join(dossier, 'polices'));
    await writeFile(path.join(dossier, 'tel.html'), telephone(carte));
    await onglet.goto(pathToFileURL(path.join(dossier, 'tel.html')).href);
    const manque = await onglet.evaluate(async () => { await Promise.all([...document.fonts].map((f) => f.load())); return [...document.fonts].filter((f) => f.status !== 'loaded').length || (document.documentElement.scrollWidth > innerWidth ? 'déborde' : 0); });
    if (manque) throw new Error(`carte digitale : ${manque === 'déborde' ? 'la page déborde en largeur' : 'polices non chargées'}`);
    await onglet.screenshot({ path: fichier });
  } finally {
    await onglet.close();
    await rm(dossier, { recursive: true, force: true });
  }
}
