// the tackle, simulated: a sagging line (rope), a float that bobs on buoyancy, a lure sinking and swinging under it,
// a fish that noses in and nibbles, and the drops and rings every disturbance throws up
import { PAINTED, swimFish } from './draw.js';

const STEP = 1 / 90, N = 14, M = 6;
const rope = (n) => Array.from({ length: n }, () => ({ x: 0, y: 0, px: 0, py: 0 }));
const line = rope(N), tail = rope(M);
const float = { x: 0, y: 0, vx: 0, vy: 0 };
const fish = { x: -60, y: 40, mode: 'cruise', t: 0, wait: 3, face: 1 };
let drops = [], rings = [], home = null, u = 1, time = 0, acc = 0, ready = false, casting = null, snapT = -1, tugT = 0;
const rnd = (a, b) => a + Math.random() * (b - a);
const water = () => home.y + Math.sin(time * 2.1) * 1.6 * u + Math.sin(time * 1.3 + 2) * 1.1 * u;

export const floatPos = () => ({ x: float.x, y: float.y });
export function splash(x, y, p = 1, k = u) {
  if (!ready) return;
  for (let i = 0; i < 9 * p; i++) drops.push({ x: x + rnd(-6, 6) * k * p, y, vx: rnd(-70, 70) * k * p, vy: -rnd(60, 210) * k * Math.sqrt(p), floor: y + rnd(0, 8) * k, r: rnd(1.4, 3.4) * k * Math.sqrt(p) });
  for (let i = 0; i < Math.min(3, p + 1); i++) rings.push({ x, y, t: -i * 0.14, k: k * Math.sqrt(p) });
}
export function tug(p = 1) { if (!ready) return; float.vy += 90 * p * u; tugT = 0.5; splash(float.x, water(), 0.6 * p); }
export function nibble() { float.vy += 34 * u; tail[M - 1].px += rnd(-5, 5) * u; rings.push({ x: float.x, y: water(), t: 0, k: u * 0.7 }); }
// the cast follows his drawn cast (seconds into the clip): the float leaves the water as the rod is pulled back, hangs from
// the tip through the backswing, is let go as the rod snaps forward, and lands as the rod reaches out
const T_LIFT = 1.45, T_BACK = 1.9, T_THROW = 3.0, T_LAND = 3.55;
let castClock = -1, air = false;
export const setCastClock = (t) => { castClock = t; };
export function cast() { if (ready) { casting = { t: 0, x: float.x, y: float.y, rx: 0, ry: 0, out: false }; snapT = -1; fish.mode = 'cruise'; } }
export function snap() { snapT = 0; fish.mode = 'flee'; fish.t = 0; splash(float.x, water(), 1.5); }

function settle(tx, ty) {
  line.forEach((p, i) => { p.x = p.px = tx + (home.x - tx) * i / (N - 1); p.y = p.py = ty + (home.y - ty) * i / (N - 1); });
  tail.forEach((p, i) => { p.x = p.px = home.x; p.y = p.py = home.y + i * 7 * u; });
  float.x = home.x; float.y = home.y; float.vx = float.vy = 0; ready = true;
}

function relax(pts, len, pinA, pinB) {
  for (let k = 0; k < 10; k++) {
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1e-6, c = (d - len) / d / 2;
      a.x += dx * c; a.y += dy * c; b.x -= dx * c; b.y -= dy * c;
    }
    Object.assign(pts[0], pinA); if (pinB) Object.assign(pts[pts.length - 1], pinB);
  }
}
const verlet = (p, g, drag, wind = 0) => { const vx = (p.x - p.px) * drag, vy = (p.y - p.py) * drag; p.px = p.x; p.py = p.y; p.x += vx + wind * STEP * STEP; p.y += vy + g * STEP * STEP; };

