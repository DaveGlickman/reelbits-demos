// BAD FORTUNE: screen layout for every size, the one source of positions (ported from the Stage 2 pass 3 stills:
// tools/s2_key3.py for the machines, tools/s2_bar.py for the bet bar, which follows DON'T BREAK ME's shipped bar).
// Landscape: her booth left (base partly behind the bar), the reel cabinet beside it (~112 px cells at 1280x720), title + prize in the
// right column, the bar along the bottom (two rows when H < 400). Portrait: her booth WINDOW top left, title + prize beside it,
// reels full width, WIN under the prize, the bar (balance | SPIN | bet, then menu / bonus | turbo / auto).
export const BOOTH = { W: 921, H: 1525, win: [50, 192, 834, 1036], windowOnlyH: 1252 };   // booth_frame.png px; her clip goes in `win`
export const CAB = { W: 1270, H: 1142, win: [91, 225, 1091, 873] };                         // cabinet (base dropped) px; reels in `win` (x, y, w, h)
const FOOT = 4;   // the bar's top rail, below the top of its panel
const SIGN = 0.6548;   // the hanging board's height over its width
export const SIGNS = { logo: 1.066, plate: 1.19, plateS: 1.6 };   // width over height of the chosen logo and prize plate (the game sets them from its art)
export const BARH = { land: 137.6, phone: 164.3, small: 78.8 };   // the painted panels' own heights, in their design units (bake_bar3.py prints them)

// The bet bar is Dave's pick, bar B (14 Dec): a slim wood-and-brass rail. WIN is NOT in it: it is a framed window beside the reels, under
// the "WIN UP TO" sign. Small screens: BALANCE left, BET right, SPIN big in the middle.
// Control kinds: readout (BALANCE / WIN: display only), bet (one frame holding - value +), knob (round button). Every label is one size, L.lab.
export function layout(W, H) { return H > W * 1.1 ? portrait(W, H) : landscape(W, H); }

// WIN's window: label and figure inside one frame (one line when the window is low)
const winBox = (x, y, w, h, one) => h < 34 || one ? { id: 'win', kind: 'readout', x, y, w, h, v: h * 0.62, lx: x + w * 0.2, ly: y + h * 0.52, lw: w * 0.22, vx: x + w * 0.635, vy: y + h * 0.52, vw: w * 0.53, plate: true }
  : { id: 'win', kind: 'readout', x, y, w, h, v: h * 0.46, lx: x + w / 2, ly: y + h * 0.29, vx: x + w / 2, vy: y + h * 0.64, vw: w * 0.80, plate: true };
const knob = (id, cx, cy, r, ly) => ({ id, kind: 'knob', cx, cy, r, ly });                                        // ly = label centre (null: none)
const readout = (id, x0, x1, cy, v, lx, ly, lw) => ({ id, kind: 'readout', x: x0, y: cy - v / 2, w: x1 - x0, h: v, v, lx, ly, lw, vx: (x0 + x1) / 2, vy: cy, vw: (x1 - x0) * 0.86 });
// BET is one window: - figure + ; x0..x1 = the painted window
function betUnit(C, x0, x1, cy, r, pad, v, lx, ly, lw) {
  C.push({ id: 'bet', kind: 'readout', x: x0, y: cy - r, w: x1 - x0, h: 2 * r, v, lx, ly, lw, vx: (x0 + x1) / 2, vy: cy, vw: x1 - x0 - 4 * r - 2 * pad - 0.5 * r });
  C.push(knob('minus', x0 + pad + r, cy, r, null), knob('plus', x1 - pad - r, cy, r, null)); }

