// SPILL Stage 1 (art): two scenes, painted. Logic as Stage 0d (main3.js); drawing in this file + art4.js.
// (Stage 0b note:) two scenes. STALL = the slot (the crate rack fills the screen); a spill cuts to the STREET, where the four
// fruit roll down and pay for what they knock over. Plain blocks on purpose; no art.
import { A, loadArt, rackLayout, FRUIT_NAMES, GROUP as ART_GROUP } from './art5.js';
import { STREET3 } from './layouts3.js';
import { createRun3, steer3, surfaceAt, VAL } from './sim3.js';
import { rgs, params as RP, MODE_KEY } from './rgs.js';

const cv = document.getElementById('c'), cx = cv.getContext('2d');
let VW, VH, port, sc, ox, oy, UW, UH;
const STALL = {
  land: { W: 16, H: 9, man: { x: 8.85, y: 1.05, w: 3.6, h: 6.35 }, prize: { x: 12.15, y: 1.5, w: 3.8, h: 2.3 }, bar: { y: 7.0, h: 2.0 } },
  port: { W: 9, H: 17.2, man: { x: 0.1, y: 0.55, w: 4.6, h: 6.5 }, prize: { x: 4.75, y: 1.5, w: 4.05, h: 2.3 }, bar: { y: 14.3, h: 2.9 } },
};
function fit() { VW = innerWidth; VH = innerHeight; cv.width = VW; cv.height = VH; port = VH > VW * 1.05; const s = STALL[port ? 'port' : 'land']; UW = s.W; UH = s.H; sc = Math.min(VW / UW, VH / UH); ox = (VW - UW * sc) / 2; oy = (VH - UH * sc) / 2; }
fit(); addEventListener('resize', fit);
const X = (x) => ox + x * sc, Y = (y) => oy + y * sc, S_ = (v) => v * sc;
const FONT = (u, w = 400) => `${Math.max(6, S_(u))}px "Lilita One", sans-serif`;
const ST = () => STALL[port ? 'port' : 'land'], SL = () => STREETS[port ? 'port' : 'land'];

const game = { mode: 'quiet', balance: 1000, bet: 1, win: 0, grid: [], scene: 'stall', pops: [], man: 'idle', manT: 0, shake: null, drop: null, wipe: null, banner: null, run: null };
let seed = 12345; const rnd = () => ((seed = (Math.imul(seed, 1103515245) + 12345) >>> 0) / 4294967296);
const W8 = [20, 19, 17, 15, 12, 10, 7, 5]; const pick = () => { let x = rnd() * 105, a = 0; for (let i = 0; i < 8; i++) { a += W8[i]; if (x < a) return i; } return 7; };
const PAY = [0.2, 0.2, 0.3, 0.3, 0.4, 0.5, 1, 2];
// Stage 2-B maths: pays in tenths of the bet, read from the books (math/spill_generate.py); these defaults are the Stage 2-A values
game.maths = { pay: [2, 2, 3, 3, 4, 5, 10, 20], val: { p0: 5, p1: 20 }, cart: { quiet: 100, busy: 250 }, bonusCart: [100, 100] };
const MV = (o) => (game.maths.val[o] || 0) / 10, CLUSTER = (k, n) => game.maths.pay[k] * (n - 3) / 10;
for (let c = 0; c < 5; c++) { game.grid.push([]); for (let r = 0; r < 4; r++) game.grid[c].push({ k: pick(), y: r, vy: 0, burst: -1 }); }
// Stage 2-B: every wait runs on the game clock (resolved in frame()), so a recorder can step the game one exact frame at a time
const WAITS = [];
const setTimeoutClock = (fn, ms) => WAITS.push({ t: (game.clock || 0) + ms, r: fn });
const sleep = (ms) => new Promise((r) => WAITS.push({ t: (game.clock || 0) + ms, r }));
const now0 = () => performance.now();
const clk = () => game.clock || 0;
const SPEED = () => (game.speed || 1) * (game.turbo ? 2 : 1);
function pop(x, y, text, col, big = 1, world = false, rect = null, val = 0) { const t = clk(); if (val) (game.popVals = game.popVals || []).push(val); if (world) { game.pops.push({ wx: x, wy: y, text, col, t, big, world: true, life: 1100, rect }); return; } const near = game.pops.filter((p) => !p.world && t - p.t < 700 && Math.abs(p.x - x) < 1.6 && Math.abs(p.y - y) < 0.9).length; game.pops.push({ x: Math.min(Math.max(x, 1.3), UW - 1.3), y: y - near * 0.8, text, col, t, big, life: 1500 }); }

function clusters(g) {
  const seen = new Set(), out = [];
  for (let c = 0; c < 5; c++) for (let r = 0; r < 4; r++) {
    const key = c * 4 + r; if (seen.has(key) || !g[c][r]) continue; const s = g[c][r].k, st = [[c, r]], comp = []; seen.add(key);
    while (st.length) { const [x, y] = st.pop(); comp.push([x, y]); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const u = x + dx, v = y + dy; if (u >= 0 && u < 5 && v >= 0 && v < 4 && !seen.has(u * 4 + v) && g[u][v] && g[u][v].k === s) { seen.add(u * 4 + v); st.push([u, v]); } } }
    if (comp.length >= 4) out.push({ k: s, comp });
  }
  return out;
}
const gridMoving = () => { for (const col of game.grid) for (let r = 0; r < 4; r++) if (col[r] && col[r].y < r - 0.001) return true; return false; };
function settle() { return new Promise((res) => WAITS.push({ cond: () => !gridMoving(), r: res })); }
async function dropIn(forced) { for (let c = 0; c < 5; c++) for (let r = 0; r < 4; r++) game.grid[c][r] = { k: forced ? forced[c][r] : pick(), y: r - 4.6 - c * 0.3, vy: 0, burst: -1 }; await settle(); }
async function tumbleAll(refills) {
  for (let guard = 0; guard < 8; guard++) {
    const cl = clusters(game.grid); if (!cl.length) break;
    let total = 0;
    for (const { k, comp } of cl) { const w = +(CLUSTER(k, comp.length) * game.bet).toFixed(2); total += w; for (const [c, r] of comp) game.grid[c][r].hl = clk(); }
    game.man = total >= game.bet ? 'cheer' : 'idle'; game.manT = clk(); await sleep(500);
    for (const { k, comp } of cl) { const w = +(CLUSTER(k, comp.length) * game.bet).toFixed(2), [mc, mr] = comp[Math.floor(comp.length / 2)]; const RK = rackLayout(port); pop(RK.cX(mc), RK.cY(mr), '+' + w.toFixed(2), '#fff', 1.3, false, null, w); for (const [c, r] of comp) game.grid[c][r].burst = clk(); }
    game.win = +(game.win + total).toFixed(2);
    await sleep(650);
    for (let c = 0; c < 5; c++) { const keep = game.grid[c].filter((f) => f.burst < 0), n = 4 - keep.length, col = []; for (let i = 0; i < n; i++) col.push({ k: refills && refills[guard] ? refills[guard][c][i] : pick(), y: i - n - 0.6, vy: 0, burst: -1 }); game.grid[c] = [...col, ...keep]; }
    await settle(); await sleep(200);
  }
}

// --- steering: per fruit, the real street run must end exactly as the book says (prep, before play)
const cache = {};
const cartMult = () => (game.bonus ? game.bonus.mult : game.maths.cart[game.mode === 'busy' ? 'busy' : 'quiet'] / 10);
const GROUP = ART_GROUP; // colour groups (cherry/apple red, lemon/pine yellow, pear/melon green)
function spillCells(col, n) { return [3, 2, 1, 0].slice(0, n); }
function spillCellsOld(col, n) { const rows = [], used = new Set(); for (let r = 3; r >= 0 && rows.length < n; r--) { const f = game.grid[col][r]; if (f && !used.has(GROUP[f.k])) { used.add(GROUP[f.k]); rows.push(r); } } for (let r = 3; r >= 0 && rows.length < n; r--) if (!rows.includes(r)) rows.push(r); return rows; }
function spillKinds(col, n) { const out = [], used = new Set(); for (let r = 3; r >= 0 && out.length < n; r--) { const f = game.grid[col][r]; if (f && !used.has(GROUP[f.k])) { used.add(GROUP[f.k]); out.push(f.k); } } const spare = [2, 3, 1, 5, 0]; for (const k of spare) if (out.length < n && !used.has(GROUP[k])) { used.add(GROUP[k]); out.push(k); } return out; }
function steerKey(sp) { return JSON.stringify(sp); }
window.__prep = (list) => { let bad = 0; for (const rd of list) if (rd.spill) { const k = steerKey(rd.spill); if (!(k in cache)) cache[k] = steer3(STREET3.land, rd.spill.want.map(() => 0), rd.spill.want, rd.spill.seed || 1, 260, rd.spill.mode === 'busy' ? true : undefined); if (!cache[k]) bad++; } return bad; };

async function wipe(to) { game.wipe = { t: clk(), from: game.scene, to }; await sleep(480); game.scene = to; game.wipe = null; }
async function doSpill(sp) {
  const k = steerKey(sp); if (sp.params) cache[k] = { params: sp.params }; else if (!(k in cache)) cache[k] = steer3(STREET3.land, sp.want.map(() => 0), sp.want, sp.seed || 1, 260, sp.mode === 'busy' ? true : undefined);
  const n = sp.params ? sp.params.length : sp.want.length, distinct = (c) => new Set(spillCells(c, n).map((r) => GROUP[game.grid[c][r].k])).size === n;
  let col = sp.col; if (!distinct(col)) for (let c = 0; c < 5; c++) if (distinct(c)) { col = c; break; }
  const st = cache[k], rows = spillCells(col, n), kinds = rows.map((r) => game.grid[col][r].k);
  const params = st ? st.params : sp.want.map(() => ({ vx: 2, vy: 0, w: 0 })); game.checkRound = { n };
  sfx('crack', 1); game.shake = { col, t: clk() }; game.man = 'gasp'; game.manT = clk();
  game.lift = { col, rows, t: clk() }; game.banner = { text: n === 1 ? '1 FRUIT SPILLS!' : n + ' FRUITS SPILL!', sub: 'a crate leg cracked!', t: clk(), hold: 1900, stall: true };
  await sleep(1700);
  game.drop = { col, rows, kinds, t: clk() }; game.shake = null; game.lift = null;
  for (const r of rows) game.grid[col][r] = null;
  await sleep(650);
  game.run = createRun3(STREET3.land, kinds, params, { cat: sp.mode === 'busy' ? true : sp.want ? sp.want.includes('cat') : !!sp.cat }); game.runSeen = 0; game.runAcc = 0; game.catAnimT = null; game.sinkT = null; game.puffs = []; game.focus = null; game.camX = null; game.zoom = null; game.cartAnim = null; game.swipe = null; game.splashes = [];
  await wipe('street'); game.drop = null; game.holdUntil = game.guideSeen ? 0 : clk() + (port ? 0 : 350); game.guide = !game.guideSeen; game.guideSeen = true; // fix 5: the street preview holds long enough to read
  await new Promise((res) => { game.runDone = res; });
  game.pops = [];
  if (game.spillWin >= game.bet) { sfx('win', 0.8); game.banner = { text: 'SPILL WIN  ' + game.spillWin.toFixed(2), t: clk(), hold: 1200, top: true, result: true }; game.man = 'cheer'; game.manT = clk(); }
  else { game.banner = { text: game.spillWin > 0 ? game.spillWin.toFixed(2) + ' BACK' : 'FRUIT LOST', t: clk(), hold: 1100, top: true, quiet: true, result: true }; game.man = 'shrug'; game.manT = clk(); sfx('lose', 0.6); }
  game.manT = clk();
  await sleep(1200);
  const got = game.run.result().join(',');
  await wipe('stall'); game.run = null;
  { const keep = game.grid[col].filter((f) => f), m = 4 - keep.length, add = []; for (let i = 0; i < m; i++) add.push({ k: pick(), y: i - m - 0.6, vy: 0, burst: -1 }); for (const f of keep) f.vy = 0; game.grid[col] = [...add, ...keep]; const nc = game.grid[col]; for (let r = 0; r < 4; r++) if (nc[r].y > r) nc[r].y = r; await settle(); }
  return got;
}
window.__demo = async (list, opts = {}) => {
  await artP; await sleep(300);
  const rounds = []; game.turbo = !!opts.turbo; if (opts.proof) { window.__check(true, 1); game.proof = true; }
  for (const rd of list) {
    // Stage 2-B: {mode, book} plays that maths book through the real round; {buy} buys the bonus (book id or true)
    if (rd.book !== undefined || rd.buy !== undefined) { await window.__booksP; if (rd.mode && rd.mode !== game.mode) { game.mode = rd.mode; game.modePulse = clk(); await sleep(700); }
      if (rd.buy !== undefined) await buyBonus(rd.buy === true ? undefined : rd.buy); else await playRound(rd.book); rounds.push({ win: game.win, want: rd.buy !== undefined ? 'buy ' + rd.buy : 'book ' + rd.book, got: 'mismatches ' + (game.mismatch || 0) }); await sleep(opts.gap || 1000); continue; }
    sfx('click', 0.6); const t0 = clk(); game.win = 0; if (game.chk) game.chk.prevWin = 0; game.spillWin = 0; game.balance = +(game.balance - game.bet).toFixed(2); game.pressed = clk(); game.man = 'idle';
    if (rd.mode && rd.mode !== game.mode) { game.mode = rd.mode; game.modePulse = clk(); await sleep(900); }
    if (rd.gseed) seed = rd.gseed; await dropIn(rd.grid); await sleep(250); await tumbleAll();
    let got = null; if (rd.spill) got = await doSpill(rd.spill);
    game.balance = +(game.balance + game.win).toFixed(2);
    if (game.win >= game.bet) { game.man = 'cheer'; game.manT = clk(); }
    console.warn('round done', rounds.length + 1, game.win);
    rounds.push({ win: game.win, secs: ((clk() - t0) / 1000).toFixed(1), want: rd.spill && rd.spill.want && rd.spill.want.join(','), got, check: !rd.spill || !rd.spill.want || got === rd.spill.want.join(',') });
    await sleep(opts.gap || 1000);
  }
  return rounds;
};

// --- physics stepping and events
let last = clk();
function stepRun(t) {
  const R = game.run; if (!R || game.scene !== 'street') return; if (game.holdUntil && clk() < game.holdUntil) { last = t; return; }
  game.runAcc += Math.min(100, t - last) * SPEED();
  while (game.runAcc >= 1000 / 60) { // keeps reading events after the run ends (the cart queue adds hoists)
    if (!R.done) R.tick(); game.runAcc -= 1000 / 60;
    for (; game.runSeen < R.events.length; game.runSeen++) {
      const e = R.events[game.runSeen], f = R.fruits[e.k];
      if (e.type === 'cart') { sfx('basket', 0.8); game.cartDip = clk(); (game.cartQ = game.cartQ || []).push({ kind: f.kind, k: e.k }); }
      if (e.type === 'cart_hoist') { game.cartPending = false; game.focus = { x: 11.3, t: clk(), dur: 1900 }; sfx('winch', 0.9); game.cartAnim = { t: clk(), kind: f.kind, k: e.k }; game.man = 'gasp'; game.manT = clk(); game.cartPayAt = clk() + 1600; game.cartPay = () => { sfx('coins', 1); sfx('basket', 0.9, 0.8); const v = +(cartMult() * game.bet).toFixed(2); if (game.bonus) { game.bonus.total = +(game.bonus.total + v).toFixed(2); game.bonus.mult += game.maths.bonusCart[1] / 10; game.bonus.multT = clk(); } const C = STREET3.land.crate10, tr = STREET3.land.pits.find((p) => p.cart); game.win = +(game.win + v).toFixed(2); game.spillWin = +(game.spillWin + v).toFixed(2); pop(C.x + C.w / 2 + 0.45, tr.yTop - 2.25 - 0.85, '+' + v.toFixed(2), '#ffe36b', 2.0 * (port ? 0.85 : 1), true, [C.x, tr.yTop - 2.25, C.x + C.w, tr.yTop - 1.2], v); game.man = 'cheer'; game.manT = clk(); game.crateFlash = clk(); }; }
      else if (e.type === 'splash') { sfx('thud', 0.4, 1.4);  (game.splashes = game.splashes || []).push({ x: e.x, y: e.y, t: clk() }); }
      else if (e.type === 'swipe') { sfx('cat', 0.6, 1.3);  game.swipe = { t: clk(), x: e.x }; }
      else if (e.type === 'release') { game.pops = game.pops.filter((p) => !p.world || clk() - p.t < 400); }
      else if (e.type === 'p0' || e.type === 'p1') {
        const pit = STREET3.land.pits[e.pit], v = +(MV(e.type) * game.bet).toFixed(2); if (game.bonus) game.bonus.total = +(game.bonus.total + v).toFixed(2); game.win = +(game.win + v).toFixed(2); game.spillWin = +(game.spillWin + v).toFixed(2);
        const big = v >= game.bet; sfx('basket', 0.9); sfx('coins', big ? 0.9 : 0.4, big ? 1 : 1.2); pop((pit.x0 + pit.x1) / 2, pit.yTop - 0.5, '+' + v.toFixed(2), v >= 10 * game.bet ? '#ffe36b' : big ? '#e6ffc8' : '#d9d2c5', (v >= 10 * game.bet ? 2.0 : big ? 1.6 : 1.3) * (port ? 0.85 : 1), true, [pit.x0, Math.max(pit.yTop, pit.yFar), pit.x1, pit.yFloor], v);
        game.pops[game.pops.length - 1].k = e.k;
        game.man = big ? 'cheer' : 'idle'; game.manT = clk(); pit.flash = clk(); pit.flashBig = big;
      } else if (e.type === 'splat') { sfx('splat', 0.7, 0.7); sfx('thud', 0.5, 0.6); setTimeoutClock(() => sfx('splat', 0.5, 1.3), 780); f.splatT = clk(); game.sinkT = clk(); game.focus = { x: e.x, t: clk(), dur: 950 }; game.man = 'wince'; game.manT = clk(); const pu = STREET3.land.puddle; pop(e.x, pu.y - 0.95, 'SUNK', '#ffb0a0', 1.35, true, [pu.x0 - 0.3, pu.y - 0.4, pu.x1 + 0.3, pu.y + 0.2]); }
      else if (e.type === 'cat') { game.catAnimT = clk(); if (!port) game.focus = { x: e.x - 1.0, t: clk(), dur: 1500 }; sfx('cat', 1, 1); game.man = 'shock'; game.manT = clk(); const ca = STREET3.land.cat; pop(ca.home[0], ca.home[1] - 1.9, 'STOLEN', '#ffb0a0', 1.35, true, [ca.home[0] - 1.0, ca.home[1] - 0.6, ca.home[0] + 1.0, ca.home[1] + 0.9]); }
    }
  }
  if (game.cartPay && clk() >= game.cartPayAt) { const f = game.cartPay; game.cartPay = null; f(); }
  if ((!game.cartAnim || clk() - game.cartAnim.t >= 1900) && !game.cartPay && game.cartQ && game.cartQ.length) { const q = game.cartQ.shift(); game.cartPending = true; R.events.push({ type: 'cart_hoist', k: q.k, step: R.step }); }
  const hoisting = game.cartAnim && clk() - game.cartAnim.t < 1900;
  if (R.done && !hoisting && !(game.catAnimT && clk() - game.catAnimT < 1750) && !(game.sinkT && clk() - game.sinkT < 950) && !game.cartPay && !game.cartPending && !(game.cartQ && game.cartQ.length) && game.runDone) { const f = game.runDone; game.runDone = null; f(); }
}

