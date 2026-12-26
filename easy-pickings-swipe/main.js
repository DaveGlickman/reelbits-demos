

import * as K from './cascade.js';
import { money, setCurrency } from './money.js';
import { initPanel } from './panel.js';
import { initSound, sfx, setMuted, muted, music } from './sound.js';
const $ = id => document.getElementById(id), qs = new URLSearchParams(window.__q || location.search), { C, R, N } = K, API = 1e6;
const RGS = (qs.get('rgs_url') || '').replace(/^https?:\/\//, ''), SID = qs.get('sessionID') || '', REPLAY = qs.get('replay') === 'true';
const RGS_ON = !!RGS && !!SID && !REPLAY, SOCIAL = qs.get('social') === 'true', TEST = !RGS;
let seedR = TEST && qs.get('seed') ? K.makeRng(+qs.get('seed'), 5) : null; const rnd = () => (seedR ? seedR() : Math.random());
if (qs.get('currency')) setCurrency(qs.get('currency'));
const rgsUrl = p => (/^(localhost|127\.0\.0\.1)/.test(RGS) ? 'http://' : 'https://') + RGS + p;
async function post(path, body) {
  let res; try { res = await fetch(rgsUrl(path), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ sessionID: SID, ...body }) }); } catch { throw { code: 'NETWORK' }; }
  let d = null; try { d = await res.json(); } catch {} if (!res.ok) throw { code: (d && d.error) || 'HTTP_' + res.status }; return d;
}
export const S = { mode: 'BASE', bet: 1, bets: [.1, .2, .4, .6, .8, 1, 2, 4, 6, 8, 10, 20, 50, 100], balance: 1000, busy: false, auto: 0, turbo: false, meta: null, design: null, juris: {}, social: SOCIAL, bonus: null, canBuy: true };


const IMG = {}; let ART = {};
const loadImg = n => new Promise(r => { const i = new Image(); i.onload = () => { IMG[n] = i; r(); }; i.onerror = () => r(); i.src = './a/' + ART.img[n]; });
const SND = ['brk0', 'brk1', 'brk2', 'brk5', 'brk3', 'padlock'], GOLD = '#ffe08a', INK = '#1a0f04';   


const cv = $('cv'), g = cv.getContext('2d'); let now = 0, last = 0; const jobs = new Set();
const wait = ms => new Promise(r => jobs.add({ end: now + ms, r }));
const EZ = { lin: u => u, out: u => 1 - (1 - u) ** 2, in: u => u * u, io: u => (u < .5 ? 2 * u * u : 1 - 2 * (1 - u) ** 2), back: u => 1 + 2.4 * (u - 1) ** 3 + 1.4 * (u - 1) ** 2 };
const tween = (ms, f, ez = 'out') => new Promise(r => { f(0); jobs.add({ t0: now, ms, f, ez: EZ[ez], r }); });
function runJobs() { for (const j of [...jobs]) { if (j.f) { const u = Math.min(1, (now - j.t0) / j.ms); j.f(j.ez(u)); if (u >= 1) { jobs.delete(j); j.r(); } } else if (now >= j.end) { jobs.delete(j); j.r(); } } }


const G = {}; let W = 0, H = 0, D = 1;

const sharp = () => { const d = devicePixelRatio || 1; return Math.min(3, matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 1 ? Math.max(d, Math.min(innerWidth, innerHeight) < 600 ? 3 : 2) : d); };
function layout() {
  W = innerWidth; H = innerHeight; D = sharp(); cv.width = Math.round(W * D); cv.height = Math.round(H * D); cv.style.width = cv.width + 'px'; cv.style.height = cv.height + 'px'; cv.style.transform = `scale(${1 / D})`;   
 
  const port = W / H < .85, F = ART.frame || { w: 1651, h: 1707, x0: 132, x1: 1431, y0: 208, y1: 1490 }, fw = F.x1 - F.x0, up = (F.y0 - 72) / fw, dn = (F.y1 - F.y0) / fw + .125; G.port = port; document.body.className = (port ? 'port' : 'land') + (H < 300 ? ' tiny' : '');
  if (port) { const cw = Math.min(W, H * .62), u = cw / 1000; G.cw = cw; G.ch = 678 * u; G.cx = (W - cw) / 2; G.cy = H - G.ch + 35 * u; const st = Math.max(56, H * .1), base = G.cy + 58 * u; G.size = Math.min((base - st) / (up + dn), W * .845); G.by = base - dn * G.size; G.bx = (W - G.size * 1.02) / 2; }
  else { const cw = Math.min(W * .8, H * 1.42), u = cw / 1600; G.cw = cw; G.ch = 263 * u; G.cx = W - cw - W * .004; G.cy = H - G.ch - 4 * u; const base = G.cy + 34 * u; G.size = Math.min(base * .985 / (up + dn + .125), W * .345); G.by = base - dn * G.size; G.bx = W * .663 - G.size * 1.125; }
  G.cell = G.size / C; G.roof = G.by - up * G.size; G.sy = R + .02 + up * G.size / G.cell; G.doorR = G.bx + G.size * 1.11; const r = document.documentElement.style; for (const k of ['cw', 'ch', 'cx', 'cy']) r.setProperty('--' + k, G[k] + 'px'); r.setProperty('--u', G.cw / (port ? 1000 : 1600));
}
const px = x => G.bx + (x + .5) * G.cell, py = y => G.by + (R - .5 - y) * G.cell;


const board = new Array(N).fill(null), bits = [], tags = [], breaks = [], flies = [], fxs = [];
const fx = (n, x, y, w, ms = 300, behind) => fxs.push({ n, x, y, w, ms: ms / 1000, t: 0, r: n === 'dust' ? 0 : rnd() * 6, behind });
const mk = (k, x, y) => ({ k, x, y, ty: y, vy: 0, sq: 0, rest: true, sc: 1, rot: 0, glow: 0, ph: rnd() * 6 });
const kinds = () => Int8Array.from(board, p => (p ? p.k : -1));
const GRAV = 78;
function stepBoard(dt) {
  for (const p of board) if (p && !p.rest) {
    if (p.hold > 0) { p.hold -= dt; continue; }
    p.vy += GRAV * dt; p.y -= p.vy * dt;
    if (p.y <= p.ty) { p.y = p.ty; if (p.vy > 9 && !p.b) { p.b = 1; p.sq = Math.min(1, p.vy / 26); p.vy *= -.17; if (p.land) p.land(); } else { p.vy = 0; p.rest = true; p.sq = Math.max(p.sq, .3); } }
  }
  for (const p of board) if (p) p.sq = Math.max(0, p.sq - dt * 5.2);
}
async function dropBoard() { const b = K.freshBoard(rnd); let far = 0; for (let i = 0; i < N; i++) { const x = K.colOf(i), y = i % R, p = mk(b[i], x, y + R + .6 + y * .25); p.ty = y; p.rest = false; p.b = 0; p.hold = x * .035; board[i] = p; far++; } landSound(); await settled(); }
const settled = () => new Promise(r => { const f = () => (board.every(p => !p || (p.rest || (p.b && p.y - p.ty < .12))) ? r() : jobs.add({ end: now + 8, r: f })); f(); });
let lastLand = 0; const landSound = () => { if (now - lastLand > 45) { lastLand = now; sfx('land', .35, .85 + rnd() * .35); } };
async function playFall(s) {
  if (!s.moves.length && !s.drops.length) return;
  const mv = s.moves.map(([a, z]) => [board[a], z]); for (const [a] of s.moves) board[a] = null;
  for (const [p, z] of mv) { board[z] = p; p.ty = z % R; p.rest = false; p.vy = 0; p.b = 0; p.hold = 0; }
  const nth = {}; for (const [i, k] of s.drops) { const x = K.colOf(i), y = i % R, n = nth[x] = (nth[x] || 0) + 1; const p = mk(k, x, R - .1 + n * 1.12); p.ty = y; p.rest = false; p.b = 0; p.hold = .03 * ((x * 7) % 3); p.land = landSound; board[i] = p; }
  await settled();
}
function addBits(x, y, k, n = 7, pow = 1) { for (let i = 0; i < n; i++) { const a = rnd() * 6.283, v = (2 + rnd() * 6) * pow; bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v + 3.5, r: rnd() * 6, vr: (rnd() - .5) * 14, k, f: Math.floor(rnd() * 4), s: .16 + rnd() * .16, t: 0, life: .55 + rnd() * .35 }); } }
function breakAt(i, how = 0) { const p = board[i]; if (!p) return; board[i] = null; breaks.push({ k: p.k, x: p.x, y: p.y, t: 0, how, rot: (rnd() - .5) * .3 }); addBits(p.x, p.y, p.k, how ? 5 : 6, how ? 1.3 : 1); }


