// TAP-TO-CAST game. The player taps CAST; the books hold the whole round and the board plays itself. This file only shows the book.
import { loadFont, sprite, put, PAINTED, pose, loadPainted, loadFlops, nine, fitImg, swimFish } from './draw.js';
import { loadScene, loadMoods, tickScene, drawBackground, drawActors, heroPlay, bite, castLine, loseFish, nibble, floatPos, waterImage } from './scene.js';
import { drawPanel, board, text, rulePages } from './panels.js';
import { frame, ALL_IDS, ANIMS } from './art/frames.js';
import { fish, FISH_IDS, FISH } from './art/fish.js';
import { water } from './art/water.js';
import { banner, TIERS } from './art/banner.js';
import { bar, LAYOUT } from './art/bar.js';
import { INK } from './art/ink.js';
import { initSound, sfx, music, toggleSound, soundOn } from './sound.js';
import { calm, landing, roundPlan } from './cast.js';
import { qs, API, RGS_ON, REPLAY, post, replayRound, money, say, social, setSocial, setCurrency } from './money.js';

const canvas = document.getElementById('c'), ctx = canvas.getContext('2d');
const DESIGN = await (await fetch('./math/design.json')).json();
const COST = { BASE: 1, LIVE_BAIT: 2, BIG_CATCH: 75, BIG_CATCH_CALM: 75, BIG_CATCH_ROUGH: 75, MONSTER_CATCH: 250, MONSTER_CATCH_CALM: 250, MONSTER_CATCH_ROUGH: 250 };
const WILD = 6;

// ---------- layouts ----------
const LAYOUTS = {
  port: { w: 425, h: 812, logo: { x: 202, y: 58, w: 190 }, meter: { x: 22, y: 8, w: 381 }, tray: { x: 18, y: 228, cell: 60 }, angler: { x: 74, y: 236, h: 176 }, seat: { x: 0, y: 598 }, bobber: { x: 186, y: 594, size: 80 }, mute: { x: 404, y: 58, r: 15 },
    bar: { kind: 'port', x: 0, y: 684, s: 1 }, fight: { x: 14, y: 627, w: 397, h: 56, below: true, split: { y: 1, h: 60 } }, banner: { x: 212, y: 444, w: 400 } },
  mini: { w: 400, h: 225, logo: { x: 28, y: 1, w: 130 }, meter: { x: 197, y: 1, w: 197 }, tray: { x: 197, y: 25, cell: 31 }, angler: { x: 34, y: 119, h: 94 }, seat: { x: 44, y: 118 }, zoom: 1.6, bobber: { x: 128, y: 74, size: 46 }, mute: { x: 13, y: 13, r: 10 },
    bar: { kind: 'land', x: 3, y: 118, s: 1 }, fight: { x: 82, y: 2, w: 113, h: 48, compact: true }, banner: { x: 290, y: 120, w: 190 } },
};
// desktop: as tall as the window's shape needs, so the controls always sit on the bottom edge and nothing floats
function wideLayout(h) {
  const cell = Math.min(86, (h - 80 - 36 - 8) / 6.42), tw = cell * 6.4 + 6, th = tw, tx = 1024 - tw - 22, top = Math.max(4, (h - 80 - 36 - th) / 2), foot = top + 36 + th;
  return { w: 1024, h, logo: { x: (tx - 330) / 2, y: Math.max(2, top - 40), w: 330 }, meter: { x: tx + 4, y: top + 4, w: tw - 8 }, tray: { x: tx, y: top + 36, cell },
    angler: { x: 132, y: foot - 40, h: 270 }, seat: { x: 160, y: foot - 42 }, zoom: 1.12, bobber: { x: Math.max(340, tx - 160), y: foot - 176, size: 100 }, mute: { x: 24, y: 24, r: 17 },
    bar: { kind: 'wide', x: 0, y: h - 86, s: 1 }, fight: { x: 14, y: Math.max(8, top), w: tx - 30, h: (tx - 30) * 0.33 }, banner: { x: tx + tw / 2, y: top + 36 + th * 0.55, w: 440 } };
}
let L, S = 1, OX = 0, OY = 0, DPR = 1, PX = 1, VW = 0, VH = 0;
const pad = () => L.tray.cell * 0.2;
const cellXY = (i) => [L.tray.x + pad() + 3 + (i % 6) * L.tray.cell, L.tray.y + pad() + 3 + Math.floor(i / 6) * L.tray.cell];
function resize() {
  DPR = Math.min(2.5, window.devicePixelRatio || 1); VW = canvas.clientWidth; VH = canvas.clientHeight;
  canvas.width = Math.round(VW * DPR); canvas.height = Math.round(VH * DPR);
  const kind = VW / VH < 0.9 ? 'port' : VH < 340 || VW < 620 ? 'mini' : 'wide';
  L = kind === 'wide' ? wideLayout(Math.max(576, 1024 * VH / VW)) : LAYOUTS[kind];
  S = Math.min(VW / L.w, VH / L.h); OX = (VW - L.w * S) / 2; OY = (VH - L.h * S) / 2; PX = Math.min(6, S * DPR);
}
const LBOX = [-12, -16, 124, 130], PBOX = [-34, -34, 168, 168];
// which drawn pose shows at step k of each animation
const at = (seq, u) => seq[Math.max(0, Math.min(seq.length - 1, Math.floor(u * seq.length)))];
const lure = (v, anim, k) => {
  const id = ALL_IDS[v], tin = id === 'bait', u = k / ANIMS[anim];
  const f = anim === 'win' ? Math.min(11, Math.floor(u * 12)) : anim === 'idle' ? at(tin ? [0, 0, 1, 2, 1, 1, 0, 0] : [0, 1, 1, 0, 3, 3, 0, 0], u) : anim === 'land' ? at(tin ? [3, 3, 0, 0, 0, 0] : [10, 10, 11, 0, 0, 0], u) : anim === 'pop' ? at(tin ? [4, 6, 7, 8] : [2, 4, 5, 6, 7], u) : 0;
  return pose(id, f);
};

// ---------- state ----------
const BETS = [0.1, 0.2, 0.4, 0.6, 0.8, 1, 2, 4, 6, 8, 10, 20, 50, 100];
const G = { betI: 5, balance: 1000, win: 0, busy: false, live: false, turbo: false, auto: 0, down: {}, panel: null, fatal: false,
  meter: 0, meterShown: 0, step: 0, full: 22, gold: 0, goldTo: 0, fight: null, chain: 0, chainT: 0, pops: [], drops: [], callout: null, banner: null, nudge: null, shown: 0, replay: null, resume: null };
const bet = () => BETS[G.betI];
const cells = Array.from({ length: 36 }, (_, i) => ({ v: [0, 1, 2, 3, 4, 5][(i * 7 + Math.floor(i / 6) * 5) % 6], anim: 'rest', t: 0, dx: 0, dy: 0, idle: 2 + Math.random() * 9, hidden: false }));
calm(cells.map((c) => c.v)).forEach((v, i) => { cells[i].v = v; });
const setAnim = (c, anim) => { c.anim = anim; c.t = 0; };
let stirT = 3;
const FPS = { idle: 8, win: 17, pop: 26, land: 18 };