// --- drawing helpers (Stage 1: painted sprites)
function rect(x, y, w, h, fill, stroke) { cx.fillStyle = fill; cx.fillRect(X(x), Y(y), S_(w), S_(h)); if (stroke) { cx.strokeStyle = stroke; cx.lineWidth = Math.max(1, S_(0.05)); cx.strokeRect(X(x), Y(y), S_(w), S_(h)); } }
// Final stage (Engine compliance): social-casino mode swaps every restricted word for a play-money one, on every screen, rules included.
// On when the RGS says jurisdiction.socialCasino, or ?social=true. The scan is tools/social_scan_spill.mjs.
const SOC_MAP = [ // Engine's own table (Studio > Start Approval > Compliance, 2 Dec 2026), plus plural / -out forms of the same words
  ['be awarded to player\'s accounts', 'appear in player\'s accounts'], ['place your bets', 'come and play'], ['at the cost of', 'for'], ['win feature', 'play feature'], ['buy bonus', 'get bonus'], ['bonus buy', 'bonus'],
  ['total bet', 'total play'], ['pay out', 'win'], ['paid out', 'win'], ['pays out', 'won'], ['cost of', 'can be played for'], ['stake', 'play amount'], ['betting', 'playing'], ['bets', 'plays'], ['bet', 'play'],
  ['cash', 'coins'], ['payer', 'winner'], ['payouts', 'wins'], ['payout', 'win'], ['pays', 'wins'], ['paid', 'won'], ['pay', 'win'], ['money', 'coins'], ['buys', 'plays'], ['buy', 'play'], ['bought', 'instantly triggered'],
  ['purchase', 'play'], ['rebet', 'respin'], ['credits', 'coins'], ['credit', 'coins'], ['gamble', 'play'], ['wager', 'play'], ['deposit', 'get coins'], ['withdraw', 'redeem'], ['currency', 'token']].sort((a, b) => b[0].length - a[0].length);
const SOC_RE = new RegExp('\\b(' + SOC_MAP.map((m) => m[0].replace(/ /g, '\\s+')).join('|') + ')\\b', 'gi'), SOC_TO = Object.fromEntries(SOC_MAP);
function SOC(t) { t = String(t); if (!game.social) return t; return t.replace(SOC_RE, (w) => { const r = SOC_TO[w.toLowerCase().replace(/\s+/g, ' ')] || w; return w === w.toUpperCase() ? r.toUpperCase() : w[0] === w[0].toUpperCase() ? r[0].toUpperCase() + r.slice(1) : r; }); }
function text(t, x, y, u, col = '#fff', align = 'center', w = 400) { t = SOC(t); cx.font = FONT(u, w); cx.textAlign = align; cx.textBaseline = 'middle'; cx.lineJoin = 'round'; cx.lineWidth = Math.max(2.5, S_(u * 0.22)); cx.strokeStyle = '#3a1d0c'; cx.strokeText(t, X(x), Y(y)); cx.fillStyle = col; cx.fillText(t, X(x), Y(y)); }
function img(im, x, y, w, h, flip = false, alpha = 1) { if (!im) return; cx.save(); cx.globalAlpha = alpha; if (flip) { cx.translate(X(x + w), Y(y)); cx.scale(-1, 1); cx.drawImage(im, 0, 0, S_(w), S_(h)); } else cx.drawImage(im, X(x), Y(y), S_(w), S_(h)); cx.restore(); }
const imgW = (im, h) => (im.width / im.height) * h;
// fruit k at centre (x, y), body radius r. frame 0 rest, 1 squash, 2 stretch. The sprite box is taller than the fruit (leaf), so the body
// centre sits at 58% of the box height.
function fruit(k, x, y, r, ang = 0, sx = 1, sy = 1, frame = 0, alpha = 1) {
  if (frame === 0 && A[`${FRUIT_NAMES[k]}_body`]) { cx.save(); cx.globalAlpha = alpha; cx.translate(X(x), Y(y)); cx.rotate(ang); cx.scale(sx, sy); fruitParts(k, r, 0.07 * Math.sin(clk() / 340 + k * 1.7)); cx.restore(); return; }
  const im = A[`${FRUIT_NAMES[k]}_${frame}`]; if (!im) return; const w = 2 * r * 1.13, h = w * im.height / im.width, cyf = frame === 1 ? 0.62 : 0.58;
  cx.save(); cx.globalAlpha = alpha; cx.translate(X(x), Y(y)); cx.rotate(ang); cx.scale(sx, sy); cx.drawImage(im, -S_(w / 2), -S_(h * cyf), S_(w), S_(h)); cx.restore();
}
function basketG(pt) { const big = pt.val >= 2, im = big ? A.basket_gold : A.basket, w = (pt.x1 - pt.x0) + 0.22, h = w * im.height / im.width, top = Math.min(pt.yTop, pt.yFar) - 0.3;
  const fu = pt.flash ? (clk() - pt.flash) / 600 : 9, fl = fu < 1, bounce = fl ? -Math.sin(fu * Math.PI) * 0.14 * (1 - fu * 0.5) : 0, wob = fl ? Math.sin(fu * Math.PI * 4) * 0.08 * (1 - fu) : 0;
  return { im, front: big ? A.basket_gold_front : A.basket_front, w, h, top, bounce, wob, fl, rim: top + h * 0.37, rest: top + h * 0.47 }; }
const CAT_GAP = { alert: 0.065, bite: 0.075, crouch: 0.087, leap: 0.174, run_0: 0.045, run_1: 0.041, run_2: 0.045, run_3: 0.05, sleep_0: 0.074, sleep_1: 0.074, swipe: 0.087, wake: 0.074,
  bite2: 0.023, fly: 0.032, land: 0.02, launch: 0.024, push: 0.024, wake_1: 0.03, wake_2: 0.021, wake_3: 0.02 }; // empty rows under the paws (art measure, 2 Dec)
// Stage 3 (QB 2-C point 4): the fruit body and its leaf are separate art; the leaf hangs off the stem on a spring, so it trails the spin and flicks on every hit
const LEAFP = { peach: [0.238, 0.936, 0.503, 0.09], lemon: [0.267, 0.928, 0.558, 0.085], plum: [0.241, 0.931, 0.518, 0.086], orange: [0.236, 0.93, 0.489, 0.084], apple: [0.247, 0.919, 0.514, 0.085], pear: [0.257, 0.927, 0.514, 0.083], melon: [0.291, 0.93, 0.499, 0.082], gold: [0.242, 0.932, 0.491, 0.085] };
function fruitParts(k, r, leafA) { const n = FRUIT_NAMES[k], b = A[n + '_body'], l = A[n + '_leaf'], P = LEAFP[n], bw = 2 * r * 0.98, bh = bw * b.height / b.width;
  cx.drawImage(b, -S_(bw / 2), -S_(bh * 0.52), S_(bw), S_(bh)); if (!l) return;
  const lh = r * 0.72, lw = lh * l.width / l.height; cx.save(); cx.translate(S_(bw * (P[2] - 0.5)), S_(bh * (P[3] - 0.52))); cx.rotate(leafA); cx.drawImage(l, -S_(lw * P[0]), -S_(lh * P[1]), S_(lw), S_(lh)); cx.restore(); }
function leafSpring(f, av, kick) { const L = f.leaf || (f.leaf = { o: 0, v: 0, t: clk() }), dt = Math.min(0.05, Math.max(0, (clk() - L.t) / 1000)); L.t = clk();
  if (kick) L.v += kick; const tgt = 0.6 * Math.tanh(-av * 0.09); for (let i = 0, n = Math.max(1, Math.ceil(dt / 0.008)); i < n; i++) { const h = dt / n; L.v += (140 * (tgt - L.o) - 7 * L.v) * h; L.o += L.v * h; }
  if (Math.abs(L.o) > 0.95) { L.o = Math.sign(L.o) * 0.95; L.v *= -0.35; } return L.o; }
// a rolling fruit: squash about its contact point (world axes), stretch along its velocity, then its own spin
function fruitDyn(k, x, y, r, ang, dir, st, sq, frame = 0, f = null, av = 0) {
  const parts = f && A[`${FRUIT_NAMES[k]}_body`], im = A[`${FRUIT_NAMES[k]}_${frame}`]; if (!im && !parts) return; const w = 2 * r * 1.13, h = im ? w * im.height / im.width : 0, cyf = frame === 1 ? 0.62 : 0.58;
  cx.save(); cx.translate(X(x), Y(y + r * Math.max(0, sq))); cx.scale(1 + sq * 0.85, 1 - sq); cx.translate(0, -S_(r * Math.max(0, sq)));
  cx.rotate(dir); cx.scale(st, 1 / Math.sqrt(st)); cx.rotate(-dir); cx.rotate(ang);
  if (parts) { const kick = f._lk !== f.sqT ? ((f._lk = f.sqT), f.sqT ? -6 - 10 * (f.sqA || 0) : 0) : 0; fruitParts(k, r, leafSpring(f, av, kick)); } else cx.drawImage(im, -S_(w / 2), -S_(h * cyf), S_(w), S_(h)); cx.restore();
}
function poly(pts, fill, stroke, lw = 0.08) { cx.beginPath(); cx.moveTo(X(pts[0][0]), Y(pts[0][1])); for (const p of pts) cx.lineTo(X(p[0]), Y(p[1])); cx.closePath(); if (fill) { cx.fillStyle = fill; cx.fill(); } if (stroke) { cx.strokeStyle = stroke; cx.lineWidth = S_(lw); cx.stroke(); } }
// a painted plaque/board stretched to (w, h) with text on it
function sign(name, x, y, w, h, lines) { img(A[name], x, y, w, h); lines.forEach(([t, u, col, dy]) => text(t, x + w / 2, y + h * (0.5 + (dy || 0)), u, col || '#fff')); }

// the stallholder: drawn frames chosen by mood (idle breathes between two frames; cheers pump between two)
// Stage 2-C (QB fix 1c): no pose swaps in one frame. Every change of drawn pose bends down into the change (4 frames), swaps, overshoots
// up (2 frames) and settles (2 frames): 8 frames at 60 fps. Feet stay planted (the scale is about the bottom centre).
const POSE = {};
function poseBend(key, name, soft) {
  const P = POSE[key] || (POSE[key] = { shown: name, prev: name, target: name, t: -1e9 });
  if (name !== P.target) { P.prev = P.shown; P.target = name; P.t = clk(); }
  const u = Math.min(1, (clk() - P.t) / 133), k = soft ? 0.35 : 1;
  const sy = u < 0.5 ? 1 - 0.1 * k * Math.sin(u / 0.5 * Math.PI / 2) : u < 0.75 ? 0.9 + (0.16 * k + 0.1 * (1 - k)) * Math.sin((u - 0.5) / 0.25 * Math.PI / 2) - 0.1 * (1 - k) : 1 + 0.06 * k * Math.cos((u - 0.75) / 0.25 * Math.PI / 2);
  P.shown = u < 0.5 && !soft ? P.prev : P.target; /* drawn sequences (soft) show each new frame at once; the bend only adds a light squash */ return { name: P.shown, sy: u >= 1 ? 1 : sy, sx: u >= 1 ? 1 : 1 / Math.sqrt(sy), lean: u < 1 ? 0.04 * k * Math.sin(u * Math.PI) : 0 };
}
function drawBent(im, x, y, w, h, B, flip, alpha) { if (B.sway) B = { ...B, lean: B.lean + B.sway }; // (x, y, w, h) the unbent box in screen units; bottom centre stays put
  cx.save(); cx.globalAlpha = alpha === undefined ? 1 : alpha; cx.translate(X(x + w / 2), Y(y + h)); cx.rotate(B.lean); cx.scale((flip ? -1 : 1) * B.sx, B.sy); cx.drawImage(im, -S_(w / 2), -S_(h), S_(w), S_(h)); cx.restore();
}
function stallholder(M, t) {
  // Stage 3b (Dave, 2 Dec: "very jittery ... an apple can't just appear in her hands ... shock at the right times"). One drawing per
  // mood, held, alive through smooth procedural motion (breath, sway, a single cheer jump on an arc); drawn in-betweens both ways
  // between moods; no flip-flopping frames and no fidget props. Each reaction holds long enough to read, then eases back.
  const HOLD = { gasp: 1500, shock: 1700, cheer: 2600, wince: 1300, shrug: 1600 };
  const mood0 = game.man === 'shock' ? 'gasp' : game.man, el = clk() - game.manT, react = mood0 && HOLD[mood0] && el < HOLD[mood0];
  const act = game.manPose ? game.manPose : react ? mood0 : (game.scene === 'street' && game.run && !game.run.done ? 'watch' : 'idle');
  let name = act === 'cheer' ? 'cheer_0' : act === 'gasp' ? 'shock' : act === 'wince' ? 'wince' : act === 'shrug' ? 'shrug' : act === 'watch' ? 'watch' : 'idle_0';
  if (/^(idle|cheer|watch|shock|wince|shrug)/.test(act) && game.manPose && A['man_' + game.manPose]) name = game.manPose; // tools/posestrips.mjs
  const TR = { 'idle>shock': ['g_startle', 'g_rise', 'g_cheeks'], 'watch>shock': ['g_startle', 'g_rise', 'g_cheeks'], 'shock>idle': ['g_cheeks', 'g_rise', 'g_startle'], 'shock>watch': ['g_cheeks', 'g_rise', 'g_startle'],
    'shock>cheer': ['c_fists', 'c_one'], 'idle>cheer': ['c_fists', 'c_one'], 'watch>cheer': ['w_grin', 'c_fists', 'c_one'], 'cheer>idle': ['c_one', 'c_fists'], 'cheer>watch': ['c_one', 'c_fists', 'w_grin'],
    'cheer>shock': ['c_fists', 'g_rise', 'g_cheeks'] };
  const base = (n) => (/^(idle|fidget)/.test(n) ? 'idle' : n.startsWith('cheer') ? 'cheer' : n), SQ = game.manSeq || (game.manSeq = { cur: base(name), seq: null, since: clk() });
  if (base(name) !== SQ.cur) { const fr = TR[SQ.cur + '>' + base(name)]; SQ.seq = fr ? { fr, t: clk() } : null; SQ.cur = base(name); SQ.since = clk(); }
  // each drawn in-between holds 130-150 ms (Dave: "still too fast"), so a move through three drawings takes about 0.4 s
  let inb = false; if (SQ.seq) { const el2 = clk() - SQ.seq.t, DUR = [150, 130, 140]; let acc = 0, k = 0; while (k < SQ.seq.fr.length && el2 >= acc + DUR[Math.min(k, 2)]) { acc += DUR[Math.min(k, 2)]; k++; }
    if (k < SQ.seq.fr.length) { name = SQ.seq.fr[k]; inb = true; } else SQ.seq = null; }
  // the cheer: one jump (both fists up) on a smooth arc 0.25-0.65 s into the cheer, then a gentle bounce on the one-fist pose
  let lift = 0; if (!inb && SQ.cur === 'cheer') { const ct = (clk() - SQ.since) / 1000 - 0.42; if (ct > 0.35 && ct < 0.95) { const q = (ct - 0.35) / 0.6; lift = Math.sin(q * Math.PI) * 0.06; name = 'cheer_1'; } else if (ct >= 0.95) lift = Math.abs(Math.sin((ct - 0.95) * 3.2)) * 0.008 * Math.exp(-(ct - 0.95) * 0.9); }
  // one smooth body motion per reaction (not a squash per drawing): a small crouch, rise with a slight overshoot, settle, over 0.9 s
  const d = (clk() - SQ.since) / 1000, big = /^(shock|cheer)$/.test(SQ.cur) ? 1 : 0.5, sm = (q) => { q = Math.max(0, Math.min(1, q)); return q * q * (3 - 2 * q); };
  const sy = d < 0.15 ? 1 - 0.03 * big * sm(d / 0.15) : d < 0.5 ? 1 - 0.03 * big + 0.065 * big * sm((d - 0.15) / 0.35) : 1 + 0.035 * big * (1 - sm((d - 0.5) / 0.45));
  const B = { name, sy, sx: 1 / Math.sqrt(sy), lean: (SQ.cur === 'shock' ? -0.035 : SQ.cur === 'cheer' ? 0.025 : 0) * big * Math.sin(Math.min(1, d / 0.9) * Math.PI) }, im = A['man_' + B.name];
  // breath and sway: slow and continuous (never frame swaps)
  const br = 1 + 0.016 * Math.sin(t / 700), h = M.h * br, w = imgW(im, M.h) * (2 - br); B.sway = 0.03 * Math.sin(t / 1100);
  drawBent(im, M.x + (M.w - w) / 2, M.y + M.h - h - lift * M.h, w, h, B); game.manBox = [X(M.x - 0.6), Y(M.y - 0.3), X(M.x + M.w + 0.6), Y(M.y + M.h + 0.1)];
}