const roc = { x: 2.4, an: 'idle', t: 0, busy: false, rate: 1 }, pk = { x: 2.4, y: 0, face: 0, want: 0, flip: 1 }, WH = { a: 0, to: 0 };
const FACES = ['listen', 'look', 'wide', 'smile', 'grin', 'laugh', 'cap', 'sigh', 'yikes', 'cover', 'cheeks', 'snap'];
const seq = (n, a, b, s = 1) => { const o = []; for (let i = a; a <= b ? i <= b : i >= b; i += a <= b ? s : -s) o.push([n, i]); return o; };
const FILM = { idle: [['turn', 26]], look: [...seq('look', 0, 10), ...Array(8).fill(['look', 10]), ...seq('look', 10, 0)], crank: [...seq('turn', 26, 0, 2), ...seq('turn', 0, 26, 2)], loss: seq('loss', 0, 32), cheer: seq('fist', 0, 15), dance: [...seq('ten', 0, 34), ...seq('hold', 0, 13), ...seq('hold', 12, 0), ...seq('home', 0, 16), ...seq('loss', 5, 0)] };
const RATE = { idle: 1, look: 12, crank: 24, loss: 15, cheer: 13, dance: 15 }, MOOD = { look: ['look'], crank: ['snap'], loss: ['sigh', 'yikes', 'cover'], cheer: ['grin', 'smile'], dance: ['laugh', 'cheeks'] };
const act = an => { roc.an = an; roc.t = 0; roc.rate = 1; const m = MOOD[an]; pk.want = m ? FACES.indexOf(m[Math.floor(rnd() * m.length)]) : 0; };
const animLen = an => FILM[an].length / RATE[an] * 1000;
const actDone = () => new Promise(r => { const f = () => (roc.t * RATE[roc.an] >= FILM[roc.an].length ? r() : jobs.add({ end: now + 12, r: f })); f(); });
async function react(an) { if (roc.busy) return; roc.busy = true; act(an); await actDone(); act('idle'); roc.busy = false; }
async function rushRac() { while (roc.busy) { roc.rate = 5; await wait(16); } }   
let idleAt = 3000; function idleLife() { if (S.busy || roc.busy || now < idleAt) return; idleAt = now + 4500 + rnd() * 4500; react('look'); }
function stepRac(dt) {
  roc.t += dt * roc.rate; WH.a += (WH.to - WH.a) * Math.min(1, dt * 9); const move = Math.abs(pk.x - roc.x) > .05, hide = move || pk.face !== pk.want;   
  if (hide) { pk.y -= dt / .1; if (pk.y <= 0) { pk.y = 0; pk.x = roc.x; pk.face = pk.want; } } else pk.y = Math.min(1, pk.y + dt / .15);
}


let safe = null, shake = 0, flash = 0; const DR = { m: 0, show: 0, rot: 0 };
async function playSafe(st, value, ctx) {   
  await rushRac(); roc.busy = true; const col = st.col, from = col >= 3 ? 1 : -1; roc.x = Math.max(.4, Math.min(C - 1.4, col - from * 1.25)); act('crank'); WH.to += 1.05; sfx('dial', .6, .8);
  safe = { x: col, y: G.sy, vy: 0, rot: 0, st: 'roof', t: 0, sq: 0, pop: 0 }; await tween(S.turbo ? 170 : 300, u => { safe.pop = u; }, 'out'); sfx('padlock', .4, .8);
  await tween(S.turbo ? 90 : 300, u => { safe.rot = Math.sin(u * 9) * .06 * (1 - u); }, 'lin'); await tween(110, u => { safe.rot = from * .12 * u; safe.y = G.sy + Math.sin(u * 3.14) * .12; });
  safe.st = 'fall'; sfx('door', .4, 1.4); const col0 = col * R; let vy = 2;
  await new Promise(res => { safe.step = dt => {
    vy += GRAV * 1.05 * dt; safe.y -= vy * dt; safe.rot *= 1 - Math.min(1, dt * 9);
    for (let y = R - 1; y >= 0; y--) if (board[col0 + y] && safe.y - .5 < board[col0 + y].y + .3) { const kd = board[col0 + y].k; breakAt(col0 + y, 1); fx('star', col, y, 1.5, 170); sfx(SND[kd], .75, .85 + y * .04); shake = Math.max(shake, .25); vy *= .8; }
    if (safe.y <= 0) { safe.y = 0; safe.step = null; safe.sq = 1; res(); } }; });
  shake = 1; sfx('thud', 1); sfx('clang', .7, .8); fx('dust', col, 0, 4.2, 480); fx('star', col, .1, 1.7, 220);
  for (const p of board) if (p && p.rest) { const d = Math.abs(p.x - col); p.rest = false; p.b = 1; p.vy = -(5.5 - d * .75) * (.8 + rnd() * .4); p.hold = d * .025; }   
  roc.x = 2.4; pk.want = FACES.indexOf('wide'); await wait(210); safe.st = 'rattle'; safe.t = 0; sfx('dial', .8); await wait(S.turbo ? 160 : value > 50 || value === -1 ? 620 : 330);
  safe.st = 'open'; safe.t = 0; sfx('padlock', .9); await wait(110);
  const X = col, Y = .35;
  if (value === 0) { sfx('no', .5); fx('puff', X, Y + .2, 1.5, 480); act('loss'); await wait(S.turbo ? 250 : 520); }
  else if (value === -1) { sfx('bell', 1, 1.2); fx('star', X, Y + 1.5, 3, 300); act('dance'); const f = { type: 'key', x: X, y: Y, s: .4, t: 0, life: 9 }; flies.push(f); await tween(380, u => { f.y = Y + 2.1 * u; f.s = .4 + 1.5 * u; }, 'back'); await wait(ctx.bonus ? 260 : 620); await tween(260, u => { f.s = 1.9 * (1 - u); f.y = Y + 2.1 + u * 3; }, 'in'); f.life = 0; }
  else if (ctx.bonus) { sfx('bell', .8, 1 + Math.min(.5, value * .05)); fx('star', X, Y + .5, 2, 240); const f = { type: 'mult', v: '+' + value, x: X, y: Y, s: .4, t: 0, life: 9 }; flies.push(f); await tween(300, u => { f.y = Y + 1.7 * u; f.s = .4 + .9 * u; }, 'back'); await wait(180); ctx.mult += value; await tween(240, u => { f.x = X + (2.5 - X) * u; f.y = Y + 1.7 + (R + .4 - Y - 1.7) * u; f.s = 1.3 - .7 * u; }, 'in'); f.life = 0; DR.pop = 1; S.bonus.mult = ctx.mult; act('cheer'); }
  else { act('cheer'); sfx('coins', 1); if (value >= 50) { sfx('win', .7); fx('star', X, Y + .6, 2.4, 260); } for (let i = 0; i < Math.min(26, 6 + value / 8); i++) addBits(X, Y, 7, 1, 1.5); tag(money(value / 10 * ctx.bet), X, 1.1, value >= 100 ? 1.7 : 1.25); ctx.add(value); await wait(S.turbo ? 220 : 520); }
  safe.st = 'exit'; safe.rot = 0; let ey = 5.5; const vr = (rnd() - .5) * 5;   
  await new Promise(res => { const t0 = now; safe.step = dt => { ey -= 42 * dt; safe.y += ey * dt; safe.x += from * .9 * dt; safe.rot += vr * dt; if (now - t0 > 300 && res) { res(); res = null; } if (safe.y < -5) safe = null; }; });
  actDone().then(() => { act('idle'); roc.busy = false; });
}
const tag = (s, x, y, k = 1, c = INK) => tags.push({ s, x: Math.max(.35, Math.min(C - 1.35, x)), y, k, c, t: 0 });


