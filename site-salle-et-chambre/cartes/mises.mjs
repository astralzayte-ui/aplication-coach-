// Les mises en page sur mesure. Une identité = { mise, couleurs, titre, texte, dessin… } ; chaque mise rend { css, face(i) }.
// Page de 216 × 303 mm (3 mm de fond perdu de chaque côté) : tout est en millimètres depuis ce bord.
import { readFileSync } from 'node:fs';
import * as D from './dessins.mjs';

const P = (nom, fichier, poids = 400, plus = '') => `@font-face{font-family:"${nom}";src:url("polices/${fichier}.woff2") format("woff2");font-weight:${poids};${plus}}`;
export const POLICES = {
  dancing: { f: P('Dancing', 'dancing-700', 700), css: '700 1em Dancing,cursive' }, bungee: { f: P('Bungee', 'bungee'), css: '400 1em Bungee,sans-serif' },
  messiri: { f: P('Messiri', 'messiri-700', 700), css: '700 1em Messiri,sans-serif' }, lilita: { f: P('Lilita', 'lilita'), css: '400 1em Lilita,sans-serif' },
  dela: { f: P('Dela', 'dela') + P('Dela', 'dela-jp', 400, 'unicode-range:U+3000-30FF,U+4E00-9FFF'), css: '400 1em Dela,sans-serif' }, uncial: { f: P('Uncial', 'uncial'), css: '400 1em Uncial,serif' },
  fraunces: { f: P('Fraunces', 'fraunces-400') + P('Fraunces', 'fraunces-600', 600), css: '400 1em Fraunces,serif' }, ranchers: { f: P('Ranchers', 'ranchers'), css: '400 1em Ranchers,cursive' },
  playfair: { f: P('Playfair', 'playfair-800', 800) + P('Playfair', 'playfair-600i', 600, 'font-style:italic'), css: '800 1em Playfair,serif' }, poiret: { f: P('Poiret', 'poiret'), css: '400 1em Poiret,sans-serif' },
  nunito: { f: P('Nunito', 'nunito-400') + P('Nunito', 'nunito-700', 700), nom: 'Nunito' }, rubik: { f: P('Rubik', 'rubik-400') + P('Rubik', 'rubik-700', 700), nom: 'Rubik' },
  mulish: { f: P('Mulish', 'mulish-400') + P('Mulish', 'mulish-700', 700), nom: 'Mulish' }, zen: { f: P('Zen', 'zen-500') + P('Zen', 'zen-700', 700), nom: 'Zen' },
  lato: { f: P('Lato', 'lato-400') + P('Lato', 'lato-700', 700), nom: 'Lato' }, crimson: { f: P('Crimson', 'crimson-500') + P('Crimson', 'crimson-700', 700), nom: 'Crimson' },
  jost: { f: P('Jost', 'jost-400') + P('Jost', 'jost-600', 700), nom: 'Jost' }, barlow: { f: P('Barlow', 'barlow-500') + P('Barlow', 'barlow-700', 700), nom: 'Barlow' },
  dmsans: { f: P('DMSans', 'dmsans-400') + P('DMSans', 'dmsans-700', 700), nom: 'DMSans' }, bellota: { f: P('Bellota', 'bellota-400') + P('Bellota', 'bellota-700', 700), nom: 'Bellota' },
  cormorant: { f: P('Cormorant', 'cormorant', 600), css: '600 1em Cormorant,serif' }, italiana: { f: P('Italiana', 'italiana'), css: '400 1em Italiana,serif' }, marcellus: { f: P('Marcellus', 'marcellus'), css: '400 1em Marcellus,serif' }, dmserif: { f: P('DMSerif', 'dmserif'), css: '400 1em DMSerif,serif' },
};

const plein = (l, h, contenu, plus = '') => `<svg class="plein" viewBox="0 0 ${l} ${h}" preserveAspectRatio="none" ${plus}>${contenu}</svg>`;
const titre = (t, sous, i) => `<div class="titre"><h1>${t}</h1></div>${sous && !i ? `<p class="sous">${sous}</p>` : ''}`;

