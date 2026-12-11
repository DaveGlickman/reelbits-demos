// BIG FAT WOLF, Stage 1: the wolf at slot speed and at five sizes.
// A scripted run of game events (spin drop, snatch, full meal, deep breath, burp) at normal speed, then the same eating in turbo.
// pose(t) gives every rig parameter; foodAt(t) gives the flying blocks; gridAt(t) gives the blocks on the reels.
import { key, clamp, lerp, E } from './rig.js';

const S = Math.sin, PI = Math.PI, PI2 = Math.PI * 2;
export const COLS = 6, ROWS = 5;
export const COLORS = [0xd9574a, 0xe7b43c, 0x58a5d8, 0x7cc36b, 0xb07cd6, 0xe48bb0, 0xf0f0f0, 0x8a6a4a];

// ---------------- deterministic random ----------------
let seed = 7;
const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

// ---------------- grid simulation ----------------
// every block: { id, col, color, moves: [[t0, t1, y0, y1]], born, gone, goneKind }
// rows are measured from the top (0) to the bottom (ROWS-1); y < 0 is above the reels
const blocks = [];
let grid = [];                       // grid[col][row] = block or null
let nextId = 0;
function newBlock(col, color, born) { const b = { id: nextId++, col, color, moves: [], born, gone: Infinity, goneKind: null }; blocks.push(b); return b; }

function spinDrop(t0, dur) {
  // the old blocks fall away, a fresh set drops in column by column
  for (const col of grid) for (const b of col || []) if (b && b.gone === Infinity) { b.gone = t0; b.goneKind = 'fallout'; }
  grid = [];
  for (let c = 0; c < COLS; c++) {
    grid[c] = [];
    for (let r = 0; r < ROWS; r++) {
      const b = newBlock(c, Math.floor(rnd() * COLORS.length), t0);
      const d = c * dur * 0.07;
      b.moves.push([t0 + d, t0 + d + dur * 0.55, r - ROWS - 1, r]);
      grid[c][r] = b;
    }
  }
}
// pick n cells (winners) of one colour, paint them that colour
function pickWinners(n, color) {
  const cells = [];
  while (cells.length < n) {
    const c = Math.floor(rnd() * COLS), r = Math.floor(rnd() * ROWS);
    if (!cells.some(q => q[0] === c && q[1] === r)) cells.push([c, r]);
  }
  for (const [c, r] of cells) grid[c][r].color = color;
  return cells.map(([c, r]) => grid[c][r]);
}
function lowCells(n) {
  const out = [];
  for (let r = ROWS - 1; r >= 0 && out.length < n; r--) for (let c = 0; c < COLS && out.length < n; c++) if ((c + r) % 2 === 0) out.push(grid[c][r]);
  return out;
}
// remove blocks at time t, then tumble: the rest fall down, new ones fall in from the top
function tumble(removed, t, dur) {
  for (let c = 0; c < COLS; c++) {
    const keep = grid[c].filter(b => !removed.includes(b));
    const nNew = ROWS - keep.length;
    const col = [];
    for (let k = 0; k < nNew; k++) {
      const b = newBlock(c, Math.floor(rnd() * COLORS.length), t);
      b.moves.push([t, t + dur, k - nNew - 0.6, k]);
      col.push(b);
    }
    keep.forEach((b, i) => {
      const from = grid[c].indexOf(b), to = nNew + i;
      if (to !== from) b.moves.push([t, t + dur * 0.85, from, to]);
      col.push(b);
    });
    grid[c] = col;
  }
}
export function gridAt(t) {
  const out = [];
  for (const b of blocks) {
    if (t < b.born || t >= b.gone) {
      if (b.goneKind === 'fallout' && t >= b.gone && t < b.gone + 0.5) {   // old set falls off the bottom
        const u = (t - b.gone) / 0.5;
        out.push({ col: b.col, row: rowOf(b, b.gone) + u * u * 7, color: b.color, a: 1 });
      }
      continue;
    }
    out.push({ col: b.col, row: rowOf(b, t), color: b.color, a: 1, id: b.id });
  }
  return out;
}
function rowOf(b, t) {
  let row = b.moves.length ? b.moves[0][2] : 0;
  for (const [t0, t1, y0, y1] of b.moves) {
    if (t >= t1) row = y1;
    else if (t > t0) { const u = (t - t0) / (t1 - t0); row = y0 + (y1 - y0) * bounce(u); break; }
    else { row = y0; break; }
  }
  return row;
}
const bounce = u => u < 0.78 ? (u / 0.78) * (u / 0.78) : 1 - 0.06 * S((u - 0.78) / 0.22 * PI);   // fall, land with a small kick