async function playSteps(steps, script, ctx) {
  for (const st of steps) {
    if (st.k === 'swap') await doSwap(st.a, st.z);
    else if (st.k === 'wave') {
      const w = st.bookWave >= 0 ? ctx.waves[st.bookWave] : null, cells = new Set(st.lines.flatMap(l => l.cells));
      if (w) { DR.n = w.n; DR.v = w.dial; DR.pop = 1; DR.lit = 1; sfx('dial', .55, .9 + w.n * .07); }
      for (const i of cells) board[i].glow = 1;
      await tween(w ? (S.turbo ? 260 : 470) : 170, u => { for (const i of cells) if (board[i]) { board[i].win = w ? Math.min(11, Math.floor(u * 12)) : undefined; board[i].sc = 1 + .1 * Math.sin(u * 3.14); if (!w) board[i].rot = Math.sin(u * 9 + i) * .05; } }, 'lin');
      const f = ctx.mult * (w ? w.dial : 0); let sum = 0; for (const l of st.lines) if (l.paid) sum += l.len * S.design.value[l.k] * f;
      let n = 0; for (const l of st.lines) { l.cells.forEach((i, j) => { const d = j * 34 + n * 45; wait(d).then(() => { if (board[i]) { breakAt(i); sfx(SND[l.k], w ? .7 : .45, .9 + (w ? w.n * .07 : 0) + j * .06); } }); });
        if (l.paid && w) { const c = l.cells, v = l.len * S.design.value[l.k] * f * (sum ? w.pay / sum : 1), m = v / 10 * ctx.bet; tag(money(sum && Math.abs(w.pay - sum) > 1e-6 && m >= 1 ? Math.round(m * 100) / 100 : m), c.reduce((s, i) => s + K.colOf(i), 0) / l.len, c.reduce((s, i) => s + i % R, 0) / l.len, 1 + Math.min(.9, Math.log10(1 + v / 10) * .55)); } n++; }
      await wait(34 * 5 + 45 * (n - 1) + (w ? 90 : 20)); for (const i of cells) if (board[i]) breakAt(i);
      if (w) { ctx.add(w.pay); sfx('coins', .35 + Math.min(.5, w.pay / 100), 1 + w.n * .05); if (w.pay >= 100) shake = Math.max(shake, Math.min(.8, w.pay / 1200)); if (!roc.busy && w.n === 2) react('cheer'); }
    } else if (st.k === 'safe') { const v = st.bookWave < 0 ? ctx.safe0 : ctx.waves[st.bookWave].safe; await playSafe(st, v, ctx); }
    else if (st.k === 'fall') await playFall(st);
    else if (st.k === 'shake') { await rushRac(); roc.busy = true; act('crank'); WH.to += 1.05; await wait(170); shake = 1; sfx('thud', .8, 1.1); for (const i of st.cells) if (board[i]) { const p = board[i]; board[i] = null; flies.push({ type: 'piece', k: p.k, x: p.x, y: p.y, vx: (rnd() - .5) * 5, vy: 3 + rnd() * 3, r: 0, vr: (rnd() - .5) * 9, t: 0, life: 2 }); } await wait(200); actDone().then(() => { act('idle'); roc.busy = false; }); }
    else if (st.k === 'shuffle') { await tween(200, u => { for (const p of board) p.sc = 1 - u; }); st.board.forEach((k, i) => { board[i] = mk(k, K.colOf(i), i % R); board[i].sc = 0; }); await tween(240, u => { for (const p of board) p.sc = u; }, 'back'); }
  }
}
async function doSwap(a, z) {
  const p = board[a], q = board[z]; if (p.x === K.colOf(z) && p.y === z % R) { board[a] = q; board[z] = p; p.ty = p.y; q.ty = q.y; return; } sfx('slide', .5, 1.2); const ax = p.x, ay = p.y, zx = K.colOf(z), zy = z % R, bx = q.x, by = q.y, ox = K.colOf(a), oy = a % R; p.top = 1; p.rest = q.rest = true; p.vy = q.vy = p.hold = q.hold = 0;
  await tween(150, u => { p.x = ax + (zx - ax) * u; p.y = ay + (zy - ay) * u; q.x = bx + (ox - bx) * u; q.y = by + (oy - by) * u; p.sc = 1 + .14 * Math.sin(u * 3.14); }, 'io'); p.top = 0; board[a] = q; board[z] = p; p.ty = p.y; q.ty = q.y;
}
async function refuse(a, z) { const p = board[a], q = board[z]; if (!p || !q) return; const dx = K.colOf(z) - K.colOf(a), dy = z % R - a % R, x = p.x, y = p.y, qx = q.x, qy = q.y; sfx('no', .4); await tween(210, u => { const s = Math.sin(u * 3.14) * .3; p.x = x + dx * s; p.y = y + dy * s; q.x = qx - dx * s; q.y = qy - dy * s; }, 'lin'); p.x = x; p.y = y; q.x = qx; q.y = qy; }
const anyMove = () => { const v = K.validSwaps(kinds()); const m = v[Math.floor(rnd() * v.length)]; return rnd() < .5 ? m : [m[1], m[0]]; };
async function oneSwipe(mv, safe0, waves, ctx) {
  ctx.safe0 = safe0; ctx.waves = waves; const script = { safe0: safe0 !== undefined, waves: waves.map(w => ({ l: w.l, safe: w.safe !== undefined })) }, b0 = kinds(); let r;
  for (let t = 0; t < 60; t++) { r = K.build(rnd, Int8Array.from(b0), mv, script); if (r.ok && !r.shakes) break; }
  for (let t = 0; t < 400 && !r.ok; t++) r = K.build(rnd, Int8Array.from(b0), mv, script);
  if (!r.ok) throw new Error('round could not be drawn'); await playSteps(r.steps, script, ctx);
}


