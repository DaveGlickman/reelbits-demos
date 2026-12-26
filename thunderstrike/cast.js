





export const COLS = 5, ROWS = 6, N = 30, LOCK = 6, BOLT = 5, NEED = 9, FAV_NEED = 8, MAX_WAVES = 60;
export const LADDER = [1, 1, 2, 2, 3, 3, 4], LADDER_BONUS = [1, 2, 4, 6, 10, 15, 25];
const ladder = (L, n) => L[Math.min(L.length - 1, n - 1)];


export function paying(b, fav, nd) {
  const cells = Array.from({ length: 6 }, () => []); b.forEach((v, i) => { if (v >= 0 && v < 6) cells[v].push(i); });
  const out = []; for (let p = 0; p < 6; p++) if (cells[p].length >= (p === fav ? ((nd && nd.favNeed) || FAV_NEED) : ((nd && nd.need) || NEED))) out.push({ piece: p, count: cells[p].length, cells: cells[p] });
  return out;
}
export const locksOn = (b) => b.reduce((n, v) => n + (v === LOCK), 0);

export function forkCells(b) {
  const out = new Set();
  b.forEach((v, i) => { if (v !== LOCK) return; const c = i % COLS, r = (i / COLS) | 0; for (const [dc, dr] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) { const c2 = c + dc, r2 = r + dr; if (c2 < 0 || c2 >= COLS || r2 < 0 || r2 >= ROWS) continue; const j = r2 * COLS + c2; if (b[j] !== LOCK && b[j] !== BOLT) out.add(j); } });
  return [...out].sort((a, z) => a - z);
}

export function fall(b, gone, fills) {
  const n = b.slice();
  for (let c = 0; c < COLS; c++) {
    const keep = []; for (let r = ROWS - 1; r >= 0; r--) if (!gone.has(r * COLS + c)) keep.push(b[r * COLS + c]);
    for (let r = ROWS - 1, k = 0; r >= 0; r--, k++) n[r * COLS + c] = k < keep.length ? keep[k] : fills[c][k - keep.length];
  }
  return n;
}
const same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);


export function cascade(board, waves, fav, err, tag, L, nd) {
  let b = board, paid = 0;
  waves.forEach((w, i) => {
    const found = paying(b, fav, nd);
    if (w.n !== i + 1) err(`${tag} wave ${i + 1}: numbered ${w.n}`);
    if (w.mult !== ladder(L, i + 1)) err(`${tag} wave ${i + 1}: multiplier ${w.mult} but the ladder says ${ladder(L, i + 1)}`);
    if (found.length !== w.counts.length || !found.every((f, k) => w.counts[k].piece === f.piece && w.counts[k].count === f.count && same(w.counts[k].cells, f.cells))) err(`${tag} wave ${i + 1}: the kinds on the board are not the book's kinds`);
    const sum = w.counts.reduce((t, r) => t + r.pay, 0); if (sum !== w.pay) err(`${tag} wave ${i + 1}: kinds pay ${sum} but the wave says ${w.pay}`);
    paid += w.pay; b = fall(b, new Set(w.counts.flatMap((r) => r.cells)), w.fills);
  });
  if (paying(b, fav, nd).length) err(`${tag}: a kind still pays on the board after the last wave`);
  return { board: b, paid };
}



