


export const SCENE_ART = ['bg_wide.webp', 'L_sun.webp', 'L_cloud1.webp', 'L_cloud2.webp', 'L_cloud3.webp', 'L_barn.webp', 'L_tree_apple.webp', 'L_tree_orange.webp', 'L_tree_lemon.webp', 'L_tree_plum.webp', 'L_crate_apple.webp', 'L_crate_orange.webp', 'bird.webp', ...['hay', 'scarecrow', 'hen', 'chick', 'flowers', 'pumpkins', 'windmill', 'bush', 'grass', 'wheelbarrow', 'can', 'sign'].map((k) => 'P_' + k + '.webp')];
const IM = {};
export async function loadScene(base = './art/') { await Promise.all(SCENE_ART.map((n) => new Promise((res) => { const i = new Image(); i.onload = () => { IM[n.replace(/\.webp$/, '')] = i; res(); }; i.onerror = () => res(); i.src = base + n; }))); }
export const haveScene = () => !!IM.bg_wide;
const TAU = Math.PI * 2;

const LAY = {
  wide: { props: [['windmill', 0.265, 0.455, 0.055, 0], ['scarecrow', 0.272, 0.66, 0.07, 1], ['hay', 0.252, 0.80, 0.085, 0], ['flowers', 0.205, 0.985, 0.065, 2], ['pumpkins', 0.705, 0.805, 0.065, 0], ['bush', 0.665, 0.69, 0.04, 0], ['grass', 0.305, 0.74, 0.04, 3], ['grass', 0.69, 0.93, 0.04, 4]], walker: [0.07, 0.235, 0.915], trees: [['tree_apple', 0.05, 0.86, 0.155, 0.0], ['tree_orange', 0.16, 0.70, 0.105, 1.7], ['tree_lemon', 0.905, 0.70, 0.105, 3.1], ['tree_plum', 0.975, 0.88, 0.155, 4.6]], barn: [0.80, 0.60, 0.22], crates: [['crate_apple', 0.075, 0.99, 0.15], ['crate_orange', 0.93, 0.99, 0.15]], sun: [0.835, 0.12, 0.085] },
  port: { props: [], trees: [['tree_apple', -0.02, 0.90, 0.40, 0.0], ['tree_plum', 1.02, 0.93, 0.40, 4.6]], barn: [0.80, 0.20, 0.5], crates: [], sun: [0.14, 0.04, 0.2] },
  mini: { props: [], trees: [['tree_apple', 0.04, 0.9, 0.15, 0.0], ['tree_plum', 0.97, 0.92, 0.15, 4.6]], barn: [0.80, 0.55, 0.2], crates: [], sun: [0.16, 0.14, 0.09] },
};
function cover(ctx, im, w, h) { const k = Math.max(w / im.width, h / im.height); ctx.drawImage(im, (w - im.width * k) / 2, (h - im.height * k) / 2, im.width * k, im.height * k); }

export const dusk = (t) => { const p = (t / 240) % 1; return 0.5 - 0.5 * Math.cos(p * TAU); };
function tint(ctx, w, h, d) {
  if (d < 0.02) return; ctx.save(); ctx.globalCompositeOperation = 'multiply';
  const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, `rgb(${255 - 70 * d},${255 - 120 * d},${255 - 40 * d})`); g.addColorStop(0.5, `rgb(${255 - 25 * d},${255 - 95 * d},${255 - 150 * d})`); g.addColorStop(1, `rgb(${255 - 70 * d},${255 - 110 * d},${255 - 130 * d})`);
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h); ctx.restore();
}

