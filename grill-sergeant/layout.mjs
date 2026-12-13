// GRILL SERGEANT: screen layout, the one source of positions for every size (Stage 2 still, then the game).
// Copied in shape from Don't Break Me: landscape designed in units of k = min(H / 720, span / 1280); the smallest landscape
// screens (H < 520, the reviewers' 400x225 and 800x450) get a two-row bar so seven-figure amounts stay >= 12 px.
// Portrait (425x812): title top left, the Sergeant top right standing on the pit, the pit full width, then the bar.
// The bar is the wooden bench the brick pit stands on (one plank across the screen), so it is part of the scene, not a footer.
export const SG = { W: 778, H: 1036, FEET: 1000, CX: 391 };      // Sergeant clip box (px), feet line, body centre x
export const TITLE = { W: 1532, H: 800 };

export function layout(W, H, FR) {   // FR = frame.json { frame: [w, h], win: [x0, y0, x1, y1] }
  return H > W * 1.1 ? portrait(W, H, FR) : landscape(W, H, FR);
}

function pit(x, y, size, FR) {   // the brick pit: square frame of side `size`, its window and the 7x7 cells
  const s = size / FR.frame[0], [a, b, c, d] = FR.win;
  const win = { x: x + a * s, y: y + b * s, w: (c - a) * s, h: (d - b) * s };
  // the grate fills the window; cells may be a little wider than tall (foods fit the smaller side)
  const cw = win.w / 7, ch = win.h / 7;
  return { frame: { x, y, w: size, h: size, s }, win, grid: { x: win.x, y: win.y, cw, ch, cell: Math.min(cw, ch) } };
}

function landscape(W, H, FR) {
  const span = Math.min(W, H * 16 / 9), x0 = (W - span) / 2, U = span / 1280, k = Math.min(H / 720, U);
  const small = H < 520, F = Math.sqrt(H / 225);
  if (small) {
    const ph = 30 * F, gap = 6 * F, barH = ph * 2 + gap * 3 + 9 * F;   // room for MENU / TURBO / AUTO under the knobs
    const bar = { x: 0, y: H - barH, w: W, h: barH };
    const sink = FR.sink || 0.1;
    const size = Math.min((bar.y + 4 * F - 2 * F) / (1 - sink), span * 0.6);
    const P = pit(x0 + 8 * U, bar.y + 4 * F - size * (1 - sink), size, FR);
    const serH = Math.min(0.66 * H, (bar.y + 4 * F) * 0.98, P.frame.h * 0.92);   // never dwarfs the grill
    const ser = sergeant(P.frame.x + P.frame.w, x0 + span, bar.y + 5 * F, serH);
    const titleH = Math.max(0, Math.min(ser.top - 4 * F, (x0 + span - ser.x0) / TITLE.W * TITLE.H));
    const y1 = bar.y + gap + ph / 2, y2 = bar.y + gap * 1.6 + ph * 1.5, r = ph * 0.46;
    const vs = ph * 0.5, ls = Math.max(ph * 0.3, 9);
    return {
      W, H, portrait: false, small: true, k, ...P, bar, ser, title: titleBox(ser, titleH, 3 * F),
      plates: [
        { inline: true, id: 'balance', x: x0 + 8 * U, y: y1, w: span * 0.44, h: ph, label: 'BALANCE', v: vs, lab: ls },
        { inline: true, id: 'win', x: x0 + span * 0.54, y: y1, w: span * 0.44, h: ph, label: 'WIN', v: vs, lab: ls },
        { inline: true, id: 'bet', x: x0 + span * 0.155, y: y2, w: span * 0.215, h: ph, label: 'BET', v: vs, lab: ls },
      ],
      knobs: [
        { id: 'menu', x: x0 + span * 0.05, y: y2, r, nolab: false },
        { id: 'minus', x: x0 + span * 0.12, y: y2, r: r * 0.85 },
        { id: 'plus', x: x0 + span * 0.405, y: y2, r: r * 0.85 },
        { id: 'turbo', x: x0 + span * 0.66, y: y2, r, nolab: false },
        { id: 'spin', x: x0 + span * 0.8, y: y2, r: r * 1.25 },
        { id: 'auto', x: x0 + span * 0.94, y: y2, r, nolab: false },
      ],
    };
  }
  const barH = 116 * k, bar = { x: 0, y: H - barH, w: W, h: barH };
  const sink = FR.sink || 0.1;   // the bottom brick course goes behind the bench
  const size = Math.min((bar.y + 6 * k - 6 * k) / (1 - sink), span * 0.62);
  const P = pit(x0 + 30 * U, bar.y + 6 * k - size * (1 - sink), size, FR);
  const ser = sergeant(P.frame.x + P.frame.w, Math.min(x0 + span - 6 * U, P.frame.x + P.frame.w + 0.32 * span), bar.y + 12 * k, 0.6 * H);   // panel pass 2: close to the pit, no dead ground between   // panel: the grid leads, he stays under ~0.9 of it
  const titleH = Math.min(ser.top - 14 * k, 0.3 * H, (x0 + span - 20 * U - (P.frame.x + P.frame.w + 20 * U)) / TITLE.W * TITLE.H);
  const by = bar.y + barH * 0.55, ph = 70 * k, v = Math.max(32 * k, 13), lab = Math.max(17 * k, 9);   // labels inside each plate (panel 2)
  return {
    W, H, portrait: false, small: false, k, ...P, bar, ser, title: titleBox(ser, titleH, 8 * k, P.frame.x + P.frame.w + 12 * U, x0 + span - 10 * U),
    plates: [
      { id: 'balance', x: x0 + 84 * U, y: by, w: 284 * U, h: ph, label: 'BALANCE', v, lab },
      { id: 'bet', x: x0 + 430 * U, y: by, w: 170 * U, h: ph, label: 'BET', v, lab },
      { id: 'win', x: x0 + 690 * U, y: by, w: 250 * U, h: ph, label: 'WIN', v, lab },
    ],
    knobs: [
      { id: 'menu', x: x0 + 44 * U, y: by - 8 * k, r: 26 * k },
      { id: 'minus', x: x0 + 400 * U, y: by, r: 25 * k },
      { id: 'plus', x: x0 + 630 * U, y: by, r: 25 * k },
      { id: 'turbo', x: x0 + 1000 * U, y: by - 8 * k, r: 26 * k },
      { id: 'spin', x: x0 + 1112 * U, y: by - 10 * k, r: 50 * k },
      { id: 'auto', x: x0 + 1226 * U, y: by - 8 * k, r: 26 * k },
    ],
  };
}

