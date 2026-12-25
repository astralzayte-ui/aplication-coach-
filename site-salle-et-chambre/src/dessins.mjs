// Toutes les images du site sont dessinées ici : aucune photo de fournisseur
// n'est publiée sans son accord écrit.
const R = '#b5122e', RF = '#8c0c22', P = '#ffd3cf', PF = '#f5aea8', J = '#ffc53a', E = '#2a0a12', B = '#fff', G = '#eadfe0', M = '#cfc3c6';

const robe = (x, y, k, c, o, motif) => `<g transform="translate(${x} ${y}) scale(${k})">
<path d="M0-14v8M-22 6Q0-18 22 6" fill="none" stroke="${E}" stroke-width="3" stroke-linecap="round"/>
<path d="M-20 0-44 14-56 78-38 84-32 50-36 130H36L32 50 38 84 56 78 44 14 20 0 0 22Z" fill="${c}"/>
${motif ? `<path d="M-20 0-44 14-56 78-38 84-32 50-36 130H36L32 50 38 84 56 78 44 14 20 0 0 22Z" fill="url(#g)"/>` : ''}
<path d="M2 58 36 130H4Z" fill="${o}"/><path d="M-20 0-10-4 4 56-4 62ZM20 0 10-4-4 56 4 62Z" fill="${o}"/>
<path d="M-34 60H34v11h-68z" fill="${o}"/><path d="M-4 66-12 104M2 66 10 100" stroke="${o}" stroke-width="7"/></g>`;

