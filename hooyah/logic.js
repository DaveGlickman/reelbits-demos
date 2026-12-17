// HOOYAH! book playback logic (no drawing). Pure functions shared by the page (play.js) and the node check (tools/check_books.mjs).
// The grid is g[reel][row] of symbol keys; book boards are 24-letter strings in cell order (cell = reel * 4 + row, row 0 = top).
// Everything here follows game/math/BOOK_FORMAT.md exactly; nothing is invented.
export const SYM = {
  L: 'h4_leader', D: 'h3_demo', H: 'h2_heli', B: 'h1_boat', O: 'm4_radio', K: 'm3_knife', N: 'm2_goggles', M: 'm1_mask',
  F: 'l4_flare', R: 'l3_rope', C: 'l2_compass', T: 'l1_tags', X: 'w_leader', Y: 'w_demo', G: 's_go',
};
export const LETTER = Object.fromEntries(Object.entries(SYM).map(([k, v]) => [v, k]));
export const isOp = (s) => s === 'w_leader' || s === 'w_demo';
export const cellRC = (cell) => [Math.floor(cell / 4), cell % 4];
export function boardToGrid(board) { return Array.from({ length: 6 }, (_, c) => Array.from({ length: 4 }, (_, r) => SYM[board[c * 4 + r]])); }
export function gridToBoard(g) { let s = ''; for (let c = 0; c < 6; c++) for (let r = 0; r < 4; r++) s += g[c][r] ? LETTER[g[c][r]] : '.'; return s; }

// the cells a tumble's wins use: every square of the winning symbol or an operator on the winning reels
export function winCells(g, wins) {
  const set = new Set();
  for (const [L, reels] of wins) { const s = SYM[L]; for (let c = 0; c < reels; c++) for (let r = 0; r < 4; r++) if (g[c][r] === s || isOp(g[c][r])) set.add(c * 4 + r); }
  return [...set].sort((a, b) => a - b);
}
// operators step one reel left, all at once; the square stepped onto is cleared. Returns the cleared (non-operator) cells.
export function applyMoves(g, moves) {
  const cleared = [];
  for (const [from] of moves) { const [c, r] = cellRC(from); g[c][r] = null; }
  for (const [, to, op] of moves) { if (to < 0) continue; const [c, r] = cellRC(to); if (g[c][r] && !isOp(g[c][r])) cleared.push(to); g[c][r] = SYM[op]; }
  return cleared;
}
export function applyBlasts(g, blasts) { for (const [, cells] of blasts) for (const cell of cells) { const [c, r] = cellRC(cell); g[c][r] = null; } }
// gravity: in each reel the operators hold their squares; the other symbols slide to the lowest free squares (keeping their order);
// the new symbols (listed top to bottom) fill the free squares at the top. Returns per reel { slides: [[fromRow, toRow]], fresh: [[row, key]] }.
export function applyDrop(g, drop) {
  const plan = [];
  for (let c = 0; c < 6; c++) {
    const keep = []; for (let r = 3; r >= 0; r--) if (g[c][r] && !isOp(g[c][r])) keep.push([r, g[c][r]]);
    const slots = []; for (let r = 3; r >= 0; r--) if (!isOp(g[c][r])) slots.push(r);
    const col = g[c].map((s) => (isOp(s) ? s : null)), slides = [];
    let j = 0; for (const r of slots) { if (j < keep.length) { col[r] = keep[j][1]; slides.push([keep[j][0], r]); j++; } }
    const free = slots.slice(j).sort((a, b) => a - b), neu = (drop[c] || '').split('');
    if (neu.length !== free.length) throw new Error(`reel ${c}: ${neu.length} new symbols for ${free.length} free squares`);
    const fresh = free.map((r, k) => [r, SYM[neu[k]]]); for (const [r, s] of fresh) col[r] = s;
    g[c] = col; plan.push({ slides, fresh });
  }
  return plan;
}
// one tumble applied to a grid, with checks; throws on any disagreement with the book
export function applyTumble(g, t) {
  const cells = winCells(g, t.wins), removed = cells.filter((cell) => { const [c, r] = cellRC(cell); return !isOp(g[c][r]); });
  if (removed.join() !== [...t.removed].sort((a, b) => a - b).join()) throw new Error(`step ${t.step}: removed ${removed} vs book ${t.removed}`);
  for (const cell of removed) { const [c, r] = cellRC(cell); g[c][r] = null; }
  if (t.maxWin && !t.drop) return { cells, removed };
  applyMoves(g, t.moves || []); applyBlasts(g, t.blasts || []);
  if (t.intel && t.intel.cell >= 0) { const [c, r] = cellRC(t.intel.cell); g[c][r] = SYM[t.intel.op]; }
  applyDrop(g, t.drop);
  const b = gridToBoard(g); if (b !== t.board) throw new Error(`step ${t.step}: board ${b} vs book ${t.board}`);
  return { cells, removed };
}
// the round's money, in tenths of the base bet, summed the way the page credits it: base tumbles + the Raid total (or the Extraction result)
export function roundCredit(events) {
  let base = 0, raidTumbles = 0, raid = 0, extraction = null, end = null, inRaid = false;
  for (const e of events) {
    if (e.type === 'raidStart') inRaid = true;
    if (e.type === 'tumble') { if (inRaid) raidTumbles += e.win; else base += e.win; }
    if (e.type === 'raidEnd') raid = e.win;
    if (e.type === 'extraction') extraction = e.win;
    if (e.type === 'end') end = e;
  }
  return { base, raidTumbles, raid, extraction, total: base + (extraction ?? raid), end };
}
