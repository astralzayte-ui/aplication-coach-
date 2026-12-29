// Compose une scène à partir de motifs écrits en une ligne : « sapin 60 260 1.3 r=4 c=#2f5d4a|m e=2 ».
import { M, mele } from './base.mjs';
const famille = async (f) => { const avant = new Set(Object.keys(M)); await import(`./${f}.mjs`); for (const x of Object.keys(M)) if (!avant.has(x)) M[x].famille = f; };
for (const f of ['nature', 'batiments', 'animaux', 'table', 'objets']) await famille(f).catch((e) => { if (e.code !== 'ERR_MODULE_NOT_FOUND') throw e; });

export const PALETTE = { e: '#2b2a2e', b: '#fbf3e2', z: '#ffffff', v: '#5f8f4e', w: '#3a6344', h: '#a3c07a', m: '#8a5a3b', n: '#54362a', q: '#d0a878', r: '#c43a32', o: '#e4883c', j: '#f1bd4b', u: '#4f93b8', i: '#24506b', l: '#bfe0ea', g: '#bdb6aa', s: '#87827b', t: '#c9674a', p: '#efa79f', x: '#c43a32', y: '#24506b' };
const couleur = (c, k) => (c?.startsWith?.('#') ? c : k[c] ?? c);
export function motif(nom, k, o = {}) {
  const m = M[nom];
  if (!m) throw new Error(`motif inconnu : ${nom}`);
  const voulues = o.c ? o.c.split('|') : [];
  const [a, b, c, d] = [0, 1, 2, 3].map((i) => couleur(voulues[i] || m.couleurs[i], k));
  return m.dessin(a, b, c, d, k, o);
}
// Une ligne = nom x y échelle [réglages]. Échelle négative : retourné. « sx,sy » étire. Un texte qui commence par « < » passe tel quel.
export function ligne(texte, k) {
  if (texte.startsWith('<')) return texte.replace(/\$([a-z])\b/g, (_, c) => k[c]);
  const [nom, x, y, s = '1', ...reste] = texte.trim().split(/\s+/);
  const o = Object.fromEntries(reste.map((r) => { const i = r.indexOf('='); return i < 0 ? [r, '1'] : [r.slice(0, i), r.slice(i + 1)]; }));
  const [sx, sy = Math.abs(sx)] = s.split(',').map(Number);
  if ([x, y, sx, sy].some((v) => !Number.isFinite(Number(v)))) throw new Error(`ligne illisible : ${texte}`);
  return `<g transform="translate(${x} ${y})${o.r ? ` rotate(${o.r})` : ''} scale(${sx} ${sy})"${o.op ? ` opacity="${o.op}"` : ''}>${motif(nom, k, o)}</g>`;
}
export const palette = (plus = {}, teinte = null, dose = 0.1) => ({ ...(teinte ? Object.fromEntries(Object.entries(PALETTE).map(([q, v]) => [q, ['e', 'z'].includes(q) ? v : mele(v, teinte, dose)])) : PALETTE), ...plus });