function drawStall(t) {
  const S = ST(), RK = rackLayout(port);
  // backdrop: cover the screen, keep the wall and door
  { const im = A.stallbg, k = Math.max(UW / im.width, UH / im.height), w = im.width * k, h = im.height * k, bx = port ? -(w - UW) * 0.15 : (UW - w) / 2, by = (UH - h) * 0.6; img(im, bx, by, w, h);
    // breeze on the painted wall: the hanging vines bend, the herbs in the pots sway (source pixels of art/raw/s1_stallbg.webp)
    const R = (x0, y0, x1, y1) => [[x0, y0, x1 - x0, y1 - y0], [bx + x0 * k, by + y0 * k, (x1 - x0) * k, (y1 - y0) * k]];
    /* Stage 3b (Dave): no background ripples; they waved the wall itself */ }
  if (!port) stallholder(S.man, t); // portrait: drawn after the rack, standing on its awning (below)
  img(A.board, S.prize.x, S.prize.y, S.prize.w, S.prize.h); { const PB = inner('board', S.prize.x, S.prize.y, S.prize.w, S.prize.h); tx('TOP PRIZE', S.prize.x + S.prize.w / 2, S.prize.y + S.prize.h * 0.33, 0.52, '#ffe9b0', 'center', PB); }
  fruit(7, S.prize.x + S.prize.w * 0.2, S.prize.y + S.prize.h * 0.64, Math.min(0.3, S.prize.h * 0.13)); { const PB = inner('board', S.prize.x, S.prize.y, S.prize.w, S.prize.h); tx(MAXW(), S.prize.x + S.prize.w * 0.58, S.prize.y + S.prize.h * 0.66, 0.72, '#ffd34a', 'center', [S.prize.x + S.prize.w * 0.29, PB[1], PB[2] + S.prize.w * 0.02, PB[3]]); }
  { const busy = game.mode === 'busy', P = S.prize, cy0 = P.y + P.h + 0.15, ch = port ? 1.75 : 2.2, idleNow = !game.roundOn && !game.ui && !game.auto && !game.replay, d = pressedNow('signmodes') ? 0.06 : 0;
    img(busy ? A.toggle_red : A.toggle, P.x, cy0 + d, P.w, ch); const IB = inner('toggle', P.x, cy0 + d, P.w, ch), m = MARGIN(), u1 = port ? 0.5 : 0.6, u2 = port ? 0.38 : 0.46;
    tx(busy ? 'BUSY' : 'QUIET', P.x + P.w / 2, IB[1] + m + u1 * 0.35 + u1 * 0.11, u1, '#fff', 'center', IB); tx('STREET', P.x + P.w / 2, IB[3] - m - u2 * 0.35 - u2 * 0.11, u2, '#fff4d6', 'center', IB);
    if (!port) { tx('MODES', P.x + P.w / 2, cy0 + ch + 0.42, 0.58, CREAM, 'center', [P.x - 0.2, cy0 + ch, P.x + P.w + 0.2, cy0 + ch + 0.9]); if (idleNow && game.scene === 'stall' && !game.wipe) hit('signmodes', P.x, cy0, P.w, ch + 0.55, () => openUI('modes')); } }
  // the rack (crates shake when a leg cracks)
  const shake = game.shake ? Math.sin(t / 25) * 0.05 : 0; img(A.rack, RK.x + shake, RK.y, RK.w, RK.h); stallLife(t, RK);
  if (port) { const M = S.man, foot = RK.y + RK.h * 0.022; // Stage 3b (Dave: "floating ... at least standing on the roof"): her boots on the stall's awning ridge, with a contact shadow
    cx.fillStyle = 'rgba(40,20,8,0.35)'; cx.beginPath(); cx.ellipse(X(M.x + M.w / 2), Y(foot), S_(M.w * 0.3), S_(0.12), 0, 0, 6.2832); cx.fill();
    stallholder({ ...M, y: foot - M.h }, t); }
  if ((game.shake && game.shake.col >= 0) || game.lift || game.drop) { const ci = (game.shake || game.lift || game.drop).col, u = Math.min(1, (clk() - ((game.shake || game.lift || game.drop).t)) / 600); const lx = RK.cX(ci), ly = RK.bottom - 0.45; for (let k = 0; k < 3; k++) { const a = 0.6 + k * 0.5; poly([[lx - 0.05, ly], [lx + Math.cos(a) * 0.5 * u, ly + Math.sin(a) * 0.35 * u], [lx + 0.05, ly]], '#2a1208'); } }
  // refills drop in from inside the rack, never over the signs above it (QB carry-in: portrait restock over the prize sign)
  cx.save(); cx.beginPath(); cx.rect(X(RK.x), Y(RK.y + RK.h * 0.15), S_(RK.w), S_(RK.h * 0.85)); cx.clip();
  for (let ci = 0; ci < 5; ci++) for (let ri = 0; ri < 4; ri++) {
    const f = game.grid[ci][ri]; if (!f) continue; let s = 1, a = 1, frame = 0;
    if (f.burst > 0) { const u = (clk() - f.burst) / 650; if (u > 1) continue; s = u < 0.3 ? 1 + u : 1.3 - (u - 0.3) * 1.6; a = u < 0.5 ? 1 : 1 - (u - 0.5) * 2; frame = 2; }
    else if (f.hl && f.k === 7 && game.goldShow) { const u = (clk() - f.hl) / 1000; frame = Math.floor(clk() / 110) % 2 ? 2 : 0; s = 1.18 + 0.12 * Math.sin(u * 9); }
    else if (f.hl) { frame = Math.floor(clk() / 120) % 2 ? 2 : 0; s = 1.1 + 0.1 * Math.sin((clk() - f.hl) / 70); }
    const lift = game.lift && game.lift.col === ci && game.lift.rows.includes(ri), ly = lift ? -0.1 - Math.abs(Math.sin((clk() - game.lift.t) / 160)) * 0.14 : 0;
    if (lift) frame = Math.floor((clk() - game.lift.t) / 160) % 2 ? 1 : 0;
    const dx = game.shake && (game.shake.col === ci || game.shake.col === -1) ? Math.sin(t / 25 + ri) * 0.07 : 0;
    const landing = f.vy === 0 && f.landT && clk() - f.landT < 120; if (landing) frame = 1;
    const idleF = !lift && !f.hl && f.burst < 0 && !landing && Math.floor((t / 700) + ci * 0.37 + ri * 0.61) % 4 === 0 ? 2 : frame;
    const hop = game.goldShow && f.k === 7 ? -Math.abs(Math.sin(clk() / 160)) * 0.18 : 0, ph = ci * 1.7 + ri * 2.9, jig = f.burst < 0 && !lift ? 1 : 0;
    const rip = ((t / 90 - (ci * 4 + ri) * 1.0) % 16 + 16) % 16, rh = rip < 3 ? Math.sin(rip / 3 * Math.PI) : 0; // a hop ripples through the crates
    const br = jig * (0.06 * Math.sin(t / 380 + ph) + 0.1 * rh); fruit(f.k, RK.cX(ci) + dx, RK.cY(f.y) + ly + hop - jig * (0.12 * Math.abs(Math.sin(t / 470 + ph)) + 0.22 * rh), RK.r, jig * 0.13 * Math.sin(t / 760 + ph), s * (1 - br * 0.6), s * (1 + br), idleF, a);
    if (f.burst > 0) { const u = (clk() - f.burst) / 650, fi = Math.min(3, Math.floor(u * 4)); const jim = A[`juice_${fi}_${f.k}`]; if (jim) { const jw = RK.r * 3.2, jh = jw * jim.height / jim.width; img(jim, RK.cX(ci) - jw / 2, RK.cY(f.y) - jh / 2, jw, jh, false, 1 - u * 0.5); } }
  }
  cx.restore();
  for (const D of game.dropAll || []) { if (clk() < D.t) continue; cx.save(); cx.beginPath(); cx.rect(X(0), Y(0), S_(UW), S_(ST().bar.y - 0.05)); cx.clip(); const u = (clk() - D.t) / 1000; D.kinds.forEach((k, i) => { const d = Math.max(0, u - i * 0.08), row = D.rows[i]; fruit(k, RK.cX(D.col) + d * (2.5 + D.col * 0.6), RK.cY(row) + 0.5 * 30 * d * d, RK.r, d * 8, 1, 1, 2); }); cx.restore(); }
  if (game.drop) { cx.save(); cx.beginPath(); cx.rect(X(0), Y(0), S_(UW), S_(S.bar.y - 0.05)); cx.clip(); const u = (clk() - game.drop.t) / 1000; game.drop.kinds.forEach((k, i) => { const d = Math.max(0, u - i * 0.12), row = game.drop.rows[i]; fruit(k, RK.cX(game.drop.col) + d * 4, RK.cY(row) + 0.5 * 30 * d * d, RK.r, d * 8, 1, 1, 2); }); cx.restore(); }
}

// --- life that never stops (QB fix 4): clouds drift in the sky above the roofs, a pigeon on the tall roof pecks and looks about, another
// crosses the sky every few seconds, a butterfly wanders by the bushes. All drawn frames, positions on slow loops of the wall clock.
const lifeImg = (n) => A['life_' + n];
function pigeonFrame(t, k) { const c = (t / 1000 + k * 3.7) % 6; return c < 2.2 ? 'stand' : c < 2.6 ? 'peck' : c < 3.0 ? 'stand' : c < 3.4 ? 'peck' : c < 4.6 ? 'look' : 'stand'; }
// the painted awning's scalloped edge flutters and the vines sway (QB fix 4): thin strips of the painting itself, bent a few pixels.
// The awning only ever bends DOWN, so its copy always covers the original edge (no ghost line). src = pixels in the source image.
function flutter(im, src, dst, t, amp, kind) {
  const [sx, sy, sw, sh] = src, [dx, dy, dw, dh] = dst, N = 28, k = dw / sw;
  if (kind === 'down') for (let i = 0; i < N; i++) { const u = i / N, off = amp * (0.55 + 0.45 * Math.sin(t / 330 + u * 9)) * (0.3 + 0.7 * u); cx.drawImage(im, sx + u * sw, sy, sw / N + 1, sh, X(dx + u * dw), Y(dy + off), S_(dw / N) + 1, S_(dh)); }
  else if (kind === 'plant') for (let i = 0; i < N; i++) { const u = i / N, off = amp * Math.sin(t / 700 + u * 1.5) * (1 - u) * (1 - u); cx.drawImage(im, sx, sy + u * sh, sw, sh / N + 1, X(dx + off), Y(dy + u * dh), S_(dw), S_(dh / N) + 1); }
  else for (let i = 0; i < N; i++) { const u = i / N, off = amp * Math.sin(t / 900 + u * 2.4) * u; cx.drawImage(im, sx, sy + u * sh, sw, sh / N + 1, X(dx + off), Y(dy + u * dh), S_(dw), S_(dh / N) + 1); }
}
function streetLife(t) {
  { const pxw = cam.z / 96; // street image: 96 source px per world unit, drawn from world y -2
  }
  for (let i = 0; i < 4; i++) { const im = lifeImg('cloud_' + (i % 3)), w = 2.6 + (i % 3) * 0.5, h = w * im.height / im.width, x = ((i * 5.5 - t * 0.00018 * (1 + i * 0.25)) % 22 + 22) % 22 - 3; wimg(im, x, -3.25 + (i % 2) * 0.5 - h * 0.3, w, h); }
  { const n = pigeonFrame(t, 0), im = lifeImg('pigeon_' + n), h = 0.5, w = imgW(im, h); if (!port || WY(-1.55 - h) > 3.0) wimg(im, 8.33 - w / 2, -1.55 - h + 0.06, w, h); } // never half-hidden by the phone's top plank
  { const per = 6000, u = (t % per) / per; const fy = -0.9 + Math.floor(t / per) % 3 * 0.35 - Math.sin(u / 0.55 * 6.28) * 0.25; if (u < 0.55 && (!port || WY(fy) > 3.0)) { const v = u / 0.55, im = lifeImg('pigeon_fly_' + (Math.floor(t / 90) % 4)), h = 0.55, w = imgW(im, h); wimg(im, 17 - v * 20, -0.9 + Math.floor(t / per) % 3 * 0.35 - Math.sin(v * 6.28) * 0.25, w, h); } }
  { const im = lifeImg('fly_' + (Math.floor(t / 110) % 2)), h = 0.32, w = imgW(im, h), bx = 6.0 + Math.sin(t / 1700) * 1.2, by = 2.2 + Math.sin(t / 530) * 0.3; wimg(im, bx - w / 2, by - h / 2, w, h); }
}
function stallLife(t, RK) {
  if (port) { const n = pigeonFrame(t, 1), im = lifeImg('pigeon_' + n), h = port ? 0.6 : 0.62, w = imgW(im, h); img(im, RK.x + RK.w * 0.78 - w / 2, RK.y + RK.h * 0.02 - h + 0.12, w, h, true); }
  { const im = lifeImg('fly_' + (Math.floor(t / 110) % 2)), h = 0.34, w = imgW(im, h), S = ST(), bx = (port ? 7.3 : 12.0) + Math.sin(t / 1900) * (port ? 1.1 : 1.6), by = (port ? 5.9 : 5.6) + Math.sin(t / 610) * 0.35; img(im, bx - w / 2, by - h / 2, w, h); }
}
// --- the street: painted background, painted props, sprites
let cam = { z: 1, x: 0, y: 0 };
// Stage 3 (QB 3-Q1): no dead street under a result. Once nothing is moving (fruit at rest, cart down) the camera eases in a few per cent
// on the middle of the view, the ground staying on the bar, and breathes; it lets go the moment a fruit moves again.
function restPush(gy) { const R = game.run; let kt = 1;
  if (R && game.scene === 'street') { const moving = R.fruits.some((f) => f.state === 'free') || (game.cartAnim && clk() - game.cartAnim.t < 1900) || (game.catAnimT && clk() - game.catAnimT < 1750);
    if (moving) game.restT = null; else { if (game.restT == null) game.restT = clk(); const u = Math.min(1, (clk() - game.restT) / 2200); kt = 1 + 0.08 * u * u * (3 - 2 * u) + 0.012 * Math.sin((clk() - game.restT) / 520) * u; } } else game.restT = null;
  game.restK = game.restK === undefined ? kt : game.restK + (kt - game.restK) * Math.min(1, 0.12 * SPEED()); // eases in and out, never snaps
  if (Math.abs(game.restK - 1) < 1e-4) return; const mid = cam.x + UW / cam.z / 2; cam.z *= game.restK; cam.x = mid - UW / cam.z / 2; cam.y = PIT_FLOOR + gy - ST().bar.y / cam.z; }
const PIT_FLOOR = 6.0, LAND_CAMY = PIT_FLOOR + 0.2 - 7.0; // world y of the painted pit floors; landscape bar top 7.4
function streetCam(t) {
  const L = STREET3.land;
  if (!port) { // Stage 2-B: landscape follows the action too (the recipe: a camera that follows the hero through a level bigger than the
    // screen). The half-second preview shows the whole street; then a gentle zoom pans with the fruit (or the middle of the bonus wave).
    const L0 = STREET3.land, R0 = game.run, pre = !R0 || (R0.step < 34 && !game.bonus && game.guide), free = R0 ? R0.fruits.filter((f) => f.state === 'free') : [];
    const fo = game.focus && clk() - game.focus.t < game.focus.dur ? game.focus : null;
    const zt = pre ? 1 : fo ? 1.42 : 1.16, z = game.lz === undefined ? zt : (game.lz += (zt - game.lz) * Math.min(1, 0.04 * SPEED())), viewW = UW / z; game.lz = z;
    let fx = free.length ? free.reduce((a, f) => a + f.body.getPosition().x, 0) / free.length : game.lfx === undefined ? L0.spawn[0] : game.lfx;
    if (!free.length && game.cartAnim && clk() - game.cartAnim.t < 1900) fx = 11.6; if (fo) fx = fo.x; game.lfx = fx;
    const tx = pre ? 0 : Math.max(0, Math.min(L0.W - viewW, fx - viewW * 0.42)); game.lcx = game.lcx === undefined || pre ? tx : game.lcx + (tx - game.lcx) * Math.min(1, 0.05 * SPEED());
    cam = { z, x: Math.max(0, Math.min(L0.W - viewW, game.lcx)), y: PIT_FLOOR + 0.2 - ST().bar.y / z }; restPush(0.2); return; }
  if (game.bonus) { // the bonus: several fruit at once, so one steady zoom that pans with the middle of the fruit in play
    const L0 = STREET3.land, R0 = game.run, free = R0 ? R0.fruits.filter((f) => f.state === 'free') : [], z = 1.5, viewW = UW / z;
    const fx = free.length ? free.reduce((a, f) => a + f.body.getPosition().x, 0) / free.length : (game.camFx === undefined ? L0.spawn[0] : game.camFx); game.camFx = fx;
    const tx = Math.max(0, Math.min(L0.W - viewW, fx - viewW * 0.45)); game.camX = game.camX === null || game.camX === undefined ? tx : game.camX + (tx - game.camX) * Math.min(1, 0.05 * SPEED());
    cam = { z, x: game.camX, y: PIT_FLOOR + 0.25 - ST().bar.y / z }; restPush(0.25); return; } // Stage 2 fix 2: the pit floors sit just above the bet bar, so the houses fill the view, not the earth
  const R = game.run, prev = false && !R, zf = 1.5, zw = UW / L.W;
  let fx = game.camFx === undefined ? 0.6 : game.camFx;
  if (R) { const live = R.fruits.find((f) => f.state === 'free'), waiting = R.fruits.some((f) => f.state === 'wait');
    const landed = [...R.events].reverse().find((e) => (e.type === 'p0' || e.type === 'p1') && R.step - e.step < 36);
    if (live) fx = live.body.getPosition().x; else if (landed) { const pt = L.pits[landed.pit]; fx = (pt.x0 + pt.x1) / 2; } else if (game.cartAnim && clk() - game.cartAnim.t < 1900) fx = 11.6; else if (R.cat.state === 'grab' && game.catPos && (R.step - R.cat.step) < 55) fx = Math.max(2.4, game.catPos[0]); else if (waiting) fx = L.spawn[0]; }
  game.camFx = fx;
  // Stage 1: the fruit sits a third of the way across, so the cat's step and the 0.5x basket land inside the frame (QB point 3)
  const tg0 = [(L.puddle.x0 + L.puddle.x1) / 2, (L.cat.x0 + L.cat.x1) / 2, ...L.pits.map((p) => (p.x0 + p.x1) / 2)].sort((a, b) => a - b).filter((tx) => tx > fx + 0.3).slice(0, 1);
  const span = tg0.length ? tg0[tg0.length - 1] + 0.75 - (fx - 1.6) : 0, zNeed = span > 0 ? UW / span : zf;
  const fo = game.focus && clk() - game.focus.t < game.focus.dur && !(R && R.fruits.some((f) => f.state === 'free')) ? game.focus : null;
  game.zf = game.zf === undefined ? zf : game.zf + ((fo ? 1.85 : Math.max(1.3, Math.min(zf, zNeed))) - game.zf) * (fo ? 0.06 : zNeed < game.zf ? 1 : 0.06); if (fo) fx = fo.x;
  const z = prev ? zw : game.zf, viewW = UW / z;
  // frame: a third of the view behind the fruit when there is room (the cat's step and the 0.5x basket stay in shot), but never so far
  // back that the fruit's next two targets leave the frame (the 0d proof), and never so far forward that the fruit itself leaves it
  const tg = [(L.puddle.x0 + L.puddle.x1) / 2, (L.cat.x0 + L.cat.x1) / 2, ...L.pits.map((p) => (p.x0 + p.x1) / 2)].sort((a, b) => a - b).filter((tx) => tx > fx + 0.3).slice(0, 1);
  const lo = tg.length ? tg[tg.length - 1] + 0.7 - viewW : -99, hi = fx - 1.5;
  const target = fo ? Math.max(0, Math.min(L.W - viewW, fo.x - viewW * 0.5)) : Math.max(0, Math.min(L.W - viewW, Math.min(hi, Math.max(lo, fx - viewW * 0.33))));
  const liveF = R && R.fruits.find((f) => f.state === 'free'); if (liveF && !prev) { const sx = (liveF.body.getPosition().x - (game.camX || 0)) * z; if (R.step - liveF.relStep < 8 || sx < 1.2 || sx > UW * 0.62) game.camX = target; }
  if (game.camX === null || game.camX === undefined || prev) game.camX = target; else game.camX += Math.abs(target - game.camX) > 1.2 ? (target - game.camX) * Math.min(0.6, 0.2 * SPEED()) : (target - game.camX);
  if (fo) game.camX += (target - game.camX) * 0.25; else if (!prev && tg.length) { const hardLo = tg[tg.length - 1] + 0.45 - viewW, hardHi = fx - 1.1; if (hardLo <= hardHi) game.camX = Math.min(hardHi, Math.max(hardLo, game.camX)); }
  // portrait: the street sits low in the frame (no empty band above the bet bar); during the preview the painted street starts under the card
  if (R && R.cat.state === 'grab' && R.cat.x !== undefined && R.step - R.cat.step < 32) { const lo2 = R.cat.x - viewW + 1.7 / z, hi2 = R.cat.x - 1.7 / z; game.camX = Math.min(hi2, Math.max(lo2, game.camX)); } // the cat's steal always well inside the frame
  cam = { z, x: prev ? 0 : Math.max(0, Math.min(L.W - viewW, game.camX)), y: prev ? -2.0 - 0.3 / z : PIT_FLOOR + 0.25 - ST().bar.y / z }; restPush(0.25);
}
const WX = (x) => (x - cam.x) * cam.z, WY = (y) => (y - cam.y) * cam.z; // world -> screen units
const wimg = (im, x, y, w, h, flip, alpha) => img(im, WX(x), WY(y), w * cam.z, h * cam.z, flip, alpha);

