// SPILL Stage 0b layouts (1 Dec 2026, Dave's 19:28 notes). The street takes the whole screen during a spill.
// Screen units, y DOWN. 1-3 big fruit roll in from the top-left (the stall is just off screen), always downhill.
export const PIT_VALS = [0.5, 2, 10];

// Street builder: walks +x from (x, y). ops: ['run', toX, slope] | ['pit', width, depth, farDrop, id] | ['step', drop]
function build(x, y, ops) {
  const pts = [[x, y]], pits = [], runs = [], dips = [];
  for (const op of ops) {
    if (op[0] === 'run') { runs.push([x, op[1], y, op[2]]); y += (op[1] - x) * op[2]; x = op[1]; pts.push([x, y]); }
    else if (op[0] === 'step') { y += op[1]; pts.push([x, y]); }
    else if (op[0] === 'dip') { const [, w, d, id] = op; pts.push([x + w / 2, y + d + w * 0.02], [x + w, y + w * 0.04]); dips.push({ x0: x, x1: x + w, y: y + d }); x += w; y += w * 0.04; }
    else if (op[0] === 'pit') { const [, w, d, fd, id] = op; pts.push([x + 0.06, y + d], [x + w - 0.06, y + d], [x + w, y + fd]); pits.push({ id, x0: x, x1: x + w, yTop: y, yFar: y + fd, yFloor: y + d, val: PIT_VALS[id], label: PIT_VALS[id] + 'x' }); x += w; y += fd; }
  }
  return { pts, pits, runs, dips };
}
function mirror(t, W) { t.pts = t.pts.map((p) => [W - p[0], p[1]]); for (const p of t.pits) { const a = W - p.x1, b = W - p.x0; p.x0 = a; p.x1 = b; } t.runs = t.runs.map(([a, b, y0, s]) => [W - b, W - a, y0 + (b - a) * s, -s]); return t; }

function land() {
  // Stage 0c order: awning throws the fruit out -> pothole puddle -> a step -> the cat's doorstep -> narrow 2x basket ->
  // the cart waiting in a trench (land in it and it drives you to the 10x crate) -> wide 0.5x basket at the end wall.
  // Every fruit that does not stop early passes the cat and the cart. The SAME world is used in portrait (camera follows).
  const t = build(2.45, 3.62, [['run', 3.65, 0.12], ['dip', 1.45, 0.22], ['run', 5.85, 0.12], ['step', 0.3], ['run', 8.1, 0.05], ['pit', 1.28, 1.2, 0.0, 0], ['run', 10.3, 0.05], ['pit', 1.4, 1.1, 0.08, 2], ['run', 14.2, 0.06], ['pit', 1.7, 1.1, 0, 1]]); // Stage 1: fitted to the painted street (art/raw/s1_street_v2.webp)
  t.pts.push([15.9, -3]);
  t.pts.unshift([2.45, 3.45]);
  const d = t.dips[0], tr = t.pits.find((p) => p.id === 2);
  tr.cart = true; tr.label = '';
  return {
    name: 'street', W: 16, H: 9, r: 0.6, spawn: [0.75, 0.2],
    chains: [t.pts, [[0.05, -3], [0.05, 2.0]]],
    pits: t.pits,
    awnings: [{ a: [0.05, 1.9], b: [2.7, 3.05], rest: 0.85 }],
    puddle: { x0: d.x0 + 0.25, x1: d.x1 - 0.25, yMin: 1.5, yMax: d.y + 0.2, y: d.y },
    cat: { x0: 6.5, x1: 7.7, yMin: 3.0, yMax: 5.0, home: [6.75, 3.31], exit: [-2.5, 3.6] }, // home = top of the painted bench
    crate10: { x: 12.15, w: 1.8, shelfY: 3.08, drum: [11.1, 2.74] }, // painted shelf and winch drum (art/raw/s1_street_v2.webp)
  };
}

export const STREET3 = { land: land() };
STREET3.port = STREET3.land; // one world; portrait is a zoomed, following camera
