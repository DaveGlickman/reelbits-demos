// RUNE SWIPE cascade engine (v3, "the board stays"): shared by the maths (book generator) and the game (cascade builder).
//
// Board: 42 cells, cell = row * 6 + col, row 0 at the TOP. Values: 0-5 rune stones, 6 gold COIN, 7 RIME, 8 CRACKED rime, -1 empty.
// The board stays on screen between rounds. The player swipes ANY two neighbouring runes that make a line.
// RULES
//  - Every straight line of 3+ same runes breaks. A line of 5+ also calls THUNDER on its middle stone: its whole row and column break.
//  - The SWIPE's own break pays nothing (it is your move). Lines that form as stones slide down also pay nothing.
//  - A line PAYS when a rune that has just dropped in from the top is part of it. A wave pays (paid stones) x 0.1x x GIANT'S BREATH
//    (x Hoard in the bonus); the Breath climbs one step on every wave that pays stones (x1 x2 x3 x5 x8 ...).
//  - A gold coin that drops in is collected on the next wave (pays its value x Hoard; 5 coins in one paid round = HOARD VOYAGE).
//  - Rime next to a breaking stone cracks; cracked rime next to one shatters. Rime pays nothing.
//  - If a cascade has stalled and the round has more to give, the giant SNORTS: icicles smash runes on the top row (no pay) and new ones drop.
// THE BOOK (decided by the server before the cascade is drawn) is only the list of paying waves: [{ s: paid stones, c: [coin values] }].
// The game builds drops on the real board so each wave pays exactly that; free (slide) waves may come between them.
export const C = 6, R = 7, N = 42, COIN = 6, RIME = 7, CRACK = 8;
export const isStone = v => v >= 0 && v < 6;

export function makeRng(a, b = 0) {
  let s = (a ^ 0x9e3779b9) >>> 0, t = (b + 0x6d2b79f5) >>> 0;
  const sm = () => { s = (s + 0x9e3779b9) >>> 0; let z = s ^ t; z = Math.imul(z ^ (z >>> 16), 0x85ebca6b); z = Math.imul(z ^ (z >>> 13), 0xc2b2ae35); t = (t + 0x632be5ab) >>> 0; return (z ^ (z >>> 16)) >>> 0; };
  let x0 = sm(), x1 = sm(), x2 = sm(), x3 = sm();
  return () => { x0 >>>= 0; x1 >>>= 0; x2 >>>= 0; x3 >>>= 0; let t2 = (x0 + x1) | 0; x0 = x1 ^ (x1 >>> 9); x1 = (x2 + (x2 << 3)) | 0; x2 = (x2 << 21) | (x2 >>> 11); x3 = (x3 + 1) | 0; t2 = (t2 + x3) | 0; x2 = (x2 + t2) | 0; return (t2 >>> 0) / 4294967296; };
}

// ---------- lines ----------
export function findLines(b) {   // [{ cells, len }]
  const out = [];
  for (let r = 0; r < R; r++) for (let c = 0; c < C;) { const v = b[r * C + c]; let e = c + 1; if (isStone(v)) while (e < C && b[r * C + e] === v) e++;
    if (isStone(v) && e - c >= 3) { const cells = []; for (let k = c; k < e; k++) cells.push(r * C + k); out.push({ cells, len: e - c, mid: r * C + ((c + e - 1) >> 1) }); } c = e; }
  for (let c = 0; c < C; c++) for (let r = 0; r < R;) { const v = b[r * C + c]; let e = r + 1; if (isStone(v)) while (e < R && b[e * C + c] === v) e++;
    if (isStone(v) && e - r >= 3) { const cells = []; for (let k = r; k < e; k++) cells.push(k * C + c); out.push({ cells, len: e - r, mid: (((r + e - 1) >> 1)) * C + c }); } r = e; }
  return out;
}
function runAt(b, i) {
  const v = b[i]; if (!isStone(v)) return false; const r = (i / C) | 0, c = i % C;
  let h = 1; for (let k = c - 1; k >= 0 && b[r * C + k] === v; k--) h++; for (let k = c + 1; k < C && b[r * C + k] === v; k++) h++; if (h >= 3) return true;
  let w = 1; for (let k = r - 1; k >= 0 && b[k * C + c] === v; k--) w++; for (let k = r + 1; k < R && b[k * C + c] === v; k++) w++; return w >= 3;
}
export function validSwaps(b) {
  const out = [];
  for (let i = 0; i < N; i++) {
    if (!isStone(b[i])) continue;
    for (const j of [(i % C) < C - 1 ? i + 1 : -1, i + C < N ? i + C : -1]) {
      if (j < 0 || !isStone(b[j]) || b[i] === b[j]) continue;
      const t = b[i]; b[i] = b[j]; b[j] = t; const ok = runAt(b, i) || runAt(b, j); b[j] = b[i]; b[i] = t;
      if (ok) out.push([i, j]);
    }
  }
  return out;
}
export function isSwap(b, a, z) { if (!isStone(b[a]) || !isStone(b[z]) || b[a] === b[z]) return false; const t = b[a]; b[a] = b[z]; b[z] = t; const ok = runAt(b, a) || runAt(b, z); b[z] = b[a]; b[a] = t; return ok; }
export function hasLine(b) { for (let i = 0; i < N; i++) if (runAt(b, i)) return true; return false; }