function drawStreet(t) {
  const L = STREET3.land, Rn = game.run; streetCam(t);
  rect(0, 0, UW, UH, '#8a5a3a'); rect(0, 0, UW, Math.max(0, WY(-1.9)), '#a9d8f2');
  const BG = game.bonus ? A.festival : A.street; wimg(BG, 0, -2.0, 16, 16 * 1024 / 1536);
  streetLife(t);
  if (!port) { const fx = 3.25, gy = surfaceAt(L, fx, 0) - 0.12, mh = 2.5; stallholder({ x: WX(fx - 0.9), y: WY(gy - mh), w: 1.8 * cam.z, h: mh * cam.z }, t); } // Stage 3b (Dave: "floating"): she stands on the cobbles beside her own stall at the top of the street, feet on the street
  // the cat: frames by state. Asleep on the bench; wakes in the preview when the street is busy; swipes at fruit out of reach; leaps,
  // bites, and runs off LEFT along the street with the fruit in its mouth.
  { const ca = L.cat, cs = Rn ? Rn.cat : { state: 'asleep' }; let px = ca.home[0], foot = ca.home[1], name = 'sleep_' + (Math.floor(t / 800) % 2), flip = false, carry = null, gone = false, run = false;
    if (cs.state === 'ready') { const st = Rn ? Rn.step : 99, pre = st < 34; name = st < 6 ? 'wake_1' : st < 13 ? 'wake_2' : st < 20 ? 'wake' : st < 28 ? 'wake_3' : 'alert'; if (name === 'wake_3') flip = true; /* drawn waking in-betweens */ if (game.swipe && clk() - game.swipe.t < 350) name = 'swipe'; else if (!pre && Rn.fruits.some((f) => f.state === 'free' && Math.abs(f.body.getPosition().x - ca.x0) < 1.8)) name = 'crouch'; }
    if (cs.state === 'grab') { const u = game.catAnimT ? (clk() - game.catAnimT) / 1000 : (Rn.step - cs.step) / 60, look = cs.x - 1.9;
      if (u < 0.26) { const w = u / 0.26; px = ca.home[0] + (cs.x - ca.home[0]) * w; foot = ca.home[1] + (cs.y + 0.55 - ca.home[1]) * w - w * (1 - w) * 1.6; name = w < 0.12 ? 'push' : w < 0.3 ? 'launch' : w < 0.55 ? 'leap' : w < 0.8 ? 'fly' : 'land'; } // drawn pounce in-betweens
      else if (u < 0.44) { px = cs.x; foot = cs.y + 0.55; name = u < 0.32 ? 'bite2' : 'bite'; carry = u < 0.32 ? null : Rn.fruits[cs.fruit]; }
      else if (u < 0.75) { const w = (u - 0.44) / 0.31; px = cs.x + (look - cs.x) * w; foot = cs.y + 0.55 + (surfaceAt(L, px, cs.y - 1) !== null ? Math.min(0.5, surfaceAt(L, px, cs.y - 1) - cs.y - 0.55) * w : 0); name = 'run_' + (Math.floor(u * 12) % 4); carry = Rn.fruits[cs.fruit]; run = true; }
      else if (u < 1.15) { px = look; const g = surfaceAt(L, px, cs.y - 1); foot = g !== null ? g : cs.y + 0.55; name = u < 0.95 ? 'alert' : 'crouch'; flip = true; carry = Rn.fruits[cs.fruit]; } // looks back, smug, prize in mouth
      else { const w = Math.min(1, (u - 1.15) / 0.55), g = surfaceAt(L, look, cs.y - 1), f0 = g !== null ? g : cs.y + 0.55; px = look + (ca.exit[0] - look) * w; foot = f0 + (ca.exit[1] - f0) * w; name = 'run_' + (Math.floor(u * 14) % 4); carry = Rn.fruits[cs.fruit]; run = true; gone = w >= 1; } }
    game.catPos = [px, foot - 0.5];
    if (game.catPose) name = game.catPose; // tools/posestrips.mjs
    if (!gone) { const B = poseBend('cat', name, /^(run|sleep|push|launch|leap|fly|land|bite|wake)/.test(name)), im = A['cat_' + B.name];
      // Stage 3b (Dave: "the cat ... is floating"): every pose at ONE scale (210 source px per world unit, as the main sheet) and dropped by
      // its own measured empty space under the paws, so the paws touch the bench; a contact shadow whenever it is standing on something
      const h = im.height / 210, w = imgW(im, h), gap = (CAT_GAP[B.name] || 0) * h, left = px - w / 2, air = /^(leap|fly|launch)/.test(B.name);
      if (!air) { cx.fillStyle = 'rgba(40,20,8,0.3)'; cx.beginPath(); cx.ellipse(X(WX(px)), Y(WY(foot)), S_(w * 0.36 * cam.z), S_(0.07 * cam.z), 0, 0, 6.2832); cx.fill(); }
      drawBent(im, WX(left), WY(foot - h + gap), w * cam.z, h * cam.z, B, flip);
      if (carry) { const mx = run ? left + w * 0.1 : flip ? left + w * 0.1 : left + w * 0.9; const q = { x: mx, y: foot - h * 0.42 }; fruit(carry.kind, WX(q.x), WY(q.y), carry.r * 0.75 * cam.z, 0); if (game.chk) game.chk.ids.push(cs.fruit); }
      game.catBox = [WX(left), WY(foot - h), WX(left + w), WY(foot)]; game.catBoxPx = [X(WX(left - 0.5)), Y(WY(foot - h - 0.4)), X(WX(left + w + 0.5)), Y(WY(foot + 0.15))]; if (cs.state === 'asleep' && /^sleep/.test(name)) text('z', WX(px + 0.65), WY(foot - 1.0 - Math.sin(t / 400) * 0.08), 0.36 * cam.z, '#fff4d6'); } }
  // fruit: shadow, rotation from the roll, squash on hits, a stretch frame when flying fast; speed streaks before the puddle so its rule
  // reads (fast skips, slow sinks); the splat is a big wet juice burst
  if (Rn && !game.bonus && Rn.step < 30 && Rn.fruits[0].state === 'wait') { const f = Rn.fruits[0], u = clk() / 1000, sq = 0.12 * Math.abs(Math.sin(u * 14)); fruitDyn(f.kind, WX(L.spawn[0] - 0.15 + Rn.step * 0.005), WY(L.spawn[1] + 0.05), f.r * cam.z, Math.sin(u * 11) * 0.3, 0, 1, sq, 0, f, 3.3 * Math.cos(u * 11)); }
  // Stage 3b (Dave 1): a basket is two layers. The whole basket is drawn here, behind the fruit; its front wall and plaque go on top
  // after the fruit, so a caught fruit sits IN it. A fruit in a basket rests with its centre below the front rim, clipped at the bottom.
  for (const pt of L.pits) { if (pt.cart) continue; const G = basketG(pt); drawBent(G.im, WX((pt.x0 + pt.x1) / 2 - G.w / 2), WY(G.top - G.bounce), G.w * cam.z, G.h * cam.z, { sx: 1 + G.wob, sy: 1 - G.wob * 0.7, lean: 0 }); }
  if (Rn) for (const f of Rn.fruits) {
    if (f.state === 'wait' || f.out === 'cat' || f.state === 'cart' || f.out === 'cart') continue;
    if (f.out === 'splat') { const e = Rn.events.find((q) => q.k === f.k && q.type === 'splat'), age = (clk() - (f.splatT || clk())) / 1000, wl = L.puddle.y + 0.02; // water line
      if (age < 0.9) { const d = Math.min(1, age / 0.75), cyw = wl - f.r + d * f.r * 2.3, rot = Math.sin(age * 18) * 0.25 * (1 - d);
        cx.save(); cx.beginPath(); cx.rect(X(0), Y(0), S_(UW), Y(WY(wl)) - Y(0)); cx.clip(); fruit(f.kind, WX(e.x), WY(cyw), f.r * cam.z, rot, 1 + 0.12 * Math.sin(age * 20) * (1 - d), 1 - 0.1 * Math.sin(age * 20) * (1 - d), 0); cx.restore(); }
      for (let b = 0; b < 4; b++) { const ba = age - 0.15 - b * 0.16; if (ba < 0 || ba > 0.45) continue; const im = A['water_' + Math.min(3, Math.floor(ba * 9))], bw = 0.5 + b * 0.05, bh = bw * im.height / im.width; wimg(im, e.x - bw / 2 + (b % 2 ? 0.25 : -0.2), wl - bh * 0.8 - ba * 0.4, bw, bh); }
      { const ga = age - 0.78; if (ga >= 0 && ga < 0.45) { const im = A['water_' + Math.min(3, Math.floor(ga * 9))], gw = 1.4, gh = gw * im.height / im.width; wimg(im, e.x - gw / 2, wl - gh * 0.85, gw, gh); } }
      continue; }
    let x, y, a, frame = 0;
    if (f.state === 'basket') { const pt = L.pits[f.pit], s = f.slot || 0, G = basketG(pt); const row = Math.floor(s / 3), col = s % 3; x = (pt.x0 + pt.x1) / 2 + [0, -0.27, 0.27][col] + (row % 2 ? 0.13 : 0); y = G.rest - G.bounce - row * 0.3 + (col ? 0.04 : 0); /* Stage 3b (Dave: full bonus baskets): a tidy heap, three across, each row resting on the one below */ a = f.restA + 0.09 * Math.sin(clk() / 230 + (s || 0) * 1.3); }
    else { const p = f.body.getPosition(); x = p.x; y = p.y; a = f.body.getAngle(); const v = f.body.getLinearVelocity(), sp = Math.hypot(v.x, v.y);
      const hs = f.hitStep > 0 ? Rn.step - f.hitStep : 99; frame = hs < 6 ? 1 : sp > 6 ? 2 : 0;
      // the puddle's rule, visible before it: fast fruit gets speed streaks, slow fruit wobbles
      const pu = L.puddle, before = x > pu.x0 - 2.2 && x < pu.x1 && y < pu.yMax;
      if (before && sp > 2.6) { for (let k = 1; k <= 3; k++) { const bx = x - (v.x / sp) * (f.r + 0.25 * k), by = y - (v.y / sp) * (f.r + 0.25 * k) + (k - 2) * 0.16; cx.strokeStyle = 'rgba(255,248,230,.85)'; cx.lineWidth = S_(0.07 * cam.z); cx.beginPath(); cx.moveTo(X(WX(bx)), Y(WY(by))); cx.lineTo(X(WX(bx - (v.x / sp) * 0.45)), Y(WY(by - (v.y / sp) * 0.45))); cx.stroke(); } }
      if (before && sp < 2.6 && sp > 0.2) frame = Math.floor(Rn.step / 5) % 2 ? 1 : 0; }
    // in a pit: hide the part below the basket rim
    const inPit = f.state === 'basket' || L.pits.some((pt) => !pt.cart && x > pt.x0 && x < pt.x1 && y > Math.min(pt.yTop, pt.yFar) - f.r);
    if (f.state === 'free' && !inPit) { const gy = surfaceAt(L, x, y); if (gy !== null) { const h = gy - y - f.r, al = Math.max(0, 0.4 - h * 0.1); cx.fillStyle = `rgba(40,20,8,${al})`; cx.beginPath(); cx.ellipse(X(WX(x)), Y(WY(gy)), S_(f.r * 0.85 * cam.z), S_(0.1 * cam.z), 0, 0, 6.2832); cx.fill(); } }
    // a fruit falling into a basket stops at the basket's depth (the physics carries on to the pit floor out of sight)
    const bp = L.pits.find((pt) => !pt.cart && x > pt.x0 - 0.05 && x < pt.x1 + 0.05 && (f.state === 'basket' ? pt === L.pits[f.pit] : y > Math.min(pt.yTop, pt.yFar) - f.r * 0.5)), pitClip = !!bp;
    if (bp && f.state === 'free') { const G = basketG(bp); y = Math.min(y, G.rest - G.bounce); }
    // clip: anything above the rim shows (the heap); below the rim only the basket's inside shows, so nothing sticks out of its sides or bottom
    if (pitClip) { const G = basketG(bp), mx = (bp.x0 + bp.x1) / 2, iw = G.w * 0.45, rimY = G.rim - G.bounce; cx.save(); cx.beginPath();
      cx.rect(X(WX(mx - 3)), Y(WY(rimY - 6)), S_(6 * cam.z), S_(6 * cam.z)); const by = G.top + G.h * 0.84 - G.bounce, bw = G.w * 0.33; cx.moveTo(X(WX(mx - iw)), Y(WY(rimY - 0.01))); cx.lineTo(X(WX(mx + iw)), Y(WY(rimY - 0.01))); cx.lineTo(X(WX(mx + bw)), Y(WY(by))); cx.lineTo(X(WX(mx - bw)), Y(WY(by))); cx.closePath(); cx.clip(); } /* below the rim: the basket's tapering inside */
    if (f.state === 'free') { const v = f.body.getLinearVelocity(), sp = Math.hypot(v.x, v.y);
      if (f.hitStep > 0 && f.hitStep !== f._seen && f.hit > 0.35) { f._seen = f.hitStep; f.sqT = clk(); f.sqA = Math.min(0.3, 0.1 + f.hit * 0.05); (game.puffs = game.puffs || []).push({ x, y: y + f.r * 0.92, t: clk(), s: 0.6 + Math.min(0.6, f.hit * 0.15), k: f.kind }); }
      const su = f.sqT ? (clk() - f.sqT) / 300 : 9, sq = su < 1 ? f.sqA * Math.exp(-4.5 * su) * Math.cos(su * 10) : 0, st = sq > 0.03 ? 1 : 1 + Math.min(0.2, sp * 0.02);
      fruitDyn(f.kind, WX(x), WY(y), f.r * cam.z, a, Math.atan2(v.y, v.x), st, sq, sq > 0.12 ? 1 : 0, f, f.body.getAngularVelocity()); }
    else fruit(f.kind, WX(x), WY(y), f.r * cam.z, a, 1, 1, frame);
    if (pitClip) cx.restore();
    if (game.chk) game.chk.ids.push(f.k);
  }
  // contact puffs: a dust cloud (the cream juice splat recoloured to dust) with a few drops of the fruit's own juice on hard hits
  game.puffs = (game.puffs || []).filter((q) => clk() - q.t < 340);
  for (const q of game.puffs) { const u = (clk() - q.t) / 340, fi = Math.min(3, Math.floor(u * 4)), im = A['dust_' + fi], w = q.s * (0.8 + u * 0.6), h = w * im.height / im.width; wimg(im, q.x - w / 2, q.y - h * 0.75 - u * 0.15, w, h, false, 1 - u * 0.6);
    if (q.s > 0.9) { const jm = A[`juice_${fi}_${q.k}`], jw = q.s * 0.55; wimg(jm, q.x - jw / 2 + 0.15, q.y - jw * 0.9 - u * 0.2, jw, jw * jm.height / jm.width, false, 1 - u); } }
  // baskets set into the pits (in front of the fruit), values on painted plaques
  for (const pt of L.pits) { if (pt.cart) continue; const G = basketG(pt), { w, h, top, bounce, wob } = G, fl = G.fl;
    drawBent(G.front, WX((pt.x0 + pt.x1) / 2 - w / 2), WY(top - bounce), w * cam.z, h * cam.z, { sx: 1 + wob, sy: 1 - wob * 0.7, lean: 0 });
    const pw = Math.min(1.15, w * 0.72), ph = pw * 0.58; wimg(A.plaque_m, (pt.x0 + pt.x1) / 2 - pw / 2, top + h * 0.38 - bounce, pw, ph);
    text(pt.label, WX((pt.x0 + pt.x1) / 2), WY(top + h * 0.38 + ph * 0.52 - bounce), 0.5 * cam.z, fl ? '#ffe36b' : '#fff'); }
  // the 10x/25x crate on the painted shelf; the cart in the painted winch pit: a fruit that lands in it is hoisted up and tipped in
  // Stage 3b (Dave 2 and 3): the cart is levered up LEVEL on its rope (rope from the wheel over the top beam) until its lip clears the
  // crate, then tilts to the RIGHT about its right-hand bottom corner; the fruit rolls out over the lip and drops INTO the crate, behind
  // its front boards, and settles there. The cart never tilts left and the fruit never leaves the cart before the tilt.
  { const tr = L.pits.find((p) => p.cart), C = L.crate10, ca = game.cartAnim, u = ca ? (clk() - ca.t) / 1000 : 9;
    const ch = C.w * A.crate.height / A.crate.width, cy0 = C.shelfY - ch, cf = game.crateFlash && clk() - game.crateFlash < 600, cb = cf ? Math.sin((clk() - game.crateFlash) / 600 * Math.PI) * 0.15 : 0;
    const ease = (q) => { q = Math.max(0, Math.min(1, q)); return q * q * (3 - 2 * q); };
    const cw = 1.2, cht = cw * A.cart.height / A.cart.width, BEAM = [C.drum[0] - 0.05, 1.72], fr = 0.42, cIn = [C.x + C.w * 0.5, cy0 + ch * 0.36]; // pulley under the beam; fruit rest in the crate
    const lift = u < 0.55 ? ease(u / 0.55) : u < 1.35 ? 1 : u < 1.9 ? 1 - ease((u - 1.35) / 0.55) : 0, tilt = u < 0.55 ? 0 : u < 0.78 ? ease((u - 0.55) / 0.23) * 0.62 : u < 1.15 ? 0.62 : u < 1.35 ? 0.62 * (1 - ease((u - 1.15) / 0.2)) : 0;
    const du = game.cartDip ? (clk() - game.cartDip) / 450 : 9, dip = du < 1 ? Math.sin(du * Math.PI) * 0.16 * (1 - du * 0.4) : 0; // sags on its rope as the fruit drops in
    const restY = tr.yFloor - cht, upY = BEAM[1] + 0.12, x0 = tr.x0 + (tr.x1 - tr.x0 - cw) / 2, y0 = restY + (upY - restY) * lift + dip, px = x0 + cw, py = y0 + cht; // pivot: right-hand bottom corner
    const rot = (lx, ly) => [px + lx * Math.cos(tilt) - ly * Math.sin(tilt), py + lx * Math.sin(tilt) + ly * Math.cos(tilt)]; // cart-local (from the pivot) to world, tilted clockwise
    const hook = rot(-cw / 2, -cht);
    // rope: wheel -> pulley under the beam -> the cart's top; twist marks run along it as it winds
    cx.strokeStyle = '#6b4a2a'; cx.lineWidth = Math.max(1.5, S_(0.06 * cam.z)); cx.beginPath(); cx.moveTo(X(WX(C.drum[0])), Y(WY(C.drum[1] - 0.45))); cx.lineTo(X(WX(BEAM[0])), Y(WY(BEAM[1]))); cx.lineTo(X(WX(hook[0])), Y(WY(hook[1]))); cx.stroke();
    { const L2 = Math.hypot(hook[0] - BEAM[0], hook[1] - BEAM[1]), ph = (y0 * 4) % 0.5; cx.strokeStyle = '#3a2410'; cx.lineWidth = Math.max(1, S_(0.05 * cam.z));
      for (let m = ph; m < L2; m += 0.5) { const q = m / L2, rx = BEAM[0] + (hook[0] - BEAM[0]) * q, ry = BEAM[1] + (hook[1] - BEAM[1]) * q; cx.beginPath(); cx.moveTo(X(WX(rx - 0.05)), Y(WY(ry - 0.04))); cx.lineTo(X(WX(rx + 0.05)), Y(WY(ry + 0.04))); cx.stroke(); } }
    { const wh = A.wheel_handle; if (wh) { const rw = 0.5, wr = (restY - y0) / 0.32; // the winch wheel turns as the rope winds (Stage 3)
        const sc = 2 * rw * cam.z / 238; cx.save(); cx.translate(X(WX(C.drum[0])), Y(WY(C.drum[1]))); cx.rotate(-wr); cx.drawImage(wh, -S_(125 * sc), -S_(125 * sc), S_(268 * sc), S_(250 * sc)); cx.restore(); } }
    // the crate: back, then the fruit in it, then its front boards and the number (Dave 3: the fruit sits IN the crate)
    wimg(A.crate, C.x, cy0 - cb, C.w, ch);
    const lip = rot(-0.12, -cht - fr * 0.55); // where the fruit leaves the cart, over the right lip
    let fx = null, fy = null, fa = 0;
    if (ca && u >= 0.84 && u < 1.2) { const w = (u - 0.84) / 0.36; fx = lip[0] + (cIn[0] - lip[0]) * w; fy = lip[1] + (cIn[1] - lip[1]) * w * w - Math.sin(w * Math.PI) * 0.12; fa = w * 5; } // rolls off the lip and drops in
    else if (ca && u >= 1.2) { const d = u - 1.2, hop = Math.abs(Math.sin(d * Math.PI * 3)) * 0.16 * Math.exp(-d * 4); fx = cIn[0]; fy = cIn[1] - hop; fa = 5 + Math.sin(d * 6) * 0.15 * Math.exp(-d * 2); }
    if (fx !== null) { if (game.chk) game.chk.ids.push(ca.k); cx.save(); cx.beginPath(); cx.rect(X(WX(C.x - 6)), Y(WY(cy0 - 6 - cb)), S_(12 * cam.z), S_((ch * 0.97 + 6) * cam.z)); cx.clip(); fruit(ca.kind, WX(fx), WY(fy - cb), fr * cam.z, fa); cx.restore(); }
    if (A.crate_front) wimg(A.crate_front, C.x, cy0 - cb, C.w, ch);
    text((game.bonus ? game.bonus.mult : cartMult()) + 'x', WX(C.x + C.w * 0.5), WY(cy0 + ch * 0.55 - cb), 0.6 * cam.z, cf ? '#ffe36b' : '#fff');
    // the cart, tilted about its right-hand bottom corner; the fruit rides inside it (half showing over the side) until it rolls out
    cx.save(); cx.translate(X(WX(px)), Y(WY(py))); cx.rotate(tilt);
    if (ca && u < 0.84) { const slide = Math.min(1, tilt / 0.62) * cw * 0.3; fruit(ca.kind, (-cw / 2 + slide) * cam.z, -(cht + 0.02) * cam.z, fr * cam.z, slide * 2); if (game.chk) game.chk.ids.push(ca.k); }
    cx.drawImage(A.cart, -S_(cw * cam.z), -S_(cht * cam.z), S_(cw * cam.z), S_(cht * cam.z)); cx.restore(); }
  // puddle splashes (fruit going through) on the painted puddle
  for (const sp of (game.splashes || [])) { const age = (clk() - sp.t) / 1000; if (age > 0.5) continue; const fi = Math.min(3, Math.floor(age * 8)), im = A['water_' + fi], w = 1.3, h = w * im.height / im.width; wimg(im, sp.x - w / 2, sp.y - h * 0.85, w, h); }
  // preview: the whole street with its targets named on painted boards, before the first fruit leaves
  if (Rn && Rn.step < 34 && !game.bonus && game.guide) { const tag = (wx, wy, t2, col) => { const sz = port ? 0.42 : 0.42, bw = port ? 2.9 : 2.6, bh = sz * 2.0, x = Math.min(Math.max(WX(wx), bw / 2), UW - bw / 2), y = WY(wy); img(A.board, x - bw / 2, y - bh / 2, bw, bh); text(t2, x, y, sz, col); };
    const tr = L.pits.find((p) => p.cart); if (!port) { tag(L.crate10.x + L.crate10.w / 2, L.crate10.shelfY - 1.7, 'CART ' + cartMult() + 'x', '#ffe36b');
    tag((L.puddle.x0 + L.puddle.x1) / 2, L.puddle.y - 1.25, 'PUDDLE', '#cfe6ff');
    tag(L.cat.home[0], L.cat.home[1] - 1.7, Rn.cat.state === 'asleep' ? 'CAT ASLEEP' : 'CAT AWAKE!', Rn.cat.state === 'asleep' ? '#fff4d6' : '#ffb0a0'); }
    }
  // still in the crate / spill so far
  if (game.bonus) { drawBonusHud(Rn); return; }
  if (Rn && port && game.guide && Rn.step < 150) { img(A.board, 0.2, 0.15, UW - 0.4, 2.65); const IB = inner('board', 0.2, 0.15, UW - 0.4, 2.65);
    tx('ON THE STREET', UW / 2, 0.8, 0.46, '#ffe36b', 'center', [IB[0], IB[1], IB[2], 1.25]);
    tx('PUDDLE · ' + (Rn.cat.state === 'asleep' ? 'CAT ASLEEP' : 'CAT STEALS') + ' · ' + MV('p0') + 'x', UW / 2, 1.55, 0.36, '#fff4d6', 'center', [IB[0], 1.2, IB[2], 1.95]);
    tx('CART ' + cartMult() + 'x · ' + MV('p1') + 'x BASKET', UW / 2, 2.2, 0.36, '#fff4d6', 'center', [IB[0], 1.9, IB[2], IB[3]]); }
  else if (Rn && port) { const left = Rn.fruits.filter((f) => f.state === 'wait'); img(A.board, 0.2, 0.15, UW - 0.4, 2.65);
    text(left.length ? 'STILL TO SPILL' : 'CRATE EMPTY', 2.55, 0.75, 0.4, '#fff4d6'); left.forEach((f, i) => fruit(f.kind, 1.3 + i * 1.5, 1.85, 0.6, 0));
    text('SPILL SO FAR', 6.7, 0.75, 0.4, '#fff4d6'); text((game.spillWin || 0).toFixed(2), 6.7, 1.85, 0.8, game.spillWin > 0 ? '#ffe36b' : '#fff'); }
  game.nextBoard = null; const focusOn = (game.focus && clk() - game.focus.t < game.focus.dur) || (Rn && Rn.cat.state === 'grab');
  if (Rn && !port && !focusOn) { const left = Rn.fruits.filter((f) => f.state === 'wait'); const nbr = [0.12, 0.08, 0.12 + 1.9 + left.length * 1.0, 1.13], cb = game.catBox, hit = cb && cb[0] < nbr[2] && cb[2] > nbr[0] && cb[1] < nbr[3] && cb[3] > nbr[1];
    if (left.length && !hit) { game.nextBoard = nbr; img(A.board, 0.12, 0.08, 1.9 + left.length * 1.0, 1.05); text('NEXT', 0.75, 0.6, 0.42, '#fff4d6'); left.forEach((f, i) => fruit(f.kind, 1.85 + i * 1.0, 0.6, 0.4, 0)); } }
}