let bird = null, nextBird = 5;
const BIRD_FRAMES = 12;
function birdStep(t, dt, w, h, kind) {
  if (!bird && t > nextBird) { const dir = kind === 'port' && Math.random() < 0.5 ? 1 : -1; bird = { x: dir > 0 ? -0.08 : 1.08, y: 0.14 + Math.random() * 0.1, dir, t0: t, ph: Math.random() * 6 }; }
  if (!bird) return; const u = t - bird.t0; bird.x += bird.dir * 0.085 * dt; if (kind !== 'port' && bird.dir < 0 && bird.x < 0.38) { bird.dir = 1; bird.t0 = bird.t0; } bird.yy = bird.y + 0.03 * Math.sin(u * 1.7 + bird.ph) + 0.05 * Math.sin(u * 0.45);
  if (bird.x < -0.12 || bird.x > 1.12) { bird = null; nextBird = t + 14 + Math.random() * 12; }
}
export function drawScene(ctx, kind, w, h, t, dt) {
  const bg = IM.bg_wide; if (!bg) return false; const lay = LAY[kind] || LAY.wide, d = dusk(t);
  ctx.fillStyle = '#4aa02a'; ctx.fillRect(0, 0, w, h); cover(ctx, bg, w, h);
  
  const sun = IM.L_sun; if (sun) { const sw = lay.sun[2] * w, sh = sun.height * sw / sun.width, sx = lay.sun[0] * w, sy = (lay.sun[1] + 0.2 * d) * h + 0.01 * h * Math.sin(t * 0.6); ctx.save(); ctx.globalAlpha = 1 - 0.15 * d; ctx.translate(sx, sy); const sq = 1 + 0.015 * Math.sin(t * 0.8); ctx.scale(sq, sq); ctx.drawImage(sun, -sw / 2, -sh / 2, sw, sh); ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = `rgba(255,${160 + 60 * (1 - d)},${60},${0.55 * d})`; ctx.globalAlpha = 1; ctx.fillRect(-sw / 2, -sh / 2, sw, sh); ctx.restore(); }
  
  [['L_cloud1', 0.04, 0.12, 0.22, 9], ['L_cloud2', 0.37, 0.07, 0.16, 6], ['L_cloud3', 0.66, 0.16, 0.2, 7.5]].forEach(([n, x0, y0, wf, sp], i) => { const c = IM[n]; if (!c) return; const cw = wf * w * (kind === 'port' ? 1.5 : 1), ch = c.height * cw / c.width, span = w + cw * 1.2; let x = ((x0 * w + t * sp * (w / 1024) * (kind === 'port' ? 1.6 : 1) + cw) % span) - cw; ctx.drawImage(c, x, y0 * h + 3 * Math.sin(t * 0.3 + i * 2) , cw, ch); });
  
  const bn = IM.L_barn; if (bn) { const bw = lay.barn[2] * w, bh = bn.height * bw / bn.width; ctx.save(); ctx.translate(lay.barn[0] * w, lay.barn[1] * h + bh * 0.5 - 4); ctx.scale(1, 0.14); const g0 = ctx.createRadialGradient(0, 0, 0, 0, 0, bw * 0.62); g0.addColorStop(0, 'rgba(20,60,10,0.32)'); g0.addColorStop(1, 'rgba(20,60,10,0)'); ctx.fillStyle = g0; ctx.beginPath(); ctx.arc(0, 0, bw * 0.62, 0, TAU); ctx.fill(); ctx.restore(); ctx.drawImage(bn, lay.barn[0] * w - bw / 2, lay.barn[1] * h - bh * 0.5, bw, bh); }
  
  const gust = 0.6 + 0.4 * Math.sin(t * 0.21) * Math.sin(t * 0.13 + 1);
  const shadowFn = 0; const shadow = (cx, cy, rw, rh, a = 0.28) => { ctx.save(); ctx.translate(cx, cy); ctx.scale(1, rh / rw); const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rw); g.addColorStop(0, `rgba(20,60,10,${a})`); g.addColorStop(1, 'rgba(20,60,10,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, rw, 0, TAU); ctx.fill(); ctx.restore(); };
  for (const [n, fx, fy, fw, sw] of (lay.props || [])) { const im = IM['P_' + n]; if (!im) continue; const pw = fw * w, ph = im.height * pw / im.width; shadow(fx * w, fy * h, pw * 0.55, pw * 0.12, 0.26); ctx.save(); ctx.translate(fx * w, fy * h); ctx.rotate(sw ? 0.018 * Math.sin(t * 1.1 + sw * 2) * (0.6 + 0.4 * Math.sin(t * 0.21)) : 0); ctx.drawImage(im, -pw / 2, -ph, pw, ph); ctx.restore(); }
  if (lay.walker) { const [xa, xb, fy] = lay.walker, cyc = (t % 36) / 36, tri = cyc < 0.5 ? cyc * 2 : 2 - cyc * 2, e = tri * tri * (3 - 2 * tri), dirR = cyc < 0.5, pause = (cyc > 0.46 && cyc < 0.54) || cyc > 0.96 || cyc < 0.04; const hen = IM.P_hen, chk = IM.P_chick; const walk = (img, fw, lag, off) => { if (!img) return; const ee = Math.max(0, Math.min(1, e - (dirR ? lag : -lag))), x = (xa + (xb - xa) * ee) * w + off, ww = fw * w, hh = img.height * ww / img.width, bob = pause ? 0 : Math.abs(Math.sin(t * 9 + lag * 20)) * 2.2; shadow(x, fy * h, ww * 0.45, ww * 0.1, 0.26); ctx.save(); ctx.translate(x, fy * h - bob); if (!dirR) ctx.scale(-1, 1); ctx.rotate(pause ? 0.04 * Math.sin(t * 5) : 0.03 * Math.sin(t * 9)); ctx.drawImage(img, -ww / 2, -hh, ww, hh); ctx.restore(); }; walk(chk, 0.032, 0.05, 0); walk(hen, 0.058, 0, 0); }
  for (const [n, fx, fy, fw] of lay.trees) shadow(fx * w, fy * h, fw * w * 0.62, fw * w * 0.16);
  for (const [n, fx, fy, fw, ph] of lay.trees) { const im = IM['L_' + n]; if (!im) continue; const tw = fw * w, th = im.height * tw / im.width; ctx.save(); ctx.translate(fx * w, fy * h); ctx.rotate((0.022 * Math.sin(t * 0.9 + ph) + 0.012 * Math.sin(t * 2.3 + ph * 2)) * gust); ctx.drawImage(im, -tw / 2, -th, tw, th); ctx.restore(); }
  for (const [n, fx, fy, fw] of lay.crates) { const im = IM['L_' + n]; if (!im) continue; const cw = fw * w, ch = im.height * cw / im.width; ctx.drawImage(im, fx * w - cw / 2, fy * h - ch, cw, ch); }
  
  birdStep(t, dt, w, h, kind); if (bird && IM.bird) { const b = IM.bird, cw = b.width / 4, chh = b.height / 3, k = Math.floor((t - bird.t0) * 16) % (2 * BIRD_FRAMES - 2), f = k < BIRD_FRAMES ? k : 2 * BIRD_FRAMES - 2 - k, sw = 0.13 * w * (kind === 'port' ? 1.6 : 1), sh = sw * chh / cw; ctx.save(); ctx.translate(bird.x * w, bird.yy * h); if (bird.dir < 0) ctx.scale(-1, 1); ctx.drawImage(b, (f % 4) * cw, Math.floor(f / 4) * chh, cw, chh, -sw / 2, -sh / 2, sw, sh); ctx.restore(); }
  tint(ctx, w, h, d);
  const vg = ctx.createRadialGradient(w / 2, h * 0.52, h * 0.45, w / 2, h * 0.52, h * 1.0); vg.addColorStop(0, 'rgba(20,10,0,0)'); vg.addColorStop(1, 'rgba(20,10,0,0.38)'); ctx.fillStyle = vg; ctx.fillRect(0, 0, w, h);
  return true;
}
