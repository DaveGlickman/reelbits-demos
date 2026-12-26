






export const C = 6, R = 6, N = C * R, NK = 6;
export function makeRng(a, b = 0) {
  let s = (a ^ 0x9e3779b9) >>> 0, t = (b + 0x6d2b79f5) >>> 0;
  const sm = () => { s = (s + 0x9e3779b9) >>> 0; let z = s ^ t; z = Math.imul(z ^ (z >>> 16), 0x85ebca6b); z = Math.imul(z ^ (z >>> 13), 0xc2b2ae35); t = (t + 0x632be5ab) >>> 0; return (z ^ (z >>> 16)) >>> 0; };
  let x0 = sm(), x1 = sm(), x2 = sm(), x3 = sm();
  return () => { x0 >>>= 0; x1 >>>= 0; x2 >>>= 0; x3 >>>= 0; let t2 = (x0 + x1) | 0; x0 = x1 ^ (x1 >>> 9); x1 = (x2 + (x2 << 3)) | 0; x2 = (x2 << 21) | (x2 >>> 11); x3 = (x3 + 1) | 0; t2 = (t2 + x3) | 0; x2 = (x2 + t2) | 0; return (t2 >>> 0) / 4294967296; };
}
const ri = (rng, n) => Math.floor(rng() * n);
const ROWS = [], COLS = [];
for (let y = 0; y < R; y++) ROWS.push(Array.from({ length: C }, (_, x) => x * R + y));
for (let x = 0; x < C; x++) COLS.push(Array.from({ length: R }, (_, y) => x * R + y));
const STRIPS = [...ROWS, ...COLS];
export const colOf = i => (i / R) | 0;
export const NB = Array.from({ length: N }, (_, i) => { const x = colOf(i), y = i % R; return [x > 0 && i - R, x < C - 1 && i + R, y > 0 && i - 1, y < R - 1 && i + 1].filter(v => v !== false); });
export function findLines(b) {   
  const out = [];
  for (const s of STRIPS) for (let i = 0; i < s.length;) {
    const v = b[s[i]]; let e = i + 1; if (v >= 0) while (e < s.length && b[s[e]] === v) e++;
    if (e - i >= 3) out.push({ k: v, len: e - i, cells: s.slice(i, e) });
    i = e;
  }
  return out;
}
function runAt(b, i) {
  const v = b[i]; if (v < 0) return false; const x = colOf(i), y = i % R;
  let h = 1; for (let k = x - 1; k >= 0 && b[k * R + y] === v; k--) h++; for (let k = x + 1; k < C && b[k * R + y] === v; k++) h++; if (h >= 3) return true;
  let w = 1; for (let k = y - 1; k >= 0 && b[x * R + k] === v; k--) w++; for (let k = y + 1; k < R && b[x * R + k] === v; k++) w++; return w >= 3;
}
export const hasLine = b => { for (let i = 0; i < N; i++) if (runAt(b, i)) return true; return false; };
export function isSwap(b, a, z) { if (b[a] < 0 || b[z] < 0 || b[a] === b[z] || !NB[a].includes(z)) return false; const t = b[a]; b[a] = b[z]; b[z] = t; const ok = runAt(b, a) || runAt(b, z); b[z] = b[a]; b[a] = t; return ok; }
export function validSwaps(b) {
  const out = [];
  for (let i = 0; i < N; i++) for (const j of [i + R < N ? i + R : -1, i % R < R - 1 ? i + 1 : -1]) if (j >= 0 && isSwap(b, i, j)) out.push([i, j]);
  return out;
}
export const pickKind = rng => ri(rng, NK);
export function freshBoard(rng) {   
  for (;;) {
    const b = new Int8Array(N).fill(-1);
    for (let i = 0; i < N; i++) { do { b[i] = pickKind(rng); } while (runAt(b, i)); }
    if (validSwaps(b).length) return b;
  }
}
export function evalWave(b, fresh) {
  const paid = [], free = [];
  for (const L of findLines(b)) (fresh && L.cells.some(i => fresh[i]) ? paid : free).push(L);
  return { paid, free, any: paid.length + free.length > 0 };
}
export function breakCells(b, w) { for (const L of [...w.paid, ...w.free]) for (const i of L.cells) b[i] = -1; }
export const clearCol = (b, x) => { const c = []; for (let y = 0; y < R; y++) { const i = x * R + y; if (b[i] >= 0) c.push(i); b[i] = -1; } return c; };
export function fall(b, moves) {   
  const empty = [];
  for (let x = 0; x < C; x++) {
    let wr = 0;
    for (let y = 0; y < R; y++) { const i = x * R + y; if (b[i] >= 0) { const j = x * R + wr; if (j !== i) { b[j] = b[i]; b[i] = -1; if (moves) moves.push([i, j]); } wr++; } }
    for (let y = wr; y < R; y++) empty.push(x * R + y);
  }
  return empty;
}
export const linesKey = l => l.map(([k, n]) => k * 10 + n).sort((a, b) => a - b).join(',');




