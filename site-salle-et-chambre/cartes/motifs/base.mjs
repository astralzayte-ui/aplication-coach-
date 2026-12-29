// Le vocabulaire commun des motifs. Un motif est dessiné autour de 0,0 ; ce qui tient debout a ses pieds à y = 0 et fait environ 100 de haut.
// Il reçoit ses couleurs (a, b, c, d) puis la palette k et ses réglages o. Le contour est posé par la scène, pas par le motif.
export const M = {};
export const def = (nom, couleurs, dessin) => { M[nom] = { couleurs, dessin }; };
const x = (v) => (v ? ` ${v}` : '');
export const C = (cx, cy, r, f, p) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${f}"${x(p)}/>`;
export const E = (cx, cy, rx, ry, f, p) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${f}"${x(p)}/>`;
export const R = (a, b, l, h, f, rx = 0, p) => `<rect x="${a}" y="${b}" width="${l}" height="${h}" rx="${rx}" fill="${f}"${x(p)}/>`;
export const P = (d, f, p) => `<path d="${d}" fill="${f}"${x(p)}/>`;
export const L = (d, c, w = 2, p) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${x(p)}/>`;
export const G = (t, s) => `<g transform="${t}">${s}</g>`;
export const n = (q, f) => Array.from({ length: q }, (_, i) => f(i)).join('');
export const tour = (q, f, d = 0) => n(q, (i) => G(`rotate(${d + (i * 360) / q})`, f(i)));
export const N = 'stroke="none"';
export const op = (v) => `opacity="${v}"`;
// Une même suite de nombres « au hasard » pour un même grain : la carte ne change pas d'une fabrication à l'autre.
export const hasard = (g = 1) => { let s = g * 9301 + 49297; return () => (s = (s * 9301 + 49297) % 233280) / 233280; };
const hex = (h) => { const v = h.length === 4 ? [...h.slice(1)].map((q) => q + q).join('') : h.slice(1, 7); return [0, 2, 4].map((i) => parseInt(v.slice(i, i + 2), 16)); };
export const mele = (a, b, t) => { const p = hex(a), q = hex(b); return `#${p.map((v, i) => Math.round(v + (q[i] - v) * t).toString(16).padStart(2, '0')).join('')}`; };
export const lumiere = (h) => { const [r, v, b] = hex(h).map((q) => { const s = q / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * v + 0.0722 * b; };
export const contraste = (a, b) => { const [p, q] = [lumiere(a), lumiere(b)].sort((m, o) => o - m); return (p + 0.05) / (q + 0.05); };
export const fonce = (c, t = 0.25) => mele(c, '#14100e', t);
export const clair = (c, t = 0.3) => mele(c, '#ffffff', t);