const LIB = {}; const lib = async m => LIB[m] || (LIB[m] = await (await fetch(`./math/library/ship/${m}.json`)).json());
const pick = L => { const r = rnd() * Number(L.totalWeight); let a = 0; for (const b of L.books) { a += +b.weight; if (a > r) return b; } return L.books.at(-1); };
const demoList = TEST ? (qs.get('demo') || '').split(',').filter(Boolean) : []; let demoI = 0;
async function getBook(mode, stake) {
  if (RGS_ON) { const d = await post('/wallet/play', { amount: Math.round(S.bet * API), mode }); S.balance = d.balance.amount / API; S.open = d.round.active !== false; return { events: d.round.state, payoutMultiplier: Math.round(d.round.payoutMultiplier * 100) }; }
  const L = await lib(mode), t = demoList[demoI++]; S.balance -= stake; const ev = (b, f) => b.events.some(f); let c = null;
  if (t === 'lose') c = b => !b.payoutMultiplier && b.events[0].safe === undefined; if (t === 'moth') c = b => b.events[0].safe === 0; if (t === 'safe') c = b => b.events[0].safe > 0; if (t === 'win') c = b => b.payoutMultiplier >= 100 && b.payoutMultiplier < 1000 && !ev(b, e => e.type === 'bonus');
  if (t === 'big') c = b => b.payoutMultiplier >= 5000 && !ev(b, e => e.type === 'bonus'); if (t === 'bonus') c = b => ev(b, e => e.type === 'bonus'); if (t === 'top') c = b => b.payoutMultiplier === S.meta.modes[mode].maxWin * 100; if (t && t.startsWith('id')) c = b => b.id === +t.slice(2);
  if (c) { const v = L.books.filter(c); if (v.length) return v[Math.floor(rnd() * v.length)]; } return pick(L);
}
const fitLen = {}; function put(id, s) {   
  if (id === 'bet') s = s.replace(/(\.\d\d\d*?)0+(?=\D|$)/, '$1'); const e = $(id); e.textContent = s; const key = s.length + '|' + W + '|' + H; if (fitLen[id] === key) return; fitLen[id] = key; const f = e.parentElement; f.style.fontSize = ''; const base = parseFloat(getComputedStyle(f).fontSize); const rg = document.createRange(); rg.selectNodeContents(f); const tw = rg.getBoundingClientRect().width, room = f.clientWidth * .9; if (tw > room) f.style.fontSize = Math.max(.25, room / tw) * base + 'px';
}
let shown = 0, roundTotal = 0; const setWin = v => { shown = v; put('win', money(v)); };
async function countTo(v) { const a = shown; $('winBox').classList.remove('hit'); void $('winBox').offsetWidth; $('winBox').classList.add('hit'); await tween(Math.min(700, 180 + (v - a) * 6), u => setWin(Math.round((a + (v - a) * u) * 100) / 100)); setWin(v); }
export async function round(move, buy) {
  if (S.busy || !$('panel').hidden) return; const mode = buy || S.mode, cost = S.meta.modes[mode].cost, stake = S.bet * cost;
  if (!REPLAY && S.balance + 1e-9 < stake) { S.auto = 0; hud(); return panel.notice('NOT ENOUGH BALANCE', 'Lower the bet or pick another mode.'); }
  S.busy = true; hint = null; sel = null; if (roc.busy) roc.rate = 5; else if (!S.turbo || rnd() < .4) { WH.to += .35; react('crank'); } setWin(0); roundTotal = 0; hud(); document.body.classList.add('busy');
  try {
    const mv = move || anyMove(), pre = buy || REPLAY ? null : doSwap(mv[0], mv[1]).catch(() => {}); let book;
    try { book = await getBook(mode, stake); } catch (e) { if (pre) { await pre; await doSwap(mv[0], mv[1]); } S.auto = 0; throw e; }
    put('bal', money(S.balance)); if (pre) await pre; await playBook(book, mv, !!pre); await finish(book);
  } catch (e) { console.error(e); panel.notice('SORRY, SOMETHING WENT WRONG', e && e.code === 'NETWORK' ? 'No connection. Your round is safe: reload the game to finish it.' : 'Please reload the game. An unfinished round continues where it stopped.'); }
  S.busy = false; S.rush = false; document.body.classList.remove('busy'); DR.n = 0; DR.v = 1; DR.lit = 0; hud(); lastMove = now; if (want && $('panel').hidden) { const m = want; S.auto = 0; autoOn = false; menu(m); return; }
  if (S.auto > 0) { S.auto--; hud(); wait(S.turbo ? 60 : 260).then(() => { if (S.auto >= 0 && autoOn) { if (S.auto === 0) autoOn = false; round(); } hud(); }); }
}
let autoOn = false; export const startAuto = n => { S.auto = n - 1; autoOn = n > 1; hud(); round(); }; export const stopAuto = () => { S.auto = 0; autoOn = false; hud(); };
async function finish(book) {
  const won = book.payoutMultiplier / 100 * S.bet;
  if (RGS_ON && S.open) { const d = await post('/wallet/end-round', {}); S.balance = d.balance.amount / API; S.open = false; } else if (!RGS_ON && !REPLAY) S.balance = Math.round((S.balance + won) * 100) / 100;
  setWin(won);
}
async function playBook(book, mv, swapped) {
  const ev = book.events, bet = S.bet; let i = 0;
  const ctx = { bet, mult: 1, bonus: false, add: v => { roundTotal += v; countTo(roundTotal / 10 * bet); } }; DR.n = 0; DR.v = 1; DR.lit = 0;
  if (ev[0].type === 'round') {
    const waves = ev.filter(e => e.type === 'wave'); if (swapped) { const t = board[mv[0]]; board[mv[0]] = board[mv[1]]; board[mv[1]] = t; }   
    await oneSwipe(mv, ev[0].safe, waves, ctx); i = 1 + waves.length + 1;
    if (!ev.some(e => e.type === 'bonus')) await celebrate(roundTotal / 10, bet);
  }
  if (ev[i] && ev[i].type === 'bonus') {
    const h = ev[i++]; await enterVault(h, ctx); ctx.bonus = true; ctx.mult = h.mult; S.bonus = { left: h.swipes, mult: h.mult };
    for (; ev[i].type === 'swipe'; i++) { const s = ev[i]; S.rush = false; DR.n = 0; DR.v = 1; DR.lit = 0; hud(); const m = await vaultMove(); S.bonus.left--; await oneSwipe(m, s.safe, s.waves, ctx); if (ctx.mult !== s.multAfter) ctx.mult = s.multAfter; S.bonus.left = s.left; S.bonus.mult = ctx.mult; hud(); await wait(S.turbo ? 60 : 160); }
    await leaveVault(roundTotal / 10, bet); quiet = now + 900;
  }
}
let first = false, askT = 0, quiet = 0, resolveMove = null; function vaultMove() { if (S.auto > 0 || autoOn) return wait(180).then(anyMove); return new Promise(r => { const t0 = now; lastMove = now; askT = now; resolveMove = m => { resolveMove = null; hint = null; sel = null; lastMove = now; r(m); }; const f = () => { if (!resolveMove) return; if (now - t0 > 15000) resolveMove(anyMove()); else wait(200).then(f); }; f(); }); }