// ---------- tweens ----------
const tweens = new Set();
const speed = () => (G.turbo ? 2.2 : 1);
const tween = (ms, fn = () => {}) => new Promise((res) => tweens.add({ t: 0, d: ms / 1000 / speed(), fn, res }));
const wait = (ms) => tween(ms);
const easeIn = (u) => u * u, easeOut = (u) => 1 - (1 - u) * (1 - u);

// ---------- the cast ----------
// Tap CAST and the line goes out. The lake takes the book's board: what was there splashes out and the new lures drop in, column by column,
// already in place. Nothing on the board can be touched, moved or changed.
const values = () => cells.map((c) => c.v);
async function castBoard(vals) {
  const ch = cells.map((_, i) => i).filter((i) => cells[i].v !== vals[i]);
  cells.forEach((c) => { c.hidden = false; c.dx = c.dy = 0; });
  if (ch.length) {
    sfx('splash', { vol: 0.35, rate: 1.4 });
    for (const i of ch) setAnim(cells[i], 'pop');
    await wait(ANIMS.pop / FPS.pop * 1000);
  }
  const drops = ch.map((i) => ({ c: cells[i], i, h: 7 + (5 - Math.floor(i / 6)) * 0.5 + (i % 6) * 0.35 }));
  drops.forEach((d) => { d.c.v = vals[d.i]; d.c.hidden = false; });
  drops.forEach((d) => { d.c.dy = -d.h; setAnim(d.c, 'rest'); });
  const max = Math.max(1, ...drops.map((d) => d.h));
  if (drops.length) await tween(300 + 40 * max, (u) => drops.forEach((d) => { const q = Math.min(1, u / Math.sqrt(d.h / max)); d.c.dy = -d.h * (1 - easeIn(q)); if (q >= 1 && !d.landed) { d.landed = true; setAnim(d.c, 'land'); sfx('land', { gap: 0.13, vol: 0.7 }); } }));
  drops.forEach((d) => { d.c.dy = 0; });
  await wait(180);
}
// after the cast the book's board is on the lake; no line shows until the waves play it
const restBoard = async () => { const v = calm(values()); if (v.some((x, i) => x !== cells[i].v)) await castBoard(v); };
async function runWave(w, money1) {
  G.chain = w.n; G.chainT = 0;
  const set = new Set(w.runs.flatMap((r) => r.cells));
  // each line in turn: it jumps in its win animation with its own amount
  for (const r of w.runs) {
    for (const i of r.cells) setAnim(cells[i], 'win');
    const xs = r.cells.map((i) => cellXY(i)[0]), ys = r.cells.map((i) => cellXY(i)[1]), c = L.tray.cell;
    const o = { x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs) + c, h: Math.max(...ys) - Math.min(...ys) + c };
    sfx('chain', { rate: 1 + 0.08 * Math.min(6, w.n - 1 + w.runs.indexOf(r)), vol: r.pay ? 0.9 : 0.4 });
    G.pops.push({ x: o.x + o.w / 2, y: o.y + o.h / 2, s: r.pay ? money(r.pay / 10 * bet()) : 'NO WIN', t: 0, size: c * (r.pay ? 0.42 : 0.26), fill: r.pay ? '#f2c14e' : '#c6b391' });
    await wait(w.runs.length > 1 ? 210 : 100);
  }
  if (w.n >= 2 || w.pay > 0) bite(w.pay > 0 ? 1 : 0.6, w.pay > 0 ? 'react' : 'wow'); else nibble();
  await wait(w.pay > 0 ? 640 : 430);
  G.win += w.pay / 10 * money1; G.shownTenths += w.pay;
  sfx(w.n % 2 ? 'pop' : 'pop_b', { rate: 1 + 0.04 * Math.min(8, w.n) });
  for (const i of set) setAnim(cells[i], 'pop');
  if (w.pieces !== undefined) { G.meter = w.pieces; if (w.step > G.step) G.callout = { s: `LINE TENSION ×${DESIGN.tensionMult[w.step]}`, t: 0, d: 1 }; G.step = w.step; }
  if (w.dist !== undefined && G.fight) pull(w.dist);
  await wait(300);
  // fall: survivors drop, then the recorded new pieces come in from above (lowest first)
  const moves = [];
  for (let col = 0; col < 6; col++) {
    const keep = []; for (let row = 5; row >= 0; row--) if (!set.has(row * 6 + col)) keep.push({ v: cells[row * 6 + col].v, from: row });
    const fill = w.fills[col];
    for (let row = 5, k = 0; row >= 0; row--, k++) {
      const c = cells[row * 6 + col], src = k < keep.length ? keep[k] : { v: fill[k - keep.length], from: -1 - (k - keep.length) };
      c.v = src.v; c.hidden = false; const h = row - src.from; c.dy = -h; if (h) { setAnim(c, 'rest'); moves.push({ c, h, col }); }
    }
  }
  const max = Math.max(1, ...moves.map((m) => m.h));
  await tween(150 + 55 * max, (u) => moves.forEach((m) => { const d = Math.min(1, u / Math.sqrt(m.h / max)); m.c.dy = -m.h * (1 - easeIn(d)); if (d >= 1 && !m.landed) { m.landed = true; setAnim(m.c, 'land'); sfx('land', { gap: 0.13, vol: 0.7 }); } }));
  moves.forEach((m) => { m.c.dy = 0; });
  await wait(160);
}