// a calm start board: no line, at least 2 moves, a little rime
export function freshBoard(rng, rimeChance = 0.03) {
  for (;;) {
    const b = new Int8Array(N);
    for (let i = 0; i < N; i++) { if (rng() < rimeChance) { b[i] = RIME; continue; } for (let k = 0; ; k++) { b[i] = Math.floor(rng() * 6); if (!runAt(b, i)) break; if (k > 30) { b[i] = RIME; break; } } }
    if (validSwaps(b).length >= 2) return b;
  }
}

// ---------- one wave: what breaks on board b. fresh[i] = 1 when cell i holds a rune that just dropped in. ----------
// Returns { paid, kill (Uint8Array: 1 line, 2 thunder, 3 coin), lines:[{cells,len,paid}], strikes:[cells], coins:[cells], crack:[cells], shatter:[cells], any }
export function evalWave(b, fresh, extraStrike = -1) {
  const lines = findLines(b), kill = new Uint8Array(N), paidCell = new Uint8Array(N), strikes = [];
  for (const L of lines) { L.paid = !!fresh && L.cells.some(i => fresh[i]); for (const i of L.cells) { kill[i] = 1; if (L.paid) paidCell[i] = 1; } if (L.len >= 5) strikes.push(L.mid); }
  if (extraStrike >= 0) strikes.push(extraStrike);
  const hit = new Uint8Array(N);
  for (let i = 0; i < N; i++) if (kill[i]) { const r = (i / C) | 0, c = i % C; if (r > 0) hit[i - C] = 1; if (r < R - 1) hit[i + C] = 1; if (c > 0) hit[i - 1] = 1; if (c < C - 1) hit[i + 1] = 1; }
  for (const s of strikes) { const r = (s / C) | 0, c = s % C; for (let k = 0; k < C; k++) if (!kill[r * C + k]) kill[r * C + k] = 2; for (let k = 0; k < R; k++) if (!kill[k * C + c]) kill[k * C + c] = 2; }
  const coins = [], crack = [], shatter = []; let paid = 0;
  for (let i = 0; i < N; i++) {
    if (paidCell[i]) paid++;
    if (b[i] === COIN) { coins.push(i); kill[i] = 3; }
    else if (!kill[i] && hit[i] && b[i] === RIME) crack.push(i);
    else if (!kill[i] && hit[i] && b[i] === CRACK) shatter.push(i);
  }
  const any = lines.length > 0 || strikes.length > 0 || coins.length > 0;
  return { paid, kill, lines, strikes, coins, crack, shatter, any };
}
// apply a wave's breaks, then let everything fall. Returns the empty cells (top of each column), top to bottom per column.
export function applyWave(b, coinV, w) {
  for (let i = 0; i < N; i++) if (w.kill[i]) { b[i] = -1; coinV[i] = 0; }
  for (const i of w.crack) b[i] = CRACK; for (const i of w.shatter) b[i] = -1;
  return fall(b, coinV);
}
export function fall(b, coinV, moves) {
  const empty = [];
  for (let c = 0; c < C; c++) {
    let wr = R - 1;
    for (let r = R - 1; r >= 0; r--) { const i = r * C + c; if (b[i] !== -1) { const j = wr * C + c; if (j !== i) { b[j] = b[i]; coinV[j] = coinV[i]; b[i] = -1; coinV[i] = 0; if (moves) moves.push([i, j]); } wr--; } }
    for (let r = 0; r <= wr; r++) empty.push(r * C + c);
  }
  return empty;
}