// Chaque mise : css + tete(i, t, sous) + fond(i). i = 0 recto, 1 verso.
export const mises = {
  // Un grand médaillon rond, des cercles d'eau : doux et personnel.
  medaillon: (c, d) => ({
    css: `body{background:${c.fond}}.tete{height:98mm}.titre{position:absolute;left:112mm;top:24mm;width:92mm;height:50mm;justify-content:center}h1{font-size:calc(64pt*var(--t));line-height:.92;color:var(--accent)}
      .sous{position:absolute;left:112mm;top:77mm;width:86mm;font-size:12.5pt;color:var(--doux)}
      .rond{position:absolute;border-radius:50%}.r1{left:-14mm;top:-22mm;width:128mm;height:128mm;background:var(--second);opacity:.35}.r2{left:4mm;top:-9mm;width:98mm;height:98mm;background:var(--accent)}.r3{right:-24mm;bottom:-28mm;width:84mm;height:84mm;background:var(--second);opacity:.28}.r4{right:-8mm;bottom:-36mm;width:66mm;height:66mm;background:var(--accent);opacity:.16}
      .boite{position:absolute;left:4mm;top:-39mm;width:98mm;height:128mm;border-radius:0 0 49mm 49mm;overflow:hidden}.boite svg{position:absolute;left:4mm;bottom:-7mm;width:96mm}
      h2{font-size:2.15em}.plat i{border:0}.prix{color:var(--accent)}main{margin-top:4mm}
      .verso .tete{height:44mm}.verso .titre{left:44mm;top:8mm;width:150mm;height:26mm}.verso h1{font-size:calc(44pt*var(--t))}.verso .r2{left:10mm;top:9mm;width:28mm;height:28mm}.verso .r1{left:-6mm;top:-14mm;width:60mm;height:60mm}.verso .boite{left:10mm;top:1mm;width:28mm;height:36mm;border-radius:0 0 14mm 14mm}.verso .boite svg{left:1mm;bottom:-2mm;width:28mm}`,
    fond: () => '<div class="rond r1"></div><div class="rond r2"></div><div class="rond r3"></div><div class="rond r4"></div>',
    tete: (i, t, s) => `<div class="boite">${d}</div>${titre(t, s, i)}`,
  }),
  // Pop, contours épais et ombres décalées : l'énergie des années 90.
  pop: (c, d) => {
    const formes = Array.from({ length: 46 }, (_, k) => { const x = (k * 47) % 216, y = (k * 83 + (k % 5) * 11) % 303, a = (k * 67) % 360, f = k % 5; const s = [`<path d="M-5 0l3-4 3 4 3-4 3 4"/>`, `<circle r="3.2"/>`, `<path d="M-4 3L0-4l4 7z"/>`, `<path d="M-4 0h8M0-4v8"/>`, `<path d="M-6 0q3-6 6 0t6 0"/>`][f]; return `<g transform="translate(${x} ${y}) rotate(${a})">${s}</g>`; }).join('');
    return {
      css: `body{background:${c.fond}}.plein{position:absolute;inset:0;width:100%;height:100%}.tete{height:97mm}
        .titre{position:absolute;left:14mm;top:12mm;width:100mm;height:60mm;justify-content:center;transform:rotate(-4deg)}h1{font-size:calc(66pt*var(--t));line-height:.9;color:var(--clair);text-shadow:.03em .03em 0 var(--second),.06em .06em 0 var(--second),.09em .09em 0 var(--tiers),.12em .12em 0 var(--tiers),.15em .15em 0 var(--encre),.18em .18em 0 var(--encre);-webkit-text-stroke:.05em var(--encre);paint-order:stroke fill}
        .sous{position:absolute;left:15mm;top:79mm;padding:1.6mm 5mm;background:var(--encre);color:var(--clair);border-radius:20mm;font-size:11.5pt;font-weight:700}
        .dessin svg{position:absolute;right:9mm;top:17mm;width:98mm;transform:rotate(7deg)}
        main{margin:0 12mm 0;padding:7mm 9mm 3mm;background:var(--clair);border:1.3mm solid var(--encre);border-radius:9mm;box-shadow:2.4mm 2.4mm 0 var(--encre)}
        h2{display:inline-block;font-size:1.25em;color:var(--clair);background:var(--encre);border-radius:.5em;padding:.32em .6em .28em;margin-bottom:.5em}.plat i{border-bottom-style:solid;opacity:.18}.prix{color:var(--second);-webkit-text-stroke:0}footer{padding-top:6mm;color:var(--encre)}
        .verso .tete{height:46mm}.verso .titre{top:11mm;width:120mm;height:26mm;transform:rotate(-2deg)}.verso h1{font-size:calc(40pt*var(--t))}.verso .dessin svg{width:52mm;top:6mm}`,
      fond: () => plein(216, 303, `<g fill="none" stroke="${c.encre}" stroke-width="1" stroke-linecap="round" stroke-linejoin="round" opacity=".28">${formes}</g>`),
      tete: (i, t, s) => `<div class="dessin">${d}</div>${titre(t, s, i)}`,
    };
  },
  // Une arche orientale ouverte dans un moucharabieh d'étoiles.
  arche: (c, d) => {
    const e = (x, y) => `<g transform="translate(${x} ${y})"><path d="M0-9L2.6-2.6 9 0 2.6 2.6 0 9-2.6 2.6-9 0-2.6-2.6z" fill="${c.fond}"/><path d="M0-9L2.6-2.6 9 0 2.6 2.6 0 9-2.6 2.6-9 0-2.6-2.6z" transform="rotate(45) scale(.62)" fill="none" stroke="${c.fond}" stroke-width=".9"/></g>`;
    const etoiles = Array.from({ length: 13 }, (_, k) => Array.from({ length: 18 }, (_, l) => e(k * 18, l * 18) + `<circle cx="${k * 18 + 9}" cy="${l * 18 + 9}" r="2" fill="none" stroke="${c.fond}" stroke-width=".7"/>`).join('')).join('');
    return {
      css: `body{background:${c.second}}.plein{position:absolute;inset:0;width:100%;height:100%}.tete{height:112mm}
        .dessin svg{position:absolute;left:50%;top:30mm;height:44mm;transform:translateX(-50%)}.titre{position:absolute;left:38mm;top:76mm;width:140mm;height:22mm;justify-content:center;text-align:center}h1{font-size:calc(46pt*var(--t));line-height:1;color:var(--encre)}
        .sous{position:absolute;left:20mm;right:20mm;top:98mm;text-align:center;font-size:11.5pt;letter-spacing:.06em;color:var(--doux)}
        main{margin:4mm 26mm 0}h2{text-align:center;font-size:1.75em;color:var(--accent);padding-bottom:.42em;background:linear-gradient(var(--second),var(--second)) center bottom/4.5em .1em no-repeat}.prix{color:var(--accent)}footer{padding:3mm 26mm 21mm;text-align:center}
        .verso .tete{height:58mm}.verso .dessin svg{top:22mm;height:15mm}.verso .titre{top:38mm;height:14mm}.verso h1{font-size:calc(28pt*var(--t))}`,
      fond: (i) => plein(216, 303, `<rect width="216" height="303" fill="${c.second}"/><g opacity=".55">${etoiles}</g><path d="${i ? 'M14 289V42C14 34 60 34 84 24c10-4 18-8 24-14 6 6 14 10 24 14 24 10 70 10 70 18v247z' : 'M14 289V86C14 52 52 50 78 34c14-8 24-14 30-24 6 10 16 16 30 24 26 16 64 18 64 52v203z'}" fill="${c.fond}" stroke="${c.encre}" stroke-width=".9"/><path d="${i ? 'M17.5 285.5V44C17.5 37 62 37 86 27c9-4 16-8 22-13 6 5 13 9 22 13 24 10 68.500 10 68.500 17v241.500z' : 'M17.500 285.500V87C17.500 55 54 53 80 37.500c13-8 22-13.500 28-22 6 8.500 15 14 28 22 26 15.500 62.500 17.500 62.500 49.500v198.500z'}" fill="none" stroke="${c.second}" stroke-width="1.1"/>`),
      tete: (i, t, s) => `<div class="dessin">${d}</div>${titre(t, s, i)}`,
    };
  },
  // Soleil levant, bande verticale et caractères géants : enseigne de ruelle.
  enseigne: (c, d, o) => ({
    css: `body{background:${c.fond}}.tete{height:118mm}.soleil{position:absolute;right:-18mm;top:-14mm;width:138mm;height:138mm;border-radius:50%;background:var(--accent)}
      .bande{position:absolute;left:0;top:0;bottom:0;width:25mm;background:var(--encre);color:var(--fond);writing-mode:vertical-rl;text-orientation:upright;font:var(--ft);font-size:39pt;letter-spacing:.12em;display:flex;align-items:center;justify-content:flex-start;padding-top:13mm}
      .vagues{position:absolute;left:0;bottom:0;width:25mm;height:80mm}
      .dessin svg{position:absolute;right:8mm;top:15mm;width:112mm}.titre{position:absolute;left:35mm;top:16mm;width:96mm;height:52mm;z-index:2}h1{font-size:calc(56pt*var(--t));line-height:1;color:var(--encre);-webkit-text-stroke:.16em var(--fond);paint-order:stroke fill}
      .sous{position:absolute;left:36mm;top:80mm;width:60mm;font-size:12.5pt;font-weight:700;line-height:1.35}
      main{margin:3mm 14mm 0 36mm}h2{font-size:1.4em;color:var(--fond);background:var(--accent);padding:.34em .6em .4em;margin-bottom:.5em}.plat i{border:0}footer{padding-left:36mm}
      .verso .tete{height:44mm}.verso .titre{top:14mm;width:120mm;height:18mm}.verso h1{font-size:calc(30pt*var(--t))}.verso .soleil{width:52mm;height:52mm;right:-6mm;top:-12mm}.verso .dessin svg{width:42mm;right:6mm;top:5mm}`,
    fond: () => `<div class="soleil"></div><div class="bande">${o.vertical ?? ''}</div><svg class="vagues" viewBox="0 0 250 800" preserveAspectRatio="xMidYMax slice">${Array.from({ length: 11 }, (_, l) => Array.from({ length: 4 }, (_, k) => { const x = k * 100 - (l % 2) * 50 + 25, y = 330 + l * 50; return `<g fill="${c.encre}" stroke="${c.fond}" stroke-width="6"><circle cx="${x}" cy="${y}" r="50"/><circle cx="${x}" cy="${y}" r="33"/><circle cx="${x}" cy="${y}" r="16"/></g>`; }).join('')).join('')}</svg>`,
    tete: (i, t, s) => `<div class="dessin">${d}</div>${titre(t, s, i)}`,
  }),
  // La montagne en grand, la neige devient la page.
  montagne: (c, d) => {
    const p = D.pins({ encre: c.encre }, 216, 120, 11);
    const scene = (i) => (i ? '' : `<rect width="216" height="122" fill="${c.ciel}"/><circle cx="66" cy="70" r="24" fill="${c.soleil}" opacity=".95"/>
      <path d="M0 92L26 62l14 13 26-34 22 26 16-14 30 36 24-30 20 22 38-30v90H0z" fill="${c.loin}"/><path d="M66 41l-14 18 8-2 5 5 6-7 7 4zM104 53l-8 7 6 1 4 5 5-5zM158 59l-12 15 7-2 6 5 5-5 7 3z" fill="#fff"/>
      <path d="M-4 112L38 72l18 16 36-46 30 38 18-14 36 34 44-22v50H-4z" fill="${c.pres}"/><path d="M92 42L74 65l9-3 8 8 8-10 10 6zM38 72L24 85l8-1 5 6 7-7 6 1zM140 66l-10 8 7 1 5 6 6-6 5-1z" fill="#fff"/>
      <g stroke="${c.encre}" stroke-width=".7" fill="none"><path d="M-2 50L218 82"/></g>${[[24, 53.8], [72, 60.8], [118, 67.5]].map(([x, y]) => `<g transform="translate(${x} ${y})"><path d="M0 0v5" stroke="${c.encre}" stroke-width=".8"/><rect x="-6" y="5" width="12" height="8.500" rx="2.200" fill="${c.accent}"/><rect x="-4.600" y="6.500" width="4" height="3.600" rx=".6" fill="#fff"/><rect x=".6" y="6.500" width="4" height="3.600" rx=".6" fill="#fff"/></g>`).join('')}
      ${p.rang(13, 112, 26, c.sapin2)}<path d="M0 108c40-14 74-2 112-4s70-14 104-4v32H0z" fill="#fff"/>${[[8, 122, 40], [22, 124, 28], [206, 116, 36]].map(([x, y, t]) => p.arbre(x, y, t, c.sapin)).join('')}<path d="M0 118c20-6 40 2 60 1v6H0zM180 114c14-6 26-2 36-2v8h-36z" fill="#fff"/>`);
    return {
      css: `body{background:#fff}.plein{position:absolute;left:0;top:0;width:216mm;height:122mm}.tete{height:122mm}.dessin svg{position:absolute;right:20mm;top:51mm;width:68mm}
        .titre{position:absolute;left:14mm;top:11mm;width:176mm;height:38mm;justify-content:center}h1{font-size:calc(66pt*var(--t));line-height:.95;color:#fff;-webkit-text-stroke:.1em var(--encre);paint-order:stroke fill}.sous{position:absolute;left:30mm;top:106mm;font-size:13pt;font-weight:700;color:var(--encre)}
        main{margin-top:2mm}h2{font-size:1.7em;border-bottom:.12em solid var(--accent);padding-bottom:.12em;color:var(--encre)}.prix{color:var(--accent)}
        .verso main{margin-top:10mm}.verso .tete{height:42mm;background:var(--encre)}.verso .titre{top:9mm;height:24mm}.verso h1{font-size:calc(36pt*var(--t))}.verso .dessin svg{width:32mm;top:6mm;right:14mm}`,
      fond: (i) => plein(216, 122, scene(i)),
      tete: (i, t, s) => `<div class="dessin">${d}</div>${titre(t, s, i)}`,
    };
  },
  // Encadré gravé, frise d'hermines : le papier d'une vieille maison bretonne.
  gravure: (c, d) => {
    const hermine = (x, y) => `<g transform="translate(${x} ${y})" fill="${c.fond}"><path d="M0-1.500C1.300 1.500 2 4 2.600 6.400 1.700 6 .9 5.800 0 7.400-.9 5.800-1.700 6-2.600 6.400-2 4-1.300 1.500 0-1.500z"/><circle cx="0" cy="-4.200" r="1"/><circle cx="-1.900" cy="-2.300" r="1"/><circle cx="1.900" cy="-2.300" r="1"/></g>`;
    const triskell = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})" fill="none" stroke="${c.tiers}" stroke-width="2.600" stroke-linecap="round">${[0, 120, 240].map((a) => `<path transform="rotate(${a})" d="M0 0C2-6 8-9 12-5s1 10-4 9-5-6-2-7"/>`).join('')}</g>`;
    return {
      css: `body{background:${c.fond}}.plein{position:absolute;inset:0;width:100%;height:100%}.tete{height:128mm}.titre{position:absolute;left:26mm;top:33mm;width:164mm;height:24mm;justify-content:center;text-align:center}h1{font-size:calc(44pt*var(--t));line-height:1;color:var(--encre)}
        .sous{position:absolute;left:0;right:0;top:58mm;text-align:center;font-size:13pt;font-style:normal;letter-spacing:.09em;color:var(--tiers)}.dessin svg{position:absolute;left:50mm;top:64mm;width:112mm}
        main{margin:3mm 22mm 0}h2{font-size:1.5em;color:var(--tiers)}.plat i{border-bottom-style:dotted}.plat b,.prix{font-size:1.16em}.plat small{font-size:1.02em}footer{padding:5mm 34mm 18mm;text-align:center}
        .verso .tete{height:52mm}.verso .titre{top:30mm;height:14mm}.verso h1{font-size:calc(26pt*var(--t))}.verso .dessin{display:none}`,
      fond: () => plein(216, 303, `<rect x="10" y="10" width="196" height="283" fill="none" stroke="${c.encre}" stroke-width="1.300"/><rect x="13" y="13" width="190" height="277" fill="none" stroke="${c.encre}" stroke-width=".4"/><rect x="13" y="13" width="190" height="14" fill="${c.encre}"/>${Array.from({ length: 19 }, (_, k) => hermine(18 + k * 10, 19)).join('')}${triskell(24, 279.5, 0.42)}${triskell(192, 279.5, 0.42)}`),
      tete: (i, t, s) => `<div class="dessin">${d}</div>${titre(t, s, i)}`,
    };
  },
  // Nuit de cave : un seul verre immense, une seule colonne de texte.
  cave: (c, d) => ({
    colonnes: 1,
    css: `body{background:${c.fond}}.halo{position:absolute;inset:0;background:radial-gradient(circle at 78% 36%,${c.halo} 0,${c.fond} 62%)}.dessin svg{position:absolute;right:-37mm;top:14mm;height:300mm}.tete{height:84mm}
      .titre{position:absolute;left:18mm;top:20mm;width:114mm;height:44mm;justify-content:center}h1{font-size:calc(58pt*var(--t));line-height:.98;letter-spacing:-.02em;color:var(--clair)}.sous{position:absolute;left:18.500mm;top:66mm;font-size:10.500pt;letter-spacing:.2em;text-transform:uppercase;color:var(--tiers)}
      main{margin:5mm 84mm 0 18mm}h2{font-size:1.6em;color:var(--tiers);display:flex;align-items:center;gap:.5em}h2::after{content:"";flex:1;border-top:.05em solid var(--tiers);opacity:.6}.plat i{border:0}.prix{color:var(--tiers)}footer{padding-left:18mm;padding-right:84mm}
      .verso .tete{height:46mm}.verso .titre{top:14mm;height:22mm}.verso h1{font-size:calc(32pt*var(--t))}`,
    fond: () => `<div class="halo"></div><div class="dessin">${d}</div>`,
    tete: (i, t, s) => titre(t, s, i),
  }),
  // Fête mexicaine : guirlande de papier découpé et parterre de fleurs.
  fiesta: (c, d) => ({
    css: `body{background:${c.fond}}.guirlande{position:absolute;left:0;top:0;width:216mm}.tete{height:118mm}.dessin svg{position:absolute;right:6mm;top:32mm;width:96mm}
      .titre{position:absolute;left:14mm;top:42mm;width:100mm;height:50mm;justify-content:center}h1{font-size:calc(118pt*var(--t));line-height:.86;color:var(--accent);text-shadow:.035em .035em 0 var(--tiers)}.sous{position:absolute;left:16mm;top:95mm;width:82mm;font-size:14pt;font-weight:700;color:var(--encre)}
      main{margin-top:2mm}h2{font-size:2.2em;color:var(--accent);padding-bottom:.28em;background:url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='24' height='8'><path d='M0 7L6 1l6 6 6-6 6 6' fill='none' stroke='${c.bleu}' stroke-width='2.4'/></svg>`)}") left bottom/1em .33em repeat-x;margin-bottom:.45em}.prix{color:var(--accent)}
      .bas{position:absolute;left:0;right:0;bottom:0;height:7mm;background:repeating-linear-gradient(90deg,var(--accent) 0 9mm,var(--tiers) 9mm 18mm,var(--bleu) 18mm 27mm,var(--vert) 27mm 36mm)}
      .verso .tete{height:66mm}.verso .titre{top:36mm;height:22mm;width:130mm}.verso h1{font-size:calc(44pt*var(--t))}.verso .dessin svg{width:42mm;top:31mm}`,
    fond: () => `<svg class="guirlande" viewBox="0 0 1000 200" aria-hidden="true">${D.papel(c)}</svg><div class="bas"></div>`,
    tete: (i, t, s) => `<div class="dessin">${d}</div>${titre(t, s, i)}`,
  }),
  // Le conte : la forêt en bas, et un chemin de cailloux blancs qui monte entre les deux colonnes.
  foret: (c) => {
    const k = { encre: c.encre, clair: c.clair, accent: c.tiers2, tiers: c.tiers }, p = D.pins(k, 216, 100, 5);
    const foret = (h) => `${p.rang(15, 74, 50, c.loin)}${p.rang(12, 84, 58, c.pres)}<path d="M0 78c40-8 80 2 110 0s70-10 106-2v30H0z" fill="${c.accent}"/><g transform="translate(94 60) scale(.24)">${D.maisonnette(k)}</g>${[[12, 98, 84], [36, 100, 62], [196, 98, 88], [170, 101, 60]].map(([x, y, t], i) => p.arbre(x, y, t, i % 2 ? c.sapin2 : c.sapin)).join('')}<g transform="translate(150 74) scale(.17)">${D.hibou(k)}</g>`;
    const cailloux = Array.from({ length: 19 }, (_, i) => `<ellipse cx="${108 + Math.sin(i * 1.15) * 3.6}" cy="${224 - i * 8.6}" rx="${2.5 - i * 0.055}" ry="${1.75 - i * 0.04}" transform="rotate(${(i * 37) % 40 - 20} ${108 + Math.sin(i * 1.15) * 3.6} ${224 - i * 8.6})" fill="#fff" stroke="${c.encre}" stroke-width=".45"/>`).join('');
    return {
      css: `body{background:${c.fond}}.plein{position:absolute;inset:0;width:100%;height:100%}.tete{height:62mm}.titre{position:absolute;left:18mm;top:15mm;width:180mm;height:30mm;justify-content:center;text-align:center}h1{font-size:calc(62pt*var(--t));line-height:.95;color:var(--accent)}h1 em{font-weight:600;color:var(--encre)}
        .sous{position:absolute;left:0;right:0;top:46mm;text-align:center;font-size:13pt;color:var(--encre)}main{margin:5mm 16mm 0}.corps{column-gap:20mm!important}h2{font-size:1.75em;color:var(--accent)}.plat i{border:0}.prix{color:var(--tiers2)}footer{height:86mm;padding:78mm 15mm 0;text-align:center;color:var(--clair)}
        .verso .tete{height:44mm}.verso .titre{top:11mm;height:22mm}.verso h1{font-size:calc(38pt*var(--t))}`,
      fond: () => plein(216, 303, `<g transform="translate(0 205)">${foret()}</g>${cailloux}`),
      tete: (i, t, s) => titre(t, s, i),
    };
  },
  // Quattro canti : une rosace de majolique à chacun des quatre coins.
  quatrecoins: (c) => {
    const f = (x, y, r) => `<g transform="translate(${x} ${y})">${D.rosace(c, r)}</g>`;
    return {
      css: `body{background:${c.fond}}.plein{position:absolute;inset:0;width:100%;height:100%}.tete{height:88mm}.titre{position:absolute;left:62mm;top:30mm;width:92mm;height:38mm;justify-content:center;text-align:center}h1{font-size:calc(46pt*var(--t));line-height:1;letter-spacing:.04em;color:var(--encre);-webkit-text-stroke:.022em var(--encre)}
        .sous{position:absolute;left:58mm;right:58mm;top:70mm;text-align:center;font-size:12pt;color:var(--brun)}main{margin:4mm 24mm 0}h2{text-align:center;font-size:2em;letter-spacing:.05em;color:var(--encre);-webkit-text-stroke:.02em var(--encre);padding-bottom:.35em;background:linear-gradient(var(--brun),var(--brun)) center bottom/3em .06em no-repeat}.prix{color:var(--accent)}.plat i{border-bottom-style:solid;opacity:.2}footer{height:47mm;padding:20mm 56mm 0;text-align:center}
        .verso .tete{height:64mm}.verso .titre{top:22mm;height:26mm}.verso h1{font-size:calc(32pt*var(--t))}`,
      fond: () => plein(216, 303, `<path d="M8 60V246M208 60V246M58 8H158M54 295H162" stroke="${c.tiers}" stroke-width="1.100"/><path d="M11 58V248M205 58V248M56 11H160M52 292H164" stroke="${c.encre}" stroke-width=".4"/>${f(0, 0, 57)}${f(216, 0, 57)}${f(0, 303, 48)}${f(216, 303, 48)}<g transform="translate(108 23)"><path d="M0-7.500L2.200-2.200 7.500 0 2.200 2.200 0 7.500-2.200 2.200-7.500 0-2.200-2.200z" fill="${c.accent}"/><path d="M0-7.500L2.200-2.200 7.500 0 2.200 2.200 0 7.500-2.200 2.200-7.500 0-2.200-2.200z" transform="rotate(45) scale(.6)" fill="${c.tiers}"/></g>`),
      tete: (i, t, s) => titre(t, s, i),
    };
  },
};

// Une gravure ancienne (domaine public) : les noirs prennent l'encre du restaurant, les blancs laissent voir le papier.
export const gravure = (nom, encre, papier) => readFileSync(new URL(`./gravures/${nom}.svg`, import.meta.url), 'utf8').replace(/^[\s\S]*?(?=<svg)/, '').replace(/<(metadata|sodipodi:namedview|title|desc)[\s\S]*?<\/\1>|<sodipodi:namedview[^>]*\/>|<!--[\s\S]*?-->/g, '')
  .replace(/#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}\b/g, (h) => { const v = h.length === 4 ? [...h.slice(1)].map((x) => x + x).join('') : h.slice(1); const l = [0, 2, 4].reduce((n, i) => n + parseInt(v.slice(i, i + 2), 16), 0) / 765; return l > 0.4 ? papier : encre; })
  .replace(/<svg[^>]*>/, (b) => { const v = b.match(/viewBox="([^"]+)"/)?.[1] ?? `0 0 ${parseFloat(b.match(/\swidth="([\d.]+)/)[1])} ${parseFloat(b.match(/\sheight="([\d.]+)/)[1])}`; return `<svg xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="${v}" fill="${encre}" aria-hidden="true">`; });

// Les mises puristes : une gravure, une belle lettre, une ou deux couleurs, et du blanc.
const pur = (plus) => `body{background:var(--fond)}main{margin:0 22mm}.corps{column-gap:15mm!important}.plat{grid-template-columns:1fr auto!important;padding:.36em 0!important}.plat i{display:none}.plat b{font-weight:500;font-size:1.06em}.prix{font-weight:500;color:var(--accent)}.plat small{font-size:.9em;padding-right:4em}h2{font-weight:inherit;color:var(--accent)}footer{color:var(--doux);font-size:7pt}${plus}`;
Object.assign(mises, {
  purCentre: (c, d) => ({
    css: pur(`.tete{height:104mm}.dessin svg{position:absolute;left:50%;top:15mm;height:43mm;transform:translateX(-50%)}.titre{position:absolute;left:28mm;top:63mm;width:160mm;height:20mm;justify-content:center;text-align:center}h1{font-size:calc(43pt*var(--t));line-height:1;letter-spacing:.03em;color:var(--encre)}
      .sous{position:absolute;left:0;right:0;top:86mm;text-align:center;font-size:8.500pt;letter-spacing:.24em;text-transform:uppercase;color:var(--doux)}h2{text-align:center;font-size:1.75em;margin-bottom:.55em}footer{text-align:center;padding:3mm 30mm 11mm}
      .verso .tete{height:44mm}.verso .dessin{display:none}.verso .titre{top:17mm;height:12mm}.verso h1{font-size:calc(24pt*var(--t))}`),
    tete: (i, t, s) => `<div class="dessin">${d}</div>${titre(t, s, i)}`,
  }),
  purCadre: (c, d) => ({
    css: pur(`.filet{position:absolute;inset:9mm;border:.35mm solid var(--encre)}.filet::after{content:"";position:absolute;inset:1.300mm;border:.12mm solid var(--encre)}.tete{height:104mm}.dessin svg{position:absolute;left:50%;top:58mm;height:40mm;transform:translateX(-50%)}.titre{position:absolute;left:28mm;top:24mm;width:160mm;height:20mm;justify-content:center;text-align:center}h1{font-size:calc(42pt*var(--t));line-height:1;color:var(--encre)}
      .sous{position:absolute;left:0;right:0;top:48mm;text-align:center;font-size:12pt;font-style:italic;color:var(--accent)}main{margin:4mm 25mm 0}h2{font-size:1.5em;padding-bottom:.25em;border-bottom:.05em solid currentColor;margin-bottom:.4em}footer{text-align:center;padding:4mm 30mm 15mm}
      .verso .tete{height:46mm}.verso .dessin{display:none}.verso .titre{top:20mm;height:12mm}.verso h1{font-size:calc(24pt*var(--t))}`),
    fond: () => '<div class="filet"></div>', tete: (i, t, s) => `<div class="dessin">${d}</div>${titre(t, s, i)}`,
  }),
  purGauche: (c, d) => ({
    css: pur(`.tete{height:88mm}.dessin svg{position:absolute;right:20mm;top:20mm;width:74mm;max-height:52mm}.titre{position:absolute;left:22mm;top:20mm;width:98mm;height:42mm;justify-content:flex-start}h1{font-size:calc(50pt*var(--t));line-height:.98;color:var(--encre)}
      .sous{position:absolute;left:22.500mm;top:68mm;font-size:9.500pt;letter-spacing:.04em;color:var(--doux)}main{border-top:.3mm solid var(--encre);padding-top:7mm}h2{font-size:1.45em;color:var(--accent);margin-bottom:.45em}footer{padding:3mm 22mm 11mm}
      .verso .tete{height:38mm}.verso .dessin{display:none}.verso .titre{top:16mm;height:14mm;width:170mm}.verso h1{font-size:calc(25pt*var(--t))}`),
    tete: (i, t, s) => `<div class="dessin">${d}</div>${titre(t, s, i)}`,
  }),
  purNuit: (c, d) => ({
    colonnes: 1,
    css: pur(`.tete{height:76mm}.dessin svg{position:absolute;right:20mm;bottom:24mm;height:168mm}.titre{position:absolute;left:22mm;top:21mm;width:172mm;height:24mm;justify-content:center}h1{font-size:calc(56pt*var(--t));line-height:1;color:var(--encre)}
      .sous{position:absolute;left:22.500mm;top:50mm;font-size:9pt;letter-spacing:.22em;text-transform:uppercase;color:var(--accent)}main{margin:0 104mm 0 22mm}h2{font-size:1.6em}footer{padding:3mm 22mm 11mm}
      .verso .tete{height:44mm}.verso .titre{top:14mm}`),
    fond: () => `<div class="dessin">${d}</div>`, tete: (i, t, s) => titre(t, s, i),
  }),
});

export const dessins = { licorne: D.licorne, cassette: D.cassette, cedre: D.cedre, ramen: D.ramen, ours: D.ours, axolotl: D.axolotl, verre: D.verre, galette: D.galette };

// Rend les polices, le style et le fabricant de faces d'une identité.
export function habiller(identite) {
  const { mise, couleurs: c, titre: ft, texte: fx, dessin } = identite;
  if (!mises[mise]) throw new Error(`mise en page inconnue : ${mise}`);
  if (!POLICES[ft]?.css || !POLICES[fx]?.nom) throw new Error(`police inconnue : ${ft} ou ${fx}`);
  const m = mises[mise](c, identite.gravure ? gravure(identite.gravure, c.trait ?? c.encre, c.fond) : dessin ? dessins[dessin]({ ...c, ...identite.couleurs_dessin }) : '', identite);
  return {
    ...m, polices: POLICES[ft].f + POLICES[fx].f,
    css: `:root{${Object.entries({ doux: c.encre, ...c }).map(([k, v]) => `--${k}:${v}`).join(';')};--ft:${POLICES[ft].css}}
      body{font-family:${POLICES[fx].nom},sans-serif;font-variant-ligatures:none}h1,h2{font:var(--ft);margin:0}h1{overflow-wrap:normal}h2{margin:0 0 .35em;line-height:1.05}.plat b,.prix{font-weight:700}.tete{position:relative}main{position:relative;z-index:1}footer{position:relative;z-index:1}.sous{line-height:1.25}
      ${m.css}`,
  };
}