// ---------- the fish fight ----------
const speciesFor = (fsName, x) => FISH_IDS[Math.max(0, DESIGN.fs[fsName].fish.findIndex((f) => f[2] === x))];
function pull(dist) { const F = G.fight; if (dist > F.dist) { F.dist = dist; F.jumpT = 0; bite(1, 'pull'); sfx('reel', { vol: 0.8 }); sfx('splash', { delay: 0.3 }); } }
async function bonusStart(ev, mode, events) {
  const fsName = DESIGN.modes[mode].fs, FS = DESIGN.fs[fsName], sp = speciesFor(fsName, ev.x);
  const top = FS.fish[FS.fish.length - 1][2], worth = Math.round(ev.x * 10 * (ev.x === top ? 1 : FS.kc)) / 10;
  await loadMoods(); heroPlay('strike'); bite(); sfx('bite'); music(true); G.callout = { s: 'FISH ON!', t: 0, d: 1.5, big: true }; G.goldTo = 1;
  await wait(1100);
  G.fight = { need: ev.need, dist: 0, shown: 0, left: ev.casts, ladder: FS.ladder, species: sp, worth: worth * bet(), jumpT: 9, t: 0, end: null, endT: 0, enter: 0, total: 0 };
    await tween(450, (u) => { G.fight.enter = easeOut(u); });
  await wait(650);
}
const fishSprite = (id, a, k) => sprite(`f${id}${a}${k}@${PX.toFixed(2)}`, () => fish(id, a, k, 200), [-30, -40, 260, 200], Math.min(2.2, L.fight.w / 397 * PX));
async function bonusCast(ev) {
  const F = G.fight; F.left--;
  // each reel-in is a cast of its own; it plays after a short pause (a tap on CAST casts at once)
  if (!G.auto && !G.turbo && !G.replay) await new Promise((res) => { G.nudge = res; tween(1400).then(() => res()); }); else await wait(420);
  G.nudge = null;
  castLine(); sfx('reel', { vol: 0.35, rate: 1.5 });
  await castBoard(landing(ev.board, ev.pair));
  for (const w of ev.waves) await runWave(w, bet());
  G.chain = 0;
  await wait(200);
}
async function bonusCatch(ev) {
  const F = G.fight; F.end = ev.landed ? 'landed' : 'lost'; F.endT = 0;
  if (!ev.landed) { G.fightLost = true; loseFish(); sfx('splash', { rate: 0.8 }); sfx('lost', { delay: 0.3 }); await wait(3300); return; }
  // landed: he celebrates where he sits, on top of the reels, and a plain sign under him counts the catch up
  const pay = ev.pay / 10 * bet(); F.got = pay; G.landed = F.species; bite(2, 'party'); sfx('reel'); sfx('splash', { delay: 0.2 }); sfx('laugh', { delay: 0.9 });
  await wait(700);
  sfx('bigwin'); await sign({ plain: true, fill: '#ffd35a', name: 'LANDED!', sub: FISH[F.species].name }, pay, 2000, 3200);
  G.win += pay; G.shownTenths += ev.pay;
}
async function sign(extra, amount, count, hold) {
  G.banner = { t: 0, amount, shown: 0, skip: false, ...extra };
  // a tap moves it on
  await new Promise((res) => { G.banner.skip = res; tween(count, (u) => { G.banner && (G.banner.shown = u >= 1 ? amount : Math.floor(amount * easeOut(u) * 100) / 100); }).then(() => tween(hold)).then(res); });
  G.banner = null;
}
async function bonusEnd(ev, mode) { await wait(200); const total = ev.pay / 10 * bet(), fish = G.fight.end === 'landed' ? G.fight.got : 0;
  G.callout = { s: ev.pay ? `${mode.startsWith('MONSTER') ? 'MONSTER' : 'BIG'} CATCH TOTAL ${money(total)}` : 'NOTHING THIS TIME', sub: fish && total - fish > 0.001 ? `FISH ${money(fish)}  +  LINES ${money(total - fish)}` : ev.pay && !fish ? 'FROM THE LINES' : '', t: 0, d: 2.4 }; await wait(2300); await tween(350, (u) => { G.fight.enter = 1 - easeIn(u); }); G.fight = null; G.goldTo = 0; music(false); }

async function tierShow(x, amount) {
  const lost = G.fightLost; G.fightLost = false;
  const fish = G.landed; G.landed = null;   // the sign shows the fish he just landed, not the tier's own
  let tier = -1; TIERS.forEach((t, i) => { if (x >= t.at) tier = i; });
  if (tier < 0 || (lost && tier < 2)) return;   // his fish just got away: no keeper sign, no party over a small line win
  bite(2, 'big'); sfx('bigwin'); sfx('laugh', { delay: 1.6 });
  await sign({ tier, fish, name: TIERS[tier].name }, amount, 1100, G.auto ? 900 : 2200);
}

// ---------- a round ----------
const libs = {};
async function demoBook(mode) {
  if (!libs[mode]) { const j = await (await fetch(`./math/${mode}.json`)).json(); j.tw = BigInt(j.totalWeight); libs[mode] = j; }
  const Lb = libs[mode], force = qs.get('force');
  if (force) { const has = (b, f) => b.events.some(f);
    const pick = force.startsWith('id:') ? Lb.books.find((b) => String(b.id) === force.slice(3)) : force === 'bonus' ? Lb.books.find((b) => has(b, (e) => e.type === 'bonus')) : force === 'landed' ? Lb.books.find((b) => has(b, (e) => e.type === 'catch' && e.landed))
      : force === 'big' ? Lb.books.find((b) => b.payoutMultiplier >= 1000) : force === 'top' ? Lb.books.reduce((a, b) => (b.payoutMultiplier > a.payoutMultiplier ? b : a)) : null;
    if (pick) return pick; }
  const r = BigInt(Math.floor(Math.random() * 2 ** 52)) * Lb.tw / (2n ** 52n); let acc = 0n; for (const b of Lb.books) { acc += BigInt(b.weight); if (acc > r) return b; } return Lb.books[Lb.books.length - 1];
}
const roundMode = () => (G.live ? 'LIVE_BAIT' : 'BASE');
const fail = (title, body, close = true) => { G.panel = { kind: 'error', title, body, close }; };
async function playRound(buy) {
  if (G.busy || G.fatal || (REPLAY && !G.replay)) return;
  const res = G.resume, mode = G.replay ? G.replay.mode : res ? res.mode : buy || roundMode(), cost = bet() * COST[mode];
  if (!res && !G.replay && cost > G.balance + 1e-9) { G.auto = 0; return fail('BALANCE TOO LOW', 'Lower the bet or choose another mode.'); }
  G.busy = true; G.panel = null; G.win = 0; G.pops = []; G.chain = 0; G.fightLost = false;
  let events, mult;
  try {
    if (G.replay) { events = G.replay.state; mult = G.replay.payoutMultiplier; }
    else if (res) { events = res.state; mult = res.payoutMultiplier; G.resume = null; }
    else if (RGS_ON) { const d = await post('/wallet/play', { amount: Math.round(bet() * API), mode }); G.balance = d.balance.amount / API; events = d.round.state; mult = d.round.payoutMultiplier; }
    else { G.balance -= cost; const b = await demoBook(mode); events = b.events; mult = b.payoutMultiplier / 100; }
  } catch (e) { G.busy = false; G.auto = 0; return fail(e.code === 'ERR_IPB' ? 'BALANCE TOO LOW' : 'CONNECTION PROBLEM', e.code === 'ERR_IPB' ? 'Lower the bet or choose another mode.' : 'Please check your connection and try again.'); }
  // the runtime check: the book is checked against what will be shown before the first cast, and what was shown against the book's payout at the end
  const plan = roundPlan(events); G.shownTenths = 0; G.check = null; if (!plan.ok) console.error('cast check: the round does not add up', plan.errors.slice(0, 3));
  G.meter = 0; G.step = 0; G.full = DESIGN.spin[mode === 'LIVE_BAIT' ? 'LIVE' : 'BASE'].full;
  events = events.slice();
  for (let n = 0; n < events.length; n++) {
    const ev = events[n];
    if (ev.type === 'board') {
      // the cast: the line goes out and the lake takes the book's board. (The book's pair is already settled in it; nothing is changed on screen.)
      const sw = events[n + 1]; castLine(); sfx('reel', { vol: 0.35, rate: 1.5 });
      await castBoard(landing(ev.cells, [sw.a, sw.z])); n++; }
    else if (ev.type === 'wave') await runWave(ev, bet());
    else if (ev.type === 'bonus') { G.chain = 0; await bonusStart(ev, mode, events); }
    else if (ev.type === 'bcast') await bonusCast(ev);
    else if (ev.type === 'catch') await bonusCatch(ev);
    else if (ev.type === 'bonusEnd') await bonusEnd(ev, mode);
    else if (ev.type === 'end') { G.chain = 0; G.check = { shown: G.shownTenths, paid: ev.win, rgs: mult, ok: plan.ok && (ev.maxWin ? G.shownTenths >= ev.win : G.shownTenths === ev.win) && Math.abs(ev.win / 10 - mult) < 1e-9 }; if (!G.check.ok) console.error('cast check: paid total differs from the book', G.check); G.win = ev.win / 10 * bet(); if (ev.maxWin) G.callout = { s: 'MAX WIN!', t: 0, d: 1.8, big: true }; if (ev.win > 0 && ev.win / 10 < TIERS[0].at) sfx('win', { vol: 0.8 }); await tierShow(ev.win / 10, G.win); }
  }
  if (RGS_ON && !G.replay && mult > 0) {
    let ok = false; for (let k = 0; k < 2 && !ok; k++) { try { const d = await post('/wallet/end-round'); G.balance = d.balance.amount / API; ok = true; } catch (e) { await wait(1000); } }
    if (!ok) { G.busy = false; G.auto = 0; G.fatal = true; return fail('CONNECTION PROBLEM', 'Your round is saved. Reload the game to finish it.', false); }
  } else if (!RGS_ON && !G.replay) G.balance += G.win;
  await restBoard();
  G.busy = false;
  if (G.replay) { replayPanel(true); return; }
  if (G.auto > 0 && --G.auto > 0) { await wait(350); if (G.auto > 0) playRound(); }
}
function replayPanel(done) {
  const r = G.replay, cm = COST[r.mode] || 1, amt = bet();
  G.panel = { kind: 'replay', done, rows: [['MODE', r.mode.replace(/_/g, ' ')], ['BASE BET', money(amt)], ['COST MULTIPLIER', `${cm}x`], ['TOTAL BET COST', money(amt * cm)], ['PAYOUT MULTIPLIER', `${r.payoutMultiplier}x`], ['TOTAL WIN', money(amt * r.payoutMultiplier)]] };
}

