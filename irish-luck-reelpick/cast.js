


export const COLS = 6, ROWS = 5, COAL = 3, SCAT = 4, WILD = 5, COVER = -1;
export const PAYING = [0, 1, 2, 3, 6, 7, 8, 9];
export const MIN_DEPTH = { 6: 4, 7: 4, 8: 4, 9: 4 };   
export const idx = (c, r) => r * COLS + c;

export function findWins(b, open = COLS) {
  const wins = [];
  for (const s of PAYING) {
    let ways = 1, depth = 0; const cells = [];
    for (let c = 0; c < open; c++) {
      const hit = []; for (let r = 0; r < ROWS; r++) { const v = b[idx(c, r)]; if (v === s || v === WILD) hit.push(idx(c, r)); }
      if (!hit.length) break; ways *= hit.length; depth++; cells.push(...hit);
    }
    if (depth >= (MIN_DEPTH[s] || 3)) wins.push({ piece: s, depth, ways, cells });
  }
  return wins;
}
const sig = (w) => w.piece + ':' + w.depth + ':' + w.ways + ':' + [...w.cells].sort((x, y) => x - y).join(',');

export function fall(b, cells, fills, open = COLS) {
  const cl = new Set(cells), out = b.slice();
  for (let c = 0; c < open; c++) {
    const keep = []; for (let r = ROWS - 1; r >= 0; r--) if (!cl.has(idx(c, r))) keep.push(b[idx(c, r)]);
    const f = fills[c] || []; if (f.length !== ROWS - keep.length) return { bad: `column ${c}: the book has ${f.length} new pieces, ${ROWS - keep.length} are needed` };
    for (let r = ROWS - 1, k = 0; r >= 0; r--, k++) out[idx(c, r)] = k < keep.length ? keep[k] : f[k - keep.length];
  }
  return { b: out };
}

export const landOrder = (b, open) => { const o = []; for (let c = 0; c < open; c++) for (let r = ROWS - 1; r >= 0; r--) o.push(b[idx(c, r)]); return o; };

function chain(b, waves, open, label, errors, ice = -1) {   
  let paid = 0, newCoal = 0; const steps = [];
  for (const w of waves) {
    const found = findWins(b, open), a = found.map(sig).sort().join('|'), z = w.wins.map(sig).sort().join('|');
    if (a !== z) { errors.push(`${label} wave ${w.n}: the lines on the board are not the book's lines`); return { b, paid, newCoal, steps }; }
    const cells = []; for (const x of w.wins) cells.push(...x.cells);
    const f = fall(b, ice < 0 ? cells : cells.filter((q) => q % COLS !== ice), w.fills, open); if (f.bad) { errors.push(`${label} wave ${w.n}: ${f.bad}`); return { b, paid, newCoal, steps }; }
    paid += w.pay; steps.push({ board: b, wins: w.wins, cells, pay: w.pay, fills: w.fills, after: f.b });
    for (const fl of w.fills) for (const v of fl) if (v === COAL) newCoal++;
    b = f.b;
  }
  if (findWins(b, open).length) errors.push(`${label}: a line is left on the board`);
  return { b, paid, newCoal, steps };
}
export function roundPlan(ev) {
  const errors = []; let shown = 0, bonus = false, maxWin = false, waves = 0, drops = 0, maxMult = 1, end = null, baseTenths = 0, finalBoard = null, medallions = null;
  const base = [], coinSums = []; let bonusEv = null;
  for (let i = 0; i < ev.length; i++) {
    const e = ev[i];
    if (e.type === 'board') { const w = []; for (let k = i + 1; ev[k] && ev[k].type === 'wave'; k++) w.push(ev[k]); const r = chain(e.cells.slice(), w, COLS, 'base', errors); baseTenths = r.paid; shown += r.paid; waves += w.length; finalBoard = r.b; base.push(r); }
    else if (e.type === 'sockets') { medallions = e.medallions; const n = finalBoard ? finalBoard.filter((v) => v === SCAT).length : -1; if (n !== e.medallions) errors.push(`base: the book says ${e.medallions} medallions, the board shows ${n}`); if (e.bonus !== (n >= 3)) errors.push('base: the bonus flag does not agree with the medallions'); }
    else if (e.type === 'freeze') { const c = e.reel - 1, held = Array.from({ length: ROWS }, (_, q) => idx(c, q)); if (held.some((q, k) => e.board[q] !== e.held[k] || (finalBoard && finalBoard[q] !== e.held[k]))) errors.push('freeze: the held reel is not the one on the board'); const q = chain(e.board.slice(), e.waves, COLS, 'freeze', errors, c); if (q.paid !== e.pay) errors.push('freeze: the pay is not the sum of its falls'); shown += q.paid; waves += e.waves.length; finalBoard = q.b; }
    else if (e.type === 'bonus') { bonus = true; bonusEv = e; }
    else if (e.type === 'drop') {
      drops++; const open = e.open, b0 = e.board.slice(); let m = e.mult, coinI = 0, coinSum = 0;
      if (open !== Math.min(COLS, (bonusEv ? bonusEv.open0 : 3) + e.n - 1)) errors.push(`drop ${e.n}: wrong number of open columns`);
      for (let c = open; c < COLS; c++) for (let r = 0; r < ROWS; r++) if (b0[idx(c, r)] !== COVER) errors.push(`drop ${e.n}: a covered column holds a piece`);
      const r = chain(b0, e.waves, open, 'drop ' + e.n, errors);
      const landed = landOrder(e.board, open).filter((v) => v === COAL).length + r.newCoal;
      if (landed !== e.coins.length) errors.push(`drop ${e.n}: ${landed} cauldrons land but the book has ${e.coins.length} coins`);
      for (const x of e.coins) coinSum += x;
      if (e.multAfter < e.mult + 0 || e.multAfter > e.mult + e.coins.length) errors.push(`drop ${e.n}: the multiplier does not follow the coins`);
      if (e.drop !== r.paid * e.mult) errors.push(`drop ${e.n}: wins ${r.paid} x ${e.mult} != ${e.drop}`);
      maxMult = Math.max(maxMult, e.multAfter); waves += e.waves.length; shown += e.drop + coinSum; coinSums.push(coinSum);
      if (drops > 1 && e.mult !== (ev.filter((x) => x.type === 'drop')[drops - 2].multAfter)) errors.push(`drop ${e.n}: the multiplier does not carry over`);
    }
    else if (e.type === 'bonusEnd') { maxWin = !!e.maxWin; const ds = ev.filter((x) => x.type === 'drop'); const wp = ds.reduce((s, x) => s + x.drop, 0), pot = coinSums.reduce((s, x) => s + x, 0);
      if (e.winsPay !== wp || e.pot !== pot) errors.push('bonusEnd: the totals are not the drops\' totals'); if (e.pay !== (maxWin ? e.pay : wp + pot)) errors.push('bonusEnd: pay is not wins plus coins'); if (maxWin) shown = baseTenths + e.pay; }
    else if (e.type === 'end') end = e;
  }
  if (!end) errors.push('no end event');
  const paid = end ? end.win : 0; if (end && shown !== paid) errors.push(`shown ${shown} != paid ${paid}`);
  return { ok: !errors.length, errors, shown, paid, zero: paid === 0, bonus, maxWin, waves, drops, maxMult, base };
}

export const scriptOf = (ev) => ev.map((e) => (e.type === 'wave' ? 'w' + e.wins.length : e.type === 'drop' ? 'd' + e.waves.length : e.type === 'bonus' ? 'B' : e.type[0])).join('').slice(0, 80);