// ---------- NATURAL play (the maths): random drops, used to generate the books ----------
// P: { pc (coin chance of a new tile), pr (rime chance), coinPick(rng) -> value, thunderSwap, rimeCap }
// Returns { waves: [{ s, c:[values] }], nFree, b } (b changed in place).
export function playNatural(rng, b, swap, P) {
  const coinV = new Int32Array(N); const [a, z] = swap; let t = b[a]; b[a] = b[z]; b[z] = t;
  let fresh = null, w = evalWave(b, null, P.thunderSwap ? z : -1); const waves = []; let nFree = 0;
  for (let guard = 0; w.any; guard++) {
    if (guard > 300) throw new Error('runaway');
    if (fresh) { const coinVals = w.coins.map(i => coinV[i]); if (w.paid > 0 || coinVals.length) waves.push({ s: w.paid, c: coinVals }); else nFree++; }
    const E = applyWave(b, coinV, w); fresh = new Uint8Array(N);
    let rime = 0; for (let i = 0; i < N; i++) if (b[i] === RIME || b[i] === CRACK) rime++;
    for (const i of E) { const x = rng(); fresh[i] = 1;
      if (x < P.pc) { b[i] = COIN; coinV[i] = P.coinPick(rng); }
      else if (x < P.pc + P.pr && rime < (P.rimeCap ?? 4)) { b[i] = RIME; rime++; }
      else b[i] = Math.floor(rng() * 6); }
    w = evalWave(b, fresh);
  }
  return { waves, nFree };
}

// ---------- BUILD (the game): make the book's waves happen on this board ----------
// Returns { ok, steps:[...] } where each step is drawn in order:
//  { k:'swap', a, z }   { k:'wave', lines, strikes, coins:[[cell,value]], crack, shatter, paid, bookWave (index or -1) }
//  { k:'fall', moves:[[from,to]], drops:[[cell, value, coinValue]] }   { k:'snort', cells }   { k:'shuffle', board }
export function build(rng, b, swap, book, opt = {}) {
  const coinV = new Int32Array(N), steps = []; const [a, z] = swap; let t = b[a]; b[a] = b[z]; b[z] = t; steps.push({ k: 'swap', a, z });
  let w = evalWave(b, null, opt.thunderSwap ? z : -1), bi = 0, snorts = 0;
  const pushWave = (w, idx) => steps.push({ k: 'wave', lines: w.lines.map(L => ({ cells: L.cells, paid: L.paid })), strikes: w.strikes, coins: w.coins.map(i => [i, coinV[i]]), crack: w.crack, shatter: w.shatter, paid: w.paid, bookWave: idx });
  pushWave(w, -1);
  for (let guard = 0; ; guard++) {
    if (guard > 400) return { ok: false, why: 'guard', steps };
    const moves = []; for (let i = 0; i < N; i++) if (w.kill[i]) { b[i] = -1; coinV[i] = 0; } for (const i of w.crack) b[i] = CRACK; for (const i of w.shatter) b[i] = -1;
    const E = fall(b, coinV, moves);
    const want = bi < book.length ? book[bi] : null;
    let pick = fill(rng, b, coinV, E, want, opt);
    if (!pick && !want) pick = fill(rng, b, coinV, E, null, { tries: 2000 }, false, true);   // the end: a shuffle after may be needed
    let idx = pick ? (want ? bi : -1) : -1;
    if (!pick && want) {   // the book wave can't be made here: a free wave if gravity alone gives one, else the giant snorts
      pick = fill(rng, b, coinV, E, null, opt, true) || fill(rng, b, coinV, E, null, { tries: 2000 }, true, true);
      if (pick && !pick.w.any) {
        // nothing would break: icicles smash part of the top row, then try again
        applyFill(b, coinV, E, pick); steps.push({ k: 'fall', moves, drops: E.map(i => [i, b[i], coinV[i]]) });
        if (++snorts > 7) return { ok: false, why: 'snort', steps };
        const cells = snortCells(rng, b, snorts); steps.push({ k: 'snort', cells });
        w = { kill: new Uint8Array(N), crack: [], shatter: [] }; for (const i of cells) w.kill[i] = 2; continue;
      }
    }
    if (!pick) return { ok: false, why: 'nofill', steps };
    applyFill(b, coinV, E, pick); steps.push({ k: 'fall', moves, drops: E.map(i => [i, b[i], coinV[i]]) });
    w = pick.w;
    if (!w.any) break;
    if (idx >= 0) bi++;
    pushWave(w, idx);
  }
  if (bi < book.length) return { ok: false, why: 'short', steps };
  if (!validSwaps(b).length) { shuffle(rng, b); steps.push({ k: 'shuffle', board: Array.from(b) }); }
  return { ok: true, steps };
}
function applyFill(b, coinV, E, pick) { E.forEach((i, k) => { b[i] = pick.v[k]; coinV[i] = pick.cv[k]; }); }
function snortCells(rng, b, n) {   // snort 1: 3-4 runes of the top row; 2: the whole top row; 3+: the top n-1 rows
  if (n === 1) { const len = 3 + Math.floor(rng() * 2), c0 = Math.floor(rng() * (C - len + 1)); const out = []; for (let c = c0; c < c0 + len; c++) out.push(c); return out; }
  const rows = Math.min(R - 1, Math.max(1, n - 1)), out = []; for (let i = 0; i < rows * C; i++) out.push(i); return out;
}
function shuffle(rng, b) {
  const st = []; for (let i = 0; i < N; i++) if (isStone(b[i])) st.push(i);
  for (let k = 0; k < 500; k++) { const vals = st.map(i => b[i]); for (let j = vals.length - 1; j > 0; j--) { const q = Math.floor(rng() * (j + 1)); [vals[j], vals[q]] = [vals[q], vals[j]]; }
    st.forEach((i, j) => b[i] = vals[j]); if (!hasLine(b) && validSwaps(b).length) return; }
}