const seau = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})">
<path d="M-7-86h14v28q12 8 12 26V4h-38v-36q0-18 12-26z" fill="#2f5b3c"/><path d="M-7-86h14v24H-7z" fill="${J}"/><path d="M-13-30h26V-8h-26z" fill="${B}"/>
<path d="M-40-14h80L30 56q-30 8-60 0z" fill="${G}"/><path d="M8-14h32L30 56q-10 3-20 4z" fill="${M}"/><path d="M-44-20h88v9h-88z" fill="${B}"/>
<circle cx="-46" cy="4" r="8" fill="none" stroke="${M}" stroke-width="4"/><circle cx="46" cy="4" r="8" fill="none" stroke="${M}" stroke-width="4"/>
<path d="M-28-4-22 46" stroke="${B}" stroke-width="5" stroke-linecap="round"/></g>`;

const chausson = (x, y, a) => `<g transform="translate(${x} ${y}) rotate(${a})"><path d="M-21-50Q0-70 21-50C27-20 15 0 19 34 17 60-17 60-19 34-15 0-27-20-21-50Z" fill="${G}"/>
<path d="M-24-34C-22-72 22-72 24-34 24-18 21-8 20-2-10-12-10-12-20-2-21-8-24-18-24-34Z" fill="${B}"/><path d="M-20-2C-10-12 10-12 20-2" fill="none" stroke="${M}" stroke-width="3"/></g>`;

const verre = (x, y, c = B) => `<g transform="translate(${x} ${y})" fill="none" stroke="${c}" stroke-width="3" stroke-linecap="round"><path d="M-9-40h18q2 20-9 22-11-2-9-22zM0-18V0M-8 0H8"/></g>`;

const defs = '<defs><pattern id="g" width="9" height="9" patternUnits="userSpaceOnUse"><path d="M0 0h9v9" fill="none" stroke="#e4d3d4" stroke-width="2"/></pattern></defs>';
const cadre = (contenu, titre) => `<svg viewBox="0 0 240 180" role="img" aria-label="${titre}">${defs}${contenu}</svg>`;
const ombre = (x, y, l) => `<ellipse cx="${x}" cy="${y}" rx="${l}" ry="7" fill="${E}" opacity=".16"/>`;
const matelas = haut => `${ombre(120, 146, 100)}<path d="M36 92 76 56H214L204 92V134Q120 142 36 134Z" fill="${G}"/><path d="M36 92H204V134Q120 142 36 134Z" fill="${M}"/>
<path d="M30 88 74 50H218L208 90 206 116Q118 124 32 116Z" fill="${B}"/><path d="M30 88H208L206 116Q118 124 32 116Z" fill="${G}"/>${haut}`;

export const produit = {
  'housse-table': `${ombre(120, 152, 92)}<path d="M26 54H214L204 150H190Q176 92 120 92T50 150H36Z" fill="${B}"/><path d="M26 54H214L212 68H28Z" fill="${G}"/><path d="M214 54 204 150H190Q182 104 150 95 198 88 214 54Z" fill="${G}"/>`,
  'numero-table': `${ombre(120, 152, 44)}<path d="M112 100h16v44h-16z" fill="${M}"/><ellipse cx="120" cy="146" rx="36" ry="9" fill="${G}"/><path d="M78 26h84v80H78z" fill="${B}"/><path d="M78 26h84v8H78z" fill="${J}"/><text x="120" y="90" text-anchor="middle" font-family="Gloock,serif" font-size="54" fill="${E}">12</text>`,
  'nappe-ronde': `${ombre(120, 156, 84)}<path d="M34 58Q28 110 42 146q12 10 22 0 12 12 24 2 12 12 24 1 12 12 24 1 12 10 24-1 12 10 24-2 10 8 14-1 14-40 0-88Z" fill="${B}"/><ellipse cx="120" cy="56" rx="88" ry="24" fill="${G}"/><path d="M64 84 66 140M92 90 90 146M120 92V148M148 90 150 146M178 84 176 138" stroke="${G}" stroke-width="4"/>`,
  chaussons: `${ombre(120, 152, 70)}${chausson(88, 98, -8)}${chausson(152, 98, 8)}`,
  'protege-matelas': matelas(`<path d="M134 30q17 24 0 33-17-9 0-33z" fill="${R}"/><path d="M118 72q16-7 32 0" fill="none" stroke="${R}" stroke-width="4" stroke-linecap="round"/>`),
  surmatelas: matelas(`<path d="M62 60 118 88M92 50 168 88M130 50 206 86M172 50 214 70M118 50 48 88M162 50 98 88M206 50 148 88M216 60 192 88" stroke="${PF}" stroke-width="3"/>`),
  'peignoir-gaufre': robe(120, 32, 1, B, G, true),
  'peignoir-eponge': robe(120, 32, 1, P, B, false),
  'drap-bain': `${ombre(120, 152, 82)}${[[116, B], [84, P], [52, B]].map(([y, c]) => `<path d="M52 ${y}H176q18 0 18 15t-18 15H52q-10-15 0-30Z" fill="${c}"/><path d="M176 ${y + 8}q9 0 9 7t-9 7H70" fill="none" stroke="${c === B ? G : PF}" stroke-width="4"/>`).join('')}`,
  'seau-champagne': `${ombre(120, 158, 52)}${seau(120, 98, 1)}`,
  'tire-bouchon': `${ombre(120, 152, 74)}<g transform="rotate(-24 120 90)"><path d="M44 78H170q22 0 26 18-14 10-30 6H52q-14-10-8-24Z" fill="${E}"/><path d="M58 86h92" stroke="${PF}" stroke-width="4" stroke-linecap="round"/><path d="M112 100q10 6 0 11t0 11 0 11 0 11l4 10" fill="none" stroke="${M}" stroke-width="5" stroke-linecap="round"/><path d="M178 98 166 134l-9-3 5-33z" fill="${M}"/></g>`,
  'bouchon-vin': `${ombre(120, 168, 40)}<path d="M100 76h40v28q18 14 18 40v24H82v-24q0-26 18-40z" fill="#2f5b3c"/><path d="M100 76h12v30q-16 14-16 38v24H82v-24q0-26 18-40z" fill="#3f7550"/><path d="M96 58h48v22H96z" fill="${G}"/><path d="M106 26h28l6 32h-40z" fill="${M}"/><path d="M106 26h10l-2 32h-14z" fill="${B}"/><circle cx="120" cy="24" r="14" fill="${G}"/>`,
};
export const vignette = (code, nom) => cadre(produit[code], nom);

export const salle = `<svg viewBox="0 0 620 520" preserveAspectRatio="xMidYMax slice" role="img" aria-label="Une salle de restaurant dressée pour un banquet">
<path d="M0 0h620v520H0z" fill="${R}"/><path d="M0 0h620v300H0z" fill="#c01b38"/><path d="M0 408h620v112H0z" fill="#6d0a1b"/><path d="M0 296h620v10H0z" fill="${RF}"/>
<path d="M310 118 60 408H560Z" fill="${J}" opacity=".18"/><path d="M308 0h4v74h-4z" fill="${E}"/><path d="M262 118Q268 72 310 72T358 118Z" fill="${J}"/><ellipse cx="310" cy="118" rx="48" ry="7" fill="#fff3cf"/>
<g fill="${RF}"><path d="M54 256q34-20 68 0v170H110V350H66v76H54zM498 256q34-20 68 0v170h-12V350h-44v76h-12z"/></g>
<ellipse cx="310" cy="474" rx="236" ry="16" fill="${E}" opacity=".35"/>
<path d="M84 306H536L512 470H486Q458 372 310 372T134 470H108Z" fill="${B}"/><path d="M84 306H536L532 326H88Z" fill="${G}"/><path d="M536 306 512 470H486Q470 398 398 380 500 372 536 306Z" fill="${G}"/>
${seau(250, 254, .92)}${verre(168, 306)}${verre(196, 306)}${verre(336, 306)}${verre(364, 306)}${verre(492, 306)}
<path d="M418 292h30v14h-30z" fill="${M}"/><path d="M402 220h62v74h-62z" fill="${B}"/><path d="M402 220h62v8h-62z" fill="${J}"/><text x="433" y="280" text-anchor="middle" font-family="Gloock,serif" font-size="46" fill="${E}">7</text></svg>`;

export const chambre = `<svg viewBox="0 0 620 520" preserveAspectRatio="xMidYMax slice" role="img" aria-label="Une chambre d'hôtel prête, avec peignoir et chaussons">${defs}
<path d="M0 0h620v520H0z" fill="${P}"/><path d="M0 408h620v112H0z" fill="${PF}"/><path d="M0 400h620v9H0z" fill="${B}"/>
<path d="M70 96h132v176H70z" fill="${B}"/><path d="M80 106h112v156H80z" fill="#3a1030"/><circle cx="160" cy="142" r="15" fill="${J}"/><path d="M80 226q30-34 56-12t56-10v58H80z" fill="#5c1a3c"/><path d="M134 106h4v156h-4z" fill="${B}"/><path d="M56 84h30q-4 100-22 196H48q10-100 8-196zM216 84h-30q4 100 22 196h16q-10-100-8-196z" fill="${R}"/><path d="M44 78h184v9H44z" fill="${E}"/>
<path d="M330 206q130-52 262 0v170H330z" fill="${R}"/><path d="M352 220q108-38 218 0v130H352z" fill="#c93049"/>
<ellipse cx="430" cy="470" rx="196" ry="13" fill="${E}" opacity=".2"/><path d="M262 440h16v30h-16zM584 440h16v30h-16z" fill="${E}"/>
<path d="M244 352Q250 330 292 330H606V446H244Z" fill="${B}"/><path d="M244 390H606V446H244Z" fill="${G}"/><path d="M372 296q50-18 96 0 8 26 0 44H372q-10-22 0-44zM480 296q50-18 96 0 8 26 0 44H480q-10-22 0-44z" fill="${B}"/><path d="M372 340h96l4-12H368zM480 340h96l4-12h-104z" fill="${G}"/>
<path d="M244 352Q250 334 280 334H340Q330 392 340 446H244Z" fill="${R}"/><path d="M244 392H336L340 446H244Z" fill="${RF}"/>
<circle cx="280" cy="112" r="5" fill="${E}"/>${robe(280, 128, 1.12, B, G, true)}
<g transform="translate(150 470) scale(.62 .4)">${chausson(-30, 0, 78)}${chausson(48, 22, 84)}</g></svg>`;
