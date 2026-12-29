// Les mises en page puristes : une gravure ancienne, une belle lettre, une ou deux couleurs, et du blanc.
// Même contrat que mises.mjs : chaque mise rend { css, tete(i, titre, sous), fond(i) }. Page de 216 × 303 mm, fond perdu compris.
import { readFileSync } from 'node:fs';

const P = (nom, fichier, poids = 400) => `@font-face{font-family:"${nom}";src:url("polices/${fichier}.woff2") format("woff2");font-weight:${poids}}`;
const T = (cles, famille = 'serif') => Object.fromEntries(cles.split(' ').map((k) => [k, { f: P(`T-${k}`, k), css: `400 1em T-${k},${famille}` }]));
const X = (liste) => Object.fromEntries(liste.split(' ').map((x) => { const [k, a, b] = x.split(':'); return [`x-${k}`, { f: P(`X-${k}`, `${k}-${a}`) + P(`X-${k}`, `${k}-${b}`, 700), nom: `X-${k}` }]; }));
export const POLICES_PURES = {
  ...T('cormorant italiana marcellus dmserif cormorantsc garamond bodoni caslon forum marcellussc cinzel4 prata bellefair cardo fell fellsc oldstandard rufina playfair5 playfairsc didone baskerville goudy goudybl instrument young gloock vidaloka oranien upright lustria ovo belleza rosarivo respira matesc arapey caudex quattro unna gilda abril yeseva limelight zilla shippori zenantique kaisei hina amiri mirza philosopher aref cormoranti playfairi garamondi casloni felli'),
  ...T('tenor julius raleway montserrat questrial josefin4 outfit urbanist redhat barlowc spartan grotesk syne6 archivon oswald bebas federo reem', 'sans-serif'),
  ...T('pinyon greatvibes allura tangerine petitformal alexbrush italianno parisienne', 'cursive'),
  ...X('lora:400:600 garamond:400:600 sources:400:600 spectral:400:600 karla:400:700 alegreya:400:700 alegsans:400:700 raleway:400:600 montserrat:400:600 cardo:400:700 franklin:400:600'),
};

// Les noirs de la gravure prennent l'encre du restaurant, les blancs laissent voir le papier. « g » : un nom de gravures/, ou { fichier, boite }.
export function gravure(g, encre, papier) {
  const lue = readFileSync(typeof g === 'string' ? new URL(`./gravures/${g}.svg`, import.meta.url) : new URL(g.fichier, import.meta.url), 'utf8');
  return lue.replace(/^[\s\S]*?(?=<svg)/, '').replace(/<(metadata|sodipodi:namedview|title|desc|foreignObject|i:pgf)\b[\s\S]*?<\/\1\s*>|<sodipodi:namedview[^>]*\/>|<!--[\s\S]*?-->/g, '')
    .replace(/#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}\b|\b(black|white)\b(?=["';])/g, (h) => {
      if (h === 'black') return encre;
      if (h === 'white') return papier;
      const v = h.length === 4 ? [...h.slice(1)].map((x) => x + x).join('') : h.slice(1);
      return [0, 2, 4].reduce((n, i) => n + parseInt(v.slice(i, i + 2), 16), 0) / 765 > 0.4 ? papier : encre;
    })
    .replace(/<svg[^>]*>/, (b) => {
      const nombre = (n) => parseFloat(b.match(new RegExp(`\\s${n}=["']([\\d.]+)`))?.[1]);
      const v = g.boite?.join(' ') ?? b.match(/viewBox=["']([^"']+)["']/)?.[1] ?? `0 0 ${nombre('width')} ${nombre('height')}`;
      return `<svg xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="${v}" fill="${encre}" aria-hidden="true">`;
    });
}

const base = `body{background:var(--fond)}main{margin:0 22mm}.corps{column-gap:15mm!important}.plat{grid-template-columns:1fr auto!important;column-gap:.8em;padding:.36em 0!important}.deux .plat{grid-template-columns:1fr 2.6em 3.6em!important}
  .plat i{display:none}.plat b{font-weight:500;font-size:1.06em}.prix{font-weight:500;color:var(--accent)}.plat small{font-size:.9em;padding-right:4em}h2{font-weight:inherit;color:var(--accent);font-size:1.6em;margin-bottom:.45em}.tete{z-index:1}
  footer{color:var(--doux);font-size:7pt;padding:3mm 22mm 11mm}.dessin svg{position:absolute}.titre{position:absolute;justify-content:center}h1{line-height:1.04;color:var(--encre)}.sous{position:absolute;color:var(--doux)}.verso .dessin.une{display:none}.encadre{border-block:.3mm solid var(--trait)!important;padding:.9em 0!important;background:none!important;color:var(--encre)!important}.encadre h2{margin-bottom:.15em;text-align:left!important}.encadre strong{font-weight:500;color:var(--accent)}`;
