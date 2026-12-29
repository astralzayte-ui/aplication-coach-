// Nos dessins, en vectoriel et recolorables : chaque fonction reçoit les couleurs du restaurant.
// c = { fond, encre, accent, second, tiers, clair } (couleurs CSS)
const svg = (l, h, contenu, plus = '') => `<svg viewBox="0 0 ${l} ${h}" ${plus} aria-hidden="true">${contenu}</svg>`;
const tour = (n, f) => Array.from({ length: n }, (_, i) => f(i, (i * 360) / n)).join('');

export const pizza = (x, y, r, c = {}) => `<g transform="translate(${x} ${y}) scale(${r / 100})">
  <circle r="100" fill="${c.croute ?? '#c97b2d'}"/><circle r="93" fill="${c.croute2 ?? '#e59a43'}"/><path d="M80-34a86 86 0 0 1 6 34 86 86 0 0 1-172 0c0 60 40 96 88 96s90-40 90-96a90 90 0 0 0-12-34z" fill="#b5651f" opacity=".35"/>
  <circle r="82" fill="${c.sauce ?? '#d8371f'}"/><circle r="76" fill="${c.fromage ?? '#ffd45c'}"/>
  <path d="M-52-34c14-12 30-4 28 10s-22 20-32 12-8-14 4-22zM18 26c16-8 34 0 32 14s-26 20-38 12-10-18 6-26zM30-56c10-6 22 0 20 10s-18 12-24 6-4-12 4-16z" fill="#ffe693"/>
  ${[[-30, -44], [28, -30], [-46, 12], [2, 4], [48, 14], [-10, 50]].map(([a, b]) => `<circle cx="${a}" cy="${b}" r="15" fill="#c3321c"/><circle cx="${a - 2}" cy="${b - 2}" r="12" fill="#dd4a2c"/><circle cx="${a + 4}" cy="${b + 3}" r="2" fill="#8f2110"/><circle cx="${a - 6}" cy="${b - 5}" r="2" fill="#8f2110"/>`).join('')}
  ${[[-8, -22, 20], [24, -4, 80], [-26, 32, -30], [30, 46, 10], [-60, -10, 60]].map(([a, b, d]) => `<path transform="translate(${a} ${b}) rotate(${d})" d="M-10 0C-5-9 5-9 10 0 5 7-5 7-10 0z" fill="#2f8a4e"/>`).join('')}
  <g stroke="${c.trait ?? '#a4551a'}" stroke-width="3" opacity=".75">${tour(4, (i) => `<path d="M0-98V98" transform="rotate(${i * 45 + 12})"/>`)}</g></g>`;