function machines(L, x0, span, k, by0, small) {
  // both machines stand ON the bar: their feet rest on its top rail (Dave, 14 Dec), nothing of them is hidden behind it
  const foot = by0 + FOOT * k;
  let bh = foot - (small ? 4 : 10) * k;
  let top = 6 * k, cs = (foot - top) / CAB.H, bs = bh / BOOTH.H;
  // narrow landscape (4:3): booth + cabinet + a title column must fit the width
  const need = 14 * k + BOOTH.W * bs + 10 * k + CAB.W * cs + 6 * k + 0.17 * span + 6 * k;
  if (need > span) { const f = (span - 36 * k - 0.17 * span) / (BOOTH.W * bs + CAB.W * cs); bs *= f; cs *= f; bh = BOOTH.H * bs; }
  const bx = x0 + 14 * k, by = foot - bh;
  L.booth = { x: bx, y: by, s: bs, w: BOOTH.W * bs, h: bh, windowOnly: false };
  const cx = bx + BOOTH.W * bs + 10 * k;
  L.cab = { x: cx, y: foot - CAB.H * cs, s: cs, w: CAB.W * cs, h: CAB.H * cs };
  const colx = cx + CAB.W * cs + 6 * k, colw = Math.min(x0 + span - colx - 6 * k, 0.24 * span);
  // the logo may lean over the cabinet's edge a little; plate and WIN share the column under it
  const pr = SIGNS.plate, gap = small ? 2 * k : 8 * k;
  const ph = Math.min(colw * 0.94 / pr, small ? 0.29 * by0 : 116 * k), wh = small ? 0.19 * by0 : 88 * k;
  const tw = Math.min(colw + 22 * k, (by0 - 6 * k - ph - wh - 3 * gap) * SIGNS.logo), th = tw / SIGNS.logo;
  L.title = { x: colx + colw / 2 - tw / 2 - (tw > colw ? (tw - colw) / 2 - 4 * k : 0), y: 4 * k, w: tw, h: th };
  L.prize = { x: colx + (colw - ph * pr) / 2, y: 4 * k + th + gap, w: ph * pr, h: ph };
  L.controls.push(winBox(colx + colw * 0.02, L.prize.y + ph + gap, colw * 0.96, wh, small)); signs(L, colx, colw, by0 - 8 * k);
}
// the bonus: two boards hung one under the other in the title's column (SPINS LEFT, TOTAL)
function signs(L, x, w, room) { const w2 = Math.min(w, room / (1.93 * SIGN)), h = w2 * SIGN, x2 = x + (w - w2) / 2; L.signs = [{ x: x2, y: 0, w: w2, h }, { x: x2, y: h * 0.93, w: w2, h }]; }
function reels(L) {
  const c = L.cab, [x, y, w, h] = CAB.win;
  L.reels = { x: c.x + x * c.s, y: c.y + y * c.s, w: w * c.s, h: h * c.s }; L.reels.cw = L.reels.w / 5; L.reels.ch = L.reels.h / 4;
  const b = L.booth, [wx, wy, ww, wh] = BOOTH.win; L.her = { x: b.x + wx * b.s, y: b.y + wy * b.s, w: ww * b.s, h: wh * b.s };
}

function landscape(W, H) {
  const u = H / 720, span = Math.min(W, H * 16 / 9), x0 = W / 2 - span / 2, U = span / 1280, k = Math.min(u, U), small = H < 400;
  const L = { W, H, portrait: false, k, small, controls: [] }, C = L.controls;
  if (small) {   // two short rows either side of SPIN, every label beside its control
    const F = span / 400, bh = BARH.small * F, by0 = H - bh, X = n => x0 + n * F, r = 13.2 * F, y1 = by0 + 25.3 * F, y2 = by0 + 55.5 * F;
    L.lab = 12.5 * F; L.bar = { y: by0, h: bh, x: x0, w: span, art: 'small' };
    C.push(readout('balance', X(61.5), X(161.5), y1, 18 * F, X(34), y1, 39.5 * F));   // BALANCE a size down: clear air before the window
    betUnit(C, X(259.5), X(381.5), y1, 11 * F, 3 * F, 18 * F, X(244.5), y1, 17 * F);
    for (const [id, cx, lx] of [['menu', 32, 65], ['bonus', 103, 140], ['turbo', 252, 290], ['auto', 331, 365]]) C.push({ ...knob(id, X(cx), y2, r, y2), lx: X(lx) });
    C.push(knob('spin', X(200), by0 + 41 * F, 35 * F, null));
    machines(L, x0, span, k, by0, true);
  } else {   // one grid: equal gaps between MENU, BONUS, BALANCE, BET, TURBO, SPIN, AUTO
    const bh = BARH.land * k, by0 = H - bh, X = n => x0 + n * U, ly = by0 + 35.5 * k, cy = by0 + 82 * k, r = 25 * k, v = 40 * k;
    L.lab = 22 * k; L.bar = { y: by0, h: bh, x: x0, w: span, art: 'land' };
    C.push(knob('menu', X(90), cy, r, ly), knob('bonus', X(184), cy, r, ly), readout('balance', X(243), X(519), by0 + 82 * k, v, X(381), ly, 250 * k));
    betUnit(C, X(565), X(871), by0 + 82 * k, 21 * k, 8 * k, v, X(718), ly, 196 * k); C.find(c => c.id === 'bet').lmin = X(659);   // a long mode name steps right, clear of the rail's middle screw
    C.push(knob('turbo', X(938), cy, r, ly), knob('spin', X(1064), by0 + 66.5 * k, 59 * k, null), knob('auto', X(1190), cy, r, ly));
    machines(L, x0, span, k, by0, false);
  }
  reels(L); L.sceneFocus = 0.5; return L;
}

