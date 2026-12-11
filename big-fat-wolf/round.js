// BIG FAT WOLF, Stage 4: one paid round (a real book) turned into a timeline in absolute time.
// makeRound(book, T0, opts) -> { EV, DUR, tEnd, sizeAt(t), gridAt(t), food, foodState(f,t), pose(t), pays: [[t, tenths]], total }
// Everything is a pure function of t, so the game can be played live, skipped (clock runs faster) or captured frame by frame.
import { key, clamp, lerp, sstep, E } from './rig.js';

const S = Math.sin, PI = Math.PI, PI2 = Math.PI * 2;
export const COLS = 6, ROWS = 5;
export const LOW = new Set(['B', 'A', 'C']);
export const LADDER = [1, 2, 3, 5, 10];
export const SIZE_NAMES = ['LEAN', 'PECKISH', 'PLUMP', 'STUFFED', 'ENORMOUS'];

const bounce = u => u < 0.78 ? (u / 0.78) * (u / 0.78) : 1 - 0.06 * S((u - 0.78) / 0.22 * PI);
// irregular blinks on the absolute clock, never two close together
function blinkAt(t) {
  const P = 3.7, k = Math.floor(t / P), ph = t - k * P, off = 0.4 + ((k * 7919) % 23) / 23 * 2.6;
  const u = (ph - off) / 0.11; return u > 0 && u < 1 ? S(u * PI) : 0;
}

// big-win tiers by the multiple of the bet: [threshold x bet, name, seconds on screen]
export const TIERS = [[15, 'YUMMY!', 2.6], [50, 'BIG FEAST!', 3.4], [200, 'BELLY BUSTER!', 4.4], [1000, 'GREEDY GUTS!', 5.4]];
// v21e (Dave: 'when he licks his lips his tongue comes out of his mouth'): the jaw opens enough that the tongue visibly comes OUT of
// the mouth, and it sweeps along the upper lip instead of up across the snout
const LICK_JAW = 16, LICK_Y = 244;
const MEAL_STRETCH = 1.3, BLOW_STRETCH = 1.25;   // v21b: clip moments run longer (clips are cut to 2.4 x 1.3 = 3.1 s and 1.9 x 1.25 = 2.4 s)
const OWN = new Set(['snatch', 'meal', 'breath', 'bigwin', 'bonusIntro', 'trigger', 'retrigger', 'burp', 'fume', 'feast', 'undress']);
const tierOf = x => { let t = -1; TIERS.forEach((tt, i) => { if (x >= tt[0]) t = i; }); return t; };
// panel 3 (3 of 3): "no big-win show". The figure now CLIMBS through the tiers: YUMMY! holds while it runs up to 50x, then BIG FEAST!
// stamps over it, and so on, each step with a sting, a camera kick and a bigger dance. e.at(t) -> { v, tier, since, u }
function climbEv(e) {
  // v14c (QB: the board opened on its final figure, then "0x BET", then restarted from $0.01): the count starts at the first tier's figure
  const stops = [Math.max(e.from, TIERS[0][0] * 10)]; for (let i = 1; i <= e.tier; i++) stops.push(TIERS[i][0] * 10); stops.push(e.win);
  // panel 4 (3 of 3: "the WIN box already shows the total while the board counts from 0"): the first 0.4 s the WIN box's figure flies
  // up into the board (the collect), then board and box count up together
  const n = e.tier + 1, cu = 0.74, l0 = Math.min(0.15, 0.4 / e.D); e.lead = l0 * e.D; e.segs = []; e.names = TIERS.map(x => x[1]);
  for (let i = 0; i < n; i++) e.segs.push([l0 + (cu - l0) * i / n, l0 + (cu - l0) * (i + 1) / n, Math.max(e.from, stops[i]), stops[i + 1], i]);
  e.at = t => { const u = (t - e.t0) / e.D; let s = e.segs[0]; for (const g of e.segs) if (u >= g[0]) s = g;
    const c = clamp((u - s[0]) / (s[1] - s[0])); return { v: s[2] + (s[3] - s[2]) * E.io(c), tier: s[4], since: t - (e.t0 + s[0] * e.D), u }; };
  e.name = TIERS[e.tier][1];
  return e;
}
const climbD = (tier, turbo) => (turbo ? 0.55 : 1) * (TIERS[tier][2] + 0.9 * tier);

