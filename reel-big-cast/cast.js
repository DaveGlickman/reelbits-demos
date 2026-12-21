// The cast. The player taps CAST and the board plays by itself; nothing on it can be touched, moved or changed.
// A book holds the whole round: the board the cast lands on, which lines it makes, what each pays, and the lures that drop in after.
// This file only turns a book into what is shown, and checks that what is shown is exactly what the book says (and pays exactly what it pays).
// It runs in the game and, unchanged, in the proof (math/proof_cast.mjs). Money never changes: it is the book's.
export const WILD = 6;
const key = (cells) => [...cells].sort((a, b) => a - b).join();

// every straight line of 3+ on a 6 x 6 board (bait tins stand in for any lure): [{ lure, cells }]
export function findRuns(b) {
  const out = [];
  for (const at of [(o, e) => o * 6 + e, (o, e) => e * 6 + o]) for (let o = 0; o < 6; o++) {
    for (let s = 0; s < 6;) {
      let lure = -1, e = s;
      while (e < 6) { const v = b[at(o, e)]; if (v !== WILD) { if (lure === -1) lure = v; else if (v !== lure) break; } e++; }
      if (e - s >= 3) { out.push({ lure: lure === -1 ? 5 : lure, cells: Array.from({ length: e - s }, (_, k) => at(o, s + k)) }); s = e; } else s++;
    }
  }
  return out;
}
export const lines = (b) => findRuns(b).map((r) => r.cells);

// a resting board has no line on it and nothing in the way of the next cast
export function calm(board, R6 = () => Math.floor(Math.random() * 6)) {
  const b = board.slice();
  for (let i = 0; i < 400; i++) { const made = lines(b); if (!made.length) return b; b[made[0][1]] = R6(); }
  return b;
}

// the cast lands on the book's board; the book's pair is already settled in it, so it shows as it lands
export function landing(ev, sw) { const c = ev.slice(); [c[sw[0]], c[sw[1]]] = [c[sw[1]], c[sw[0]]]; return c; }

// lures that have been cleared leave; the rest fall to the bottom of their column; the book's new lures come in from the top, lowest first
export function fall(b, gone, fills) {
  const n = b.slice();
  for (let c = 0; c < 6; c++) {
    const keep = []; for (let r = 5; r >= 0; r--) if (!gone.has(r * 6 + c)) keep.push(b[r * 6 + c]);
    for (let r = 5, k = 0; r >= 0; r--, k++) n[r * 6 + c] = k < keep.length ? keep[k] : fills[c][k - keep.length];
  }
  return n;
}

// one cascade: from the board the cast landed on, wave after wave, exactly the lines the book names. Returns { board, paid }.
export function cascade(board, waves, err, tag, start = 0, open = false) {
  let b = board, paid = 0, run = start;
  waves.forEach((w, i) => {
    const found = findRuns(b), want = new Map(w.runs.map((r) => [key(r.cells), r]));
    if (found.length !== w.runs.length || !found.every((f) => want.has(key(f.cells)) && want.get(key(f.cells)).lure === f.lure)) err(`${tag} wave ${i + 1}: the lines on the board are not the book's lines`);
    const sum = w.runs.reduce((t, r) => t + r.pay, 0); if (sum !== w.pay) err(`${tag} wave ${i + 1}: line pays ${sum} but the wave says ${w.pay}`);
    paid += w.pay; run += w.pay; if (w.total !== undefined && w.total !== run) err(`${tag} wave ${i + 1}: running total ${w.total} but ${run}`);
    b = fall(b, new Set(w.runs.flatMap((r) => r.cells)), w.fills);
  });
  // a fight's last cast stops the moment the fish is at the net, so lines may be left; every other cast plays out to a board with no line
  if (!open && findRuns(b).length) err(`${tag}: lines still on the board after the last wave`);
  return { board: b, paid };
}

// The whole round as shown, checked against the book. `events` is the book (or the server's round state); nothing else goes in,
// so there is no player input to get wrong. Returns { ok, errors, shown, paid, zero, steps }:
//   shown = what the waves and the catch add up to, in tenths of the bet; paid = the book's end.win.
export function roundPlan(events) {
  const errors = [], err = (m) => errors.push(m), steps = []; let shown = 0, catchPaid = 0, end = null, cur = null, bonus = null, maxWin = false;
  for (let n = 0; n < events.length; n++) {
    const ev = events[n];
    if (ev.type === 'board') {
      const sw = events[n + 1]; if (!sw || sw.type !== 'pair') { err('board without its pair'); continue; }
      cur = landing(ev.cells, [sw.a, sw.z]); steps.push({ type: 'cast', board: cur }); n++;
      if (findRuns(ev.cells).length) err('the book board already holds a line before the cast');
    } else if (ev.type === 'wave') {
      const grp = [ev]; while (events[n + 1] && events[n + 1].type === 'wave') grp.push(events[++n]);   // one cast's waves, to the last
      const r = cascade(cur, grp, err, `wave ${ev.n}`, shown); cur = r.board; shown += r.paid; grp.forEach((w) => steps.push({ type: 'wave', ev: w }));
    } else if (ev.type === 'bonus') bonus = ev;
    else if (ev.type === 'bcast') {
      if (findRuns(ev.board).length) err(`cast ${ev.n}: the book board already holds a line`);
      cur = landing(ev.board, ev.pair); steps.push({ type: 'cast', board: cur, n: ev.n });
      const r = cascade(cur, ev.waves, err, `cast ${ev.n}`, 0, !!bonus && ev.dist >= bonus.need); cur = r.board; shown += r.paid; if (r.paid !== ev.pay) err(`cast ${ev.n}: waves pay ${r.paid} but the cast says ${ev.pay}`);
      steps.push({ type: 'waves', ev });
    } else if (ev.type === 'catch') { if (ev.landed) { catchPaid = ev.pay; shown += ev.pay; } steps.push({ type: 'catch', ev }); }
    else if (ev.type === 'end') { end = ev; maxWin = !!ev.maxWin; }
  }
  if (!end) err('no end event');
  const paid = end ? end.win : 0;
  if (end && (maxWin ? shown < paid : shown !== paid)) err(`shown ${shown} but the book pays ${paid}`);
  return { ok: !errors.length, errors, shown, paid, zero: paid === 0, steps, bonus, catchPaid, maxWin };
}

// a signature of the script of a round (its shape, not its numbers), so the proof can name every distinct script
export function scriptOf(events) {
  const out = [];
  for (const e of events) {
    if (e.type === 'round' || e.type === 'meter') continue;
    if (e.type === 'board' || e.type === 'pair') { if (e.type === 'board') out.push('cast'); continue; }
    if (e.type === 'wave') out.push(`w${e.runs.map((r) => r.cells.length + (r.pay ? '$' : '0')).join('.')}`);
    else if (e.type === 'bonus') out.push('bonus');
    else if (e.type === 'bcast') out.push(`c(${e.waves.map((w) => w.runs.map((r) => r.cells.length + (r.pay ? '$' : '0')).join('.')).join('|')})`);
    else if (e.type === 'catch') out.push(e.landed ? 'landed' : 'lost');
    else if (e.type === 'bonusEnd') out.push('bend');
    else if (e.type === 'end') out.push(e.win ? (e.maxWin ? 'END-MAX' : 'END-WIN') : 'END-ZERO');
  }
  return out.join(' ');
}