// ---------- input ----------
let hits = [], downAt = null;
const toDesign = (e) => { const r = canvas.getBoundingClientRect(); return [(e.clientX - r.left - OX) / S, (e.clientY - r.top - OY) / S]; };
const inside = (p, r) => p[0] >= r.x && p[0] <= r.x + r.w && p[1] >= r.y && p[1] <= r.y + r.h;
function barHit(p) {
  const B = LAYOUT[L.bar.kind], x = (p[0] - L.bar.x) / L.bar.s, y = (p[1] - L.bar.y) / L.bar.s;
  for (const [id, r] of [['minus', B.minus], ['plus', B.plus], ...Object.entries(B.buttons)]) { const g = id === 'minus' || id === 'plus' ? 7 : 1; if (x >= r[0] - g && x <= r[0] + r[2] + g && y >= r[1] - g && y <= r[1] + r[3] + g) return id; }
  return null;
}
// CAST: starts a round; while a fish is on the line it casts the next reel-in at once. A tap while a sign is up moves the sign on.
function cast() { if (G.banner) return G.banner.skip && G.banner.skip(); if (G.busy) { if (G.nudge) { G.nudge(); G.nudge = null; } return; } if (G.panel) return; G.auto = 0; playRound(); }
function press(id) {
  if (id === 'cast') return cast();
  sfx('click');
  if (id === 'turbo') { G.turbo = !G.turbo; return; }
  if (id === 'auto') { if (G.auto > 0) { G.auto = 0; return; } if (!G.busy && !REPLAY) G.panel = { kind: 'auto' }; return; }
  if (G.busy || REPLAY) return;
  if (id === 'menu') G.panel = { kind: 'info', page: 0 };
  else if (id === 'bonus') G.panel = { kind: 'modes' };
  else if (id === 'minus' && !G.resume) G.betI = Math.max(0, G.betI - 1);
  else if (id === 'plus' && !G.resume) G.betI = Math.min(BETS.length - 1, G.betI + 1);
}
function panelAction(id) {
  const P = G.panel; sfx('click');
  if (id === 'close') G.panel = null;
  else if (id === 'back') G.panel = { kind: 'modes' };
  else if (id.startsWith('page:')) P.page = (P.page + +id.slice(5) + pages.length) % pages.length;
  else if (id === 'mode:LIVE_BAIT') G.live = !G.live;
  else if (id.startsWith('water:')) P.water = id.slice(6);
  else if (id.startsWith('mode:')) G.panel = { kind: 'confirm', mode: id.slice(5), water: 'STANDARD' };
  else if (id.startsWith('go:')) { G.panel = null; playRound(id.slice(3)); }
  else if (id.startsWith('auto:')) { G.panel = null; G.auto = +id.slice(5); playRound(); }
  else if (id === 'replay') { G.panel = null; playRound(); }
}
canvas.addEventListener('pointerdown', (e) => {
  const p = toDesign(e); downAt = p; canvas.setPointerCapture(e.pointerId);
  if (G.panel) return;
  const id = barHit(p); if (id) G.down = { [id]: 'down' };
});
canvas.addEventListener('pointerup', (e) => {
  const p = toDesign(e), from = downAt; downAt = null; G.down = {};
  if (!from) return;
  if (G.panel) { const h = hits.find((r) => inside(from, r) && inside(p, r)); if (h) panelAction(h.id); return; }
  if (Math.hypot(p[0] - L.mute.x, p[1] - L.mute.y) < L.mute.r * 1.5) { toggleSound(); sfx('click'); return; }
  if (G.banner) { if (G.banner.skip) G.banner.skip(); return; }
  const id = barHit(p); if (id && barHit(from) === id) return press(id);
});
canvas.addEventListener('pointercancel', () => { downAt = null; G.down = {}; });
window.addEventListener('keydown', (e) => { if (e.code === 'Space') { e.preventDefault(); if (e.repeat) return; if (G.panel) return; press('cast'); } });