// --- Stage 2: the bar set. Painted bet bar (standard layout, designed at 400x225), the corner INFO / SOUND buttons, and the menus on a
// painted notice: MODES (QUIET / BUSY / the TIP THE WHOLE STALL buy), CONFIRM, AUTOPLAY, RULES (paged), BET REPLAY.
// Every word goes through tx(), which fits it inside the inner plate it sits on (the dark panel, the green pill, the cream paper) with a
// margin, and, when the text check is on (window.__tcheck), logs its drawn box, its plate and its cap height for tools/barshots.mjs.
const BOX = { panel_l: [0.056, 0.154, 0.941, 0.821], panel_m: [0.088, 0.154, 0.91, 0.821], panel_s: [0.126, 0.154, 0.853, 0.821], toggle: [0.091, 0.132, 0.911, 0.831],
  board: [0.15, 0.13, 0.85, 0.87], notice_w: [0.091, 0.121, 0.906, 0.84], notice_t: [0.162, 0.106, 0.824, 0.874], btn: [0.13, 0.13, 0.87, 0.85], spin: [0.1, 0.14, 0.9, 0.9] };
const inner = (name, x, y, w, h) => { const b = BOX[name]; return [x + w * b[0], y + h * b[1], x + w * b[2], y + h * b[3]]; };
const MARGIN = () => 4.25 / sc; // 4.5 px of clear plate around every word, at every size
const INK = '#3a1d0c', CREAM = '#fff4d6', GOLD = '#ffd34a', PALE = '#f3d9a8';
const SCREEN = () => [0, 0, UW, UH];
let PAPER = null; // the cream paper of the open notice (the plate for every word written on it)
let HITS = [];
// text fitted to its plate: shrinks until the word, its outline and the margin fit the plate's width
function tx(t, x, y, u, col = '#fff', align = 'center', box = SCREEN(), ink = INK) {
  t = SOC(t); if (!t) return u; const m = MARGIN(); let size = u;
  const avail = align === 'center' ? Math.min(x - box[0], box[2] - x) * 2 - 2 * m : align === 'left' ? box[2] - m - x : x - box[0] - m;
  cx.font = FONT(size); cx.textAlign = align; const wOf = (s) => { cx.font = FONT(s); const q = cx.measureText(t), half = align === 'center' ? 2 * Math.max(q.actualBoundingBoxLeft, q.actualBoundingBoxRight) : q.actualBoundingBoxLeft + q.actualBoundingBoxRight; return half / sc + Math.max(2.5 / sc, s * 0.22) + 0.6 / sc; };
  for (let k = 0; k < 12 && wOf(size) > avail; k++) size *= Math.max(0.6, avail / wOf(size)) * 0.99;
  // and its height (glyphs + outline) inside the plate: shrink if the plate is too short, then keep the line inside it
  if (ink === null && PAPER) box = [box[0], Math.min(box[1], PAPER[1]), box[2], Math.max(box[3], PAPER[3])]; // words on the paper: the paper is the plate
  const ext = (s) => { cx.font = FONT(s); const q = cx.measureText(t), lw = (ink === null ? 0 : Math.max(2.5 / sc, s * 0.22) / 2) + 0.3 / sc; return [q.actualBoundingBoxAscent / sc + lw, q.actualBoundingBoxDescent / sc + lw]; };
  for (let k = 0; k < 12; k++) { const [a, d] = ext(size), room = box[3] - box[1] - 2 * m; if (a + d <= room) break; size *= Math.max(0.6, room / (a + d)) * 0.99; }
  { const [a, d] = ext(size); y = Math.min(Math.max(y, box[1] + m + a), box[3] - m - d); }
  if (ink === null) { cx.font = FONT(size); cx.textAlign = align; cx.textBaseline = 'middle'; cx.fillStyle = col; cx.fillText(t, X(x), Y(y)); }
  else text(t, x, y, size, col, align);
  if (game.tlog) { cx.font = FONT(size); cx.textAlign = align; cx.textBaseline = 'middle'; const mm = cx.measureText(t), H_ = cx.measureText('H'), lw = ink === null ? 0 : Math.max(2.5, S_(size * 0.22)) / 2;
    game.tlog.push({ ui: !!PAPER, t, r: [X(x) - mm.actualBoundingBoxLeft - lw, Y(y) - mm.actualBoundingBoxAscent - lw, X(x) + mm.actualBoundingBoxRight + lw, Y(y) + mm.actualBoundingBoxDescent + lw].map((v) => +v.toFixed(1)),
      box: box.map((v, i) => +(i % 2 ? Y(v) : X(v)).toFixed(1)), cap: +(H_.actualBoundingBoxAscent + H_.actualBoundingBoxDescent).toFixed(1), screen: [X(0), Y(0), X(UW), Y(UH)].map((v) => +v.toFixed(1)) }); }
  return size;
}
// word-wrapped paragraph inside [x, x + w]; returns the y under it
function para(t, x, y, w, u, col = INK, box, lineH = 1.3, ink = null) {
  cx.font = FONT(u); const words = SOC(t).split(' '), lines = []; let cur = '';
  for (const wd of words) { const tryS = cur ? cur + ' ' + wd : wd; if (cx.measureText(tryS).width / sc + 2 * MARGIN() > w && cur) { lines.push(cur); cur = wd; } else cur = tryS; }
  if (cur) lines.push(cur);
  for (const ln of lines) { tx(ln, x, y + u * 0.55, u, col, 'left', box || [x - MARGIN() - 1.5 / sc, y - u, x + w, y + u * 2], ink); y += u * lineH; }
  return y;
}
const hit = (id, x, y, w, h, fn, layer = 'bar') => HITS.push({ id, x, y, w, h, fn, layer });
const pressedNow = (id) => game.press === id && (game.clock || 0) - game.pressT < 180;
// a square wooden button with a painted icon; its label sits under it on the plank (or the paper), inside its own slot
function sqBtn(id, x, y, s, icon, label, fn, opt = {}) {
  const on = opt.on !== false, d = pressedNow(id) ? s * 0.06 : 0, lit = opt.lit;
  img(lit ? A.btn_lit : A.btn, x, y + d, s, s, false, on ? 1 : 0.5);
  const ic = A['ic_' + icon]; if (ic) { const iw = s * 1.02, ih = iw * ic.height / ic.width; img(ic, x + (s - iw) / 2, y + d + (s - ih) / 2 + s * 0.02, iw, ih, false, on ? 1 : 0.55); }
  if (opt.num !== undefined) tx(opt.num, x + s / 2, y + d + s * 0.48, s * 0.44, '#fff', 'center', [x + s * 0.03, y + d + s * 0.05, x + s * 0.97, y + d + s * 0.92]);
  if (label) { const sl = opt.slot || [x - 0.1, x + s + 0.1], ly = opt.ly !== undefined ? opt.ly : y + s + opt.lu * 0.6; tx(label, (sl[0] + sl[1]) / 2, ly, opt.lu, lit ? GOLD : CREAM, 'center', [sl[0], opt.ltop !== undefined ? opt.ltop : y + s, sl[1], opt.lbot !== undefined ? opt.lbot : UH]); }
  if (on && fn) hit(id, x, y, s, s, fn, opt.layer);
}
// a pill button (painted green or red sign) with its word inside the pill
function pill(id, x, y, w, h, word, fn, red = false, opt = {}) {
  const d = pressedNow(id) ? h * 0.06 : 0; img(red ? A.toggle_red : A.toggle, x, y + d, w, h, false, opt.on === false ? 0.5 : 1);
  tx(word, x + w / 2, y + d + h * 0.48, opt.u || h * 0.42, '#fff', 'center', inner('toggle', x, y + d, w, h));
  if (fn && opt.on !== false) hit(id, x, y, w, h, fn, opt.layer || 'ui');
}
const FLOOR = () => (port ? 10.2 : 8.2 * sc / 25) / 0.7 / sc; // font size (units) whose capitals are the floor: 8 px at 400x225, 10 px on a phone
function moneyFit(v, box, u) { const full = typeof v === 'number' ? money(v) : String(v); if (typeof v !== 'number') return full; const avail = box[2] - box[0] - 2 * MARGIN(), f = FLOOR();
  cx.font = FONT(f); const w = (t) => cx.measureText(t).width / sc + f * 0.22 + 1 / sc; if (w(full) <= avail) return full;
  const dn = (q, d) => (Math.floor(q * 10 ** d) / 10 ** d).toFixed(d); // shortened amounts round DOWN, never show more than there is
  return v >= 1e6 ? dn(v / 1e6, 2) + 'M' : v >= 1e5 ? dn(v / 1e3, 1) + 'K' : v >= 1e3 ? dn(v / 1e3, 2) + 'K' : full; }
function panel(name, x, y, w, h, label, val, pulse, lu, vu, under) {
  name = 'panel_l'; { const bb = inner(name, x, y, w, h); val = moneyFit(val, bb, vu); }
  if (under) { img(A[name], x, y, w, h); const b = inner(name, x, y, w, h), pu = pulse ? Math.max(0, 1 - (clk() - pulse) / 350) : 0;
    tx(val, x + w / 2, (b[1] + b[3]) / 2 + vu * 0.05, vu * (1 + 0.12 * pu), pu > 0 ? '#ffe36b' : '#fff', 'center', b, null);
    tx(label, x + w / 2, under.y, lu, CREAM, 'center', [x - 0.05, under.top, x + w + 0.05, UH]); return; } img(A[name], x, y, w, h); const b = inner(name, x, y, w, h), pu = pulse ? Math.max(0, 1 - (clk() - pulse) / 350) : 0, m = MARGIN();
  const ih = b[3] - b[1], capL = lu * 0.94, capV = vu * 0.97, gap = Math.max(0, ih - 2 * m - capL - capV) / 3;
  tx(label, x + w / 2, b[1] + m + gap + capL / 2 + lu * 0.04, lu, PALE, 'center', b);
  tx(val, x + w / 2, b[3] - m - gap - capV / 2 + vu * 0.04, vu * (1 + 0.15 * pu), pu > 0 ? '#ffe36b' : '#fff', 'center', b);
}
let BETS = [0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100];
const MODES = {
  quiet: { name: 'QUIET STREET', cardName: 'QUIET STREET', lines: ['cat sleeps', 'cart pays 10x'], short: 'cat sleeps · cart 10x', line: 'cat asleep · cart pays 10x', cost: 1, rtp: '96.50%', max: '2,100x', card: 'card_quiet' },
  busy: { name: 'BUSY STREET', cardName: 'BUSY STREET', lines: ['cat steals', 'cart pays 25x'], short: 'cat steals · cart 25x', line: 'cat steals · cart pays 25x', cost: 1, rtp: '96.50%', max: '2,100x', card: 'card_busy' },
  tip: { name: 'TIP THE WHOLE STALL', cardName: 'TIP THE STALL', lines: ['all 20 fruit', 'cart climbs'], short: 'all 20 fruit roll', line: 'bonus: all 20 fruit roll', cost: 50, rtp: '96.50%', max: '2,100x', card: 'card_tip', buy: true },
};
const money = (v) => v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const idle = () => !game.roundOn && !game.ui && !game.auto;
function betStep(d) { const i = BETS.indexOf(game.bet); const j = Math.max(0, Math.min(BETS.length - 1, (i < 0 ? 3 : i) + d)); game.bet = BETS[j]; sfx('click', 0.5); }