// ---------------- food (blocks that leave the reels) ----------------
// { t0, fly, inDur, col, row, color, kind: 'eat' | 'wind' | 'burp' }
export const food = [];

// ---------------- the script ----------------
export const EV = [];
let T = 0;
const SZ = [];                              // size keys [t, sz, ease]
let sz = 0;
SZ.push([0, 0]);
function grow(t0, d, to, ease = 'out') { SZ.push([t0, sz]); SZ.push([t0 + d, to, ease]); sz = to; }

function addSnatch(n, turbo) {
  const D = turbo ? 0.35 : 0.8, k = D / 0.8;
  const won = pickWinners(n, Math.floor(rnd() * COLORS.length));
  won.forEach((b, i) => { b.gone = T + 0.04 * k + i * 0.012 * k; b.goneKind = 'eat';
    food.push({ t0: b.gone, fly: 0.32 * k, inDur: 0.12 * k, col: b.col, row: grid[b.col].indexOf(b), color: b.color, kind: 'eat', i }); });
  EV.push({ type: 'snatch', t0: T, D, from: sz, to: sz + 1, turbo });
  grow(T + 0.6 * D, 0.32 * D, sz + 1, 'back');
  tumble(won, T + 0.62 * D, turbo ? 0.16 : 0.26);
  T += D + (turbo ? 0.1 : 0.22);
}
function addMeal(n) {
  const D = 2.45;
  const won = pickWinners(n, Math.floor(rnd() * COLORS.length));
  won.forEach((b, i) => { b.gone = T + 0.2 + i * 0.06; b.goneKind = 'eat';
    food.push({ t0: b.gone, fly: 0.42, inDur: 0.15, col: b.col, row: grid[b.col].indexOf(b), color: b.color, kind: 'eat', i }); });
  EV.push({ type: 'meal', t0: T, D, from: sz, to: sz + 1 });
  grow(T + 1.95, 0.42, sz + 1, 'back');
  tumble(won, T + 1.2, 0.3);
  T += D + 0.15;
}
function addBreath() {
  const D = 1.9;
  EV.push({ type: 'breath', t0: T, D });
  const low = lowCells(12);
  low.forEach((b, i) => { b.gone = T + 0.9 + i * 0.025; b.goneKind = 'wind';
    food.push({ t0: b.gone, fly: 0.6, col: b.col, row: grid[b.col].indexOf(b), color: b.color, kind: 'wind', i }); });
  tumble(low, T + 1.45, 0.3);
  T += D + 0.1;
}
function addBurp(turbo) {
  const D = turbo ? 0.6 : 1.05, k = D / 1.05;
  EV.push({ type: 'burp', t0: T, D, from: sz });
  const n = turbo ? 6 : 10;
  for (let i = 0; i < n; i++) food.push({ t0: T + 0.16 * k + i * 0.025 * k, fly: 0.7 * k, color: Math.floor(rnd() * COLORS.length), kind: 'burp', i });
  // deflate through the in-between sizes (QB: no jump), each step a little slower, then a belly wobble settles it
  const s0 = sz;
  SZ.push([T + 0.18 * k, s0]);
  SZ.push([T + 0.34 * k, s0 * 0.62, 'out']);
  SZ.push([T + 0.50 * k, s0 * 0.3, 'io']);
  SZ.push([T + 0.68 * k, 0, 'io']); sz = 0;
  T += D;
}
function idle(d) { EV.push({ type: 'idle', t0: T, D: d }); T += d; }
function spin(turbo) { const d = turbo ? 0.3 : 0.6; spinDrop(T, d); EV.push({ type: 'spin', t0: T, D: d }); T += d + 0.05; }