// ---------- drawing ----------
const roundRect = (x, y, w, h, r) => { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); };
function drawTray() {
  const { x, y, cell } = L.tray, p = pad(), size = cell * 6 + p * 2 + 6, f = p + cell * 0.12;
  nine(ctx, 'tray', x - cell * 0.12, y - cell * 0.12, size + cell * 0.24, size + cell * 0.24, 150, f * 1.75);
  for (let i = 0; i < 36; i++) { const [cx, cy] = cellXY(i); ctx.fillStyle = (i % 6 + Math.floor(i / 6)) % 2 ? 'rgba(150,120,90,.13)' : 'rgba(150,120,90,.22)'; roundRect(cx + 1, cy + 1, cell - 2, cell - 2, cell * 0.14); ctx.fill(); }
}
function drawPieces() {
  const { cell } = L.tray, u = cell / 108, p = pad();
  ctx.save(); ctx.beginPath(); ctx.rect(L.tray.x + p, L.tray.y + p - cell * 0.12, cell * 6 + 6, cell * 6 + 6 + cell * 0.12); ctx.clip();
  const late = [];
  cells.forEach((c, i) => {
    if (c.hidden) return;
    let [x, y] = cellXY(i); x += c.dx * cell; y += c.dy * cell;
    let anim = c.anim, k = anim === 'rest' ? 0 : Math.floor(c.t * FPS[anim]), rock = 0;
    if (anim !== 'rest' && anim !== 'pop' && k >= ANIMS[anim]) { if (anim === 'win') k = ANIMS.win - 1; else { setAnim(c, 'rest'); anim = 'rest'; k = 0; } }
    if (anim === 'pop') { if (k >= ANIMS.pop) return; const q = Math.min(1, c.t * FPS.pop / ANIMS.pop), v = c.v; late.push(() => {
      const g = (1 + Math.sin(q * Math.PI) * 0.25) * (q < 0.55 ? 1 : 1 - (q - 0.55) / 0.45), mx = x + cell / 2, my = y + cell / 2;
      if (g > 0.02) put(ctx, lure(v, 'pop', k), mx - 50 * u * g, my - 48 * u * g, u * g);
      ctx.fillStyle = '#d9f0fb'; ctx.strokeStyle = '#173a55'; ctx.lineWidth = cell * 0.022;
      for (let j = 0; j < 7; j++) { const a = j * 0.9 + i, r = cell * (0.16 + q * 0.5), s2 = cell * 0.075 * (1 - q); if (s2 < 0.5) continue; ctx.beginPath(); ctx.ellipse(mx + Math.cos(a) * r, my + Math.sin(a) * r + q * q * cell * 0.3, s2 * 0.7, s2, a + 1.57, 0, 7); ctx.fill(); ctx.stroke(); } }); return; }
    let s = lure(c.v, anim, k); if (!s.c) s = lure(c.v, 'rest', 0);
    if (anim === 'win') { const q = Math.min(1, c.t * FPS.win / ANIMS.win); late.push(() => {
      const air = Math.max(0, Math.min(1, (q - 0.14) / 0.66)), up = Math.sin(air * Math.PI), crouch = q < 0.14 ? Math.sin(q / 0.14 * Math.PI) : q > 0.8 ? Math.sin((q - 0.8) / 0.2 * Math.PI) : 0;
      const g = 1.04 + up * 0.22, sx = g * (1 + crouch * 0.12), sy = g * (1 - crouch * 0.14), mx = x + cell / 2, base = y + cell * 0.9 - up * cell * 0.34;
      ctx.save(); ctx.translate(mx, base); ctx.scale(sx, sy); put(ctx, s, -50 * u, -cell * 0.4 - 48 * u, u); ctx.restore(); }); return; }
    if (rock) { ctx.save(); ctx.translate(x + cell / 2, y + cell / 2); ctx.rotate(rock); put(ctx, s, -cell / 2 + 4 * u, -cell / 2 + 6 * u, u); ctx.restore(); }
    else put(ctx, s, x + 4 * u, y + 6 * u, u);
  });
  ctx.restore();
  for (const f of late) f();
}
function drawMeter() {
  const m = L.meter, x = m.x, y = m.y, w = m.w, max = DESIGN.tensionAt[3];
  board(ctx, x, y - 3, w, 30, 'dark', PX);
  const lw = w * 0.32, x0 = x + lw, span = w - lw - w * 0.15;
  text(ctx, 'LINE TENSION', x + 28, y + 17, 12, '#f3e7cf', { align: 'left', max: lw - 24 });
  ctx.fillStyle = '#e2ad3c'; const f = Math.min(1, G.meterShown / max); if (f > 0.005) { roundRect(x0, y + 6, span * f, 12, 5); ctx.fill(); }
  ctx.strokeStyle = '#0f0b08'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
  for (const t of DESIGN.tensionAt.slice(0, 3)) { ctx.beginPath(); ctx.moveTo(x0 + span * t / max, y + 5); ctx.lineTo(x0 + span * t / max, y + 19); ctx.stroke(); }
  if (!G.fight) { const fx = x0 + span * G.full / max; swimFish(ctx, 'perch', fx, y + 12, 46, time, 0.8); }
  const mult = G.fight ? G.fight.ladder[Math.min(10, Math.floor(G.fight.dist * 10 / G.fight.need))] : DESIGN.tensionMult[G.step];
  text(ctx, `×${mult}`, x + w - 26, y + 18, 17, '#f2c14e', { align: 'right' });
}
function drawFight() {
  const F = G.fight; if (!F) return;
  // landed: the board opens up so there is room to show the fish in the net
  const r = L.fight, k = r.w / 397, grow = F.end === 'landed' ? (r.below ? 74 : 20) * k * easeOut(Math.min(1, F.endT / 0.3)) : 0;
  const y0 = r.below ? r.y - grow + (1 - F.enter) * (L.h - r.y + grow + 60) : r.y - (1 - F.enter) * (r.h + r.y + grow + 20);
  board(ctx, r.x, y0, r.w, r.h + grow, 'slate', PX, true);
  // on a phone the numbers have their own board at the top, so nothing covers the reels
  const ny = r.split ? r.split.y - (1 - F.enter) * (r.split.y + r.split.h + 20) : y0;
  if (r.split) board(ctx, r.x, ny, r.w, r.split.h, 'slate', PX, true);
  if (r.compact) {   // the small popout: just what matters, large enough to read
    const m = F.ladder[Math.min(10, Math.floor(F.dist * 10 / F.need))], mid = r.x + r.w / 2;
    if (F.end) text(ctx, F.end === 'landed' ? 'LANDED!' : 'GOT AWAY', mid, y0 + 31, 19, F.end === 'landed' ? '#f2c14e' : '#f3e7cf', { max: r.w - 34, out: 3 });
    else { text(ctx, `${Math.max(0, F.need - F.dist)} TO THE NET`, mid, y0 + 21, 13, '#f3e7cf', { max: r.w - 34 }); text(ctx, `CASTS ${F.left}  ×${m}`, mid, y0 + 38, 12, '#f2c14e', { max: r.w - 34 }); }
    return;
  }
  // numbers sit in their own band; the lake strip underneath belongs to the fish, so nothing is printed over anything
  const mult = F.ladder[Math.min(10, Math.floor(F.dist * 10 / F.need))];
  if (F.end === 'landed') { if (r.split) text(ctx, 'LANDED!', r.x + r.w / 2, ny + (r.split ? 40 : 32) * k, (r.split ? 24 : 26) * k, '#f2c14e', { out: 5 * k }); }
  else if (F.end) { const t = Math.min(1, F.endT * 4); text(ctx, 'IT GOT AWAY', r.x + r.w / 2, ny + (r.split ? 40 : 36) * k, (r.split ? 24 : 32) * k * (0.7 + 0.3 * t + 0.1 * Math.sin(t * Math.PI)), '#f3e7cf', { out: 5 * k }); }
  else {
    // the frame is about 9 units thick: the words sit inside it with a clear gap all round
    const cw = (r.w - 52 * k) / 4;
    [['CASTS LEFT', F.left, '#fbf1da'], ['TO THE NET', Math.max(0, F.need - F.dist), '#fbf1da'], ['LINE BOOST', `×${mult}`, '#ffd35a'], [`${FISH[F.species].name} WORTH`, money(F.worth), '#ffd35a']].forEach(([label, v, col], i) => {
      const cx = r.x + 26 * k + cw * (i + 0.5);
      text(ctx, label, cx, ny + 24 * k, 10.5 * k, '#e9dcb8', { max: cw - 8 * k, out: 2.2 * k });
      text(ctx, `${v}`, cx, ny + 47 * k, 20 * k, col, { max: cw - 8 * k, out: 3.6 * k });
    });
  }
  const head = r.split ? 6 : F.end === 'landed' ? 10 : 60, wx = r.x + 11 * k, wy = y0 + head * k, ww = r.w - 22 * k, wh = r.h - (head + (r.split ? 6 : 8)) * k + grow;
  const x0 = r.x + 62 * k, x1 = r.x + r.w - 66 * k, ly = wy + wh * 0.6;
  ctx.save(); roundRect(wx, wy, ww, wh, 11 * k); ctx.clip();
  { const im = PAINTED.under; ctx.drawImage(im, 0, 0, im.width, im.height, wx - 6 * k + Math.sin(F.t * 0.8) * 5 * k, wy, ww + 12 * k, wh); }
  if (F.end === 'landed') { drawCatch(F, k, wx, wy, ww, wh, r.x + 12 * k, r.x + (r.w - 24 * k) * 0.14); ctx.restore(); ctx.strokeStyle = INK; ctx.lineWidth = 3 * k; roundRect(wx, wy, ww, wh, 11 * k); ctx.stroke(); return; }
  const taut = F.jumpT < 0.7 ? Math.sin(F.t * 50) * 2.2 * k : 0, fishX = x1 - (x1 - x0) * Math.min(1, F.shown / F.need);
  ctx.lineCap = 'round';
  for (const [col, lw, d] of [[INK, 4.6, 0], ['#f6ead0', 2.2, 0], ['rgba(150,110,60,.9)', 1, 0.8]]) { ctx.strokeStyle = col; ctx.lineWidth = lw * k; ctx.beginPath(); ctx.moveTo(r.x + 40 * k, ly + d * k); ctx.quadraticCurveTo((x0 + fishX) / 2, ly + 5 * k + taut + d * k, fishX, ly + d * k); if (lw > 4 || d === 0) ctx.quadraticCurveTo((fishX + x1) / 2, ly + 3 * k, x1, ly + d * k); ctx.stroke(); }
  for (let i = 0; i <= F.need; i++) { const x = x0 + (x1 - x0) * i / F.need, ahead = i < F.need - F.dist, d = (ahead ? 9 : 11) * k; ctx.drawImage(ahead ? PAINTED.bead_off : PAINTED.bead, x - d / 2, ly - d / 2 + Math.sin(F.t * 3 + i) * 0.8 * k, d, d * PAINTED.bead.height / PAINTED.bead.width); }
  { const im = PAINTED.net, nh = wh * 0.95, nw = nh * im.width / im.height, dip = Math.sin(F.t * 2) * 1.5 * k;
    ctx.drawImage(im, r.x + 12 * k, ly - nh * 0.62 - dip, nw, nh); }
  const jump = F.jumpT < 0.7, size = wh * (1.4 + FISH_IDS.indexOf(F.species) * 0.08);
  let cx = fishX, cy = wy + wh * 0.5 + Math.sin(F.t * 3) * 2 * k - (jump ? Math.sin(F.jumpT / 0.7 * Math.PI) * 6 * k : 0);
  if (F.end === 'lost') cx += F.endT * F.endT * 260 * k;
  swimFish(ctx, F.species, cx, cy, size, F.t * (jump ? 1.8 : 1), jump ? 2 : 1, jump ? Math.sin(F.jumpT / 0.7 * Math.PI * 2) * 0.16 : 0);
  if (jump && F.jumpT > 0.3) { const q = Math.min(9, Math.floor((F.jumpT - 0.3) * 24)); put(ctx, sprite(`fsplash${q}@${PX.toFixed(2)}`, () => water('splash', q, 100), [-30, -30, 160, 160], 0.7 * PX), cx - size * 0.2, wy - 6 * k, 0.45 * k); }
  ctx.restore(); ctx.strokeStyle = INK; ctx.lineWidth = 3 * k; roundRect(wx, wy, ww, wh, 11 * k); ctx.stroke();
}
// the landing: the net swings in, the fish leaps off the line into it, then it is a painted fish-in-net that kicks and flops
function drawCatch(F, k, wx, wy, ww, wh, restX, fromX) {
  const t = F.endT, a = easeOut(Math.min(1, t / 0.35)), b = Math.min(1, Math.max(0, t - 0.12) / 0.42);
  const M = PAINTED.flopMeta, A = PAINTED.flop && PAINTED.flop[F.species];
  const fh = wh * 0.98, fw = fh * (M ? M.w / M.h : 1.25), px = wx + (ww - fw) / 2, py = wy + (wh - fh) / 2;
  // the middle of the hoop, the same spot in the empty net and in the full one
  const hx = px + fw * 0.66, hy = py + fh * 0.33;
  const since = t - 0.54;
  // after he lands the fish thrashes in the net: drawn frames from a produced video, played on a loop (net locked, fish and splashes moving)
  const frame = M ? Math.floor(Math.max(0, since) * M.fps) % M.n : 0;
  if (b < 1 || !A) {
    const im = PAINTED.net, small = 41 * k * 0.95, nh = small + (fh * 0.82 - small) * a, nw = nh * im.width / im.height;
    const nx = restX + (hx - nw * 0.67 - restX) * a, ny = hy - nh * 0.32;
    ctx.drawImage(im, nx, ny, nw, nh);
    const sx = fromX + (hx - fromX) * b, sy = wy + wh * 0.55 + (hy - wy - wh * 0.55) * b - Math.sin(b * Math.PI) * wh * 0.5;
    swimFish(ctx, F.species, sx, sy, fw * 0.66, F.t * 2.2, 2, -Math.sin(b * Math.PI) * 0.5 - 0.2 * b);
  } else {
    ctx.drawImage(A, (frame % M.cols) * M.w, Math.floor(frame / M.cols) * M.h, M.w, M.h, px, py, fw, fh);
  }
}
function drawBar() {
  const b = L.bar, B = LAYOUT[b.kind], u = b.s, f = B.fs, st = {};
  if (G.busy) Object.assign(st, { menu: 'off', bonus: 'off', minus: 'off', plus: 'off' });
  if (G.busy && !G.nudge || G.panel || REPLAY && !G.replay) st.cast = 'off';
  Object.assign(st, G.down);
  if (G.turbo) st.turbo = 'down';
  if (G.auto > 0) st.auto = 'down';
  const R = ([x, y, w, h]) => [b.x + x * u, b.y + y * u, w * u, h * u];
  if (b.kind !== 'wide') nine(ctx, 'plank', b.x - 3 * u, b.y - 2 * u, (B.w + 6) * u, (B.h + 6) * u, 105, 36 * f * u);
  const vals = { balance: money(G.balance), win: money(G.win), bet: money(bet() * (G.live ? 2 : 1)) };
  const label = { balance: 'BALANCE', win: 'WIN', bet: social ? 'PLAY' : 'BET' };
  for (const [name, r] of Object.entries(B.windows)) {
    const [x, y, w, h] = R(r); nine(ctx, 'window', x, y - 1, w, h + 2, 60, 8 * f * u + 2);
    const rim = (7.5 * f + 2.5) * u, ls = (9.5 * f + 0.8) * u, vs = (17 * f + 0.5) * u;   // rim = the painted frame: text stays inside it
    text(ctx, label[name], x + w / 2, y + rim + ls * 0.82, ls, '#e9cf94');
    const room = name === 'bet' ? (B.plus[0] - (B.minus[0] + B.minus[2]) - 4) * u : w - 26 * u * f;
    text(ctx, vals[name], x + w / 2, y + h - rim - 3 * u * f, vs, name === 'win' ? '#ffd35a' : '#fbf1da', { max: room, out: 3 * u * f });
  }
  for (const [id, r] of [['minus', B.minus], ['plus', B.plus]]) {
    let [x, y, w, h] = R(r); const cx = x + w / 2, cy = y + h / 2 + (st[id] === 'down' ? 1.5 * u : 0), d = Math.max(w, h * 0.86);
    ctx.drawImage(st[id] === 'off' ? PAINTED.roundOff : PAINTED.round, cx - d / 2, cy - d / 2, d, d);
    text(ctx, id === 'plus' ? '+' : '-', cx, cy + d * 0.26, d * 0.85, '#fbf1da', { out: d * 0.14 });
  }
  const names = { menu: ['INFO', 'i_info'], bonus: ['MODES', 'i_modes'], turbo: ['TURBO', 'i_turbo'], auto: ['AUTO', 'i_auto'] };
  for (const [id, r] of Object.entries(B.buttons)) {
    if (id === 'cast') { drawCastButton(R(r), st.cast, u, f); continue; }
    let [x, y, w, h] = R(r); const down = st[id] === 'down', off = st[id] === 'off'; if (down) y += 2 * u;
    {
      nine(ctx, off ? 'squareOff' : 'square', x - u, y - u, w + 2 * u, h, 60, Math.min(w, h) * 0.26);
      if (down) { ctx.fillStyle = 'rgba(20,12,4,.34)'; roundRect(x + 3 * u, y + 2 * u, w - 6 * u, h - 6 * u, h * 0.18); ctx.fill(); }
      ctx.save(); if (off) ctx.globalAlpha = 0.6; fitImg(ctx, names[id][1], x + w / 2, y + h * 0.35, w * 0.55, h * 0.36);
      text(ctx, names[id][0], x + w / 2, y + h * 0.74, Math.min(11.5 * f * u + u, w * 0.25), '#fbf1da', { out: 3 * u * f + 0.5, max: w * 0.74 }); ctx.restore();
    }
  }
  if (G.live) { const [x, y, w] = R(B.windows.bet); text(ctx, 'LIVE BAIT', x + w / 2, y - 2, 9 * u + 2, '#f2c14e', { out: 3 }); }
  if (G.auto > 0) { const [x, y, w] = R(B.buttons.auto); text(ctx, `${G.auto}`, x + w - 4, y + 6, 14 * u, '#f2c14e', { out: 4 }); }
}
// the CAST button: the one control that plays. Painted gold, with the bobber on it; it breathes gently while the lake waits for the cast.
function drawCastButton([x, y, w, h], state, u, f) {
  const off = state === 'off', down = state === 'down', pulse = off || down ? 0 : Math.sin(time * 3.2) * 0.018;
  ctx.save(); ctx.translate(x + w / 2, y + h / 2 + (down ? 2 * u : 0)); ctx.scale(1 + pulse, 1 + pulse); ctx.translate(-w / 2, -h / 2);
  if (off) ctx.globalAlpha = 0.6;
  board(ctx, 0, 0, w, h, off ? 'grey' : 'gold', PX);
  const im = PAINTED.bobber, bh = h * 0.3, bw = bh * im.width / im.height; ctx.drawImage(im, w / 2 - bw / 2, h * 0.17, bw, bh);
  text(ctx, 'CAST', w / 2, h * 0.8, Math.min(h * 0.36, w * 0.27), '#fbf1da', { out: 3.4 * u * f + 0.6, max: w * 0.84 });
  ctx.restore();
}
function drawMute() {
  if (G.fight) return;
  const { x, y, r } = L.mute;
  ctx.drawImage(PAINTED.round, x - r, y - r, r * 2, r * 2);
  ctx.save(); ctx.translate(x, y); const k = r / 16; ctx.scale(k, k); ctx.lineCap = ctx.lineJoin = 'round';
  ctx.fillStyle = '#fbf1da'; ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-8, -3); ctx.lineTo(-4, -3); ctx.lineTo(1, -8); ctx.lineTo(1, 8); ctx.lineTo(-4, 3); ctx.lineTo(-8, 3); ctx.closePath(); ctx.stroke(); ctx.fill();
  ctx.strokeStyle = '#fbf1da'; ctx.lineWidth = 2.2; ctx.beginPath();
  if (soundOn()) { ctx.arc(2, 0, 4.5, -0.9, 0.9); ctx.moveTo(2 + 8 * Math.cos(-0.9), 8 * Math.sin(-0.9)); ctx.arc(2, 0, 8, -0.9, 0.9); } else { ctx.moveTo(4, -4); ctx.lineTo(10, 4); ctx.moveTo(10, -4); ctx.lineTo(4, 4); }
  ctx.stroke(); ctx.restore();
}
const DROPS = [-190, -90, -20, 16, -8, 6, -3, 1, 0, 0, 0, 0, 0, 0];
function drawOverlays() {
  for (const p of G.pops) { const e = Math.min(1, p.t * 6), y = p.y - Math.min(1, p.t / 0.9) * p.size * 0.7; text(ctx, p.s, p.x, y + p.size * 0.35, p.size * (0.6 + 0.4 * e + 0.2 * Math.sin(e * Math.PI)), p.fill, { out: p.size * 0.24 }); }
  G.pops = G.pops.filter((p) => p.t < 0.9);
  if (G.chain >= 2) { const e = Math.min(1, G.chainT * 6), c = L.tray.cell, x = L.tray.x + c * 3 + pad(), y = L.tray.y + c * 0.5; text(ctx, `CHAIN ×${G.chain}`, x, y, c * 0.56 * (1 + 0.35 * (1 - e)), '#f3e7cf', { out: c * 0.14 }); }
  const q = G.callout;
  if (q) { const e = Math.min(1, q.t * 5), c = L.tray.cell, x = L.tray.x + c * 3 + pad(), y = L.tray.y + c * (q.big ? 3 : 1.4); if (q.sub !== undefined) board(ctx, x - c * 2.95, y - c * 0.7, c * 5.9, c * (q.sub ? 1.55 : 1), 'dark', PX, true); text(ctx, q.s, x, y, c * (q.big ? 1.15 : 0.5) * (0.5 + 0.5 * e + 0.2 * Math.sin(e * Math.PI)), '#f2c14e', { out: c * (q.big ? 0.24 : 0.12), max: c * (q.sub !== undefined ? 5 : 5.8) }); if (q.sub) text(ctx, q.sub, x, y + c * 0.55, c * 0.34, '#fbf1da', { out: c * 0.1, max: c * 5.2 }); if (q.t > q.d) G.callout = null; }
  const b = G.banner;
  if (b) drawBanner(b);
}
const SQUASH = [0, -.06, -.08, .14, -.07, .04], TILT = [0, 0, -.02, .05, -.045, .035, -.025, .016, -.01, .006, -.004, .002];
function drawBanner(b) {
  const T = TIERS[b.tier] || b, u = L.banner.w / 400, cx = L.banner.x, cy = L.banner.y - (b.plain && L.fight.below && G.fight?.end === 'landed' ? 84 : 0), f = b.t * 18, k = Math.min(13, Math.floor(f)), fr = Math.min(1, f - k);
  const at = (a) => (a[k] || 0) + ((a[Math.min(13, k + 1)] || 0) - (a[k] || 0)) * fr;
  if (!b.plain) { ctx.fillStyle = `rgba(10,16,30,${Math.min(0.6, b.t * 3)})`; ctx.fillRect(-2000, -2000, 6000, 6000); drawActors(ctx, L, PX); }
  const im = PAINTED.sign, w = 380 * u, h = w * im.height / im.width, sq = at(SQUASH);
  ctx.save(); ctx.translate(cx, cy - 110 * u + at(DROPS) * u); ctx.rotate(at(TILT) + Math.sin(b.t * 2.2) * 0.006);
  // the fish arcs up out of the sign, then hangs in the air, still swimming
  const j = Math.max(0, Math.min(1, (b.t - 0.22) / 0.55));
  if (j > 0 && !b.plain) swimFish(ctx, b.fish || T.fish, (1 - j) * 60 * u, (110 - 175 * Math.sin(j * Math.PI * 0.62)) * u, 250 * u * T.scale * (0.6 + 0.4 * j), b.t, 1.4, (1 - j) * 0.6 - 0.08);
  ctx.scale(1 + sq * 0.6, 1 - sq); ctx.drawImage(im, -w / 2, 0, w, h); ctx.restore();
  const ty = cy - 110 * u + at(DROPS) * u + h * 0.6;
  if (k >= 2 && b.sub) text(ctx, b.sub, cx, ty - 34 * u, 22 * u, '#fbf1da', { out: 5 * u, max: w * 0.8 });
  const dy = b.sub ? 10 * u : 0;
  if (k >= 2) text(ctx, b.name, cx, ty + dy, (b.sub ? 50 : b.name.length > 8 ? 46 : 60) * u, '#ffd35a', { out: 11 * u, max: w * 0.82 });
  if (k >= 3) text(ctx, money(b.shown), cx, ty + dy + 54 * u, 42 * u, '#fbf1da', { out: 9 * u, max: w * 0.8 });
  for (let i = 0; i < 16 && !b.plain; i++) { const q = (b.t * 0.9 + i * 0.618) % 1, a = i * 2.4; if (b.t < 0.3) break;   // water drops thrown off the leap
    const x = cx + Math.cos(a) * (60 + q * 190) * u, y = cy - 130 * u + Math.sin(a) * (30 + q * 90) * u + q * q * 130 * u;
    ctx.fillStyle = '#cfeaf5'; ctx.strokeStyle = '#14324a'; ctx.lineWidth = 1.6 * u; ctx.beginPath(); ctx.ellipse(x, y, 3.4 * u * (1 - q) + 0.6, 6 * u * (1 - q) + 0.8, -a, 0, 7); ctx.fill(); ctx.stroke(); }
}
let last = performance.now(), pages = [], time = 0;
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now; time += dt;
  for (const t of [...tweens]) { t.t += dt; const u = Math.min(1, t.t / t.d); t.fn(u); if (u >= 1) { tweens.delete(t); t.res(); } }
  tickScene(dt);
  const sp = dt * speed();
  for (const c of cells) {
    c.t += sp;
  }
  stirT -= dt;
  if (stirT < 0 && !G.busy) { stirT = 2.5 + Math.random() * 2; const c = cells[Math.floor(Math.random() * 36)]; if (c.anim === 'rest') setAnim(c, 'idle'); }
  for (const p of G.pops) p.t += sp;
  if (G.callout) G.callout.t += dt; if (G.banner) G.banner.t += dt; G.chainT += dt;
  if (G.fight) { const F = G.fight; F.t += dt; F.jumpT += sp; if (F.end) F.endT += dt; F.shown += (F.dist - F.shown) * Math.min(1, dt * 7); }
  G.meterShown += (G.meter - G.meterShown) * Math.min(1, dt * 9);
  G.gold += Math.max(-dt * 0.8, Math.min(dt * 0.8, G.goldTo - G.gold));

  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  const seat = { x: OX + S * L.seat.x, y: OY + S * L.seat.y };
  drawBackground(ctx, VW, VH, seat, G.gold, L.zoom);
  ctx.setTransform(DPR * S, 0, 0, DPR * S, DPR * OX, DPR * OY);
  drawActors(ctx, L, PX);
  if (!G.fight || G.fight.enter < 0.5) { const im = PAINTED.logo, h = L.logo.w * im.height / im.width; ctx.drawImage(im, L.logo.x, L.logo.y + Math.sin(time * 1.4) * 1.2, L.logo.w, h); }
  if (!G.fight) drawMeter();
  drawTray(); drawPieces();
  if (G.fight && L.bar.kind === 'wide') drawMeter();
  drawFight();
  drawBar();
  drawMute();
  drawOverlays();
  hits = G.panel ? drawPanel(ctx, L, G.panel, { bet: bet(), live: G.live, pages, pay: DESIGN.pay, ks: DESIGN.spin[G.live ? 'LIVE' : 'BASE'].ks }, PX) : [];
  requestAnimationFrame(loop);
}