let banner = null, scene = 0;
const coinRain = x => { const n = x >= 100 ? 70 : x >= 25 ? 44 : 26; for (let i = 0; i < n; i++) wait(rnd() * 1200).then(() => { bits.push({ x: rnd() * C - .5, y: R + 1.5, vx: (rnd() - .5) * 2, vy: -1, r: rnd() * 6, vr: (rnd() - .5) * 9, k: 7, f: Math.floor(rnd() * 4), s: .3 + rnd() * .25, t: 0, life: 1.6 }); }); };
async function celebrate(x, bet) {
  if (x < 10) { if (x === 0 && !roc.busy && rnd() < .3) react('loss'); else if (x >= 1 && !roc.busy) react('cheer'); return; }
  if (roc.an !== 'dance') rushRac().then(() => react('dance')); shake = .6; sfx('big', 1); sfx('coins', .8); banner = { img: x >= 25000 ? 't_maxwin' : x >= 25 ? 't_loaded' : null, v: 0, t: 0, heap: x >= 25 }; coinRain(x);
  await tween(S.turbo ? 600 : x >= 100 ? 2200 : 1200, u => { banner.v = x * bet * u; }); await wait(S.turbo ? 400 : 1000); await tween(160, u => { banner.o = 1 - u; }); banner = null;
}
async function enterVault(h) {
  await rushRac(); react('dance'); banner = { img: h.mult > 1 ? 't_insidejob' : 't_bankvault', sub: `${h.swipes} SWIPES` + (h.mult > 1 ? ` FROM X${h.mult}` : ''), t: 0 }; sfx('bonus', 1); await wait(S.turbo ? 1000 : 1700); await doorWipe(() => { scene = 1; S.bonus = { left: h.swipes, mult: h.mult }; hud(); }, () => { banner = null; }); music('vault');
}
async function leaveVault(x, bet) { rushRac().then(() => react(x >= 10 ? 'dance' : 'cheer')); banner = { img: x >= 25000 ? 't_maxwin' : x >= 25 ? 't_loaded' : 't_unlocked', v: 0, t: 0, heap: x >= 10 }; sfx('big', 1); if (x >= 10) { shake = .6; sfx('coins', .8); coinRain(x); } if (x >= 500) wait(1100).then(() => coinRain(x)); await tween(x >= 500 ? 2000 : 1000, u => { banner.v = x * bet * u; }); await wait(x >= 500 ? 1600 : 1200); await doorWipe(() => { scene = 0; S.bonus = null; hud(); }, () => { banner = null; }); music('street'); }
let wipe = 0; async function doorWipe(f, g0) { sfx('door', .9); await tween(420, u => { wipe = u; }, 'in'); shake = .8; sfx('thud', .9); f(); g0(); await wait(260); await tween(460, u => { wipe = 1 - u; }, 'io'); wipe = 0; }


let sel = null, drag = null, hint = null, lastMove = 0; const free = () => (!S.busy || resolveMove) && $('panel').hidden && !wipe && !REPLAY && now > quiet;
const cellAt = e => { const x = Math.floor((e.clientX - G.bx) / G.cell), y = R - 1 - Math.floor((e.clientY - G.by) / G.cell); return x < 0 || y < 0 || x >= C || y >= R ? -1 : x * R + y; };
async function tryMove(a, z) { first = false; sel = null; lastMove = now; hint = null; if (!K.isSwap(kinds(), a, z)) return refuse(a, z); if (resolveMove) return resolveMove([a, z]); round([a, z]); }
cv.addEventListener('pointerdown', e => { initSound(); if (!free()) { if (S.busy && !S.juris.disabledSlamstop) S.rush = true; return; } const c = cellAt(e); if (c < 0) return; lastMove = now; hint = null; if (sel !== null && K.NB[sel].includes(c)) { const s = sel; tryMove(s, c); return; } sel = c; drag = { c, x: e.clientX, y: e.clientY }; sfx('dial', .2, 1.8); });
cv.addEventListener('pointermove', e => { if (!drag || !free()) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (Math.max(Math.abs(dx), Math.abs(dy)) < G.cell * .3) return; const x = K.colOf(drag.c), y = drag.c % R, nx = Math.abs(dx) > Math.abs(dy) ? x + Math.sign(dx) : x, ny = Math.abs(dx) > Math.abs(dy) ? y : y - Math.sign(dy), c = drag.c; drag = null; if (nx >= 0 && ny >= 0 && nx < C && ny < R) tryMove(c, nx * R + ny); });
addEventListener('pointerup', () => { drag = null; });
const goPress = () => { initSound(); if (autoOn) return stopAuto(); if (!$('panel').hidden) return; if (resolveMove) return resolveMove(anyMove()); if (!S.busy) round(); else if (!S.juris.disabledSlamstop) S.rush = true; };