// normal speed: three snatches, a full meal to Stuffed, a deep breath, Enormous held, burp back to Lean
idle(1.0);
spin(false);
addSnatch(8, false);        // Lean -> Peckish
addSnatch(9, false);        // Peckish -> Plump
addMeal(10);                // third meal of the spin: the full meal, Plump -> Stuffed
addBreath();                // Stuffed: deep breath blows the low blocks off
addSnatch(8, false);        // Stuffed -> Enormous
idle(2.0);                  // Enormous, idle
addBurp(false);             // everyone back out, shrink to Lean
idle(0.9);
// turbo: the same eating, faster
EV.push({ type: 'label', t0: T, text: 'TURBO' });
spin(true);
addSnatch(8, true);
addSnatch(8, true);
addSnatch(9, true);
addBurp(true);
idle(1.0);
export const DUR = T;
export const sizeAt = t => key(t, SZ.length > 1 ? SZ : [[0, 0], [1, 0]]);

// ---------------- the wolf ----------------
const ev = (t, type) => EV.filter(e => e.type === type && t >= e.t0 && t < e.t0 + e.D);
function blinkAt(t) {
  // irregular blinks, 3 frames each way, never during the other eye actions
  const times = [0.6, 3.4, 6.2, 9.9, 12.3, 14.7, 17.6, 19.4];
  for (const b of times) { const u = (t - b) / 0.11; if (u > 0 && u < 1) return S(u * PI); }
  return 0;
}

