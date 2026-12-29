// Usage : node motifs/voir.mjs <image.png> [fichier …]     toutes les images d'une famille sur une planche, pour les contrôler à l'œil.
import { createRequire } from 'node:module';
import { M } from './base.mjs';
import { motif, PALETTE } from './scene.mjs';
const [, , sortie, ...noms] = process.argv;
const avant = new Set(Object.keys(M)); // tout est chargé par scene.mjs
const veut = noms.length ? noms.flatMap((x) => (M[x] ? [x] : [...avant].filter((y) => M[y].famille === x))) : [...avant];
const { chromium } = createRequire(import.meta.url)('playwright');
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1500, height: 900 } });
await p.setContent(`<body style="margin:0;background:#e9e2d4;font:11px sans-serif;display:grid;grid-template-columns:repeat(10,1fr)">${veut.map((x) => `<div style="text-align:center"><svg viewBox="-75 -115 150 150" width="148" height="148"><g stroke="${PALETTE.e}" stroke-width="${process.env.TRAIT ?? 0}" stroke-linejoin="round">${motif(x, PALETTE, {})}</g></svg><div>${x}</div></div>`).join('')}</body>`);
await p.screenshot({ path: sortie, fullPage: true }); await b.close(); console.log(veut.length, 'motifs');