// Une cassette audio dont les bobines sont deux pizzas.
export const cassette = (c) => svg(640, 430, `
  <rect x="22" y="26" width="600" height="388" rx="34" fill="${c.encre}"/>
  <rect x="8" y="10" width="600" height="388" rx="34" fill="${c.tiers}" stroke="${c.encre}" stroke-width="10"/>
  <path d="M8 60h600M8 76h600" stroke="${c.encre}" stroke-width="0"/>
  <rect x="44" y="44" width="528" height="262" rx="18" fill="${c.clair}" stroke="${c.encre}" stroke-width="8"/>
  <path d="M48 96h520v30H48z" fill="${c.second}"/><path d="M48 126h520v20H48z" fill="${c.accent}"/><path d="M48 146h520v14H48z" fill="${c.encre}"/>
  <path d="M48 278h520v24a10 10 0 0 1-10 0H58a10 10 0 0 1-10 0z" fill="${c.second}"/>
  <rect x="112" y="118" width="392" height="150" rx="75" fill="${c.encre}"/>
  <path d="M240 150h136v86H240z" fill="${c.clair}" opacity=".92"/><path d="M262 236a90 90 0 0 0 0-86h-22v86zM366 236a70 70 0 0 1 0-86h10v86z" fill="#5b2c12"/>
  ${pizza(188, 193, 62)}${pizza(428, 193, 62)}
  <g fill="${c.clair}">${[188, 428].map((x) => `<g transform="translate(${x} 193)"><circle r="17" fill="${c.encre}"/>${tour(6, (_, a) => `<rect x="-3.5" y="-15" width="7" height="8" transform="rotate(${a})"/>`)}<circle r="6"/></g>`).join('')}</g>
  <path d="M150 394l22-62h272l22 62z" fill="${c.accent}" stroke="${c.encre}" stroke-width="8" stroke-linejoin="round"/>
  <g fill="${c.encre}"><circle cx="212" cy="366" r="11"/><circle cx="404" cy="366" r="11"/><rect x="262" y="355" width="22" height="22" rx="4"/><rect x="332" y="355" width="22" height="22" rx="4"/></g>
  ${[[32, 34], [584, 34], [32, 374], [584, 374]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="9" fill="${c.encre}"/><path d="M${x - 5} ${y - 5}l10 10" stroke="${c.tiers}" stroke-width="3"/>`).join('')}
  <path d="M70 62h190" stroke="${c.encre}" stroke-width="5" stroke-linecap="round"/><path d="M70 78h120" stroke="${c.encre}" stroke-width="5" stroke-linecap="round" opacity=".4"/>
  <circle cx="536" cy="70" r="15" fill="${c.accent}" stroke="${c.encre}" stroke-width="5"/>`);

export const licorne = (c) => svg(420, 440, `
  <path d="M212 96C150 40 60 62 34 134c-18 50 6 84-30 128 40-4 62-30 70-64 0 46-22 74-44 100 38 0 66-24 78-60 0 50-14 84-34 112 34-6 58-32 68-66l44-120z" fill="${c.second}"/>
  <path d="M206 88C150 60 96 84 76 138c-14 40-4 70-26 106 30-14 44-38 50-66 6 40-6 74-22 104 30-14 48-42 54-74 8 38 0 76-10 104 26-18 40-46 42-78z" fill="${c.accent}"/>
  <path d="M210 88c26 2 50 18 70 44 20 28 46 56 76 78 18 13 22 34 10 50-9 13-27 18-41 11-12 8-28 3-40-8-17-1-32 2-42 11-8 34 8 88 40 150l6 16H88c-6-96 14-206 62-280 16-26 38-70 60-72z" fill="${c.clair}"/>
  <path d="M243 274c-26-6-46-26-54-52 2 60 6 130 34 218h66l-6-16c-32-62-48-116-40-150z" fill="${c.second}" opacity=".45"/>
  <path d="M190 104c-10-26-4-54 16-78 18 22 24 50 14 74z" fill="${c.clair}"/><path d="M202 92c-6-18-3-34 5-48 9 15 11 32 6 46z" fill="${c.accent}"/>
  <path d="M238 104L364-8 262 124z" fill="${c.tiers}"/><g stroke="${c.encre}" stroke-width="3.5" stroke-linecap="round" opacity=".55"><path d="M250 94l17 22M272 74l13 18M295 54l9 13M317 34l6 8"/></g>
  <path d="M216 92c22 8 34 26 32 50-14-14-30-18-48-14 4 26-10 46-34 58 4-26-4-42-18-54 14-26 40-46 68-40z" fill="${c.second}"/>
  <path d="M212 96c12 8 18 20 16 34-16-6-32-4-46 6 2 16-4 28-14 36 0-34 14-62 44-76z" fill="${c.accent}"/>
  <path d="M262 172c12-10 28-8 34 4-10 8-26 8-34-4z" fill="${c.encre}"/><circle cx="279" cy="172" r="3.4" fill="${c.clair}"/><path d="M256 166c12-14 32-14 44 2" fill="none" stroke="${c.encre}" stroke-width="4" stroke-linecap="round"/>
  <path d="M350 226c6 2 9 8 6 14-6 0-11-6-6-14z" fill="${c.encre}"/><path d="M324 270c-2-10 4-18 16-20" fill="none" stroke="${c.encre}" stroke-width="4" stroke-linecap="round"/>
  <path d="M232 238c18 10 36 8 48-4" fill="none" stroke="${c.second}" stroke-width="5" stroke-linecap="round"/>
  <path d="M112 300c22 40 26 90 18 140M150 262c16 50 20 110 16 178" fill="none" stroke="${c.accent}" stroke-width="7" stroke-linecap="round" opacity=".55"/>`);

// Cèdre du Liban : larges étages plats, séparés, posés sur un tronc court.
export const cedre = (c) => {
  const etage = (x, y, l, h, i) => {
    const n = Math.max(3, Math.round(l / 26)), pas = (2 * l) / n;
    let d = `M${x - l} ${y}C${x - l * 0.86} ${y - h * 0.75} ${x - l * 0.4} ${y - h} ${x} ${y - h}S${x + l * 0.86} ${y - h * 0.75} ${x + l} ${y}`;
    for (let k = 0; k < n; k++) d += `q${-pas * 0.5} ${10 + (k % 2) * 6} ${-pas} 0`;
    return `<path d="${d}z" fill="${i % 2 ? c.accent : c.second}"/><path d="M${x - l * 0.72} ${y - 6}C${x - l * 0.4} ${y - h * 0.6} ${x + l * 0.4} ${y - h * 0.6} ${x + l * 0.72} ${y - 6}" fill="none" stroke="${c.clair}" stroke-width="3" opacity=".45"/>`;
  };
  return svg(640, 470, `
    <path d="M296 462c14-70 14-150 8-250l-70-64 10-12 60 42-4-120h40l-4 122 62-44 10 12-72 66c-6 98-6 178 10 248 12 6 34 6 50 8H246c16-2 38-2 50-8z" fill="${c.encre}"/>
    <path d="M150 316l150 44M490 300l-150 56M210 232l94 50M430 226l-90 52" stroke="${c.encre}" stroke-width="11" stroke-linecap="round"/>
    ${[[176, 330, 168, 40], [470, 316, 162, 40], [320, 268, 236, 46], [214, 206, 142, 38], [432, 198, 138, 38], [320, 148, 166, 42], [320, 92, 104, 36], [320, 48, 54, 30]].map((e, i) => etage(...e, i)).join('')}`);
};

export const ramen = (c) => svg(620, 560, `
  <g fill="none" stroke="${c.clair}" stroke-width="9" stroke-linecap="round" opacity=".9"><path d="M150 120c-26-28 22-44 0-76M206 96c-26-28 22-44 0-76M96 146c-22-24 18-38 0-64"/></g>
  <path d="M40 262h540c0 128-66 214-150 250H190C106 476 40 390 40 262z" fill="${c.encre}"/>
  <path d="M58 290h504c-10 98-64 168-134 200H192C122 458 68 388 58 290z" fill="${c.clair}"/>
  <clipPath id="bol"><path d="M62 330h496c-14 76-62 132-130 160H192C124 462 76 406 62 330z"/></clipPath>
  <g clip-path="url(#bol)" fill="none" stroke="${c.accent}" stroke-width="6">${Array.from({ length: 5 }, (_, l) => Array.from({ length: 12 }, (_, k) => { const x = 40 + k * 52 + (l % 2) * 26, y = 362 + l * 34; return `<g fill="${c.clair}"><circle cx="${x}" cy="${y}" r="27"/><circle cx="${x}" cy="${y}" r="16"/><circle cx="${x}" cy="${y}" r="5" fill="${c.accent}"/></g>`; }).join('')).join('')}</g>
  <path d="M206 512h208l-10 34H216z" fill="${c.encre}"/>
  <ellipse cx="310" cy="262" rx="270" ry="66" fill="${c.encre}"/><ellipse cx="310" cy="260" rx="250" ry="54" fill="${c.second}"/>
  <path d="M432 212l-26-140 92-14 22 150z" fill="#1d2b24"/><path d="M418 74l24 136M444 70l24 138M470 66l24 138" stroke="#3a5246" stroke-width="4"/>
  <g fill="none" stroke="#ffe9a8" stroke-width="10" stroke-linecap="round"><path d="M106 262c40-34 90 26 140-4s86 22 130-2 90 18 132-2"/><path d="M130 282c46-30 84 20 130-4s84 20 126 0 60 8 96 0"/><path d="M130 242c40-22 74 14 116-6s70 16 110-4"/></g>
  <g><ellipse cx="196" cy="236" rx="62" ry="42" fill="#fff"/><ellipse cx="196" cy="236" rx="62" ry="42" fill="none" stroke="#c98a4a" stroke-width="7"/><ellipse cx="200" cy="238" rx="30" ry="22" fill="#f59a23"/><ellipse cx="194" cy="231" rx="11" ry="7" fill="#ffd07a"/></g>
  <g><ellipse cx="318" cy="228" rx="58" ry="38" fill="#b86a45"/><ellipse cx="318" cy="225" rx="50" ry="31" fill="#e6a07c"/><path d="M286 226c12-20 34-12 34 2s26 14 34-4M300 240c10 6 24 4 34-2" fill="none" stroke="#fbe3d2" stroke-width="7" stroke-linecap="round"/></g>
  <g transform="translate(406 252)"><path d="M0-34l10 8 12-4 5 12 13 2-2 13 9 9-9 8 2 12-13 2-6 11-12-5-10 8-10-8-12 5-6-11-13-2 2-12-9-8 9-9-2-13 13-2 5-12 12 4z" fill="#fff" stroke="#e2d6c8" stroke-width="2"/><path d="M-14 6c-6-16 14-26 24-14s-6 26-16 18 4-16 8-8" fill="none" stroke="#ec6f8e" stroke-width="6" stroke-linecap="round"/></g>
  <g fill="#5aa64c">${[[262, 272], [286, 284], [246, 290], [352, 284], [470, 270], [134, 262], [328, 274]].map(([x, y]) => `<g transform="translate(${x} ${y})"><circle r="9"/><circle r="4" fill="#dff0c4"/></g>`).join('')}</g>
  <path d="M598 60L318 214" stroke="${c.encre}" stroke-width="13" stroke-linecap="round"/><path d="M610 96L334 226" stroke="${c.encre}" stroke-width="13" stroke-linecap="round"/><path d="M598 60l-40 22M610 96l-41 19" stroke="${c.accent}" stroke-width="13" stroke-linecap="round"/>`);

export const ours = (c) => svg(520, 560, `
  <ellipse cx="260" cy="532" rx="230" ry="22" fill="${c.encre}" opacity=".18"/>
  <path d="M96 520c-24-120 20-236 164-236s188 116 164 236z" fill="${c.second}"/>
  <path d="M168 520c-14-90 20-168 92-168s106 78 92 168z" fill="${c.tiers}"/>
  <g fill="${c.encre}"><ellipse cx="118" cy="506" rx="66" ry="40"/><ellipse cx="402" cy="506" rx="66" ry="40"/></g><g fill="${c.tiers}"><ellipse cx="108" cy="506" rx="26" ry="20"/><ellipse cx="412" cy="506" rx="26" ry="20"/><g><circle cx="74" cy="488" r="8"/><circle cx="92" cy="476" r="8"/><circle cx="114" cy="474" r="8"/><circle cx="446" cy="488" r="8"/><circle cx="428" cy="476" r="8"/><circle cx="406" cy="474" r="8"/></g></g>
  <g fill="${c.second}"><circle cx="152" cy="92" r="46"/><circle cx="368" cy="92" r="46"/></g><g fill="${c.tiers}"><circle cx="154" cy="96" r="24"/><circle cx="366" cy="96" r="24"/></g>
  <path d="M260 52c92 0 148 60 148 134 0 82-66 126-148 126s-148-44-148-126c0-74 56-134 148-134z" fill="${c.second}"/>
  <path d="M112 200c10 70 72 112 148 112s138-42 148-112c-16 54-74 82-148 82s-132-28-148-82z" fill="${c.encre}" opacity=".25"/>
  <path d="M260 172c48 0 78 26 78 60s-34 56-78 56-78-22-78-56 30-60 78-60z" fill="${c.tiers}"/>
  <path d="M260 186c22 0 36 8 36 20s-20 26-36 26-36-14-36-26 14-20 36-20z" fill="${c.encre}"/><ellipse cx="250" cy="196" rx="11" ry="5" fill="#fff" opacity=".6"/>
  <path d="M260 230v14c0 14-28 16-34 4M260 244c0 14 28 16 34 4" fill="none" stroke="${c.encre}" stroke-width="6" stroke-linecap="round"/>
  <g fill="${c.encre}"><circle cx="196" cy="160" r="13"/><circle cx="324" cy="160" r="13"/></g><g fill="#fff"><circle cx="200" cy="155" r="4.5"/><circle cx="328" cy="155" r="4.5"/></g>
  <path d="M172 134q18-14 38-6M348 134q-18-14-38-6" stroke="${c.encre}" stroke-width="7" fill="none" stroke-linecap="round"/>
  <path d="M118 282c40 40 244 40 284 0 14 14 14 40 0 52-50 38-234 38-284 0-14-12-14-38 0-52z" fill="${c.accent}"/><path d="M330 330c30 20 44 60 38 112l-54 6c4-46-8-74-30-98z" fill="${c.accent}"/><path d="M314 432l54-6-1 16-52 6z" fill="${c.clair}"/><path d="M128 306c60 32 204 32 264 0M316 372l50-8" stroke="${c.clair}" stroke-width="7" fill="none" opacity=".85"/>
  <path d="M130 430h196c4 44-22 74-52 82h-92c-30-8-56-38-52-82z" fill="${c.encre}"/><path d="M146 448h164c-2 28-18 46-40 52h-84c-22-6-38-24-40-52z" fill="${c.accent}"/><ellipse cx="228" cy="430" rx="100" ry="20" fill="${c.encre}"/><ellipse cx="228" cy="428" rx="88" ry="14" fill="#ffd45c"/><path d="M160 432c0 18 10 18 10 32s14 14 14 0 8-16 8-30z" fill="#ffd45c"/>
  <path d="M328 442l74 6c14 2 14 18 0 20l-80-2z" fill="${c.encre}"/>
  <path d="M100 366c-30 34-26 84 22 92 26 4 38-14 32-34-26-6-20-38 6-54z" fill="${c.second}"/><path d="M414 356c36 14 52 50 30 78-20 26-60 14-62-12 20-8 14-28-4-38z" fill="${c.second}"/>
  <path d="M436 420L300 264" stroke="${c.encre}" stroke-width="7" stroke-linecap="round" opacity="0"/>`);

export const axolotl = (c) => {
  const branchie = (x, y, a, s) => `<g transform="translate(${x} ${y}) rotate(${a}) scale(${s} 1)"><path d="M0-9C40-22 84-20 128-4c4 2 4 6 0 8C84 20 40 22 0 9z" fill="${c.accent}"/>${Array.from({ length: 7 }, (_, i) => `<path d="M${26 + i * 14} 0q8-20 ${20 - i}-30M${26 + i * 14} 0q8 20 ${20 - i} 30" stroke="${c.accent}" stroke-width="8" stroke-linecap="round" fill="none"/>`).join('')}<path d="M4 0h110" stroke="${c.clair}" stroke-width="5" stroke-linecap="round" opacity=".6"/></g>`;
  const fleur = (x, y, r, a, b) => `<g transform="translate(${x} ${y}) scale(${r / 40})">${tour(8, (_, g) => `<ellipse cy="-26" rx="13" ry="20" fill="${a}" transform="rotate(${g})"/>`)}<circle r="15" fill="${b}"/>${tour(6, (_, g) => `<circle cy="-8" r="2.6" fill="${c.encre}" transform="rotate(${g})"/>`)}</g>`;
  return svg(640, 560, `
    ${branchie(170, 262, 200, 1)}${branchie(158, 316, 178, 1)}${branchie(172, 366, 154, 1)}${branchie(470, 262, -20, 1)}${branchie(482, 316, 2, 1)}${branchie(468, 366, 26, 1)}
    <path d="M232 420c-24 46-26 90-14 140h204c12-50 10-94-14-140z" fill="${c.second}"/><path d="M268 440c-14 40-14 80-8 120h120c6-40 6-80-8-120z" fill="${c.clair}"/>
    <path d="M320 206c112 0 178 50 178 122 0 78-78 122-178 122s-178-44-178-122c0-72 66-122 178-122z" fill="${c.second}"/>
    <path d="M150 352c22 66 90 98 170 98s148-32 170-98c-30 44-94 66-170 66s-140-22-170-66z" fill="${c.accent}" opacity=".28"/>
    <g fill="${c.encre}"><circle cx="232" cy="326" r="19"/><circle cx="408" cy="326" r="19"/></g><g fill="#fff"><circle cx="238" cy="319" r="7"/><circle cx="414" cy="319" r="7"/><circle cx="226" cy="333" r="3"/><circle cx="402" cy="333" r="3"/></g>
    <path d="M250 366c30 40 110 40 140 0" fill="none" stroke="${c.encre}" stroke-width="8" stroke-linecap="round"/><path d="M300 392c8 22 32 22 40 0z" fill="${c.accent}"/>
    <g fill="${c.accent}" opacity=".55"><ellipse cx="196" cy="368" rx="24" ry="14"/><ellipse cx="444" cy="368" rx="24" ry="14"/></g>
    <path d="M92 232c60 44 396 44 456 0 20-14 14-38-14-34-74 12-110 2-128-18-12-90-46-150-86-150s-74 60-86 150c-18 20-54 30-128 18-28-4-34 20-14 34z" fill="${c.tiers}"/>
    <path d="M234 180c-3 14-4 22-2 28 50 14 126 14 176 0 2-6 1-14-2-28-40 14-132 14-172 0z" fill="${c.accent}"/><path d="M236 196q14-12 28 2t28 2 28 0 28 0 28-2 28-4" stroke="${c.clair}" stroke-width="6" fill="none" stroke-linecap="round"/>
    <path d="M100 226c70 34 370 34 440 0" stroke="${c.accent}" stroke-width="9" fill="none" stroke-dasharray="3 17" stroke-linecap="round"/><path d="M286 62c-14 30-22 60-26 92" stroke="#fff" stroke-width="9" fill="none" stroke-linecap="round" opacity=".55"/>
    ${fleur(196, 470, 54, c.accent, c.tiers)}${fleur(448, 474, 50, c.bleu ?? c.clair, c.accent)}${fleur(118, 508, 36, c.tiers, c.accent)}${fleur(522, 512, 38, c.accent, c.tiers)}
    ${[[256, 520, -30], [160, 540, 200], [398, 524, 20], [486, 548, -10], [72, 548, 160], [566, 548, 20]].map(([x, y, a]) => `<path transform="translate(${x} ${y}) rotate(${a})" d="M0 0c14-22 40-24 58-6-16 16-40 20-58 6z" fill="${c.vert ?? c.encre}"/>`).join('')}`);
};

// Un grand verre de rouge ; dans le vin, des terrasses de vigne.
export const verre = (c) => svg(420, 1000, `
  <clipPath id="vin"><path d="M52 270h316c6 170-52 300-158 300S46 440 52 270z"/></clipPath>
  <path d="M70 40C20 250 20 590 210 590S400 250 350 40z" fill="${c.clair}" opacity=".07"/>
  <g clip-path="url(#vin)"><rect y="260" width="420" height="330" fill="${c.accent}"/>
    <circle cx="286" cy="344" r="40" fill="${c.tiers}" opacity=".9"/>
    <path d="M-10 430C70 360 130 380 190 400s120-70 250-40v240H-10z" fill="${c.second}"/>
    <path d="M-10 470c90-50 160-20 230-14s130-40 220-30v180H-10z" fill="${c.encre}" opacity=".75"/>
    <g stroke="${c.accent}" stroke-width="5" fill="none" opacity=".9">${Array.from({ length: 11 }, (_, i) => `<path d="M${40 + i * 34} ${466 + Math.abs(i - 5) * 2}C${70 + i * 28} 510 ${110 + i * 20} 550 ${140 + i * 14} 600"/>`).join('')}</g>
    <path d="M96 392v-22l14-14 14 14v26z" fill="${c.clair}"/><path d="M107 382h6v12h-6z" fill="${c.encre}"/></g>
  <ellipse cx="210" cy="270" rx="158" ry="20" fill="${c.second}"/><ellipse cx="210" cy="268" rx="146" ry="14" fill="${c.accent}"/>
  <path d="M70 40C20 250 20 590 210 590S400 250 350 40" fill="none" stroke="${c.clair}" stroke-width="7"/><ellipse cx="210" cy="40" rx="140" ry="17" fill="none" stroke="${c.clair}" stroke-width="6"/>
  <path d="M90 110C66 230 66 360 104 450" fill="none" stroke="${c.clair}" stroke-width="10" stroke-linecap="round" opacity=".5"/><path d="M122 490c8 14 16 24 28 34" fill="none" stroke="${c.clair}" stroke-width="10" stroke-linecap="round" opacity=".5"/>
  <path d="M200 590c4 90 4 190-4 290-6 46-60 62-110 72h248c-50-10-104-26-110-72-8-100-8-200-4-290z" fill="${c.clair}" opacity=".13"/><path d="M200 590c4 90 4 190-4 290-6 46-60 62-110 72M220 590c-4 90-4 190 4 290 6 46 60 62 110 72" fill="none" stroke="${c.clair}" stroke-width="6"/>
  <ellipse cx="210" cy="955" rx="132" ry="18" fill="none" stroke="${c.clair}" stroke-width="6"/>`);

// Galette complète sur son bilig, bolée de cidre et phare : taille douce, à la manière d'une linogravure.
export const galette = (c) => svg(700, 380, `
  <g fill="none" stroke="${c.accent}" stroke-width="7" stroke-linecap="round">${[0, 1, 2].map((l) => Array.from({ length: 11 }, (_, k) => `<path d="M${-20 + k * 70 + (l % 2) * 34} ${292 + l * 26}c14-22 40-22 46-2 2 10-10 14-14 6"/>`).join('')).join('')}</g>
  <path d="M590 300l14-196h44l14 196z" fill="${c.clair}" stroke="${c.encre}" stroke-width="7"/><path d="M598 220h56l3 38h-62zM602 150h48l3 34h-54z" fill="${c.tiers}"/><path d="M596 104h60v-12h-60z" fill="${c.encre}"/><path d="M606 92V62h40v30" fill="${c.jaune ?? '#e9b949'}" stroke="${c.encre}" stroke-width="7"/><path d="M600 62c4-22 14-30 26-34 12 4 22 12 26 34z" fill="${c.tiers}" stroke="${c.encre}" stroke-width="6"/>
  <path d="M600 74L470 40v26zM652 74l70-26v36z" fill="${c.jaune ?? '#e9b949'}" opacity=".45"/>
  <path d="M540 352c-2-30 14-50 40-54 24-6 62-6 84 2 22 6 34 26 32 52-2 20-30 26-78 26s-76-6-78-26z" fill="${c.encre}"/><path d="M566 330c10-10 24-12 34-8M636 346c14 2 26-4 32-14" stroke="${c.second}" stroke-width="5" fill="none" stroke-linecap="round"/>
  <ellipse cx="306" cy="262" rx="246" ry="88" fill="${c.encre}"/><path d="M60 262v28c0 50 110 88 246 88s246-38 246-88v-28c0 48-110 88-246 88S60 310 60 262z" fill="${c.encre}"/><path d="M62 282c10 44 118 78 244 78s234-34 244-78" stroke="${c.clair}" stroke-width="4" fill="none" opacity=".7"/>
  <ellipse cx="306" cy="256" rx="222" ry="74" fill="${c.second}"/>
  <path d="M306 178l170 72-162 80-176-72z" fill="${c.brun ?? '#a5713f'}" stroke="${c.encre}" stroke-width="7" stroke-linejoin="round"/>
  <path d="M306 178l170 72-66 6c-10-34-54-54-110-54zM138 258l168-80-6 24c-48 6-90 26-98 52zM476 250l-162 80 2-26c50-6 86-26 94-48zM314 330l-176-72 64-4c16 28 54 48 114 50z" fill="${c.brun2 ?? '#c08a52'}" stroke="${c.encre}" stroke-width="5" stroke-linejoin="round"/>
  <ellipse cx="306" cy="254" rx="92" ry="42" fill="#fffaf0"/><path d="M236 262c18-22 34-10 50-20s40-8 62 2 34 8 26 22-50 26-80 24-66-12-58-28z" fill="${c.jaune ?? '#e9b949'}" opacity=".35"/><ellipse cx="310" cy="250" rx="36" ry="22" fill="#f1a020"/><ellipse cx="300" cy="244" rx="12" ry="6" fill="#ffdf94"/>
  <g fill="${c.encre}">${[[180, 250], [210, 228], [252, 208], [372, 214], [424, 244], [388, 276], [232, 288], [300, 312], [350, 300], [170, 262]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.4"/>`).join('')}</g>`);

export const pins = (c, l = 1000, h = 420, graine = 3) => {
  let s = graine; const hasard = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  const arbre = (x, y, t, coul) => { const e = 4 + Math.round(hasard()); let d = ''; for (let k = 0; k < e; k++) { const w = t * (0.16 + (0.2 * (k + 1)) / e), y0 = y - t + (t * 0.84 * k) / e, y1 = y0 + (t * 0.84) / e + t * 0.09; d += `M${x} ${y0}C${x + w * 0.3} ${y0 + (y1 - y0) * 0.6} ${x + w * 0.7} ${y1 - 4} ${x + w} ${y1}Q${x} ${y1 + t * 0.03} ${x - w} ${y1}C${x - w * 0.7} ${y1 - 4} ${x - w * 0.3} ${y0 + (y1 - y0) * 0.6} ${x} ${y0}z`; } return `<path d="M${x - t * 0.035} ${y - t * 0.2}h${t * 0.07}V${y}h${-t * 0.07}z" fill="${c.encre}"/><path d="${d}" fill="${coul}"/>`; };
  const rang = (n, y, t, coul) => Array.from({ length: n }, (_, i) => arbre((l * (i + 0.5)) / n + (hasard() - 0.5) * (l / n) * 0.7, y + (hasard() - 0.5) * 14, t * (0.72 + hasard() * 0.5), coul)).join('');
  return { rang, arbre };
};

// Petite maison éclairée dans les bois.
export const maisonnette = (c) => `<path d="M0 0h120v84H0z" fill="${c.clair}"/><path d="M-22 6L60-66 142 6l-12 8L60-46-10 14z" fill="${c.accent}"/><path d="M92-60h18v34l-18-16z" fill="${c.encre}"/><path d="M46 34h28v50H46z" fill="${c.encre}"/><g fill="${c.tiers}" stroke="${c.encre}" stroke-width="4"><path d="M12 30h22v24H12zM86 30h22v24H86z"/><circle cx="60" cy="0" r="10"/></g><path d="M101-66c-12-12 10-20 0-34s8-18 0-30" stroke="${c.clair}" stroke-width="6" fill="none" stroke-linecap="round" opacity=".7"/>`;

export const hibou = (c) => `<path d="M0-52c30 0 44 20 44 52S26 58 0 58-44 32-44 0-30-52 0-52z" fill="${c.encre}"/><path d="M-40-60l24 14h32l24-14c4 16 0 28-8 34h-64c-8-6-12-18-8-34z" fill="${c.encre}"/><path d="M0 0c18 0 28 14 26 34S12 58 0 58-24 52-26 34-18 0 0 0z" fill="${c.clair}" opacity=".85"/><g fill="none" stroke="${c.encre}" stroke-width="3"><path d="M-14 18q7 8 14 0 7 8 14 0M-16 32q8 8 16 0 8 8 16 0M-10 45q5 6 10 0 5 6 10 0"/></g><g><circle cx="-17" cy="-20" r="16" fill="${c.clair}"/><circle cx="17" cy="-20" r="16" fill="${c.clair}"/><circle cx="-15" cy="-19" r="8" fill="${c.encre}"/><circle cx="15" cy="-19" r="8" fill="${c.encre}"/><circle cx="-13" cy="-22" r="2.6" fill="#fff"/><circle cx="17" cy="-22" r="2.6" fill="#fff"/></g><path d="M-6-10L0 4l6-14z" fill="${c.tiers}"/>`;

// Quart de rosace pour un angle de page, dessiné depuis le coin (0,0).
export const rosace = (c, r = 300) => {
  const petale = (a, d, l, w, f) => `<path transform="rotate(${a})" d="M0 ${d}C${w} ${d + l * 0.3} ${w * 0.8} ${d + l * 0.8} 0 ${d + l}C${-w * 0.8} ${d + l * 0.8} ${-w} ${d + l * 0.3} 0 ${d}z" fill="${f}"/>`;
  return `<circle r="${r}" fill="${c.fond2}"/><circle r="${r * 0.965}" fill="none" stroke="${c.tiers}" stroke-width="3"/><circle r="${r * 0.93}" fill="${c.encre}"/>
    ${tour(32, (_, a) => `<circle cy="${r * 0.88}" r="${r * 0.022}" fill="${c.tiers}" transform="rotate(${a})"/>`)}
    ${tour(16, (_, a) => petale(a, r * 0.42, r * 0.42, r * 0.085, c.accent))}${tour(16, (_, a) => petale(a + 11.25, r * 0.5, r * 0.3, r * 0.045, c.tiers))}${tour(16, (_, a) => petale(a, r * 0.5, r * 0.28, r * 0.036, c.clair))}
    <circle r="${r * 0.42}" fill="${c.tiers}"/><circle r="${r * 0.39}" fill="${c.encre}"/>${tour(8, (_, a) => petale(a, r * 0.06, r * 0.32, r * 0.09, c.clair))}${tour(8, (_, a) => petale(a, r * 0.1, r * 0.22, r * 0.045, c.accent))}${tour(8, (_, a) => petale(a + 22.5, r * 0.14, r * 0.2, r * 0.028, c.tiers))}<circle r="${r * 0.07}" fill="${c.tiers}"/>`;
};

// Guirlande de papier découpé mexicain.
export const papel = (c, l = 1000, n = 7) => {
  const w = l / n, tons = [c.accent, c.bleu ?? c.second, c.tiers, c.vert ?? c.encre];
  const trou = (x, y, d) => `<g transform="translate(${x} ${y})">${d}</g>`;
  const f = 'fill="var(--fond)"';
  return `<path d="M0 10${Array.from({ length: n }, (_, i) => `Q${(i + 0.5) * w} 34 ${(i + 1) * w} 10`).join('')}" stroke="${c.encre}" stroke-width="4" fill="none"/>${Array.from({ length: n }, (_, i) => {
    const h = 150, e = 6; let bas = ''; for (let k = 0; k < 5; k++) bas += `q${-(w - 2 * e) / 10} 24 ${-(w - 2 * e) / 5} 0`;
    const motifs = [`${tour(8, (_, a) => `<ellipse cy="-22" rx="8" ry="14" ${f} transform="rotate(${a})"/>`)}<circle r="6" ${f}/>`,
      `<path d="M0-38C24-38 34-20 34-4c0 12-6 18-12 22v14h-44V18c-6-4-12-10-12-22 0-16 10-34 34-34z" ${f}/><g fill="${tons[i % 4]}"><circle cx="-13" cy="-4" r="9"/><circle cx="13" cy="-4" r="9"/><path d="M0 6l5 10H-5zM-12 24v8h4v-8zM-2 24v8h4v-8zM8 24v8h4v-8z"/></g>`,
      `<path d="M0 34C-44 4-34-34-10-30-4-28 0-20 0-16c0-4 4-12 10-14 24-4 34 34-10 64z" ${f}/>`];
    return `<g transform="translate(${i * w} ${i % 2 ? 20 : 20})"><path d="M${e} 0h${w - 2 * e}v${h - 20}${bas}z" fill="${tons[i % 4]}"/>${trou(w / 2, 66, motifs[i % 3])}${[0, 1, 2, 3, 4].map((k) => trou(e + (w - 2 * e) * (0.1 + k * 0.2), 124, `<path d="M0-9l8 9-8 9-8-9z" ${f}/>`)).join('')}${[0, 1, 2, 3, 4, 5].map((k) => trou(e + (w - 2 * e) * (0.08 + k * 0.168), 16, `<circle r="4.5" ${f}/>`)).join('')}${trou(e + 20, 66, `<path d="M-6-26q12 26 0 52" stroke="var(--fond)" stroke-width="5" fill="none"/>`)}${trou(w - e - 20, 66, `<path d="M6-26q-12 26 0 52" stroke="var(--fond)" stroke-width="5" fill="none"/>`)}</g>`;
  }).join('')}`;
};
export const dessin = svg;