export function roundPlan(events) {
  const errors = [], err = (m) => errors.push(m), steps = []; let shown = 0, end = null, cur = null, bonus = null, maxWin = false, fav = -1, nd = null, baseDone = false, bonusPaid = 0;
  for (const ev of events) { if (ev.type === 'round') { fav = ev.fav; nd = { need: ev.need, favNeed: ev.favNeed }; } else if (ev.type === 'board') { cur = ev.cells.slice(); steps.push({ type: 'strike', board: cur }); } else if (ev.type === 'bonus') bonus = ev; }
  
  const baseWaves = events.filter((e) => e.type === 'wave'), board0 = events.find((e) => e.type === 'board'), lk = events.find((e) => e.type === 'locks');
  if (board0) {
    const r = cascade(board0.cells.slice(), baseWaves, fav, err, 'base', LADDER, nd); cur = r.board; shown += r.paid; baseWaves.forEach((w) => steps.push({ type: 'wave', ev: w }));
    if (!lk) err('no locks event'); else { const l = locksOn(cur); if (lk.count !== l) err(`locks: book says ${lk.count}, board holds ${l}`); if (lk.bonus !== (l >= 3)) err('bonus flag disagrees with the locks'); if (lk.bonus !== !!bonus) err('bonus presence disagrees with the locks'); steps.push({ type: 'locks', ev: lk }); }
    baseDone = true;
  } else if (!bonus || !bonus.bought) err('no board and no bought bonus');
  if (bonus) {
    if (baseDone && !same(bonus.start, cur)) err('the bonus does not start from the board the round ended on');
    cur = bonus.start.slice(); let k = 0, best = 0;
    const prizeAt = (n) => (n >= bonus.mega ? bonus.megaPay : n >= bonus.storm2 ? bonus.stormPays[1] : n >= bonus.storm1 ? bonus.stormPays[0] : 0);
    if (bonus.bought && locksOn(cur) !== (bonus.startLocks === undefined ? locksOn(cur) : bonus.startLocks)) err('bought board locks');
    for (const ev of events) {
      if (ev.type !== 'strike') continue; k++;
      if (ev.n !== k) err(`strike numbered ${ev.n}, expected ${k}`);
      if (!same(ev.board, cur)) err(`strike ${ev.n}: the board is not where the last strike left it`);
      steps.push({ type: 'strike', board: cur.slice(), n: ev.n, hits: ev.hits });
      ev.hits.forEach((h) => { cur[h.cell] = h.piece; });
      let prize = prizeAt(locksOn(cur)); if (prize <= best) prize = 0; else best = prize; const mega = prize > 0; if (!!ev.mega !== mega || (ev.prize || 0) !== prize) err(`strike ${ev.n}: storm prize ${ev.prize || 0} but the locks say ${prize}`); if (!!ev.mega !== mega) err(`strike ${ev.n}: full-storm flag ${ev.mega} but the locks say ${mega}`);
      const forks = mega ? cur.map((v, j) => j).filter((j) => cur[j] !== LOCK && cur[j] !== BOLT) : forkCells(cur);
      if (!same(forks, ev.forks)) err(`strike ${ev.n}: the forks are not the locked tiles' forks`);
      forks.forEach((j) => { cur[j] = BOLT; });
      const r = cascade(cur, ev.waves, fav, err, `strike ${ev.n}`, LADDER_BONUS); cur = r.board;
      if (mega && ev.waves.length && ev.waves[0].counts.some((c) => c.piece === BOLT) && ev.waves[0].counts.find((c) => c.piece === BOLT).pay !== prize) err(`strike ${ev.n}: a full storm's first bolt prize is not ${prize}`);
      if (mega && !(ev.waves.length && ev.waves[0].counts.some((c) => c.piece === BOLT))) err(`strike ${ev.n}: a full storm without a bolt prize`);
      if (r.paid !== ev.pay) err(`strike ${ev.n}: waves pay ${r.paid} but the strike says ${ev.pay}`);
      if (locksOn(cur) !== ev.locks) err(`strike ${ev.n}: locks ${locksOn(cur)} but the book says ${ev.locks}`);
      bonusPaid += r.paid; steps.push({ type: 'waves', ev });
    }
    if (k !== bonus.strikes) err(`bonus has ${k} strikes, expected ${bonus.strikes}`);
    shown += bonusPaid;
  }
  for (const ev of events) if (ev.type === 'end') { end = ev; maxWin = !!ev.maxWin; }
  if (!end) err('no end event');
  const paid = end ? end.win : 0;
  if (end && (maxWin ? shown < paid : shown !== paid)) err(`shown ${shown} but the book pays ${paid}`);
  return { ok: !errors.length, errors, shown, paid, zero: paid === 0, steps, bonus, maxWin };
}


export function scriptOf(events) {
  const out = [];
  for (const e of events) {
    if (e.type === 'round') continue;
    if (e.type === 'board') out.push('strike');
    else if (e.type === 'wave') out.push(`w${e.counts.length}`);
    else if (e.type === 'locks') out.push(e.bonus ? 'LOCKS3' : 'L');
    else if (e.type === 'bonus') out.push(e.bought ? 'bought' : 'bonus');
    else if (e.type === 'strike') out.push(`s${e.hits.length}f${Math.min(e.forks.length, 9)}${e.mega ? 'M' : ''}(${e.waves.map((w) => w.counts.length).join('')})`);
    else if (e.type === 'bonusEnd') out.push('bend');
    else if (e.type === 'end') out.push(e.win ? (e.maxWin ? 'END-MAX' : 'END-WIN') : 'END-ZERO');
  }
  return out.join(' ');
}