// v9: the painted whole-arm poses the rig has (WolfRig.armPoses(): { '2'|'E': { L|R: [{ name, ang: [sh, el], pk }] } }); empty = none yet
let ARM_POSES = {};
export const setArmPoses = p => { ARM_POSES = p || {}; };
export function makeRound(book, T0, opts = {}) {
  const turbo = !!opts.turbo;
  const EV = [], SZ = [], food = [], pays = [], MT = [];
  let ladder = LADDER, granny = false;
  const rigSize = v => granny ? 4 : Math.min(4, v);
  const mult = v => ladder[Math.min(v, ladder.length - 1)];
  const blocks = []; let nextId = 0; let grid = [];
  let T = T0, sz = 0;
  const newBlock = (col, L, born) => { const b = { id: nextId++, col, L, moves: [], born, gone: Infinity, goneKind: null }; blocks.push(b); return b; };
  // the board that was on screen before this round: it falls away
  const prev = opts.prevBoard || null;
  // the biggest free spin of each bonus (50x or more, not the FEAST spin) gets its own climbing big-win show (panel 3: "a 4,000x hit is just a number")
  const midPick = new Set(); { let best = null; const flush = () => { if (best && best.w >= 500) midPick.add(best.ev); best = null; };
    for (const ev of book.events) { if (ev.type === 'bonus') flush();
      if (ev.type === 'freeSpin' && !ev.steps.some(s => s.feast)) { const w = ev.steps.reduce((a, s) => a + (s.eat ? s.pay || 0 : 0), 0); if (!best || w > best.w) best = { ev, w }; } }
    flush(); }
  let lad = 0;   // index into the multiplier ladder (Granny's Bed runs past the rig's top size)
  // MT entries carry why the meter moved (panel 4: "the meter jumps with no win, the player can't tell what fed him")
  const grow = (t0, d, to, ease = 'out', why = 'MEAL') => { MT.push([t0 + d * 0.5, mult(to), why, to - lad]); lad = to; const rs = rigSize(to); SZ.push([t0, sz]); SZ.push([t0 + d, rs, ease]); sz = rs; };

  function spinDrop(board, t0, dur) {
    if (prev && !grid.length) for (let c = 0; c < COLS; c++) for (let r = 0; r < ROWS; r++) {
      const b = newBlock(c, prev[c * ROWS + r], -1e9); b.moves.push([-1e9, -1e9, r, r]); b.gone = t0 + c * dur * 0.05; b.goneKind = 'fallout';
    }
    for (const col of grid) for (const b of col) if (b.gone === Infinity) { b.gone = t0 + b.col * dur * 0.05; b.goneKind = 'fallout'; }
    grid = [];
    // v16 (anticipation): once two houses are down, every column after them drops late, one by one, while the houses rattle (a 'tease' event)
    let hc = 0, c2 = -1; for (let c = 0; c < COLS; c++) { for (let r = 0; r < ROWS; r++) if (board[c * ROWS + r] === 'X') hc++; if (hc >= 2 && c2 < 0) c2 = c; }
    const tz = c2 >= 0 && c2 < COLS - 1 ? Math.min(turbo ? 0.22 : 0.45, (turbo ? 0.5 : 1.2) / (COLS - 1 - c2)) : 0, late = c => c2 >= 0 && c2 < COLS - 1 && c > c2 ? (c - c2) * tz : 0;
    if (late(COLS - 1) > 0) EV.push({ type: 'tease', t0: t0 + 0.08 * dur + c2 * dur * 0.07 + dur * 0.5, D: late(COLS - 1) + dur * 0.15, c2, tz, dur, T0d: t0 });
    for (let c = 0; c < COLS; c++) {
      grid[c] = [];
      for (let r = 0; r < ROWS; r++) {
        const b = newBlock(c, board[c * ROWS + r], t0);
        const d = 0.08 * dur + c * dur * 0.07 + (ROWS - 1 - r) * dur * 0.015 + late(c);
        b.moves.push([t0 + d, t0 + d + dur * 0.5, r - ROWS - 1.2, r]);
        grid[c][r] = b;
      }
    }
  }
  function tumble(removed, drop, t, dur) {
    const newCols = drop.split('|');
    const stg = dur * 0.16;   // Dave 8 Dec: the refill lands column by column (left to right), each with a squash-and-bounce
    for (let c = 0; c < COLS; c++) {
      const keep = grid[c].filter(b => !removed.includes(b));
      const add = newCols[c] || '';
      if (keep.length + add.length !== ROWS) console.warn('drop length mismatch', c, keep.length, add);
      const col = [];
      for (let k = 0; k < add.length; k++) {
        const b = newBlock(c, add[k], t);
        b.moves.push([t + c * stg, t + c * stg + dur, k - add.length - 0.6, k]);
        col.push(b);
      }
      keep.forEach((b, i) => {
        const from = grid[c].indexOf(b), to = add.length + i;
        if (to !== from) b.moves.push([t + c * stg, t + c * stg + dur * 0.85, from, to]);
        col.push(b);
      });
      grid[c] = col;
    }
  }
  const cellsOf = pred => { const out = []; for (let c = 0; c < COLS; c++) for (let r = 0; r < ROWS; r++) if (pred(grid[c][r].L)) out.push(grid[c][r]); return out; };
  const boardNow = () => { if (!grid.length) return null; let s = ''; for (let c = 0; c < COLS; c++) for (let r = 0; r < ROWS; r++) s += grid[c][r].L; return s; };

  let meals = 0;
  const tumbleDur = turbo ? 0.16 : 0.26;
  function playSpin(ev, isFree) {
    const dropDur = turbo ? 0.34 : 0.6, pay0 = pays.length;
    EV.push({ type: 'spin', t0: T, D: dropDur });
    spinDrop(ev.board, T, dropDur);
    { const tz = EV.at(-1); T += dropDur + (turbo ? 0.04 : 0.1) + (tz.type === 'tease' && tz.T0d === T ? tz.D - tz.dur * 0.15 : 0); }
    // anticipation on 2 houses: he leans in
    const houses0 = (ev.board.match(/X/g) || []).length;
    for (const st of ev.steps) {
      if (st.snack) {
        const won = cellsOf(L => L === 'K');
        const D = turbo ? 0.35 : 0.62, k = D / 0.8;
        won.forEach((b, i) => { b.gone = T + 0.04 * k + i * 0.02 * k; b.goneKind = 'eat';
          food.push({ t0: b.gone, fly: 0.32 * k, inDur: 0.12 * k, col: b.col, row: grid[b.col].indexOf(b), L: b.L, kind: 'eat', i }); });
        EV.push({ type: 'snatch', t0: T, D, from: sz, to: st.size, snack: true });
        grow(T + 0.6 * D, 0.32 * D, st.size, 'back', 'SAUSAGE');
        if (st.drop) tumble(won, st.drop, T + 0.62 * D, tumbleDur);
        T += D + tumbleDur * 0.6 + (st.drop ? tumbleDur * 0.8 : 0);
        if (!st.drop) continue;
      } else if (st.feast) {
        // FEAST (Granny's Bed): the top rung pays the max win at once and ends the round (Stage 5 gives it its own scene)
        // THE FEAST (8 Dec): he eats the WHOLE board in one gape (a wave nearest-column first, all inside the meal's open-jaw window),
        // chews, gulps, licks; the top-rung prize lands as the banner stamps; then the table is laid again (the same board drops back in)
        const bd = boardNow(), all = cellsOf(() => true);
        all.forEach(b => { const row = grid[b.col].indexOf(b), order = b.col * ROWS + (ROWS - 1 - row), tg = T - 0.1 + order * 0.021;
          b.gone = tg; b.goneKind = 'eat'; food.push({ t0: tg, fly: 0.36, inDur: 0.12, col: b.col, row, L: b.L, kind: 'eat', i: order }); });
        EV.push({ type: 'meal', t0: T, D: 2.45 });
        const D = 6.2;
        feastHit = true; const from = pays.reduce((a2, p2) => a2 + p2[1], 0);
        EV.push({ type: 'feast', t0: T, D, pay: st.pay, show: T + 0.7, from, to: from + st.pay });
        pays.push([T + 0.9, st.pay, 0]);   // panel 4 (3 of 3): the eaten board sat empty for ~1.8 s; the table stamps while he chews
        if (bd) spinDrop(bd, T + 1.5, 0.6);
        T += D;
        break;
      } else if (st.eat) {
        const letters = new Set(st.eat.map(e => e[0]));
        const won = cellsOf(L => letters.has(L));
        const want = st.eat.reduce((a, e) => a + e[1], 0);
        if (won.length !== want) console.warn('eat count mismatch', won.length, want, st);
        meals++;
        const full = !turbo && (meals >= 3 || st.pay >= 200);
        const pre = turbo ? 0.16 : 0.34;             // winners pop before they fly (Dave 8 Dec: longer, so the pop reads)
        EV.push({ type: 'winflash', t0: T, D: pre, ids: won.map(b => b.id) });
        T += pre;
        if (full) {
          // v21b (Dave: 'jumpy... should be a bit slower or smoother'): a meal that plays as a clip runs MS x longer, so the clip
          // keeps more of its frames; everything on the board in the meal (food flight, pay, grow, tumble) stretches with it
          const MS = opts.clips && opts.clips['meal_grow_' + Math.round(sz) + Math.min(4, st.size)] && Math.min(4, st.size) === Math.round(sz) + 1 && !granny ? MEAL_STRETCH : 1;
          const D = 2.45 * MS;
          won.forEach((b, i) => { b.gone = T + 0.2 * MS + i * 0.03; b.goneKind = 'eat';
            food.push({ t0: b.gone, fly: 0.42 * MS, inDur: 0.15, col: b.col, row: grid[b.col].indexOf(b), L: b.L, kind: 'eat', i }); });
          EV.push({ type: 'meal', t0: T, D, from: sz, to: st.size, pay: st.pay, x: st.x, ms: MS });
          pays.push([T + 1.08 * MS, st.pay, st.x]);
          grow(T + 1.95 * MS, 0.42 * MS, st.size, 'back');
          if (st.drop) tumble(won, st.drop, T + 0.6 * MS, 0.3);   // Dave 8 Dec: no dark holes while he chews (was T + 1.2)
          T += D + 0.1;
        } else {
          const D = turbo ? 0.35 : 0.8, k = D / 0.8;
          won.forEach((b, i) => { b.gone = T + 0.04 * k + (i % 14) * 0.012 * k; b.goneKind = 'eat';
            food.push({ t0: b.gone, fly: 0.32 * k, inDur: 0.12 * k, col: b.col, row: grid[b.col].indexOf(b), L: b.L, kind: 'eat', i }); });
          EV.push({ type: 'snatch', t0: T, D, from: sz, to: st.size, pay: st.pay, x: st.x });
          pays.push([T + 0.5 * D, st.pay, st.x]);
          grow(T + 0.6 * D, 0.32 * D, st.size, 'back');
          if (st.drop) tumble(won, st.drop, T + 0.62 * D, tumbleDur);
          T += D + tumbleDur * 0.7 + (st.drop ? tumbleDur * 0.8 : 0);
        }
        if (st.maxWin) break;
        if (!st.drop) continue;   // the round ends here (max win, or the FEAST step follows)
      } else if (st.breath) {
        const low = cellsOf(L => LOW.has(L));
        const bz = Math.round(sz), BS = !turbo && opts.clips && !granny && (bz === 0 || bz === 3 || bz === 4) && opts.clips['blow_' + bz] ? BLOW_STRETCH : 1;   // v21b: as MS
        const D = (turbo ? 1.2 : 1.9) * BS, k = D / 1.9;
        EV.push({ type: 'breath', t0: T, D, k });
        low.forEach((b, i) => { b.gone = T + 0.9 * k + i * 0.02 * k; b.goneKind = 'wind';
          food.push({ t0: b.gone, fly: 0.6 * k, col: b.col, row: grid[b.col].indexOf(b), L: b.L, kind: 'wind', i }); });
        tumble(low, st.drop, T + 1.45 * k, tumbleDur * 1.2);
        T += D + 0.1;
      }
    }
    // near miss: two houses on the final board -> he leans in toward the reels, eyes wide, jaw hanging (brief, Timing)
    if (ev.houses === 2) { const D = turbo ? 0.4 : 0.75; EV.push({ type: 'lean', t0: T, D }); T += D * 0.8; }
    EV.push({ type: 'settle', t0: T, D: 0.01, houses: ev.houses, board: boardNow() });
    // bonus trigger on a paid spin: the houses on the board swell and glow, he stares at them (Stage 5)
    if (!isFree && ev.houses >= 3) { const D = turbo ? 0.7 : 1.25; EV.push({ type: 'trigger', t0: T, D, houses: ev.houses }); EV.push({ type: 'lean', t0: T, D }); T += D; }
    // retrigger inside a bonus: more houses -> more free spins
    if (isFree && ev.extra) { const D = turbo ? 0.6 : 1.2; EV.push({ type: 'retrigger', t0: T, D, extra: ev.extra }); EV.push({ type: 'lean', t0: T, D: D * 0.8 }); T += D; }
    if (isFree && midPick.has(ev) && !feastHit) { const w = pays.slice(pay0).reduce((a, p) => a + p[1], 0), tier = tierOf(w / 10);
      if (tier >= 1) { const D = climbD(tier, turbo) * 0.85; EV.push(climbEv({ type: 'bigwin', t0: T + 0.35, D, tier, win: w, from: 0, mid: true, payT0: pays[pay0] ? pays[pay0][0] : T })); T += 0.35 + D; } }
  }
  function burp() {
    if (sz <= 0) return;
    const D = turbo ? 0.6 : 1.05, k = D / 1.05;
    EV.push({ type: 'burp', t0: T, D, from: sz });
    const eaten = food.filter(f => f.kind === 'eat').map(f => f.L);
    const n = Math.min(eaten.length, turbo ? 6 : 10);
    for (let i = 0; i < n; i++) food.push({ t0: T + 0.16 * k + i * 0.025 * k, fly: 0.7 * k, L: eaten[(i * 7) % eaten.length], kind: 'burp', i });
    const s0 = sz;
    SZ.push([T + 0.18 * k, s0]); SZ.push([T + 0.34 * k, s0 * 0.62, 'out']); SZ.push([T + 0.5 * k, s0 * 0.3, 'io']); SZ.push([T + 0.68 * k, 0, 'io']);
    sz = 0; MT.push([T + 0.5 * k, 1, 'BURP']);
    T += D;
  }

  let total = 0, bonus = null, spinsTotal = 0, bonusWin = 0, bonusFrom = 0, granStart = null, feastHit = false;
  for (const ev of book.events) {
    if (ev.type === 'spin') { lad = ev.start || 0; sz = rigSize(lad); SZ.push([T0, sz]); MT.push([T0, mult(lad)]); playSpin(ev, false); }
    else if (ev.type === 'bonus') {
      bonus = ev; spinsTotal = ev.spins;
      const g = ev.house === 'granny', k = turbo ? 0.5 : 1;
      if (g) {
        // GRANNY'S BED: the bedroom opens from the candle, her cap and shawl drop onto him, he swells to Enormous, the banner
        const D = 5.6 * k; granStart = T;
        EV.push({ type: 'bonusIntro', t0: T, D, house: 'granny', spins: ev.spins, start: ev.start || 0, ladder: ev.ladder, k });
        if (ev.ladder) ladder = ev.ladder; granny = true;
        lad = ev.start || 0; SZ.push([T + 1.1 * k, sz]); SZ.push([T + 2.0 * k, 4, 'back']); sz = 4; MT.push([T + 1.0 * k, mult(lad)]);   // panel 4: the sign said x1 LEAN under ENORMOUS x10
        T += D;
      } else {
        // THE HOUSES: the house drops in, he takes a deep breath and blows it down (brick needs two blows), then the banner
        const brick = ev.house === 'brick';
        // brick (panel 3, 3 of 3: "the first blow has no payoff"): the house holds, rocks back at him, TOO STRONG! pops up and he fumes,
        // shaking his fist, before the second, bigger blow; the gap between the blows is 0.6 s longer to give that beat room
        const D = (brick ? 7.2 : 5.0) * k, bk = 1.2 * k;
        const blows = [T + 0.55 * k];
        if (brick) blows.push(T + 3.35 * k);
        blows.forEach((b, i) => EV.push({ type: 'breath', t0: b, D: 1.9 * bk * (i ? 1.1 : 1), k: bk * (i ? 1.1 : 1), huff: true }));
        const breakAt = blows.map((b, i) => b + 0.9 * bk * (i ? 1.1 : 1));
        if (brick) EV.push({ type: 'fume', t0: breakAt[0] + 0.5 * k, D: 1.3 * k });
        EV.push({ type: 'bonusIntro', t0: T, D, house: ev.house, spins: ev.spins, start: ev.start || 0, shrunk: rigSize(ev.start || 0) < sz, ladder: ev.ladder, k, breakAt, seed: (book.id || 7) * 7919 });
        if (ev.ladder) ladder = ev.ladder;
        const tb = breakAt[breakAt.length - 1] + 0.4 * k;   // panel 5: swell to the bonus size BEFORE the banner names it (it read 'PLUMP x3' over a lean wolf)
        // the last blow spends his belly (panel 3: "STUFFED x5, then PECKISH x2 under HE NEVER SHRINKS"): if the bonus starts smaller,
        // he deflates WHILE he blows, so the drop has a visible cause; if it starts bigger he swells after, as before
        lad = ev.start || 0; const rs = rigSize(lad), lb = breakAt[breakAt.length - 1];
        if (rs < sz) { SZ.push([lb - 0.35 * k, sz]); SZ.push([lb + 0.5 * k, rs, 'io']); MT.push([tb + 0.1 * k, mult(lad)]); }   // the meter changes once the house is down
        else { SZ.push([tb, sz]); SZ.push([tb + 0.45 * k, rs, 'back']); MT.push([tb + 0.25 * k, mult(lad)]); }
        sz = rs;
        T += D;
      }
      bonusFrom = pays.length;
    } else if (ev.type === 'freeSpin') {
      spinsTotal += ev.extra || 0;
      EV.push({ type: 'freeSpinLabel', t0: T, D: 0.01, n: ev.n, of: spinsTotal - (ev.extra || 0) });
      playSpin(ev, true);
      if (ev.extra) EV.push({ type: 'freeSpinLabel', t0: T - 0.01, D: 0.01, n: ev.n, of: spinsTotal });
      T += turbo ? 0.1 : 0.25;
    } else if (ev.type === 'end') { total = ev.win; }
  }
  let beEv = null;
  if (bonus && !feastHit) {   // after THE FEAST its own banner was the finale: no bonus total, no big-win tier, straight to the burp
    // the bonus total: a carved board with the amount counting up, then (Granny) the bedroom closes back to the wood
    bonusWin = pays.slice(bonusFrom).reduce((a, p) => a + p[1], 0);
    const D = turbo ? 1.4 : 2.8;
    // every free-spin win was already counted into the WIN box spin by spin: the total board stamps the final figure (no recount, so the box never dips)
    beEv = { type: 'bonusEnd', t0: T, D, win: bonusWin, from: bonusWin, base: pays.slice(0, bonusFrom).reduce((a, p) => a + p[1], 0), house: bonus.house, granny: !!granny }; EV.push(beEv);
    T += D;
  }
  // big win: tiers by the multiple of the bet (total is in tenths of the bet); the board counts the round's whole win up from 0
  const tier = tierOf(total / 10);
  // after a bonus the big-win tier is folded into the TOTAL WIN board (panel 3, 3 of 3: "the same amount twice in a row"):
  // one board, climbing through the tier names, the house underneath; the dance, the food shower and the stings play with it
  if (tier >= 0 && !feastHit && beEv) { const D = Math.max(beEv.D, climbD(tier, turbo)); T = beEv.t0 + D; beEv.D = D; beEv.tier = tier; beEv.name = TIERS[tier][1];
    EV.push(climbEv({ type: 'bigwin', t0: beEv.t0, D, tier, win: total, from: 0, merged: true })); }
  else if (tier >= 0 && !feastHit) { const D = climbD(tier, turbo); EV.push(climbEv({ type: 'bigwin', t0: T, D, tier, win: total, from: 0, payT0: -1e9 })); T += D; }
  const grannyOff = granny ? T : null;
  burp();
  if (granny) EV.push({ type: 'undress', t0: grannyOff, D: turbo ? 0.5 : 0.9 });
  if (granny) { EV.push({ type: 'bedroomOut', t0: T, D: turbo ? 0.5 : 0.9 }); T += turbo ? 0.5 : 0.9; granny = false; }
  T += turbo ? 0.05 : 0.15;
  const sizeAt = t => SZ.length ? key(t, SZ) : 0;
  // v14: Granny's own painting (her shawl painted on; the cap rides the shared head) shows from the moment her shawl lands on him until the undress
  const gIntro = EV.find(e => e.type === 'bonusIntro' && e.house === 'granny'), gOff = EV.find(e => e.type === 'undress');
  const grannyAt = t => !!gIntro && t >= gIntro.t0 + 2.31 * (gIntro.k || 1) && (!gOff || t < gOff.t0);   // v14b: from the shawl's SETTLE (game.html dressWolf: 1.45 + 0.86; the falling shawl is cut from this painting, so the hand-off matches pixel for pixel; at its landing it is still bouncing) to the undress, where the shawl sprite flies off again
  const multAt = t => { let m = 1; for (const [t0, v] of MT) if (t >= t0) m = v; return m; };
  const lastBoard = boardNow();
  // v21: which moments play as a HeyGen clip (opts.clips = { name: seconds }; game.html passes the clips it has). e.clip = { n, a, b }:
  // the clip runs from a to b. While it runs the rig is hidden and holds its rest pose (so it is AT REST, at the right size, at both
  // ends, exactly as the clip's first and last frames); a big-win dance starts only when the laugh is over.
  const CLIPS = [];   // v21b: every clip's { n, a, b }
  const clipRest = t => { let w = 0; for (const c of CLIPS) { const v = t < c.a ? 1 - (c.a - t) / 0.4 : t < c.b ? 1 : 1 - (t - c.b) / 0.4; if (v > w) w = v; } w = Math.min(1, w); return w * w * (3 - 2 * w); };
  if (opts.clips) { const C = opts.clips, rs = x => Math.round(sizeAt(x));
    for (const e of EV) { let n = null, a = e.t0, b = e.t0 + e.D;
      if (e.type === 'meal' && e.from != null) { const f = Math.round(e.from), to = Math.min(4, e.to); if (to === f + 1 && !grannyAt(e.t0)) { n = 'meal_grow_' + f + to; a = e.t0 - 0.12 * (e.ms || 1); } }
      else if (e.type === 'breath') { const z = rs(e.t0); if (!grannyAt(e.t0) && (z === 0 || z === 3 || z === 4)) n = 'blow_' + z; }
      else if (e.type === 'bigwin' && e.D >= (C.laugh_4 || 2.5) + 0.25) { const z = grannyAt(e.t0 + 0.05) ? 'G' : rs(e.t0); if (z === 'G' || z === 3 || z === 4) { n = 'laugh_' + z; a = e.t0 + 0.05; b = a + (C[n] || 0); } }
      else if (e.type === 'bonusIntro' && e.house === 'granny' && rs(e.t0) === 0) { const k = e.k || 1; n = 'dress_0G'; a = e.t0 + 1.0 * k; b = a + (C[n] || 0) * k; }
      else if (e.type === 'undress' && rs(T - 0.01) === 0) { n = 'undress_G0'; b = a + Math.min(C[n] || 0, T - a); }   // v21: the dressing-up played backwards (he deflates, the cap and shawl lift away); it also covers the burp's shrink
      if (n && C[n]) e.clip = { n, a, b }; }
    CLIPS.push(...EV.filter(e => e.clip).map(e => e.clip));
    const un = EV.find(e => e.clip && e.clip.n === 'undress_G0');   // his mouth stays shut in the clip: no burp food spray
    if (un) for (const e of EV) if (e.type === 'bigwin' && e.t0 + e.D > un.clip.a - 0.6) e.cut = un.clip.a - 0.6;
    if (un) for (let i = food.length - 1; i >= 0; i--) if (food[i].kind === 'burp' && food[i].t0 >= un.clip.a - 0.01) food.splice(i, 1); }

  function rowOf(b, t) {
    let row = b.moves.length ? b.moves[0][2] : 0;
    for (const [t0, t1, y0, y1] of b.moves) {
      if (t >= t1) row = y1;
      else if (t > t0) { const u = (t - t0) / (t1 - t0); row = y0 + (y1 - y0) * bounce(u); break; }
      else { row = y0; break; }
    }
    return row;
  }
  function gridAt(t) {
    const out = [];
    for (const b of blocks) {
      if (t < b.born) continue;
      if (t >= b.gone) {
        if (b.goneKind === 'fallout' && t < b.gone + 0.45) { const u = (t - b.gone) / 0.45; out.push({ col: b.col, row: rowOf(b, b.gone) + u * u * 7, L: b.L, id: b.id }); }
        continue;
      }
      let land = -1, fall = false; for (const m of b.moves) { if (t >= m[0] && t < m[1]) fall = true; else if (t >= m[1] && t - m[1] < 0.3) land = t - m[1]; }
      out.push({ col: b.col, row: rowOf(b, t), L: b.L, id: b.id, land, fall });
    }
    return out;
  }
  function foodState(f, t) {
    const u = (t - f.t0) / f.fly;
    if (u < 0) return null;
    if (f.kind === 'eat') { if (u <= 1) return { phase: 'fly', u }; const v = (t - f.t0 - f.fly) / f.inDur; return v <= 1 ? { phase: 'in', u: v } : null; }
    return u <= 1 ? { phase: 'out', u } : null;
  }
  const flashAt = t => { const m = new Map(); for (const e of EV) if (e.type === 'winflash' && t >= e.t0 && t < e.t0 + e.D + 0.1) { const u = (t - e.t0) / e.D; for (const id of e.ids) m.set(id, u); } return m; };
  const winAt = t => pays.reduce((a, p) => a + (t >= p[0] ? p[1] : 0), 0);
  // v21: a clipped moment's rig motion: none while the clip plays; after it, a big win dances from the clip's end and Granny's
  // admiring belly rub (u 3.6) starts there too, so the rig always takes over from rest
  const shadow0 = e => !e.clip ? e : e.type === 'bigwin' ? { ...e, t0: e.clip.b, D: e.t0 + e.D - e.clip.b } : e.type === 'bonusIntro' ? { ...e, t0: e.clip.b - 3.6 * (e.k || 1) } : e;
  const shadow = e => { const x = shadow0(e); return e.cut == null ? x : { ...x, D: Math.max(0.01, Math.min(x.t0 + x.D, e.cut) - x.t0) }; };   // v21: a dance cut short so the rig is back at rest when the undress clip starts
  const ev = (t, type) => EV.filter(e => e.type === type && !(e.clip && t < e.clip.b)).map(shadow).filter(e => t >= e.t0 && t < e.t0 + e.D);   // v21

  // v11 whole-wolf poses (Plump): ARM_POSES['2'] lists each painting per side; a painting is one choice for both arms
  // v14 (QB: "roll the painted-poses method out to every size and to Granny"): every size with a painted set (z '0' Lean, '1' Peckish,
  // '2' Plump, '3' Stuffed, 'E' Enormous, 'G' Granny) runs the same whole-wolf poses while it is settled; the old bone arm is never used
  const ZS = ['0', '1', '2', '3', 'E'];
  const hasSet = z => !!(z && opts.wholePoses !== false && ARM_POSES[z] && ARM_POSES[z].L && ARM_POSES[z].R && ARM_POSES[z].graph);
  const zAt = t => { const s = sizeAt(t), n = Math.round(s); if (Math.abs(s - n) > 1e-3) return null; const z = n === 4 && grannyAt(t) && hasSet('G') ? 'G' : ZS[n]; return hasSet(z) ? z : null; };
  const wpNames = z => new Set((ARM_POSES[z]?.L || []).map(q => q.name));
  const WP2 = hasSet('2');
  // v12 (QB: "the arm melts" on long morphs): painted BREAKDOWN drawings sit between the far poses; a move is ROUTED through the
  // pose graph (rig.json wpGraph: only near neighbours are joined, so the morph never has to invent a forearm), each leg 0.12-0.18 s (by its travel),
  // one sine ease over the whole route, swap half way through each leg; a 2-frame squash before the move and a settle after.
  const WPGz = z => ARM_POSES[z]?.graph || null, WP_BDz = z => new Set(ARM_POSES[z]?.bd || []);
  const WP_STEP = 1 / 12;
  const WP_ANT = 0.066, WP_SET = 0.22, WP_MINHOLD = 0.2;
  // v13 (QB: "one clear gesture per beat (reach, then mouth, then belly), each held long enough to read; overhead and fist only for
  // big wins"): Plump's whole-wolf poses come from the round's EVENTS, not from the arm angles (the meal's stuffing arc read as overhead)
  const wpBeat = t => {
    // v21: Granny's clips (laugh_G, undress_G0) start and end on her hands-on-belly drawing, not her open-armed rest: settle into it first
    // v21b: the same for every size above Lean (their rest drawing has the arms out; every clip starts and ends hands-on-belly)
    { const z = zAt(t); if (z && z !== '0' && wpNames(z).has('belly')) for (const c of CLIPS) if (t >= c.a - 0.6 && t < c.b + 0.35) return 'belly'; }   // through the clip too: the route planner looks ahead
    const z0 = zAt(t); if (!z0 || ![t - 0.35, t - 0.18, t + 0.18, t + 0.35].every(x => zAt(x) === z0)) return 'rest';
    const have = wpNames(z0), b = wpBeat0(t); return have.has(b) ? b : 'rest'; };
  const wpBeat0 = t => {
    let best = 'rest', bq = 0;
    const put = (p, q) => { if (p && q > bq) { best = p; bq = q; } };
    for (const e0 of EV) {
      if (e0.clip && t < e0.clip.b) continue;   // v21: the clip plays it; the rig rests
      const e = shadow(e0);
      const u = t - e.t0;
      if (e.type === 'meal') put(u >= -0.3 && u < 0.5 ? 'reach' : u >= 0.5 && u < 1.1 ? 'mouth' : u >= 1.1 && u < 1.6 ? 'belly' : null, 3);
      else if (e.type === 'snatch') { const k = e.D / 0.8; put(u >= -0.3 && u < 0.3 * k ? 'reach' : u >= 0.3 * k && u < 0.62 * k ? 'mouth' : null, 3); }
      else if (e.type === 'bigwin' && u >= 0.05 && u < e.D - 0.15) { const tr = e.at ? e.at(t).tier : e.tier; put(tr <= 0 ? 'belly' : tr <= 2 ? 'fist' : 'overhead', 2); }
      else if (e.type === 'feast' && t >= e.show && t < e.t0 + e.D - 0.15) put('overhead', 2);
      else if ((e.type === 'breath' || e.type === 'trigger' || e.type === 'retrigger') && u >= 0 && u < e.D) put('blow', 2);
      else if (e.type === 'fume' && u >= 0 && u < e.D) put('fist', 2);
      else if (e.type === 'bonusIntro' && e.house === 'granny') { const v = u / (e.k || 1);   // v14: tie the cap's bow, snug the shawl, then admire himself
        put(!e.clip && v >= 2.68 && v < 3.2 ? 'captie' : !e.clip && v >= 3.2 && v < 3.85 ? 'snug' : v >= 3.85 && v < 5.6 ? 'belly' : null, 3); }   // v14b: after the shawl settles + the size-stable margin
    }
    if (!bq && !EV.some(e => OWN.has(e.type) && t >= e.t0 - 0.5 && t < e.t0 + (e.D || 0) + 0.5)) { const ph = (t + 2.2) % 9; if (ph > 1.5 && ph < 3.1) best = 'belly'; }   // the idle belly rub
    return best; };
  const wpRoute = (a, b, z = '2') => { const WPG = WPGz(z), WP_BD = WP_BDz(z);   // shortest path a -> b in the pose graph (by arm travel; v13b: passing through another KEY pose costs 400 and a straight key-to-key leg 600, so moves go via the painted in-betweens); a direct leg if there is no graph
    if (!WPG || !WPG[a] || !WPG[b]) return [a, b];
    // v14: a pair of key poses that has its OWN painted in-between always goes through it (Peckish mouth -> belly took the
    // belly -> rest drawing because its arm travel was shorter: the wrong gesture)
    const OWNBD = { 'rest|reach': 'bdRR', 'reach|mouth': 'bdRM', 'mouth|belly': 'bdMB', 'belly|rest': 'bdBR' };
    const ob = OWNBD[a + '|' + b] || OWNBD[b + '|' + a];
    if (ob && WP_BD.has(ob) && WPG[ob]) return [a, ob, b];
    const D = { [a]: 0 }, prv = {}, done = new Set();
    for (;;) { let u = null; for (const k in D) if (!done.has(k) && (u === null || D[k] < D[u])) u = k;
      if (u === null || u === b) break; done.add(u);
      for (const v in WPG[u]) { const d = D[u] + WPG[u][v] + 40 + (v !== b && !WP_BD.has(v) ? 400 : 0) + (!WP_BD.has(u) && !WP_BD.has(v) ? 600 : 0); if (D[v] === undefined || d < D[v]) { D[v] = d; prv[v] = u; } } }
    if (D[b] === undefined) return [a, b];
    const r = [b]; while (r[0] !== a) r.unshift(prv[r[0]]); return r; };
  let wpTL = null;
  const wpTimeline = (script) => {   // the round's pose changes, worked out once: holds under WP_MINHOLD dropped, moves queued, never overlapping
    const runs = script ? script.map(x => ({ ...x })) : [], dt = 1 / 30;
    if (!script) for (let t = T0; t <= T + 0.5; t += dt) { const p = wpBeat(t); if (runs.length && runs[runs.length - 1].p === p) runs[runs.length - 1].t1 = t + dt; else runs.push({ p, t0: t, t1: t + dt }); }
    for (let i = 1; i < runs.length - 1; i++) if (runs[i].t1 - runs[i].t0 < WP_MINHOLD) { runs[i - 1].t1 = runs[i].t1; runs.splice(i, 1); i -= 1;
      if (i >= 0 && i + 1 < runs.length && runs[i + 1].p === runs[i].p) { runs[i].t1 = runs[i + 1].t1; runs.splice(i + 1, 1); } }
    const mv = []; let free = -1e9;
    for (let i = 1; i < runs.length; i++) { const a = runs[i - 1].p, b = runs[i].p; if (a === b) continue;
      const route = wpRoute(a, b, zAt(runs[i].t0) || zAt(runs[i - 1].t1 - 0.04) || '2'), legs = route.slice(1).map(() => WP_STEP), M = legs.reduce((x, y) => x + y, 0);
      const ts = Math.max(runs[i].t0 - M / 2, free + WP_ANT);
      mv.push({ ts, te: ts + M, route, legs }); free = ts + M; }
    return { runs, mv }; };
  const wposeAt = t => {
    if (!zAt(t)) return null;
    wpTL ||= wpTimeline();
    const { mv, runs } = wpTL;
    let m = null, prev = null; for (const x of mv) { if (x.ts <= t) prev = x; if (x.ts <= t && t < x.te) { m = x; break; } }
    let sq = 0;   // + = squash (shorter, wider), - = stretch
    const nx = mv.find(x => x.ts > t); if (nx && nx.ts - t < WP_ANT) sq += 0.025 * S(PI * (1 - (nx.ts - t) / WP_ANT));   // anticipation
    if (!m) {
      if (prev && t - prev.te < WP_SET) { const u = (t - prev.te) / WP_SET; sq -= 0.02 * S(PI2 * u * 1.0) * (1 - u); }   // settle
      const p = prev ? prev.route[prev.route.length - 1] : (runs[0] ? runs[0].p : 'rest');
      return [p, null, 0, sq]; }
    // v13 ON TWOS (QB: "every frame a real painting, no morph", Dave: the morph thinned the arm): each in-between drawing is shown
    // for 1/12 s as it is; the move starts on the first in-between and lands on the end pose
    const k = Math.min(m.route.length - 1, 1 + Math.floor((t - m.ts) / WP_STEP)), u = (t - m.ts) / (m.te - m.ts);
    sq -= 0.012 * S(PI * u);   // a little stretch through the move
    return [m.route[k], null, 0, sq]; };

  let look = 0;
  function pose(t, armsOnly) {
    const P = {};
    const breathe = S(t / 2.4 * PI2), sway = S(t / 3.7 * PI2);
    let headRot = sway * 1.2, headTx = 0, headTy = 0, neckRot = sway * 0.5, chestRot = sway * 0.6, hipsTy = 0, hipsTx = 0;
    // arm gestures (panels 3-5: "he holds the same arms-out pose", "face swaps"): every size now has real arms on bones
    // FAT ARMS (8 Dec): Peckish to Enormous have their own arm layers on per-size arm bones. Angles in degrees, + = paw UP on both
    // sides: [shoulder, elbow, wrist]. Reels are to his right (screen right), his mouth up and right of the right shoulder.
    const fa = { L: [0, 0, 0], R: [0, 0, 0] };
    const arm = (sd, sh, el = 0, wr = 0, w = 1) => { const a = fa[sd]; a[0] += sh * w; a[1] += el * w; a[2] += wr * w; };
    const armK = (sd, u, SH, EL, WR) => arm(sd, SH ? key(u, SH) : 0, EL ? key(u, EL) : 0, WR ? key(u, WR) : 0);
    // v7 key paws: each move names the drawn paw it wants (back / fist / grab / spread / cup), weighted; the strongest over 0.5 shows
    const pw = { L: {}, R: {} };
    const paw = (sd, n, w = 1) => { if (w > (pw[sd][n] || 0)) pw[sd][n] = w; };
    const pawK = (sd, n, u, a, b, f = 0.04) => paw(sd, n, key(u, [[a - f, 0], [a, 1], [b, 1], [b + f, 0]]));
    let jaw = 0, lid = blinkAt(t), eyeW = 1, brow = 0, belly = 1 + breathe * 0.008, cheek = 1, chestS = 1 + breathe * 0.012;
    let earL = sway * 1.2, earR = sway * 0.8, wag = 0, inhale = 0;
    const s = sizeAt(t);
    look = opts.lookAt ? opts.lookAt(t) : 0;
    headRot += look * 4; neckRot += look * 1.5;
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
      // fat arms: right paw shoots out to the reels, grabs, and stuffs it in; left arm flies up
      armK('R', u, [[0, 0], [0.05, -8, 'out'], [0.16, 48, 'back'], [0.28, 52], [0.42, 88, 'out'], [0.5, 92], [0.62, 20, 'io'], [0.8, 0, 'io']],
        [[0, 0], [0.16, -6, 'out'], [0.28, 0], [0.42, 44, 'out'], [0.5, 46], [0.62, 10, 'io'], [0.8, 0, 'io']],
        [[0, 0], [0.16, 25, 'out'], [0.26, -30, 'out'], [0.42, 5, 'io'], [0.62, 0, 'io']]);
      armK('L', u, [[0, 0], [0.06, -6, 'out'], [0.18, 38, 'back'], [0.5, 30], [0.62, 5, 'io'], [0.8, 0, 'io']], [[0, 0], [0.18, 16, 'out'], [0.5, 10], [0.8, 0, 'io']]);
      pawK('R', 'grab', u, 0.2, 0.58); pawK('L', 'spread', u, 0.18, 0.5);   // grab it, stuff it; the other paw flung up, fingers wide
    }

    // ---- FULL MEAL: gape, the food pours in, snap, chew, gulp, grow, lick ----
    for (const e of ev(t, 'meal')) {
      const u = t - e.t0;
      jaw = Math.max(jaw, key(u, [[0, 0], [0.07, -2, 'out'], [0.24, 46, 'out3'], [0.3, 43, 'io'], [0.95, 43], [1.03, 30, 'in'], [1.08, -2, 'in'], [1.14, 0.5, 'out'], [1.2, 0]]));
      headRot += key(u, [[0, 0], [0.07, 3, 'out'], [0.32, -17, 'io'], [0.95, -15], [1.2, 2, 'io'], [1.4, 0, 'io'], [1.8, 1], [2.05, -12, 'io'], [2.25, -8, 'io'], [2.45, 0, 'io']]);   // v21c: gentler, slower throws (Dave: jittery head)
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
      if (lick > 0.01) { P.tongue = { out: lick, dir: key(u, [[2.22, 18], [2.42, 4, 'io']]), curl: key(u, [[2.22, -0.3], [2.42, -0.55]]), x: 832, y: LICK_Y }; jaw = Math.max(jaw, LICK_JAW * lick); }
      wag = Math.max(wag, key(u, [[1.95, 0], [2.1, 1], [2.45, 0.3]]));
      // fat arms: reach to the reels, grab, stuff it into the mouth, hold while he chews, then pat the belly after the gulp;
      // the left arm welcomes the food in, then cradles the belly
      armK('R', u, [[0, 0], [0.07, -10, 'out'], [0.28, 50, 'back'], [0.4, 54], [0.62, 86, 'io'], [0.95, 90], [1.05, 98, 'out'], [1.2, 55, 'io'], [1.5, 38], [1.82, 15, 'io'], [1.92, -30, 'out'], [2.04, -62, 'out'], [2.14, -50, 'io'], [2.24, -62, 'out'], [2.6, 0, 'io']],
        [[0, 0], [0.28, -8, 'out'], [0.4, -4], [0.62, 42, 'io'], [0.95, 44], [1.2, 20, 'io'], [1.82, 5], [2.04, -38, 'out'], [2.14, -28, 'io'], [2.24, -40, 'out'], [2.6, 0, 'io']],
        [[0, 0], [0.28, 28, 'out'], [0.38, -32, 'out'], [0.62, -10, 'io'], [0.95, -5], [1.2, 0, 'io'], [2.04, -20, 'out'], [2.6, 0, 'io']]);
      armK('L', u, [[0, 0], [0.07, -8, 'out'], [0.28, 56, 'back'], [0.95, 48], [1.12, 10, 'io'], [1.5, -8], [1.85, -14], [2.05, -26, 'out'], [2.6, 0, 'io']],
        [[0, 0], [0.28, 22, 'out'], [0.95, 16], [1.12, 0, 'io'], [2.05, -18, 'out'], [2.6, 0, 'io']], [[0, 0], [0.28, 18, 'out'], [0.95, 10], [1.2, 0, 'io']]);
      if (u >= 1.12 && u < 1.82) { const c = S((u - 1.12) / 0.7 * PI2 * 2); arm('R', c * 6, c * 5); arm('L', -c * 4); }
      pawK('R', 'grab', u, 0.34, 1.15); pawK('R', 'cup', u, 1.2, 1.85); pawK('R', 'back', u, 1.9, 2.5); pawK('L', 'spread', u, 0.28, 0.95); pawK('L', 'back', u, 1.5, 2.55);
    }

    // ---- DEEP BREATH: huge inhale (chest swells), blow face, the low blocks fly off, release ----
    for (const e of ev(t, 'breath')) {
      const u = (t - e.t0) / (e.k || 1);
      inhale = key(u, [[0, 0], [0.12, -0.15, 'out'], [0.68, 1, 'io'], [0.78, 1.05], [0.9, 0.55, 'out'], [1.45, 0.3], [1.75, 0, 'io']]);
      headRot += key(u, [[0, 0], [0.12, 3, 'out'], [0.68, -13, 'io'], [0.8, -14], [1.0, 6, 'out'], [1.45, 5], [1.75, 0, 'io']]);   // v21c: softer blow snap
      neckRot += key(u, [[0, 0], [0.68, -6, 'io'], [0.9, 4, 'out'], [1.45, 3], [1.75, 0, 'io']]);
      // panel 4 motion burst: the inhale did not read at small size; the arms now rise with the breath and fling down on the blow,
      // and he stretches up on the inhale and drops into the blow (a silhouette change you can see in a thumbnail)
      hipsTy += key(u, [[0.12, 0], [0.7, -10, 'io'], [0.8, -11], [0.92, 8, 'out'], [1.45, 6], [1.75, 0, 'io']]);
      // fat arms: a two-arm wind-up (both arms swing up and back with the inhale), then flung out and down on the blow,
      // the right paw shoved flat toward the house, a tremble while he blows
      for (const sd of ['L', 'R']) {
        armK(sd, u, [[0, 0], [0.12, -12, 'out'], [0.7, 78, 'io'], [0.8, 84], [0.92, sd === 'L' ? -14 : 8, 'out'], [1.45, sd === 'L' ? -10 : 10], [1.75, 0, 'io']],
          [[0, 0], [0.12, -6, 'out'], [0.7, 34, 'io'], [0.8, 36], [0.92, sd === 'L' ? -12 : -6, 'out'], [1.45, -6], [1.75, 0, 'io']],
          [[0, 0], [0.7, 22, 'io'], [0.92, sd === 'L' ? -25 : 38, 'out'], [1.45, sd === 'L' ? -18 : 30], [1.75, 0, 'io']]);
        if (u > 0.92 && u < 1.45) arm(sd, S((u - 0.92) * 62 + (sd === 'L' ? 1 : 0)) * 3, 0, S((u - 0.92) * 48) * 4);
        pawK(sd, 'fist', u, 0.16, 0.8); pawK(sd, 'spread', u, 0.86, 1.5);   // fists clenched on the wind-up, flung wide open on the blow
      }
      chestS += key(u, [[0.6, 0], [0.8, 0.03, 'io'], [0.92, 0.045, 'out'], [1.45, 0.03], [1.75, 0, 'io']]);   // chest out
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

    // ---- FUME (brick house held): ears back, brows down, head shaking, right fist shaken at the house, left paw on his hip, a foot stamp ----
    for (const e of ev(t, 'fume')) {
      const u = (t - e.t0) / e.D, k = key(u, [[0, 0], [0.14, 1, 'back'], [0.82, 1], [1, 0, 'io']]);
      brow -= 9 * k; earL -= 12 * k; earR -= 10 * k; eyeW = Math.max(eyeW, 1 + 0.08 * k);
      headRot += S(t * 15) * 9 * k + 4 * k; headTx += 8 * k; jaw = Math.max(jaw, (8 + 10 * Math.max(0, S(t * 11))) * k);
      arm('R', (78 + 18 * S(t * 19)) * k, (46 + 18 * S(t * 19 + 0.6)) * k, 30 * S(t * 19 + 1.1) * k);
      arm('L', -22 * k, 34 * k, -12 * k); paw('R', 'fist', k); paw('L', 'back', k);
      hipsTy += -16 * Math.max(0, S(t * 7.5)) * k; hipsTx += 6 * S(t * 3.7) * k; chestRot += S(t * 7.5) * 4 * k; cheek = Math.max(cheek, 1 + 0.08 * k); belly += 0.015 * Math.abs(S(t * 7.5)) * k;
    }
    // ---- NEAR MISS: lean in toward the reels, eyes wide, jaw hanging, then back ----
    for (const e of ev(t, 'lean')) {
      const u = (t - e.t0) / e.D;
      const k = key(u, [[0, 0], [0.3, 1, 'back'], [0.75, 1], [1, 0, 'io']]);
      headRot += -9 * k; headTx += 16 * k; neckRot += -4 * k; chestRot += -3 * k; hipsTy += 3 * k;
      eyeW = Math.max(eyeW, 1 + 0.15 * k); brow += 6 * k; jaw = Math.max(jaw, 9 * k);
      earL += 7 * k; earR += 6 * k;
      arm('R', 34 * k, -8 * k, 18 * k); arm('L', 14 * k, 10 * k);     // right paw reaches out for the reels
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
      const fl = key(u, [[0.12, 0], [0.22, 34, 'out'], [0.5, 22], [0.7, -10, 'io'], [1.05, 0, 'io']]);   // arms flop out with the burp
      arm('L', fl, fl * 0.4); arm('R', fl, fl * 0.4);
    }

    // ---- BIG WIN: smug shimmy, eyes half shut, belly bounce, tail going (stronger for bigger tiers) ----
    // THE FEAST gets the top-tier shimmy from the moment its board stamps (panel 2: "the wolf stays calm at 25,000x")
    const feastShim = EV.filter(f => f.type === 'feast' && t >= f.show && t < f.t0 + f.D).map(f => ({ t0: f.show, D: f.t0 + f.D - f.show, tier: 4 }));
    for (const e of [...ev(t, 'bigwin'), ...feastShim]) {
      const A = e.at ? e.at(t) : null, tr = A ? A.tier : e.tier;
      const u = t - e.t0, env = key(u / e.D, [[0, 0], [0.08, 1, 'out'], [0.88, 1], [1, 0, 'io']]), g = 0.6 + 0.2 * tr;
      // each step up the tiers: he jumps (a hop and a gasp) before the bigger dance takes over
      if (A && A.tier > 0 && A.since < 0.5) { const j = Math.sin(clamp(A.since / 0.5) * PI); hipsTy -= 26 * j; jaw = Math.max(jaw, 24 * j); eyeW = Math.max(eyeW, 1 + 0.2 * j); brow += 8 * j; }
      headRot += (S(u * 7.5) * 5 - 6) * env * g; neckRot += S(u * 7.5 + 0.5) * 2 * env;
      hipsTy += Math.abs(S(u * 7.5)) * -9 * env * g; hipsTx += S(u * 3.75) * 6 * env;
      chestRot += S(u * 7.5 + 1) * 3 * env * g;
      lid = Math.max(lid, 0.62 * env); brow += 4 * env; cheek = Math.max(cheek, 1 + 0.1 * env);
      belly += Math.abs(S(u * 7.5)) * 0.03 * env; wag = Math.max(wag, env);
      earL += S(u * 15) * 4 * env; earR += S(u * 15 + 1) * 4 * env;
      // arms (QB 8 Dec c: "a real celebration at each tier that is visibly bigger than the last"):
      // YUMMY = a pat on the belly and a wave; BIG FEAST = fists pumped in turn; BELLY BUSTER = both fists pumped together, high;
      // GREEDY GUTS and THE FEAST = both arms flung overhead, shaking
      const w = u * 7.5;
      // panel 4 (3 of 3: "he barely moves through the climb"): the whole body dances, bigger every tier: a bounce, a side sway, a belly jiggle,
      // and he chomps at the air on the beat (the shawl hides his arms in Granny's Bed, so the body carries it there)
      { const gt = 0.6 + 0.25 * tr; hipsTy += -16 * Math.abs(S(u * 5)) * env * gt; hipsTx += 12 * S(u * 2.5) * env * gt; chestRot += 5 * S(u * 2.5 + 0.4) * env * gt;
        headRot += 6 * S(u * 2.5 + 0.9) * env * gt; jaw = Math.max(jaw, (16 + 6 * tr) * Math.max(0, S(u * 6)) * env); belly += 0.025 * Math.abs(S(u * 5)) * env * gt; }
      if (tr <= 0) { arm('R', (-52 + 10 * S(w)) * env, (-30 + 30 * Math.max(0, S(w * 2))) * env, -14 * env); arm('L', (52 + 30 * S(w * 0.9)) * env, (24 + 32 * S(w * 0.9 + 0.8)) * env, 26 * S(w * 1.8) * env); hipsTx += 7 * S(w * 0.5) * env; }
      if (tr <= 0) { paw('R', 'back', env); } else if (tr <= 2) { paw('L', 'fist', env); paw('R', 'fist', env); }
      if (tr <= 0) {} else if (tr === 1) { arm('L', (42 + 46 * S(w)) * env, (22 + 30 * S(w + 0.7)) * env, 22 * S(w + 1.2) * env); arm('R', (42 + 46 * S(w + PI)) * env, (22 + 30 * S(w + PI + 0.7)) * env, 22 * S(w + PI + 1.2) * env); }
      else if (tr === 2) { for (const sd of ['L', 'R']) arm(sd, (72 + 30 * S(w)) * env, (34 + 26 * S(w + 0.6)) * env, 20 * S(w * 2) * env); }
      else { const v = u * 9.5; for (const sd of ['L', 'R']) { const o = sd === 'L' ? 0 : 0.5; arm(sd, (86 + 14 * S(v + o)) * env, (14 + 18 * S(v + o + 1)) * env, 24 * S(v * 2 + o) * env); } }   // v9b: sits on the painted overhead drawing (82 deg) so the paws stay up beside the head, not behind it
    }
    // ---- reach starts during the tumble (QB 8 Dec a): the right paw is already going out for the food before he eats ----
    for (const e of EV) { if (e.type !== 'snatch' && e.type !== 'meal') continue; const d = t - e.t0; if (d < -0.4 || d > 0.25) continue;
      const k = key(d, [[-0.4, 0], [0, 1, 'io'], [0.25, 0, 'io']]); arm('R', 30 * k, -6 * k, 18 * k); arm('L', 12 * k, 8 * k); }
    // ---- Granny's Bed (QB 8 Dec d): once her cap lands he ties its bow under his chin, then snugs her shawl round his shoulders ----
    for (const e of ev(t, 'bonusIntro')) { if (e.house !== 'granny') continue; const u = (t - e.t0) / (e.k || 1);
      const c = key(u, [[1.6, 0], [1.82, 1, 'back'], [2.28, 1], [2.48, 0, 'io']]);
      if (c > 0) { paw('R', 'grab', c); arm('R', 108 * c, 44 * c, 16 * S(u * 30) * c); headRot += 6 * c; lid = Math.max(lid, 0.4 * c); }
      const sw = key(u, [[2.45, 0], [2.7, 1, 'back'], [3.45, 1], [3.75, 0, 'io']]);
      if (sw > 0) { const tug = Math.max(0, S((u - 2.7) * 9)); for (const sd of ['L', 'R']) paw(sd, 'grab', sw); for (const sd of ['L', 'R']) arm(sd, (46 + 8 * tug) * sw, (82 - 16 * tug) * sw, 10 * sw);
        chestRot += 2 * tug * sw; hipsTy -= 3 * tug * sw; lid = Math.max(lid, 0.5 * sw); brow -= 2 * sw; }
      // Dave 8 Dec (no held pose through the GRANNY'S BED board): dressed, he admires himself: a swaying, smug, two-paw belly rub
      const ad = key(u, [[3.6, 0], [3.95, 1, 'out'], [5.25, 1], [5.6, 0, 'io']]);
      if (ad > 0) { paw('L', 'back', ad); paw('R', 'back', ad); const v = u * 6.5; arm('L', (-48 + 16 * S(v)) * ad, (-28 + 24 * S(v * 2)) * ad, 8 * S(v) * ad); arm('R', (-48 + 16 * S(v + PI)) * ad, (-28 + 24 * S(v * 2 + PI)) * ad, 8 * S(v + PI) * ad);
        headRot += 7 * S(v * 0.5) * ad; hipsTx += 9 * S(v * 0.5) * ad; hipsTy += -4 * Math.abs(S(v)) * ad; lid = Math.max(lid, 0.6 * ad); wag = Math.max(wag, ad); cheek = Math.max(cheek, 1 + 0.08 * ad); }
    }
    // ---- every spin: he leans in for the drop (a little crouch-and-hop, ears up, eyes wide, belly jiggles on the landing), so play never
    // shows one held pose (panel 2, 2 of 3); works at every size because it moves the body bones, not the painted arms ----
    for (const e of EV) {
      if (e.type !== 'spin') continue; const u = t - e.t0; if (u < -0.05 || u > e.D + 0.55) continue;
      const D = e.D, k = key(u, [[-0.05, 0], [0.06, 1, 'out'], [D, 1], [D + 0.5, 0, 'io']]);
      hipsTy += key(u, [[-0.05, 0], [0.08, 7, 'out'], [0.2, -5, 'out'], [0.34, 0, 'io'], [D, 0], [D + 0.08, 4, 'out'], [D + 0.3, -1, 'io'], [D + 0.5, 0, 'io']]);
      headRot += 5 * k; neckRot += 2 * k; chestRot += 1.5 * k; eyeW = Math.max(eyeW, 1 + 0.12 * k); earL += 6 * k; earR += 5 * k; brow += 3 * k;
      arm('L', 16 * k, 8 * k, 6 * k); arm('R', 28 * k, 6 * k, 16 * k);   // paws up, the right one toward the reels
      belly += 0.025 * Math.exp(-Math.max(0, u - D) * 7) * Math.sin(Math.max(0, u - D) * 38) * (u > D ? 1 : 0);
    }
    // ---- bonus trigger / retrigger: he stares at the houses, ears up ----
    for (const e of [...ev(t, 'trigger'), ...ev(t, 'retrigger')]) { const k = key((t - e.t0) / e.D, [[0, 0], [0.2, 1, 'back'], [0.85, 1], [1, 0, 'io']]); eyeW = Math.max(eyeW, 1 + 0.2 * k); earL += 9 * k; earR += 8 * k; brow += 8 * k; arm('L', 40 * k, 18 * k); arm('R', 40 * k, 18 * k); }

    // ---- IDLE LIFE (panel 8 Dec: "never changes pose"): when nothing is happening, on the absolute clock he licks his lips
    // (every 9 s) and, in between, eyes the reels hungrily (head turns toward them, brow up, a slow swallow) ----
    if (!EV.some(e => t >= e.t0 - 0.3 && t < e.t0 + (e.D || 0) + 0.4 && e.type !== 'freeSpinLabel' && e.type !== 'settle')) {
      const ph = (t + 2.2) % 9;
      if (ph < 0.75) {
        const lick = key(ph, [[0, 0], [0.12, 0.85, 'out'], [0.45, 0.75], [0.62, 0, 'in']]);
        if (lick > 0.01) { P.tongue = { out: lick, dir: key(ph, [[0.08, 18], [0.55, 4, 'io']]), curl: key(ph, [[0.08, -0.3], [0.55, -0.55]]), x: 832, y: LICK_Y }; jaw = Math.max(jaw, LICK_JAW * lick); }
        headRot += key(ph, [[0, 0], [0.15, -3, 'out'], [0.6, -2], [0.75, 0, 'io']]);
        lid = Math.max(lid, key(ph, [[0.1, 0], [0.2, 0.45, 'out'], [0.55, 0.45], [0.7, 0, 'io']]));
      } else if (ph > 4.2 && ph < 6.4) {
        const g = key(ph, [[4.2, 0], [4.55, 1, 'back'], [5.9, 1], [6.4, 0, 'io']]);
        headRot += 7 * g; neckRot += 3 * g; brow += 6 * g; eyeW = Math.max(eyeW, 1 + 0.08 * g);
        earL += 5 * g; earR += 4 * g; wag = Math.max(wag, 0.6 * g);
        arm('R', -40 * g, -30 * g, -10 * g);   // a hand on the belly while he eyes the reels
        if (ph > 5.2 && ph < 5.8) { const v = (ph - 5.2) / 0.6; P.lump = { u: E.io(v), a: 0.5 * Math.pow(S(v * PI), 0.5) }; }
      }
    }

    // ---- RESTING HANDS PER SIZE (panel 3, 3 of 3: "one arms-out pose between events"; 2 of 3: "Peckish/Plump and Stuffed/Enormous look
    // alike"): whenever no move of his own is playing, each size has its own resting business, blended by size so it never snaps:
    // PECKISH rubs his belly with one paw, PLUMP stands proud with a slow swing of both arms, STUFFED pats the top of his belly with
    // both paws in turn, ENORMOUS holds his arms out wide over his bulk, too fat to reach; every 9 s a belly scratch, and a lip-lick ----
    { let calm = 1;
      for (const e of EV) { if (!OWN.has(e.type)) continue;   // only his own big moves take the arms; spins, labels, the bonus total and the lean-in do not
        const a = e.t0 - 0.2, b = e.t0 + (e.D || 0) + 0.12; const gap = t < a ? a - t : t > b ? t - b : 0; calm = Math.min(calm, clamp(gap / 0.28)); if (!calm) break; }
      if (calm > 0) {
        const w = i => Math.max(0, 1 - Math.abs(s - i)) * calm, w1 = w(1), w2 = w(2), w3 = w(3), w4 = w(4);
        if (w1) arm('R', (-42 + 5 * S(t * 2.6)) * w1, (-28 + 9 * S(t * 2.6 + 0.6)) * w1, (-12 + 12 * S(t * 5.2)) * w1);
        if (w2) { arm('L', (16 + 18 * S(t * 1.6)) * w2, (10 + 14 * S(t * 1.6 + 0.8)) * w2, 8 * S(t * 1.6 + 1.4) * w2); arm('R', (16 + 18 * S(t * 1.6 + PI)) * w2, (10 + 14 * S(t * 1.6 + PI + 0.8)) * w2, 8 * S(t * 1.6 + PI + 1.4) * w2); }
        if (w3) { arm('L', (-34 + 9 * Math.max(0, S(t * 4.4))) * w3, (-22 + 6 * Math.max(0, S(t * 4.4))) * w3, -6 * w3); arm('R', (-34 + 9 * Math.max(0, S(t * 4.4 + PI))) * w3, (-22 + 6 * Math.max(0, S(t * 4.4 + PI))) * w3, -6 * w3); belly += 0.008 * Math.abs(S(t * 4.4)) * w3; }
        if (w4) { arm('L', (52 + 10 * S(t * 1.2)) * w4, (24 + 6 * S(t * 1.2 + 0.7)) * w4, 10 * S(t * 2.4) * w4); arm('R', (46 + 10 * S(t * 1.2 + 2)) * w4, (22 + 6 * S(t * 1.2 + 2.7)) * w4, 10 * S(t * 2.4 + 1) * w4); }
        // the belly scratch: every 9 s the left paw goes to his belly and scratches, his eyes half shut with pleasure
        const ph = (t + 2.2) % 9; if (ph > 1.4 && ph < 3.3 && s >= 0.8) { const g = key(ph, [[1.4, 0], [1.7, 1, 'out'], [3.0, 1], [3.3, 0, 'io']]) * calm;
          arm('L', -44 * g, -30 * g, (-8 + 22 * S(ph * 26)) * g); lid = Math.max(lid, 0.5 * g); headRot += 3 * g; }
      } }
    // ---- after growing, he is pleased: Enormous idle gets a slow, heavy sway and a pat-free smug look ----
    const heavy = clamp(s - 3);
    hipsTx += S(t / 2.8 * PI2) * 3 * heavy;
    chestRot += S(t / 2.8 * PI2 + 0.6) * 1.2 * heavy;
    // fat arms: idle drift and breathing, a slow heavy sway at Enormous; then onto the per-size arm bones (R bones turn the other way)
    arm('L', sway * 3 + breathe * 2 + S(t / 2.8 * PI2 + 1.2) * 4 * heavy, S(t / 3.7 * PI2 + 0.6) * 3, S(t / 3.7 * PI2 + 1.2) * 4);
    arm('R', -sway * 3 + breathe * 2 + S(t / 2.8 * PI2 + 2.2) * 4 * heavy, S(t / 3.7 * PI2 + 0.9) * 3, S(t / 3.7 * PI2 + 1.5) * 4);
    // any arm brought down onto the belly (rub, pat, cradle, scratch) shows the BACK of the paw, never the pads (Dave, 8 Dec)
    // v21b (Dave: 'the wolf is a bit jumpy'): a clip starts and ends on his still pose (hands on the belly). The arm bones (reach,
    // idle sway, settle) used to be mid-swing up to the clip's first frame and from its last, so the arms snapped. Ease them to
    // still over 0.4 s before a clip and back out over 0.4 s after it.
    { const cw = clipRest(t); if (cw > 0) for (const sd of ['L', 'R']) for (let i = 0; i < 3; i++) fa[sd][i] *= 1 - cw; }
    const pick = sd => { const dn = clamp((-fa[sd][0] - 18) / 12); if (dn > 0) paw(sd, 'back', dn);
      let best = null, bw = 0.5; for (const n in pw[sd]) if (pw[sd][n] > bw) { bw = pw[sd][n]; best = n; } return best; };
    const pk = { L: pick('L'), R: pick('R') };
    if (armsOnly) { fa.pk = pk; fa.hd = [headRot, headTx, headTy, neckRot]; return fa; }
    for (const sd of ['L', 'R']) P['paw' + sd] = pk[sd];
    // v7 OVERLAP + FOLLOW-THROUGH (Dave: "the movements are just up and down"): the forearm drags behind the upper arm and the paw
    // behind the forearm, and both swing on past when the arm stops. Pure function of t: the same gesture sampled 0.06 s and
    // 0.12 s earlier gives each joint's speed and its change; the elbow takes the shoulder's (lagging), the wrist the elbow's.
    let A1 = null, A2 = null;   // v10: the two earlier samples, kept for the pose pick's hold
    const F0 = { L: [...fa.L], R: [...fa.R] };   // v10: the angles before the overlap whip (the pick is made on these, smoothed)
    { const lk0 = look, a1 = pose(t - 0.06, true), a2 = pose(t - 0.12, true); look = lk0; A1 = a1; A2 = a2;
      // a new paw drawing pops in (a quick squash-and-settle), so the change reads as motion, not a cut
      for (const sd of ['L', 'R']) P['pawS' + sd] = pk[sd] !== a1.pk[sd] ? 1.16 : pk[sd] !== a2.pk[sd] ? 1.06 : 1;
      for (const sd of ['L', 'R']) { const a = fa[sd], b = a1[sd], c = a2[sd];
        const vS = a[0] - b[0], dS = (a[0] - b[0]) - (b[0] - c[0]);           // shoulder: degrees per 0.06 s, and its change
        const vE = a[1] - b[1], dE = (a[1] - b[1]) - (b[1] - c[1]);
        const cl = (x, m) => Math.max(-m, Math.min(m, x));
        a[1] += cl(-vS * 0.55 - dS * 1.6, 34);                                    // elbow trails, then whips past
        a[2] += cl(-(vE + vS) * 0.45 - (dE + dS) * 1.8, 40); } }                   // the paw flops behind and snaps through
    // v9/v10 painted arm poses: the drawing nearest the arm's angles (and wanting the same paw shape, if it paints one) stands in;
    // its two bones carry only what is left over, so the arm bends a little toward the next drawing and the swap lands where they meet.
    // z: '2' Plump, 'E' Enormous, 'M' Lean (v10)
    const pickPose = (z, sd, g, wf) => { const list = ARM_POSES[z]?.[sd]; if (!list) return;
        const QS = [{ name: null, ang: [0, 0], pk: null }, ...list];
        const dist = (want, q) => Math.hypot(want[0] - q.ang[0], (want[1] - q.ang[1]) * 0.7);
        // v9b: past every drawing (THE FEAST, top big-win tiers) the plain arm folded its paws back over the shawl: a painted
        // drawing that is much nearer than the rest arm always wins, whatever paw it paints. A pose painting a paw shape is used
        // when that shape is wanted, or none is and it is close (v9b: 45, so THE FEAST takes the painted overhead arms)
        const ok = (want, q, pw) => { const d = dist(want, q); return !(q.pk && q.pk !== pw && (pw || d > 45) && !(d < Math.hypot(want[0], want[1] * 0.7) * 0.6)); };
        const choose = (want, pw) => { let best = QS[0], bd = 1e9; for (const q of QS) { if (!ok(want, q, pw)) continue; const d = dist(want, q); if (d < bd) { bd = d; best = q; } } return [best, bd]; };
        const want = wf(fa[sd]);
        // v10 (QB: the Enormous arm flickered blow <-> reach every frame or two): the DRAWING is chosen on the arm's angles before the
        // overlap whip, averaged over the last 0.12 s (so a jitter on a boundary between two drawings cannot flip it back and forth);
        // the bones then carry the exact remainder, whip included
        const sm = [0, 1, 2].map(i => (F0[sd][i] + A1[sd][i] + A2[sd][i]) / 3), pw = (pk[sd] === A1.pk?.[sd] || pk[sd] === A2.pk?.[sd]) ? pk[sd] : A1.pk?.[sd] ?? pk[sd];   // paw: 2 of 3 samples
        let [best] = choose(wf(sm), pw);
        (P.armPose ||= {})[z + sd] = best.name;   // v10: per size (Plump and Enormous used to share one slot)
        if (best.name) { const cl = x => Math.max(-25, Math.min(25, x));
          P['a' + z + sd + '@' + best.name + '1'] = { rot: g * cl(want[0] - best.ang[0]) };
          P['a' + z + sd + '@' + best.name + '2'] = { rot: g * cl(want[1] - best.ang[1]) }; } };
    for (const z of ['2', 'E']) for (const sd of ['L', 'R']) { const g = sd === 'L' ? 1 : -1, a = fa[sd];
      // v11: Plump has whole-wolf painted poses (no bones bend its painted arms): its rest arms ease to the painting as Plump settles
      const k = (0.4 + 0.6 * sstep(0.3, 1.7, s)) * (z === '2' && WP2 ? sstep(0, 0.35, Math.abs(s - 2)) : 1);
      P['a' + z + sd + '1'] = { rot: g * a[0] * k }; P['a' + z + sd + '2'] = { rot: g * a[1] * k }; P['a' + z + sd + '3'] = { rot: g * a[2] * k };
      if (hasSet(z === '2' ? '2' : 'E') || hasSet('0')) continue;   // v14: a painted size set retires the bone-bent cut-out arms
      // v9 painted poses: the drawing nearest the arm's angles (and wanting the same paw shape, if it paints one) stands in; its two
      // bones carry only what is left over, so the arm bends a little toward the next drawing and the swap lands where they meet
      pickPose(z, sd, g, x => [x[0] * k, (x[1] + x[2] * 0.5) * k]); }
    // v11 WHOLE-WOLF POSES at Plump (Dave: "Paint whole-wolf poses"): ONE painting for the whole wolf, the one whose two arms are
    // nearest the gesture's angles (both sides together); MORPH + SWAP HALF WAY, routed through the pose graph
    // (v12, see wposeAt).
    let wpSq = 0;
    if (ZS.some(hasSet)) { const wp = wposeAt(t); if (wp) { wpSq = wp[3] || 0; P.wpose = wp.slice(0, 3); P.pawL = P.pawR = null; } }
    // v21c (Dave: 'his head movements are still a bit too jittery and the way it snaps back makes it seem like the head and body are
    // 2 separate things'): the head is smoothed over the last 0.18 s (four samples), so a throw eases in and out and the chew wobble
    // melts; a fifth of every head tilt goes to the whole body (it leans with him from the feet); and it rests before and after a clip
    { const lk0 = look, a3 = pose(t - 0.18, true); look = lk0;
      const H = [[headRot, headTx, headTy, neckRot], A1.hd, A2.hd, a3.hd], W = [0.34, 0.28, 0.22, 0.16];
      const sm = i => H.reduce((a, h, k) => a + h[i] * W[k], 0), cr = 1 - clipRest(t);
      headRot = sm(0) * cr; headTx = sm(1) * cr; headTy = sm(2) * cr; neckRot = sm(3) * cr; }
    const bodyLean = headRot * 0.2 + neckRot * 0.2; headRot *= 0.8; neckRot *= 0.8;
    P.head = { rot: headRot, tx: headTx, ty: headTy };
    P.neck = { rot: neckRot };
    // v11 ONE PIECE (Dave: "on mobile the body moves wierdly, its like its got a join above the tail"): nothing bends the hips or
    // the chest on its own any more. The bounce, sway and breath move the WHOLE wolf from his feet: a squash (bounce down = shorter
    // and a little wider), a lean about the feet, and the breath; the head and ears keep their own motion on the neck.
    { const sq = clamp(hipsTy / 900, -0.06, 0.06), br = chestS - 1;
      P.root = { rot: chestRot * 0.45 + hipsTx * 0.12 + bodyLean, sy: (1 - sq) * (1 + br * 0.45) * (1 - wpSq), sx: (1 + sq * 0.55) * (1 + br * 0.35 - breathe * 0.002) * (1 + wpSq * 0.6) }; }
    P.chest = {}; P.hips = {};
    P.jaw = { rot: jaw, tx: 0, ty: 0 };
    P.lidL = lid; P.lidR = lid; P.eyeW = eyeW; P.brow = brow;
    P.belly = belly; P.cheek = cheek; P.inhale = inhale; P.granny = grannyAt(t);
    P.earL = { rot: earL }; P.earR = { rot: earR };
    // Lean's own (thin) arms follow the same angles, damped: its torso has a hole under the arms, so big swings stay for the fat
    // sizes; the damping eases off through Peckish so the arms match exactly where the paintings swap (sz 1)
    const gL = 0.4 + 0.6 * sstep(0.3, 1.7, s);
    for (const sd of ['L', 'R']) { const g = sd === 'L' ? 1 : -1, a = fa[sd];
      P['arm' + sd + '1'] = { rot: g * a[0] * gL }; P['arm' + sd + '2'] = { rot: g * a[1] * gL }; P['arm' + sd + '3'] = { rot: g * a[2] * gL };
      if (!hasSet('0')) pickPose('M', sd, g, x => [x[0], x[1] + x[2] * 0.5]); }   // v10: Lean's painted poses, picked on the FULL angles (the damping kept the
      // plain arm inside the torso's arm hole; a painted pose brings its own arm and tools/lean_fill.py fills the hole)
    // v21 (Dave: a dent in his side "when wolf is fat and moves"): the tail bones sit where Lean's tail is, which is INSIDE the fat
    // paintings' bodies, so bending the root dragged his side in. From Plump up the root stays still and the outer tail wags more.
    const fatT = sstep(1.5, 3, s), TK = [0, 1 - fatT, 1 - 0.75 * fatT, 1 - 0.2 * fatT, 1 + 0.3 * fatT];
    for (let kx = 1; kx <= 4; kx++) {
      const ph = t / 3.1 * PI2 - kx * 0.7, wph = t * PI2 * 3.2 - kx * 0.8;
      P['tail' + kx] = { rot: ((1 - wag) * S(ph) * (2 + kx * 1.2) + wag * S(wph) * (4 + kx * 2.2)) * TK[kx] };
    }
    return P;
  }

  return { EV, food, pays, total, bonus, granStart, tEnd: T, T0, wpScript: sc => { wpTL = wpTimeline(sc); return wpTL.mv.map(m => ({ ts: m.ts, te: m.te, route: m.route.join('>'), legs: m.legs })); }, ladderAt: () => ladder, sizeAt, grannyAt, multAt, MT, gridAt, foodState, flashAt, winAt, pose, lastBoard, turbo };
}
