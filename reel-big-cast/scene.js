// the living lake: background (jetty kept under the angler), drifting mist, water strokes, angler, bobber, reeds, loon
import { image } from './draw.js';
import { updateRig, drawRig, setCastClock, cast as rigCast, tug, nibble, snap, floatPos } from './rig.js';

const BG = { wide: { src: './art/painted/lake_wide.webp', ax: 396, ay: 1120, horizon: 0.43 }, port: { src: './art/painted/lake_port.webp', ax: 279, ay: 1400, horizon: 0.35 } };
const imgs = {};
let GM, MD; const gmPages = [], mdPages = [];
// his frames come in two sizes; only large wide screens fetch the big ones
const TAG = innerWidth > innerHeight && innerHeight >= 600 && innerHeight * Math.min(2.5, devicePixelRatio || 1) >= 900 ? '2' : '';
export async function loadScene() {
  [GM, { clips: CLIPS }] = await Promise.all([`gm${TAG}`, 'clips'].map(async (n) => (await fetch(`./art/painted/${n}.json`)).json()));
  await Promise.all([...Array(GM.pages).keys()].map(async (i) => { gmPages[i] = await image(`./art/painted/gm${TAG}_${i}.webp`); }).concat(Object.keys(BG).map(async (k) => { imgs[k] = await image(BG[k].src); })));
}
// his faces (struggle, happy, waiting) are fetched straight after the first screen is up
let asked;
export function loadMoods() {
  return (asked ||= (async () => {
    const m = await (await fetch(`./art/painted/md${TAG}.json`)).json();
    await Promise.all([...Array(m.pages).keys()].map(async (i) => { mdPages[i] = await image(`./art/painted/md${TAG}_${i}.webp`); }));
    MD = m;
  })());
}

// the fisherman: drawn frames. Every clip starts and ends on the same seated pose, and can be left part-way through
// by a few drawn steps back to it, so he is never snapped from one pose to another (art/tools/joins.py makes clips.json)
let CLIPS;
export const hero = { clip: 'calm', t: 0, out: null, next: null, mode: 'idle', get fight() { return this.mode === 'fight'; } };
const FACES = { struggle: 1, happy: 1 };
const ready = (clip) => MD || !FACES[CLIPS[clip].set];
function start(clip) { hero.clip = clip; hero.t = 0; hero.out = null; hero.next = null; if (clip === 'cast') rigCast(); }
// ask for a move: it begins at once from the seated pose, otherwise at the next place he can get back to it
function play(clip) {
  if (hero.clip === 'calm' && !hero.out && calmAt() === 0) { start(clip); return; }
  if (hero.next === null && LONG[hero.clip]) hero.t /= HURRY;   // keep the same drawing as the pace picks up
  hero.next = clip;
}
// a move with no short way out is finished on its own drawings, a little quicker, when another is waiting
const HURRY = 1.7, LONG = { cast: 1, surprise: 1, grit: 1 };
const step = () => Math.floor(hero.t * CLIPS[hero.clip].fps * (hero.next && LONG[hero.clip] ? HURRY : 1));
const calmAt = () => step() % CLIPS.calm.frames.length;
export function heroPlay(kind) {
  if (kind === 'cast' || kind === 'miss' || kind === 'idle') { hero.mode = 'idle'; play(kind === 'idle' ? 'calm' : kind); return; }
  if (kind === 'strike') { hero.mode = 'fight'; if (ready('surprise')) play('surprise'); return; }
  if (kind === 'party') { hero.mode = 'idle'; if (ready('party')) play('party'); return; }
  // a small reaction is only for when he is sitting quietly; a big one waits its turn
  if (!MD || hero.mode !== 'idle') return;
  if (kind === 'react' && hero.clip === 'calm' && !hero.next) play('grin');
  else if (kind === 'big' && (hero.clip !== 'party' || step() > 80)) play('party');   // a dance already winding down starts again
}
function frameNow() {
  const c = CLIPS[hero.clip], n = step();
  const i = hero.out ? hero.out[Math.min(n, hero.out.length - 1)] : c.frames[hero.clip === 'calm' ? calmAt() : Math.min(n, c.frames.length - 1)];
  const faces = FACES[c.set], f = (faces ? MD : GM)[c.set][i];
  return { f, page: (faces ? mdPages : gmPages)[f[0]] };
}
function nextClip() {
  const c = CLIPS[hero.clip];
  if (hero.out) {
    if (step() < hero.out.length) return;
    // out of the fight loop: on into the ending that fits, keeping whatever was asked for after it
    if (c.to) { const next = hero.next; if (next === 'miss') start('miss'); else { start('letgo'); hero.next = !next || next === 'calm' ? null : next; } }
    else start(hero.next || 'calm');
    return;
  }
  const pos = hero.clip === 'calm' ? calmAt() : step(), over = hero.clip !== 'calm' && pos >= c.frames.length;
  if (over) {
    const next = hero.next;
    if (hero.clip === 'surprise') { start('grit'); hero.next = next; }
    else if (hero.clip === 'grit') { if (next === 'miss') start('miss'); else if (next) { start('letgo'); hero.next = next === 'calm' ? null : next; } else start('grit'); }
    else start(next || 'calm');
    return;
  }
  if (!hero.next) return;
  if (hero.clip === 'calm' && pos === 0) { start(hero.next); return; }
  // leaving a move part-way goes through the drawn steps at its next way out
  if (c.to) { const way = c.to[hero.next === 'miss' ? 'miss' : 'letgo'][pos]; if (way) { hero.out = way; hero.t = 0; } return; }
  const out = c.exits[pos];
  if (out) { if (out.length) { hero.out = out; hero.t = 0; } else start(hero.next); }
}
export const waterImage = () => imgs.port;
export function bite(p = 1, mood) { tug(p); rodKick(1.6 * p); if (mood) { if (mood === 'party') castAt = -99; heroPlay(mood); } }
// he throws a fresh line only when there is a reason to; a quick next round leaves him fishing
let castAt = -99;
export function castLine() { if (hero.clip === 'party' || time - castAt < 16) return; castAt = time; heroPlay('cast'); }
export function loseFish() { castAt = -99; heroPlay('miss'); snap(); rodKick(-3.6); }
export { nibble, floatPos };
let loonT = -8, time = 0, rigDt = 0, tip = { x: 0, y: 0 };