const petit = `.sous{font-size:8.500pt;letter-spacing:.2em;text-transform:uppercase}`;
const centre = `.titre{left:24mm;width:168mm;text-align:center}.sous{left:20mm;right:20mm;text-align:center}footer{text-align:center}`;
// Le verso : le nom en petit, un filet, et tout de suite les plats.
const verso = (h = 40, y = 16, corps = 24) => `.verso .tete{height:${h}mm}.verso .titre{top:${y}mm;height:13mm}.verso h1{font-size:calc(${corps}pt*var(--t))}.verso h1 br{display:none}`;
const nom = (t, s, i) => `<div class="titre"><h1>${t}</h1></div>${s && !i ? `<p class="sous">${s}</p>` : ''}`;
// Le sous-titre suit le nom, quelle que soit la hauteur du nom.
const suivi = (t, s, i) => `<div class="titre"><h1>${t}</h1>${s && !i ? `<p class="sous">${s}</p>` : ''}</div>`;
const groupe = `.titre .sous{position:static;margin-top:3.500mm}`;
const une = (d) => `<div class="dessin une">${d}</div>`;

// Réglages propres à chaque restaurant : capitales, titres de rubriques, place des prix.
export const reglages = (id, pile) => [
  id.haut ? `h1{text-transform:uppercase;letter-spacing:${id.haut}em;padding-left:${id.haut}em}` : '',
  id.sections === 'petites' ? `h2{font-family:inherit;font:700 .92em/1.2 ${pile};letter-spacing:.2em;text-transform:uppercase;margin-bottom:.75em}` : '',
  id.sections === 'filet' ? 'h2{padding-bottom:.28em;border-bottom:.045em solid currentColor}' : '',
  id.prix === 'suite' ? '.plat:not(.deux *){display:block!important}.plat b{margin-right:.55em}.plat .prix{display:inline}.plat small{display:block;padding-right:1em}' : '',
  id.prix === 'centre' ? '.plat{display:block!important;text-align:center}.plat b{margin-right:.55em}.plat .prix{display:inline}.plat small{display:block;padding:0 1em}h2{text-align:center}' : '',
].join('');

