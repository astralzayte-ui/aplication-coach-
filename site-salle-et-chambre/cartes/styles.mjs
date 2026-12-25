// Les styles de carte. Chaque style donne ses polices, ses couleurs et son décor ;
// la mise en page commune est dans page.mjs.

const police = (nom, fichier, poids = 400) =>
  `@font-face{font-family:"${nom}";src:url("polices/${fichier}.woff2") format("woff2");font-weight:${poids}}`;

const assiette = `
<svg class="decor" viewBox="0 0 300 300" aria-hidden="true">
  <ellipse cx="158" cy="164" rx="112" ry="112" fill="#8d1912"/>
  <circle cx="150" cy="150" r="112" fill="#fff"/>
  <path d="M150 38a112 112 0 0 1 0 224 124 124 0 0 0 0-224z" fill="#eadfd9"/>
  <circle cx="150" cy="150" r="78" fill="none" stroke="#c5281c" stroke-width="3"/>
  <circle cx="150" cy="150" r="70" fill="#fff"/>
  <path d="M150 80a70 70 0 0 1 0 140 80 80 0 0 0 0-140z" fill="#f3ebe7"/>
  <g fill="#ffd34d"><path d="M10 40h7v52h7V40h7v52h7V40h7v60c0 13-7 20-14 23v132c0 9-14 9-14 0V123C16 120 9 113 9 100z"/>
  <path d="M272 38c22 14 28 62 22 108h-14v109c0 9-14 9-14 0V44c0-4 2-8 6-6z"/></g>
</svg>`;

const tomate = `
<svg class="decor" viewBox="0 0 420 380" aria-hidden="true">
  <path d="M212 96c70-34 186-2 186 118 0 104-84 160-190 160S18 318 18 214C18 94 142 62 212 96z" fill="#d92f1f"/>
  <path d="M398 214c0 104-84 160-190 160-60 0-112-18-146-52 150 44 292-24 300-206 22 24 36 56 36 98z" fill="#a81d14"/>
  <path d="M70 170c10-36 40-58 74-60-26 16-46 42-52 74-4 18-26 6-22-14z" fill="#ff7b62"/>
  <path d="M212 104c-32-26-70-24-98-8 26 6 40 16 54 30-14 14-20 34-18 58 16-22 34-36 54-42 8 26 26 44 52 52-6-22-6-42 2-60 26 4 50 0 70-14-26-4-48-14-62-28 8-22 24-40 46-52-34-4-66 8-86 34-2-22 4-40 18-56l-22-8c-14 26-18 60-10 94z" fill="#1f6b3a"/>
  <path d="M212 104c20 22 48 32 84 30-14-4-22-12-30-22 8-22 24-40 46-52-34-4-66 8-86 34z" fill="#2f8a4e"/>
</svg>`;

const sardines = `
<svg class="decor" viewBox="0 0 620 250" aria-hidden="true">
  <defs><g id="sardine">
    <path d="M0 40C60-6 190-14 300 22l58-30c10-4 16 2 12 12L352 40l18 36c4 10-2 16-12 12l-58-30C190 94 60 86 0 40z" fill="#dfeaf2"/>
    <path d="M0 40C60-6 190-14 300 22l58-30c10-4 16 2 12 12L352 40H0z" fill="#3f7fae"/>
    <path d="M20 40h330" stroke="#0b3558" stroke-width="3"/>
    <path d="M78 10c14 18 14 42 0 60" stroke="#0b3558" stroke-width="3" fill="none"/>
    <circle cx="42" cy="32" r="8" fill="#fff"/><circle cx="42" cy="32" r="4" fill="#0b3558"/>
    <path d="M130 24q10 8 0 16M160 22q10 9 0 18M190 22q10 9 0 18M220 24q10 8 0 16M250 26q9 7 0 14" stroke="#cfe3f0" stroke-width="3" fill="none"/>
    <path d="M180 4q30-22 62 4z" fill="#2c6590"/>
  </g></defs>
  <use href="#sardine" x="8" y="18"/><use href="#sardine" x="150" y="92"/><use href="#sardine" x="42" y="166"/>
  <g transform="translate(520 56)"><circle r="46" fill="#ffd23f"/><circle r="38" fill="#fff3b8"/><g stroke="#ffd23f" stroke-width="5"><path d="M0-38V38M-38 0H38M-27-27 27 27M27-27-27 27"/></g></g>
</svg>`;

