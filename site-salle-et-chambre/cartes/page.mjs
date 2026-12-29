// Transforme les données d'une carte en page HTML au format de l'imprimeur :
// 216 × 303 mm, soit un A4 (210 × 297 mm) avec 3 mm de fond perdu tout autour.
import { styles } from './styles.mjs';
import { habiller } from './mises.mjs';

export const FOND_PERDU = 3;
export const PAGE = { l: 210 + 2 * FOND_PERDU, h: 297 + 2 * FOND_PERDU };

export const net = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const plat = (p, deux) => `
  <div class="plat"><b>${net(p.nom)}</b><i></i>${
    deux ? `<span class="prix">${net(p.prix)}</span><span class="prix">${net(p.prix2)}</span>` : `<span class="prix">${net(p.prix)}</span>`
  }${p.detail || p.signe ? `<small>${net(p.detail)}${p.signe ? ` <em>${net(p.signe)}</em>` : ''}</small>` : ''}</div>`;

const rubrique = (r, prix) => {
  if (r.prix_unique) return `<section class="formule"><h2>${net(r.nom)} <span class="prix">${net(r.prix_unique)}</span></h2>${r.plats.map((p) => `<div class="plat"><b>${net(p.nom)}</b>${p.detail ? `<small>${net(p.detail)}</small>` : ''}</div>`).join('')}</section>`;
  const deux = Boolean(prix && !r.prix_simple);
  return `<section class="${deux ? 'deux' : ''}"><h2>${net(r.nom)}${r.note ? ` <span class="note">${net(r.note)}</span>` : ''}</h2>${
    deux ? `<div class="legende">${prix.map((x) => `<span>${net(x)}</span>`).join('')}</div>` : ''
  }${r.plats.map((p) => plat(p, deux)).join('')}</section>`;
};

function verifier(carte) {
  if (!carte.identite && !styles[carte.style]) throw new Error(`style inconnu : ${carte.style}`);
  if (!carte.nom || !carte.faces?.length) throw new Error('il manque le nom ou les faces de la carte');
  if (carte.faces.length > 2) throw new Error('une carte A4 a deux faces au maximum');
  for (const f of carte.faces) for (const r of f.rubriques) for (const p of r.plats) {
    if (!p.nom) throw new Error(`un plat sans nom dans « ${r.nom} »`);
    if (r.prix_unique) continue;
    if (!p.prix) throw new Error(`prix manquant : ${p.nom}`);
    if (f.colonnes_prix && !r.prix_simple && !p.prix2) throw new Error(`deuxième prix manquant : ${p.nom}`);
  }
}

export function page(carte) {
  verifier(carte);
  const s = carte.identite ? habiller(carte.identite) : styles[carte.style];
  const faces = carte.faces.map((f, i) => `
    <article class="face${i ? ' verso' : ''}">${s.fond ? s.fond(i) : ''}
      <header class="tete">${s.tete ? s.tete(i, carte.identite.titre_html ?? net(f.titre ?? carte.nom), net(carte.identite.sous_titre)) : `${s.decor}<div class="titre"><h1>${net(f.titre ?? carte.nom)}</h1>${i || !carte.sous_titre ? '' : `<p class="sous">${net(carte.sous_titre)}</p>`}</div>`}</header>
      <main class="cadre"><div class="corps"><div class="col">${f.rubriques.map((r) => rubrique(r, f.colonnes_prix)).join('')}${
        f.encadre ? `<section class="encadre"><div><h2>${net(f.encadre.titre)}</h2><p>${net(f.encadre.texte)}</p></div><strong>${net(f.encadre.prix)}</strong></section>` : ''
      }</div>${s.colonnes === 1 ? '' : '<div class="col"></div>'}</div></main>
      <footer>${[...(carte.mentions ?? []), ...(f.mentions_plus ?? [])].map(net).join(' ')}</footer>
    </article>`).join('');
  return `<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><title>${net(carte.nom)}</title><style>
    ${s.polices}
    @page{size:${PAGE.l}mm ${PAGE.h}mm;margin:0}
    *{box-sizing:border-box}
    html,body{margin:0;-webkit-print-color-adjust:exact;print-color-adjust:exact}
    body{color:var(--encre);width:${PAGE.l}mm}
    .face{width:${PAGE.l}mm;height:${PAGE.h}mm;position:relative;overflow:hidden;display:flex;flex-direction:column;break-after:page}
    .face:last-child{break-after:auto}
    .tete{flex:none}
    .titre{position:relative;z-index:1;display:flex;flex-direction:column;--t:1}
    h1{overflow-wrap:normal}.sous{margin:0}
    main{flex:1;min-height:0;margin:9mm 15mm 0}
    .corps{--k:1;--g:1;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);column-gap:12mm;font-size:calc(11.5pt*var(--k));line-height:1.24}
    section{padding-bottom:calc(1.35em*var(--g))}
    h2{margin:0 0 .35em;font-size:1.95em;line-height:1;color:var(--accent)}
    .note{display:block;font-family:inherit;font-size:.5em;margin-top:.3em}
    .plat{display:grid;grid-template-columns:auto 1fr auto;align-items:baseline;padding:.3em 0}
    .deux .plat{grid-template-columns:auto 1fr 2.6em 3.6em}
    .plat b{font-weight:600;font-size:1.08em}
    .plat i{border-bottom:.09em dotted currentColor;opacity:.4;margin:0 .5em;align-self:end;margin-bottom:.32em}
    .plat small{grid-column:1/-1;font-size:.93em;color:var(--doux);padding-right:3em}
    .plat em{font-style:normal;white-space:nowrap;border:.08em solid;border-radius:1em;padding:0 .5em;font-size:.86em}
    .prix{font-weight:600;font-size:1.08em;font-variant-numeric:tabular-nums;text-align:right}
    .formule .plat{display:block;padding:.16em 0}.formule .plat b{font-weight:inherit}.formule .plat small{display:block}.formule h2 .prix{font-size:.8em;margin-left:.3em;white-space:nowrap}
    .legende{display:grid;grid-template-columns:1fr 3.4em 4.2em;font-size:.8em;color:var(--doux)}
    .legende span{text-align:right}.legende span:first-child{grid-column:2}
    .encadre{display:flex;justify-content:space-between;align-items:center;gap:1em;padding:1em 1.1em;margin-bottom:calc(1.35em*var(--g))}
    .encadre h2{color:inherit;font-size:1.55em}.encadre p{margin:0;font-size:.93em}.encadre strong{font-size:2em;line-height:1}
    footer{flex:none;padding:3mm 15mm 10mm;font-size:8pt;line-height:1.35;color:var(--doux)}
    ${s.colonnes === 1 ? '.corps{grid-template-columns:minmax(0,1fr)}' : ''}
    ${s.css}
  </style></head><body>${faces}</body></html>`;
}