const spr = (n, fi, x, y, w, o = {}) => { const im = IMG[n], a = ART.sheet[n]; if (!im || !a) return false; const f = ((fi % a.n) + a.n) % a.n, sw = im.width / a.cols, sh = im.height / Math.ceil(a.n / a.cols), h = w * sh / sw; g.save(); g.translate(x, y); if (o.r) g.rotate(o.r); g.scale((o.fx || 1) * (o.sx || 1), o.sy || 1); if (o.a !== undefined) g.globalAlpha = o.a; g.drawImage(im, (f % a.cols) * sw, Math.floor(f / a.cols) * sh, sw, sh, -w * (o.ax ?? .5), -h * (o.ay ?? .5), w, h); g.restore(); return true; };
const text = (s, x, y, size, fill = '#ffe9b0', st = INK, lw = .2, font = 'SafeInk') => { g.font = `${size}px ${font}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; if (st) { g.strokeStyle = st; g.lineWidth = size * lw; g.strokeText(s, x, y); } g.fillStyle = fill; g.fillText(s, x, y); };
const cover = (n, x, y, w, h, ay = .5) => { const i = IMG[n]; if (!i) return; const k = Math.max(w / i.width, h / i.height); g.drawImage(i, x + (w - i.width * k) / 2, y + (h - i.height * k) * ay, i.width * k, i.height * k); };
function drawPiece(p, x = px(p.x), y = py(p.y), sc = p.sc) {
  const c = G.cell, sq = Math.sin(p.sq * 3.14) * .13, w = c * 1.01 * sc;
  if (p.win !== undefined) spr('win' + p.k, p.win, x, y, c * 1.12 * sc); else spr('pieces', p.k, x, y + w / 2, w, { ay: 1, sx: 1 + sq, sy: 1 - sq, r: p.rot });
}
function draw() {
  g.setTransform(D, 0, 0, D, 0, 0); g.imageSmoothingQuality = 'high'; const sh = shake * shake * G.cell * .13, ox = Math.sin(now / 17) * sh, oy = Math.cos(now / 13) * sh; g.clearRect(0, 0, W, H); g.save(); g.translate(ox, oy);
  drawScene(); const c = G.cell;
  
  g.save(); g.beginPath(); g.rect(G.bx, G.by, G.size, G.size); g.clip(); drawCells();
  for (const p of board) if (p && !p.top) drawPiece(p); for (const p of board) if (p && p.top) drawPiece(p); innerShade();
  for (const b of breaks) spr('break' + b.k, Math.min(2, Math.floor(b.t / .08)), px(b.x), py(b.y), c * 1.3, { r: b.rot, a: b.t > .22 ? Math.max(0, 1 - (b.t - .22) / .1) : 1 });
  if (sel !== null && board[sel]) { g.strokeStyle = GOLD; g.lineWidth = c * .07; rr(px(K.colOf(sel)) - c * .47, py(sel % R) - c * .47, c * .94, c * .94, c * .16); g.stroke(); }
  g.restore(); drawFrame(); for (const p of board) if (p && p.win !== undefined) drawPiece(p);
  if (hint) { const [a, z] = hint.m, u = ((now - hint.t) % 1500) / 1500, e = EZ.io(Math.min(1, u * 1.8)), x = K.colOf(a) + (K.colOf(z) - K.colOf(a)) * e, y = a % R + (z % R - a % R) * e; spr('hand', 0, px(x), py(y), c * 1.05, { r: Math.atan2(a % R - z % R, K.colOf(z) - K.colOf(a)), a: u > .85 ? (1 - u) / .15 : 1 }); }
  if ((resolveMove || first) && !wipe) { const t = (now - askT) / (first ? 2600 : 1300); if (t >= 1) first = false; if (t < 1) { const a = Math.min(1, t * 9, (1 - t) * 6), h = G.size * .2 * (.8 + .2 * Math.min(1, t * 9)), w = h * 4.1, X = G.bx + G.size / 2, Y = G.by + G.size / 2; g.save(); g.globalAlpha = a; plate('u_plate_on', X - w / 2, Y - h / 2, w, h); text(first ? 'SWIPE TO MATCH 3!' : S.bonus && S.bonus.left > 1 ? 'YOUR SWIPE! ' + S.bonus.left + ' LEFT' : 'YOUR LAST SWIPE!', X, Y + h * .01, h * .4, '#fff3c4', INK, .2); g.restore(); } }
  drawDials();
  if (!G.port) drawRac(); else drawWheel(G.bx + G.size * 1.085, G.by + G.size * .56, G.size * .075);
  if (safe) { if (safe.st === 'roof') { g.save(); g.beginPath(); g.rect(-99, -99, W + 200, 99 + G.roof + (safe.pop < 1 ? 0 : 99)); g.clip(); } const jit = safe.st === 'rattle' ? Math.sin(now / 14) * .05 : 0, sq = Math.sin(safe.sq * 3.14) * .13, f = safe.st === 'open' || safe.st === 'exit' ? 1 + Math.min(2, Math.floor(safe.t / .05)) : 0, sink = (1 - safe.pop) * c * 1.15; spr('safe', f, px(safe.x) - c * .02, py(safe.y) + c * .52 + sink, c * 1.6, { ax: .353, ay: .99, r: safe.rot + jit, sx: 1 + sq, sy: 1 - sq }); if (safe.st === 'roof') g.restore(); }
  for (const f of fxs) spr(f.n, Math.min(3, Math.floor(f.t / f.ms * 4)), px(f.x), py(f.y) + (f.n === 'dust' ? c * .5 : 0), c * f.w, { r: f.r, ay: f.n === 'dust' ? .97 : .5 });
  for (const f of flies) { const x = px(f.x), y = py(f.y); if (f.type === 'key') spr('key', 0, x, y, c * f.s, { r: Math.sin(f.t * 5) * .15 }); else if (f.type === 'mult') text(f.v, x, y, c * .8 * f.s, GOLD); else spr('pieces', f.k, x, y, c * .9, { r: f.r }); }
  for (const b of bits) spr('bits', b.k * 4 + b.f, px(b.x), py(b.y), c * b.s * 1.4, { r: b.r, a: Math.min(1, (b.life - b.t) * 5) });
  for (const t of tags) { const u = t.t, s = u < .12 ? EZ.back(u / .12) : 1, a = u > .75 ? Math.max(0, 1 - (u - .75) / .2) : 1; g.globalAlpha = a; g.font = '100px SafeInk'; const sz = c * .42 * t.k, half = g.measureText(t.s).width / 200 * sz + sz * .2, X = Math.max(half, Math.min(W - half, px(t.x))); text(t.s, X, py(t.y) - c * .35 * EZ.out(Math.min(1, u)), sz * s, GOLD, t.c, .26); g.globalAlpha = 1; }
  if (banner) {   
    const B = banner, pop = EZ.back(Math.min(1, B.t / .25)), bw = Math.min(W * .98, G.size * 1.16), X = px(2.5), Y = G.by + G.size * .4; g.globalAlpha = B.o ?? 1; g.save(); g.beginPath(); g.rect(G.bx, G.by, G.size, G.size); g.clip(); g.fillStyle = 'rgba(8,5,2,.55)'; g.fillRect(G.bx, G.by, G.size, G.size);
    if (B.heap && IMG.gold_heap) { const h = G.size * 1.04 * 710 / 1280, u = EZ.out(Math.min(1, B.t / 1.1)); g.drawImage(IMG.gold_heap, G.bx - G.size * .02, G.by + G.size - h * u, G.size * 1.04, h); } g.restore();
    const im = IMG[B.img], ih = im ? bw * im.height / im.width : 0; if (im) g.drawImage(im, X - bw * pop / 2, Y - ih * pop / 2, bw * pop, ih * pop);
    const pw = bw * (im ? .82 : 1.02), pi = IMG.u_window_long, ph = pw * pi.height / pi.width, py0 = Y + (im ? ih * .5 + ph * .42 : 0); g.drawImage(pi, X - pw * pop / 2, py0 - ph * pop / 2, pw * pop, ph * pop); const t = B.sub || money(Math.round((B.v || 0) * 100) / 100); g.font = '100px SafeInk'; const sz = Math.min(ph * .4, pw * .7 / g.measureText(t).width * 100); text(t, X, py0 + ph * .045, sz * pop, GOLD); g.globalAlpha = 1;
  }
  g.restore(); drawWipe();
}
function rr(x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }
function drawScene() {
  const n = (scene ? 'bg_vault_' : 'bg_') + (G.port ? 'port' : 'wide'); cover(n, -8, -8, W + 16, H + 16, G.port ? .1 : .3);
  if (G.port) { const lw = Math.min(W * .36, G.roof * 1.75), l = IMG.logo; if (l && !S.bonus) g.drawImage(l, W * .02, Math.max(4, (G.roof - lw * l.height / l.width) * .4), lw, lw * l.height / l.width); drawPeek(); }
  else { const l = IMG.logo, lw = Math.min(G.bx * .84, H * .44); if (l) g.drawImage(l, (G.bx - G.size * .1 - lw) / 2, H * .025, lw, lw * l.height / l.width); }
}
function drawCells() { g.fillStyle = '#0b0805'; g.fillRect(G.bx, G.by, G.size, G.size); }
function innerShade() { const d = G.cell * .22, sh = (x, y, w, h, a, b, c, e) => { const q = g.createLinearGradient(a, b, c, e); q.addColorStop(0, 'rgba(0,0,0,.6)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(x, y, w, h); }; sh(G.bx, G.by, G.size, d, 0, G.by, 0, G.by + d); sh(G.bx, G.by, d * .6, G.size, G.bx, 0, G.bx + d * .6, 0); }   
function drawFrame() { const i = IMG.frame, F = ART.frame, k = G.size / (F.x1 - F.x0); g.drawImage(i, G.bx - F.x0 * k, G.by - F.y0 * k, F.w * k, F.h * k); }
function drawWheel(x, y, r) { const i = IMG.wheel; if (!i) return; g.save(); g.translate(x, y); g.shadowColor = 'rgba(0,0,0,.7)'; g.shadowBlur = r * .3 * D; g.shadowOffsetY = r * .12 * D; g.rotate(WH.a); g.drawImage(i, -r, -r, 2 * r, 2 * r); g.restore(); }
function drawRac() {
  const L = FILM[roc.an], [n, i] = L[Math.min(L.length - 1, Math.floor(roc.t * RATE[roc.an]))], hx = 81, hy = 261.5, q = Math.min(H * .52 / 400, (W - G.doorR) / 505), foot = G.cy + 24 * G.cw / 1600, br = 1 + .006 * Math.sin(now / 560), x = G.doorR - hx * q, y = foot - 400 * q;
  if (ART.nowheel[n][i] || !IMG['rac_' + n]) drawWheel(x + hx * q, y + hy * q, 68 * q); spr('rac_' + n, i, x, foot, 600 * q, { ax: 0, ay: 1, sy: roc.an === 'idle' ? br : 1 });
}
function drawPeek() {   
  if (pk.y <= 0) return; const w = Math.min(G.cell * 1.75, G.roof * 1.05), u = pk.y, z = u * u * (3 - 2 * u), f = FACES[pk.face], glad = f === 'laugh' || f === 'cheeks' || f === 'grin', sw = Math.sin(now / 520) * .02 + (glad ? Math.sin(now / 75) * .02 : 0) + (f === 'yikes' ? Math.sin(now / 45) * .03 * Math.max(0, 1 - roc.t) : 0), hh = w * 338 / 369;
  g.save(); g.beginPath(); g.rect(0, -9, W, G.roof + 9 + G.cell * .1); g.clip(); const lo = W * .03 + Math.min(W * .36, G.roof * 1.75) + w * .5, hi = W - Math.min(G.cell * 1.15, G.roof * .74) * 1.15 - w * .5; spr('peek', pk.face, Math.max(lo, Math.min(hi, px(pk.x) - G.cell * .5)), G.roof + G.cell * .1 + (1 - z) * hh * 1.05, w, { ay: 1, r: sw, sy: 1 + .012 * Math.sin(now / 390) + (glad ? .025 * Math.abs(Math.sin(now / 110)) : 0) }); g.restore();
}
const plate = (n, x, y, w, h) => { const i = IMG[n]; if (i) g.drawImage(i, x, y, w, h); };
function drawDials() {   
  const m = curMult(), v = (DR.v || 1) * m, k = 1 + .18 * (DR.pop || 0); DR.rot += ((DR.n || 0) * -.7 - DR.rot) * .18;
  if (G.port) {
    const s = Math.min(G.cell * 1.15, G.roof * .74), x = W - s * .62, y = s * .56; spr('dial', 0, x, y, s * k, { r: DR.rot }); const t = 'X' + v; text(t, x, y, s * Math.min(.46, 1.25 / t.length) * k, '#fff3c4', INK, .34);
    if (S.bonus) { const w = Math.min(W * .34, G.roof * 1.7), h = w * 188 / 360; plate('u_window_short', W * .015, 3, w, h); const t2 = S.bonus.left + ' LEFT'; g.font = '100px SafeInk'; text(t2, W * .015 + w * .5, 3 + h * .47, Math.min(h * .27, w * .5 / g.measureText(t2).width * 100), GOLD); } return;
  }
  const w = Math.min(G.cx * .92, G.bx * .8, H * .5), x = (G.cx - w) / 2, y0 = H * .025 + Math.min(G.bx * .84, H * .44) * .465 + H * .02, y1 = H * .985, rows = 6, gap = (y1 - y0) / rows, h = Math.min(gap * .88, w * .2), dial = S.design ? S.design.dial : [], n = (DR.n || 0) - 1, from = Math.max(0, Math.min(dial.length - (rows - 1), n - (rows - 2)));
  const row = (i, on, l, rt) => { const y = y0 + i * gap + (gap * .88 - h) / 2, z = on ? 1 + .05 * (DR.pop || 0) : 1; plate(on ? 'u_plate_on' : 'u_plate', x - w * (z - 1) / 2, y - h * (z - 1) / 2, w * z, h * z); spr('dial', 0, x + h * .62, y + h / 2, h * .72, { r: DR.rot * (on ? 1 : .3) + i }); const f = h * .42; g.textAlign = 'left'; g.font = `${f}px SafeBold`; const lw = g.measureText(l).width, k2 = Math.min(1, (w * .68 - h * 1.15) / lw); text(l, x + h * 1.15 + lw * k2 / 2, y + h * .53, f * k2, '#ffe9b0', INK, .16, 'SafeBold'); const rs = Math.min(h * .56, w * .24 / rt.length * 1.7); text(rt, x + w * .85, y + h * .53, rs, on ? '#fff3c4' : GOLD); };
  if (S.bonus) row(0, false, 'SWIPES LEFT', String(S.bonus.left)); else row(0, false, 'THE DIAL', 'X' + (DR.v || 1));
  for (let i = 0; i < rows - 1; i++) { const j = from + i; if (j < dial.length) row(i + 1, S.busy && n === j && !!DR.lit, 'DROP ' + (j + 1), 'X' + dial[j] * m); }
}
const curMult = () => (S.bonus ? S.bonus.mult : 1);
function drawWipe() { if (!wipe) return; const w = W / 2 * wipe, i = IMG[G.port ? 'vd_closed_port' : 'vd_closed']; if (i) { const k = Math.max(H / i.height, (W / 2) / (i.width / 2)); const iw = i.width / 2, ih = i.height, dw = iw * k, dh = ih * k; g.drawImage(i, 0, 0, iw, ih, w - dw, (H - dh) / 2, dw, dh); g.drawImage(i, iw, 0, iw, ih, W - w, (H - dh) / 2, dw, dh); } }
function frame(t) {
  const raw = Math.min(.05, (t - last) / 1000 || 0); last = t; const dt = raw * (S.turbo ? 1.7 : 1) * (S.rush ? 2.4 : 1) * (+qs.get('slow') || 1); now += dt * 1000;
  for (let i = 0, n = Math.ceil(dt / .009); i < n; i++) { stepBoard(dt / n); if (safe && safe.step) safe.step(dt / n); }
  stepRac(dt); if (safe) { safe.t += dt; safe.sq = Math.max(0, safe.sq - dt * 5); } shake = Math.max(0, shake - dt * 3.2); DR.pop = Math.max(0, (DR.pop || 0) - dt * 4); if (banner) banner.t += dt;
  for (const L of [breaks, tags]) for (let i = L.length - 1; i >= 0; i--) { L[i].t += dt; if (L[i].t > (L === tags ? .95 : .34)) L.splice(i, 1); }
  for (const L of [bits, flies]) for (let i = L.length - 1; i >= 0; i--) { const b = L[i]; b.t += dt; if (b.vx !== undefined) { b.vy -= 26 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.r += b.vr * dt; } if (b.t > b.life) L.splice(i, 1); }
  for (let i = fxs.length - 1; i >= 0; i--) if ((fxs[i].t += dt) > fxs[i].ms) fxs.splice(i, 1);
  if (innerWidth !== W || innerHeight !== H || sharp() !== D) { layout(); film(); hud(); setWin(shown); }
  runJobs(); idleLife(); if (free() && !hint && now - lastMove > (resolveMove ? 7000 : 10000) && board[0]) hint = { m: anyMove(), t: now }; draw(); requestAnimationFrame(frame);
}


let want = null; const menu = m => { initSound(); if (S.bonus || !$('panel').hidden) return; if (S.busy || autoOn) { want = m; if (autoOn) stopAuto(); S.rush = true; sfx('dial', .4, 1.3); return hud(); } want = null; hud(); panel[m](); };
export function hud() {
  put('bal', money(S.balance)); put('bet', money(S.bet * (S.mode === 'BASE' ? 1 : S.meta.modes[S.mode].cost))); $('lBet').textContent = soc(S.mode === 'BASE' ? 'BET' : 'BET X2'); $('autoT').textContent = autoOn ? 'STOP ' + S.auto : 'AUTO'; $('auto').classList.toggle('stop', autoOn);
  $('turbo').classList.toggle('on', S.turbo); $('auto').classList.toggle('on', autoOn); for (const id of ['minus', 'plus']) { $(id).disabled = S.busy || autoOn; $(id).classList.toggle('off', autoOn || !!S.bonus); } for (const id of ['vaultB', 'menuB']) $(id).classList.toggle('off', !!S.bonus); $('vaultB').classList.toggle('want', want === 'modes'); $('vaultB').classList.toggle('lit', S.mode !== 'BASE'); $('vaultT').textContent = S.mode === 'BASE' ? 'BONUS' : 'BOXES ON'; 
}
export const soc = s => (SOCIAL ? s.replace(/\bDEPOSIT\b/g, 'STRONG').replace(/\bBET\b/g, 'PLAY').replace(/\bCASH\b/g, 'COINS').replace(/\bPAYS\b/g, 'WINS').replace(/\bPAY\b/g, 'WIN').replace(/\bBUY\b/g, 'PLAY').replace(/\bCOST\b/g, 'PLAY') : s);
let sndOff = muted; const panel = initPanel({ S, $, money, soc, round, startAuto, hud, sound: t => { if (t) { sndOff = !sndOff; setMuted(sndOff); $('snd').classList.toggle('mute', sndOff); } return sndOff; }, replay: REPLAY });
const bump = d => { const i = Math.max(0, Math.min(S.bets.length - 1, S.bets.indexOf(S.bet) + d)); S.bet = S.bets[i]; sfx('dial', .4, 1 + d * .15); hud(); };
$('minus').onclick = () => bump(-1); $('plus').onclick = () => bump(1); $('turbo').onclick = () => { S.turbo = !S.turbo; hud(); }; $('auto').onclick = () => { initSound(); if (autoOn) stopAuto(); else if (!S.busy) panel.auto(); }; $('snd').classList.toggle('mute', sndOff); $('snd').onclick = () => { initSound(); sndOff = !sndOff; setMuted(sndOff); $('snd').classList.toggle('mute', sndOff); }; $('menuB').onclick = () => menu('rules'); $('vaultB').onclick = () => menu('modes');
const film = () => { if (!G.port) for (const n of Object.keys(ART.img || {})) if (/^rac_/.test(n) && !IMG[n]) loadImg(n); };
addEventListener('resize', () => { layout(); film(); hud(); setWin(shown); });


const wait0 = ms => new Promise(r => setTimeout(r, ms));
async function start() {
  ART = await (await fetch('./a/art.json')).json(); layout(); const names = Object.keys(ART.img); let done = 0; await Promise.all([document.fonts.load('30px SafeInk'), document.fonts.load('30px SafeBold'), ...names.filter(n => !/^rac_/.test(n) || !G.port).map(n => loadImg(n).then(() => { done++; $('lfill').style.width = 100 * done / names.length + '%'; }))]);
  [S.meta, S.design] = await Promise.all(['./meta.json', './design.json'].map(async u => (await fetch(u)).json())); setWin(0);
  let resume = null; if (RGS_ON) { const a = await post('/wallet/authenticate', {}); S.balance = a.balance.amount / API; setCurrency(a.balance.currency); const c = a.config || {}; if (c.betLevels && c.betLevels.length) S.bets = c.betLevels.map(v => v / API); S.bet = c.defaultBetLevel ? c.defaultBetLevel / API : S.bets[0]; if (!S.bets.includes(S.bet)) S.bet = S.bets[0]; S.juris = c.jurisdiction || {}; if (a.round && a.round.active) resume = a.round; }
  if (S.juris.disabledTurbo) $('turbo').hidden = true; if (S.juris.disabledAutoplay) $('auto').hidden = true; if (S.juris.disabledBuyFeature) S.canBuy = false;
  if (TEST && qs.get('mode')) S.mode = qs.get('mode'); hud(); requestAnimationFrame(t => { last = t; requestAnimationFrame(frame); }); await wait0(Math.max(0, 900 - performance.now())); $('load').classList.add('out'); setTimeout(() => $('load').remove(), 500); await dropBoard(); lastMove = now; if (!resume && !REPLAY) { first = true; askT = now; } music('street');
  if (resume) { S.busy = true; S.open = true; S.bet = resume.amount / API; S.mode = S.meta.modes[resume.mode] && S.meta.modes[resume.mode].cost <= 2 ? resume.mode : 'BASE'; hud(); const book = { events: resume.state, payoutMultiplier: Math.round(resume.payoutMultiplier * 100) }; await playBook(book, anyMove()); await finish(book); S.busy = false; hud(); }
  if (REPLAY) { const m = qs.get('mode') || 'BASE', d = await (await fetch(rgsUrl(`/bet/replay/${qs.get('game')}/${qs.get('version')}/${m}/${qs.get('event')}`))).json(); S.bet = +(qs.get('amount') || API) / API; panel.replay(m, d, async () => { S.busy = true; setWin(0); roundTotal = 0; const b = { events: d.state, payoutMultiplier: Math.round(d.payoutMultiplier * 100) }; await playBook(b, anyMove()); setWin(b.payoutMultiplier / 100 * S.bet); S.busy = false; }); }
  window.__ready = true;
}
window.__g = { go: goPress, S, G, board, kinds, round, roc, get total() { return roundTotal; }, get shown() { return shown; } };
start().catch(e => { console.error(e); $('ltxt').style.display = 'block'; $('ltxt').textContent = 'COULD NOT START. PLEASE RELOAD.'; });