export const styles = {
  bistrot: {
    polices: police('Rozha', 'rozha') + police('Jost', 'jost-400') + police('Jost', 'jost-600', 600),
    decor: assiette,
    css: `
      :root{--encre:#2a1310;--accent:#c5281c;--doux:#7a5f59}
      body{font-family:Jost,sans-serif;background:#fff}
      .tete{background:#c5281c;color:#fff;height:72mm;padding:13mm 14mm 0 15mm;position:relative;overflow:hidden}
      .tete::after{content:"";position:absolute;left:0;right:0;bottom:0;height:8mm;background:
        repeating-linear-gradient(90deg,#c5281c88 0 4mm,transparent 4mm 8mm),repeating-linear-gradient(0deg,#c5281c88 0 4mm,transparent 4mm 8mm),#fff}
      h1{font:400 calc(60pt*var(--t))/.92 Rozha,serif;margin:0}
      .titre{width:122mm;height:48mm;justify-content:center}
      .sous{font-size:14pt;padding-top:3mm}
      .decor{position:absolute;right:-9mm;top:-3mm;width:76mm}
      .verso .tete{height:38mm;padding-top:8mm}.verso .titre{height:20mm}.verso h1{font-size:calc(40pt*var(--t))}.verso .decor{display:none}
      h2{font-family:Rozha,serif;font-weight:400}
      .encadre{background:#ffd34d;color:#2a1310}`,
  },
  pizzeria: {
    polices: police('Shrikhand', 'shrikhand') + police('Work', 'work-400') + police('Work', 'work-600', 600),
    decor: tomate,
    css: `
      :root{--encre:#4a100b;--accent:#d92f1f;--doux:#8c4a40}
      body{font-family:Work,sans-serif;background:#ffd9d0}
      .tete{height:74mm;padding:14mm 14mm 0 15mm;position:relative}
      h1{font:400 calc(84pt*var(--t))/.9 Shrikhand,serif;margin:0;color:#d92f1f}
      .titre{width:118mm;height:54mm;justify-content:center}
      .verso .tete{height:44mm}.verso .titre{height:26mm}.verso .decor{width:60mm}
      .sous{font-size:15pt;font-weight:600;padding-top:3mm}
      .decor{position:absolute;right:-14mm;top:-10mm;width:98mm}
      h2{font-family:Shrikhand,serif;font-weight:400}
      .note{color:#1f6b3a;font-family:Work,sans-serif;font-weight:600}
      .encadre{background:#d92f1f;color:#fff}`,
  },
  mer: {
    polices: police('Josefin', 'josefin-400') + police('Josefin', 'josefin-600', 600),
    decor: sardines,
    css: `
      :root{--encre:#0b2740;--accent:#0b4f86;--doux:#4d6a80}
      body{font-family:Josefin,sans-serif;background:#fff}
      .tete{height:92mm;padding:12mm 14mm 0 15mm;position:relative;background:
        repeating-linear-gradient(0deg,#0b4f86 0 3.2mm,#fff 3.2mm 6.4mm) bottom/100% 19.2mm no-repeat,#0b4f86;color:#fff}
      h1{font:600 calc(58pt*var(--t))/.95 Josefin,sans-serif;margin:0;letter-spacing:-.02em}
      .titre{width:180mm;height:28mm}
      .verso .tete{height:52mm}.verso .decor{display:none}
      .sous{font-size:14pt;padding-top:1mm}
      .decor{position:absolute;right:10mm;bottom:-1mm;width:120mm}
      .encadre{background:#ffd23f;color:#0b2740}
      h2{font-family:Josefin,sans-serif;font-weight:600}
      .plat b{padding-top:.12em}`,
  },
};