function step(tx, ty, fight) {
  time += STEP; tugT -= STEP; if (snapT >= 0) snapT += STEP; if (snapT > 3.6) { snapT = -1; cast(); }
  const w = water();
  if (casting) casting.t += STEP;
  const ct = casting ? (castClock >= 0 ? castClock : casting.t) : -1;
  if (casting && ct >= T_LAND) { casting = null; float.vx = 0; float.vy = 110 * u; splash(float.x, w, 1.1); }
  air = !!(casting && ct >= T_LIFT);
  if (air) {
    const c = casting;
    if (ct < T_BACK) { const e = (ct - T_LIFT) / (T_BACK - T_LIFT), q = e * e * (3 - 2 * e); float.x = c.x + (tx - c.x) * q; float.y = c.y + (ty + 14 * u - c.y) * q - Math.sin(e * Math.PI) * 26 * u; if (!c.out) { c.out = true; splash(c.x, w, 0.8); } }
    else if (ct < T_THROW) { float.x = tx + Math.sin(time * 9) * 3 * u; float.y = ty + 14 * u + Math.cos(time * 9) * 2 * u; c.rx = float.x; c.ry = float.y; }
    else { const e = Math.min(1, (ct - T_THROW) / (T_LAND - T_THROW)); float.x = c.rx + (home.x - c.rx) * e; float.y = c.ry + (w - c.ry) * e * e - Math.sin(e * Math.PI) * 70 * u; }
  } else {
    // a hooked fish drags the float about and under; otherwise it drifts back home
    const goal = home.x + Math.sin(time * 0.55) * 11 * u + (fight ? (Math.sin(time * 2.7) * 24 + Math.sin(time * 6.1) * 8) * u : 0);
    float.vx += ((goal - float.x) * 14 - float.vx * 3) * STEP; float.x += float.vx * STEP;
    const under = float.y - w;
    float.vy += (under > -3 * u ? -under * 150 - float.vy * 4.5 : 620 * u) * STEP;
    if (fight && Math.random() < STEP * 2.6) { float.vy += rnd(60, 150) * u; splash(float.x, w, 0.7); }
    float.y += float.vy * STEP;
  }
  // line: slack and sagging at rest, bar-tight when something pulls
  const d = Math.hypot(float.x - tx, float.y - ty), taut = fight || tugT > 0 || (casting && ct >= T_LIFT), len = d * (taut ? 0.995 : 1.035) / (N - 1);
  for (let i = 1; i < N - 1; i++) { verlet(line[i], 520 * u, 0.985, Math.sin(time * 1.1 + i * 0.4) * 30 * u); }
  relax(line, len, { x: tx, y: ty }, snapT >= 0 ? null : { x: float.x, y: float.y - 30 * u });
  for (let i = 1; i < N; i++) if (line[i].y > w && !(casting && ct >= T_LIFT)) line[i].y = w;
  // leader and lure, heavy in the water
  for (let i = 1; i < M; i++) verlet(tail[i], (casting && ct >= T_LIFT ? 420 : 95) * u, casting && ct >= T_LIFT ? 0.99 : 0.965, casting && ct >= T_LIFT ? 0 : Math.sin(time * 1.6 + i * 0.5) * 60 * u);
  relax(tail, 5 * u, { x: float.x, y: float.y + 4 * u });
  swim(fight);
  for (const p of drops) { p.vy += 620 * u * STEP; p.x += p.vx * STEP; p.y += p.vy * STEP; }
  drops = drops.filter((p) => p.vy < 0 || p.y < p.floor);
  for (const r of rings) r.t += STEP; rings = rings.filter((r) => r.t < 0.9);
}

