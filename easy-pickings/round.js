


export const KEY = 5, PADLOCK = 6;
export function lineDefs(n) {
  const L = [];
  for (let r = 0; r < n; r++) L.push(Array.from({ length: n }, (_, c) => r * n + c));
  for (let c = 0; c < n; c++) L.push(Array.from({ length: n }, (_, r) => r * n + c));
  L.push(Array.from({ length: n }, (_, k) => k * n + k)); L.push(Array.from({ length: n }, (_, k) => (n - 1 - k) * n + k));
  return L;
}
export const LINES4 = lineDefs(4), LINES6 = lineDefs(6);

export function runOf(b, cells) {
  let piece = -1, len = 0;
  for (const c of cells) { const v = b[c]; if (v === PADLOCK) break; if (v === KEY) { len++; continue; } if (piece === -1) piece = v; else if (v !== piece) break; len++; }
  return { piece: piece === -1 ? 4 : piece, len };
}

export const PAY4 = [[1, 2], [1, 2], [1, 2], [1, 3], [1, 4]];

export function bestRun(b, cells) { let best = null; for (let s = 0; s + 3 <= cells.length; s++) { const r = runOf(b, cells.slice(s)); if (r.len < 3) continue; const v = PAY4[r.piece][r.len - 3]; if (!best || v > best.v || (v === best.v && r.len > best.len)) best = { piece: r.piece, len: r.len, start: s, cells: cells.slice(s, s + r.len), v }; } return best; }

export const visibleLines = (b, LINES) => LINES.map((cells, line) => ({ line, ...runOf(b, cells) })).filter((x) => x.len >= 3);
const cols = (b, n) => Array.from({ length: n }, (_, c) => Array.from({ length: n }, (_, r) => b[r * n + c]));   



export function roundPlan(ev) {
  const errors = [], err = (m) => errors.push(m), steps = []; let shown = 0, b = null, mult = 1, end = null, vault = null, opened = new Set(), maxWin = false;
  const paid = new Map();
  for (const e of ev) {
    if (e.type === 'dial') mult = e.mult;
    else if (e.type === 'board') { b = e.cells.slice(); steps.push({ type: 'spin', columns: cols(b, 4) }); }
    else if (e.type === 'lines') {
      
      const now = LINES4.map((cells, line) => ({ line, ...bestRun(b, cells) })).filter((x) => x.v && x.v > (paid.get(x.line) || 0));
      const a = now.map((x) => `${x.line}:${x.piece}:${x.len}`).join(), z = e.lines.map((x) => `${x.line}:${x.piece}:${x.len}`).join();
      if (a !== z) err(`step ${e.n}: the lines on the board are not the book's lines (${a} vs ${z})`);
      for (const x of e.lines) { const r = bestRun(b, LINES4[x.line]); if (!r || x.cells.join() !== r.cells.join()) err(`step ${e.n}: line ${x.line} cells`); paid.set(x.line, r ? r.v : 0); }
      const sum = e.lines.reduce((s, x) => s + x.pay, 0); if (sum !== e.pay) err(`step ${e.n}: lines pay ${sum} but the step says ${e.pay}`);
      shown += e.pay; if (e.total !== undefined && e.total !== shown && !ev.some((x) => x.type === 'end' && x.maxWin)) err(`step ${e.n}: running total ${e.total} but ${shown}`);
      steps.push({ type: 'lines', n: e.n, ladder: e.ladder, lines: e.lines, pay: e.pay, total: shown });
    } else if (e.type === 'respin') {
      const locked = new Set(e.locks);
      for (let i = 0; i < 16; i++) { const free = !locked.has(i) && b[i] !== PADLOCK; if (free !== e.cells.includes(i)) err(`respin ${e.n}: cell ${i} ${free ? 'should' : 'should not'} respin`); }
      e.cells.forEach((c, k) => { b[c] = e.fills[k]; }); steps.push({ type: 'respin', n: e.n, cells: e.cells, locks: e.locks, columns: cols(b, 4) });
    } else if (e.type === 'padlocks') {
      const n = b.filter((v) => v === PADLOCK).length; if (n !== e.count || e.open !== n >= 3) err(`padlocks: board shows ${n}, book ${e.count}`);
      steps.push({ type: 'padlocks', count: e.count, lamps: e.lamps, open: e.open });
    } else if (e.type === 'vault') { vault = e; opened = new Set(); steps.push({ type: 'vault', boxes: e.boxes, mult: e.mult, drills: e.drills, keysEverywhere: e.keysEverywhere }); }
    else if (e.type === 'drill') {
      if (!vault) { err('a drill outside the vault'); continue; }
      const now = visibleLines(e.board, LINES6), a = now.map((x) => `${x.line}:${x.piece}:${x.len}`).join(), z = e.lines.map((x) => `${x.line}:${x.piece}:${x.len}`).join();
      if (a !== z) err(`drill ${e.n}: the lines on the board are not the book's lines`);
      let dp = 0;
      for (const x of e.lines) {
        const cr = LINES6[x.line].slice(0, x.len).filter((c) => !opened.has(c)); cr.forEach((c) => opened.add(c));
        if (cr.join() !== x.cracked.join()) err(`drill ${e.n}: line ${x.line} cracks the wrong boxes`);
        const p = cr.reduce((s, c) => s + vault.boxes[c], 0) * vault.mult; if (p !== x.pay) err(`drill ${e.n}: line ${x.line} pays ${x.pay}, its boxes add up to ${p}`); dp += p;
      }
      const capped = ev.some((x) => x.type === 'vaultEnd' && x.maxWin);
      if (capped ? e.pay > dp : e.pay !== dp) err(`drill ${e.n}: drill pays ${e.pay}, lines ${dp}`);
      shown += e.pay; steps.push({ type: 'drill', n: e.n, columns: cols(e.board, 6), lines: e.lines, pay: e.pay, extra: e.extra, drills: e.drills, opened: opened.size, total: shown });
    } else if (e.type === 'vaultEnd') { maxWin = !!e.maxWin; steps.push({ type: 'vaultEnd', pay: e.pay, opened: e.opened }); }
    else if (e.type === 'end') { end = e; steps.push({ type: 'end', win: e.win, maxWin: !!e.maxWin }); }
  }
  if (!end) err('no end event');
  const win = end ? end.win : 0; if (end && shown !== win) err(`shown ${shown} but the book pays ${win}`);
  return { ok: !errors.length, errors, shown, paid: win, zero: win === 0, vault: !!vault, maxWin: end ? !!end.maxWin : false, steps };
}

export function scriptOf(ev) {
  return ev.map((e) => (e.type === 'lines' ? 'L' + e.lines.length : e.type === 'respin' ? 'r' : e.type === 'drill' ? 'd' + e.lines.length : e.type === 'padlocks' ? 'p' + Math.min(e.count, 3) : e.type === 'end' ? (e.win ? (e.maxWin ? 'MAX' : 'WIN') : 'ZERO') : '')).join('');
}