function portrait(W, H) {
  const k = Math.min(W / 425, H / 812), bh = BARH.phone * k, by0 = H - bh, bw = Math.min(W, 425 * k * 1.09), bx = (W - bw) / 2, X = n => bx + n * bw / 425;   // a wider phone stretches the panel a little, then it stands centred
  const L = { W, H, portrait: true, k, small: false, lab: 17.5 * k, controls: [], bar: { y: by0, h: bh, x: bx, w: bw, art: 'phone' } }, C = L.controls, r = 19 * k;
  const l1 = by0 + 23.5 * k, y1 = by0 + 60 * k, l2 = by0 + 94.5 * k, y2 = by0 + 127 * k;   // BALANCE and BET above, the four small buttons below, SPIN across both rows
  C.push(readout('balance', X(17), X(164.5), y1, 25 * k, X(90.7), l1, 120 * k));
  betUnit(C, X(261), X(408.5), y1, 16 * k, 5 * k, 25 * k, X(334.7), l1, 134 * k);
  C.push(knob('menu', X(55), y2, r, l2), knob('bonus', X(126), y2, r, l2), knob('turbo', X(299), y2, r, l2), knob('auto', X(370), y2, r, l2));
  C.push(knob('spin', X(212.5), by0 + 82 * k, 49 * k, null));
  const cs = Math.min((W - 12 * k) / CAB.W, 0.62 * by0 / CAB.H), ch = CAB.H * cs, cy = by0 + FOOT * k - ch;
  L.cab = { x: (W - CAB.W * cs) / 2, y: cy, s: cs, w: CAB.W * cs, h: ch };
  const bhh = cy + 2 * k, bs = bhh / BOOTH.windowOnlyH;
  const colw = Math.min(W - 20 * k - BOOTH.W * bs, 250 * k), x0 = Math.max(8 * k, (W - BOOTH.W * bs - 6 * k - colw) / 2);   // tablets: her and the logo column stand together in the middle
  L.booth = { x: x0, y: 8 * k, s: bs, w: BOOTH.W * bs, h: bhh, windowOnly: true };
  const colx = x0 + BOOTH.W * bs + 6 * k, wh = 52 * k, gap = 5 * k;
  const phh = Math.min(74 * k, 0.28 * cy, colw * 0.94 / SIGNS.plate), tw = Math.min(colw, (cy - 4 * k - phh - wh - 3 * gap) * SIGNS.logo), th = tw / SIGNS.logo;
  L.title = { x: colx + (colw - tw) / 2, y: 3 * k, w: tw, h: th };
  L.prize = { x: colx + (colw - phh * SIGNS.plate) / 2, y: 3 * k + th + gap, w: phh * SIGNS.plate, h: phh };
  C.push(winBox(colx, L.prize.y + phh + gap, colw, wh)); signs(L, colx, colw, cy - 2 * k);
  reels(L); L.sceneFocus = 0.42; return L;
}

if (typeof process !== 'undefined' && process.argv?.[1]?.endsWith('layout.mjs')) {
  for (const [w, h] of [[1280, 720], [400, 225], [425, 812], [1024, 768]]) { const L = layout(w, h); console.log(w, h, 'cell', L.reels.cw.toFixed(1), JSON.stringify({ booth: L.booth, title: L.title })); }
}