export function tickScene(dt) {
  time += dt; loonT += dt; if (loonT > 24) loonT = 0;
  hero.t += dt; rigDt += dt;
  nextClip();
}

// background in screen pixels, placed so the painted jetty sits under the angler's seat
export function drawBackground(ctx, W, H, seat, gold, zoom = 1) {
  const B = BG[W / H < 1 ? 'port' : 'wide'], im = imgs[W / H < 1 ? 'port' : 'wide'];
  const base = Math.max(W / im.width, H / im.height);
  const s = base * zoom, x = Math.min(0, Math.max(W - im.width * s, seat.x - B.ax * s)), y = Math.min(0, Math.max(H - im.height * s, seat.y - B.ay * s));
  ctx.drawImage(im, x, y, im.width * s, im.height * s);
  const hz = y + im.height * s * B.horizon;
  if (gold > 0) {   // dawn breaks: the sky and water warm from grey to gold
    ctx.save(); ctx.globalCompositeOperation = 'soft-light'; ctx.globalAlpha = gold * 0.75; ctx.fillStyle = '#ff9d1c'; ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha = gold * 0.18; ctx.fillStyle = '#ffd27a'; ctx.fillRect(0, 0, W, H); ctx.restore();
  }
  // thin mist drifting over the far shore, and the low sun flickering on the water
  ctx.save(); const u = Math.max(W, H) / 1000;
  for (let i = 0; i < 4; i++) {
    const span = W + 420 * u, cx = ((i * 0.27 * span + time * (9 + i * 4) * u) % span) - 210 * u, cy = hz - (6 + (i % 2) * 18) * u + Math.sin(time * 0.4 + i) * 3 * u;
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 190 * u); g.addColorStop(0, gold > 0.5 ? 'rgba(255,224,170,.34)' : 'rgba(226,226,240,.30)'); g.addColorStop(1, 'rgba(226,226,240,0)');
    ctx.save(); ctx.translate(cx, cy); ctx.scale(1, 0.13); ctx.fillStyle = g; ctx.fillRect(-200 * u, -200 * u, 400 * u, 400 * u); ctx.restore();
  }
  const sunX = x + im.width * s * (W / H < 1 ? 0.72 : 0.665);
  ctx.strokeStyle = '#ffe0a0'; ctx.lineCap = 'round';
  for (let i = 0; i < 34; i++) {
    const depth = (i * 0.618) % 1, yy = hz + 14 * u + depth * (H - hz) * 0.85, tw = Math.sin(time * (1.6 + (i % 5) * 0.35) + i * 2.1);
    if (tw <= 0) continue;
    const xx = sunX + Math.sin(i * 12.9) * (18 + depth * 130) * u + Math.sin(time * 0.7 + i) * 5 * u, len = (5 + depth * 26) * u * tw;
    ctx.globalAlpha = tw * 0.75; ctx.lineWidth = (1 + depth * 2) * u; ctx.beginPath(); ctx.moveTo(xx - len / 2, yy); ctx.lineTo(xx + len / 2, yy); ctx.stroke();
  }
  ctx.restore();
  return hz;
}