// choose what drops into the empty cells E so the next wave pays exactly want.s stones and collects want.c coins
// (want = null: nothing pays and no coin; the cascade then ends unless sliding stones make a free line).
function fill(rng, b, coinV, E, want, opt, freeOnly = false, anyMoves = false) {
  const n = E.length, target = want ? want.s : 0, nc = want ? want.c.length : 0;
  if (nc > n) return null;
  const v = new Int8Array(n), cv = new Int32Array(n), fresh = new Uint8Array(N); for (const i of E) fresh[i] = 1;
  const tries = opt.tries || 300;
  const score = () => { E.forEach((i, k) => b[i] = v[k]); const w = evalWave(b, fresh); return w; };
  for (let tr = 0; tr < tries; tr++) {
    // coins in random cells
    const order = E.map((_, k) => k).sort(() => rng() - .5); const coinK = new Set(order.slice(0, nc));
    let ci = 0; for (let k = 0; k < n; k++) { if (coinK.has(k)) { v[k] = COIN; cv[k] = want.c[ci++]; } else { v[k] = -2; cv[k] = 0; } }
    // calm colours first (no line through a new rune)
    for (const k of order) { if (v[k] !== -2) continue; const i = E[k]; const cols = [0, 1, 2, 3, 4, 5].sort(() => rng() - .5); let set = false;
      for (const col of cols) { b[i] = col; if (!runAt(b, i)) { v[k] = col; set = true; break; } } if (!set) v[k] = RIME; b[i] = v[k]; }
    for (let k = 0; k < n; k++) b[E[k]] = v[k];
    let w = score();
    if (target > 0) {
      // climb: recolour one new rune at a time toward exactly `target` paid stones
      for (let step = 0; step < 60 && w.paid !== target; step++) {
        const k = order[Math.floor(rng() * n)]; if (v[k] === COIN) continue;
        let best = null, bestD = Infinity; const cur = v[k];
        for (const col of [0, 1, 2, 3, 4, 5].sort(() => rng() - .5)) { v[k] = col; const ww = score(); const d = Math.abs(ww.paid - target) + (ww.paid > target ? .5 : 0); if (d < bestD) { bestD = d; best = col; } }
        v[k] = best; w = score(); if (w.paid === cur) {}
      }
    }
    if (w.paid !== target) continue;
    if (w.coins.length !== nc) continue;
    if (freeOnly && w.paid) continue;
    if (!want && !freeOnly && w.paid) continue;
    // never leave the board with no move at the end
    if (!w.any && !anyMoves && !validSwaps(b).length) continue;
    const out = { v: Int8Array.from(v), cv: Int32Array.from(cv), w };
    for (const i of E) b[i] = -1;
    return out;
  }
  for (const i of E) b[i] = -1;
  return null;
}