function drawBar(t) {
  const B = ST().bar, rep = !!game.replay, busy = !!game.roundOn, act = !busy && !game.auto && !rep;
  img(A.plank, -0.2, B.y - 0.05, UW + 0.4, B.h + 0.15);
  const spinBtn = (x, y, s) => { const pr = pressedNow('spin') || (busy && !game.auto); img(pr ? A.spin_down : A.spin, x, y + (pr ? s * 0.04 : 0), s, s, false, act || busy ? 1 : 0.6);
    tx('SPIN', x + s / 2, y + s * 0.5 + (pr ? s * 0.04 : 0), s * 0.3, '#fff', 'center', inner('spin', x, y, s, s)); if (act) hit('spin', x, y, s, s, () => spinPress()); };
  const autoBtn = (x, y, s, opt) => { if (game.auto) sqBtn('auto', x, y, s, 'stop', 'STOP ' + game.auto.left, () => { game.auto.stop = true; }, opt); else sqBtn('auto', x, y, s, 'auto', 'AUTO', () => openUI('auto'), { ...opt, on: act }); };
  const modeLabel = game.mode === 'busy' ? 'BUSY' : 'QUIET';
  if (!port) {
    const top = B.y + 0.08, s = 0.98, lu = 0.5, ltop = B.y;
    // Stage 2-B: BALANCE | − BET + | WIN | TURBO | SPIN | AUTO (MODES is the painted street sign on the stall wall, see drawStall).
    // Values alone in their panels (big); every caption and label on the plank under its control, on one line.
    const lu2 = 0.52, ly = B.y + 1.6, ph = 1.18, py = B.y + 0.03, un = { y: ly, top: B.y + 1.2 }, ls = { lu: lu2, ltop: B.y + 1.2, ly };
    panel('panel_l', 0.06, py, 2.85, ph, 'BALANCE', game.balance, null, lu2, 0.62, un);
    sqBtn('minus', 2.98, py + 0.19, 0.8, 'minus', null, () => betStep(-1), { on: act });
    panel('panel_l', 3.82, py, 2.2, ph, 'BET', game.bet, null, lu2, 0.62, un);
    sqBtn('plus', 6.08, py + 0.19, 0.8, 'plus', null, () => betStep(1), { on: act });
    panel('panel_l', 6.94, py, 2.75, ph, 'WIN', game.shownWin || 0, game.winPulse, lu2, 0.62, un);
    sqBtn('turbo', 10.22, py + 0.08, 1.04, 'turbo', 'TURBO', () => { game.turbo = !game.turbo; sfx('click', 0.5); }, { lit: game.turbo, slot: [9.72, 11.72], ...ls });
    spinBtn(11.74, B.y - 0.25, 2.06);
    autoBtn(14.37, py + 0.08, 1.04, { slot: [13.84, 15.96], ...ls });
    if (rep) { cx.fillStyle = 'rgba(28,20,16,.55)'; cx.fillRect(X(0), Y(B.y), S_(UW), S_(B.h)); }
  } else {
    const r1 = B.y + 0.05, h1 = 0.9, r2 = r1 + h1 + 0.48, s = 0.86, lu = 0.32, ltop = r2 - 0.1;
    panel('panel_m', 0.08, r1, 3.3, h1, 'BALANCE', game.balance, null, 0.32, 0.46, { y: r1 + h1 + 0.22, top: r1 + h1 - 0.02 });
    panel('panel_m', 3.44, r1, 3.3, h1, 'WIN', game.shownWin || 0, game.winPulse, 0.32, 0.46, { y: r1 + h1 + 0.22, top: r1 + h1 - 0.02 });
    pill('modes', 6.84, r1, 2.1, 0.9, modeLabel, () => openUI('modes'), game.mode === 'busy', { layer: 'bar', on: act, u: 0.4 });
    tx('MODES', 7.89, r1 + h1 + 0.22, lu, CREAM, 'center', [6.84, r1 + h1 - 0.02, 8.98, r2 - 0.02]);
    sqBtn('minus', 0.1, r2 + 0.08, 0.86, 'minus', null, () => betStep(-1), { on: act });
    panel('panel_s', 1.0, r2, 2.0, 0.86, 'BET', game.bet, null, 0.32, 0.44, { y: r2 + 0.86 + 0.22, top: r2 + 0.84 });
    sqBtn('plus', 3.04, r2 + 0.08, 0.86, 'plus', null, () => betStep(1), { on: act });
    sqBtn('turbo', 4.12, r2, s, 'turbo', 'TURBO', () => { game.turbo = !game.turbo; sfx('click', 0.5); }, { lit: game.turbo, slot: [3.94, 5.22], lu, ltop });
    spinBtn(5.3, r2 - 0.16, 1.5);
    autoBtn(7.2, r2, s, { slot: [6.95, 8.92], lu, ltop });
    if (rep) { cx.fillStyle = 'rgba(28,20,16,.55)'; cx.fillRect(X(0), Y(B.y), S_(UW), S_(B.h)); }
  }
  // INFO and SOUND, top right, on the stall scene only (never over the street run)
  if (game.scene === 'stall' && !game.wipe) { const s = port ? 0.82 : 0.82, lu = port ? 0.32 : 0.5, y = 0.1, xs = port ? [6.75, 7.98] : [12.6, 14.6], sw = port ? 1.2 : 1.95;
    sqBtn('info', xs[0], y, s, 'info', 'INFO', () => openUI('rules'), { on: !busy && !rep, slot: [xs[0] + s / 2 - sw / 2, xs[0] + s / 2 + sw / 2], lu, ltop: 0, lbot: UH });
    sqBtn('sound', xs[1], y, s, game.mute ? 'sound_off' : 'sound_on', game.mute ? 'MUTED' : 'SOUND', () => { game.mute = !game.mute; }, { slot: [xs[1] + s / 2 - sw / 2, Math.min(UW, xs[1] + s / 2 + sw / 2)], lu, ltop: 0, lbot: UH }); }
}

// --- the menus, on the painted notice
function openUI(screen, extra = {}) { if (game.roundOn && screen !== 'replay') return; sfx('click', 0.5); game.ui = { screen, page: 0, t: clk(), ...extra }; }
function closeUI() { sfx('click', 0.4); game.ui = null; }
function noticeRect(small) { if (!port) return small ? { x: 1.9, y: 0.05, w: 12.2, h: 8.9, im: 'notice_w' } : { x: 0.6, y: 0.05, w: 14.8, h: 8.9, im: 'notice_w' };
  return small ? { x: 0.12, y: 0.8, w: 8.76, h: 12.8, im: 'notice_t' } : { x: 0.12, y: 0.25, w: 8.76, h: 13.9, im: 'notice_t' }; }
function drawUI(t) {
  PAPER = null; game.keep = []; const U = game.ui; if (!U) return; const small = U.screen === 'confirm' || U.screen === 'auto' || U.screen === 'replay' || U.screen === 'note';
  cx.fillStyle = 'rgba(28,20,16,.5)'; cx.fillRect(X(0), Y(0), S_(UW), S_(port ? ST().bar.y : UH));
  const N = noticeRect(small), pop = Math.min(1, (clk() - U.t) / 160), k = 0.92 + 0.08 * pop; const nw = N.w * k, nh = N.h * k, nx = N.x + (N.w - nw) / 2, ny = N.y + (N.h - nh) / 2;
  img(A[N.im], nx, ny, nw, nh); if (pop < 1) return;
  const P0 = inner(N.im, N.x, N.y, N.w, N.h), P = [P0[0] + 0.2, P0[1] + 0.08, P0[2] - 0.2, P0[3] - 0.08], m = MARGIN(), pw = P[2] - P[0], ph = P[3] - P[1]; PAPER = P0;
  const L = port ? { h: 0.64, b: 0.5, s: 0.44, btn: 0.98, lu: 0.4 } : { h: 0.7, b: 0.52, s: 0.48, btn: 0.95, lu: 0.4 };
  const kw = N.w * (port ? 0.06 : 0.055), kh = N.h * (port ? 0.047 : 0.075); game.keep = [[P0[0] - 0.1, P0[1] - 0.1, P0[0] + kw, P0[1] + kh], [P0[2] - kw, P0[1] - 0.1, P0[2] + 0.1, P0[1] + kh], [P0[0] - 0.1, P0[3] - kh, P0[0] + kw, P0[3] + 0.1], [P0[2] - kw, P0[3] - kh, P0[2] + 0.1, P0[3] + 0.1]];
  const cbx = P[2] - L.btn - 0.12, cby = P[1] + 0.08; if (U.screen !== 'replay') game.keep.push([cbx - 0.05, cby - 0.05, cbx + L.btn + 0.05, cby + L.btn + 0.05]);
  const body0 = Math.max(P[1] + L.h * 1.4, cby + L.btn + 0.12);
  const title = (s) => { const x0 = P0[0] + kw + 0.08; tx(s, x0, P[1] + 0.12 + L.h * 0.55, L.h, '#b8401c', 'left', [x0 - MARGIN(), P[1], cbx - 0.25, P[1] + L.h * 1.3], null); };
  const closeBtn = () => sqBtn('close', cbx, cby, L.btn, 'close', null, () => (game.replay ? null : closeUI()), { layer: 'ui' });
  game.uiOverflow = game.uiOverflow || []; const over = (yy, what) => { if (yy > P[3] - m / 2 && game.tlog) game.uiOverflow.push(U.screen + ':' + what); };
  if (U.screen === 'modes') {
    title('PICK YOUR STREET'); closeBtn();
    const keys = ['quiet', 'busy', 'tip'];
    const choose = (key) => () => { game.mode = key; game.modePulse = clk(); closeUI(); };
    if (!port) { // three cards side by side: picture, name, two lines, RTP, max win, the button (with its cost)
      const top = P[1] + L.h * 1.35, colW = (P[2] - P[0]) / 3, im = 1.15, lh = 0.58, u = 0.47;
      tx('RTP 96.50%', cbx - 0.45, P[1] + 0.12 + L.h * 0.55, 0.5, '#7a4a22', 'right', [P[0] + 6.9, P[1], cbx - 0.25, P[1] + L.h * 1.3], null);
      keys.forEach((key, i) => { const M = MODES[key], x0 = P[0] + i * colW, cxm = x0 + colW / 2, cur = game.mode === key, box = (y) => [x0 + 0.04, y - 0.4, x0 + colW - 0.04, y + 0.4];
        img(A[M.card], cxm - im / 2, top, im, im); if (cur) img(A.ic_tick, cxm + im / 2 - 0.45, top - 0.12, 0.62, 0.55);
        let y = top + im + 0.42; tx(M.cardName, cxm, y, 0.5, M.buy ? '#b8401c' : '#2d5a1c', 'center', box(y), null);
        for (const ln of [...M.lines, 'MAX ' + M.max]) { y += lh; tx(ln, cxm, y, u, INK, 'center', box(y), null); }
        const bh = 1.15, by = Math.min(P[3] - bh - 0.04, y + 0.38), bw = colW - 0.25;
        if (M.buy) pill('m_' + key, x0 + 0.125, by, bw, bh, 'BUY · ' + M.cost + 'x', () => openUI('confirm'), true, { u: 0.5 });
        else if (cur) tx('PLAYING', cxm, by + bh / 2, 0.5, '#2d5a1c', 'center', [x0 + 0.04, by - 0.1, x0 + colW - 0.04, by + bh + 0.1], null);
        else pill('m_' + key, x0 + 0.125, by, bw, bh, 'PLAY · 1x', choose(key), false, { u: 0.5 });
        over(by + bh, 'card ' + key); });
    } else { const top = body0, rowH = (P[3] - top) / 3;
      keys.forEach((key, i) => { const M = MODES[key], y = top + i * rowH, im = 1.3, cur = game.mode === key, tx0 = P[0] + im + 0.25;
        img(A[M.card], P[0] + 0.05, y + 0.02, im, im); if (cur) img(A.ic_tick, P[0] + im - 0.45, y - 0.1, 0.6, 0.53);
        tx(M.cardName, tx0, y + 0.32, 0.48, M.buy ? '#b8401c' : '#2d5a1c', 'left', [tx0 - m, y - 0.1, P[2], y + 0.7], null);
        (key === 'tip' ? ['all 20 fruit · cart climbs', '50x+ on ' + (M.back || '23.7%') + ' of buys'] : M.lines).forEach((ln, j) => tx(ln, tx0, y + 0.86 + j * 0.52, L.s, INK, 'left', [tx0 - m, y + 0.55, P[2], y + 2.0], null)); // QB 3: the bonus odds on the phone card too
        tx('RTP ' + M.rtp + ' · MAX ' + M.max, P[0] + 0.1, y + 1.95, L.s, INK, 'left', [P[0] + 0.1 - m, y + 1.65, P[2], y + 2.25], null);
        const by = y + 2.32, bh = Math.min(0.95, rowH - 2.4), bw = pw - 0.2;
        if (M.buy) pill('m_' + key, P[0] + 0.1, by, bw, bh, 'BUY · ' + M.cost + 'x BET', () => openUI('confirm'), true, { u: 0.44 });
        else if (cur) tx('PLAYING NOW', P[0] + pw / 2, by + bh / 2, 0.48, '#2d5a1c', 'center', [P[0], by - 0.1, P[2], by + bh + 0.1], null);
        else pill('m_' + key, P[0] + 0.1, by, bw, bh, 'PLAY · 1x BET', choose(key), false, { u: 0.44 });
        over(by + bh, 'card ' + key); });
    }
  } else if (U.screen === 'confirm') {
    const M = MODES.tip, cost = M.cost * game.bet; title('BUY THE BONUS?'); closeBtn();
    let y = body0; y = para(M.name + ': all twenty fruit roll, four at a time.', P[0] + 0.2, y, pw - 0.4, L.s, INK);
    tx('COSTS ' + money(cost), P[0] + pw / 2, y + 0.45, L.h * 1.05, '#b8401c', 'center', [P[0], y, P[2], y + 0.95], null); y += 0.95;
    y = para('Bet ' + money(game.bet) + ' · balance after ' + money(game.balance - cost) + '. Pays 50x or more on ' + (MODES.tip.back || '23.7%') + ' of buys.', P[0] + 0.2, y, pw - 0.4, L.s, INK);
    const bh = port ? 1.08 : 1.2, bw = (pw - 0.25) / 2, by = Math.max(y + 0.15, P0[3] - kh - bh - 0.05);
    pill('cancel', P[0], by, bw, bh, 'CANCEL', () => openUI('modes'), true, { u: L.b });
    pill('confirm', P[2] - bw, by, bw, bh, 'CONFIRM', () => buyBonus(), false, { u: L.b, on: game.balance >= cost }); over(by + bh, 'buttons');
  } else if (U.screen === 'auto') {
    title('AUTOPLAY'); closeBtn(); const n = U.n || 25, total = n * game.bet;
    let y = body0; y = para('Pick how many rounds:', P[0] + 0.2, y, pw - 0.4, L.b, INK);
    const s = port ? 1.3 : 1.5, gap = (pw - 4 * s) / 5; [10, 25, 50, 100].forEach((v, i) => sqBtn('n' + v, P[0] + gap + i * (s + gap), y + 0.1, s, null, null, () => { U.n = v; sfx('click', 0.4); }, { num: v, lit: v === n, layer: 'ui', big: true }));
    y += s + 0.25; y = para('Total ' + money(total) + ' (' + n + ' x ' + money(game.bet) + ', ' + MODES[game.mode].name + '). STOP ends it.', P[0] + 0.2, y, pw - 0.4, L.s, INK);
    const bh = port ? 1.08 : 1.2, bw = (pw - 0.25) / 2, by = Math.max(y + 0.1, P0[3] - kh - bh - 0.05);
    pill('cancel', P[0], by, bw, bh, 'CANCEL', () => closeUI(), true, { u: L.b });
    pill('start', P[2] - bw, by, bw, bh, 'START', () => { game.ui = null; runAuto(n); }, false, { u: L.b }); over(by + bh, 'buttons');
  } else if (U.screen === 'replay') {
    const R = game.replay; title('BET REPLAY');
    const rows = [['MODE', MODES[R.modeName || R.mode].name], ['BASE BET', money(R.bet)], ['COST MULTIPLIER', R.cost + 'x'], ['TOTAL BET COST', money(R.bet * R.cost)], ['PAYOUT MULTIPLIER', (R.win / R.bet).toFixed(2) + 'x'], ['TOTAL WIN', money(R.win)]];
    const top = body0, rh = port ? 0.85 : 0.6;
    rows.forEach(([a, b], i) => { const y = top + i * rh + rh / 2; tx(a, P[0] + 0.2, y, L.s, '#7a4a22', 'left', [P[0], y - rh / 2, P[0] + pw * 0.58, y + rh / 2], null); tx(b, P[2] - 0.2, y, L.s * 1.08, INK, 'right', [P[0] + pw * 0.5, y - rh / 2, P[2], y + rh / 2], null); });
    const bh = port ? 1.08 : 1.2, bw = port ? pw : (pw - 0.25) / 2, by = Math.max(top + rows.length * rh + 0.1, P0[3] - kh - bh - 0.05 - (port ? bh + 0.15 : 0)), by2 = port ? by + bh + 0.15 : by;
    pill('replay', P[0], by, bw, bh, 'START REPLAY', () => startReplay(), false, { u: port ? 0.56 : L.b });
    pill('again', P[2] - bw, by2, bw, bh, 'PLAY AGAIN', () => { game.replay = null; game.ui = null; }, true, { u: L.b }); over(by2 + bh, 'buttons');
  } else if (U.screen === 'note') { title(U.title); closeBtn(); para(U.text, P[0] + 0.2, body0, pw - 0.4, L.b, INK);
  } else if (U.screen === 'rules') {
    const pages = rulesPages(), pg = pages[U.page]; title(pg.title); closeBtn();
    let y = body0; const x0 = P[0] + 0.2, w = pw - 0.4, bottom = P[3] - L.btn - 0.08;
    for (const it of pg.items) {
      if (it.p) y = para(it.p, x0, y, w, it.u || L.s, it.col || INK) + 0.06;
      else if (it.table) { const cols = it.cols, rh = port ? 0.7 : 0.6, cx0 = it.cx.map((f) => x0 + f * w); it.table.forEach((row, ri) => { const yy = y + rh / 2; row.forEach((cell, ci) => { const xa = cx0[ci], xb = ci + 1 < cx0.length ? cx0[ci + 1] : x0 + w;
          if (cell && cell.fruit !== undefined) fruit(cell.fruit, xa + 0.3, yy, rh * 0.42); else tx(cell, ci === 0 ? xa : (xa + xb) / 2, yy, L.s, ri === 0 ? '#7a4a22' : INK, ci === 0 ? 'left' : 'center', [xa - (ci === 0 ? MARGIN() : 0), yy - rh / 2, xb, yy + rh / 2], null); });
        y += rh; }); y += 0.1; }
    }
    over(y, 'rules page ' + (U.page + 1)); if (game.tlog && y > bottom) game.uiOverflow.push('rules page ' + (U.page + 1) + ' runs into the page buttons');
    const by = P[3] - L.btn - 0.08, n = pages.length; game.keep = game.keep.slice(0, 2).concat(game.keep.slice(4)); // page arrows sit on the bottom pins
    sqBtn('prev', P0[0] + 0.05, by, L.btn, 'left', null, () => { U.page = (U.page + n - 1) % n; sfx('click', 0.4); }, { layer: 'ui' });
    sqBtn('next', P0[2] - L.btn - 0.05, by, L.btn, 'right', null, () => { U.page = (U.page + 1) % n; sfx('click', 0.4); }, { layer: 'ui' });
    tx('PAGE ' + (U.page + 1) + ' OF ' + n, P[0] + pw / 2, by + L.btn / 2, L.s, '#7a4a22', 'center', [P[0] + L.btn + 0.3, by, P[2] - L.btn - 0.3, by + L.btn], null);
  }
}
const MAXW = () => [MODES.quiet.max, MODES.busy.max, MODES.tip.max].sort((a, b) => parseFloat(b.replace(/,/g, '')) - parseFloat(a.replace(/,/g, '')))[0], CARTS = () => game.maths.cart.quiet / 10 + 'x / ' + game.maths.cart.busy / 10 + 'x';
const SPILL_ODDS = 'About 2 spins in 5 a crate leg cracks and 1 to 3 fruit roll down the street, one at a time.';
const DISCLAIMER = 'Malfunction voids all wins and plays. A consistent internet connection is required. In the event of a disconnection, reload the game to finish any uncompleted rounds. The expected return is calculated over many plays. The game display is not representative of any physical device and is for illustrative purposes only. Winnings are settled according to the amount received from the Remote Game Server and not from events within the web browser. TM and © 2026 Engine.';
function rulesPages() {
  const pays = (k) => [1, 2, 3, 4].map((n) => (game.maths.pay[k] * n / 10).toFixed(1) + 'x');
  const half = (ks) => [['', '4', '5', '6', '7'], ...ks.map((k) => [{ fruit: k }, ...pays(k)])];
  return [
    { title: 'MODES', items: port ? [{ p: 'QUIET STREET: costs 1x, RTP 96.50%, max win ' + MODES.quiet.max + '.' }, { p: 'BUSY STREET: costs 1x, RTP 96.50%, max win ' + MODES.busy.max + '.' }, { p: 'TIP THE WHOLE STALL: costs 50x, RTP 96.50%, max win ' + MODES.tip.max + '. Pays 50x or more on ' + (MODES.tip.back || '23.7%') + ' of buys.' }, { p: 'The bonus is bought: you confirm its price first.' }] : [{ table: [['MODE', 'COST', 'RTP', 'MAX'], ['Quiet Street', '1x', '96.50%', MODES.quiet.max], ['Busy Street', '1x', '96.50%', MODES.busy.max], ['Tip the Whole Stall', '50x', '96.50%', MODES.tip.max]], cx: [0, 0.48, 0.64, 0.82] },
      { p: 'The bonus pays 50x or more on ' + (MODES.tip.back || '23.7%') + ' of buys. You confirm its price first.' }] },
    { title: 'THE STALL', items: [{ p: '4+ touching fruit of one kind pay (x bet):' },
      { table: half(port ? [7, 6, 5, 4, 3, 2, 1, 0] : [7, 6, 5, 4]), cx: [0, 0.2, 0.4, 0.6, 0.8] }] },
    ...(port ? [] : [{ title: 'THE STALL (2)', items: [{ table: half([3, 2, 1, 0]), cx: [0, 0.2, 0.4, 0.6, 0.8] }, { p: 'Each extra fruit in a group adds the same again.' }] }]),
    { title: 'THE SPILL', items: [{ p: 'Each spilled fruit pays where it stops:' },
      { table: [['WHERE IT STOPS', 'PAYS'], ['first basket', MV('p0') + 'x'], ['the cart (lifted up)', CARTS()], ['last basket', MV('p1') + 'x'], ['puddle or cat', '0']], cx: [0, 0.65] }] },
    { title: 'QUIET OR BUSY', items: [...(port ? [{ p: SPILL_ODDS }] : []), { p: 'QUIET: the cat sleeps; the cart lifts a fruit to 10x.' }, { p: 'BUSY: the cat wakes and steals fruit passing its bench; the cart lifts a fruit to 25x.' }, { p: 'BUSY swings more. A fast fruit skips the puddle; a slow one sinks.' }] },
    { title: 'TIP THE WHOLE STALL', items: [{ p: 'The bonus: three golden apples tip the stall, or buy it from MODES for 50x your bet. A bought bonus pays 50x or more on ' + (MODES.tip.back || '23.7%') + ' of buys.' }, { p: 'All twenty fruit roll in five waves of four down the busy street. The cart starts at ' + game.maths.bonusCart[0] / 10 + 'x and climbs +' + game.maths.bonusCart[1] / 10 + 'x with every fruit it catches.' }] },
    { title: 'CONTROLS', items: [{ table: [['SPIN', 'plays a round'], ['− / +', 'lower / raise the bet'], ['MODES', 'street or bonus'], ['TURBO', 'plays faster'], ['AUTO', 'plays for you'], ...(port ? [['INFO', 'these rules'], ['SOUND', 'on or off']] : [['INFO · SOUND', 'rules · sound']])], cx: [0, 0.3] }] },
    { title: 'GAME INFO', items: [...(port ? [] : [{ p: SPILL_ODDS }]), { p: 'The result of each round is decided when the round starts; nothing you press changes it.' }, { p: 'RTP 96.50% in every mode; max wins on page 1. Wins are paid at the end of the round.' }] },
    ...([{ title: 'DISCLAIMER', items: [{ p: DISCLAIMER.split('. ').slice(0, 4).join('. ') + '.' }] }, { title: 'DISCLAIMER (2)', items: [{ p: DISCLAIMER.split('. ').slice(4).join('. ') }] }]),
  ];
}

