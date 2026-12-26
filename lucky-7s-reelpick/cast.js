

export const COLS = 5, ROWS = 5, SEVEN = 5, LOCK = -1;
const idx = (c, r) => r * COLS + c;
export function findRuns(b) {
  const runs = [];
  const scan = (n, m, at) => { for (let o = 0; o < n; o++) { let s = 0; while (s < m) { const v = b[at(o, s)]; let e = s + 1; if (v >= 0) while (e < m && b[at(o, e)] === v) e++; if (v >= 0 && e - s >= 3) runs.push({ piece: v, cells: Array.from({ length: e - s }, (_, k) => at(o, s + k)) }); s = e; } } };
  scan(ROWS, COLS, (r, c) => idx(c, r)); scan(COLS, ROWS, (c, r) => idx(c, r));
  return runs;
}

export function fall(b, cells, fills) {
  const cl = new Set(cells); const out = b.slice();
  for (let c = 0; c < COLS; c++) { let wr = ROWS - 1, k = 0; const f = fills[c];
    for (let r = ROWS - 1; r >= -1; r--) { const wall = r < 0 || out[idx(c, r)] === LOCK;
      if (wall) { for (; wr > r; wr--) { if (k >= f.length) return { b: out, bad: 'too few new pieces in column ' + c }; out[idx(c, wr)] = f[k++]; } wr = r - 1; continue; }
      if (!cl.has(idx(c, r))) { out[idx(c, wr)] = out[idx(c, r)]; wr--; } }
    if (k !== f.length) return { b: out, bad: 'too many new pieces in column ' + c }; }
  return { b: out };
}
function playWaves(b, waves, errors, label) {
  let shown = 0, left = waves.slice();
  while (left.length) {
    const w = left.shift(), runs = findRuns(b); const a = runs.map((r) => r.piece + ':' + r.cells.join(',')).sort().join('|'), z = w.runs.map((r) => r.piece + ':' + r.cells.join(',')).sort().join('|');
    if (a !== z) { errors.push(`${label} wave ${w.n}: the lines on the board are not the book's lines`); return { b, shown }; }
    shown += w.runs.reduce((s, r) => s + r.pay, 0);
    const cells = []; for (const r of w.runs) cells.push(...r.cells); const f = fall(b, cells, w.fills); if (f.bad) { errors.push(`${label} wave ${w.n}: ${f.bad}`); return { b, shown }; } b = f.b;
  }
  return { b, shown };
}

export function roundPlan(ev) {
  const errors = []; let shown = 0, bonus = false, maxWin = ev.some((x) => x.type === 'bonusEnd' && x.maxWin), waves = 0, steps = 0, end = null;
  for (let i = 0; i < ev.length; i++) { const e = ev[i];
    if (e.type === 'board') { const w = []; for (let k = i + 1; ev[k] && ev[k].type === 'wave'; k++) w.push(ev[k]); const r = playWaves(e.cells.slice(), w, errors, 'base'); shown += r.shown; waves += w.length; if (findRuns(r.b).length) errors.push('base: a line is left on the board'); }
    if (e.type === 'step') { steps++; bonus = true; const b = e.board.map((v, k) => (e.locked.includes(k) ? LOCK : v)); const r = playWaves(b, e.waves, errors, 'step ' + e.n); shown += r.shown; waves += e.waves.length; if (findRuns(r.b).length && !maxWin) errors.push(`step ${e.n}: a line is left on the board`); }
    if (e.type === 'end') end = e; }
  if (!end) errors.push('no end event');
  const paid = end ? end.win : 0; if (end && (maxWin ? shown < paid : shown !== paid)) errors.push(`shown ${shown} != paid ${paid}`);
  return { ok: !errors.length, errors, shown: maxWin ? paid : shown, paid, zero: paid === 0, bonus, maxWin, waves, steps };
}

export const scriptOf = (ev) => ev.map((e) => (e.type === 'wave' ? 'w' + e.runs.length : e.type === 'step' ? 's' + e.waves.length : e.type[0])).join('').replace(/(w\d+)(?=\1)/g, '$1').slice(0, 60);
