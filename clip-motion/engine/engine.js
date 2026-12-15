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
    main: px => `italic 900 semi-expanded ${px}px Saira`,
    cond: px => `italic 800 extra-condensed ${px}px Saira`,
    droit: px => `normal 600 normal ${px}px Saira`,
    brush: px => `normal 400 normal ${px}px Marker`,
    bebas: px => `normal 400 normal ${px}px Bebas`,
  };
  const CAP = { main: 0.7, cond: 0.7, droit: 0.7, brush: 0.75, bebas: 0.7 };
  const ITAL = { main: 0.1, cond: 0.1, droit: 0, brush: 0.02, bebas: 0 };
  const PETITS = new Set(("LE LA LES L' DE DU DES D' UN UNE ET À A EN J' JE TU IL ELLE ON NOUS VOUS ILS MA MON MES TA TON TES SA SON SES " +
    "CE CES CET QUE QU' QUI DANS POUR PAS Y L' AU AUX SUR PAR SE S' ME M' TE T' ÇA CA NE N' OU OÙ MAIS DONC SI LUI LEUR NOS VOS EST C'EST " +
    "J'AI J'SUIS AVEC SANS COMME TOUT PLUS TRÈS Y'A MOI TOI").split(' '));

  let P, W, H, U, cv, ctx;
  const S = 160; // taille de base d'un mot fort, en unités monde
  const st = {}; // état préparé

  // ---------- chargement ----------
  async function loadFonts() {
    const faces = [
      new FontFace('Saira', 'url(assets/fonts/saira-italic.woff2)', { style: 'italic', weight: '100 900', stretch: '50% 125%' }),
      new FontFace('Saira', 'url(assets/fonts/saira-normal.woff2)', { style: 'normal', weight: '100 900', stretch: '50% 125%' }),
      new FontFace('Marker', 'url(assets/fonts/permanent-marker.woff2)'),
      new FontFace('Bebas', 'url(assets/fonts/bebas-neue.woff2)'),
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
    st.smoke = { rouge: tint(sm, '#c0101a'), gris: tint(sm, '#8a8a8a') };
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
  function buildBlock(ws, rnd, scale) {
    const n = ws.length;
    let iFort = 0, best = -1;
    ws.forEach((w, k) => {
      const L = w.txt.replace(/[^A-Z0-9À-Ý]/g, '').length;
      w.petit = PETITS.has(w.txt.replace(/[.,!?]/g, '')) || L <= 2;
      const sc = (w.petit ? 0 : L) + (k === n - 1 ? 2.5 : 0) + rnd() * 2.5;
      if (sc > best) { best = sc; iFort = k; }
    });
    ws.forEach((w, k) => {
      let lvl = w.petit ? 0.33 : 0.6;
      if (k === iFort) lvl = 0.95 + rnd() * 0.25;
      else if (!w.petit && rnd() < 0.18) lvl = 0.82;
      w.font = w.petit ? (rnd() < 0.1 ? 'brush' : 'main') : (rnd() < 0.12 ? 'cond' : rnd() < 0.03 ? 'brush' : 'main');
      if (w.font === 'cond') lvl *= 1.4;
      w.fort = k === iFort;
      w.px = S * lvl * scale; w.lrot = 0;
    });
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
    const gapX = S * 0.15 * scale, gapY = S * 0.13 * scale, maxW = S * scale * (5 + rnd() * 2.8);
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
  function extents(B) { const c = Math.abs(Math.cos(B.rot)), s = Math.abs(Math.sin(B.rot)); B.ew = B.w * c + B.h * s; B.eh = B.w * s + B.h * c; }
  function overlaps(list, x, y, ew, eh, m) { return list.some(Q => Math.abs(Q.x - x) < (Q.ew + ew) / 2 + m && Math.abs(Q.y - y) < (Q.eh + eh) / 2 + m); }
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
    const mw = 1400, mh = 560, m = mk(mw, mh), mx = m.getContext('2d');
    let px = 520; mx.font = F.main(px);
    while (mx.measureText(txt).width > mw * 0.94) { px -= 10; mx.font = F.main(px); }
    const tw = mx.measureText(txt).width;
    mx.fillStyle = '#fff'; mx.fillText(txt, (mw - tw) / 2, mh / 2 + px * CAP.main / 2);
    const data = mx.getImageData(0, 0, mw, mh).data;
    const k = 7.2; // unités monde par pixel de masque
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
    for (let n = 0; n < 12000 && list.length < 700; n++) {
      const x = mo.ox + rnd() * mo.WW, y = mo.oy + rnd() * mo.HH;
      if (!mo.inside(x, y)) continue;
      const big = n < 6000; // d'abord de gros mots, puis on comble les trous avec des petits
      const w = { txt: pool[Math.floor(rnd() * pool.length)], font: rnd() < 0.15 ? 'cond' : 'main', px: S * 0.62 * (big ? 0.55 + rnd() * 0.7 : 0.25 + rnd() * 0.3) };
      measureWord(w);
      const B = { w: w.w, h: w.h, rot: rnd() < 0.3 ? -Math.PI / 2 : 0 }; extents(B);
      if (mo.rectIn(x, y, B.ew, B.eh) && !overlaps(all, x, y, B.ew, B.eh, S * 0.03)) { B.x = x; B.y = y; B.word = w; all.push(B); list.push(B); }
    }
    // calque pré-rendu (contours néon rouges + lettres sombres derrière)
    const LW = 3600, sc = LW / mo.WW, LH = Math.ceil(mo.HH * sc), L = mk(LW, LH), lx = L.getContext('2d');
    lx.shadowColor = 'rgba(200,0,15,0.8)'; lx.shadowBlur = 30; lx.drawImage(tint(mo.mask, '#2a0306'), 0, 0, LW, LH);
    lx.shadowColor = 'rgba(255,0,20,0.9)'; lx.shadowBlur = 5;
    for (const B of list) {
      lx.save(); lx.translate((B.x - mo.ox) * sc, (B.y - mo.oy) * sc); lx.rotate(B.rot); lx.scale(sc, sc);
      lx.font = F[B.word.font](B.word.px); lx.lineWidth = 3.4 / sc * 0.35; lx.strokeStyle = 'rgba(255,40,50,0.9)';
      lx.strokeText(B.word.txt, -B.word.w / 2, B.word.h / 2); lx.restore();
    }
    mo.layer = L; mo.sc = sc;
  }

  // ---------- préparation ----------
  function setup() {
    const rnd = mulberry32(P.graine || 7);
    const sections = P.sections || [];
    const secAt = t => sections.find(s => t >= s.t0 && t < s.t1) || { style: 'couplet' };
    const mots = P.mots.map((m, i) => ({ ...m, i, txt: String(m.txt).toUpperCase().replace(/’/g, "'") }));
    mots.forEach((w, i) => { const nx = mots[i + 1]; w.tEnd = nx ? Math.min(nx.t0, w.t1 + 0.8) : w.t1 + 0.8; });
    const phrases = []; mots.forEach(w => { const last = phrases[phrases.length - 1]; if (!last || last[0].phrase !== w.phrase) phrases.push([w]); else last.push(w); });
    st.mots = mots; st.blocks = [];
    const pool = mots.map(w => w.txt);
    let cl = null, clCount = 0, cap = 0, lastSec = null;
    const newCluster = (mos) => { clCount++; cl = { ox: clCount * 40000, oy: (clCount % 2) * 9000, blocks: [], id: clCount }; cap = 4 + Math.floor(rnd() * 4); if (mos) buildMosaic(cl, rnd); return cl; };
    for (const ph of phrases) {
      const sec = secAt(ph[0].t0), isMos = sec.style === 'mosaique' && P.mosaique;
      if (!cl || sec !== lastSec || (!cl.mos && cl.blocks.length >= cap)) newCluster(isMos);
      lastSec = sec;
      let B;
      if (isMos) {
        let sc = 0.6, ok = false;
        for (let k = 0; k < 4 && !ok; k++, sc *= 0.82) { B = buildBlock(ph, rnd, sc); ok = cl.placeMosaic(B); }
        if (!ok) { B.rot = 0; extents(B); B.x = cl.mos.ox + cl.mos.WW + B.ew; B.y = cl.oy; cl.blocks.push(B); }
      } else { B = buildBlock(ph, rnd, 1); placeInCluster(cl, B, rnd); }
      B.cluster = cl; B.idx = st.blocks.length; B.sec = sec.style; st.blocks.push(B);
      B.r = Math.hypot(B.w, B.h) / 2;
      for (const w of ph) {
        w.block = B;
        const s = sec.style;
        w.anim = pick(rnd, [['pop', 0.5], ['ecrase', 0.3], ['glisse', 0.2]]);
        if (s === 'refrain') { w.act = w.fort ? pick(rnd, [['feu', 0.6], ['blanc', 0.4]]) : 'blanc'; w.arch = pick(rnd, [['neon', 0.6], ['rougeSombre', 0.2], ['gris', 0.2]]); }
        else if (s === 'mosaique') { w.act = pick(rnd, [['blanc', 0.6], ['feu', 0.4]]); w.arch = pick(rnd, [['neon', 0.85], ['contourBlanc', 0.15]]); }
        else { w.act = w.fort ? pick(rnd, [['blanc', 0.75], ['rouge', 0.25]]) : 'blanc'; w.arch = pick(rnd, [['gris', 0.34], ['rougeSombre', 0.3], ['contourRouge', 0.18], ['contourBlanc', 0.1], ['grisFonce', 0.08]]); }
        w.camTurn = w.lrot && rnd() < 0.5;
      }
    }
    for (const c of new Set(st.blocks.map(b => b.cluster))) if (c.mos) fillMosaic(c, rnd, pool);
    st.mosCluster = st.blocks.map(b => b.cluster).find(c => c.mos) || null;
    buildCamera();
    st.kicks = ((P.rythme && P.rythme.kicks) || []).filter(k => k.f > 0.3);
    st.beats = ((P.rythme && P.rythme.beats) || []).map(t => ({ t }));
    // titres usés
    st.titreSpr = distressed(P.titre || '', 'main', Math.round(190 * U), '#c4121a', 3);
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
    st.recap.forEach(r => st.flashes.push({ t: r.t, c: '255,40,40' }));
    st.flashes.sort((a, b) => a.t - b.t);
  }

  // ---------- caméra ----------
  function wordCenter(w) {
    const B = w.block, lx = w.lrot ? w.lx - w.h / 2 : w.lx + w.w / 2, ly = w.lrot ? w.ly - w.w / 2 : w.ly - w.h / 2;
    const c = Math.cos(B.rot), s = Math.sin(B.rot); return [B.x + lx * c - ly * s, B.y + lx * s + ly * c];
  }
  function target(w) {
    const B = w.block, small = Math.abs(B.rot) < 0.3 && B.rot !== 0;
    let r = small ? -B.rot * 0.45 : -B.rot;
    if (w.camTurn) r = -(B.rot + w.lrot);
    const rel = r + B.rot, cr = Math.abs(Math.cos(rel)), sr = Math.abs(Math.sin(rel));
    const bw = B.w * cr + B.h * sr, bh = B.w * sr + B.h * cr;
    const wr = r + B.rot + w.lrot, cw = Math.abs(Math.cos(wr)), sw = Math.abs(Math.sin(wr));
    const ww = w.w * cw + w.h * sw, wh = w.w * sw + w.h * cw;
    const zB = Math.min(0.8 * W / bw, 0.7 * H / bh), zW = Math.min(0.7 * W / ww, 0.42 * H / wh);
    const z = Math.sqrt(zB * Math.min(zW, zB * 2.4));
    const [wx, wy] = wordCenter(w);
    return { x: lerp(B.x, wx, 0.55), y: lerp(B.y, wy, 0.55), z, r };
  }
  function buildCamera() {
    const K = [];
    let prev = null;
    const dz = P.mosaique && P.mosaique.dezoom;
    for (const w of st.mots) {
      if (dz && w.t0 >= dz[0]) break;
      const cut = !prev || prev.block.cluster !== w.block.cluster;
      const same = prev && prev.block === w.block;
      K.push({ t: w.t0 - (cut ? 0 : 0.05), d: cut ? 0 : same ? 0.16 : 0.26, to: target(w), cut, whip: !same && !cut });
      prev = w;
    }
    if (dz && st.mosCluster) {
      const mo = st.mosCluster.mos;
      K.push({ t: dz[0], d: dz[1] - dz[0], to: { x: mo.cx, y: mo.cy, z: Math.min(0.9 * W / mo.WW, 0.85 * H / mo.HH), r: 0 }, cut: false, ease: eInOutCubic, hold: true });
    }
    K.forEach((k, i) => { k.from = i === 0 ? k.to : evalK(K[i - 1], k.t); });
    st.cams = K;
  }
  function evalK(k, t) {
    const p = k.d > 0 ? clamp((t - k.t) / k.d, 0, 1) : 1, e = (k.ease || eInOutExpo)(p);
    const a = k.from || k.to, b = k.to;
    const s = { x: lerp(a.x, b.x, e), y: lerp(a.y, b.y, e), z: Math.exp(lerp(Math.log(a.z), Math.log(b.z), e)), r: a.r + angDiff(a.r, b.r) * e };
    if (k.whip) s.z *= 1 - 0.14 * Math.sin(Math.PI * p);
    const after = Math.max(0, t - k.t - k.d);
    s.z *= k.hold ? 1 - Math.min(0.06, after * 0.02) : 1 + Math.min(0.05, after * 0.03);
    return s;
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
  function glowText(c, w, fill, glow, blur, a) {
    c.globalAlpha = a; c.fillStyle = fill; c.shadowColor = glow;
    c.shadowBlur = blur * 1.6 * U; c.fillText(w.txt, 0, 0);
    c.shadowBlur = blur * 0.5 * U; c.fillText(w.txt, 0, 0); c.shadowBlur = 0;
  }
  function drawActive(c, w, a, lw) {
    if (w.act === 'feu') {
      const g = c.createLinearGradient(0, -w.h, 0, 0);
      g.addColorStop(0, '#fff45c'); g.addColorStop(0.45, '#ffb000'); g.addColorStop(0.8, '#ff3a00'); g.addColorStop(1, '#c80010');
      glowText(c, w, g, 'rgba(255,110,0,0.9)', 24, a);
      c.lineWidth = 2 * lw; c.strokeStyle = 'rgba(70,0,0,0.9)'; c.strokeText(w.txt, 0, 0);
    } else if (w.act === 'rouge') glowText(c, w, '#ff1a22', 'rgba(255,20,30,0.9)', 26, a);
    else glowText(c, w, '#ffffff', 'rgba(255,255,255,0.85)', 26, a);
  }
  function drawArch(c, w, a, lw) {
    c.globalAlpha = a;
    switch (w.arch) {
      case 'gris': c.fillStyle = '#8d8d8d'; c.fillText(w.txt, 0, 0); break;
      case 'grisFonce': c.fillStyle = '#4b4b4b'; c.fillText(w.txt, 0, 0); break;
      case 'rougeSombre': c.fillStyle = '#7c0b10'; c.fillText(w.txt, 0, 0); break;
      case 'contourRouge': c.lineWidth = 2.6 * lw; c.strokeStyle = '#d3121b'; c.strokeText(w.txt, 0, 0); break;
      case 'contourBlanc': c.lineWidth = 2.2 * lw; c.strokeStyle = 'rgba(235,235,235,0.9)'; c.strokeText(w.txt, 0, 0); break;
      case 'neon':
        c.fillStyle = 'rgba(38,0,2,0.85)'; c.fillText(w.txt, 0, 0);
        c.shadowColor = 'rgba(255,0,20,0.95)'; c.shadowBlur = 16 * U; c.lineWidth = 3 * lw; c.strokeStyle = '#ff2b33'; c.strokeText(w.txt, 0, 0);
        c.shadowBlur = 0; c.lineWidth = 1.1 * lw; c.strokeStyle = '#ffb3b3'; c.strokeText(w.txt, 0, 0); break;
    }
  }
  function drawWord(c, w, t, z, dim) {
    const dt = t - w.t0; if (dt < 0) return;
    c.save(); c.translate(w.lx, w.ly); if (w.lrot) c.rotate(w.lrot);
    let a = 1; const D = 0.13;
    if (dt < D) {
      const p = dt / D; let s = 1;
      if (w.anim === 'pop') s = p < 0.55 ? lerp(0.25, 1.14, eOutExpo(p / 0.55)) : lerp(1.14, 1, smooth((p - 0.55) / 0.45));
      else if (w.anim === 'ecrase') s = lerp(1.6, 1, eOutExpo(p));
      if (s !== 1) { c.translate(w.w / 2, -w.h / 2); c.scale(s, s); c.translate(-w.w / 2, w.h / 2); }
      if (w.anim === 'glisse') { c.beginPath(); c.rect(-w.px * 0.2, -w.h * 1.3, w.w + w.px * 0.4, w.h * 1.55); c.clip(); c.translate(0, lerp(w.h * 1.25, 0, eOutExpo(p))); }
      a = clamp(p / 0.3, 0, 1);
    }
    c.font = F[w.font](w.px);
    const lw = 1 / z;
    if (t < w.tEnd) drawActive(c, w, a, lw);
    else {
      const q = clamp((t - w.tEnd) / 0.12, 0, 1);
      if (q < 1) drawActive(c, w, a * (1 - q), lw);
      drawArch(c, w, a * q * dim, lw);
    }
    c.restore();
  }
  function drawWorld(c, t, cam, shx, shy) {
    c.save();
    c.translate(W / 2 + shx, H / 2 + shy); c.rotate(cam.r); c.scale(cam.z, cam.z); c.translate(-cam.x, -cam.y);
    const view = Math.hypot(W, H) / 2 / cam.z;
    const mc = st.mosCluster;
    if (mc && t >= P.mosaique.t0 && Math.hypot(mc.mos.cx - cam.x, mc.mos.cy - cam.y) < view + mc.mos.WW) {
      const mo = mc.mos, pulse = 0.75 + 0.25 * Math.sin(t * 6);
      c.globalAlpha = clamp((t - P.mosaique.t0) / 0.3, 0, 1) * (t > P.mosaique.dezoom[0] ? pulse : 0.8);
      c.drawImage(mo.layer, mo.ox, mo.oy, mo.WW, mo.HH); c.globalAlpha = 1;
    }
    const iw = lastIdx(st.mots, t, 't0'), cur = iw >= 0 ? st.mots[iw].block.idx : -1;
    for (const B of st.blocks) {
      if (B.words[0].t0 > t) continue;
      if (Math.hypot(B.x - cam.x, B.y - cam.y) > view + B.r) continue;
      const dim = B.idx >= cur - 1 ? 1 : 0.72;
      c.save(); c.translate(B.x, B.y); c.rotate(B.rot);
      for (const w of B.words) drawWord(c, w, t, cam.z, dim);
      c.restore();
    }
    c.restore();
  }

  // ---------- images et effets (en coordonnées écran) ----------
  function drawImages(c, t, couche) {
    for (const im of P.images || []) {
      if ((im.couche || 'avant') !== couche || t < im.t0 || t >= im.t1) continue;
      const sz = Math.round(im.taille * H), spr = sprite(im.icone, im.style, sz); if (!spr) continue;
      const dt = t - im.t0, rest = im.t1 - t;
      let x = im.x * W, y = im.y * H, s = 1 + 0.03 * dt, rot = (im.rot || 0) * DEG, a = 1, sy = 1;
      const D = 0.22;
      if (dt < D) {
        const p = dt / D;
        if (im.anim === 'glisse-g') x = lerp(-spr.cv.width / 2, x, eOutExpo(p));
        else if (im.anim === 'glisse-d') x = lerp(W + spr.cv.width / 2, x, eOutExpo(p));
        else if (im.anim === 'tourne') { rot += lerp(-90 * DEG, 0, eOutExpo(p)); s *= lerp(0.3, 1, eOutExpo(p)); }
        else s *= p < 0.6 ? lerp(0, 1.12, eOutExpo(p / 0.6)) : lerp(1.12, 1, smooth((p - 0.6) / 0.4));
        a = clamp(p / 0.25, 0, 1);
      }
      if (rest < 0.1) sy = rest / 0.1; // sortie : écrasement vertical
      if (im.tourne) rot += im.tourne * DEG * dt;
      if (im.bob) { y -= Math.abs(Math.sin(dt * 11)) * sz * 0.05; rot += Math.sin(dt * 11) * 0.05; }
      c.save(); c.globalAlpha = a; c.translate(x, y); c.rotate(rot); c.scale(s, s * sy); c.drawImage(spr.cv, -spr.cx, -spr.cy); c.restore();
    }
  }
  const COUCHE = { aplat: 'fond', tache: 'fond', cercle: 'fond', tv: 'fond', tapis: 'fond', flammes: 'fond', fumee: 'fond', stries: 'fond', bulles: 'fond', neige: 'avant', etincelles: 'avant', braises: 'avant', herbe: 'avant', cible: 'avant' };
  function drawEffects(c, t, couche) {
    for (const e of P.effets || []) {
      if ((e.couche || COUCHE[e.type]) !== couche || t < e.t0 || t >= e.t1) continue;
      const dt = t - e.t0, rest = e.t1 - t, fn = FX[e.type]; if (fn) { c.save(); fn(c, e, t, dt, rest); c.restore(); }
    }
  }
  const FX = {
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
      const spr = st.smoke[e.couleur === 'gris' ? 'gris' : 'rouge'], a = clamp(dt / 0.6, 0, 1) * clamp(rest / 0.6, 0, 1);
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
      const s = eOutExpo(clamp(dt / 0.15, 0, 1)), r = H * 0.09 * s;
      c.translate(e.x * W, e.y * H); c.rotate(dt * 1.5); c.lineWidth = 5 * U; c.strokeStyle = '#ff1a22';
      c.shadowColor = 'rgba(255,0,0,0.8)'; c.shadowBlur = 12 * U;
      c.beginPath(); c.arc(0, 0, r, 0, TAU); c.stroke();
      for (let k = 0; k < 4; k++) { c.rotate(Math.PI / 2); c.beginPath(); c.moveTo(r * 0.6, 0); c.lineTo(r * 1.35, 0); c.stroke(); }
    },
  };

  // ---------- intro / fin ----------
  function drawIntro(c, t) {
    const I = P.intro;
    drawEffects(c, t, 'fond');
    if (inR(t, I.credit)) {
      const p = (t - I.credit[0]) / (I.credit[1] - I.credit[0]);
      c.globalAlpha = clamp(p / 0.15, 0, 1) * clamp((1 - p) / 0.15, 0, 1);
      c.font = F.cond(Math.round(46 * U)); c.fillStyle = '#7a0c10'; c.textAlign = 'center'; c.fillText(P.credit || '', W / 2, H / 2 + 16 * U); c.textAlign = 'left'; c.globalAlpha = 1;
    }
    if (inR(t, I.logo)) drawLogo(c, (t - I.logo[0]) / (I.logo[1] - I.logo[0]), t);
    if (inR(t, I.loading)) {
      const p = (t - I.loading[0]) / (I.loading[1] - I.loading[0]);
      const prog = p < 0.12 ? 0 : p < 0.3 ? 0.34 : p < 0.55 ? lerp(0.34, 0.62, smooth((p - 0.3) / 0.25)) : p < 0.75 ? 0.8 : 1;
      c.globalAlpha = clamp(p / 0.08, 0, 1) * clamp((1 - p) / 0.06, 0, 1);
      const x0 = W * 0.36, x1 = W * 0.64, y = H * 0.5;
      c.fillStyle = 'rgba(255,255,255,0.13)'; c.fillRect(x0, y, x1 - x0, 2 * U);
      c.shadowColor = 'rgba(255,0,0,0.9)'; c.shadowBlur = 14 * U; c.fillStyle = '#e8e8e8'; c.fillRect(x0, y - 0.5 * U, (x1 - x0) * prog, 3 * U); c.shadowBlur = 0;
      c.font = F.droit(Math.round(19 * U)); c.fillStyle = '#bdbdbd'; c.fillText('LOADING' + '.'.repeat(1 + Math.floor(t * 3) % 3), x0, y - 14 * U);
      c.textAlign = 'right'; c.fillText(Math.round(prog * 100) + '%', x1, y - 14 * U); c.textAlign = 'left'; c.globalAlpha = 1;
    }
    if (inR(t, I.artiste)) {
      const p = (t - I.artiste[0]) / (I.artiste[1] - I.artiste[0]);
      const px = Math.round(170 * U); c.font = F.cond(px); const tw = c.measureText(P.artiste || '').width;
      const x = W * lerp(0.47, 0.53, p) - tw / 2, y = H / 2 + px * 0.35;
      c.globalAlpha = clamp(p / 0.15, 0, 1) * (0.75 + 0.25 * noise1(t * 14));
      c.shadowColor = 'rgba(255,0,0,0.9)'; c.shadowBlur = 40 * U; c.fillStyle = '#9e0b12'; c.fillText(P.artiste || '', x, y);
      c.shadowBlur = 8 * U; c.fillStyle = '#c8101a'; c.fillText(P.artiste || '', x + 3 * U, y); c.shadowBlur = 0; c.globalAlpha = 1;
      if (p > 0.88) glitch(c, t, 26 * U);
    }
    if (inR(t, I.titre)) {
      const p = (t - I.titre[0]) / (I.titre[1] - I.titre[0]), spr = st.titreSpr;
      const s = 1 + 0.05 * p + 0.04 * punchAt(t) + (p > 0.94 ? (p - 0.94) * 6 : 0);
      c.save(); c.translate(W * lerp(0.44, 0.56, p), H / 2); c.scale(s, s);
      c.globalAlpha = clamp(p / 0.08, 0, 1); c.shadowColor = 'rgba(255,0,0,0.7)'; c.shadowBlur = (18 + 20 * punchAt(t)) * U;
      c.drawImage(spr, -spr.width / 2, -spr.height / 2); c.restore();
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
    const I = P.intro || {};
    if (I.titre && t < I.titre[1]) { drawIntro(c, t); return; }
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
    const inLyrics = !(P.intro && t < P.intro.titre[1]) && !(P.fin && t >= P.fin[0]);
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
    const inLyrics = st.cams.length && !(P.intro && t < P.intro.titre[1]) && !(P.fin && t >= P.fin[0]) && !(P.recap && inR(t, P.recap));
    if (!inLyrics) return [0, 0];
    const a = camAt(t), b = camAt(t - 0.5 / P.fps), dx = a.x - b.x, dy = a.y - b.y, c = Math.cos(b.r), s = Math.sin(b.r);
    return [-(dx * c - dy * s) * b.z, -(dx * s + dy * c) * b.z];
  }
  window.renderFrame = function (t) {
    drawScene(ctx, t);
    const [vx, vy] = blurVector(t), L = Math.hypot(vx, vy);
    if (L > 10 * U) { // flou de mouvement directionnel : moyenne de copies décalées le long du mouvement
      const n = Math.min(18, Math.ceil(L / (5 * U))), A = st.acc.getContext('2d');
      A.globalCompositeOperation = 'copy'; A.drawImage(cv, 0, 0); A.globalCompositeOperation = 'source-over';
      for (let i = 1; i <= n; i++) { ctx.globalAlpha = 1 / (i + 1); ctx.drawImage(st.acc, -vx * i / n, -vy * i / n); }
      ctx.globalAlpha = 1;
    }
    post(ctx, t);
  };
  window.boot = async function (projet) {
    P = projet; P.fps = P.fps || 30; W = P.W || 1920; H = P.H || 1080; U = H / 1080;
    cv = document.getElementById('c'); cv.width = W; cv.height = H; ctx = cv.getContext('2d');
    await loadFonts(); await loadIcons(); makeTextures(); setup();
    return { frames: Math.ceil(P.duree * P.fps), blocs: st.blocks.length, mots: st.mots.length, cams: st.cams.length };
  };
})();