// ---------- start ----------
await loadFont(); await loadPainted(); await loadScene();
pages = rulePages('25,000');
initSound(); resize(); window.addEventListener('resize', resize);
loadMoods().then(loadFlops);
try {
  if (REPLAY) { const r = await replayRound(); G.replay = { state: r.state, payoutMultiplier: r.payoutMultiplier, mode: COST[qs.get('mode')] ? qs.get('mode') : 'BASE' }; const a = +qs.get('amount') / API || 1; BETS.splice(0, BETS.length, a); G.betI = 0; G.balance = 0; replayPanel(false); }
  else if (RGS_ON) {
    const A = await post('/wallet/authenticate'); const cf = A.config; setSocial(cf.jurisdiction && cf.jurisdiction.socialCasino); setCurrency(A.balance.currency);
    let lv = cf.betLevels.filter((v) => (cf.minBet == null || v >= cf.minBet) && (cf.maxBet == null || v <= cf.maxBet)); if (!lv.length) lv = cf.betLevels;
    BETS.splice(0, BETS.length, ...lv.map((v) => v / API)); G.betI = Math.max(0, lv.indexOf(cf.defaultBetLevel)); G.balance = A.balance.amount / API;
    if (A.round && A.round.active) { G.resume = A.round; const a = A.round.amount / API; let i = BETS.findIndex((v) => Math.abs(v - a) < 1e-9); if (i < 0) { BETS.push(a); BETS.sort((x, y) => x - y); i = BETS.indexOf(a); } G.betI = i; }
  }
} catch (e) { G.fatal = true; fail(REPLAY ? 'REPLAY NOT FOUND' : 'CONNECTION PROBLEM', 'Please reload the game.', false); }
window.__ls = { G, cells, press, panelAction, playRound, get landing() { return !!G.banner?.plain; }, get busy() { return G.busy; }, get layout() { return L; } };
requestAnimationFrame(loop);