// --- live play: SPIN, autoplay, the bonus buy (placeholder until 2-B), replay
async function spinPress() { if (!idle()) return; game.press = 'spin'; game.pressT = game.clock || 0; await playRound(); }
function makeSpill() { const n = rnd() < 0.55 ? 1 : rnd() < 0.67 ? 2 : 3, mix = game.mode === 'busy' ? [['p0', 0.35], ['cat', 0.25], ['cart', 0.2], ['splat', 0.13], ['p1', 0.07]] : [['p0', 0.45], ['cart', 0.25], ['splat', 0.2], ['p1', 0.1]];
  const want = []; for (let i = 0; i < n; i++) { let x = rnd(), a = 0; for (const [k, p] of mix) { a += p; if (x < a) { want.push(k); break; } } if (want.length <= i) want.push('p0'); }
  return { col: Math.floor(rnd() * 5), want, seed: 1 + Math.floor(rnd() * 900), mode: game.mode }; }
async function runAuto(n) { game.auto = { left: n }; while (game.auto && game.auto.left > 0 && !game.auto.stop) { const ok = await playRound(); if (!ok) break; game.auto.left--; await sleep(500); } game.auto = null; }
async function startReplay() { const R = game.replay; if (R.book) { game.ui = null; game.roundOn = true; game.win = 0; game.spillWin = 0; game.mode = R.mode; await playBook(R.book, R.mode); game.roundOn = false; game.ui = { screen: 'replay', t: clk() }; return; } game.ui = null; game.roundOn = true; seed = R.seed; game.win = 0; game.spillWin = 0; game.mode = R.mode; await dropIn(R.grid); await sleep(250); await tumbleAll(); if (R.spill) await doSpill(R.spill); game.roundOn = false; game.ui = { screen: 'replay', t: clk() }; }

// --- Stage 2-B: rounds come from the maths books (math/spill_generate.py -> books/<mode>.json); spills and bonus waves replay a steered run
// from the pools (books/pools.json), so what the player watches is what the book pays.
const BOOKS = {}; let POOLS = null;
async function loadBooks() {
  try { POOLS = await (await fetch('books/pools.json')).json(); for (const m of ['quiet', 'busy', 'tip']) BOOKS[m] = await (await fetch('books/' + m + '.json')).json(); }
  catch (e) { console.warn('books not loaded', e.message); return; }
  const H = BOOKS.quiet; game.maths = { pay: H.pay, val: H.val, cart: { quiet: BOOKS.quiet.cart.quiet, busy: BOOKS.busy.cart.busy }, bonusCart: H.bonusCart, gold: H.goldTrigger };
  for (const m of ['quiet', 'busy', 'tip']) MODES[m].max = BOOKS[m].maxWin.toLocaleString('en-US') + 'x';
  { const T = BOOKS.tip; let w50 = 0; for (const b of T.books) if (b.payout >= 10 * T.cost) w50 += b.weight; MODES.tip.back = (100 * w50 / T.totalWeight).toFixed(1) + '%'; }
  for (const pt of STREET3.land.pits) if (!pt.cart) pt.label = MV(pt.id === 0 ? 'p0' : 'p1') + 'x';
  window.__booksReady = true;
}
window.__booksP = loadBooks().then(async () => {
  if (!rgs.on()) return;
  if (RP.replay) { try { const r = await rgs.replay(), ev = r.state && r.state[0], mode = { QUIET: 'quiet', BUSY: 'busy', TIP: 'tip' }[RP.mode] || 'quiet', bet = (RP.amount || 1e6) / 1e6;
      game.replay = { mode: mode === 'tip' ? 'busy' : mode, modeName: mode, bet, cost: r.costMultiplier, win: +(r.payoutMultiplier * bet).toFixed(2), book: ev }; game.ui = { screen: 'replay', t: clk() }; } catch (e) { game.ui = { screen: 'note', t: clk(), title: 'REPLAY NOT FOUND', text: 'This round could not be loaded.' }; } return; }
  try { const a = await rgs.authenticate(), c = a.config; game.rgs = true; game.balance = a.balance.amount / 1e6; game.currency = a.balance.currency; BETS = c.betLevels.map((v) => v / 1e6); game.bet = c.defaultBetLevel / 1e6; game.jur = c.jurisdiction || {}; game.social = game.social || !!game.jur.socialCasino;
    if (a.round && a.round.active) { await rgs.endRound().then((e) => { game.balance = e.balance.amount / 1e6; }).catch(() => {}); } }
  catch (e) { game.ui = { screen: 'note', t: clk(), title: 'CONNECTION', text: 'Could not reach the game server. Please reload.' }; }
});
function pickBook(m, id) { const B = BOOKS[m]; if (!B) return null; if (id !== undefined) return B.books.find((b) => b.id === id); let r = Math.floor(Math.random() * B.totalWeight); for (const b of B.books) { r -= b.weight; if (r < 0) return b; } return B.books[B.books.length - 1]; }
async function playBook(book, mode) {
  game.book = book; if (book.first) { await dropIn(book.first); await sleep(250); await tumbleAll(book.refills); }
  if (book.spill) { const key = mode + '|' + book.spill.want.join(','), P = POOLS.spill[key][book.spill.v]; await doSpill({ col: book.spill.col, want: book.spill.want, params: P.params, mode }); }
  if (book.bonus) await playBonus(book.bonus, !!book.first);
  { const cap = BOOKS[mode === 'busy' && !book.first && book.bonus ? 'tip' : mode] ? +(BOOKS[mode].maxWin * game.bet).toFixed(2) : Infinity; if (game.win > cap) { game.win = cap; game.banner = { text: 'MAX WIN ' + money(cap), sub: BOOKS[mode].maxWin.toLocaleString('en-US') + 'x your bet', t: clk(), hold: 2400, top: true, result: true }; sfx('win', 1, 0.9); await sleep(2400); } }
  const want = +(book.payout / 10 * game.bet).toFixed(2); if (Math.abs(want - game.win) > 0.001) { console.warn('BOOK MISMATCH', mode, book.id, 'book', want, 'shown', game.win); game.mismatch = (game.mismatch || 0) + 1; }
}
async function playRound(forceId) {
  if (game.roundOn) return false; if (game.balance < game.bet) { game.ui = { screen: 'note', t: clk(), title: 'BALANCE TOO LOW', text: 'Lower the bet with − to play on.' }; return false; }
  game.roundOn = true; sfx('click', 0.6); game.win = 0; game.spillWin = 0; game.balance = +(game.balance - game.bet).toFixed(2); game.pressed = clk(); game.man = 'idle';
  const mode = game.mode === 'busy' ? 'busy' : 'quiet'; let book, rr = null;
  if (game.rgs) { try { const res = await rgs.play(Math.round(game.bet * 1e6), MODE_KEY[mode]); rr = res.round; game.balance = res.balance.amount / 1e6; book = rr.state[0]; } catch (e) { game.balance = +(game.balance + game.bet).toFixed(2); game.roundOn = false; game.ui = { screen: 'note', t: clk(), title: e.code === 'ERR_IPB' ? 'BALANCE TOO LOW' : 'CONNECTION', text: e.code === 'ERR_IPB' ? 'Lower the bet with − to play on.' : 'The round could not start. Please try again.' }; return false; } }
  else book = pickBook(mode, forceId);
  if (BOOKS[mode]) game.maths.val = BOOKS[mode].val, game.maths.pay = BOOKS[mode].pay;
  if (book) await playBook(book, mode); else { const sp = rnd() < 1 / 8 ? makeSpill() : null; await dropIn(); await sleep(250); await tumbleAll(); if (sp) await doSpill(sp); }
  if (rr) { if (rr.active) { const e = await rgs.endRound(); game.balance = e.balance.amount / 1e6; } if (Math.abs(rr.payout / 1e6 - game.win) > 0.001) console.warn('RGS PAYOUT MISMATCH', rr.payout / 1e6, game.win); } else game.balance = +(game.balance + game.win).toFixed(2);
  game.last = { mode: game.mode, bet: game.bet, cost: 1, win: game.win, book: book && book.id };
  if (game.win >= game.bet) { game.man = 'cheer'; game.manT = clk(); }
  game.roundOn = false; return true;
}
async function buyBonus(forceId) { const cost = MODES.tip.cost * game.bet; if (game.balance < cost || game.roundOn) return; game.ui = null;
  game.roundOn = true; sfx('click', 0.6); game.win = 0; game.spillWin = 0; game.balance = +(game.balance - cost).toFixed(2); let book, rr = null;
  if (game.rgs) { try { const res = await rgs.play(Math.round(game.bet * 1e6), 'TIP'); rr = res.round; game.balance = res.balance.amount / 1e6; book = rr.state[0]; } catch (e) { game.balance = +(game.balance + cost).toFixed(2); game.roundOn = false; game.ui = { screen: 'note', t: clk(), title: 'CONNECTION', text: 'The bonus could not start. Nothing was charged.' }; return; } } else book = pickBook('tip', forceId); game.maths.val = BOOKS.tip.val; game.maths.bonusCart = BOOKS.tip.bonusCart;
  await playBook(book, 'busy'); if (rr) { if (rr.active) { const e = await rgs.endRound(); game.balance = e.balance.amount / 1e6; } } else game.balance = +(game.balance + game.win).toFixed(2); game.last = { mode: 'tip', bet: game.bet, cost: MODES.tip.cost, win: game.win, book: book.id }; game.roundOn = false; }
// TIP THE WHOLE STALL: golden apples glow (natural trigger), the whole stall shakes and tips, then five waves of four fruit roll down the
// festival street; every fruit the cart catches pays the cart's multiplier, which then climbs.
async function playBonus(bn, natural) {
  const RK = () => rackLayout(port);
  if (natural) { game.goldShow = true; for (const col of game.grid) for (const f of col) if (f && f.k === 7) f.hl = clk();
    game.banner = { text: 'GOLDEN APPLES!', sub: '3 or more tip the stall', t: clk(), hold: 1700, stall: true }; game.man = 'gasp'; game.manT = clk(); sfx('win', 0.6, 1.25); await sleep(1700);
    for (const col of game.grid) for (const f of col) if (f) f.hl = 0; game.goldShow = false; }
  game.banner = { text: 'TIP THE WHOLE STALL!', sub: '20 fruit · cart climbs +' + game.maths.bonusCart[1] / 10 + 'x', t: clk(), hold: 2000, stall: true };
  game.shake = { col: -1, t: clk() }; game.man = 'gasp'; game.manT = clk(); sfx('crack', 1, 0.8); await sleep(900); sfx('crack', 1, 0.7); await sleep(700); game.shake = null;
  game.dropAll = []; for (let c = 0; c < 5; c++) { const kinds = [3, 2, 1, 0].map((r) => (game.grid[c][r] ? game.grid[c][r].k : 0)); game.dropAll.push({ col: c, rows: [3, 2, 1, 0], kinds, t: clk() + c * 140 }); }
  for (let c = 0; c < 5; c++) { setTimeoutClock(() => { for (let r = 0; r < 4; r++) game.grid[c][r] = null; sfx('drop', 0.7, 0.9 + c * 0.05); }, c * 140); }
  await sleep(1300); game.dropAll = null;
  game.bonus = { wave: 1, waves: bn.waves.length, mult: game.maths.bonusCart[0] / 10, total: 0, multT: 0 };
  for (let c = 0; c < 5; c++) for (let r = 0; r < 4; r++) game.grid[c][r] = null;
  await wipe('street');
  for (let w = 0; w < bn.waves.length; w++) { const W = bn.waves[w], P = POOLS.wave[W.want.join(',')][W.v].params, kinds = [];
    const groups = new Set(); while (kinds.length < 4) { const k = Math.floor(Math.random() * 7); if (!groups.has(GROUP[k]) || kinds.length >= 4) { groups.add(GROUP[k]); kinds.push(k); } if (groups.size >= 5) groups.clear(); }
    game.bonus.wave = w + 1; game.bonus.waveT = clk();
    game.run = createRun3(STREET3.land, kinds, P, { cat: true, gap: POOLS.waveGap || 22 }); game.runSeen = 0; game.runAcc = 0; game.catAnimT = null; game.sinkT = null; game.puffs = []; game.focus = null; game.camX = null; game.cartAnim = null; game.cartQ = []; game.swipe = null; game.splashes = [];
    await new Promise((res) => { game.runDone = res; }); { const got = game.run.result().join(','); if (got !== W.want.join(',')) { console.warn('WAVE MISMATCH want', W.want.join(','), 'got', got, 'v', W.v); game.mismatch = (game.mismatch || 0) + 1; } } await sleep(120); }
  game.pops = []; const tot = game.bonus.total; sfx('win', 0.9); game.man = 'cheer'; game.manT = clk();
  game.banner = { text: 'STALL TIPPED!  ' + money(tot), sub: game.bonus.mult > game.maths.bonusCart[0] / 10 ? 'the cart reached ' + game.bonus.mult + 'x' : 'every fruit counted', t: clk(), hold: 2200, top: true, result: true };
  await sleep(2200); await wipe('stall'); game.run = null; game.bonus = null; await dropIn(); }