export const puristes = {
  // La gravure en haut, au milieu, comme un cachet.
  purCentre: (c, d) => ({
    css: `${base}${petit}${centre}.tete{height:103mm}.dessin svg{left:63mm;top:15mm;width:90mm;height:44mm}.titre{top:63mm;height:20mm}h1{font-size:calc(44pt*var(--t))}.sous{top:86mm}h2{text-align:center}${verso()}`,
    tete: (i, t, s) => `${une(d)}${nom(t, s, i)}`,
  }),
  // Un double filet autour de la feuille, le nom d'abord.
  purCadre: (c, d) => ({
    css: `${base}${centre}.filet{position:absolute;inset:9mm;border:.35mm solid var(--trait)}.filet::after{content:"";position:absolute;inset:1.300mm;border:.12mm solid var(--trait)}.tete{height:106mm}.dessin svg{left:58mm;top:57mm;width:100mm;height:42mm}.titre{top:21mm;height:22mm}h1{font-size:calc(43pt*var(--t))}
      .sous{top:46mm;font-size:11pt;color:var(--accent)}main{margin:3mm 25mm 0}footer{padding:4mm 30mm 15mm}${verso(46, 19)}`,
    fond: () => '<div class="filet"></div>', tete: (i, t, s) => `${une(d)}${nom(t, s, i)}`,
  }),
  // Le nom à gauche, la gravure à droite, un filet dessous.
  purGauche: (c, d) => ({
    css: `${base}.tete{height:88mm}.dessin svg{right:20mm;top:18mm;width:74mm;height:56mm}.titre{left:22mm;top:19mm;width:96mm;height:56mm}h1{font-size:calc(50pt*var(--t));line-height:.99}${groupe}.sous{font-size:10pt;letter-spacing:.03em}
      main{border-top:.3mm solid var(--trait);padding-top:7mm}${verso(38)}.verso .titre{width:170mm}`,
    tete: (i, t, s) => `${une(d)}${suivi(t, s, i)}`,
  }),
  // Une seule colonne, une grande gravure debout à côté.
  purDebout: (c, d) => ({
    colonnes: 1,
    css: `${base}${petit}.tete{height:74mm}.dessin svg{right:17mm;bottom:24mm;width:76mm;height:172mm}.titre{left:22mm;top:20mm;width:172mm;height:25mm}h1{font-size:calc(56pt*var(--t))}.sous{left:22.500mm;top:50mm;color:var(--accent)}main{margin:0 102mm 0 22mm}.plat small{padding-right:2em}${verso(44)}`,
    fond: () => `<div class="dessin">${d}</div>`, tete: (i, t, s) => nom(t, s, i),
  }),
  // Un bandeau de couleur en haut, la gravure en réserve dedans.
  purBandeau: (c, d, id) => ({
    css: `${base}.bande{position:absolute;left:0;right:0;top:0;height:82mm;background:var(--accent)}.verso .bande{height:33mm}.tete{height:93mm}.dessin svg{${id.miroir ? 'left' : 'right'}:22mm;top:15mm;width:70mm;height:55mm}.titre{${id.miroir ? 'right' : 'left'}:22mm;top:15mm;width:96mm;height:55mm${id.miroir ? ';text-align:right' : ''}}
      h1{font-size:calc(46pt*var(--t));line-height:1;color:var(--fond)}${groupe}.sous{font-size:10pt;color:var(--fond)}${verso(43, 12, 23)}.verso .titre{width:172mm}`,
    fond: () => '<div class="bande"></div>', tete: (i, t, s) => `${une(d)}${suivi(t, s, i)}`,
  }),
  // La gravure immense et très pâle derrière les plats.
  purFond: (c, d) => ({
    css: `${base}${petit}${centre}.dessin svg{left:18mm;top:84mm;width:180mm;height:196mm;opacity:.09}.tete{height:74mm}.titre{top:19mm;height:25mm}h1{font-size:calc(52pt*var(--t))}.sous{top:51mm;left:50mm;right:50mm;padding:2.200mm 0;border-block:.25mm solid var(--trait)}h2{text-align:center}${verso()}`,
    fond: () => `<div class="dessin">${d}</div>`, tete: (i, t, s) => nom(t, s, i),
  }),
  // Le nom en haut, les plats, et la gravure qui ferme la page.
  purPied: (c, d) => ({
    css: `${base}${centre}.tete{height:66mm}.titre{top:20mm;height:22mm}h1{font-size:calc(48pt*var(--t))}.sous{top:46mm;font-size:11pt;color:var(--accent)}.dessin svg{left:58mm;bottom:20mm;width:100mm;height:47mm}.face:not(.verso) main{margin-bottom:52mm}.dessin.une{position:absolute;inset:0}${verso()}`,
    fond: (i) => (i ? '' : une(d)), tete: (i, t, s) => nom(t, s, i),
  }),
  // La gravure dans un médaillon à double filet.
  purMedaille: (c, d) => ({
    css: `${base}${petit}${centre}.tete{height:106mm}.rond{position:absolute;left:81mm;top:12mm;width:54mm;height:54mm;border:.35mm solid var(--trait);border-radius:50%}.rond::after{content:"";position:absolute;inset:1.300mm;border:.12mm solid var(--trait);border-radius:50%}.verso .rond{display:none}.dessin svg{left:90mm;top:21mm;width:36mm;height:36mm}
      .titre{top:69mm;height:19mm}h1{font-size:calc(42pt*var(--t))}.sous{top:91mm}${verso()}`,
    tete: (i, t, s) => `<div class="rond"></div>${une(d)}${nom(t, s, i)}`,
  }),
  // La gravure dans l'axe, entre les deux colonnes.
  purAxe: (c, d) => ({
    css: `${base}${petit}${centre}.tete{height:70mm}.titre{top:18mm;height:26mm}h1{font-size:calc(54pt*var(--t))}.sous{top:49mm}.face:not(.verso) .corps{column-gap:44mm!important}.face:not(.verso) main{margin:0 18mm}.dessin svg{left:90mm;top:76mm;width:36mm;height:150mm}.dessin.une{position:absolute;inset:0}${verso()}`,
    fond: (i) => (i ? '' : une(d)), tete: (i, t, s) => nom(t, s, i),
  }),
  // Une marge teintée à gauche, qui porte le nom et la gravure.
  purMarge: (c, d) => ({
    colonnes: 1,
    css: `${base}.marge{position:absolute;left:0;top:0;bottom:0;width:78mm;background:var(--teinte)}.tete{height:22mm}.titre{left:14mm;top:24mm;width:55mm;height:96mm;justify-content:flex-start}h1{font-size:calc(38pt*var(--t));line-height:1.03}${groupe}.titre .sous{margin-top:5mm}.sous{font-size:10pt;line-height:1.4}.dessin svg{left:13mm;bottom:24mm;width:54mm;height:122mm}
      main{margin:0 22mm 0 94mm}footer{padding:3mm 22mm 11mm 94mm}.verso .titre{height:96mm}.verso h1{font-size:calc(30pt*var(--t))}`,
    fond: () => `<div class="marge"></div><div class="dessin">${d}</div>`, tete: (i, t, s) => suivi(t, s, i),
  }),
  // Le nom sur toute la largeur, la gravure en petit sous le nom.
  purGrand: (c, d) => ({
    css: `${base}.tete{height:98mm}.titre{left:20mm;top:16mm;width:176mm;height:36mm;justify-content:flex-start}h1{font-size:calc(88pt*var(--t));line-height:.98}.sous{left:22mm;top:58mm;width:88mm;font-size:12pt;line-height:1.35}.dessin svg{right:21mm;top:54mm;width:70mm;height:37mm}main{border-top:.3mm solid var(--trait);padding-top:6mm}${verso(40)}`,
    tete: (i, t, s) => `${une(d)}${nom(t, s, i)}`,
  }),
  // La gravure et le nom côte à côte, séparés par un filet debout.
  purLigne: (c, d, id) => ({
    css: `${base}.tete{height:80mm}.dessin svg{${id.miroir ? 'right' : 'left'}:22mm;top:17mm;width:54mm;height:48mm}.debout{position:absolute;${id.miroir ? 'right' : 'left'}:82mm;top:19mm;height:44mm;border-left:.3mm solid var(--trait)}.verso .debout{display:none}.titre{${id.miroir ? 'left:22mm' : 'left:89mm'};top:19mm;width:105mm;height:44mm}h1{font-size:calc(44pt*var(--t));line-height:1.02}
      ${groupe}.sous{font-size:10.500pt;color:var(--accent)}${verso(40)}.verso .titre{left:22mm;width:172mm}`,
    tete: (i, t, s) => `${une(d)}<div class="debout"></div>${suivi(t, s, i)}`,
  }),
  // Une gravure large comme un paysage, le nom dessous.
  purLarge: (c, d) => ({
    css: `${base}${petit}${centre}.tete{height:112mm}.dessin svg{left:34mm;top:13mm;width:148mm;height:58mm}.titre{top:74mm;height:19mm}h1{font-size:calc(42pt*var(--t))}.sous{top:96mm}h2{text-align:center}${verso()}`,
    tete: (i, t, s) => `${une(d)}${nom(t, s, i)}`,
  }),
  // Un cadre aux coins coupés, esprit grande brasserie.
  purCoins: (c, d) => ({
    css: `${base}${petit}${centre}.tete{height:104mm}.dessin svg{left:63mm;top:21mm;width:90mm;height:38mm}.titre{top:62mm;height:20mm}h1{font-size:calc(42pt*var(--t))}.sous{top:85mm;color:var(--accent)}main{margin:0 27mm}footer{padding:3mm 34mm 17mm}.coins{position:absolute;inset:0;width:100%;height:100%}h2{text-align:center}${verso(46, 20)}`,
    fond: () => { const cadre = (e, w) => `<path d="M${e + 9} ${e}H${207 - e}q0 9 9 9V${294 - e}q-9 0-9 9H${e + 9}q0-9-9-9V${e + 9}q9 0 9-9z" fill="none" stroke="${c.trait ?? c.encre}" stroke-width="${w}"/>`; return `<svg class="coins" viewBox="0 0 216 303">${cadre(10, 0.45)}<g transform="translate(108 151.5) scale(.972 .98) translate(-108 -151.5)">${cadre(10, 0.16)}</g></svg>`; },
    tete: (i, t, s) => `${une(d)}${nom(t, s, i)}`,
  }),
};
