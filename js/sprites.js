/* SkinKit — transforme un skin « à plat » façon Minecraft en sprites 2D vus de dessus.
   Gabarit : 64×64 (ou un multiple : 128 = HD ×2, 256 = HD ×4), bras classiques (4) ou fins (3).
   Chaque partie du corps est une boîte dépliée (dessus, dessous, côté droit, avant, côté gauche, arrière),
   avec un second calque (« surcouche ») aux mêmes emplacements que dans Minecraft.
   Sortie : 4 directions (bas, haut, gauche, droite) × 3 images (repos, pas A, pas B). */
(function (G) {
  'use strict';

  const BOX = {
    head: { o: [0, 0],   ov: [32, 0],  w: 8, h: 8,  d: 8 },
    body: { o: [16, 16], ov: [16, 32], w: 8, h: 12, d: 4 },
    rarm: { o: [40, 16], ov: [40, 32], w: 4, h: 12, d: 4, arm: 1 },
    larm: { o: [32, 48], ov: [48, 48], w: 4, h: 12, d: 4, arm: 1 },
    rleg: { o: [0, 16],  ov: [0, 32],  w: 4, h: 12, d: 4 },
    lleg: { o: [16, 48], ov: [0, 48],  w: 4, h: 12, d: 4 }
  };
  const PARTS = ['head', 'body', 'rarm', 'larm', 'rleg', 'lleg'];
  const FACES = ['top', 'bottom', 'right', 'front', 'left', 'back'];
  const PART_LABEL = { head: 'Tête', body: 'Torse', rarm: 'Bras droit', larm: 'Bras gauche', rleg: 'Jambe droite', lleg: 'Jambe gauche' };
  const FACE_LABEL = { top: 'Dessus', bottom: 'Dessous', right: 'Côté droit', front: 'Avant', left: 'Côté gauche', back: 'Arrière' };
  const FACE_SHORT = { top: 'H', bottom: 'B', right: 'D', front: 'Av', left: 'G', back: 'Ar' };
  const PART_COL = { head: '#e8a0b4', body: '#8fc7e8', rarm: '#9fe0b0', larm: '#c7e89f', rleg: '#f0c987', lleg: '#e8b08f' };

  /* Rectangles des 6 faces d'une partie, en unités de la grille 64. */
  function faces(part, slim, ov) {
    const b = BOX[part], w = b.arm && slim ? 3 : b.w, d = b.d, h = b.h, o = ov ? b.ov : b.o, ox = o[0], oy = o[1];
    return {
      top: [ox + d, oy, w, d], bottom: [ox + d + w, oy, w, d],
      right: [ox, oy + d, d, h], front: [ox + d, oy + d, w, h],
      left: [ox + d + w, oy + d, d, h], back: [ox + 2 * d + w, oy + d, w, h], w, h, d
    };
  }
  function mk(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').imageSmoothingEnabled = false; return c; }
  function shade(hex, f) {
    const n = parseInt(hex.slice(1), 16);
    const m = v => Math.max(0, Math.min(255, Math.round(f < 0 ? v * (1 + f) : v + (255 - v) * f)));
    return '#' + ((1 << 24) | (m(n >> 16) << 16) | (m(n >> 8 & 255) << 8) | m(n & 255)).toString(16).slice(1);
  }

  /* Copie au pixel près d'un rectangle du skin, avec rotation par quarts de tour (matrices exactes). */
  function blit(ctx, src, r, u, dx, dy, rot, dark) {
    const sx = r[0] * u, sy = r[1] * u, sw = r[2] * u, sh = r[3] * u;
    let s = src, ox = sx, oy = sy;
    if (dark) {
      const t = mk(sw, sh), tx = t.getContext('2d');
      tx.drawImage(src, sx, sy, sw, sh, 0, 0, sw, sh);
      tx.globalCompositeOperation = 'source-atop'; tx.fillStyle = 'rgba(18,8,28,' + dark + ')'; tx.fillRect(0, 0, sw, sh);
      s = t; ox = 0; oy = 0;
    }
    const m = rot === 90 ? [0, 1, -1, 0, dx + sh, dy] : rot === 180 ? [-1, 0, 0, -1, dx + sw, dy + sh] : rot === 270 ? [0, -1, 1, 0, dx, dy + sw] : [1, 0, 0, 1, dx, dy];
    ctx.setTransform(m[0], m[1], m[2], m[3], m[4], m[5]);
    ctx.drawImage(s, ox, oy, sw, sh, 0, 0, sw, sh);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }

  function outline(canvas, rgb) {
    const c = canvas.getContext('2d'), W = canvas.width, H = canvas.height, d = c.getImageData(0, 0, W, H), p = d.data;
    const A = i => p[i * 4 + 3] > 100, mark = new Uint8Array(W * H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x; if (A(i)) continue;
      if ((x > 0 && A(i - 1)) || (x < W - 1 && A(i + 1)) || (y > 0 && A(i - W)) || (y < H - 1 && A(i + W))) mark[i] = 1;
    }
    const k = rgb || [36, 24, 43];
    for (let i = 0; i < W * H; i++) if (mark[i]) { p[i * 4] = k[0]; p[i * 4 + 1] = k[1]; p[i * 4 + 2] = k[2]; p[i * 4 + 3] = 255; }
    c.putImageData(d, 0, 0);
    return canvas;
  }

  /* Une image : dir 0 bas, 1 haut, 2 gauche, 3 droite ; f 0 repos, 1 pas A, 2 pas B.
     Mise en page (unités) : bande du dessus de tête 0-2, tête 2-10, torse 10-22, jambes 22-34, ombre 34-36. */
  function frame(skin, u, slim, dir, f, W, H, withOutline) {
    const b = mk(W, H), c = b.getContext('2d'), a = slim ? 3 : 4;
    const P = (part, face, xu, yu, dark) => { for (const ov of [0, 1]) blit(c, skin, faces(part, slim, ov)[face], u, 1 + xu * u, 1 + yu * u, 0, dark); };
    const up1 = f === 1 ? 1 : 0, up2 = f === 2 ? 1 : 0;
    if (dir === 0) {
      P('rleg', 'front', 4, 22 - up1); P('lleg', 'front', 8, 22 - up2); P('body', 'front', 4, 10);
      P('rarm', 'front', 4 - a, 10 + up2); P('larm', 'front', 12, 10 + up1); P('head', 'front', 4, 2);
    } else if (dir === 1) {
      P('lleg', 'back', 4, 22 - up2); P('rleg', 'back', 8, 22 - up1); P('body', 'back', 4, 10);
      P('larm', 'back', 4 - a, 10 + up1); P('rarm', 'back', 12, 10 + up2); P('head', 'back', 4, 2);
    } else {
      const e = dir === 3, sg = e ? 1 : -1, s = (f === 1 ? 2 : f === 2 ? -2 : 0) * sg, as = (f === 1 ? -1 : f === 2 ? 1 : 0) * sg, fc = e ? 'right' : 'left';
      const NL = e ? 'rleg' : 'lleg', FL = e ? 'lleg' : 'rleg', NA = e ? 'rarm' : 'larm', FA = e ? 'larm' : 'rarm';
      const na = e ? 7 : 5, fa = e ? 5 : 7;
      P(FA, fc, fa - as, 10, .32); P(FL, fc, 6 - s, 22, .32); P(NL, fc, 6 + s, 22); P('body', fc, 6, 10); P(NA, fc, na + as, 10); P('head', fc, 4, 2);
    }
    for (const ov of [0, 1]) {
      const t = faces('head', slim, ov).top, tx = t[0], ty = t[1], w = t[2], d = t[3], x = 1 + 4 * u;
      if (dir === 0) blit(c, skin, [tx, ty + d - 2, w, 2], u, x, 1, 0);
      else if (dir === 1) blit(c, skin, [tx, ty, w, 2], u, x, 1, 180);
      else if (dir === 3) blit(c, skin, [tx, ty, 2, d], u, x, 1, 270);
      else blit(c, skin, [tx + w - 2, ty, 2, d], u, x, 1, 90);
    }
    if (withOutline) outline(b);
    const o = mk(W, H), oc = o.getContext('2d');
    oc.fillStyle = 'rgba(20,8,24,.28)'; oc.fillRect(1 + 3 * u, 1 + 34 * u, 10 * u, u); oc.fillRect(1 + 4 * u, 1 + 35 * u, 8 * u, u);
    oc.drawImage(b, 0, 0);
    return o;
  }

  function generate(skin, opt) {
    opt = opt || {};
    const u = Math.max(1, Math.round(skin.width / 64)), slim = !!opt.slim, ol = opt.outline !== false;
    const W = 16 * u + 2, H = 36 * u + 1, frames = [[], [], [], []];
    for (let dir = 0; dir < 4; dir++) for (let f = 0; f < 3; f++) frames[dir][f] = frame(skin, u, slim, dir, f, W, H, ol);
    return { frames, W, H, u };
  }

  function compose(list, size) {
    const cs = list.filter(Boolean);
    size = size || Math.max(64, ...cs.map(c => c.width));
    const o = mk(size, size), x = o.getContext('2d'); x.imageSmoothingEnabled = false;
    for (const c of cs) x.drawImage(c, 0, 0, c.width, c.height, 0, 0, size, size);
    return o;
  }

  function sheet(gen) {
    const s = mk(gen.W * 3, gen.H * 4), x = s.getContext('2d');
    for (let d = 0; d < 4; d++) for (let f = 0; f < 3; f++) x.drawImage(gen.frames[d][f], f * gen.W, d * gen.H);
    return s;
  }

  function usedMask(slim) {
    const mask = new Uint8Array(64 * 64);
    for (const part of PARTS) for (const ov of [0, 1]) {
      const F = faces(part, slim, ov);
      for (const k of FACES) { const r = F[k]; for (let y = r[1]; y < r[1] + r[3]; y++) for (let x = r[0]; x < r[0] + r[2]; x++) mask[y * 64 + x] = 1; }
    }
    return mask;
  }

  function validate(c, slim) {
    const r = { errors: [], warnings: [], info: [] }, w = c.width, h = c.height;
    if (w !== h || w % 64) { r.errors.push('Taille ' + w + '×' + h + ' : le skin doit être carré, de 64, 128 ou 256 pixels de côté.'); return r; }
    const u = w / 64, mask = usedMask(slim), d = c.getContext('2d').getImageData(0, 0, w, h).data;
    let semi = 0, out = 0, opaque = 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const a = d[(y * w + x) * 4 + 3]; if (!a) continue;
      opaque++; if (a < 255) semi++;
      if (!mask[Math.floor(y / u) * 64 + Math.floor(x / u)]) out++;
    }
    r.info.push(w + '×' + h + ' px · échelle ×' + u + ' · sprites de ' + (16 * u + 2) + '×' + (36 * u + 1) + ' px');
    if (!opaque) r.warnings.push('Calque vide : aucun pixel visible.');
    if (semi) r.warnings.push(semi + ' pixel(s) semi-transparent(s) : en pixel art, préférez une opacité de 0 ou 100 %.');
    if (out) r.warnings.push(out + ' pixel(s) hors des zones utilisées' + (slim ? ' (bras fins : la 4e colonne des bras est ignorée)' : '') + '. Ils n’apparaîtront pas.');
    return r;
  }

  function hasPixels(c, part, ov, slim) {
    const u = c.width / 64, r = faces(part, slim, ov).front, d = c.getContext('2d').getImageData(r[0] * u, r[1] * u, r[2] * u, r[3] * u).data;
    for (let i = 3; i < d.length; i += 4) if (d[i]) return true;
    return false;
  }

  function template(u, slim) {
    const c = mk(64 * u, 64 * u), x = c.getContext('2d');
    for (const part of PARTS) for (const ov of [0, 1]) {
      const F = faces(part, slim, ov);
      for (const k of FACES) {
        const r = F[k], X = r[0] * u, Y = r[1] * u, w = r[2] * u, h = r[3] * u;
        x.fillStyle = ov ? shade(PART_COL[part], .5) : PART_COL[part]; x.fillRect(X, Y, w, h);
        x.fillStyle = 'rgba(40,20,40,.45)'; x.fillRect(X, Y, w, 1); x.fillRect(X, Y, 1, h);
        if (u >= 4) {
          x.fillStyle = '#2b1428'; x.textBaseline = 'top';
          x.font = Math.max(8, Math.round(u * 1.6)) + 'px sans-serif'; x.fillText(FACE_SHORT[k], X + 2, Y + 2);
          if (k === 'front') { x.font = 'bold ' + Math.max(8, Math.round(u * 1.4)) + 'px sans-serif'; x.fillText((ov ? '+ ' : '') + PART_LABEL[part], X + 2, Y + Math.round(u * 3.2)); }
        }
      }
    }
    return c;
  }

  /* ---------- Peintres de calques (exemples procéduraux, en 128×128) ---------- */
  function Painter(slim) {
    const u = 2, c = mk(128, 128), x = c.getContext('2d');
    const F = (part, ov) => faces(part, slim, ov);
    return {
      c, x, u, slim,
      face(part, k, ov, col) { const r = F(part, ov)[k]; x.fillStyle = col; x.fillRect(r[0] * u, r[1] * u, r[2] * u, r[3] * u); },
      px(part, k, ov, X, Y, w, h, col) { const r = F(part, ov)[k]; x.fillStyle = col; x.fillRect(r[0] * u + X, r[1] * u + Y, w, h); },
      clear(part, k, ov, X, Y, w, h) { const r = F(part, ov)[k]; x.clearRect(r[0] * u + X, r[1] * u + Y, w, h); },
      size(part, k) { const r = F(part, 0)[k]; return [r[2] * u, r[3] * u]; }
    };
  }
  const SIDES = ['front', 'back', 'right', 'left'];
  function wrap(P, part, ov, col, y0, y1) {
    const full = P.size(part, 'front')[1];
    for (const k of FACES) {
      const sz = P.size(part, k), w = sz[0], h = sz[1];
      if (k === 'top') { if (!y0) P.face(part, k, ov, shade(col, .06)); continue; }
      if (k === 'bottom') { if (y1 === undefined || y1 >= full) P.face(part, k, ov, shade(col, -.2)); continue; }
      const a = y0 || 0, b = y1 === undefined ? h : y1;
      P.px(part, k, ov, 0, a, w, b - a, k === 'right' || k === 'left' ? shade(col, -.1) : k === 'back' ? shade(col, -.04) : col);
    }
  }
  function band(P, part, ov, y, h, col) { for (const k of SIDES) P.px(part, k, ov, 0, y, P.size(part, k)[0], h, col); }

  const paint = {
    body(o) {
      const P = Painter(o.slim), sk = o.skin || '#f6d7bd', un = o.under || '#e6dccb';
      for (const part of PARTS) wrap(P, part, 0, sk);
      wrap(P, 'rleg', 0, un, 0, 8); wrap(P, 'lleg', 0, un, 0, 8); band(P, 'body', 0, 16, 8, un);
      if (o.femme) band(P, 'body', 0, 4, 8, un);
      const E = '#2b1d33', ir = o.eyes || '#4a6fa5', W = '#ffffff', h = 'head', f = 'front';
      P.px(h, f, 0, o.femme ? 2 : 3, 7, o.femme ? 4 : 3, 1, E); P.px(h, f, 0, 10, 7, o.femme ? 4 : 3, 1, E);
      P.px(h, f, 0, 3, 9, 1, 2, W); P.px(h, f, 0, 4, 8, 2, 3, ir); P.px(h, f, 0, 4, 8, 2, 1, shade(ir, -.45)); P.px(h, f, 0, 4, 9, 1, 1, W);
      P.px(h, f, 0, 12, 9, 1, 2, W); P.px(h, f, 0, 10, 8, 2, 3, ir); P.px(h, f, 0, 10, 8, 2, 1, shade(ir, -.45)); P.px(h, f, 0, 10, 9, 1, 1, W);
      P.px(h, f, 0, 8, 11, 1, 1, shade(sk, -.14));
      P.px(h, f, 0, 7, 13, 2, 1, o.femme ? '#d36d7e' : '#b8676a');
      P.px(h, f, 0, 2, 11, 2, 1, '#f3a6b4'); P.px(h, f, 0, 12, 11, 2, 1, '#f3a6b4');
      return P.c;
    },
    hair(o) {
      const P = Painter(o.slim), hc = o.color || '#3d2617', hd = shade(hc, -.22), hl = shade(hc, .22), hs = shade(hc, -.08), h = 'head';
      P.face(h, 'top', 0, hc); P.px(h, 'top', 0, 4, 4, 3, 2, hl); P.px(h, 'top', 0, 10, 9, 2, 2, hl);
      P.face(h, 'back', 0, hc); P.px(h, 'back', 0, 0, 15, 16, 1, hd); P.px(h, 'back', 0, 4, 3, 2, 6, hl);
      const longH = o.style === 'long' ? 9 : 5;
      P.px(h, 'right', 0, 0, 0, 16, 7, hs); P.px(h, 'right', 0, 0, 7, 8, longH, hs);
      P.px(h, 'left', 0, 0, 0, 16, 7, hs); P.px(h, 'left', 0, 8, 7, 8, longH, hs);
      P.px(h, 'front', 0, 0, 0, 16, 5, hc); P.px(h, 'front', 0, 0, 5, 4, 1, hc); P.px(h, 'front', 0, 6, 5, 4, 1, hc); P.px(h, 'front', 0, 12, 5, 4, 1, hc);
      P.px(h, 'front', 0, 0, 6, 2, 3, hc); P.px(h, 'front', 0, 14, 6, 2, 3, hc); P.px(h, 'front', 0, 3, 1, 4, 1, hl);
      if (o.style === 'long') {
        P.px(h, 'front', 0, 0, 9, 2, 7, hc); P.px(h, 'front', 0, 14, 9, 2, 7, hc);
        P.px(h, 'right', 0, 0, 7, 16, 9, hs); P.px(h, 'left', 0, 0, 7, 16, 9, hs);
        P.px('body', 'back', 1, 0, 0, 16, 15, hc); P.px('body', 'back', 1, 0, 14, 16, 1, hd); P.px('body', 'back', 1, 5, 0, 2, 12, hl);
        P.px('body', 'front', 1, 0, 0, 3, 9, hc); P.px('body', 'front', 1, 13, 0, 3, 9, hc);
        P.px('body', 'right', 1, 0, 0, 4, 12, hs); P.px('body', 'left', 1, 4, 0, 4, 12, hs);
      }
      if (o.style === 'chignon') {
        P.px(h, 'back', 0, 4, 2, 8, 8, hd); P.px(h, 'back', 0, 5, 3, 6, 6, hc); P.px(h, 'back', 0, 6, 3, 2, 2, hl);
        P.px(h, 'top', 0, 5, 0, 6, 5, hd); P.px(h, 'top', 0, 6, 1, 4, 3, hc);
      }
      return P.c;
    },
    top(o) {
      const P = Painter(o.slim), c = o.color, t = o.trim || shade(c, .35);
      wrap(P, 'body', 0, c);
      if (o.style === 'tunique') { P.clear('body', 'front', 0, 6, 0, 4, 3); P.clear('body', 'front', 0, 7, 3, 2, 1); P.px('body', 'front', 0, 5, 0, 1, 3, t); P.px('body', 'front', 0, 10, 0, 1, 3, t); }
      if (o.style === 'pourpoint') { P.px('body', 'front', 0, 4, 0, 8, 1, t); P.px('body', 'front', 0, 7, 1, 2, 17, shade(c, -.14)); for (let y = 3; y < 18; y += 3) P.px('body', 'front', 0, 7, y, 2, 1, t); }
      if (o.style === 'habit') {
        P.px('body', 'front', 0, 3, 0, 10, 2, '#f4f0e6'); P.px('body', 'back', 0, 3, 0, 10, 2, '#f4f0e6'); P.px('body', 'front', 0, 3, 2, 10, 1, '#d9d2c2');
        P.px('body', 'front', 0, 3, 3, 1, 21, t); P.px('body', 'front', 0, 12, 3, 1, 21, t);
        for (let y = 5; y < 22; y += 4) P.px('body', 'front', 0, 7, y, 2, 2, t);
      } else { band(P, 'body', 0, 18, 2, '#5a3b26'); P.px('body', 'front', 0, 7, 18, 2, 2, t); }
      for (const a of ['rarm', 'larm']) { wrap(P, a, 0, c, 0, 20); band(P, a, 0, 18, 2, t); }
      return P.c;
    },
    bottom(o) {
      const P = Painter(o.slim);
      for (const l of ['rleg', 'lleg']) { wrap(P, l, 0, o.color, 0, 20); wrap(P, l, 0, o.shoes || '#3a2a20', 20, 24); }
      P.px('rleg', 'front', 0, 7, 2, 1, 16, shade(o.color, -.15)); P.px('lleg', 'front', 0, 0, 2, 1, 16, shade(o.color, -.15));
      return P.c;
    },
    dress(o) {
      const P = Painter(o.slim), c = o.color, t = o.trim || '#ffffff', d = shade(c, -.18);
      wrap(P, 'body', 0, c); P.clear('body', 'front', 0, 5, 0, 6, 2); P.px('body', 'front', 0, 4, 2, 8, 1, t);
      band(P, 'body', 0, 14, 2, t);
      for (const l of ['rleg', 'lleg']) { wrap(P, l, 0, c); band(P, l, 0, 21, 3, d); band(P, l, 0, 20, 1, t); }
      P.px('rleg', 'front', 0, 2, 2, 1, 18, shade(c, -.1)); P.px('lleg', 'front', 0, 5, 2, 1, 18, shade(c, -.1));
      for (const a of ['rarm', 'larm']) { wrap(P, a, 0, shade(c, .12), 0, 10); wrap(P, a, 0, shade(t, -.04), 10, 18); band(P, a, 0, 17, 1, c); }
      if (o.embroidery) { P.px('body', 'front', 0, 7, 4, 2, 10, o.embroidery); P.px('rleg', 'front', 0, 7, 3, 1, 16, o.embroidery); P.px('lleg', 'front', 0, 0, 3, 1, 16, o.embroidery); }
      return P.c;
    },
    apron(o) {
      const P = Painter(o.slim), a = o.color || '#f4ead6';
      P.px('body', 'front', 1, 3, 12, 10, 12, a); P.px('body', 'front', 1, 3, 12, 10, 1, shade(a, -.12));
      P.px('rleg', 'front', 1, 2, 0, 6, 16, a); P.px('lleg', 'front', 1, 0, 0, 6, 16, a);
      P.px('rleg', 'front', 1, 2, 15, 6, 1, shade(a, -.15)); P.px('lleg', 'front', 1, 0, 15, 6, 1, shade(a, -.15));
      return P.c;
    },
    tabard(o) {
      const P = Painter(o.slim), c = o.color, t = o.trim;
      for (const k of ['front', 'back']) { P.px('body', k, 1, 2, 0, 12, 24, c); P.px('body', k, 1, 7, 0, 2, 24, t); P.px('body', k, 1, 2, 23, 12, 1, shade(c, -.25)); }
      P.px('body', 'top', 1, 2, 0, 12, 8, c);
      return P.c;
    },
    helmet(o) {
      const P = Painter(o.slim), m = o.color || '#a3acb8', l = shade(m, .3), d = shade(m, -.25), h = 'head';
      P.face(h, 'top', 1, m); P.px(h, 'top', 1, 4, 3, 4, 2, l);
      P.px(h, 'back', 1, 0, 0, 16, 11, m); P.px(h, 'back', 1, 0, 10, 16, 1, d);
      for (const k of ['right', 'left']) { P.px(h, k, 1, 0, 0, 16, 10, shade(m, -.08)); P.px(h, k, 1, 0, 9, 16, 1, d); }
      P.px(h, 'front', 1, 0, 0, 16, 6, m); P.px(h, 'front', 1, 0, 5, 16, 1, d); P.px(h, 'front', 1, 7, 6, 2, 5, m); P.px(h, 'front', 1, 3, 1, 3, 1, l);
      return P.c;
    },
    robe(o) {
      const P = Painter(o.slim), c = o.color, t = o.trim;
      wrap(P, 'body', 0, c); P.clear('body', 'front', 0, 6, 0, 4, 2); band(P, 'body', 0, 16, 1, t); P.px('body', 'front', 0, 9, 17, 1, 5, t);
      for (const l of ['rleg', 'lleg']) { wrap(P, l, 0, c); band(P, l, 0, 22, 2, shade(c, -.25)); }
      for (const a of ['rarm', 'larm']) { wrap(P, a, 0, c, 0, 20); band(P, a, 0, 18, 2, t); }
      return P.c;
    }
  };
  function build(def, slim) { return def.map(([k, o]) => paint[k](Object.assign({ slim }, o))); }

  G.SkinKit = { BOX, PARTS, FACES, PART_LABEL, FACE_LABEL, FACE_SHORT, faces, generate, compose, sheet, validate, template, outline, hasPixels, paint, build, mk, shade };
})(window);