export function pose(t) {
  const P = {};
  const breathe = S(t / 2.4 * PI2), sway = S(t / 3.7 * PI2);
  let headRot = sway * 1.2, headTx = 0, headTy = 0, neckRot = sway * 0.5, chestRot = sway * 0.6, hipsTy = 0, hipsTx = 0;
  let jaw = 0, lid = blinkAt(t), eyeW = 1, brow = 0, belly = 1 + breathe * 0.008, cheek = 1, chestS = 1 + breathe * 0.012;
  let earL = sway * 1.2, earR = sway * 0.8, wag = 0, inhale = 0;
  const s = sizeAt(t);
  P.sz = s;

  // ---- SNATCH: anticipation, jaw wide, food in, snap, one swallow, grow ----
  for (const e of ev(t, 'snatch')) {
    const k = e.D / 0.8, u = (t - e.t0) / k;     // u in seconds of the 0.8 s version
    jaw = Math.max(jaw, key(u, [[0, 0], [0.05, -2, 'out'], [0.16, 44, 'out3'], [0.44, 42], [0.5, -3, 'in'], [0.56, 0.5, 'out'], [0.8, 0]]));
    headRot += key(u, [[0, 0], [0.05, 4, 'out'], [0.17, -14, 'back'], [0.44, -12], [0.5, 5, 'in'], [0.62, -2, 'out'], [0.8, 0, 'io']]);
    neckRot += key(u, [[0, 0], [0.17, -4, 'out'], [0.44, -3], [0.55, 1, 'in'], [0.8, 0, 'io']]);
    hipsTy += key(u, [[0, 0], [0.06, 6, 'out'], [0.2, 2, 'io'], [0.5, 4], [0.62, -3, 'out'], [0.8, 0, 'io']]);
    eyeW = Math.max(eyeW, key(u, [[0, 1], [0.06, 1.14, 'back'], [0.4, 1.1], [0.5, 1, 'io']]));
    brow += key(u, [[0, 0], [0.06, 7, 'back'], [0.4, 5], [0.5, 0, 'io']]);
    lid = Math.max(lid, key(u, [[0.5, 0], [0.53, 1, 'out'], [0.66, 1], [0.7, 0, 'io']]));
    cheek = Math.max(cheek, key(u, [[0.5, 1], [0.56, 1.28, 'out'], [0.8, 1, 'io']]));
    if (u > 0.55 && u < 0.8) { const v = (u - 0.55) / 0.25; P.lump = { u: E.io(v), a: 0.75 * Math.pow(S(v * PI), 0.5) }; }
    earL += key(u, [[0, 0], [0.08, 6, 'back'], [0.5, 4], [0.56, -6, 'out'], [0.8, 0, 'io']]);
    earR += key(u, [[0, 0], [0.08, 5, 'back'], [0.5, 3], [0.56, -5, 'out'], [0.8, 0, 'io']]);
    belly += key(u, [[0.58, 0], [0.66, 0.05, 'out'], [0.8, 0, 'io']]);
    wag = Math.max(wag, key(u, [[0.55, 0], [0.62, 1], [0.8, 0]]));
  }

  // ---- FULL MEAL: gape, the food pours in, snap, chew, gulp, grow, lick ----
  for (const e of ev(t, 'meal')) {
    const u = t - e.t0;
    jaw = Math.max(jaw, key(u, [[0, 0], [0.07, -2, 'out'], [0.24, 46, 'out3'], [0.3, 43, 'io'], [0.95, 43], [1.03, 30, 'in'], [1.08, -2, 'in'], [1.14, 0.5, 'out'], [1.2, 0]]));
    headRot += key(u, [[0, 0], [0.07, 5, 'out'], [0.25, -24, 'back'], [0.95, -21], [1.08, 4, 'out'], [1.2, 0, 'io'], [1.85, 1], [2.0, -19, 'back'], [2.18, -14, 'io'], [2.3, -3, 'io'], [2.45, 0, 'io']]);
    neckRot += key(u, [[0, 0], [0.25, -7, 'out'], [0.95, -6], [1.1, 0, 'io'], [1.85, 0], [2.0, -6, 'out'], [2.3, 0, 'io']]);
    hipsTy += key(u, [[0, 0], [0.07, -4, 'out'], [0.22, 18, 'back'], [0.95, 15], [1.12, 4, 'out'], [1.9, 2], [2.05, 8, 'in'], [2.25, -6, 'out'], [2.45, 0, 'io']]);
    chestRot += key(u, [[0, 0], [0.07, 5, 'out'], [0.22, -3, 'back'], [0.95, -2], [1.12, 2, 'out'], [1.85, 0], [2.25, -5, 'out'], [2.45, 0, 'io']]);
    eyeW = Math.max(eyeW, key(u, [[0, 1], [0.07, 1.16, 'back'], [0.3, 1.12], [0.4, 1, 'io'], [1.9, 1], [1.96, 1.1, 'out'], [2.15, 1, 'io']]));
    brow += key(u, [[0, 0], [0.07, 8, 'back'], [0.3, 6], [0.4, 0, 'io']]);
    lid = Math.max(lid, key(u, [[1.04, 0], [1.08, 1, 'out'], [1.86, 1], [1.9, 0, 'io']]));
    cheek = Math.max(cheek, key(u, [[1.02, 1], [1.08, 1.3, 'out'], [1.2, 1.12, 'io'], [1.8, 1.1], [1.95, 1.0, 'io']]));
    earL += key(u, [[0, 0], [0.1, 7, 'back'], [0.95, 5], [1.08, -8, 'out'], [1.3, 0, 'io']]);
    earR += key(u, [[0, 0], [0.1, 6, 'back'], [0.95, 4], [1.08, -6, 'out'], [1.3, 0, 'io']]);
    // chew 1.12 .. 1.82: the face bends into each painted chewing drawing and swaps half way (fluid chew from the proof)
    if (u >= 1.12 && u < 1.82) {
      const cp = (u - 1.12) / 0.7, NC = 2, cph = cp * PI2 * NC;
      const env = Math.min(1, cp / 0.08, (1 - cp) / 0.06);
      const sh = S(cph) * env * 1.06, sR = Math.max(0, sh), sL = Math.max(0, -sh);
      P.chewDraw = sR >= 0.5 ? 'R' : sL >= 0.5 ? 'L' : null;
      const mN = { R: sR, L: sL };
      P.morph = { faceN: mN, cheekClosed: mN, jawClosed: mN, fang: mN, lidL: mN, lidR: mN, chewR: { N: 1 - sR }, chewL: { N: 1 - sL } };
      const bite = Math.abs(sh) / 1.06;
      headRot += bite * 4; headTx += sh / 1.06 * 4; headTy += bite * 7;
      P.chewShift = { dx: 0, dy: 3 };
      P.knot = { dx: sh * 4, dy: bite * 8 };
      jaw = 0;
    }
    if (u > 1.88 && u < 2.45) { const v = (u - 1.88) / 0.57; P.lump = { u: E.io(v), a: Math.pow(S(v * PI), 0.45) }; }
    belly += key(u, [[1.95, 0], [2.12, -0.02, 'in'], [2.3, 0.06, 'out'], [2.45, 0, 'io']]);
    const lick = key(u, [[2.22, 0], [2.27, 0.8, 'out'], [2.38, 0.72], [2.45, 0, 'in']]);
    if (lick > 0.01) { P.tongue = { out: lick, dir: key(u, [[2.22, 12], [2.42, -22, 'io']]), curl: key(u, [[2.22, -0.3], [2.42, -0.7]]), x: 832, y: 234 }; jaw = Math.max(jaw, 3 * lick); }
    wag = Math.max(wag, key(u, [[1.95, 0], [2.1, 1], [2.45, 0.3]]));
  }

  // ---- DEEP BREATH: huge inhale (chest swells), blow face, the low blocks fly off, release ----
  for (const e of ev(t, 'breath')) {
    const u = t - e.t0;
    inhale = key(u, [[0, 0], [0.12, -0.15, 'out'], [0.68, 1, 'io'], [0.78, 1.05], [0.9, 0.55, 'out'], [1.45, 0.3], [1.75, 0, 'io']]);
    headRot += key(u, [[0, 0], [0.12, 4, 'out'], [0.68, -16, 'io'], [0.8, -17], [0.9, 9, 'back'], [1.45, 7], [1.75, 0, 'io']]);
    neckRot += key(u, [[0, 0], [0.68, -6, 'io'], [0.9, 4, 'out'], [1.45, 3], [1.75, 0, 'io']]);
    headTx += key(u, [[0.8, 0], [0.9, 14, 'out'], [1.45, 12], [1.75, 0, 'io']]);
    hipsTy += key(u, [[0, 0], [0.12, 8, 'out'], [0.68, -4, 'io'], [0.9, 6, 'out'], [1.45, 5], [1.75, 0, 'io']]);
    chestRot += key(u, [[0, 0], [0.68, -6, 'io'], [0.9, 5, 'back'], [1.45, 4], [1.75, 0, 'io']]);
    eyeW = Math.max(eyeW, key(u, [[0.1, 1], [0.6, 1.14, 'io'], [0.8, 1.1], [0.86, 1, 'io']]));
    brow += key(u, [[0.1, 0], [0.6, 8, 'io'], [0.8, 6], [0.86, -2, 'io'], [1.5, -2], [1.7, 0]]);
    earL += key(u, [[0, 0], [0.68, 8, 'io'], [0.9, -12, 'out'], [1.45, -10], [1.75, 0, 'io']]);
    earR += key(u, [[0, 0], [0.68, 7, 'io'], [0.9, -9, 'out'], [1.45, -8], [1.75, 0, 'io']]);
    // blow face: bend into the painted blowing drawing, swap half way, hold with a tremble, bend back
    const b = key(u, [[0.74, 0], [0.88, 1.06, 'out'], [1.45, 1.0], [1.62, 0, 'io']]);
    if (b > 0) {
      P.chewDraw = b >= 0.5 ? 'B' : null;
      const mN = { B: b };
      P.morph = { faceN: mN, cheekClosed: mN, jawClosed: mN, fang: mN, lidL: mN, lidR: mN, blow: { N: 1 - b } };
      if (u > 0.88 && u < 1.45) { headRot += S((u - 0.88) * 70) * 0.8; headTx += S((u - 0.88) * 55) * 1.2; P.blowPuff = 1 + S((u - 0.88) * 30) * 0.03; }
    }
  }

  // ---- BURP: hiccup, burp everyone out, shrink to Lean ----
  for (const e of ev(t, 'burp')) {
    const k = e.D / 1.05, u = (t - e.t0) / k;
    cheek = Math.max(cheek, key(u, [[0, 1], [0.1, 1.25, 'out'], [0.16, 1.1], [0.2, 1, 'io']]));
    jaw = Math.max(jaw, key(u, [[0.12, 0], [0.2, 26, 'out'], [0.5, 22], [0.62, 0, 'in'], [0.68, 0.6, 'out'], [0.8, 0]]));
    headRot += key(u, [[0, 0], [0.1, 4, 'out'], [0.22, -14, 'out'], [0.5, -10], [0.7, 2, 'io'], [1.05, 0, 'io']]);
    hipsTy += key(u, [[0, 0], [0.1, 6, 'out'], [0.22, -4, 'out'], [0.6, 0, 'io']]);
    chestRot += key(u, [[0, 0], [0.1, 3, 'out'], [0.22, -5, 'out'], [0.7, 0, 'io']]);
    lid = Math.max(lid, key(u, [[0.14, 0], [0.18, 1, 'out'], [0.6, 1], [0.66, 0, 'io']]));
    brow += key(u, [[0.14, 0], [0.2, -4, 'out'], [0.65, 0, 'io']]);
    earL += key(u, [[0.15, 0], [0.22, 10, 'out'], [0.6, 0, 'spring']]);
    earR += key(u, [[0.15, 0], [0.22, 8, 'out'], [0.6, 0, 'spring']]);
    // wobble while deflating, then settle (scaled by how big he was)
    const wob = Math.min(1, e.from / 2);
    belly += wob * key(u, [[0.2, 0], [0.3, 0.035, 'out'], [0.42, -0.03, 'io'], [0.56, 0.03, 'io'], [0.7, -0.05, 'io'], [0.82, 0.025, 'io'], [0.93, -0.01, 'io'], [1.05, 0, 'io']]);
    hipsTy += wob * key(u, [[0.66, 0], [0.74, 5, 'out'], [0.86, -2, 'io'], [1.0, 0, 'io']]);
    wag = Math.max(wag, key(u, [[0.6, 0], [0.75, 1], [1.05, 0]]));
  }

  // ---- after growing, he is pleased: Enormous idle gets a slow, heavy sway and a pat-free smug look ----
  const heavy = clamp(s - 3);
  hipsTx += S(t / 2.8 * PI2) * 3 * heavy;
  chestRot += S(t / 2.8 * PI2 + 0.6) * 1.2 * heavy;

  P.head = { rot: headRot, tx: headTx, ty: headTy };
  P.neck = { rot: neckRot };
  P.chest = { rot: chestRot, sy: chestS, sx: 1 - breathe * 0.004 };
  P.hips = { ty: hipsTy, tx: hipsTx, rot: hipsTx * 0.2 };
  P.jaw = { rot: jaw, tx: 0, ty: 0 };
  P.lidL = lid; P.lidR = lid; P.eyeW = eyeW; P.brow = brow;
  P.belly = belly; P.cheek = cheek; P.inhale = inhale;
  P.earL = { rot: earL }; P.earR = { rot: earR };
  // arms: idle drift (master arms only; the size paintings carry their own arms)
  P.armL1 = { rot: sway * 1.5 + breathe * 0.8 + inhale * 6 }; P.armL2 = { rot: S(t / 3.7 * PI2 + 0.6) * 2 }; P.armL3 = { rot: S(t / 3.7 * PI2 + 1.2) * 3 };
  P.armR1 = { rot: -sway * 1.2 - breathe * 0.8 - inhale * 6 }; P.armR2 = { rot: S(t / 3.7 * PI2 + 0.9) * 2 }; P.armR3 = { rot: S(t / 3.7 * PI2 + 1.5) * 3 };
  for (let kx = 1; kx <= 4; kx++) {
    const ph = t / 3.1 * PI2 - kx * 0.7, wph = t * PI2 * 3.2 - kx * 0.8;
    P['tail' + kx] = { rot: (1 - wag) * S(ph) * (2 + kx * 1.2) + wag * S(wph) * (4 + kx * 2.2) };
  }
  return P;
}

// food item state at time t: null, or { kind, phase: 'fly'|'in'|'out', u, ... }
export function foodState(f, t) {
  const u = (t - f.t0) / f.fly;
  if (u < 0) return null;
  if (f.kind === 'eat') {
    if (u <= 1) return { phase: 'fly', u };
    const v = (t - f.t0 - f.fly) / f.inDur;
    return v <= 1 ? { phase: 'in', u: v } : null;
  }
  return u <= 1 ? { phase: 'out', u } : null;
}
export const labelAt = t => { const e = EV.filter(x => x.type === 'label' && t >= x.t0).pop(); return e ? e.text : ''; };