// the fisherman sits on his box (L.angler = bottom of the box, h = his height); his line runs from the rod tip to the float
// ---- the rod: ONE rod of ONE length, drawn in code from where the frame says it leaves his hands (the drawn rods were taken out of the frames:
// every video had drawn its own length). It bends under a spring: a steady bow, a tremble while a fish fights, a kick on every bite and a whip when the line goes.
const ROD_L = 300, rod = { b: 0, v: 0, ang: null, fight: 0, t: 0 };
function rodKick(k) { rod.v += ROD_L * k; }
function rodShape(B, d, s, dt, pull) {
  const L = ROD_L * s; const ang = Math.atan2(d[1], d[0]);
  if (rod.ang === null) rod.ang = ang;
  let da = ang - rod.ang; da = Math.atan2(Math.sin(da), Math.cos(da));   // shortest way round
  const w = dt > 0 ? da / dt : 0; rod.ang += da * Math.min(1, dt * 16); const ca = Math.cos(rod.ang), sa = Math.sin(rod.ang);
  rod.t += dt; rod.fight += ((hero.fight ? 1 : 0) - rod.fight) * Math.min(1, dt * 5);
  const tremble = rod.fight * (0.035 * Math.sin(rod.t * 9.1) + 0.02 * Math.sin(rod.t * 5.3 + 1));
  const target = ROD_L * (0.06 + 0.14 * rod.fight + tremble) - Math.max(-2, Math.min(2, w)) * ROD_L * 0.05;   // the whip of a cast lags behind his hands
  const h = Math.min(dt, 0.033); rod.v += (-70 * (rod.b - target) - 5 * rod.v) * h; rod.b += rod.v * h; rod.b = Math.max(-0.34 * ROD_L, Math.min(0.34 * ROD_L, rod.b));
  // the bow is toward the side the line pulls from
  const nx0 = -sa, ny0 = ca, side = Math.sign((pull.x - B.x) * nx0 + (pull.y - B.y) * ny0) || 1, nx = nx0 * side, ny = ny0 * side;
  const b = rod.b * s, along = L / (1 + (2 / 3) * (b / L) * (b / L)), N = 22, pts = [];
  for (let i = 0; i <= N; i++) { const u = i / N; pts.push([B.x + ca * along * u + nx * b * u * u, B.y + sa * along * u + ny * b * u * u]); }
  return { pts, N, nx, ny, ca, sa, s, tip: { x: pts[N][0], y: pts[N][1] } };
}
function paintRod(ctx, R) {
  const { pts, N, nx, ny, ca, sa, s } = R, wid = (u) => (9 - 6.4 * u) * s;
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const pass of [0, 1, 2]) for (let i = 0; i < N; i++) {
    const u = (i + 0.5) / N, [x0, y0] = pts[i], [x1, y1] = pts[i + 1], o = pass === 2 ? wid(u) * 0.2 : 0;
    ctx.strokeStyle = pass === 0 ? '#1d130b' : pass === 1 ? (u < 0.16 ? '#7b5a37' : '#5a3a1c') : '#c99b57';
    ctx.lineWidth = pass === 0 ? wid(u) + 3.2 * s : pass === 1 ? wid(u) : Math.max(0.7 * s, wid(u) * 0.22);
    ctx.beginPath(); ctx.moveTo(x0 - nx * o, y0 - ny * o); ctx.lineTo(x1 - nx * o, y1 - ny * o); ctx.stroke();
  }
  // thread wraps, so it reads as a rod and not a stick
  ctx.strokeStyle = '#2a1a0d'; ctx.lineWidth = 1.5 * s;
  for (const u of [0.3, 0.52, 0.72, 0.9]) { const [x, y] = pts[Math.round(u * N)], r = wid(u) * 0.62 + 0.8 * s; ctx.beginPath(); ctx.moveTo(x - sa * r, y + ca * r); ctx.lineTo(x + sa * r, y - ca * r); ctx.stroke(); }
  ctx.restore();
}
export function drawActors(ctx, L, px) {
  const A = L.angler; if (!A) return;
  const FR = frameNow(), { f: [, sx, sy, w, h, ox, oy, tx, ty, dw, dh], page } = FR, fr = FR.f, s = A.h / 520;
  const noRod = hero.clip === 'miss' || hero.next === 'miss';   // the line has gone
  const own = fr.length >= 15;   // this frame has its rod taken out and the place it leaves his hands
  let R = null;
  if (own) R = rodShape({ x: A.x + fr[11] * s - fr[13] * 14 * s, y: A.y + fr[12] * s - fr[14] * 14 * s }, [fr[13], fr[14]], s, rigDt, floatPos());
  if (!noRod) tip = R ? R.tip : { x: A.x + tx * s, y: A.y + ty * s };
  setCastClock(hero.clip === 'cast' && !hero.out ? step() / CLIPS.cast.fps : -1);
  updateRig(rigDt, L, tip, hero.fight); rigDt = 0;
  // the shadow his box and boots throw on the boards
  const c = GM.home[0], cx = A.x + (c[5] + c[9] * 0.36) * s, cy = A.y + (c[6] + c[10]) * s - 5 * s, rx = c[9] * 0.48 * s;
  ctx.save(); ctx.translate(cx, cy); ctx.scale(1, 0.14);
  const sh = ctx.createRadialGradient(0, 0, 0, 0, 0, rx); sh.addColorStop(0, 'rgba(24,14,30,.75)'); sh.addColorStop(0.65, 'rgba(24,14,30,.45)'); sh.addColorStop(1, 'rgba(24,14,30,0)');
  ctx.fillStyle = sh; ctx.fillRect(-rx, -rx, rx * 2, rx * 2); ctx.restore();
  if (R) paintRod(ctx, R);   // behind his hands
  ctx.drawImage(page, sx, sy, w, h, A.x + ox * s, A.y + oy * s, dw * s, dh * s);
  drawRig(ctx, !noRod);
}