export const MAX_LINES = 3, MAX_PIECES = 14, MAX_WAVES = 12;
export const waveOk = l => l.length <= MAX_LINES && l.reduce((n, [, len]) => n + len, 0) <= MAX_PIECES;
export function playNatural(rng, b, swap, o) {
  const b0 = Int8Array.from(b);
  for (let tr = 0; tr < 200; tr++) { b.set(b0); const w = drawNatural(rng, b, swap, o); if (w) return w; }
  throw new Error('no drawable swipe');
}
function drawNatural(rng, b, [a, z], o) {
  const t = b[a]; b[a] = b[z]; b[z] = t;
  const col = colOf(z), waves = []; let safe0 = false, fresh = null;
  for (let guard = 0; ; guard++) {
    if (guard > 60) return null;
    const w = evalWave(b, fresh); if (!w.any) return { safe0, waves };
    let safe = false;
    if (guard === 0) safe = safe0 = rng() < o.s0;
    else if (w.paid.length) { const l = w.paid.map(L => [L.k, L.len]); if (!waveOk(l) || waves.length >= MAX_WAVES) return null; safe = rng() < o.sw; waves.push({ l, safe }); }
    breakCells(b, w); if (safe) clearCol(b, col);
    fresh = new Uint8Array(N);
    for (const i of fall(b)) { fresh[i] = 1; let k = -1; if (rng() < o.q) { const nb = NB[i].filter(j => b[j] >= 0); if (nb.length) k = b[nb[ri(rng, nb.length)]]; } b[i] = k >= 0 ? k : pickKind(rng); }
  }
}





export function build(rng, b, swap, script, o = {}) {
  const [a, z] = swap, col = colOf(z), sc = script.waves, steps = [{ k: 'swap', a, z }]; const t = b[a]; b[a] = b[z]; b[z] = t;
  let w = evalWave(b, null), bi = 0, shakes = 0, bw = -1, safe = !!script.safe0;
  for (let guard = 0; ; guard++) {
    if (guard > 200) return { ok: false, why: 'guard', steps, shakes };
    steps.push({ k: 'wave', lines: [...w.paid.map(L => ({ ...L, paid: true })), ...w.free.map(L => ({ ...L, paid: false }))], bookWave: bw });
    breakCells(b, w);
    if (safe) { steps.push({ k: 'safe', col, cells: clearCol(b, col), bookWave: bw }); safe = false; }
    let pick = null, moves = [], tries = 0;
    for (;;) {
      const E = fall(b, moves), want = bi < sc.length ? sc[bi].l : null;
      pick = fill(rng, b, E, want, 80);
      if (!pick && want && findLines(b).length) pick = fill(rng, b, E, null, 60);   
      if (pick && (!want || pick.w.any)) break;
      if (pick) { b.set(pick.b); steps.push({ k: 'fall', moves, drops: pick.drops }); } else steps.push({ k: 'fall', moves, drops: [] });
      if (++tries > 6) return { ok: false, why: 'shake', steps, shakes };
      shakes++; const cells = []; for (let x = 0; x < C; x++) for (let y = tries === 1 ? 3 : 0; y < R; y++) if (b[x * R + y] >= 0) cells.push(x * R + y);
      steps.push({ k: 'shake', cells }); for (const i of cells) b[i] = -1; moves = [];
    }
    b.set(pick.b); steps.push({ k: 'fall', moves, drops: pick.drops }); w = pick.w;
    if (!w.any) break;
    if (w.paid.length) { bw = bi; safe = !!sc[bi].safe; bi++; } else bw = -1;
  }
  if (bi < sc.length) return { ok: false, why: 'short', steps, shakes };
  if (!validSwaps(b).length) { shuffle(rng, b); steps.push({ k: 'shuffle', board: Array.from(b) }); }
  return { ok: true, steps, shakes };
}
function shuffle(rng, b) {
  for (let k = 0; k < 500; k++) { for (let j = N - 1; j > 0; j--) { const q = ri(rng, j + 1); const t = b[j]; b[j] = b[q]; b[q] = t; } if (!hasLine(b) && validSwaps(b).length) return; }
  b.set(freshBoard(rng));
}

function fill(rng, b, E, want, tries) {
  const key = want ? linesKey(want) : '', lines = want ? [...want].sort((p, q) => q[1] - p[1]) : [];
  const inE = new Uint8Array(N); for (const i of E) inE[i] = 1;
  for (let tr = 0; tr < tries; tr++) {
    const c = Int8Array.from(b), open = Uint8Array.from(inE); let ok = true;
    for (const [k, len] of lines) {
      const spots = [];
      for (const s of STRIPS) for (let i = 0; i + len <= s.length; i++) {
        let fit = true, need = 0, isNew = false;
        for (let q = i; q < i + len; q++) { const cell = s[q]; if (open[cell]) { need++; isNew = true; } else if (c[cell] !== k) { fit = false; break; } else if (inE[cell]) isNew = true; }
        if (fit && i > 0 && !open[s[i - 1]] && c[s[i - 1]] === k) fit = false;
        if (fit && i + len < s.length && !open[s[i + len]] && c[s[i + len]] === k) fit = false;
        if (fit && isNew && need) spots.push([s, i]);
      }
      if (!spots.length) { ok = false; break; }
      const [s, i] = spots[ri(rng, spots.length)];
      for (let q = i; q < i + len; q++) if (open[s[q]]) { c[s[q]] = k; open[s[q]] = 0; }
    }
    if (!ok) continue;
    for (const i of E) {
      if (!open[i]) continue; let done = false;
      for (let q = 0; q < 24 && !done; q++) { c[i] = q < 18 ? pickKind(rng) : q - 18; if (!runAt(c, i)) done = true; }
      if (!done) { ok = false; break; }
    }
    if (!ok) continue;
    const w = evalWave(c, inE);
    if (linesKey(w.paid.map(L => [L.k, L.len])) !== key) continue;
    if (!w.any && !validSwaps(c).length && tr < tries - 5) continue;
    return { b: c, w, drops: E.map(i => [i, c[i]]) };
  }
  return null;
}