// the fish under the float: cruises, comes to look, taps the lure, darts off
function swim(fight) {
  const end = tail[M - 1]; fish.t += STEP;
  let gx, gy, k = 1.6;
  if (fight) { gx = end.x + Math.sin(time * 5) * 7 * u; gy = end.y + 2 * u; k = 9; }
  else if (fish.mode === 'cruise') { gx = home.x + Math.sin(time * 0.42) * 74 * u; gy = home.y + (42 + Math.sin(time * 0.9) * 6) * u; fish.wait -= STEP; if (fish.wait < 0) { fish.mode = 'stalk'; fish.t = 0; } }
  else if (fish.mode === 'stalk') { gx = end.x + 42 * u * fish.face; gy = end.y + 7 * u; k = 2.2; if (fish.t > 1.7) { fish.mode = 'flee'; fish.t = 0; nibble(); } }
  else { gx = home.x + 110 * u * -fish.face; gy = home.y + 48 * u; k = 3.4; if (fish.t > 1.1) { fish.mode = 'cruise'; fish.wait = rnd(2.5, 7); } }
  const dx = (gx - fish.x) * k * STEP; fish.x += dx; fish.y += (gy - fish.y) * k * STEP;
  if (Math.abs(dx) > 0.12 * u) fish.face = dx < 0 ? 1 : -1;   // painted fish look left
}

export function updateRig(dt, L, tip, fight) {
  const s = L.bobber.size / 100, h = { x: L.bobber.x + 50 * s, y: L.bobber.y + 58 * s };
  if (!home || home.x !== h.x || home.y !== h.y) { home = h; u = s; ready = false; drops = []; rings = []; casting = null; }
  if (!ready) settle(tip.x, tip.y);
  acc = Math.min(0.08, acc + dt);
  while (acc >= STEP) { step(tip.x, tip.y, fight); acc -= STEP; }
}

