/* Clip motion : moteur de lyrics video en typographie cinétique.
 * Rendu image par image (déterministe) sur un canvas 2D.
 *   await window.boot(projet)   -> prépare tout (polices, icônes, mise en page, caméra)
 *   window.renderFrame(t)       -> dessine l'image au temps t (secondes)
 * Le style reproduit la recette : mur de mots, caméra qui glisse de mot en mot,
 * mots qui poppent sur la voix, anciens mots en gris / rouge sombre / contour néon,
 * refrains en néon rouge et dégradé feu, images détourées, fin sur initiales géantes.
 */
'use strict';
(() => {
  const TAU = Math.PI * 2, DEG = Math.PI / 180;
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = t => t * t * (3 - 2 * t);
  const eOutExpo = t => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t));
  const eInOutExpo = t => (t <= 0 ? 0 : t >= 1 ? 1 : t < 0.5 ? Math.pow(2, 20 * t - 10) / 2 : (2 - Math.pow(2, -20 * t + 10)) / 2);
  const eInOutCubic = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const h1 = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  const noise1 = x => { const i = Math.floor(x); return lerp(h1(i), h1(i + 1), smooth(x - i)) * 2 - 1; };
  const angDiff = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
  const inR = (t, r) => r && t >= r[0] && t < r[1];
  function mulberry32(a) {
    return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  function pick(rnd, arr) { let tot = 0; for (const [, w] of arr) tot += w; let r = rnd() * tot; for (const [v, w] of arr) { if ((r -= w) <= 0) return v; } return arr[arr.length - 1][0]; }
  function mk(w, h) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; }
  function lastIdx(arr, t, key = 't') { let lo = 0, hi = arr.length - 1, r = -1; while (lo <= hi) { const m = (lo + hi) >> 1; if (arr[m][key] <= t) { r = m; lo = m + 1; } else hi = m - 1; } return r; }

  // ---------- polices ----------
  const F = {
    main: px => `italic 900 semi-expanded ${px}px Saira, Kufi`,
    cond: px => `italic 800 extra-condensed ${px}px Saira, Kufi`,
    droit: px => `normal 600 normal ${px}px Saira, Kufi`,
    brush: px => `normal 400 normal ${px}px Marker, Kufi`,
    bebas: px => `normal 400 normal ${px}px Bebas, Kufi`,
  };
  const CAP = { main: 0.7, cond: 0.7, droit: 0.7, brush: 0.75, bebas: 0.7 };
  const ITAL = { main: 0.1, cond: 0.1, droit: 0, brush: 0.02, bebas: 0 };
  const AR = /[\u0600-\u06FF]/;
  const PETITS = new Set(("LE LA LES L' DE DU DES D' UN UNE ET À A EN J' JE TU IL ELLE ON NOUS VOUS ILS MA MON MES TA TON TES SA SON SES " +
    "CE CES CET QUE QU' QUI DANS POUR PAS Y L' AU AUX SUR PAR SE S' ME M' TE T' ÇA CA NE N' OU OÙ MAIS DONC SI LUI LEUR NOS VOS EST C'EST " +
    "J'AI J'SUIS AVEC SANS COMME TOUT PLUS TRÈS Y'A MOI TOI").split(' '));

  let P, W, H, U, cv, ctx, ZS, OX, OY, SW, SH; // ZS : zone sûre (hors boutons TikTok/Reels/Shorts), OX/OY : centre de cette zone, SW/SH : sa taille
  const S = 160; // taille de base d'un mot fort, en unités monde
  const st = {}; // état préparé

  // ---------- chargement ----------
  async function loadFonts() {
    const faces = [
      new FontFace('Saira', 'url(assets/fonts/saira-italic.woff2)', { style: 'italic', weight: '100 900', stretch: '50% 125%' }),
      new FontFace('Saira', 'url(assets/fonts/saira-normal.woff2)', { style: 'normal', weight: '100 900', stretch: '50% 125%' }),
      new FontFace('Marker', 'url(assets/fonts/permanent-marker.woff2)'),
      new FontFace('Bebas', 'url(assets/fonts/bebas-neue.woff2)'),
      new FontFace('Kufi', 'url(assets/fonts/noto-kufi-arabic-900.woff2)', { style: 'normal', unicodeRange: 'U+0600-06FF, U+0750-077F, U+FB50-FDFF, U+FE70-FEFF' }),
      new FontFace('Kufi', 'url(assets/fonts/noto-kufi-arabic-900.woff2)', { style: 'italic', unicodeRange: 'U+0600-06FF, U+0750-077F, U+FB50-FDFF, U+FE70-FEFF' }),
    ];
    for (const f of faces) document.fonts.add(await f.load());
    await document.fonts.ready;
    for (const k of Object.keys(F)) { // hauteur réelle des capitales
      ctx.font = F[k](200); const m = ctx.measureText('HMEX');
      if (m.actualBoundingBoxAscent) CAP[k] = m.actualBoundingBoxAscent / 200;
    }
  }
  async function loadIcons() {
    st.icons = {};
    const jobs = Object.entries(window.ICONS || {}).map(async ([name, ic]) => {
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${ic.w} ${ic.h}" width="${ic.w * 2}" height="${ic.h * 2}" color="#fff"><g fill="#fff">${ic.body}</g></svg>`;
      const img = new Image(); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
      await img.decode(); st.icons[name] = { img, w: ic.w, h: ic.h };
    });
    await Promise.all(jobs);
  }

  // ---------- textures ----------
  function makeTextures() {
    const rnd = mulberry32(99);
    st.grain = [0, 1, 2, 3].map(() => {
      const c = mk(256, 256), x = c.getContext('2d'), id = x.createImageData(256, 256);
      for (let i = 0; i < id.data.length; i += 4) { const v = 128 + (rnd() - 0.5) * 255; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255; }
      x.putImageData(id, 0, 0); return c;
    });
    const v = mk(W, H), vx = v.getContext('2d');
    const g = vx.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 1.02);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.78)');
    vx.fillStyle = g; vx.fillRect(0, 0, W, H); st.vignette = v;
    // nuage de fumée doux
    const sm = mk(512, 512), sx = sm.getContext('2d');
    for (let i = 0; i < 70; i++) {
      const x = 256 + (rnd() - 0.5) * 300, y = 256 + (rnd() - 0.5) * 260, r = 40 + rnd() * 120;
      const gg = sx.createRadialGradient(x, y, 0, x, y, r);
      gg.addColorStop(0, `rgba(255,255,255,${0.05 + rnd() * 0.07})`); gg.addColorStop(1, 'rgba(255,255,255,0)');
      sx.fillStyle = gg; sx.fillRect(0, 0, 512, 512);
    }
    st.nuage = {}; // nuage de poussière en volutes (sables mouvants)
    for (const [nom, cols] of Object.entries({ sable: ['#f0b25e', '#c97a2a', '#7a4214', '#3a1a06'] })) {
      const nc = mk(1024, 560), nx = nc.getContext('2d'), r2 = mulberry32(5);
      for (let i = 0; i < 520; i++) {
        const a = r2() * TAU, d = Math.sqrt(r2()), x = 512 + Math.cos(a) * d * 430, y = 300 + Math.sin(a) * d * 200 - (1 - d) * 40;
        const r = 18 + r2() * r2() * 110, top = (y - 100) / 400, col = cols[Math.min(3, Math.max(0, Math.floor(top * 3 + r2() * 1.3)))];
        const g = nx.createRadialGradient(x - r * 0.25, y - r * 0.3, r * 0.1, x, y, r);
        g.addColorStop(0, col); g.addColorStop(0.65, col + 'aa'); g.addColorStop(1, col + '00');
        nx.globalAlpha = 0.18 + r2() * 0.22; nx.fillStyle = g; nx.fillRect(x - r, y - r, r * 2, r * 2);
      }
      st.nuage[nom] = nc;
    }
    st.smoke = { rouge: tint(sm, '#c0101a'), gris: tint(sm, '#8a8a8a'), sable: tint(sm, '#c27a2c') };
    st.tmp = mk(W, H); st.tmpR = mk(W, H); st.tmpC = mk(W, H); st.acc = mk(W, H);
  }
  function tint(src, color) {
    const c = mk(src.width, src.height), x = c.getContext('2d');
    x.drawImage(src, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = color; x.fillRect(0, 0, c.width, c.height); return c;
  }
  // texte "usé" (grunge) pour les titres
  function distressed(txt, font, px, color, seed) {
    ctx.font = F[font](px); const w = ctx.measureText(txt).width + px * 0.3, h = px * 1.3;
    const c = mk(w + px * 0.4, h + px * 0.4), x = c.getContext('2d');
    x.font = F[font](px); x.fillStyle = color; x.textBaseline = 'alphabetic';
    x.fillText(txt, px * 0.2, px * 0.2 + px * CAP[font] + px * 0.1);
    const rnd = mulberry32(seed); x.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < (w * h) / 220; i++) { x.globalAlpha = 0.4 + rnd() * 0.6; x.beginPath(); x.arc(rnd() * c.width, rnd() * c.height, 0.6 + rnd() * rnd() * px * 0.035, 0, TAU); x.fill(); }
    for (let i = 0; i < 26; i++) { x.globalAlpha = 0.25 + rnd() * 0.5; x.fillRect(rnd() * c.width, rnd() * c.height, rnd() * c.width * 0.5, 1 + rnd() * 2.5); }
    x.globalAlpha = 1; return c;
  }

  // ---------- sprites d'icônes stylisées ----------
  const spriteCache = new Map();
  // ---------- vraies photos libres de droits (projets/<nom>/photos/*.jpg) ----------
  async function loadPhotos() {
    st.photos = {};
    const noms = [...new Set((P.images || []).filter(im => im.photo).map(im => im.photo))];
    await Promise.all(noms.map(async n => {
      const img = new Image(); img.src = (P.dossier_url || '') + '/' + n;
      try { await img.decode(); st.photos[n] = img; } catch (e) { console.warn('photo introuvable', n); }
    }));
  }
  // traitée pour rester dans le style : nb (N&B contrasté), rouge, thermique ou couleur ; grain, vignette ; cadre blanc/polaroid/ecran
  function photoSprite(im, size) {
    const key = 'photo|' + im.photo + '|' + im.style + '|' + im.cadre + '|' + size; if (spriteCache.has(key)) return spriteCache.get(key);
    const img = st.photos[im.photo]; if (!img) return null;
    const hh = size, ww = Math.min(size * img.naturalWidth / img.naturalHeight, size * (im.ratio_max || 1.6));
    let sw = img.naturalHeight * ww / hh, sh = img.naturalHeight; if (sw > img.naturalWidth) { sw = img.naturalWidth; sh = sw * hh / ww; }
    const sx = (img.naturalWidth - sw) / 2, sy = (img.naturalHeight - sh) / 2;
    const bord = im.cadre === 'polaroid' ? Math.round(size * 0.035) : im.cadre === 'blanc' ? Math.round(size * 0.012) : 0;
    const pad = Math.ceil(size * 0.08), style = im.style || 'nb';
    const ph = mk(ww, hh), px = ph.getContext('2d');
    px.filter = style === 'couleur' ? 'contrast(1.25) saturate(0.8) brightness(0.9)' : 'grayscale(1) contrast(1.7) brightness(0.92)';
    px.drawImage(img, sx, sy, sw, sh, 0, 0, ww, hh); px.filter = 'none';
    if (style === 'rouge') { px.globalCompositeOperation = 'multiply'; px.fillStyle = '#ff1a24'; px.fillRect(0, 0, ww, hh); }
    if (style === 'thermique') { px.globalCompositeOperation = 'color'; const g = px.createLinearGradient(0, 0, 0, hh); g.addColorStop(0, '#ffd000'); g.addColorStop(0.5, '#ff4000'); g.addColorStop(1, '#600000'); px.fillStyle = g; px.fillRect(0, 0, ww, hh); }
    px.globalCompositeOperation = 'source-over';
    const gr = mk(Math.ceil(ww / 2), Math.ceil(hh / 2)), gx = gr.getContext('2d'), id = gx.createImageData(gr.width, gr.height), rnd = mulberry32((size * 7 + ww) | 0);
    for (let i = 0; i < id.data.length; i += 4) { const v = rnd() * 255; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 45; }
    gx.putImageData(id, 0, 0); px.drawImage(gr, 0, 0, ww, hh);
    if (im.cadre === 'ecran' || style === 'thermique') { px.fillStyle = 'rgba(0,0,0,0.35)'; for (let y = 0; y < hh; y += Math.max(3, size / 120)) px.fillRect(0, y, ww, Math.max(1, size / 360)); }
    const vg = px.createRadialGradient(ww / 2, hh / 2, Math.min(ww, hh) * 0.35, ww / 2, hh / 2, Math.max(ww, hh) * 0.75);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.65)'); px.fillStyle = vg; px.fillRect(0, 0, ww, hh);
    const bas = im.cadre === 'polaroid' ? bord * 3 : 0;
    const a = mk(ww + 2 * (pad + bord), hh + 2 * (pad + bord) + bas), ax = a.getContext('2d');
    ax.shadowColor = style === 'rouge' ? 'rgba(255,0,20,0.5)' : 'rgba(0,0,0,0.85)'; ax.shadowBlur = size * 0.05;
    if (bord) { ax.fillStyle = '#efefef'; ax.fillRect(pad, pad, ww + 2 * bord, hh + 2 * bord + bas); ax.shadowBlur = 0; }
    ax.drawImage(ph, pad + bord, pad + bord); ax.shadowBlur = 0;
    if (im.cadre === 'ecran') { ax.strokeStyle = 'rgba(255,255,255,0.8)'; ax.lineWidth = Math.max(2, size / 200); ax.strokeRect(pad, pad, ww, hh); }
    const s = { cv: a, cx: a.width / 2, cy: a.height / 2 };
    spriteCache.set(key, s); return s;
  }
  function sprite(name, style, size) {
    const key = name + '|' + style + '|' + size; if (spriteCache.has(key)) return spriteCache.get(key);
    const ic = st.icons[name]; if (!ic) return null;
    const hh = size, ww = size * ic.w / ic.h, pad = Math.ceil(size * 0.18);
    const a = mk(ww + pad * 2, hh + pad * 2), ax = a.getContext('2d');
    ax.drawImage(ic.img, pad, pad, ww, hh); ax.globalCompositeOperation = 'source-in';
    const grad = (stops) => { const g = ax.createLinearGradient(0, pad, 0, pad + hh); stops.forEach(([o, c]) => g.addColorStop(o, c)); return g; };
    let glow = null, blur = 0;
    switch (style) {
      case 'thermique': ax.fillStyle = grad([[0, '#fff36b'], [0.3, '#ffb000'], [0.62, '#ff3b00'], [1, '#8e0000']]); glow = 'rgba(255,90,0,0.55)'; blur = 30; break;
      case 'feu': ax.fillStyle = grad([[0, '#fff7a0'], [0.4, '#ff9d00'], [0.8, '#ff2a00'], [1, '#a00000']]); glow = 'rgba(255,110,0,0.7)'; blur = 36; break;
      case 'or': ax.fillStyle = grad([[0, '#fff3b0'], [0.45, '#e5b229'], [1, '#7a5100']]); glow = 'rgba(255,200,60,0.5)'; blur = 22; break;
      case 'ambre': ax.fillStyle = grad([[0, '#ffd08a'], [0.35, '#ff8c1a'], [0.75, '#b34700'], [1, '#4d1c00']]); glow = 'rgba(255,140,40,0.35)'; blur = 20; break;
      case 'bleu': ax.fillStyle = grad([[0, '#9ad7ff'], [0.5, '#2a7fd4'], [1, '#0b2a6b']]); glow = 'rgba(140,200,255,0.5)'; blur = 24; break;
      case 'vert': ax.fillStyle = grad([[0, '#c8ff6a'], [0.5, '#5bb82a'], [1, '#1d5a0d']]); break;
      case 'rouge': ax.fillStyle = '#d9121b'; glow = 'rgba(255,0,20,0.6)'; blur = 26; break;
      case 'jaune': ax.fillStyle = grad([[0, '#fff7a6'], [0.5, '#f2d93a'], [1, '#b89400']]); glow = 'rgba(255,230,80,0.45)'; blur = 22; break;
      case 'rose': ax.fillStyle = grad([[0, '#ff8fc8'], [0.5, '#ff2f8e'], [1, '#b0004f']]); glow = 'rgba(255,60,150,0.55)'; blur = 22; break;
      case 'sable': ax.fillStyle = grad([[0, '#f2c27a'], [0.5, '#c27a2c'], [1, '#6b3a10']]); glow = 'rgba(220,140,50,0.4)'; blur = 30; break;
      case 'blancGris': ax.fillStyle = grad([[0, '#ffffff'], [0.6, '#c9c9c9'], [1, '#7d7d7d']]); glow = 'rgba(255,255,255,0.35)'; blur = 18; break;
      case 'grisFonce': ax.fillStyle = '#3a3a3a'; break;
      case 'rougeSombre': ax.fillStyle = '#7a0a10'; break;
      case 'gris': ax.fillStyle = '#9a9a9a'; break;
      case 'noir': ax.fillStyle = '#060606'; break;
      default: ax.fillStyle = '#ffffff'; glow = 'rgba(255,255,255,0.55)'; blur = 30;
    }
    ax.fillRect(0, 0, a.width, a.height);
    if (style === 'thermique') { // lignes de balayage façon caméra thermique
      ax.globalCompositeOperation = 'destination-out'; ax.fillStyle = 'rgba(0,0,0,0.55)';
      for (let y = 0; y < a.height; y += Math.max(3, size / 90)) ax.fillRect(0, y, a.width, Math.max(1.2, size / 260));
    }
    let out = a;
    if (glow) { out = mk(a.width, a.height); const ox = out.getContext('2d'); ox.shadowColor = glow; ox.shadowBlur = blur * U; ox.drawImage(a, 0, 0); ox.shadowBlur = 0; ox.drawImage(a, 0, 0); }
    const s = { cv: out, cx: out.width / 2, cy: out.height / 2 };
    spriteCache.set(key, s); return s;
  }

  // ---------- mise en page : mur de mots ----------
  function measureWord(w) {
    ctx.font = F[w.font](w.px);
    w.w = ctx.measureText(w.txt).width + w.px * ITAL[w.font];
    w.h = w.px * CAP[w.font];
  }
  function buildBlock(ws, rnd, scale, opt = {}) {
    const n = ws.length, haut = opt.sec === 'refrainB' || opt.sec === 'mosaique';
    let iFort = 0, best = -1;
    ws.forEach((w, k) => {
      const L = w.txt.replace(/[^A-Z0-9À-Ý\u0621-\u064A]/g, '').length;
      w.petit = PETITS.has(w.txt.replace(/[.,!?]/g, '')) || L <= 2;
      const sc = (w.petit ? 0 : L) + (k === n - 1 ? 2.5 : 0) + rnd() * 2.5;
      if (sc > best) { best = sc; iFort = k; }
    });
    ws.forEach((w, k) => {
      let lvl = w.petit ? 0.33 : 0.6;
      if (k === iFort) lvl = 0.95 + rnd() * 0.25;
      else if (!w.petit && rnd() < 0.18) lvl = 0.82;
      w.font = w.petit ? (rnd() < 0.1 ? 'brush' : 'main') : (rnd() < 0.12 ? 'cond' : rnd() < 0.03 ? 'brush' : 'main');
      if (haut) { w.font = 'bebas'; lvl *= w.petit ? 1.3 : 1.25; }
      else if (w.font === 'cond') lvl *= 1.4;
      w.fort = k === iFort;
      w.px = S * lvl * scale; w.lrot = 0;
    });
    if (opt.pile) return buildPile(ws, rnd, scale, opt.pile === 'bas' ? 1 : -1);
    let vert = null;
    if (n >= 4 && rnd() < 0.3) {
      const c = ws.filter((w, k) => !w.petit && !w.fort && (k === n - 1 || k === 0));
      if (c.length) vert = c[Math.floor(rnd() * c.length)];
    }
    const flow = ws.filter(w => w !== vert), items = [];
    for (let k = 0; k < flow.length;) {
      const w = flow[k];
      if (w.petit && k + 1 < flow.length && flow[k + 1].petit && rnd() < 0.55) { items.push({ ws: [w, flow[k + 1]], stack: true }); k += 2; }
      else { items.push({ ws: [w], stack: false }); k++; }
    }
    const gs = S * 0.06 * scale;
    for (const it of items) {
      it.ws.forEach(measureWord);
      if (it.stack) { it.w = Math.max(...it.ws.map(w => w.w)); it.h = it.ws[0].h + it.ws[1].h + gs; }
      else { it.w = it.ws[0].w; it.h = it.ws[0].h; }
    }
    const gapX = S * 0.15 * scale, gapY = S * 0.13 * scale, maxW = S * scale * (5 + rnd() * 2.8) * (W < H ? 0.5 : 1); // vertical : blocs plus étroits, texte plus gros
    const rows = []; let row = { items: [], w: 0, h: 0 };
    items.forEach((it, idx) => {
      if (row.items.length && row.w + gapX + it.w > maxW) { rows.push(row); row = { items: [], w: 0, h: 0 }; }
      row.w += (row.items.length ? gapX : 0) + it.w; row.h = Math.max(row.h, it.h); row.items.push(it);
      if (it.ws.some(w => w.fort) && idx < items.length - 1 && rnd() < 0.5) { rows.push(row); row = { items: [], w: 0, h: 0 }; }
    });
    if (row.items.length) rows.push(row);
    let y = 0;
    rows.forEach((R, r) => {
      y += R.h; let x = r === 0 ? 0 : (rnd() - 0.35) * S * scale;
      for (const it of R.items) {
        if (it.stack) { const [a, b] = it.ws; a.lx = x; a.ly = y - b.h - gs; b.lx = x + (it.w - b.w) * rnd(); b.ly = y; }
        else { const w = it.ws[0]; w.lx = x; w.ly = w.petit && rnd() < 0.45 ? y - R.h + w.h : y; }
        x += it.w + gapX;
      }
      y += gapY;
    });
    if (ws.some(w => AR.test(w.txt))) for (const R of rows) { // phrase en arabe : ordre de droite à gauche
      const ws2 = R.items.flatMap(it => it.ws), a = Math.min(...ws2.map(w => w.lx)), b = Math.max(...ws2.map(w => w.lx + w.w));
      for (const w of ws2) w.lx = a + b - w.lx - w.w;
      for (let i = 0; i < ws2.length;) { // suite de mots latins (« 10 Juillet ») : ordre gauche → droite conservé
        if (AR.test(ws2[i].txt)) { i++; continue; }
        let j = i; while (j + 1 < ws2.length && !AR.test(ws2[j + 1].txt)) j++;
        if (j > i) { const run = ws2.slice(i, j + 1), L0 = Math.min(...run.map(w => w.lx)); let x = L0;
          const gap = (Math.max(...run.map(w => w.lx + w.w)) - L0 - run.reduce((s2, w) => s2 + w.w, 0)) / (run.length - 1);
          for (const w of run) { w.lx = x; x += w.w + gap; } }
        i = j + 1;
      }
    }
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const w of flow) { x0 = Math.min(x0, w.lx); x1 = Math.max(x1, w.lx + w.w); y0 = Math.min(y0, w.ly - w.h); y1 = Math.max(y1, w.ly); }
    if (vert) { // mot couché à 90° le long du bloc
      const hb = y1 - y0; vert.px = 100; measureWord(vert);
      vert.px = clamp(100 * hb * 0.98 / vert.w, S * 0.3 * scale, S * 1.25 * scale); measureWord(vert);
      vert.lrot = -Math.PI / 2; const gx = S * 0.12 * scale;
      vert.lx = rnd() < 0.6 ? x1 + gx + vert.h : x0 - gx; vert.ly = y1;
      x0 = Math.min(x0, vert.lx - vert.h); x1 = Math.max(x1, vert.lx); y0 = Math.min(y0, vert.ly - vert.w);
    }
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    for (const w of ws) { w.lx -= cx; w.ly -= cy; }
    return { words: ws, w: x1 - x0, h: y1 - y0 };
  }
  // pile : un mot par ligne, la pile monte (le 1er mot chanté est en bas), lignes centrées et décalées
  function buildPile(ws, rnd, scale, dir) {
    const lines = [];
    for (let k = 0; k < ws.length;) {
      const w = ws[k];
      if (w.petit && k + 1 < ws.length && ws[k + 1].petit && rnd() < 0.45) { lines.push([w, ws[k + 1]]); k += 2; } else { lines.push([w]); k++; }
    }
    ws.forEach(w => { w.font = w.petit ? 'main' : (rnd() < 0.15 ? 'cond' : 'main'); w.px = S * scale * (w.petit ? 0.42 : (0.5 + rnd() * 0.22) * (w.fort ? 1.3 : 1)) * (w.font === 'cond' ? 1.35 : 1); w.lrot = 0; measureWord(w); });
    const gx = S * 0.12 * scale, gy = S * 0.11 * scale; let y = 0;
    for (const L of lines) {
      const lw = L.reduce((a, w) => a + w.w, 0) + gx * (L.length - 1), lh = Math.max(...L.map(w => w.h));
      let x = -lw / 2 + (rnd() - 0.5) * S * scale * 0.45;
      if (dir > 0) y += lh;
      for (const w of L) { w.lx = x; w.ly = y - (lh - w.h) * 0.5; x += w.w + gx; }
      if (dir > 0) y += gy; else y -= lh + gy;
    }
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const w of ws) { x0 = Math.min(x0, w.lx); x1 = Math.max(x1, w.lx + w.w); y0 = Math.min(y0, w.ly - w.h); y1 = Math.max(y1, w.ly); }
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    for (const w of ws) { w.lx -= cx; w.ly -= cy; }
    return { words: ws, w: x1 - x0, h: y1 - y0, pile: true, pileDir: dir };
  }
  function extents(B) { const c = Math.abs(Math.cos(B.rot)), s = Math.abs(Math.sin(B.rot)); B.ew = B.w * c + B.h * s; B.eh = B.w * s + B.h * c; }
  function overlaps(list, x, y, ew, eh, m) { return list.some(Q => Math.abs(Q.x - x) < (Q.ew + ew) / 2 + m && Math.abs(Q.y - y) < (Q.eh + eh) / 2 + m); }
  function corners(B, m) {
    const c = Math.cos(B.rot), s = Math.sin(B.rot), hw = B.w / 2 + m, hh = B.h / 2 + m;
    return [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]].map(([x, y]) => [B.x + x * c - y * s, B.y + x * s + y * c]);
  }
  function obbHit(A, B, m) { // axes séparateurs
    const a = corners(A, m), b = corners(B, 0);
    for (const R of [A.rot, A.rot + Math.PI / 2, B.rot, B.rot + Math.PI / 2]) {
      const ax = Math.cos(R), ay = Math.sin(R), pa = a.map(p => p[0] * ax + p[1] * ay), pb = b.map(p => p[0] * ax + p[1] * ay);
      if (Math.max(...pa) < Math.min(...pb) || Math.max(...pb) < Math.min(...pa)) return false;
    }
    return true;
  }
  function placeChain(cl, B, rnd) {
    B.chain = true;
    if (!cl.blocks.length) { B.rot = 0; extents(B); B.x = cl.ox; B.y = cl.oy; cl.blocks.push(B); return; }
    const Pv = cl.blocks[cl.blocks.length - 1], gap = S * 0.16;
    const turns = [[0, 0.22], [30 * DEG, 0.2], [-30 * DEG, 0.18], [90 * DEG, 0.2], [-90 * DEG, 0.2]];
    for (let k = 0; k < 80; k++) {
      let rot = Pv.rot + pick(rnd, turns);
      if (Math.abs(rot) > 95 * DEG) continue;
      const c = Math.cos(Pv.rot), s = Math.sin(Pv.rot), ex = Pv.x + c * Pv.w / 2, ey = Pv.y + s * Pv.w / 2;
      const c2 = Math.cos(rot), s2 = Math.sin(rot), turned = Math.abs(rot - Pv.rot) > 0.1;
      const off = turned ? (rot > Pv.rot ? 1 : -1) * (B.h * 0.5 - Pv.h * 0.2) : (rnd() - 0.5) * B.h * 0.6;
      const along = gap * (1 + k * 0.05) + B.w / 2 - (turned ? Math.min(B.w * 0.25, Pv.h) : 0);
      const T = { rot, w: B.w, h: B.h, x: ex + c2 * along - s2 * off, y: ey + s2 * along + c2 * off };
      if (!cl.blocks.some(Q => obbHit(Q, T, S * 0.05))) { B.rot = rot; B.x = T.x; B.y = T.y; extents(B); cl.blocks.push(B); return; }
    }
    B.chain = false; placeInCluster(cl, B, rnd);
  }
  function placeInCluster(cl, B, rnd) {
    B.rot = pick(rnd, [[0, 0.7], [-Math.PI / 2, 0.08], [Math.PI / 2, 0.05], [(rnd() < 0.5 ? -1 : 1) * (4 + rnd() * 7) * DEG, 0.17]]);
    extents(B);
    if (!cl.blocks.length) { B.x = cl.ox; B.y = cl.oy; cl.blocks.push(B); return; }
    const Pv = cl.blocks[cl.blocks.length - 1], gap = S * 0.32;
    for (let k = 0; k < 60; k++) {
      const dir = pick(rnd, [['d', 3], ['b', 3], ['h', 1.2], ['g', 0.8], ['bd', 1.5]]), m = 1 + k * 0.1;
      let x, y;
      if (dir === 'd') { x = Pv.x + Pv.ew / 2 + gap * m + B.ew / 2; y = Pv.y + (rnd() - 0.5) * Pv.eh * 0.8; }
      else if (dir === 'g') { x = Pv.x - Pv.ew / 2 - gap * m - B.ew / 2; y = Pv.y + (rnd() - 0.5) * Pv.eh * 0.8; }
      else if (dir === 'b') { y = Pv.y + Pv.eh / 2 + gap * m + B.eh / 2; x = Pv.x + (rnd() - 0.5) * Pv.ew * 0.7; }
      else if (dir === 'h') { y = Pv.y - Pv.eh / 2 - gap * m - B.eh / 2; x = Pv.x + (rnd() - 0.5) * Pv.ew * 0.7; }
      else { x = Pv.x + Pv.ew * 0.3 + B.ew * 0.3; y = Pv.y + Pv.eh / 2 + gap * m + B.eh / 2; }
      if (!overlaps(cl.blocks, x, y, B.ew, B.eh, gap * 0.5)) { B.x = x; B.y = y; cl.blocks.push(B); return; }
    }
    B.x = Math.max(...cl.blocks.map(Q => Q.x + Q.ew / 2)) + gap + B.ew / 2; B.y = Pv.y; cl.blocks.push(B);
  }

  // ---------- mosaïque finale : initiales géantes remplies de mots ----------
  function buildMosaic(cl, rnd) {
    const M = P.mosaique, txt = M.lettres;
    const mw = 1400, mh = 760, m = mk(mw, mh), mx = m.getContext('2d');
    let px = Math.round(mh * 0.92 / CAP.cond); mx.font = F.cond(px); mx.letterSpacing = '30px';
    while (mx.measureText(txt).width > mw * 0.9) { px -= 10; mx.font = F.cond(px); }
    const tw = mx.measureText(txt).width;
    mx.fillStyle = '#fff'; mx.fillText(txt, (mw - tw) / 2, mh / 2 + px * CAP.cond / 2);
    const data = mx.getImageData(0, 0, mw, mh).data;
    const k = 3.6; // unités monde par pixel de masque
    const WW = mw * k, HH = mh * k, ox = cl.ox - WW / 2, oy = cl.oy - HH / 2;
    const inside = (x, y) => { const i = Math.floor((x - ox) / k), j = Math.floor((y - oy) / k); return i >= 0 && j >= 0 && i < mw && j < mh && data[(j * mw + i) * 4 + 3] > 128; };
    const rectIn = (x, y, ew, eh) => { for (let a = 0; a <= 4; a++) for (let b = 0; b <= 3; b++) if (!inside(x - ew / 2 + ew * a / 4, y - eh / 2 + eh * b / 3)) return false; return true; };
    const pts = []; for (let j = 0; j < mh; j += 6) for (let i = 0; i < mw; i += 6) if (data[(j * mw + i) * 4 + 3] > 128) pts.push([ox + i * k, oy + j * k]);
    cl.mos = { ox, oy, WW, HH, inside, rectIn, mask: m, cx: cl.ox, cy: cl.oy, fillers: [] };
    let prev = [ox, oy + HH * 0.3];
    cl.placeMosaic = (B) => {
      const order = pts.map(p => [p, (p[0] - prev[0]) ** 2 + (p[1] - prev[1]) ** 2]).sort((a, b) => a[1] - b[1]);
      for (const rot of rnd() < 0.35 ? [-Math.PI / 2, 0] : [0, -Math.PI / 2]) {
        B.rot = rot; extents(B);
        for (const [[x, y]] of order) {
          if (rectIn(x, y, B.ew, B.eh) && !overlaps(cl.blocks, x, y, B.ew, B.eh, S * 0.06)) { B.x = x; B.y = y; cl.blocks.push(B); prev = [x, y]; return true; }
        }
      }
      return false;
    };
  }
  function fillMosaic(cl, rnd, pool) {
    const mo = cl.mos, list = [];
    const all = cl.blocks.slice();
    for (let n = 0; n < 12000 && list.length < 520; n++) {
      const x = mo.ox + rnd() * mo.WW, y = mo.oy + rnd() * mo.HH;
      if (!mo.inside(x, y)) continue;
      const big = n < 6000; // d'abord de gros mots, puis on comble les trous avec des petits
      const w = { txt: pool[Math.floor(rnd() * pool.length)], font: rnd() < 0.6 ? 'bebas' : 'main', px: S * 0.8 * (big ? 0.75 + rnd() * 0.9 : 0.35 + rnd() * 0.3) };
      measureWord(w);
      const B = { w: w.w, h: w.h, rot: rnd() < 0.3 ? -Math.PI / 2 : 0 }; extents(B);
      if (mo.rectIn(x, y, B.ew, B.eh) && !overlaps(all, x, y, B.ew, B.eh, S * 0.03)) { B.x = x; B.y = y; B.word = w; all.push(B); list.push(B); }
    }
    // calque pré-rendu (contours néon rouges + lettres sombres derrière)
    const LW = 3600, sc = LW / mo.WW, LH = Math.ceil(mo.HH * sc), L = mk(LW, LH), lx = L.getContext('2d');
    lx.shadowColor = 'rgba(200,0,15,0.6)'; lx.shadowBlur = 20; lx.drawImage(tint(mo.mask, '#120102'), 0, 0, LW, LH);
    lx.shadowColor = 'rgba(255,0,20,0.9)'; lx.shadowBlur = 5;
    for (const B of list) {
      lx.save(); lx.translate((B.x - mo.ox) * sc, (B.y - mo.oy) * sc); lx.rotate(B.rot); lx.scale(sc, sc);
      lx.font = F[B.word.font](B.word.px); lx.fillStyle = 'rgba(60,0,4,0.9)'; lx.fillText(B.word.txt, -B.word.w / 2, B.word.h / 2);
      lx.lineWidth = 6 / sc * 0.35; lx.strokeStyle = 'rgba(255,60,70,1)';
      lx.strokeText(B.word.txt, -B.word.w / 2, B.word.h / 2); lx.restore();
    }
    mo.layer = L; mo.sc = sc;
  }

  // ---------- images / effets calés sur un mot : "sur": "FAUCON" (option "apres": t, "decal", "duree") ----------
  function resolveCues(mots) {
    const nm = x => String(x).toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Z0-9$\u0621-\u064A]/g, '');
    const ph0 = {}; for (const w of mots) if (ph0[w.phrase] === undefined || w.t0 < ph0[w.phrase]) ph0[w.phrase] = w.t0;
    for (const cue of [...(P.images || []), ...(P.effets || [])]) {
      if (cue.temps) { cue.t0 = cue.temps[0]; cue.t1 = cue.temps[1]; continue; } // cri / adlib : juste le temps où il est dit
      if (!cue.sur) continue;
      const k = nm(cue.sur), after = cue.apres || 0;
      const m = mots.find(w => w.t0 >= after && nm(w.txt) === k) || mots.find(w => w.t0 >= after && nm(w.txt).includes(k));
      if (!m) { console.warn('mot introuvable pour', cue.sur); cue.t0 = cue.t1 = -1; continue; }
      cue.t0 = m.t0 + (cue.decal || 0); cue._ph = m.phrase;
      if (P.anciens_mots !== 'garder' && ph0[m.phrase] !== undefined) cue.t0 = Math.max(cue.t0, ph0[m.phrase]);
      cue.t1 = cue.t0 + (cue.duree || 1.6);
      const tn = ph0[m.phrase + 1]; // norme 6 : rien ne reste sur la phrase suivante
      if (tn !== undefined && !['plein', 'titre', 'glitchrgb'].includes(cue.type) && P.anciens_mots !== 'garder') cue.t1 = Math.max(Math.min(cue.t1, tn), Math.min(cue.t1, cue.t0 + 0.3));
    }
  }


  // ---------- rythme variable des sous-titres (comme le clip de référence) ----------
  // Le débit suit le son : passages rapides = mots groupés par 2-3 qui tombent ensemble, animations sèches,
  // caméra qui saute par groupe ; mots tenus / passages calmes = entrée lente, caméra qui pousse doucement.
  function rythmeVariable() {
    if (P.rythme_variable === false) return;
    const E = (P.rythme && P.rythme.energie_10hz) || [], tri = [...E].sort((a, b) => a - b);
    const lo = tri[Math.floor(tri.length * 0.2)] || 0, hi = tri[Math.floor(tri.length * 0.9)] || 1;
    const en = t => clamp(((E[Math.round(t * 10)] ?? 0.5) - lo) / Math.max(1e-6, hi - lo), 0, 1);
    const M = st.mots, R = P.rythme_reglages || {};
    const vite = R.vite ?? 0.19, lent = R.lent ?? 0.5, maxG = R.groupe ?? 3;
    let g = null;
    M.forEach((w, i) => {
      const prev = M[i - 1], next = M[i + 1];
      const gap = prev ? w.t0 - prev.t0 : 9, hold = next ? next.t0 - w.t0 : 9, e = en(w.t0);
      const k = lerp(1.35, 0.8, e); // son calme = plus lent, son fort = plus sec
      w.vit = 'normal';
      if (gap < vite && hold < vite * 1.3 && prev && prev.block === w.block && !w.block.pile) {
        if (g && g.lead === prev.grpLead && g.n < maxG) { w.vit = 'rapide'; w.grp = g.lead; g.n++; }
        else if (!prev.grp) { g = { lead: prev, n: 2 }; prev.vit = 'rapide'; prev.grpLead = prev; w.vit = 'rapide'; w.grp = prev; w.grpLead = prev; }
        else g = null;
        if (w.grp) { w.grpLead = w.grp; w.t0 = Math.max(w.grp.t0 + 0.035 * (g ? g.n - 1 : 1), Math.min(w.t0, w.grp.t0 + 0.09)); }
      } else if (hold > lent || (e < 0.25 && hold > lent * 0.6)) w.vit = 'lent';
      if (w.vit === 'rapide') { w.dur = 0.075; if (w.anim === 'vol' || w.anim === 'glisse') w.anim = 'ecrase'; }
      else if (w.vit === 'lent') { w.dur = clamp(0.26 * k, 0.2, 0.38); if (w.anim !== 'vol' && w.anim !== 'chute') w.anim = w.fort ? 'grandit' : w.anim; w.pousse = clamp(hold, 0.5, 2.5); }
      else w.dur = (AD[w.anim] || 0.13) * k;
    });
    for (let i = 1; i < M.length; i++) if (M[i].t0 < M[i - 1].t0) M[i].t0 = M[i - 1].t0; // ordre conservé
  }

  // ---------- préparation ----------
  function setup() {
    const rnd = mulberry32(P.graine || 7);
    const sections = P.sections || [];
    const secAt = t => sections.find(s => t >= s.t0 && t < s.t1) || { style: 'couplet' };
    const norm = x => String(x).toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Z0-9$\u0621-\u064A]/g, '');
    const remp = P.remplacements || {};
    const mots = P.mots.map((m, i) => { let txt = String(m.txt).toUpperCase().replace(/’/g, "'").replace(/[,.!?;:]+$/, ''); const k = norm(txt); if (remp[k]) txt = txt.replace(new RegExp(k.split('').join("[^A-Z0-9$]*")), remp[k]); return { ...m, i, txt }; });
    mots.forEach((w, i) => { const nx = mots[i + 1]; w.tEnd = nx ? Math.min(nx.t0, w.t1 + 0.8) : w.t1 + 0.8; });
    st.mots = mots; st.blocks = [];
    resolveCues(mots);
    const phrases = []; mots.forEach(w => { const last = phrases[phrases.length - 1]; if (!last || last[0].phrase !== w.phrase) phrases.push([w]); else last.push(w); });
    const pool = mots.filter(w => !P.mosaique || w.t0 < P.mosaique.t0).map(w => w.txt); // jamais un mot pas encore chanté dans la mosaïque
    const feu = new Set((P.feu || []).map(norm)), icoL = P.lettres_icones || {};
    let cl = null, clCount = 0, cap = 0, lastSec = null;
    const newCluster = (mos) => { clCount++; cl = { ox: clCount * 40000, oy: (clCount % 2) * 9000, blocks: [], id: clCount, chain: rnd() < (P.part_chaines ?? 0.3) }; const pm = P.phrases_par_mur || [2, 3]; cap = pm[0] + Math.floor(rnd() * (pm[1] - pm[0] + 1)); if (mos) buildMosaic(cl, rnd); return cl; };
    for (const ph of phrases) {
      const sec = secAt(ph[0].t0), s = sec.style, isMos = s === 'mosaique' && P.mosaique, isRef = s === 'refrain' || s === 'refrainB';
      const sameFamily = lastSec === sec;
      if (!cl || !sameFamily || (!cl.mos && cl.blocks.length >= cap)) newCluster(isMos);
      lastSec = sec;
      let B;
      if (isMos) {
        let sc = 0.6, ok = false;
        for (let k = 0; k < 4 && !ok; k++, sc *= 0.82) { B = buildBlock(ph, rnd, sc, { sec: s }); ok = cl.placeMosaic(B); }
        if (!ok) { B.rot = 0; extents(B); B.x = cl.mos.ox + cl.mos.WW + B.ew; B.y = cl.oy; cl.blocks.push(B); }
      } else {
        const forced = (P.piles || {})[ph[0].phrase];
        const pile = forced ? forced : s === 'couplet' && ph.length >= 3 && ph.length <= 8 && rnd() < (P.part_piles ?? 0.15) ? (rnd() < 0.5 ? 'haut' : 'bas') : null;
        B = buildBlock(ph, rnd, 1, { sec: s, pile });
        if (isRef || (cl.chain && !B.pile)) placeChain(cl, B, rnd); else placeInCluster(cl, B, rnd);
      }
      B.cluster = cl; B.idx = st.blocks.length; B.sec = s; st.blocks.push(B);
      B.r = Math.hypot(B.w, B.h) / 2;
      ph.forEach((w, k) => {
        w.block = B;
        const n = norm(w.txt);
        if (B.pile) { w.anim = k === 0 ? 'pop' : B.pileDir > 0 ? 'vol' : 'chute'; w.volR = -(6 + rnd() * 10) * DEG; w.volA = Math.PI / 2; }
        else if (isRef || isMos) w.anim = pick(rnd, [['vol', 0.45], ['grandit', 0.3], ['pop', 0.25]]);
        else w.anim = pick(rnd, [['vol', 0.32], ['pop', 0.3], ['ecrase', 0.18], ['glisse', 0.2]]);
        if (w.anim === 'vol') { w.volA = pick(rnd, [[0, 3], [Math.PI / 2, 2], [Math.PI / 4, 2], [-Math.PI / 2, 1], [Math.PI, 0.6]]); w.volR = (rnd() - 0.5) * 50 * DEG; }
        if (s === 'refrain') { w.act = feu.has(n) ? 'feu' : 'blancRouge'; w.arch = feu.has(n) ? 'feu' : 'blancRouge'; }
        else if (s === 'refrainB' || s === 'mosaique') { w.act = feu.has(n) ? 'feu' : 'neonVif'; w.arch = pick(rnd, [['neon', 0.85], ['contourBlanc', 0.15]]); }
        else if (B.pile) { w.act = w.fort && rnd() < 0.35 ? 'rouge' : 'blanc'; w.arch = pick(rnd, [['gris', 0.6], ['grisFonce', 0.15], ['rougeSombre', 0.25]]); }
        else { w.act = feu.has(n) ? 'feu' : w.fort ? pick(rnd, [['blanc', 0.7], ['rouge', 0.3]]) : 'blanc'; w.arch = pick(rnd, [['gris', 0.34], ['rougeSombre', 0.3], ['contourRouge', 0.18], ['contourBlanc', 0.1], ['grisFonce', 0.08]]); }
        if (ph.some(x => x.voix)) { // dialogue entre deux rappeurs : une couleur par voix, partout dans la phrase
          if (w.voix === 'B') { w.act = 'voixB'; w.arch = 'gris'; } else { w.act = 'rouge'; w.arch = 'rougeSombre'; }
        }
        if (P.survol && w.t0 >= P.survol.t1) w.anim = 'ecrase'; // après le survol : le mot claque pile quand on l'entend
        w.camTurn = w.lrot && rnd() < 0.5;
        // lettre remplacée par une icône (FAUC◉N) ou lettre d'accent d'une autre couleur
        ctx.font = F[w.font](w.px);
        const ic = icoL[n];
        if (ic) { const lt = ic.lettre || 'O', i = w.txt.indexOf(lt, 1); if (i > 0) w.ico = { i, name: ic.icone || ic, x0: ctx.measureText(w.txt.slice(0, i)).width, x1: ctx.measureText(w.txt.slice(0, i + 1)).width }; }
        const L = w.txt.length;
        if (!w.ico && !w.petit && L >= 4 && s === 'couplet' && rnd() < (P.part_accents ?? 0.22)) {
          let i = 1 + Math.floor(rnd() * (L - 2)); if (!/[A-ZÀ-Ý]/.test(w.txt[i])) i = 1;
          w.acc = { i, x0: ctx.measureText(w.txt.slice(0, i)).width };
        }
      });
    }
    for (const c of new Set(st.blocks.map(b => b.cluster))) if (c.mos) fillMosaic(c, rnd, pool);
    st.mosCluster = st.blocks.map(b => b.cluster).find(c => c.mos) || null;
    const nmD = x => String(x).toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Z0-9]/g, '');
    for (const d of P.danseurs || []) { const m = mots.find(w => w.t0 >= (d.apres || 0) && nmD(w.txt) === nmD(d.sur)); if (m) m.danse = d; }
    rythmeVariable();
    buildCamera();
    if (P.placement_auto !== false) placeImages();
    st.kicks = ((P.rythme && P.rythme.kicks) || []).filter(k => k.f > 0.3);
    st.beats = ((P.rythme && P.rythme.beats) || []).map(t => ({ t }));
    // titres usés
    { // titre : taille réduite pour tenir dans la zone sûre (vertical : 90 % de la largeur utile)
      let px = Math.round(190 * U); ctx.font = F.main(px); const tw = ctx.measureText(P.titre || '').width * 1.15;
      if (tw > SW * 0.9) px = Math.floor(px * SW * 0.9 / tw);
      st.titreSpr = distressed(P.titre || '', 'main', px, P.palette ? '#f4f4f4' : '#c4121a', 3);
    }
    st.monoSpr = (() => { const px = Math.round(400 * U); ctx.font = F.brush(px); const w = ctx.measureText(P.monogramme || '').width; const c = mk(w + px * 0.6, px * 1.6), x = c.getContext('2d'); x.font = F.brush(px); x.fillStyle = '#fff'; x.fillText(P.monogramme || '', px * 0.3, px * 1.15); return c; })();
    st.monoT = { cyan: tint(st.monoSpr, '#6ff7ff'), rouge: tint(st.monoSpr, '#ff2020'), bleu: tint(st.monoSpr, '#2a4bff') };
    // recap : coupes calées sur les temps forts
    st.recap = [];
    if (P.recap) {
      const bt = st.beats.map(b => b.t).filter(t => t >= P.recap[0] && t < P.recap[1]);
      const cuts = [P.recap[0], ...bt.filter((t, i) => i % 1 === 0 && t > P.recap[0] + 0.2), P.recap[1]];
      const srcs = [...(P.images || []).map(i => i.t0 + 0.5), ...st.blocks.filter((b, i) => i % 3 === 1).map(b => b.words[b.words.length - 1].t0 + 0.12)].filter(t => t > 17 && t < (P.mosaique ? P.mosaique.dezoom[0] : 1e9));
      for (let i = 0; i < cuts.length - 1; i++) st.recap.push({ t: cuts[i], t1: cuts[i + 1], src: srcs[Math.floor(rnd() * srcs.length)] });
    }
    // flashs : changements de section et de groupe
    st.flashes = st.cams.filter(k => k.cut).map(k => ({ t: k.t, c: '255,255,255' }));
    if (P.transitions_graphiques !== false) { // balayage d'aplat sur 2 coupes sur 3 (le clip de référence : ~65 % de transitions graphiques)
      const rr = mulberry32((P.graine || 7) + 99), intro = introFin();
      st.cams.filter(k => k.cut && k.t > intro + 0.3).forEach((k, i) => {
        if (rr() > 0.66) return;
        const dir = rr() < 0.5 ? -1 : 1;
        (P.effets = P.effets || []).push({ type: 'aplat', t0: k.t - 0.1, t1: k.t + 0.16, x: dir < 0 ? 0.3 : 0.7, y: 0.5, w: 0.5, h: 1.9, rot: dir * (18 + rr() * 14), couleur: rr() < 0.75 ? '#c0121b' : '#e8e8e8', auto: true });
      });
    }
    st.recap.forEach(r => st.flashes.push({ t: r.t, c: '255,40,40' }));
    st.flashes.sort((a, b) => a.t - b.t);
  }

  // ---------- caméra ----------
  function wordCenter(w) {
    const B = w.block, lx = w.lrot ? w.lx - w.h / 2 : w.lx + w.w / 2, ly = w.lrot ? w.ly - w.w / 2 : w.ly - w.h / 2;
    const c = Math.cos(B.rot), s = Math.sin(B.rot); return [B.x + lx * c - ly * s, B.y + lx * s + ly * c];
  }
  function target(w) {
    const B = w.block, small = !B.chain && Math.abs(B.rot) < 0.3 && B.rot !== 0;
    let r = small ? -B.rot * 0.45 : -B.rot;
    if (w.camTurn) r = -(B.rot + w.lrot);
    const rel = r + B.rot, cr = Math.abs(Math.cos(rel)), sr = Math.abs(Math.sin(rel));
    const bw = B.w * cr + B.h * sr, bh = B.w * sr + B.h * cr;
    const wr = r + B.rot + w.lrot, cw = Math.abs(Math.cos(wr)), sw = Math.abs(Math.sin(wr));
    const ww = w.w * cw + w.h * sw, wh = w.w * sw + w.h * cw;
    const vert = W < H; // format vertical : le mot chanté ne doit pas toucher les bords
    const zB = Math.min(0.78 * SW / bw, 0.68 * SH / bh), zW = Math.min(0.8 * SW / ww, (P.hauteur_mot ?? 0.4) * Math.min(W, H) / wh);
    const fm = P.zoom_mot ?? 0.7; // 0 = cadre la phrase entière, 1 = cadre le mot chanté
    const z = Math.exp(lerp(Math.log(zB), Math.log(Math.min(zW, zB * (vert ? 2.2 : 2.6))), fm));
    const [wx, wy] = wordCenter(w);
    const fx = vert ? lerp(0.7, 0.95, P.zoom_mot ?? 0.7) : lerp(0.55, 0.85, P.zoom_mot ?? 0.7); // vertical : mot chanté bien centré
    return { x: lerp(B.x, wx, fx), y: lerp(B.y, wy, fx), z, r };
  }
  function groupTarget(w) { // vertical : la caméra cadre tout le groupe de mots rapides (sinon les mots suivants sortent de l'écran étroit)
    const tg = target(w), mem = st.mots.filter(m => m.grp === w); if (!mem.length) return tg;
    const c = Math.cos(tg.r), s = Math.sin(tg.r); let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
    for (const m of [w, ...mem]) {
      const [mx, my] = wordCenter(m), u = mx * c - my * s, v = mx * s + my * c, a = tg.r + m.block.rot + m.lrot;
      const hw = (m.w * Math.abs(Math.cos(a)) + m.h * Math.abs(Math.sin(a))) / 2, hh = (m.w * Math.abs(Math.sin(a)) + m.h * Math.abs(Math.cos(a))) / 2;
      u0 = Math.min(u0, u - hw); u1 = Math.max(u1, u + hw); v0 = Math.min(v0, v - hh); v1 = Math.max(v1, v + hh);
    }
    const uc = (u0 + u1) / 2, vc = (v0 + v1) / 2;
    return { x: uc * c + vc * s, y: -uc * s + vc * c, z: Math.min(tg.z, 0.82 * W / (u1 - u0), 0.5 * H / (v1 - v0)), r: tg.r };
  }
  function buildCamera() {
    const K = [];
    let prev = null;
    const dz = P.mosaique && P.mosaique.dezoom;
    for (const w of st.mots) {
      if (dz && w.t0 >= dz[0]) break;
      if (w.grp && !(prev && prev.block.cluster !== w.block.cluster)) { continue; } // mot groupé : la caméra reste sur le groupe
      const cut = !prev || prev.block.cluster !== w.block.cluster;
      const same = prev && prev.block === w.block;
      const ch = !cut && !same && w.block.chain; // virage de la chaîne : la caméra tourne pendant que le mot arrive
      const f = w.vit === 'rapide' ? 0.65 : w.vit === 'lent' ? 1.7 : 1;
      K.push({ t: w.t0 - (cut ? 0 : ch ? 0.22 : 0.05), d: cut ? 0 : (same ? 0.16 : ch ? 0.42 : 0.26) * (ch ? 1 : f), to: W < H ? groupTarget(w) : target(w), cut, whip: !same && !cut && !ch && w.vit !== 'lent', ease: ch ? eInOutCubic : w.vit === 'lent' ? eInOutCubic : null, pousse: w.pousse });
      prev = w;
    }
    if (dz && st.mosCluster) {
      const mo = st.mosCluster.mos;
      K.push({ t: dz[0], d: dz[1] - dz[0], to: { x: mo.cx, y: mo.cy, z: Math.min(1.0 * W / mo.WW, 1.0 * H / mo.HH), r: 0 }, cut: false, ease: eInOutCubic, hold: true });
    }
    const SV = P.survol; // survol : la caméra recule et file au-dessus des mots déjà chantés, puis plonge dans la mosaïque
    if (SV && st.mosCluster) {
      const clusters = []; for (const B of st.blocks) if (B.words[0].t0 < SV.t0 && !B.cluster.mos && !clusters.includes(B.cluster)) clusters.push(B.cluster);
      const coups = SV.coups || [], n = Math.max(1, coups.length - 1), pris = clusters.slice(-n).reverse();
      const vue = cl => { let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
        for (const B of st.blocks) if (B.cluster === cl && B.words[0].t0 < SV.t0) { x0 = Math.min(x0, B.x - B.ew / 2); x1 = Math.max(x1, B.x + B.ew / 2); y0 = Math.min(y0, B.y - B.eh / 2); y1 = Math.max(y1, B.y + B.eh / 2); }
        return { x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: Math.min(0.95 * SW / (x1 - x0), 0.95 * SH / (y1 - y0)), r: 0 }; };
      K.push({ t: SV.t0, d: 0.42, recul: 0.32, ease: eInOutCubic });
      pris.forEach((cl, i) => K.push({ t: (coups[i] ?? SV.t0 + 0.45 * (i + 1)) - 0.09, d: 0.18, to: vue(cl), whip: true })); // saut rapide (flou) puis on plane au-dessus des mots
      const mo = st.mosCluster.mos;
      const tl = (coups[coups.length - 1] ?? SV.t1 - 0.45) - 0.09, zf = Math.min(0.9 * SW / mo.WW, 0.9 * SH / mo.HH);
      K.push({ t: tl, d: 0.1, to: { x: mo.cx, y: mo.cy, z: zf, r: 0 }, whip: true, plonge: true }); // saut sur le « L2B » géant vu de loin
      K.push({ t: tl + 0.1, d: SV.t1 - tl - 0.1, to: { x: mo.cx, y: mo.cy, z: zf * 2.4, r: 0 }, ease: t => t * t * t, plonge: true }); // puis on plonge dedans
      K.sort((a, b) => a.t - b.t);
      const apres = K.find(k => k.t >= SV.t1 - 0.1 && !k.plonge); if (apres) { apres.cut = false; apres.d = 0.14; apres.ease = eInOutCubic; }
    }
    K.forEach((k, i) => {
      k.from = i === 0 ? (k.to || { x: 0, y: 0, z: 1, r: 0 }) : evalK(K[i - 1], k.t);
      if (k.recul) k.to = { x: k.from.x, y: k.from.y, z: k.from.z * k.recul, r: 0 };
    });
    st.cams = K;
  }
  function evalK(k, t) {
    const p = k.d > 0 ? clamp((t - k.t) / k.d, 0, 1) : 1, e = (k.ease || eInOutExpo)(p);
    const a = k.from || k.to, b = k.to;
    const s = { x: lerp(a.x, b.x, e), y: lerp(a.y, b.y, e), z: Math.exp(lerp(Math.log(a.z), Math.log(b.z), e)), r: a.r + angDiff(a.r, b.r) * e };
    if (k.whip) s.z *= 1 - 0.14 * Math.sin(Math.PI * p);
    const after = Math.max(0, t - k.t - k.d);
    s.z *= k.hold ? 1 - Math.min(0.06, after * 0.02) : k.pousse ? 1 + Math.min(0.12, after * 0.07) : 1 + Math.min(0.05, after * 0.03); // mot tenu : la caméra pousse
    return s;
  }
  // ---------- placement des images (norme 4) : le mot chanté n'est jamais caché ----------
  // boîte écran du mot chanté (et de son groupe de mots rapides) au temps t
  function motBox(t) {
    const iw = lastIdx(st.mots, t, 't0'); if (iw < 0) return null;
    const w = st.mots[iw], lead = w.grp || w, ws = [lead, ...st.mots.filter(m => m.grp === lead)];
    const cam = camAt(t), c = Math.cos(cam.r), s = Math.sin(cam.r);
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (const m of ws) {
      const [wx, wy] = wordCenter(m), dx = (wx - cam.x) * cam.z, dy = (wy - cam.y) * cam.z;
      const sx = OX + dx * c - dy * s, sy = OY + dx * s + dy * c, a = cam.r + m.block.rot + m.lrot;
      const hw = (m.w * Math.abs(Math.cos(a)) + m.h * Math.abs(Math.sin(a))) / 2 * cam.z, hh = (m.w * Math.abs(Math.sin(a)) + m.h * Math.abs(Math.cos(a))) / 2 * cam.z;
      x0 = Math.min(x0, sx - hw); x1 = Math.max(x1, sx + hw); y0 = Math.min(y0, sy - hh); y1 = Math.max(y1, sy + hh);
    }
    return { x0, x1, y0, y1 };
  }
  function placeImages() {
    const L = (P.images || []).filter(im => im.t0 >= 0).sort((a, b) => a.t0 - b.t0), M = 0.05 * H;
    const actifs = [];
    for (const im of L) {
      const sz = Math.round(im.taille * Math.min(W, H)), spr = im.photo ? photoSprite(im, sz) : sprite(im.icone, im.style, sz); if (!spr) continue;
      const hw = spr.cv.width / 2 * 1.06, hh = spr.cv.height / 2 * 1.06;
      // photos et grandes images : derrière le texte, assombries si elles passent sous le mot
      if (im.photo || (2 * hw) * (2 * hh) > 0.3 * W * H) { im.couche = 'fond'; im._grand = true; }
      // 2 images à la fois au maximum : la plus ancienne s'en va
      for (let k = actifs.length - 1; k >= 0; k--) if (actifs[k].t1 <= im.t0) actifs.splice(k, 1);
      while (actifs.length >= 2) { const o = actifs.shift(); o.t1 = Math.max(o.t0 + 0.3, im.t0 + 0.08); }
      actifs.push(im);
      if (im._grand) { // grand logo/image derrière le texte : son centre reste dans la zone sûre (jamais sous la légende ni sous les boutons)
        if (W < H) { im.x = clamp(im.x * W, ZS.g * W + hw * 0.3, (1 - ZS.d) * W - hw * 0.3) / W; im.y = clamp(im.y * H, ZS.h * H + hh * 0.3, (1 - ZS.b) * H - hh * 0.3) / H; }
        continue;
      }
      // icônes : poussées hors de la boîte du mot chanté + marge (calcul fait une fois, au moment où l'image apparaît)
      let x = im.x * W, y = im.y * H;
      x = clamp(x, ZS.g * W + hw * 0.75, (1 - ZS.d) * W - hw * 0.75); y = clamp(y, ZS.h * H + hh * 0.75, (1 - ZS.b) * H - hh * 0.75);
      for (const tr of [im.t0 + 0.3, im.t0 + 0.8]) {
        const b = motBox(Math.min(tr, im.t1 - 0.05)); if (!b) continue;
        const X0 = b.x0 - M - hw, X1 = b.x1 + M + hw, Y0 = b.y0 - M - hh, Y1 = b.y1 + M + hh;
        if (x <= X0 || x >= X1 || y <= Y0 || y >= Y1) continue;
        const cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2;
        const opts = [
          { x: x < cx ? X0 : X1, y }, { x: x < cx ? X1 : X0, y },
          { x, y: y < cy ? Y0 : Y1 }, { x, y: y < cy ? Y1 : Y0 }];
        const inside = o => o.x - hw * 0.75 >= ZS.g * W && o.x + hw * 0.75 <= (1 - ZS.d) * W && o.y - hh * 0.75 >= ZS.h * H && o.y + hh * 0.75 <= (1 - ZS.b) * H;
        let best = null, bd = Infinity;
        for (const o of opts) { const d = Math.hypot(o.x - x, o.y - y); if (inside(o) && d < bd) { bd = d; best = o; } }
        if (best) { x = best.x; y = best.y; } else { im.couche = 'fond'; im._grand = true; break; }
      }
      im.x = x / W; im.y = y / H;
    }
  }
  function camAt(t) {
    const K = st.cams; if (!K.length) return { x: 0, y: 0, z: 1, r: 0 };
    const i = Math.max(0, lastIdx(K, t)); return evalK(K[i], t);
  }
  function punchAt(t) {
    const K = st.kicks; let i = lastIdx(K, t), p = 0;
    for (; i >= 0 && t - K[i].t < 0.4; i--) p += K[i].f * Math.exp(-(t - K[i].t) / 0.09);
    return Math.min(p, 1.4);
  }

  // ---------- dessin des mots ----------
  function T(c, w, mode) { // texte du mot, en sautant la lettre remplacée par une icône
    const f = mode === 's' ? (x, s) => c.strokeText(s, x, 0) : (x, s) => c.fillText(s, x, 0);
    if (w.ico) { f(0, w.txt.slice(0, w.ico.i)); f(w.ico.x1, w.txt.slice(w.ico.i + 1)); } else f(0, w.txt);
  }
  function accent(c, w, col) { if (w.acc) { c.fillStyle = col; c.fillText(w.txt[w.acc.i], w.acc.x0, 0); } }
  function glowText(c, w, fill, glow, blur, a) {
    c.globalAlpha = a; c.fillStyle = fill; c.shadowColor = glow;
    c.shadowBlur = blur * 1.6 * U; T(c, w, 'f');
    c.shadowBlur = blur * 0.5 * U; T(c, w, 'f'); c.shadowBlur = 0;
  }
  function drawActive(c, w, a, lw) {
    if (w.act === 'feu') {
      const g = c.createLinearGradient(0, -w.h, 0, 0);
      g.addColorStop(0, '#fff45c'); g.addColorStop(0.45, '#ffb000'); g.addColorStop(0.8, '#ff3a00'); g.addColorStop(1, '#c80010');
      glowText(c, w, g, 'rgba(255,110,0,0.9)', 24, a);
      c.lineWidth = 2 * lw; c.strokeStyle = 'rgba(70,0,0,0.9)'; T(c, w, 's');
    } else if (w.act === 'voixB') { glowText(c, w, '#ffffff', 'rgba(255,255,255,0.95)', 30, a); c.lineWidth = 2.2 * lw; c.strokeStyle = 'rgba(20,20,20,0.9)'; T(c, w, 's'); }
    else if (w.act === 'rouge') { glowText(c, w, '#ff1a22', 'rgba(255,20,30,0.9)', 26, a); accent(c, w, '#ffffff'); }
    else if (w.act === 'blancRouge') { glowText(c, w, '#ffffff', 'rgba(255,0,20,0.95)', 30, a); c.lineWidth = 1.6 * lw; c.strokeStyle = 'rgba(120,0,10,0.6)'; T(c, w, 's'); }
    else if (w.act === 'neonVif') {
      c.globalAlpha = a; c.fillStyle = 'rgba(70,0,6,0.9)'; T(c, w, 'f');
      c.shadowColor = 'rgba(255,0,20,1)'; c.shadowBlur = 34 * U; c.lineWidth = 4.5 * lw; c.strokeStyle = '#ff1d28'; T(c, w, 's');
      c.shadowBlur = 10 * U; T(c, w, 's'); c.shadowBlur = 0; c.lineWidth = 1.6 * lw; c.strokeStyle = '#ffd0d0'; T(c, w, 's');
    } else {
      glowText(c, w, '#ffffff', 'rgba(255,255,255,0.8)', 24, a);
      c.lineWidth = 1.4 * lw; c.strokeStyle = 'rgba(30,30,30,0.75)'; T(c, w, 's'); accent(c, w, '#e3141d');
    }
  }
  function drawArch(c, w, a, lw) {
    c.globalAlpha = a;
    switch (w.arch) {
      case 'gris': c.fillStyle = '#8d8d8d'; T(c, w, 'f'); c.lineWidth = 1.2 * lw; c.strokeStyle = 'rgba(210,210,210,0.55)'; T(c, w, 's'); accent(c, w, '#a3141a'); break;
      case 'grisFonce': c.fillStyle = '#4b4b4b'; T(c, w, 'f'); accent(c, w, '#6d0a0f'); break;
      case 'rougeSombre': c.fillStyle = '#7c0b10'; T(c, w, 'f'); accent(c, w, '#bdbdbd'); break;
      case 'contourRouge': c.lineWidth = 2.6 * lw; c.strokeStyle = '#d3121b'; T(c, w, 's'); break;
      case 'contourBlanc': c.lineWidth = 2.2 * lw; c.strokeStyle = 'rgba(235,235,235,0.9)'; T(c, w, 's'); break;
      case 'feu': { const g = c.createLinearGradient(0, -w.h, 0, 0); g.addColorStop(0, '#ffe45c'); g.addColorStop(0.5, '#ff9a00'); g.addColorStop(1, '#c80010'); c.fillStyle = g; c.shadowColor = 'rgba(255,80,0,0.7)'; c.shadowBlur = 14 * U; T(c, w, 'f'); c.shadowBlur = 0; break; }
      case 'blancRouge': c.globalAlpha = a * 0.9; c.fillStyle = '#f2f2f2'; c.shadowColor = 'rgba(255,0,20,0.85)'; c.shadowBlur = 22 * U; T(c, w, 'f'); c.shadowBlur = 0; break;
      case 'neon':
        c.fillStyle = 'rgba(38,0,2,0.85)'; T(c, w, 'f');
        c.shadowColor = 'rgba(255,0,20,0.95)'; c.shadowBlur = 16 * U; c.lineWidth = 3 * lw; c.strokeStyle = '#ff2b33'; T(c, w, 's');
        c.shadowBlur = 0; c.lineWidth = 1.1 * lw; c.strokeStyle = '#ffb3b3'; T(c, w, 's'); break;
    }
  }
  function danseur(c, w, t, a) { // petit bonhomme qui danse (pas afro : genoux pliés, rebond, bras qui alternent) debout sur le mot
    const H0 = w.h * 1.25, u = t - w.t0, ph = u / (P.temps_beat || 0.47) * Math.PI, st = w.danse.style || 0;
    const pop = eOutExpo(clamp(u / 0.15, 0, 1)), b = -Math.abs(Math.sin(ph)) * 0.07 * H0, lean = 0.07 * H0 * Math.sin(ph * 0.5 + st);
    c.save(); c.translate(w.w * (w.danse.x ?? 0.5), -w.h * 1.0); c.scale(pop, pop);
    c.globalAlpha = a; c.strokeStyle = w.danse.couleur || '#f4ead8'; c.fillStyle = c.strokeStyle; c.lineWidth = 0.075 * H0; c.lineCap = 'round'; c.lineJoin = 'round';
    c.shadowColor = 'rgba(0,0,0,0.6)'; c.shadowBlur = 6 * U;
    const hip = [lean * 0.3, -0.48 * H0 + b], neck = [lean, -0.8 * H0 + b];
    const liftL = Math.max(0, Math.sin(ph)) * 0.13 * H0, liftR = Math.max(0, -Math.sin(ph)) * 0.13 * H0;
    const seg = (...p) => { c.beginPath(); c.moveTo(...p[0]); for (const q of p.slice(1)) c.lineTo(...q); c.stroke(); };
    seg(hip, [-0.13 * H0, -0.25 * H0 - liftL + b * 0.5], [-0.17 * H0, -liftL * 0.6]); // jambe gauche
    seg(hip, [0.13 * H0, -0.25 * H0 - liftR + b * 0.5], [0.17 * H0, -liftR * 0.6]); // jambe droite
    seg(hip, neck);
    const s1 = Math.sin(ph + st), s2 = Math.sin(ph + st + Math.PI);
    const arm = (sg, s) => st % 2 ? seg(neck, [neck[0] + sg * 0.17 * H0, neck[1] + 0.12 * H0 - s * 0.1 * H0], [neck[0] + sg * 0.25 * H0, neck[1] - 0.05 * H0 - s * 0.22 * H0])
      : seg(neck, [neck[0] + sg * 0.2 * H0, neck[1] + 0.05 * H0], [neck[0] + sg * (0.2 + 0.08 * s) * H0, neck[1] - 0.18 * H0 * (0.5 + 0.5 * s)]);
    arm(-1, s1); arm(1, s2);
    c.beginPath(); c.arc(neck[0] + lean * 0.3, neck[1] - 0.12 * H0, 0.1 * H0, 0, TAU); c.fill();
    c.restore();
  }
  const AD = { pop: 0.13, ecrase: 0.13, glisse: 0.13, vol: 0.22, chute: 0.16, grandit: 0.12 };
  function drawWord(c, w, t, z, dim) {
    const dt = t - w.t0; if (dt < 0) return;
    if ((w.anim === 'vol' || w.anim === 'chute') && dt < (w.dur || AD[w.anim])) { // traînée : copies des images précédentes
      for (let k = 4; k >= 1; k--) if (dt - k * 0.0025 > 0) drawWordAt(c, w, t, z, dim, dt - k * 0.0025, 0.16);
    }
    drawWordAt(c, w, t, z, dim, dt, 1);
  }
  function drawWordAt(c, w, t, z, dim, dt, am) {
    c.save(); c.translate(w.lx, w.ly); if (w.lrot) c.rotate(w.lrot);
    let a = 1; const D = w.dur || AD[w.anim] || 0.13;
    const around = (r, sx, sy) => { c.translate(w.w / 2, -w.h / 2); if (r) c.rotate(r); c.scale(sx, sy); c.translate(-w.w / 2, w.h / 2); };
    if (dt < D) {
      const p = dt / D, e = eOutExpo(p);
      if (w.anim === 'pop') { const s = p < 0.55 ? lerp(0.25, 1.14, eOutExpo(p / 0.55)) : lerp(1.14, 1, smooth((p - 0.55) / 0.45)); around(0, s, s); }
      else if (w.anim === 'ecrase') { const s = lerp(1.6, 1, e); around(0, s, s); }
      else if (w.anim === 'grandit') { const s = lerp(0.3, 1, e); around(0, s, s); }
      else if (w.anim === 'glisse') { c.beginPath(); c.rect(-w.px * 0.2, -w.h * 1.3, w.w + w.px * 0.4, w.h * 1.55); c.clip(); c.translate(0, lerp(w.h * 1.25, 0, e)); }
      else if (w.anim === 'vol') { const d = W * 0.9 / z * (1 - e); c.translate(Math.cos(w.volA) * d, Math.sin(w.volA) * d); around(w.volR * (1 - e), lerp(1.2, 1, e), lerp(1.2, 1, e)); }
      else if (w.anim === 'chute') { c.translate(0, -H * 0.55 / z * (1 - e)); around(w.volR * (1 - e), 1, 1 + 0.5 * (1 - e)); }
      a = w.anim === 'vol' || w.anim === 'chute' ? 1 : clamp(p / 0.3, 0, 1);
    }
    a *= am;
    c.font = F[w.font](w.px);
    const lw = 1 / z;
    let q = 0;
    if (t < w.tEnd) drawActive(c, w, a, lw);
    else {
      q = clamp((t - w.tEnd) / 0.12, 0, 1);
      if (q < 1) drawActive(c, w, a * (1 - q), lw);
      drawArch(c, w, a * q * dim, lw);
    }
    if (w.danse && a > 0.05) danseur(c, w, t, a);
    if (w.ico) { // icône à la place d'une lettre
      const spr = sprite(w.ico.name, q < 0.5 ? 'blanc' : 'gris', 256); if (spr) {
        const k = w.h * 1.25 / 256, cx = (w.ico.x0 + w.ico.x1) / 2 + w.px * 0.03;
        c.globalAlpha = a * (q < 0.5 ? 1 : dim); c.drawImage(spr.cv, cx - spr.cx * k, -w.h / 2 - spr.cy * k, spr.cv.width * k, spr.cv.height * k); c.globalAlpha = 1;
      }
    }
    c.restore();
  }
  function drawWorld(c, t, cam, shx, shy) {
    c.save();
    c.translate(OX + shx, OY + shy); c.rotate(cam.r); c.scale(cam.z, cam.z); c.translate(-cam.x, -cam.y);
    const view = Math.hypot(W, H) / 2 / cam.z;
    const mc = st.mosCluster;
    if (mc && t >= P.mosaique.t0 && Math.hypot(mc.mos.cx - cam.x, mc.mos.cy - cam.y) < view + mc.mos.WW) {
      const mo = mc.mos, pulse = 0.75 + 0.25 * Math.sin(t * 6);
      c.globalAlpha = clamp((t - P.mosaique.t0) / 0.3, 0, 1) * (t > P.mosaique.dezoom[0] ? 0.85 + 0.15 * pulse : 0.85);
      c.drawImage(mo.layer, mo.ox, mo.oy, mo.WW, mo.HH); c.globalAlpha = 1;
    }
    if (!st.phT0) { st.phT0 = {}; for (const m of st.mots) if (st.phT0[m.phrase] === undefined || m.t0 < st.phT0[m.phrase]) st.phT0[m.phrase] = m.t0; }
    const iw = lastIdx(st.mots, t, 't0'), cur = iw >= 0 ? st.mots[iw].block.idx : -1;
    for (const B of st.blocks) {
      if (B.words[0].t0 > t) continue;
      if (Math.hypot(B.x - cam.x, B.y - cam.y) > view + B.r) continue;
      let dim = B.idx >= cur - 1 ? 1 : 0.72;
      const nv = P.blocs_visibles ?? 2, SV = P.survol, enSurvol = SV && t >= SV.t0 && t < SV.t1 + 0.15 && B.words[0].t0 < SV.t0;
      if (enSurvol) dim = 0.8 * clamp((t - SV.t0) / 0.2, 0, 1) * clamp((SV.t1 + 0.15 - t) / 0.25, 0, 1);
      else if (B.idx <= cur - nv && cur >= 0) { const tc = st.blocks[B.idx + nv] ? st.blocks[B.idx + nv].words[0].t0 : t; dim *= clamp(1 - (t - tc) / 0.3, 0, 1); if (dim <= 0.01) continue; }
      c.save(); c.translate(B.x, B.y); c.rotate(B.rot);
      for (const w of B.words) { // norme 6 : dès que la phrase suivante commence, les mots des phrases d'avant partent (fondu de 0,08 s qui finit pile au début de la phrase suivante)
        let f = 1;
        if (!enSurvol && P.anciens_mots !== 'garder' && !(P.mosaique && w.t0 >= P.mosaique.t0)) { const tn = st.phT0[w.phrase + 1]; if (tn !== undefined && t >= tn - 0.08) f = clamp((tn - t) / 0.08, 0, 1); }
        if (f > 0.01) { drawWord(c, w, t, cam.z, dim * f); if (st.audit && t >= w.t0 && dim * f > 0.05) { const [wx, wy] = wordCenter(w), dx = (wx - cam.x) * cam.z, dy = (wy - cam.y) * cam.z, cr = Math.cos(cam.r), sr = Math.sin(cam.r); st.audit.mots.push({ i: w.i, ph: w.phrase, a: +(dim * f).toFixed(2), x: (OX + dx * cr - dy * sr) / W, y: (OY + dx * sr + dy * cr) / H, w: w.w * cam.z / W }); } }
      }
      c.restore();
    }
    c.restore();
  }

  // ---------- images et effets (en coordonnées écran) ----------
  function drawImages(c, t, couche) {
    for (const im of P.images || []) {
      if ((im.couche || 'avant') !== couche || im.t0 < 0 || t < im.t0 || t >= im.t1) continue;
      const sz = Math.round(im.taille * Math.min(W, H)), spr = im.photo ? photoSprite(im, sz) : sprite(im.icone, im.style, sz); if (!spr) continue;
      const dt = t - im.t0, rest = im.t1 - t;
      let x = im.x * W, y = im.y * H, s = 1 + 0.03 * dt, rot = (im.rot || 0) * DEG, a = 1, sy = 1;
      const D = 0.22;
      if (dt < D) {
        const p = dt / D;
        if (im.anim === 'glisse-g') x = lerp(-spr.cv.width / 2, x, eOutExpo(p));
        else if (im.anim === 'glisse-d') x = lerp(W + spr.cv.width / 2, x, eOutExpo(p));
        else if (im.anim === 'glisse-b') y = lerp(H + spr.cv.height / 2, y, eOutExpo(p));
        else if (im.anim === 'glisse-h') y = lerp(-spr.cv.height / 2, y, eOutExpo(p));
        else if (im.anim === 'zoom') s *= lerp(1.6, 1, eOutExpo(p));
        else if (im.anim === 'fondu') { }
        else if (im.anim === 'tourne') { rot += lerp(-90 * DEG, 0, eOutExpo(p)); s *= lerp(0.3, 1, eOutExpo(p)); }
        else s *= p < 0.6 ? lerp(0, 1.12, eOutExpo(p / 0.6)) : lerp(1.12, 1, smooth((p - 0.6) / 0.4));
        a = clamp(p / 0.25, 0, 1);
      }
      if (rest < 0.1) { if (im.sortie === 'fondu') a *= rest / 0.1; else sy = rest / 0.1; } // sortie : écrasement vertical
      if (im._grand) { const b = motBox(t), hw = spr.cv.width / 2, hh = spr.cv.height / 2; if (b && x + hw > b.x0 && x - hw < b.x1 && y + hh > b.y0 && y - hh < b.y1) a *= 0.45; }
      if (im.miroir) c.save();
      if (im.tourne) rot += im.tourne * DEG * dt;
      if (im.bob) { y -= Math.abs(Math.sin(dt * 11)) * sz * 0.05; rot += Math.sin(dt * 11) * 0.05; }
      if (im.miroir) c.restore();
      c.save(); c.globalAlpha = a * (im.alpha ?? 1); c.translate(x, y); c.rotate(rot); c.scale(s * (im.miroir ? -1 : 1), s * sy); c.drawImage(spr.cv, -spr.cx, -spr.cy); c.restore();
    }
  }
  const COUCHE = { trinque: 'fond', cibleMouv: 'fond', cri: 'avant', montage: 'avant', pixels: 'avant', plein: 'fond', damier: 'fond', pluie: 'avant', ligne: 'avant', titre: 'avant', glitchrgb: 'avant', aplat: 'fond', tache: 'fond', cercle: 'fond', tv: 'fond', tapis: 'fond', flammes: 'fond', fumee: 'fond', stries: 'fond', bulles: 'fond', neige: 'avant', etincelles: 'avant', braises: 'avant', herbe: 'avant', cible: 'avant' };
  function drawEffects(c, t, couche) {
    for (const e of P.effets || []) {
      if ((e.couche || COUCHE[e.type]) !== couche || e.t0 < 0 || t < e.t0 || t >= e.t1) continue;
      const dt = t - e.t0, rest = e.t1 - t, fn = FX[e.type]; if (fn) { c.save(); fn(c, e, t, dt, rest); c.restore(); }
    }
  }
  const FX = {
    plein(c, e, t, dt, rest) { // tout l'écran d'une couleur (fond rouge, jaune...) avec un dégradé
      const a = clamp(dt / 0.06, 0, 1) * clamp(rest / 0.08, 0, 1); c.globalAlpha = a;
      c.fillStyle = e.couleur || '#b3121a'; c.fillRect(0, 0, W, H);
      const g = c.createRadialGradient(W * 0.5, H * 0.45, H * 0.1, W * 0.5, H * 0.5, H * 1.1); g.addColorStop(0, 'rgba(255,255,255,0.08)'); g.addColorStop(1, 'rgba(0,0,0,0.45)');
      c.fillStyle = g; c.fillRect(0, 0, W, H);
      if (e.lignes) { c.fillStyle = 'rgba(0,0,0,0.12)'; for (let y = 0; y < H; y += 5 * U) c.fillRect(0, y, W, 2 * U); }
    },
    titre(c, e, t, dt, rest) { // le titre usé en plein écran, sur noir
      const a = clamp(dt / 0.05, 0, 1) * clamp(rest / 0.1, 0, 1), spr = st.titreSpr;
      c.globalAlpha = a; c.fillStyle = '#000'; c.fillRect(0, 0, W, H);
      c.translate(W / 2 + noise1(t * 30) * 6 * U, H / 2); const s = 0.8 + 0.05 * dt; c.scale(s, s);
      c.shadowColor = 'rgba(255,0,0,0.7)'; c.shadowBlur = 24 * U; c.globalAlpha = a * (0.75 + 0.25 * noise1(t * 20));
      c.drawImage(spr, -spr.width / 2, -spr.height / 2);
    },
    pluie(c, e, t, dt, rest) { // icônes qui tombent (billets...)
      const a = clamp(rest / 0.15, 0, 1);
      for (let i = 0; i < (e.n || 14); i++) {
        const spr = sprite(e.icone || 'billet', e.style || 'vert', Math.round(H * (0.1 + h1(i + 3) * 0.08))); if (!spr) return;
        const x = h1(i) * W, y = -H * 0.2 + ((dt * (0.6 + h1(i + 1) * 0.8) * H) + h1(i + 2) * H * 0.6), r = dt * (h1(i + 4) - 0.5) * 6 + i;
        c.save(); c.globalAlpha = a; c.translate(x, y); c.rotate(r); c.drawImage(spr.cv, -spr.cx, -spr.cy); c.restore();
      }
    },
    ligne(c, e, t, dt) { // trait fin (laisse) entre deux points
      const p = eOutExpo(clamp(dt / 0.15, 0, 1));
      c.strokeStyle = e.couleur || '#ffffff'; c.lineWidth = (e.epais || 4) * U; c.shadowColor = 'rgba(255,255,255,0.6)'; c.shadowBlur = 8 * U;
      c.beginPath(); c.moveTo(e.x0 * W, e.y0 * H); c.lineTo(lerp(e.x0, e.x1, p) * W, lerp(e.y0, e.y1, p) * H); c.stroke();
    },
    damier(c, e, t, dt, rest) { // sol en damier en perspective (ligne de départ)
      const a = clamp(dt / 0.1, 0, 1) * clamp(rest / 0.1, 0, 1), hz = H * (e.y || 0.62), n = 14;
      c.globalAlpha = a;
      for (let j = 0; j < 8; j++) {
        const y0 = hz + (H - hz) * Math.pow(j / 8, 1.6), y1 = hz + (H - hz) * Math.pow((j + 1) / 8, 1.6);
        for (let i = -n; i < n; i++) {
          const k0 = 0.3 + 0.7 * (y0 - hz) / (H - hz), k1 = 0.3 + 0.7 * (y1 - hz) / (H - hz), cw = W / 7, off = (t * 2) % 2 < 1 ? 0 : 0;
          c.fillStyle = (i + j + off) % 2 ? (e.c1 || '#e9d63a') : (e.c2 || '#b3121a');
          c.beginPath(); c.moveTo(W / 2 + i * cw * k0, y0); c.lineTo(W / 2 + (i + 1) * cw * k0, y0); c.lineTo(W / 2 + (i + 1) * cw * k1, y1); c.lineTo(W / 2 + i * cw * k1, y1); c.fill();
        }
      }
    },
    trinque(c, e, t, dt, rest) { // deux flûtes de champagne qui se tapent, le champagne gicle au choc
      const a = clamp(dt / 0.12, 0, 1) * clamp(rest / 0.15, 0, 1), h = Math.min(W, H) * (e.taille || 0.42), cx = W * (e.x ?? 0.5), by = H * (e.y ?? 0.78);
      const th = 18 * DEG, rim = 0.13 * h * Math.cos(th) + h * Math.sin(th) * 0.92, tc = e.choc, d0 = W * 0.42;
      let gap; if (t < tc) gap = lerp(d0, 0, Math.pow(clamp((t - e.t0) / (tc - e.t0), 0, 1), 2.2)); else { const u = t - tc; gap = 0.06 * h * Math.sin(Math.min(u * 9, Math.PI)) * Math.exp(-u * 2.5); }
      const choc = t >= tc ? t - tc : -1, slosh = choc >= 0 ? Math.sin(choc * 22) * Math.exp(-choc * 5) * 0.05 * h : 0, shake = choc >= 0 ? Math.exp(-choc * 14) * 7 * U : 0;
      c.globalAlpha = a;
      const flute = (sgn) => {
        c.save(); c.translate(cx + sgn * (rim + gap) + noise1(t * 50 + sgn) * shake, by); c.rotate(-sgn * th);
        const bowl = () => { c.beginPath(); c.moveTo(0, -0.42 * h); c.quadraticCurveTo(-0.16 * h, -0.56 * h, -0.13 * h, -h); c.lineTo(0.13 * h, -h); c.quadraticCurveTo(0.16 * h, -0.56 * h, 0, -0.42 * h); c.closePath(); };
        bowl(); c.fillStyle = 'rgba(255,255,255,0.07)'; c.fill();
        c.save(); bowl(); c.clip(); const lv = -0.82 * h + sgn * slosh;
        const g = c.createLinearGradient(0, lv, 0, -0.42 * h); g.addColorStop(0, '#fff1c4'); g.addColorStop(1, '#ecc06a');
        c.fillStyle = g; c.beginPath(); c.moveTo(-0.3 * h, lv - sgn * slosh); c.lineTo(0.3 * h, lv + sgn * slosh); c.lineTo(0.3 * h, -0.4 * h); c.lineTo(-0.3 * h, -0.4 * h); c.fill();
        c.fillStyle = 'rgba(255,255,255,0.85)'; for (let i = 0; i < 7; i++) { const yy = -0.45 * h - ((dt * 0.5 * h + h1(i + sgn * 9) * h) % (0.33 * h)); c.beginPath(); c.arc((h1(i * 3 + sgn) - 0.5) * 0.12 * h, yy, (1.5 + h1(i) * 2) * U, 0, TAU); c.fill(); }
        c.restore();
        c.lineWidth = 0.018 * h; c.strokeStyle = '#f4ead8'; c.shadowColor = 'rgba(255,240,210,0.7)'; c.shadowBlur = 14 * U; bowl(); c.stroke();
        c.beginPath(); c.moveTo(0, -0.42 * h); c.lineTo(0, 0); c.stroke(); c.beginPath(); c.ellipse(0, 0, 0.17 * h, 0.03 * h, 0, 0, TAU); c.stroke();
        c.restore();
      };
      flute(-1); flute(1);
      if (choc >= 0) {
        const py = by - h * Math.cos(th) * 0.98;
        if (choc < 0.14) { c.save(); c.globalAlpha = a * (1 - choc / 0.14); c.strokeStyle = '#fff'; c.lineWidth = 4 * U; c.translate(cx, py); for (let k = 0; k < 10; k++) { c.rotate(TAU / 10); c.beginPath(); c.moveTo(0.05 * h, 0); c.lineTo(0.05 * h + 0.16 * h * (0.6 + h1(k) * 0.4), 0); c.stroke(); } c.restore(); }
        for (let i = 0; i < 56; i++) { // gouttes de champagne qui sortent des verres
          const ang = -Math.PI / 2 + (h1(i * 7) - 0.5) * 2.2, v = h * (1.2 + h1(i * 5) * 1.6), g = h * 5.5;
          const x = cx + Math.cos(ang) * v * choc, y = py + Math.sin(ang) * v * choc + 0.5 * g * choc * choc;
          c.globalAlpha = a * clamp(1.15 - choc / 1.0, 0, 1); c.fillStyle = i % 3 ? '#f2c46a' : '#fff6d8'; c.shadowColor = 'rgba(255,220,140,0.8)'; c.shadowBlur = 8 * U;
          c.beginPath(); c.arc(x, y, (5 + h1(i * 11) * 10) * U, 0, TAU); c.fill();
        }
      }
    },
    cibleMouv(c, e, t, dt, rest) { // cible qui bouge, viseur qui tremble à côté (imprécis), impact raté
      const a = clamp(dt / 0.12, 0, 1) * clamp(rest / 0.15, 0, 1), r = Math.min(W, H) * (e.r || 0.2);
      const cx = W * (e.x ?? 0.5) + Math.sin(dt * 2.6) * W * 0.16, cy = H * (e.y ?? 0.72) + Math.sin(dt * 4.1 + 1) * H * 0.025;
      c.globalAlpha = a; c.save(); c.translate(cx, cy); c.rotate(Math.sin(dt * 1.7) * 0.25);
      const cols = ['#d0824f', '#f4ead8', '#d0824f', '#f4ead8', '#d0824f'];
      for (let k = 0; k < 5; k++) { c.beginPath(); c.arc(0, 0, r * (1 - k * 0.19), 0, TAU); c.fillStyle = cols[k]; c.fill(); }
      c.restore();
      const mx = cx + noise1(t * 3) * r * 1.1 + r * 0.55, my = cy + noise1(t * 3 + 7) * r * 0.9 - r * 0.35; // viseur à côté de la plaque
      c.strokeStyle = '#ffffff'; c.lineWidth = 4 * U; c.shadowColor = 'rgba(255,255,255,0.8)'; c.shadowBlur = 10 * U;
      c.beginPath(); c.arc(mx, my, r * 0.28, 0, TAU); c.stroke();
      for (let k = 0; k < 4; k++) { const an = k * Math.PI / 2; c.beginPath(); c.moveTo(mx + Math.cos(an) * r * 0.16, my + Math.sin(an) * r * 0.16); c.lineTo(mx + Math.cos(an) * r * 0.42, my + Math.sin(an) * r * 0.42); c.stroke(); }
      if (e.impact && t >= e.impact) { const u = t - e.impact, ix = cx + r * 1.15, iy = cy - r * 0.55; // tir raté, à côté
        c.globalAlpha = a * clamp(1 - u / 0.5, 0, 1); c.fillStyle = '#fff'; c.beginPath(); c.arc(ix, iy, r * 0.12 * (1 + u * 3), 0, TAU); c.fill();
        c.globalAlpha = a; c.fillStyle = '#140c08'; c.beginPath(); c.arc(ix, iy, r * 0.05, 0, TAU); c.fill(); }
    },
    cri(c, e, t, dt, rest) { // cri / adlib seul à l'écran : logo/image + le cri en énorme, entrée sèche, sortie douce
      const cx = W / 2, cy = (typeof OY !== 'undefined' ? OY : H / 2), inn = eOutExpo(clamp(dt / 0.09, 0, 1)), out = smooth(clamp(rest / 0.18, 0, 1)); // sortie en fondu pendant que la phrase suivante arrive (jamais d'écran vide)
      c.globalAlpha = 0.82 * clamp(dt / 0.05, 0, 1) * out; c.fillStyle = e.fond || '#120a06'; c.fillRect(0, 0, W, H);
      const sh = (1 - clamp(dt / 0.25, 0, 1)) * 10 * U, jx = noise1(t * 40) * sh, jy = noise1(t * 37 + 5) * sh;
      const base = Math.min(W, H);
      if (e.icone) { const spr = sprite(e.icone, e.style || 'blanc', 512); if (spr) {
        const sc = base * (e.taille_icone || 0.42) / 512 * lerp(0.5, 1, inn);
        c.save(); c.globalAlpha = out; c.translate(cx + jx, cy - base * 0.26 + jy); c.rotate((-12 + 8 * Math.sin(dt * 9)) * DEG); c.scale(sc, sc); c.drawImage(spr.cv, -spr.cx, -spr.cy); c.restore();
      } }
      const px = Math.round(base * (e.taille || 0.34)); c.font = F[e.police || 'main'](px);
      const tw = c.measureText(e.texte).width, k = Math.min(1, W * 0.86 / tw) * lerp(1.7, 1, inn) * (1 + 0.03 * Math.sin(dt * 25));
      c.save(); c.globalAlpha = out; c.translate(cx + jx, cy + base * 0.2 + jy); c.rotate(-6 * DEG); c.scale(k, k);
      c.fillStyle = '#ffffff'; c.shadowColor = e.lueur || 'rgba(208,130,79,0.95)'; c.shadowBlur = 40 * U; c.fillText(e.texte, -tw / 2, px * 0.35);
      c.shadowBlur = 0; c.lineWidth = 3 * U; c.strokeStyle = 'rgba(20,10,5,0.9)'; c.strokeText(e.texte, -tw / 2, px * 0.35); c.restore();
      if (dt < 0.05) { c.globalAlpha = (1 - dt / 0.05) * 0.7; c.fillStyle = '#fff'; c.fillRect(0, 0, W, H); }
    },
    montage(c, e, t, dt, rest) { // montage rapide : un logo/image plein écran qui claque à chaque temps (trou instrumental)
      const T = e.coups; let k = -1; for (let i = 0; i < T.length; i++) if (t >= T[i]) k = i; if (k < 0) return;
      const d = t - T[k], it = e.images[k % e.images.length], cx = W / 2, cy = (typeof OY !== 'undefined' ? OY : H / 2);
      c.globalAlpha = clamp(dt / 0.05, 0, 1) * clamp(rest / 0.08, 0, 1); c.fillStyle = e.fond || '#120a06'; c.fillRect(0, 0, W, H);
      const g = c.createRadialGradient(cx, cy, 0, cx, cy, Math.max(W, H) * 0.6); g.addColorStop(0, 'rgba(208,130,79,' + (0.55 * Math.exp(-d * 4)) + ')'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, W, H);
      const spr = sprite(it.icone, it.style || 'blanc', 512);
      if (spr) {
        const p = eOutExpo(clamp(d / 0.12, 0, 1)), sc = Math.min(W, H) * (e.taille || 0.62) / 512 * lerp(1.45, 1, p) * (1 + 0.04 * Math.sin(d * 20));
        c.save(); c.translate(cx + Math.sin(k * 2.3) * 12 * U * (1 - p), cy); c.rotate(((k % 2) ? 1 : -1) * (8 + 10 * (1 - p)) * DEG); c.scale(sc, sc); c.drawImage(spr.cv, -spr.cx, -spr.cy); c.restore();
      }
      if (d < 0.06) { c.globalAlpha = (1 - d / 0.06) * 0.85; c.fillStyle = '#fff'; c.fillRect(0, 0, W, H); }
    },
    pixels(c, e, t, dt, rest) { // vrais pixels : petits carrés éparpillés qui apparaissent en rafale et clignotent
      const n = e.n || 140, cols = e.couleurs || ['#ffffff', '#ecd29e', '#d0824f', '#8a4a26'], seed = e.seed || 7;
      for (let i = 0; i < n; i++) {
        const t0 = h1(seed + i * 3) * 0.25; if (dt < t0) continue;
        const life = clamp((dt - t0) / 0.06, 0, 1) * clamp(rest / 0.15, 0, 1);
        const blink = h1(seed + i + Math.floor(t * 18) * 13) < 0.18 ? 0.25 : 1;
        const sz = (e.min || 10) * U + Math.pow(h1(seed + i * 5), 2.2) * (e.max || 60) * U;
        const x = Math.round((0.04 + h1(seed + i * 7) * 0.92) * W / sz) * sz, y = Math.round((0.08 + h1(seed + i * 11) * 0.7) * H / sz) * sz;
        c.globalAlpha = life * blink; c.fillStyle = cols[Math.floor(h1(seed + i * 13) * cols.length)]; c.fillRect(x, y, sz, sz);
      }
    },
    glitchrgb(c, e, t, dt) { // bandes magenta / vert / bleu (transition de l'intro)
      const seed = Math.floor(t * 30);
      for (let i = 0; i < 22; i++) {
        const y = h1(seed * 5 + i) * H, h = H * (0.01 + h1(seed + i * 7) * 0.06), x = h1(seed * 3 + i) * W * 0.6;
        c.fillStyle = ['#ff2bd6', '#e0168a', '#2cff8a', '#2a6bff', '#ff8a1a', '#ffffff'][Math.floor(h1(i + seed) * 6)];
        c.globalAlpha = 0.85; c.fillRect(i % 3 ? 0 : x, y, i % 3 ? W : W * 0.4, h);
      }
    },
    aplat(c, e, t, dt) {
      const p = eOutExpo(clamp(dt / 0.16, 0, 1)), w = e.w * W, h = e.h * H;
      c.translate(e.x * W, e.y * H); c.rotate((e.rot || 0) * DEG); c.translate(0, lerp(h * 0.6, 0, p)); c.globalAlpha = p;
      c.fillStyle = e.couleur || '#b3121a'; c.fillRect(-w / 2, -h / 2, w, h);
      const g = c.createLinearGradient(-w / 2, 0, w / 2, 0); g.addColorStop(0, 'rgba(0,0,0,0.35)'); g.addColorStop(0.5, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.3)');
      c.fillStyle = g; c.fillRect(-w / 2, -h / 2, w, h);
    },
    tache(c, e, t, dt) {
      const spr = sprite('eclaboussure', 'rouge', Math.round((e.taille || 1) * H)); if (!spr) return;
      const p = clamp(dt / 0.14, 0, 1), s = lerp(0.2, 1, eOutExpo(p)) * (1 + dt * 0.04);
      c.translate(e.x * W, e.y * H); c.rotate((e.rot || 0) * DEG); c.scale(s, s); c.globalAlpha = 0.95; c.drawImage(spr.cv, -spr.cx, -spr.cy);
    },
    cercle(c, e, t, dt) {
      const s = eOutExpo(clamp(dt / 0.2, 0, 1)), r = e.r * H * s;
      c.translate(e.x * W, e.y * H); c.beginPath(); c.arc(0, 0, Math.max(1, r), 0, TAU);
      if (e.plein) { c.fillStyle = e.couleur; c.fill(); } else { c.lineWidth = H * 0.05; c.strokeStyle = e.couleur; c.stroke(); c.lineWidth = 2 * U; c.strokeStyle = 'rgba(120,10,15,0.8)'; c.stroke(); }
    },
    tv(c, e, t, dt, rest) {
      const w = e.w * W, h = w * 0.75; let sy = clamp(dt / 0.12, 0.02, 1); if (rest < 0.1) sy = Math.max(0.02, rest / 0.1);
      c.translate(e.x * W + noise1(t * 20) * 4 * U, e.y * H); c.rotate((e.rot || 0) * DEG); c.scale(1, sy);
      c.fillStyle = '#0a0a0a'; c.fillRect(-w / 2, -h / 2, w, h);
      c.save(); c.beginPath(); c.rect(-w / 2, -h / 2, w, h); c.clip();
      const gr = st.grain[Math.floor(t * 30) % 4]; c.globalAlpha = 0.35; c.drawImage(gr, -w / 2, -h / 2, w, h); c.globalAlpha = 1;
      const spr = sprite(e.icone || 'coureur', 'thermique', Math.round(h * 0.8));
      if (spr) c.drawImage(spr.cv, -spr.cx + Math.sin(t * 3) * w * 0.1, -spr.cy + h * 0.05);
      c.fillStyle = 'rgba(0,0,0,0.35)'; for (let y = -h / 2; y < h / 2; y += 4 * U) c.fillRect(-w / 2, y, w, 1.5 * U);
      c.restore(); c.lineWidth = 8 * U; c.strokeStyle = '#d8d8d8'; c.strokeRect(-w / 2, -h / 2, w, h);
    },
    tapis(c, e, t, dt) {
      const x = e.x * W, y = e.y * H, w = H * 0.62, a = clamp(dt / 0.15, 0, 1);
      c.globalAlpha = a; c.translate(x, y); c.rotate(-6 * DEG);
      c.fillStyle = '#4d080c'; c.fillRect(-w / 2, 0, w, H * 0.045);
      c.fillStyle = '#7a0d12'; for (let i = 0; i < 9; i++) { const xx = -w / 2 + ((i * w / 9 - t * 400 * U) % w + w) % w; c.fillRect(xx, H * 0.01, w * 0.03, H * 0.025); }
      c.strokeStyle = '#9b1118'; c.lineWidth = 7 * U; c.beginPath(); c.moveTo(w / 2, 0); c.lineTo(w / 2 + H * 0.08, -H * 0.3); c.lineTo(w / 2 + H * 0.02, -H * 0.36); c.stroke();
    },
    flammes(c, e, t, dt, rest) {
      const cx = e.x * W, by = e.y * H, w = e.w * W, a = clamp(dt / 0.2, 0, 1) * clamp(rest / 0.2, 0, 1);
      const g = c.createRadialGradient(cx, by, 0, cx, by, w * 0.7); g.addColorStop(0, `rgba(255,90,0,${0.35 * a})`); g.addColorStop(1, 'rgba(120,0,0,0)');
      c.fillStyle = g; c.fillRect(cx - w, by - w, w * 2, w * 2);
      c.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 170; i++) {
        const L = 0.6 + h1(i) * 0.7, ph = h1(i + 50) * L, tau = ((t + ph) % L) / L;
        const x0 = cx + (h1(i + 9) - 0.5) * w * (1 - tau * 0.5) + Math.sin(t * 6 + i) * 10 * U;
        const y = by - tau * H * (0.35 + h1(i + 3) * 0.35), r = (1 - tau) * H * (0.03 + h1(i + 4) * 0.05);
        const col = tau < 0.3 ? '255,230,120' : tau < 0.6 ? '255,140,20' : '230,40,0';
        const gg = c.createRadialGradient(x0, y, 0, x0, y, r);
        gg.addColorStop(0, `rgba(${col},${0.55 * a * (1 - tau)})`); gg.addColorStop(1, `rgba(${col},0)`);
        c.fillStyle = gg; c.fillRect(x0 - r, y - r, r * 2, r * 2);
      }
    },
    fumee(c, e, t, dt, rest) {
      const dens = e.densite || 1, fi = dens > 1 ? 0.15 : 0.6;
      const spr = st.smoke[e.couleur] || st.smoke.rouge, a = clamp(dt / fi, 0, 1) * clamp(rest / fi, 0, 1);
      if (dens > 1 && st.nuage[e.couleur]) { // nuage de volutes au centre, derrière le texte
        const nu = st.nuage[e.couleur], g = 1 + dt * 0.06;
        for (let i = 0; i < 3; i++) {
          const ww = W * (0.95 - i * 0.12) * g, hh = ww * 560 / 1024;
          c.globalAlpha = a * (i ? 0.5 : 1); c.save(); c.translate(W / 2 + Math.sin(t * 0.7 + i * 2) * 25 * U, H * 0.56 + i * 10 * U); c.scale(i % 2 ? -1 : 1, 1); c.drawImage(nu, -ww / 2, -hh / 2, ww, hh); c.restore();
        }
        return;
      }
      for (let i = 0; i < 7; i++) {
        const x = (h1(i) * 1.4 - 0.2) * W + Math.sin(t * 0.25 + i) * W * 0.08 + t * 18 * U * (h1(i + 2) - 0.5);
        const y = (0.3 + h1(i + 5) * 0.6) * H + Math.cos(t * 0.2 + i * 2) * H * 0.05, s = H * (0.9 + h1(i + 7) * 0.8);
        c.globalAlpha = a * (0.5 + 0.3 * Math.sin(t * 0.7 + i)); c.save(); c.translate(x, y); c.rotate(t * 0.05 * (i % 2 ? 1 : -1) + i); c.drawImage(spr, -s / 2, -s / 2, s, s); c.restore();
      }
    },
    braises(c, e, t) {
      c.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 90; i++) {
        const L = 2.5 + h1(i) * 3, tau = ((t + h1(i + 1) * L) % L) / L;
        const x = h1(i + 2) * W + Math.sin(t * 1.3 + i) * 30 * U, y = H * (1.05 - tau * 1.1), r = (1.2 + h1(i + 3) * 2.8) * U;
        c.globalAlpha = (1 - tau) * (0.5 + 0.5 * Math.sin(t * 9 + i)); c.fillStyle = i % 3 ? '#ff4a1a' : '#ffb347';
        c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
      }
    },
    stries(c, e, t, dt, rest) {
      const a = clamp(dt / 0.1, 0, 1) * clamp(rest / 0.15, 0, 1);
      for (let i = 0; i < 6; i++) {
        const y = e.y * H + (i - 2.5) * H * 0.028, len = W * (0.25 + h1(i) * 0.35), sp = (h1(i + 3) > 0.5 ? 1 : -1) * W * (0.6 + h1(i + 1));
        const x = ((h1(i + 7) * W + sp * dt) % (W + len) + W + len) % (W + len) - len, th = H * (0.006 + h1(i + 2) * 0.014);
        const g = c.createLinearGradient(x, 0, x + len, 0); g.addColorStop(0, 'rgba(200,0,10,0)'); g.addColorStop(0.5, `rgba(255,20,30,${a})`); g.addColorStop(1, 'rgba(200,0,10,0)');
        c.fillStyle = g; c.fillRect(x, y, len, th);
      }
    },
    etincelles(c, e, t, dt, rest) {
      c.globalCompositeOperation = 'lighter'; const a = clamp(rest / 0.4, 0, 1);
      for (let i = 0; i < 140; i++) {
        const ang = h1(i) * TAU, sp = (60 + h1(i + 1) * 380) * U, tt = dt * (0.6 + h1(i + 2) * 0.6);
        const x = e.x * W + Math.cos(ang) * sp * tt, y = e.y * H + Math.sin(ang) * sp * tt * 0.6 + 120 * U * tt * tt;
        c.globalAlpha = a * (0.4 + 0.6 * Math.abs(Math.sin(t * 12 + i))); c.fillStyle = i % 4 ? '#ffd27a' : '#ffffff';
        c.beginPath(); c.arc(x, y, (0.8 + h1(i + 3) * 2.2) * U, 0, TAU); c.fill();
      }
    },
    bulles(c, e, t, dt) {
      for (let i = 0; i < 3; i++) {
        const d = dt - i * 0.18; if (d < 0) continue;
        const s = lerp(0, 1, eOutExpo(clamp(d / 0.18, 0, 1))), spr = sprite('bulle', 'rougeSombre', Math.round(H * 0.26)); if (!spr) return;
        const x = W * (0.2 + i * 0.3), y = e.y * H + (i % 2) * H * 0.04;
        c.save(); c.translate(x, y); c.scale(s * (i % 2 ? -1 : 1), s); c.drawImage(spr.cv, -spr.cx, -spr.cy); c.scale(i % 2 ? -1 : 1, 1);
        c.font = F.brush(Math.round(30 * U)); c.fillStyle = '#ff9a2e'; c.textAlign = 'center'; c.fillText('BLA BLA', 0, -H * 0.02); c.fillText('BLA', 0, H * 0.025); c.restore();
      }
    },
    herbe(c, e, t, dt, rest) {
      const p = eOutExpo(clamp(dt / 0.25, 0, 1)) * clamp(rest / 0.1, 0, 1), spr = sprite('herbe', 'vert', Math.round(H * 0.3)); if (!spr) return;
      for (let i = 0; i < 9; i++) {
        c.save(); c.translate(W * (i / 8), H * 1.02 + (1 - p) * H * 0.3); c.rotate(Math.sin(t * 2 + i) * 0.06); c.drawImage(spr.cv, -spr.cx, -spr.cv.height * 0.85); c.restore();
      }
    },
    neige(c, e, t, dt, rest) {
      const a = clamp(dt / 0.3, 0, 1) * clamp(rest / 0.3, 0, 1);
      c.fillStyle = '#fff';
      for (let i = 0; i < 220; i++) {
        const sp = (40 + h1(i) * 110) * U, x = (h1(i + 1) * W + Math.sin(t * 0.9 + i) * 30 * U), y = ((h1(i + 2) * H + t * sp) % (H + 20)) - 10;
        c.globalAlpha = a * (0.4 + h1(i + 3) * 0.6); c.beginPath(); c.arc(x, y, (1 + h1(i + 4) * 3.5) * U, 0, TAU); c.fill();
      }
      for (let i = 0; i < 7; i++) {
        const spr = sprite('flocon', 'blanc', Math.round(H * (0.03 + h1(i + 20) * 0.04))); if (!spr) break;
        const y = ((h1(i + 30) * H + t * 70 * U) % (H + 60)) - 30;
        c.save(); c.globalAlpha = a * 0.8; c.translate(h1(i + 40) * W, y); c.rotate(t * (h1(i) - 0.5) * 2); c.drawImage(spr.cv, -spr.cx, -spr.cy); c.restore();
      }
    },
    cible(c, e, t, dt) {
      const s = eOutExpo(clamp(dt / 0.15, 0, 1)), r = H * (e.r || 0.09) * s;
      c.translate(e.x * W, e.y * H); c.rotate(dt * 1.5); c.lineWidth = 5 * U; c.strokeStyle = '#ff1a22';
      c.shadowColor = 'rgba(255,0,0,0.8)'; c.shadowBlur = 12 * U;
      c.beginPath(); c.arc(0, 0, r, 0, TAU); c.stroke();
      for (let k = 0; k < 4; k++) { c.rotate(Math.PI / 2); c.beginPath(); c.moveTo(r * 0.6, 0); c.lineTo(r * 1.35, 0); c.stroke(); }
    },
  };

  // ---------- intro / fin ----------
  function introFin() { // fin de l'intro = fin de sa dernière étape (0 sans intro)
    if (!P.intro) return 0; return Math.max(0, ...Object.values(P.intro).filter(Array.isArray).map(r => r[1]));
  }
  function drawIntro(c, t) {
    const I = P.intro;
    drawEffects(c, t, 'fond'); drawImages(c, t, 'fond');
    if (inR(t, I.message)) { // dédicace : petite ligne blanche + grand mot rouge néon (P.message = "POUR TOI\nZEN")
      const p = (t - I.message[0]) / (I.message[1] - I.message[0]), L = String(P.message || '').split('\n');
      const pop = clamp(p / 0.07, 0, 1), out = clamp((p - 0.88) / 0.12, 0, 1); // fin : on traverse le texte (zoom) pile sur le temps
      const s = (lerp(0.6, 1, eOutExpo(pop)) + 0.04 * p + 0.03 * punchAt(t)) * (1 + 2.2 * out * out);
      c.save(); c.translate(W / 2, H * (I.loading ? 0.34 : 0.5)); c.scale(s, s); c.textAlign = 'center';
      c.globalAlpha = pop * (1 - out * out);
      if (L.length > 1) { c.font = F.droit(Math.round(70 * U)); c.shadowColor = 'rgba(255,255,255,0.6)'; c.shadowBlur = 18 * U; c.fillStyle = '#fff'; c.fillText(L[0], 0, -95 * U); }
      const big = L[L.length - 1], px = Math.round(210 * U); c.font = F.droit(px);
      c.shadowColor = 'rgba(255,0,20,0.95)'; c.shadowBlur = (40 + 25 * punchAt(t)) * U; c.fillStyle = '#e0141d'; c.fillText(big, 0, px * 0.38);
      c.shadowBlur = 0; c.lineWidth = 3 * U; c.strokeStyle = '#ffb3b3'; c.strokeText(big, 0, px * 0.38);
      c.restore(); c.textAlign = 'left'; c.globalAlpha = 1; c.shadowBlur = 0;
      if (p < 0.04) glitch(c, t, 24 * U);
    }
    drawImages(c, t, 'avant');
    if (inR(t, I.credit)) {
      const p = (t - I.credit[0]) / (I.credit[1] - I.credit[0]);
      c.globalAlpha = clamp(p / 0.15, 0, 1) * clamp((1 - p) / 0.15, 0, 1);
      c.font = F.droit(Math.round(34 * U)); c.fillStyle = '#8a0d12'; c.textAlign = 'center';
      String(P.credit || '').split('\n').forEach((l, i, A) => c.fillText(l, W / 2, H / 2 + (i - (A.length - 1) / 2) * 40 * U + 12 * U)); c.textAlign = 'left'; c.globalAlpha = 1;
    }
    if (inR(t, I.logo)) drawLogo(c, (t - I.logo[0]) / (I.logo[1] - I.logo[0]), t);
    if (inR(t, I.loading)) {
      const p = (t - I.loading[0]) / (I.loading[1] - I.loading[0]);
      const steps = [0.24, 0.46, 0.69, 0.9, 1], prog = steps[Math.min(4, Math.floor(p * 5.2))];
      c.globalAlpha = clamp(p / 0.08, 0, 1) * clamp((1 - p) / 0.06, 0, 1);
      const x0 = W * 0.1, x1 = W * 0.88, y = H * 0.5;
      c.fillStyle = 'rgba(255,255,255,0.13)'; c.fillRect(x0, y, x1 - x0, 2 * U);
      c.shadowColor = 'rgba(255,0,0,0.9)'; c.shadowBlur = 14 * U; c.fillStyle = '#e8e8e8'; c.fillRect(x0, y - 0.5 * U, (x1 - x0) * prog, 3 * U); c.shadowBlur = 0;
      c.font = F.cond(Math.round(60 * U)); c.fillStyle = '#9a9a9a'; c.fillText('LOADING ...', x0, y + 40 * U);
      c.textAlign = 'right'; c.fillStyle = '#ff3a3a'; c.fillText(Math.round(prog * 100) + '%', x1, y + 40 * U); c.fillStyle = '#9a9a9a'; c.textAlign = 'left'; c.globalAlpha = 1;
    }
    if (inR(t, I.artiste)) {
      const p = (t - I.artiste[0]) / (I.artiste[1] - I.artiste[0]);
      const px = Math.round(170 * U); c.font = F.cond(px); const tw = c.measureText(P.artiste || '').width;
      const x = W * lerp(0.47, 0.53, p) - tw / 2, y = H / 2 + px * 0.35;
      c.globalAlpha = clamp(p / 0.15, 0, 1) * (0.75 + 0.25 * noise1(t * 14));
      const pa = !!P.palette; // avec une palette, l'intro est déjà de la couleur d'accent : nom en clair pour rester lisible
      c.shadowColor = pa ? 'rgba(255,215,0,0.9)' : 'rgba(255,0,0,0.9)'; c.shadowBlur = 40 * U; c.fillStyle = pa ? '#e8e8e8' : '#9e0b12'; c.fillText(P.artiste || '', x, y);
      c.shadowBlur = 8 * U; c.fillStyle = pa ? '#ffffff' : '#c8101a'; c.fillText(P.artiste || '', x + 3 * U, y); c.shadowBlur = 0; c.globalAlpha = 1;
      if (p > 0.88) glitch(c, t, 26 * U);
    }
    if (inR(t, I.titre)) {
      const p = (t - I.titre[0]) / (I.titre[1] - I.titre[0]), spr = st.titreSpr;
      const s = 1 + 0.05 * p + 0.04 * punchAt(t) + (p > 0.94 ? (p - 0.94) * 6 : 0);
      c.save(); c.translate(W * lerp(0.44, 0.56, p), H / 2); c.scale(s, s);
      c.globalAlpha = clamp(p / 0.08, 0, 1) * 0.8; c.shadowColor = 'rgba(255,0,0,0.6)'; c.shadowBlur = (18 + 20 * punchAt(t)) * U;
      c.filter = `blur(${(2.5 + 2 * Math.abs(noise1(t * 4))) * U}px) brightness(0.75)`; c.drawImage(spr, -spr.width / 2, -spr.height / 2); c.filter = 'none'; c.restore();
    }
    drawEffects(c, t, 'avant');
  }
  function drawLogo(c, p, t) {
    const spr = st.monoSpr, T = st.monoT;
    const place = (img, s, dx, dy, a, sy = 1) => { c.save(); c.globalAlpha = a; c.translate(W / 2 + dx, H * 0.44 + dy); c.scale(s, s * sy); c.drawImage(img, -img.width / 2, -img.height / 2); c.restore(); };
    if (p < 0.18) {
      const q = p / 0.18, s = lerp(3.2, 1.8, eOutExpo(q)), d = 18 * U;
      c.globalCompositeOperation = 'lighter'; place(T.rouge, s, -d, 0, 1); place(T.bleu, s, d, 0, 1); place(spr, s, 0, 0, 1); c.globalCompositeOperation = 'source-over';
      glitch(c, t, 40 * U);
    } else if (p < 0.5) {
      const q = (p - 0.18) / 0.32, s = lerp(1.25, 1, eOutExpo(q));
      c.shadowColor = 'rgba(110,247,255,0.9)'; c.shadowBlur = 40 * U; place(T.cyan, s, 0, 0, 1); c.shadowBlur = 0;
      place(T.bleu, s * 0.9, 0, lerp(H * 0.1, H * 0.45, q), 0.7 * (1 - q));
    } else {
      const s = p > 0.92 ? 1 : 1, sy = p > 0.92 ? Math.max(0.02, 1 - (p - 0.92) / 0.08) : 1;
      c.globalCompositeOperation = 'lighter'; place(T.rouge, s * 0.8, -3 * U, 0, 0.8, sy); place(T.bleu, s * 0.8, 3 * U, 0, 0.8, sy); c.globalCompositeOperation = 'source-over';
      place(spr, s * 0.8, 0, 0, 1, sy);
      if (p > 0.58) {
        const name = P.signature || '', n = Math.floor(clamp((p - 0.58) / 0.12, 0, 1) * name.length), chars = '#%&@$*+=';
        const shown = name.slice(0, n) + (n < name.length ? chars[Math.floor(t * 30) % chars.length] : '');
        c.save(); c.translate(W / 2, H * 0.44 + spr.height * 0.42 * 0.8); c.scale(1, sy);
        c.font = F.droit(Math.round(54 * U)); c.letterSpacing = `${6 * U}px`; c.textAlign = 'center'; c.fillStyle = '#fff';
        c.shadowColor = 'rgba(255,255,255,0.5)'; c.shadowBlur = 12 * U; c.fillText(shown, 0, 0); c.restore();
        c.letterSpacing = '0px';
      }
    }
  }
  function drawFin(c, t) {
    drawEffects(c, t, 'fond');
    const [a, b] = P.fin, p = (t - a) / (b - a), spr = st.titreSpr;
    c.save(); c.translate(W * lerp(0.42, 0.58, p), H / 2); c.scale(1 + p * 0.08, 1 + p * 0.08);
    c.globalAlpha = clamp(p / 0.1, 0, 1) * clamp((1 - p) / 0.45, 0, 1) * (0.7 + 0.3 * noise1(t * 10));
    c.filter = `blur(${(3 + 4 * Math.abs(Math.sin(t * 3))) * U}px)`; c.drawImage(spr, -spr.width / 2, -spr.height / 2); c.filter = 'none';
    c.globalAlpha *= 0.6; c.drawImage(spr, -spr.width / 2 + 6 * U, -spr.height / 2); c.restore();
    if (P.fin_artiste && P.artiste) { // nom de l'artiste au-dessus du titre, sur la fin instrumentale
      const al = clamp(p / 0.08, 0, 1) * clamp((1 - p) / 0.3, 0, 1); let px = Math.round(230 * U); c.font = F.cond(px);
      const tw = c.measureText(P.artiste).width; if (tw > SW * 0.85) { px = Math.floor(px * SW * 0.85 / tw); c.font = F.cond(px); }
      c.save(); c.globalAlpha = al; c.textAlign = 'center'; c.shadowColor = 'rgba(255,200,60,0.9)'; c.shadowBlur = 30 * U;
      c.fillStyle = '#ff1a22'; c.fillText(P.artiste, OX + Math.sin(t * 2) * 8 * U, OY - spr.height * 0.75); c.restore();
    }
    drawEffects(c, t, 'avant');
  }
  function glitch(c, t, amp) { // tranches horizontales décalées
    const img = st.tmp, x = img.getContext('2d'); x.globalCompositeOperation = 'copy'; x.drawImage(c.canvas, 0, 0); x.globalCompositeOperation = 'source-over';
    const n = 7, seed = Math.floor(t * 30);
    for (let i = 0; i < n; i++) {
      const y = h1(seed * 7 + i) * H, h = H * (0.02 + h1(seed + i * 3) * 0.08), dx = (h1(seed * 3 + i) - 0.5) * 2 * amp;
      c.drawImage(img, 0, y, W, h, dx, y, W, h);
    }
  }

  // ---------- scène complète ----------
  function drawScene(c, t, depth = 0) {
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.shadowBlur = 0;
    c.fillStyle = '#000'; c.fillRect(0, 0, W, H);
    if (t < introFin()) { drawIntro(c, t); return; }
    if (P.fin && t >= P.fin[0]) { drawFin(c, t); return; }
    if (depth === 0 && P.recap && inR(t, P.recap)) {
      const r = st.recap[Math.max(0, lastIdx(st.recap, t))];
      drawScene(c, r.src + (t - r.t), 1);
      drawEffects(c, t, 'fond'); drawImages(c, t, 'fond'); drawImages(c, t, 'avant'); drawEffects(c, t, 'avant');
      if (t - r.t < 0.07) glitch(c, t, 60 * U);
      return;
    }
    drawEffects(c, t, 'fond'); drawImages(c, t, 'fond');
    const cam = camAt(t), pu = punchAt(t);
    const z = cam.z * (1 + 0.07 * pu), amp = (2.5 + 11 * Math.min(pu, 1)) * U;
    drawWorld(c, t, { ...cam, z }, noise1(t * 9) * amp, noise1(t * 9 + 50) * amp);
    drawImages(c, t, 'avant'); drawEffects(c, t, 'avant');
  }
  function post(c, t) {
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.shadowBlur = 0;
    const pu = punchAt(t), fi = lastIdx(st.flashes, t), fl = fi >= 0 ? st.flashes[fi] : null, since = fl ? t - fl.t : 9;
    const inLyrics = !(t < introFin()) && !(P.fin && t >= P.fin[0]);
    if (inLyrics && (pu > 0.85 || since < 0.07)) { // aberration chromatique
      const amt = (since < 0.07 ? 10 : 6 * (pu - 0.85) / 0.55 + 2) * U;
      const R = st.tmpR.getContext('2d'), C = st.tmpC.getContext('2d');
      R.globalCompositeOperation = 'copy'; R.drawImage(c.canvas, 0, 0); R.globalCompositeOperation = 'multiply'; R.fillStyle = '#f00'; R.fillRect(0, 0, W, H);
      C.globalCompositeOperation = 'copy'; C.drawImage(c.canvas, 0, 0); C.globalCompositeOperation = 'multiply'; C.fillStyle = '#0ff'; C.fillRect(0, 0, W, H);
      c.globalCompositeOperation = 'copy'; c.drawImage(st.tmpC, -amt, 0); c.globalCompositeOperation = 'lighter'; c.drawImage(st.tmpR, amt, 0); c.globalCompositeOperation = 'source-over';
    }
    if (fl && since < 0.12) { c.fillStyle = `rgba(${fl.c},${0.55 * (1 - since / 0.12)})`; c.fillRect(0, 0, W, H); }
    c.drawImage(st.vignette, 0, 0);
    const g = st.grain[Math.floor(t * P.fps) % 4]; c.globalAlpha = 0.055; c.globalCompositeOperation = 'overlay';
    const ox = -h1(Math.floor(t * P.fps)) * 256, oy = -h1(Math.floor(t * P.fps) + 9) * 256;
    for (let y = oy; y < H; y += 256) for (let x = ox; x < W; x += 256) c.drawImage(g, x, y);
    c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
  }

  function blurVector(t) { // déplacement à l'écran de l'image pendant l'obturation (180°)
    const inLyrics = st.cams.length && !(t < introFin()) && !(P.fin && t >= P.fin[0]) && !(P.recap && inR(t, P.recap));
    if (!inLyrics) return [0, 0];
    const a = camAt(t), b = camAt(t - 0.22 / P.fps), dx = a.x - b.x, dy = a.y - b.y, c = Math.cos(b.r), s = Math.sin(b.r);
    return [-(dx * c - dy * s) * b.z, -(dx * s + dy * c) * b.z];
  }
  window.cameras = (a, b) => st.cams.filter(k => k.t >= a && k.t <= b).map(k => ({ t: k.t, d: k.d, cut: !!k.cut, to: k.to && { x: Math.round(k.to.x), y: Math.round(k.to.y), z: +k.to.z.toFixed(4) } })); // pour vérifier le trajet caméra
  window.audit = function (t) { // pour vérifier : mots et logos/images visibles au temps t
    st.audit = { mots: [] }; drawScene(ctx, t); const r = st.audit; st.audit = null;
    const iw = lastIdx(st.mots, t, 't0'); r.ph = iw >= 0 ? st.mots[iw].phrase : -1;
    r.images = (P.images || []).filter(im => im.t0 >= 0 && t >= im.t0 && t < im.t1).map(im => ({ sur: im.sur || im.icone, ph: im._ph, x: im.x, y: im.y }));
    r.effets = (P.effets || []).filter(e => e.sur && e.t0 >= 0 && t >= e.t0 && t < e.t1).map(e => ({ type: e.type, ph: e._ph }));
    return r;
  };
  window.renderFrame = function (t) {
    drawScene(ctx, t);
    let [vx, vy] = blurVector(t), L = Math.hypot(vx, vy);
    if (L > 48 * U) { vx *= 48 * U / L; vy *= 48 * U / L; L = 48 * U; }
    if (L > 10 * U) { // flou de mouvement directionnel : moyenne de copies décalées le long du mouvement
      const n = Math.min(18, Math.ceil(L / (5 * U))), A = st.acc.getContext('2d');
      A.globalCompositeOperation = 'copy'; A.drawImage(cv, 0, 0); A.globalCompositeOperation = 'source-over';
      for (let i = 1; i <= n; i++) { ctx.globalAlpha = 1 / (i + 1); ctx.drawImage(st.acc, -vx * i / n, -vy * i / n); }
      ctx.globalAlpha = 1;
    }
    post(ctx, t);
    if (P.hook && t < P.hook.t1) drawHook(ctx, t);
    if (P.palette) palette(ctx);
  };
  // ---------- hook : la première seconde doit accrocher (norme 0) ----------
  // Plein écran au-dessus de tout de 0 à hook.t1 : les mots de la 1re phrase claquent en géant au moment où ils sont
  // chantés (écrasés 1,7 -> 1 en 0,08 s), flash + tremblement + séparation RGB à chaque mot, logo/image qui claque,
  // fond qui pulse ; à t1 coupe nette sur le clip.
  function drawHook(c, t) {
    const hk = P.hook, ws = st.mots.filter(w => w.phrase === (hk.phrase || 0)), U2 = Math.min(W, H) / 1080;
    const actifs = ws.filter(w => t >= w.t0 - 0.03), last = actifs[actifs.length - 1], since = last ? t - last.t0 + 0.03 : 9;
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0);
    const g = c.createRadialGradient(OX, OY, 0, OX, OY, Math.max(W, H) * 0.7), pulse = Math.exp(-since * 9);
    g.addColorStop(0, `rgb(${120 + 100 * pulse},${12 + 20 * pulse},${8})`); g.addColorStop(0.55, '#2a0503'); g.addColorStop(1, '#090101');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    for (let i = 0; i < 9; i++) { // stries de vitesse
      const y = ((i * 0.137 + t * 2.3) % 1) * H; c.fillStyle = `rgba(255,${60 + i * 15},40,${0.06 + 0.05 * pulse})`; c.fillRect(0, y, W, 6 * U2 + 20 * pulse * U2);
    }
    const sh = 26 * U2 * pulse; c.translate(OX + (Math.sin(t * 91) * sh), OY + (Math.cos(t * 77) * sh));
    if (hk.icone && (window.ICONS || {})[hk.icone] && t >= (hk.icone_t || 0)) { // logo/image qui claque derrière le texte
      const k = Math.min(1, (t - (hk.icone_t || 0)) / 0.09), sc = 1.5 - 0.5 * k, sp = sprite(hk.icone, 'rouge', Math.round(SW * 0.95));
      c.globalAlpha = 0.4; c.save(); c.rotate(-0.12); c.scale(sc, sc); c.drawImage(sp.cv, -sp.cx, -sp.cy); c.restore(); c.globalAlpha = 1;
    }
    const lignes = hk.lignes || [ws.map(w => w.txt)], tot = lignes.length;
    let k = 0;
    lignes.forEach((L, li) => {
      const txt = L.join(' ').toUpperCase(), ww = ws.slice(k, k + L.length); k += L.length;
      const ok = ww.filter(w => t >= w.t0 - 0.03), tous = ww.map(w => w.txt.toUpperCase().replace(/[,.]+$/, '')).join(' ');
      const vis = ok.map(w => w.txt.toUpperCase().replace(/[,.]+$/, '')).join(' ');
      let px = Math.round((li === tot - 1 ? 330 : 150) * U2); c.font = F.main(px);
      const full = c.measureText(txt.replace(/[,.]/g, '')).width * 1.1; if (full > SW * 0.94) px = Math.floor(px * SW * 0.94 / full); c.font = F.main(px);
      const d = ok.length ? t - ok[ok.length - 1].t0 + 0.03 : 9, sc = d < 0.08 ? 1.7 - 0.7 * (d / 0.08) : 1 + 0.04 * Math.sin(t * 40);
      const y = (li - (tot - 1) / 2) * px * 1.05 + (li === tot - 1 ? px * 0.35 : 0);
      c.save(); c.translate(0, y); c.scale(sc, sc); c.textAlign = 'center'; c.textBaseline = 'alphabetic';
      const fill = li === tot - 1 ? '#ff1a22' : '#ffffff';
      { const wt = c.measureText(tous).width; c.save(); c.textAlign = 'left'; c.lineWidth = 4 * U2; c.strokeStyle = 'rgba(255,255,255,0.55)'; // contour des mots à venir
        c.strokeText(tous, -wt / 2, 0); c.restore(); }
      if (!ok.length) { c.restore(); return; }
      { const wt = c.measureText(tous).width; c.textAlign = 'left'; c.translate(-wt / 2, 0); c.scale(1, 1); }
      if (d < 0.12) { c.globalAlpha = 0.7; c.fillStyle = '#00e5ff'; c.fillText(vis, -10 * U2, 0); c.fillStyle = '#ff004c'; c.fillText(vis, 10 * U2, 0); c.globalAlpha = 1; }
      c.shadowColor = 'rgba(255,200,60,0.9)'; c.shadowBlur = 50 * U2; c.fillStyle = fill; c.fillText(vis, 0, 0);
      c.shadowBlur = 0; c.lineWidth = 3 * U2; c.strokeStyle = '#ffd200'; c.strokeText(vis, 0, 0); c.restore();
    });
    c.restore();
    if (t < 0.07) { c.fillStyle = `rgba(255,240,220,${0.6 * (1 - t / 0.07)})`; c.fillRect(0, 0, W, H); } // flash d'ouverture
    if (since < 0.06) { c.fillStyle = `rgba(255,240,220,${0.55 * (1 - since / 0.06)})`; c.fillRect(0, 0, W, H); }
    if (t > hk.t1 - 0.05) { c.fillStyle = `rgba(255,255,255,${(t - hk.t1 + 0.05) / 0.05 * 0.8})`; c.fillRect(0, 0, W, H); }
  }
  // ---------- palette du clip (choisie avant chaque clip, ex. couleurs de la pochette) ----------
  // Le moteur dessine en rouge/orange ; ici on remplace les teintes : rouge -> "accent", jaune -> "accent2",
  // les teintes entre les deux sont interpolées (le dégradé feu devient un dégradé accent2 -> accent).
  // Les roses/magentas suivent l'accent. Le noir prend la teinte "noir". Blanc et gris ne changent pas.
  let PAL = null;
  function hueOf(hex) { const n = parseInt(hex.slice(1), 16), r = (n >> 16) / 255, g = (n >> 8 & 255) / 255, b = (n & 255) / 255, M = Math.max(r, g, b), m = Math.min(r, g, b), d = M - m;
    if (!d) return 0; let h = M === r ? ((g - b) / d) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; return h < 0 ? h + 360 : h; }
  function palette(c) {
    if (!PAL) {
      const a = hueOf(P.palette.accent), a2 = hueOf(P.palette.accent2 || P.palette.accent), lut = new Float32Array(361);
      const mix = (x, y, f) => { let d = ((y - x + 540) % 360) - 180; return (x + d * f + 360) % 360; };
      for (let h = 0; h <= 360; h++) {
        if (h <= 60) lut[h] = mix(a, a2, h / 60);
        else if (h >= 290) lut[h] = mix(a, (a + (P.palette.decal_rose ?? 15) + 360) % 360, (360 - h) / 70);
        else lut[h] = h;
      }
      const n = parseInt((P.palette.noir || '#000000').slice(1), 16);
      PAL = { lut, nr: n >> 16, ng: n >> 8 & 255, nb: n & 255, sat: P.palette.saturation ?? 1 };
    }
    const img = c.getImageData(0, 0, W, H), d = img.data, { lut, nr, ng, nb, sat } = PAL;
    for (let i = 0; i < d.length; i += 4) {
      const r = d[i], g = d[i + 1], b = d[i + 2], M = r > g ? (r > b ? r : b) : (g > b ? g : b), m = r < g ? (r < b ? r : b) : (g < b ? g : b), D = M - m;
      if (D > 18) {
        let h = M === r ? (g - b) / D : M === g ? (b - r) / D + 2 : (r - g) / D + 4; h *= 60; if (h < 0) h += 360;
        const hors = h > 60 && h < 290, H2 = hors ? h : lut[h | 0], S = Math.min(1, D / M * (hors ? sat * (P.palette.hors ?? 0.22) : sat)), V = M;
        const k = H2 / 60, f = k - Math.floor(k), p2 = V * (1 - S), q = V * (1 - S * f), u = V * (1 - S * (1 - f));
        switch (Math.floor(k) % 6) { case 0: d[i] = V; d[i + 1] = u; d[i + 2] = p2; break; case 1: d[i] = q; d[i + 1] = V; d[i + 2] = p2; break;
          case 2: d[i] = p2; d[i + 1] = V; d[i + 2] = u; break; case 3: d[i] = p2; d[i + 1] = q; d[i + 2] = V; break;
          case 4: d[i] = u; d[i + 1] = p2; d[i + 2] = V; break; default: d[i] = V; d[i + 1] = p2; d[i + 2] = q; }
      }
      if (M < 60) { const f = 1 - M / 60; d[i] += nr * f; d[i + 1] += ng * f; d[i + 2] += nb * f; }
    }
    c.putImageData(img, 0, 0);
  }
  window.boot = async function (projet) {
    P = projet; P.fps = P.fps || 30; W = P.W || 1920; H = P.H || 1080; U = Math.min(W, H) / 1080; // vertical : unité sur le petit côté
    // zone sûre en vertical (1080x1920) : haut 10 %, bas 22 % (légende, musique), gauche 6 %, droite 13 % (colonne de boutons)
    ZS = P.zone_sure || (W < H ? { h: 0.10, b: 0.22, g: 0.06, d: 0.13 } : { h: 0, b: 0, g: 0, d: 0 });
    OX = W * (ZS.g + 1 - ZS.d) / 2; OY = H * (ZS.h + 1 - ZS.b) / 2; SW = W * (1 - ZS.g - ZS.d); SH = H * (1 - ZS.h - ZS.b);
    cv = document.getElementById('c'); cv.width = W; cv.height = H; ctx = cv.getContext('2d');
    await loadFonts(); await loadIcons(); await loadPhotos(); makeTextures(); setup();
    return { frames: Math.ceil(P.duree * P.fps), blocs: st.blocks.length, mots: st.mots.length, cams: st.cams.length };
  };
})();
