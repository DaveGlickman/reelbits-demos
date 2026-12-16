// SHIELDMAIDEN, Stage 4: a LOCAL stand-in for the maths (no books yet). Everything the page needs comes through one call:
//   round(mode, opts) -> { payoutMultiplier, events: [ {type:'spin', board, rows, wins, scat, win}, {type:'bonus', ...}, {type:'fs', ...}, {type:'bonusEnd'}, {type:'end', win} ] }
// Wins are in times the base bet. When the real books land (math/library, Engine format like Well Cooked's) the page swaps
// round() for pickBook() + an adapter; nothing else in slot.js reads the maths directly.
export const SYMS = ['axe', 'helmet', 'ship', 'horn', 'raven', 'r_teal', 'r_cream', 'r_violet', 'r_ember', 'wild', 'scatter'];
export const HIGH = ['axe', 'helmet', 'ship', 'horn', 'raven'];
// pays for 3 / 4 / 5 of a kind, per way, times the base bet (ways pay left to right from reel 1, 3 or more reels)
export const PAYS = { axe: [0.5, 1.5, 5], helmet: [0.4, 1.2, 3], ship: [0.3, 1, 2.5], horn: [0.25, 0.8, 2], raven: [0.2, 0.6, 1.5],
  r_teal: [0.1, 0.25, 0.6], r_cream: [0.1, 0.25, 0.6], r_violet: [0.08, 0.2, 0.5], r_ember: [0.08, 0.2, 0.5] };
export const SCATPAY = { 3: 2, 4: 10, 5: 50 };
const W_FS = { axe: 9, helmet: 9, ship: 9, horn: 10, raven: 10, r_teal: 11, r_cream: 11, r_violet: 11, r_ember: 11, wild: 5 };
const W_BASE = { axe: 7, helmet: 8, ship: 9, horn: 10, raven: 11, r_teal: 13, r_cream: 13, r_violet: 14, r_ember: 14, wild: 1.6 };
export const FS_N = 10, LIT_X = 10;              // placeholder bonus: 10 free spins; all 5 lintel runes lit = every win x10 (the Elder's Blessing)
// bonus buys (costs and lit runes from math/design.json): each starts the bonus with runes already lit
export const BUYS = { ELDERS_RUNES: { cost: 100, lit: 0 }, ONE_RUNE: { cost: 160, lit: 1 }, TWO_RUNES: { cost: 240, lit: 2 }, FOUR_RUNES: { cost: 420, lit: 4 } };
const P_SCAT = 0.098, P_SCAT_FS = 0.14;
let rng = Math.random;
export function seed(s) { let a = s >>> 0; rng = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function pickW(w) { let tot = 0; for (const k in w) tot += w[k]; let r = rng() * tot; for (const k in w) { r -= w[k]; if (r < 0) return k; } return 'r_ember'; }
// board[c][r]: 5 columns, `rows` rows. At most one rune stone (scatter) per reel; the wild (shield) only on reels 2-4
export function board(rows = 4, pScat = P_SCAT, force = null, W = W_BASE) {
  const b = [];
  for (let c = 0; c < 5; c++) {
    const col = []; for (let r = 0; r < rows; r++) { let s = pickW(W); if (s === 'wild' && (c === 0 || c === 4)) s = pickW(W); if (s === 'wild' && (c === 0 || c === 4)) s = 'r_teal'; col.push(s); }
    const sc = force ? force[c] : rng() < pScat; if (sc) col[Math.floor(rng() * rows)] = 'scatter';
    b.push(col);
  }
  return b;
}
export function evaluate(b) {
  const rows = b[0].length, wins = []; let win = 0;
  for (const s of Object.keys(PAYS)) {
    let ways = 1, n = 0; const cells = [];
    for (let c = 0; c < 5; c++) { const hit = []; for (let r = 0; r < rows; r++) if (b[c][r] === s || b[c][r] === 'wild') hit.push([c, r]); if (!hit.length) break; ways *= hit.length; n++; cells.push(...hit); }
    if (n >= 3 && cells.some(([c, r]) => b[c][r] === s)) { const pay = PAYS[s][n - 3] * ways * 1.4; wins.push({ sym: s, n, ways, pay: +pay.toFixed(4), cells }); win += pay; }
  }
  const sc = []; b.forEach((col, c) => col.forEach((s, r) => { if (s === 'scatter') sc.push([c, r]); }));
  const scatPay = SCATPAY[Math.min(5, sc.length)] || 0;
  wins.sort((a, b_) => b_.pay - a.pay);
  return { wins, win: +(win + scatPay).toFixed(4), scat: sc, scatPay };
}
export function round(mode = 'BASE', opt = {}) {
  const ev = [], buy = BUYS[mode];
  let total = 0, b, e;
  if (buy) { b = board(4, 0, [1, 0, 1, 0, 1]); e = evaluate(b); }
  else if (opt.trigger) { b = board(4, 0, opt.trigger); e = evaluate(b); }
  else { b = board(4); e = evaluate(b); }
  ev.push({ type: 'spin', board: b, rows: 4, ...e }); total += e.win;
  if (e.scat.length >= 3) {
    const lit0 = buy ? buy.lit : 0; ev.push({ type: 'bonus', spins: FS_N, rows: lit0 >= 4 ? 6 : lit0 >= 2 ? 5 : 4, lit: lit0, bought: buy ? mode : undefined });
    let lit = lit0, fsTot = 0;
    for (let i = 0; i < FS_N; i++) {
      const fb = board(4, P_SCAT_FS, null, W_FS), fe = evaluate(fb), before = lit;
      lit = Math.min(5, lit + fe.scat.length);
      const x = lit >= 5 ? LIT_X : 1, w = +((fe.win - fe.scatPay) * x).toFixed(4);
      fsTot += w; ev.push({ type: 'fs', i: i + 1, board: fb, rows: 4, wins: fe.wins, scat: fe.scat, lit, litFrom: before, x, win: w, total: +fsTot.toFixed(4) });
    }
    ev.push({ type: 'bonusEnd', win: +fsTot.toFixed(4), lit }); total += fsTot;
  }
  total = +total.toFixed(4); ev.push({ type: 'end', win: total });
  return { payoutMultiplier: total, events: ev, cost: buy ? buy.cost : 1 };
}
