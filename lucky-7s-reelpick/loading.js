

const A = './art2/ld_', FT = (px) => `${px}px Lilita, sans-serif`;
const img = (src) => new Promise((res) => { const i = new Image(); setTimeout(() => res(null), 60000);        i.onload = () => res(i); i.onerror = () => res(null); i.src = src; });
export const LAW = ['Malfunction voids all wins and plays. A steady internet connection is needed.', 'If the connection drops, reload the game to finish an open round.', 'The full rules are behind the i button.'];
export const LAW_MINI = ['Malfunction voids all wins and plays.'];
const HAT = [[6, 0.12], [7, 0.09], [8, 0.16], [9, 0.15], [10, 9]], ZOOM = 0.55;      
const CYC = [0.14, 0.12, 0.12, 0.18, 0.13, 0.11], ONE = CYC.reduce((a, b) => a + b, 0);      
export async function openLoading(canvas, ctx, say, onTap = () => {}) {
  const tall = () => canvas.clientWidth / canvas.clientHeight < 0.9, pic = {}, get = (k) => pic[k] || (pic[k] = img(A + k + '.webp'));
  let J = null; const first = tall() ? 'port' : 'wide', im = {}; const font = document.fonts ? document.fonts.load('20px Lilita').catch(() => {}) : null;
  try { [J, im[first], im.parts, im.logo] = await Promise.all([fetch('./art2/loading.json').then((r) => r.json()), get(first), get('parts'), img('./art2/logo.webp')]); await font; } catch (e) { J = null; }      
  get('bird').then((i) => { im.bird = i; }); let tA = 0, zoom = 0;      
  let have = 0, all = 1, s = 0, t0 = performance.now(), last = t0, on = !!(J && im[first] && im.parts), up = null, shut = 0;
  const tap = () => { onTap(); if (up && on) leave(); }; canvas.addEventListener('pointerdown', tap);      
  function leave() { on = false; zoom = performance.now(); canvas.removeEventListener('pointerdown', tap); const u = up; up = null; u(); }
  function draw(now) {
    if (!on) return; const dt = Math.min(0.05, (now - last) / 1000); last = now; if (!tA && (im.bird || now - t0 > 2500)) tA = now;
    const u = tA ? ((now - tA) / 1000) % ONE : 0; let k = 0, c = CYC[0]; while (u > c && k < 5) c += CYC[++k];
    const aim = Math.min(1, have / all); if (tA && k >= 1 && k <= 3) s = Math.min(aim, s + dt * 1.25);      
    if (s >= 1 && !shut) shut = now;
    if (shut) { let v = (now - shut) / 1000, q = 0; while (q < HAT.length - 1 && v > HAT[q][1]) v -= HAT[q++][1]; k = HAT[q][0]; if (q === HAT.length - 1 && up) { leave(); return; } }
    paint(k, now); requestAnimationFrame(draw);
  }
  function paint(k, now, cam = null) {
    const D = Math.min(2.5, window.devicePixelRatio || 1), vw = canvas.clientWidth, vh = canvas.clientHeight; if (!cam && (canvas.width !== Math.round(vw * D) || canvas.height !== Math.round(vh * D))) { canvas.width = Math.round(vw * D); canvas.height = Math.round(vh * D); }
    const want = tall() ? 'port' : 'wide'; if (!im[want]) { get(want).then((i) => { im[want] = i; }); } const w0 = im[want] ? want : first, B = im[w0], g = J[w0]; if (!B) return; const small = w0 === 'wide' && vh < 340;
    
    const z = w0 === 'port' ? Math.max(vw / g.w, vh / g.h, (vw - 16) / 862) : Math.max(vw / g.w, vh / g.h), ox = w0 === 'port' ? Math.min(0, Math.max(vw - g.w * z, vw / 2 - 476 * z)) : (vw - g.w * z) / 2, oy = w0 === 'port' ? Math.min(0, Math.max(vh - g.h * z, -90 * z)) : Math.min(0, Math.max(vh - g.h * z, -98 * z));
    const X = (v) => ox + v * z, Y = (v) => oy + v * z, [wx, wy, wx1, wy1] = g.win, ww = wx1 - wx, wh = wy1 - wy, P = im.parts;
    ctx.imageSmoothingQuality = 'high'; let ghost = 1;
    if (cam === null) { ctx.setTransform(D, 0, 0, D, 0, 0); ctx.fillStyle = '#420347'; ctx.fillRect(0, 0, vw, vh); }
    else {      
      const e = cam * cam * (3 - 2 * cam), m1 = Math.max(vw / (ww * z), vh / (wh * z)) * 1.12, m = Math.pow(m1, e), px0 = X(wx + ww / 2), py0 = Y(wy + wh / 2), f = m1 > 1 ? (m - 1) / (m1 - 1) : 1, cx = px0 + (vw / 2 - px0) * f, cy = py0 + (vh / 2 - py0) * f; ghost = Math.max(0, 1 - cam / 0.5);
      ctx.setTransform(D * m, 0, 0, D * m, D * (cx - px0 * m), D * (cy - py0 * m)); ctx.globalAlpha = ghost; ctx.fillStyle = '#420347'; ctx.fillRect(X(wx - 6), Y(wy - 40), (ww + 12) * z, (wh + 46) * z); }
    if (im.logo) { const lw = Math.min(ww * 0.86, wh * 0.86 * im.logo.width / im.logo.height), lh = lw * im.logo.height / im.logo.width; ctx.drawImage(im.logo, X(wx + ww / 2 - lw / 2), Y(wy + wh * 0.54 - lh / 2), lw * z, lh * z); }
    ctx.globalAlpha = 1;
    { const q = J.shutter, sh = wh / J.rail; ctx.save(); ctx.beginPath(); ctx.rect(X(wx - 4), Y(wy - 40), (ww + 8) * z, (wh + 44) * z); ctx.clip(); ctx.drawImage(P, q[0], q[1], q[2], q[3], X(wx - 3), Y(wy - s * (wh + 30)), (ww + 6) * z, sh * z); ctx.restore(); }
    ctx.drawImage(B, X(0), Y(0), g.w * z, g.h * z);
    
    { const pt = w0 === 'port', bw = ww * (pt ? 0.7 : 1.04), bh = bw * J.bar[3] / J.bar[2], bx = wx + ww / 2 - bw / 2 - (pt ? 101 : 0), by = (pt ? 1062 : 741) - bh / 2, jw = bw * 0.9, jh = bh * 0.52, jx = bx + (bw - jw) / 2, jy = by + (bh - jh) / 2; ctx.drawImage(P, ...J.bar, X(bx), Y(by), bw * z, bh * z); if (s > 0.02) { ctx.save(); ctx.beginPath(); ctx.rect(X(jx), Y(jy), jw * s * z, jh * z); ctx.clip(); ctx.drawImage(P, ...J.juice, X(jx), Y(jy), jw * z, jh * z); ctx.restore(); }
      ctx.font = FT(bh * 0.44 * z); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; ctx.lineWidth = bh * 0.1 * z; ctx.strokeStyle = '#2a0c2e'; const w9 = say(s >= 1 ? 'OPEN!' : 'OPENING THE STALL'); ctx.strokeText(w9, X(bx + bw / 2), Y(by + bh / 2)); ctx.fillStyle = '#fff6d8'; ctx.fillText(w9, X(bx + bw / 2), Y(by + bh / 2)); }
    
    { const pt = w0 === 'port', kx = pt ? 851 : 1055, ky = pt ? 428 : 242, foot = pt ? [712, Math.min(1432, (vh - Math.max(12, Math.min(vw * 0.036, 40)) * 8.8 - oy) / z)] : [1118, 878], bz = pt ? 0.9 : 0.74, m = J.bird[k], held = k < 6 && im.bird, H1 = J.bird[0][3] * bz, m4 = J.bird[Math.min(k, 5)];
      const free = shut ? (now - shut) / 1000 : 0, swing = held ? 0 : Math.exp(-free * 1.5) * Math.sin(free * 9) * 46, hx = held ? foot[0] + (m4[5] - m4[4]) * bz : foot[0] - 50 * bz + 22 + swing, hy = held ? foot[1] - m4[3] * bz * 0.66 : foot[1] - H1 * 0.5, run = s * 640;
      
      const path = () => { ctx.beginPath(); ctx.moveTo(X(kx), Y(ky)); ctx.quadraticCurveTo(X((kx + hx) / 2 + (held ? 12 : 26) - swing * 0.4), Y((ky + hy) / 2), X(hx), Y(hy)); if (held) ctx.quadraticCurveTo(X(hx - 4), Y(foot[1] - 60), X(hx - 26), Y(foot[1] + 4)); };
      ctx.lineCap = 'round'; for (const [w5, col] of [[12, '#2a1708'], [8, '#d9a55c'], [2.5, '#f3cf8e']]) { ctx.lineWidth = w5 * z; ctx.strokeStyle = col; path(); ctx.stroke(); } ctx.save(); ctx.setLineDash([3 * z, 9 * z]); ctx.lineDashOffset = -run * z; ctx.lineCap = 'butt'; ctx.lineWidth = 7 * z; ctx.strokeStyle = 'rgba(122,76,30,0.75)'; path(); ctx.stroke(); ctx.restore();
      if (im.bird) ctx.drawImage(im.bird, m[0], m[1], m[2], m[3], X(foot[0] - m[4] * bz), Y(foot[1] - m[3] * bz), m[2] * bz * z, m[3] * bz * z); }
    
    { const ls = small ? LAW_MINI : LAW, px = small ? 11 : Math.max(12, Math.min(w0 === 'port' ? vw * 0.036 : vh * 0.026, 40)); ctx.font = FT(px); const out = []; for (const l of ls) { let cur = ''; for (const w of say(l).split(' ')) { const q = cur ? cur + ' ' + w : w; if (cur && ctx.measureText(q).width > vw * (w0 === 'port' ? 0.74 : 0.9)) { out.push(cur); cur = w; } else cur = q; } out.push(cur); }
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineWidth = px * 0.3; ctx.strokeStyle = '#14260c'; const y0 = vh - px * (w0 === 'port' ? 2.2 : 0.9) - (out.length - 1) * px * 1.35; out.forEach((l, i) => { ctx.strokeText(l, vw / 2, y0 + i * px * 1.35); ctx.fillStyle = '#fff6d8'; ctx.fillText(l, vw / 2, y0 + i * px * 1.35); }); }
  }
  if (on) requestAnimationFrame(draw);
  
  const over = () => { if (!zoom || !J) return false; const u = (performance.now() - zoom) / 1000 / ZOOM; if (u >= 1) { zoom = 0; return false; } ctx.save(); paint(10, performance.now(), Math.max(0, u)); ctx.restore(); return true; };
  return { logo: () => im.logo || null, over, expect: (n) => { all = Math.max(1, n); }, got: () => { have++; }, state: () => ({ have, all, s, on, zoom }), done: () => new Promise((res) => { have = all; if (!on) { res(); return; } up = res; setTimeout(() => { if (up) leave(); }, 9000); }) };      
}