function drawBonusHud(Rn) {
  const B = game.bonus, bu = B.multT && clk() - B.multT < 500 ? 1 + 0.25 * Math.sin((clk() - B.multT) / 500 * Math.PI) : 1, wu = B.waveT && clk() - B.waveT < 500 ? 1 + 0.25 * Math.sin((clk() - B.waveT) / 500 * Math.PI) : 1;
  const cells = [['WAVE', B.wave + '/' + B.waves, wu, '#fff'], ['BONUS', money(B.total), 1, B.total > 0 ? '#ffe36b' : '#fff'], ['CART', B.mult + 'x', bu, '#ffe36b']];
  if (port) { img(A.board, 0.2, 0.15, UW - 0.4, 2.65); const IB = inner('board', 0.2, 0.15, UW - 0.4, 2.65), cw = (IB[2] - IB[0]) / 3;
    cells.forEach(([l, v, k, c], i) => { const x0 = IB[0] + i * cw, b = [x0, IB[1], x0 + cw, IB[3]]; tx(l, x0 + cw / 2, 0.78, 0.36, '#fff4d6', 'center', [x0, IB[1], x0 + cw, 1.25]); tx(v, x0 + cw / 2, 1.85, 0.62 * k, c, 'center', [x0, 1.2, x0 + cw, IB[3]]); }); return; }
  const xs = [[0.12, 3.6], [3.85, 4.6], [8.6, 3.5]];
  cells.forEach(([l, v, k, c], i) => { const [x, w] = xs[i]; img(A.board, x, 0.08, w, 1.25); tx(l + ' ' + v, x + w / 2, 0.7, 0.5 * k, c, 'center', inner('board', x, 0.08, w, 1.25)); });
}
window.__play = (id) => playRound(id); window.__buy = (id) => buyBonus(id);

// input: pointer (mouse and touch) and the space bar
cv.addEventListener('pointerdown', (e) => { if (actx && actx.state !== 'running') actx.resume(); window.__sfxReady.then(startLoops); const r = cv.getBoundingClientRect(), u = (e.clientX - r.left - ox) / sc, v = (e.clientY - r.top - oy) / sc;
  const layer = game.ui ? 'ui' : 'bar'; for (let i = HITS.length - 1; i >= 0; i--) { const h = HITS[i]; if (h.layer !== layer) continue; if (u >= h.x && u <= h.x + h.w && v >= h.y && v <= h.y + h.h) { game.press = h.id; game.pressT = game.clock || 0; h.fn(); return; } }
  if (game.ui && game.ui.screen !== 'replay') closeUI(); });
addEventListener('keydown', (e) => { if (e.code === 'Space') { e.preventDefault(); spinPress(); } if (e.code === 'Escape' && game.ui && !game.replay) closeUI(); });
window.__ui = { open: (s, x) => { game.ui = { screen: s, page: 0, t: -1e9, ...(x || {}) }; }, close: () => { game.ui = null; }, set: (o) => Object.assign(game, o), hits: () => HITS.map((h) => ({ id: h.id, layer: h.layer, x: X(h.x + h.w / 2), y: Y(h.y + h.h / 2), w: S_(h.w), h: S_(h.h) })), pages: () => rulesPages().length, play: playRound };
window.__tcheck = (on) => { game.tlog = on ? [] : null; game.uiOverflow = []; };
window.__tlog = () => ({ texts: game.tlog, overflow: game.uiOverflow, hits: window.__ui.hits(), W: VW, H: VH, keep: (game.keep || []).map((k) => [X(k[0]), Y(k[1]), X(k[2]), Y(k[3])]) });
if (/[?&]replay=1/.test(location.search)) { game.replay = { mode: 'quiet', bet: 1, cost: 1, win: 10, seed: 202, spill: { col: 1, want: ['cart'], seed: 1, mode: 'quiet' } }; game.ui = { screen: 'replay', t: 0 }; }

function frame(t) {
  const W0 = performance.now(); HITS = [];
  game.clock = (game.clock || 0) + Math.min(100, t - (game.lastT || t)) * SPEED(); game.lastT = t;
  stepRun(t); last = t;
  for (let i = WAITS.length - 1; i >= 0; i--) { const w = WAITS[i]; if (w.t !== undefined ? clk() >= w.t : w.cond()) { WAITS.splice(i, 1); w.r(); } }
  if (game.shownWin !== game.win) { game.winPulse = clk(); game.shownWin = game.win; }
  for (const col of game.grid) for (let r = 0; r < 4; r++) { const f = col[r]; if (f && f.y < r) { f.vy += 0.035; f.y = Math.min(r, f.y + f.vy); if (f.y >= r) { f.vy = 0; f.y = r; f.landT = clk(); } } }
  cx.fillStyle = '#1c1410'; cx.fillRect(0, 0, VW, VH);
  const draw = (sc) => (sc === 'stall' ? drawStall(t) : drawStreet(t));
  if (game.wipe) { const u = Math.min(1, (clk() - game.wipe.t) / 480), e = u * u * (3 - 2 * u), dn = game.wipe.from === 'stall' ? 1 : -1; cx.save(); // Stage 3b (Dave 4): the fruit falls DOWN out of the stall, so the view scrolls down to the street below it (and back up after)
    cx.translate(0, -S_(UH * e * dn)); draw(game.wipe.from); cx.translate(0, S_(UH * dn)); draw(game.wipe.to); cx.restore(); } else draw(game.scene);
  { const R = game.run; game.pops = game.pops.filter((p) => { if (clk() - p.t >= p.life || (p.world && game.scene !== 'street')) return false;
    if (p.world && p.rect && R) { const own = dRect(p.wx, p.wy, p.rect); for (const f of R.fruits) if (f.state === 'free' && f.k !== p.k) { const q = f.body.getPosition(); if (Math.hypot(q.x - p.wx, q.y - p.wy) - f.r < own + 1.2) return false; } }
    return true; }); }
  for (const p of game.pops) { const u = (clk() - p.t) / p.life, s = u < 0.1 ? u / 0.1 * 1.15 : u < 0.18 ? 1.15 - (u - 0.1) * 1.5 : 1.03; let x = p.x, y = p.y; if (p.world) { x = Math.min(Math.max((p.wx - cam.x) * cam.z, 1.3), UW - 1.3); y = Math.max(port ? 3.1 : 1.0, (p.wy - cam.y) * cam.z); } text(p.text, x, y - u * 0.25, 0.5 * p.big * s, p.col); }
  if (game.banner && clk() - game.banner.t < (game.banner.hold || 1000)) { const b = game.banner, by = b.stall ? (port ? 6.6 : 1.35) : b.top ? (port ? 3.5 : 1.0) : 3.6, bx = b.stall && !port ? 4.75 : b.top && !port ? 6.5 : UW / 2, bw = b.stall ? (port ? UW - 0.3 : 8.6) : Math.min(UW - 0.4, b.text.length * 0.62 + 1.2), bh = b.sub ? 1.95 : 1.3; const bob = 0.11 * Math.sin(clk() / 260), bh2 = b.sub ? (port ? 2.1 : 2.55) : 1.35, by0 = by - 0.72 + bob; img(A.board, bx - bw / 2, by0, bw, bh2); const IB = inner('board', bx - bw / 2, by0, bw, bh2);
    tx(b.text, bx, b.sub ? IB[1] + (IB[3] - IB[1]) * 0.33 : (IB[1] + IB[3]) / 2, b.quiet ? 0.62 : 0.9, b.quiet ? '#f3e6d0' : '#ffe36b', 'center', b.sub ? [IB[0], IB[1], IB[2], IB[1] + (IB[3] - IB[1]) * 0.56] : IB); if (b.sub) tx(b.sub, bx, IB[1] + (IB[3] - IB[1]) * 0.74, port ? 0.4 : 0.5, '#fff4d6', 'center', [IB[0], IB[1] + (IB[3] - IB[1]) * 0.47, IB[2], IB[3]]); }
  drawBar(t); drawUI(t); PAPER = null; if (window.__loopsTick) window.__loopsTick();
  if (game.chk) runChecks();
  if (window.__work) window.__work.push(performance.now() - W0); // phone test: the game's own time per frame
  if (!game.rec) requestAnimationFrame(frame);
}
// recording: ?rec=1 stops the screen-refresh loop; window.__advance(n) steps n exact 1/60 s frames (tools/rec60.mjs)
window.__advance = (n = 1) => { for (let i = 0; i < n; i++) { game.fakeT = (game.fakeT || 1000) + 1000 / 60; frame(game.fakeT); } window.__frame = (window.__frame || 0) + n; };
if (/[?&]rec=1/.test(location.search)) game.rec = true; if (/[?&]social=true/i.test(location.search)) game.social = true;
const artP = loadArt(); artP.then(() => { window.__artReady = true; if (!game.rec) requestAnimationFrame(frame); }).catch((e) => { document.title = 'ART ERROR ' + e.message; console.error(e); });
window.__game = game;
// ---------- automated check (Stage 0d): every frame of every spill
function dRect(px, py, r) { const dx = Math.max(r[0] - px, 0, px - r[2]), dy = Math.max(r[1] - py, 0, py - r[3]); return Math.sqrt(dx * dx + dy * dy); }
function dSeg(px, py, a, b) { const vx = b[0] - a[0], vy = b[1] - a[1], u = Math.max(0, Math.min(1, ((px - a[0]) * vx + (py - a[1]) * vy) / (vx * vx + vy * vy))); const dx = a[0] + u * vx - px, dy = a[1] + u * vy - py; return Math.sqrt(dx * dx + dy * dy); }
function runChecks() {
  const C = game.chk, R = game.run, L = STREET3.land, v = (kind, info) => { C.viol[kind] = (C.viol[kind] || 0) + 1; if (C.examples.length < 30) C.examples.push(kind + ' ' + info); };
  // WIN steps by whole pops only
  const pv = game.popVals || []; game.popVals = [];
  if (game.win !== C.prevWin) { const d = +(game.win - C.prevWin).toFixed(2), sum = +pv.reduce((a, b) => a + b, 0).toFixed(2); C.winSteps++; if (game.win > C.prevWin && Math.abs(d - sum) > 0.001) v('win-step', d + ' vs pops ' + sum); C.prevWin = game.win; }
  if (game.scene === 'street' && R && !game.wipe) {
    C.frames++;
    // fruit drawn once each, never more than are in play
    const ids = C.ids, seen = new Set(); for (const k of ids) { if (seen.has(k)) v('dup-fruit', 'k' + k + ' step ' + R.step); seen.add(k); }
    const released = R.fruits.filter((f) => f.state !== 'wait').length; if (seen.size > released) v('fruit-count', seen.size + '>' + released);
    // pops nearer their own basket than any fruit, the cat or the ramp
    for (const p of game.pops) if (p.world && p.rect) { const own = dRect(p.wx, p.wy, p.rect);
      for (const f of R.fruits) if (f.state === 'free' && f.k !== p.k) { const q = f.body.getPosition(); if (Math.hypot(q.x - p.wx, q.y - p.wy) - f.r < own) v('pop-near-fruit', p.text + ' own ' + own.toFixed(2)); }
      if (game.catPos && p.text !== '0' && p.text !== 'STOLEN' && p.text !== 'LOST' && p.text !== 'SUNK' && Math.hypot(game.catPos[0] - p.wx, game.catPos[1] - p.wy) - 0.6 < own) v('pop-near-cat', p.text);
      for (const aw of L.awnings) if (dSeg(p.wx, p.wy, aw.a, aw.b) < own) v('pop-near-ramp', p.text); }
    // portrait: the fruit in play and its next two targets on screen
    if (port && R.step >= 34) { const live = R.fruits.find((f) => f.state === 'free'); if (live) { C.liveFrames++; const x = live.body.getPosition().x, sx = (x - cam.x) * cam.z; let ok = sx > 0 && sx < UW;
      const tg = [(L.puddle.x0 + L.puddle.x1) / 2, (L.cat.x0 + L.cat.x1) / 2, ...L.pits.map((p) => (p.x0 + p.x1) / 2)].sort((a, b) => a - b).filter((tx) => tx > x + 0.3).slice(0, 1);
      for (const tx of tg) { const st = (tx - cam.x) * cam.z; if (st < 0 || st > UW) ok = false; } if (ok) C.okFrames++; else v('port-target-off', 'fruit x ' + x.toFixed(1) + ' cam ' + cam.x.toFixed(1)); } }
    // (2-C: the next target only; the close phone zoom of 2-B fix 3 cannot hold two) Stage 1 (QB point 3): in portrait the cat's grab and every 0.5x landing happen inside the frame, at least 0.6 units from either edge
    if (port && R.step >= 34) { if (R.cat.state === 'grab' && R.step - R.cat.step < 26) { const sx = (R.cat.x - cam.x) * cam.z; if (sx < 1.2 || sx > UW - 1.2) v('cat-steal-edge', 'sx ' + sx.toFixed(2)); }
      for (const e of R.events) if (e.type === 'p0' && R.step - e.step < 20) { const pt = L.pits[e.pit], sx = ((pt.x0 + pt.x1) / 2 - cam.x) * cam.z; if (sx < 1.2 || sx > UW - 1.2) v('p0-landing-edge', 'sx ' + sx.toFixed(2)); } }
    // cat never over the HUD (still-to-come row, bet bar)
    if (game.catBox) { const b = game.catBox, bar = ST().bar.y, pre = R.step < 34; // Stage 2: in the portrait preview the street sits at the top and the HUD is the card below it
      const nb = game.nextBoard, overNext = nb && b[0] < nb[2] && b[2] > nb[0] && b[1] < nb[3] && b[3] > nb[1];
      if (b[3] > bar || (port ? b[1] < 2.8 : overNext)) v('cat-over-hud', b.map((q) => q.toFixed(1)).join(',')); }
  }
  if (game.proof && game.scene === 'street' && R) { const released = R.fruits.filter((f) => f.state !== 'wait').length; rect(UW - 5.2, 0.15, 5.0, 0.6, 'rgba(0,0,0,.75)'); text('fruit drawn ' + new Set(C.ids).size + ' / ' + C.ids.length + '   released ' + released, UW - 2.7, 0.45, 0.32, '#7dff7d'); }
  C.ids = [];
}
window.__check = (on, speed) => { game.chk = on ? { viol: {}, examples: [], frames: 0, liveFrames: 0, okFrames: 0, winSteps: 0, prevWin: game.win, ids: [] } : null; game.speed = on ? (speed || 3) : 1; };
window.__checkReport = () => game.chk;
// --- sound (Stage 1): CC0 Kenney sounds, LICENCES.md. Web Audio, unlocked on the first SPIN press (or by the recorder).
const SFX = {}; let actx = null;
async function loadSfx() { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); for (const n of ['splat', 'thud', 'basket', 'crack', 'winch', 'coins', 'cat', 'click', 'drop', 'win', 'lose', 'music_loop', 'amb_birds']) { try { const b = await (await fetch('sfx/' + n + '.ogg')).arrayBuffer(); SFX[n] = await actx.decodeAudioData(b); } catch (e) { console.warn('sfx', n, e.message); } } }
window.__sfxReady = loadSfx();
// Stage 3: music (CC0 'Market Day' loop) and street birds, looping under everything; the music dips under a win jingle; SOUND mutes all
const LOOPS = { music_loop: 0.42, amb_birds: 0.6 }; let loopNodes = null, musicGain = null;
function startLoops() { if (loopNodes || !actx) return; loopNodes = {};
  for (const [n, v] of Object.entries(LOOPS)) { if (!SFX[n]) continue; const s = actx.createBufferSource(), g = actx.createGain(); s.buffer = SFX[n]; s.loop = true; g.gain.value = game.mute ? 0 : v; s.connect(g).connect(actx.destination); s.start(); loopNodes[n] = g; if (n === 'music_loop') musicGain = g; } }
window.__loopsTick = () => { if (!loopNodes || !actx) return; for (const [n, g] of Object.entries(loopNodes)) { const duck = n === 'music_loop' && game.duckUntil && clk() < game.duckUntil ? 0.45 : 1; g.gain.setTargetAtTime(game.mute ? 0 : LOOPS[n] * duck, actx.currentTime, 0.08); } };
export function sfx(n, vol = 1, rate = 1) { if (n === 'win') game.duckUntil = clk() + 2200; if (game.rec) { (window.__sndLog = window.__sndLog || []).push({ t: (window.__frame || 0) / 60, n, vol, rate: rate * (game.turbo ? 1.15 : 1) }); return; } if (game.mute || !actx || !SFX[n]) return; const s = actx.createBufferSource(), g = actx.createGain(); s.buffer = SFX[n]; s.playbackRate.value = rate * (game.turbo ? 1.15 : 1); g.gain.value = vol; s.connect(g).connect(actx.destination); s.start(); }
window.__sfx = sfx;

// Final stage: the real-phone smoothness test (stage0/phone.html, part 2). ?fps=1 plays the clip rounds by itself through the real
// round flow, times every screen refresh, then shows PASS / FAIL and sends the numbers to the Mac (tools/serve.mjs /phonelog).
// PASS = median frame 17.5 ms or less (25 ms on a 120 Hz-capped page is impossible, so the 60 Hz rule applies), no more than 1 frame
// in 200 over 33 ms, none over 100 ms. The same rule FLAT OUT! and Split Happens passed on Dave's iPhone.
if (/[?&]fps=1/.test(location.search)) { (async () => { await artP; const dts = []; let last = 0, on = true; window.__work = [];
  const tick = (ts) => { if (last) dts.push(ts - last); last = ts; if (on) requestAnimationFrame(tick); }; requestAnimationFrame(tick);
  const t0 = performance.now(); const rounds = await window.__demo([{ mode: 'busy', book: 2198 }, { mode: 'quiet', book: 2896 }, { mode: 'busy', book: 2177 }], { gap: 900 }); on = false;
  const s = dts.slice(30).sort((a, b) => a - b), med = s[Math.floor(s.length / 2)] || 0, over33 = s.filter((d) => d > 33).length, over100 = s.filter((d) => d > 100).length, worst = s[s.length - 1] || 0;
  const wk = window.__work.slice(30).sort((a, b) => a - b), wMed = wk[Math.floor(wk.length / 2)] || 0, wP95 = wk[Math.floor(wk.length * 0.95)] || 0, capped = med > 30 && med < 36 && wP95 < 12; window.__work = null;
  const mism = rounds.reduce((a, r) => a + (+(String(r.got || '').match(/\d+/) || [0])[0]), 0), pass = med <= 17.5 && over33 <= s.length / 200 && over100 === 0 && mism === 0;
  const d = document.createElement('div'); d.style.cssText = 'position:fixed;inset:0;background:rgba(35,22,10,.88);color:#fff4d6;font:700 18px system-ui;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;z-index:9;padding:20px';
  d.innerHTML = `<div style="font-size:64px;color:${pass ? '#b6f23a' : '#ff6a4a'}">${pass ? 'PASS' : 'FAIL'}</div><div>${s.length} frames in ${Math.round((performance.now() - t0) / 1000)} s<br>median ${med.toFixed(1)} ms · worst ${worst.toFixed(0)} ms<br>${over33} over 33 ms · ${over100} over 100 ms<br>book mismatches ${mism}<br>game work per frame: median ${wMed.toFixed(1)} ms, 95% under ${wP95.toFixed(1)} ms${capped ? '<br><br>The game needs far less than a frame, but the phone is holding the page at 30 frames a second. Is Low Power Mode on (yellow battery)? Turn it off and run test 2 again.' : ''}</div><div id="sent" style="margin-top:14px;font-size:14px">sending…</div>`; document.body.appendChild(d);
  fetch('/phonelog?' + new URLSearchParams({ test: 'smooth', pass, frames: s.length, med: med.toFixed(2), worst: worst.toFixed(1), over33, over100, mism, workMed: wMed.toFixed(2), workP95: wP95.toFixed(2), capped, ua: navigator.userAgent })).then(() => { document.getElementById('sent').textContent = 'RESULT SENT'; }).catch(() => { document.getElementById('sent').textContent = 'could not send (the Mac keeps no copy)'; }); })(); }