function strokeRope(ctx, pts, lw) {
  ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length - 1; i++) ctx.quadraticCurveTo(pts[i].x, pts[i].y, (pts[i].x + pts[i + 1].x) / 2, (pts[i].y + pts[i + 1].y) / 2);
  ctx.lineTo(pts[pts.length - 1].x, pts[pts.length - 1].y); ctx.stroke();
}
export function drawDrops(ctx) {
  ctx.save(); ctx.fillStyle = '#e4f6ff'; ctx.strokeStyle = '#173a55';
  for (const p of drops) { ctx.lineWidth = p.r * 0.35; ctx.beginPath(); ctx.ellipse(p.x, p.y, p.r * 0.75, p.r * 1.25, Math.atan2(p.vy, p.vx) - 1.57, 0, 7); ctx.fill(); ctx.stroke(); }
  ctx.restore();
}
function drawLure(ctx) {
  ctx.strokeStyle = '#1e160f'; strokeRope(ctx, tail, 1.3 * u);
  const a = tail[M - 2], b = tail[M - 1], m = PAINTED.meta.spoon, k = 38 * u / m.rh;
  ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(Math.atan2(b.y - a.y, b.x - a.x) - 1.57 + Math.sin(time * 3.1) * 0.18); ctx.scale(Math.cos(time * 2.3) * 0.25 + 0.75, 1);
  ctx.drawImage(PAINTED.anim.spoon, 0, 0, m.cw, m.ch, -m.cw * k / 2, -m.ch * k / 3, m.cw * k, m.ch * k); ctx.restore();
}
// everything under the surface is drawn apart, stained the colour of the water, then laid back in thin
// strips that sway and fade with depth, so it reads as seen through the lake and not hung in front of it
let pool;
function drawUnder(ctx, lured) {
  const w = water(), x0 = home.x - 180 * u, y0 = w, wide = 360 * u, deep = 120 * u, q = Math.min(3, ctx.getTransform().a || 1);
  pool ||= document.createElement('canvas');
  const pw = Math.ceil(wide * q), ph = Math.ceil(deep * q);
  if (pool.width !== pw || pool.height !== ph) { pool.width = pw; pool.height = ph; }
  const g = pool.getContext('2d');
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, pw, ph);
  g.setTransform(q, 0, 0, q, -x0 * q, -y0 * q); g.lineCap = g.lineJoin = 'round';
  g.globalAlpha = 0.8; swimFish(g, 'perch', fish.x, fish.y, 52 * u * fish.face, time * (fish.mode === 'flee' ? 2 : 0.8), 1.2); g.globalAlpha = 1;
  if (lured) drawLure(g);
  g.globalCompositeOperation = 'source-atop';
  const tint = g.createLinearGradient(0, y0, 0, y0 + deep * 0.75);
  tint.addColorStop(0, 'rgba(86,108,158,.24)'); tint.addColorStop(1, 'rgba(48,66,112,.82)'); g.fillStyle = tint; g.fillRect(x0, y0, wide, deep);
  const strip = 3 * u;
  for (let y = 0; y < deep; y += strip) {
    const d = y / deep, sway = Math.sin(time * 3.2 + y / u * 0.21) * (1.2 + d * 2.6) * u + Math.sin(time * 1.7 + y / u * 0.09) * 1.4 * u;
    ctx.globalAlpha = 0.9 - d * 0.55; ctx.drawImage(pool, 0, y * q, pw, Math.min(strip * q, ph - y * q), x0 + sway, y0 + y, wide, Math.min(strip, deep - y));
  }
  // light lying on the surface, in front of what is below
  ctx.strokeStyle = '#ffd9b8';
  for (let i = 0; i < 9; i++) {
    const tw = 0.5 + 0.5 * Math.sin(time * (1.3 + (i % 3) * 0.4) + i * 2.4), y = w + (5 + i * 5.3) * u, x = float.x + Math.sin(i * 7.7) * 34 * u + Math.sin(time * 0.9 + i) * 6 * u, len = (10 + (i % 4) * 7) * u * (0.4 + tw);
    ctx.globalAlpha = 0.12 + tw * 0.3; ctx.lineWidth = (0.9 + (i % 2) * 0.7) * u; ctx.beginPath(); ctx.moveTo(x - len / 2, y); ctx.quadraticCurveTo(x, y + 1.6 * u * Math.sin(time * 2 + i), x + len / 2, y); ctx.stroke();
  }
  ctx.globalAlpha = 1;
}
export function drawRig(ctx, lined = true) {
  if (!ready) return;
  ctx.save(); ctx.lineCap = ctx.lineJoin = 'round';
  // below the surface: the fish, and the lure except while a cast has it in the air
  drawUnder(ctx, !air);
  if (air) { ctx.save(); drawLure(ctx); ctx.restore(); }
  // the line: dark core with a light glint so it reads over sky and water
  if (lined) { ctx.strokeStyle = 'rgba(30,22,16,.85)'; strokeRope(ctx, line, 2.1 * Math.max(0.6, u)); ctx.strokeStyle = 'rgba(255,244,214,.75)'; strokeRope(ctx, line, 0.8 * Math.max(0.6, u)); }
  const w = water();
  ctx.strokeStyle = '#e6eeff';
  for (const r of rings) { if (r.t < 0) continue; const q = r.t / 0.9; ctx.globalAlpha = (1 - q) * 0.85; ctx.lineWidth = 2 * r.k * (1 - q * 0.5); ctx.beginPath(); ctx.ellipse(r.x, r.y, (14 + q * 46) * r.k, (3.5 + q * 12) * r.k, 0, 0, 7); ctx.stroke(); }
  if (!air) for (let i = 0; i < 2; i++) { const q = (time * 0.45 + i / 2) % 1; ctx.globalAlpha = (1 - q) * 0.55; ctx.lineWidth = 1.5 * u; ctx.beginPath(); ctx.ellipse(float.x, w, (15 + q * 30) * u, (4 + q * 8) * u, 0, 0, 7); ctx.stroke(); }
  ctx.globalAlpha = 1;
  // the float, cut off at the waterline as it rides and dunks
  ctx.save(); if (!air) { ctx.beginPath(); ctx.rect(float.x - 60 * u, w - 100 * u, 120 * u, 104 * u); ctx.clip(); }
  const im = PAINTED.bobber_lake, bh = 58 * u, bw = bh * im.width / im.height; ctx.translate(float.x, float.y); ctx.rotate(Math.max(-0.5, Math.min(0.5, float.vx / (90 * u))) + Math.sin(time * 1.3) * 0.07); ctx.drawImage(im, -bw / 2, -bh * 0.72, bw, bh); ctx.restore();
  ctx.restore();
  drawDrops(ctx);
}