// the Sergeant between xL and xR, feet on y, height h (shrinks to fit the width)
function sergeant(xL, xR, feetY, h) {
  const bodyW = 0.94 * SG.W / SG.H;   // his drawn width per unit height
  h = Math.min(h, (xR - xL) / bodyW);
  const s = h / SG.H, x = (xL + xR) / 2;
  return { x, y: feetY, s, h, top: feetY - SG.FEET * s + 4 * s, x0: x - SG.W * s / 2, x1: x + SG.W * s / 2 };
}
function titleBox(ser, h, m, xmin = -1e9, xmax = 1e9) {
  h = Math.max(0, h); const w = h * TITLE.W / TITLE.H;
  return { x: Math.max(xmin, Math.min(xmax - w, ser.x - w / 2)), y: m, w, h };
}

function portrait(W, H, FR) {
  const k = Math.min(W / 425, H / 812);
  const sink = FR.sink || 0.1;
  const ph = 42 * k, v = 22 * k, lab = 12 * k, g = 6 * k;
  const barNeed = g * 1.5 + ph + g * 1.5 + ph + g + lab + 34 * k + 40 * k + 10 * k;   // WIN row, BALANCE/BET row, knob row with labels
  const serH = Math.min(0.28 * H, 236 * k), s = serH / SG.H;   // he is the star on phone too: bigger, and clear of the edge
  const headroom = 26 * k;                                        // the big-win leap keeps his hat on screen
  const shelf = headroom + serH * SG.FEET / SG.H;
  // the pit: as wide as the screen allows, but never so tall that the bar's buttons fall off the bottom
  const size = Math.min(W - 10 * k, (H - barNeed - shelf) / (1 - sink - 0.03));
  const P = pit((W - size) / 2, shelf - size * 0.03, size, FR);   // he stands on the pit's top edge
  const ser = { x: P.frame.x + P.frame.w / 2, y: P.frame.y + size * 92 / 1254, s, h: serH };   // feet planted on the brick ledge (its top is 81 px down the 1254 frame), never hovering above it (13 Dec, Dave)
  ser.top = ser.y - SG.FEET * s;
  const title = { x: 6 * k, y: 6 * k, w: Math.min(W * 0.46, ser.x - 150 * s - 6 * k), h: 0 }; title.h = title.w * TITLE.H / TITLE.W;   // tucked into the top-left corner, beside his hat (13 Dec, Dave)
  const barY = P.frame.y + P.frame.h * (1 - sink), bar = { x: 0, y: barY, w: W, h: H - barY };
  // rows, top to bottom: WIN (label above), BALANCE and BET with -/+ (labels above), then MENU TURBO SPIN AUTO
  const r1 = bar.y + g * 1.5 + ph / 2, r2 = r1 + ph + g * 1.5;
  const top3 = r2 + ph / 2 + g, r3 = Math.max(top3 + lab + 34 * k, Math.min((top3 + H) / 2 + lab * 0.5, H - 46 * k));
  const cx = W / 2, sx = (x) => cx + (x - 212.5) * k;   // the 425-wide design, centred
  return {
    W, H, portrait: true, small: false, k, ...P, bar, ser, title,
    plates: [
      { id: 'win', x: cx - 140 * k, y: r1, w: 280 * k, h: ph, label: 'WIN', v, lab },
      { id: 'balance', x: sx(12), y: r2, w: 180 * k, h: ph, label: 'BALANCE', v, lab },
      { id: 'bet', x: sx(250), y: r2, w: 116 * k, h: ph, label: 'BET', v, lab },
    ],
    knobs: [
      { id: 'minus', x: sx(222), y: r2, r: 19 * k },
      { id: 'plus', x: sx(394), y: r2, r: 19 * k },
      { id: 'menu', x: sx(42), y: r3, r: 24 * k, above: true },
      { id: 'turbo', x: cx - 104 * k, y: r3, r: 26 * k, above: true },
      { id: 'spin', x: cx, y: r3, r: 40 * k },
      { id: 'auto', x: cx + 104 * k, y: r3, r: 26 * k, above: true },
    ],
  };
}
