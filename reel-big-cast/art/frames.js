// REEL BIG CAST lures as drawn animation frames. frame(id, anim, k) redraws the whole lure for that pose (geometry changes, ink re-lays),
// never a still that is moved or faded. anim: rest | idle (8) | win (12) | pop (10) | land (6). 100x100 box.
import { INK, shape, line, warpLine, hook, dot, about, chain, move, sample, poly, brush } from './ink.js';
export const ANIMS = { rest: 1, idle: 8, win: 12, pop: 10, land: 6 };
export const LURES = {
  spoon: { name: 'SPOON', fill: '#eab83a', shade: '#b07c18', light: '#fbefbd' },
  popper: { name: 'POPPER', fill: '#d9463d', shade: '#96262a', light: '#f6d9c4' },
  fly: { name: 'FEATHER FLY', fill: '#8a60c8', shade: '#55328f', light: '#dcc9f4' },
  jig: { name: 'JIG', fill: '#2f4fc4', shade: '#1c2c7c', light: '#9fb0ee' },
  spinner: { name: 'SPINNER', fill: '#22ad63', shade: '#10693c', light: '#c6f4d6' },
  crank: { name: 'CRANKBAIT', fill: '#b4c234', shade: '#737d14', light: '#eef3ac' },
};
LURES.bait = { name: 'LIVE BAIT (WILD)', fill: '#c9d2d8', shade: '#8694a1', light: '#f3e7cf' };
const TAU = Math.PI * 2;
const eye = (x, y, r, seed, open = 1) => open > 0.25
  ? shape(`M ${x - r} ${y} C ${x - r} ${y - r * 1.33 * open} ${x + r} ${y - r * 1.33 * open} ${x + r} ${y} C ${x + r} ${y + r * 1.33 * open} ${x - r} ${y + r * 1.33 * open} ${x - r} ${y} Z`, { fill: '#fdfaf0', shade: '#fdfaf0' }, { w: 2.4, seed, hatch: false }) + dot(x + 0.9, y + 0.5, r * 0.45) + dot(x + 0.2, y - 0.4, r * 0.15, '#fff')
  : line(`M ${x - r} ${y} C ${x - r / 2} ${y + 2} ${x + r / 2} ${y + 2} ${x + r} ${y}`, 2.6, seed);
const spark = (x, y, s, seed) => s <= 0 ? '' : line(`M ${x} ${y - s} L ${x} ${y + s}`, 2.4, seed, '#fffbe8') + line(`M ${x - s} ${y} L ${x + s} ${y}`, 2.4, seed + 1, '#fffbe8');
const bubble = (x, y, r, seed) => r <= 0.6 ? '' : dot(x, y, r, '#d8eef5') + line(`M ${x - r} ${y} C ${x - r} ${y - r * 1.3} ${x + r} ${y - r * 1.3} ${x + r} ${y} C ${x + r} ${y + r * 1.3} ${x - r} ${y + r * 1.3} ${x - r} ${y} Z`, 1.8, seed);

// pose: shared numbers for one frame
function pose(anim, k) {
  const n = ANIMS[anim], u = n > 1 ? k / (n - 1) : 0, cyc = k / n;
  const p = { anim, k, u, seed: 3 + (k >> 1), swing: 0, squash: 0, lift: 0 };
  if (anim === 'idle') { p.swing = Math.sin(cyc * TAU) * 0.55; p.lift = Math.sin(cyc * TAU) * 1.2; }
  if (anim === 'win') { p.lift = -Math.sin(Math.min(1, u * 1.25) * Math.PI) * 9; p.swing = Math.sin(u * TAU * 2) * (1 - u * 0.5); p.squash = k === 0 ? 0.18 : k === 1 ? -0.14 : k >= 10 ? (k === 10 ? 0.14 : 0.04) : 0; }
  if (anim === 'land') { p.squash = [-0.16, 0.24, 0.12, -0.07, 0.03, 0][k]; p.swing = [0, 0.8, -0.6, 0.35, -0.15, 0][k]; }
  return p;
}
const body = (p, extra = (x, y) => [x, y]) => chain(extra, about(50, 80, 1 + p.squash * 0.8, 1 - p.squash), move(0, p.lift));
const swingAt = (p, cx, cy, amt = 0.3) => chain(about(cx, cy, 1, 1, p.swing * amt), body(p));

const draw = {
  spoon(p, c) {
    const turn = p.anim === 'win' ? Math.cos(p.u * TAU * 1.5) : p.anim === 'idle' ? 1 - Math.abs(p.swing) * 0.22 : 1;
    const back = turn < 0, sx = Math.max(0.12, Math.abs(turn));
    const W = body(p, about(50, 45, sx, 1, p.swing * 0.08));
    const col = back ? { fill: '#c98f22', shade: '#8a5d10' } : c;
    let o = hook('M 50 76 L 50 86 C 50 97 65 96 63 86 L 67 80', p.seed, swingAt(p, 50, 76, 0.45));
    o += shape('M 50 5 C 68 8 79 30 74 51 C 70 67 61 75 50 76 C 38 77 28 65 26 47 C 25 27 34 7 50 5 Z', col, { warp: W, seed: p.seed });
    if (!back) o += warpLine('M 41 21 C 35 37 37 56 45 68', 6.4 * sx + 1, p.seed + 2, W, c.light) + warpLine('M 63 30 C 66 37 67 43 66 49', 2.6, p.seed + 5, W, c.light);
    else o += warpLine('M 50 24 C 49 40 49 54 50 66', 2.4, p.seed + 2, W) + warpLine('M 40 34 C 45 38 55 38 60 34', 1.8, p.seed + 3, W);
    const h = W(51, 16); o += dot(h[0], h[1], 4.2 * (0.4 + sx * 0.6));
    if (p.anim === 'win') o += spark(24, 20, [0, 0, 3, 8, 5, 0, 0, 0, 4, 9, 4, 0][p.k], p.seed) + spark(80, 56, [0, 0, 0, 0, 0, 4, 9, 5, 0, 0, 0, 0][p.k], p.seed);
    return o;
  },
  popper(p, c) {
    const gape = p.anim === 'win' ? [0, 5, 10, 12, 4, 0, 8, 11, 6, 2, 0, 0][p.k] : p.anim === 'idle' ? Math.max(0, p.swing) * 3 : 0;
    const W = body(p, about(52, 45, 1, 1, p.swing * 0.09 - gape * 0.008));
    const tail = (x, y) => W(x, y + p.swing * 7 * Math.max(0, (x - 82) / 16));
    let o = hook('M 52 64 L 52 77 C 52 90 67 89 66 79 L 70 73', p.seed, swingAt(p, 52, 64, 0.5));
    ['M 82 46 L 97 36', 'M 84 51 L 99 52', 'M 82 56 L 96 67'].forEach((d, i) => { o += warpLine(d, 6, p.seed + i, tail) + warpLine(d, 2, p.seed + i + 3, tail, c.light); });
    o += shape('M 21 33 C 22 22 41 17 61 23 C 79 29 87 43 84 53 C 70 63 44 67 28 60 C 22 54 20 43 21 33 Z', c, { warp: W, seed: p.seed });
    o += shape(`M 29 62 C 46 68 68 63 84 53 C 76 58 52 60 29 56 Z`, { fill: c.light, shade: c.light }, { warp: W, seed: p.seed + 1, hatch: false, w: 2.4 });
    if (gape > 1) o += shape(`M 21 ${36 - gape * 0.3} C ${30 + gape} 40 ${30 + gape} 52 26 ${58 + gape * 0.3} C 21 52 20 42 21 ${36 - gape * 0.3} Z`, { fill: '#3a1216', shade: '#3a1216' }, { warp: W, seed: p.seed, hatch: false, w: 2.8 });
    else o += warpLine('M 22 33 C 29 39 29 51 28 60', 3, p.seed + 7, W);
    const e = W(42, 35); o += eye(e[0], e[1], 5.6, p.seed, p.anim === 'idle' && p.k === 5 ? 0.1 : 1);
    if (p.anim === 'win') for (let i = 0; i < 4; i++) { const t = p.k - 2 - i * 2; if (t >= 0 && t < 6) o += bubble(16 - t * 1.5 + i * 2, 42 - t * 6 - i, 2.5 + t * 0.6 - (t > 4 ? 2 : 0), p.seed + i); }
    return o;
  },
  fly(p, c) {
    const open = p.anim === 'win' ? [-.3, .15, .45, -.1, .5, -.05, .45, -.1, .35, .1, -.05, 0][p.k] : p.swing * 0.16;
    const wing = (side) => body(p, about(50, 24, 1 + open * 0.25, 1, -side * open * 0.55));
    let o = hook('M 50 82 L 50 88 C 50 99 65 97 63 88 L 67 82', p.seed, swingAt(p, 50, 82, 0.4));
    o += shape('M 50 22 C 29 20 13 40 15 67 C 20 62 22 66 26 62 C 29 66 33 58 36 60 C 44 52 48 40 50 22 Z', c, { warp: wing(-1), seed: p.seed, shadow: [-3.5, -3.5] });
    o += shape('M 50 21 C 73 17 89 38 85 65 C 80 61 78 66 73 61 C 69 63 66 56 63 58 C 55 48 52 38 50 21 Z', c, { warp: wing(1), seed: p.seed + 1, shadow: [-3.5, -3.5] });
    ['M 46 28 C 36 34 27 46 22 58', 'M 40 33 L 41 41', 'M 32 40 L 35 49', 'M 26 49 L 30 55'].forEach((d, i) => { o += warpLine(d, 2, p.seed + i, wing(-1)); });
    ['M 54 27 C 65 33 74 45 79 57', 'M 61 32 L 59 40', 'M 69 39 L 65 48', 'M 75 48 L 70 54'].forEach((d, i) => { o += warpLine(d, 2, p.seed + i + 4, wing(1)); });
    const W = body(p);
    o += shape('M 50 12 C 43 32 43 56 50 74 C 57 56 57 32 50 12 Z', { fill: c.light, shade: c.fill }, { warp: W, seed: p.seed + 2, hatch: false, shadow: [-4, -2] });
    o += shape('M 43 68 C 47 66 53 66 57 68 L 55 83 C 52 85 48 85 45 83 Z', { fill: '#f1e3bd', shade: '#c9ae6e' }, { warp: W, seed: p.seed + 3, hatch: false, shadow: [-4, -1], w: 3 });
    o += warpLine('M 44 73 C 49 75 52 73 56 74', 2.2, p.seed, W) + warpLine('M 45 78 C 49 80 52 78 55 79', 2.2, p.seed + 1, W);
    if (p.anim === 'win' && p.k > 3) for (let i = 0; i < 3; i++) { const t = p.k - 3 - i; if (t > 0 && t < 7) { const x = 22 + i * 30 + Math.sin(t + i) * 5, y = 62 + t * 4.5; o += line(`M ${x} ${y} C ${x + 5} ${y + 2} ${x + 7} ${y + 6} ${x + 8} ${y + 9}`, 4.4, p.seed + i, c.light); } }
    return o;
  },
  jig(p, c) {
    const amp = p.anim === 'win' ? [0, 2, 6, 9, -9, 8, -7, 6, -4, 3, -1, 0][p.k] : p.swing * 4.5;
    const flare = p.anim === 'win' ? [0, -.1, .2, .3, .22, .16, .12, .1, .06, .03, 0, 0][p.k] : p.anim === 'land' ? p.squash : 0;
    const sway = (x, y) => { const d = Math.max(0, (y - 48) / 46); return body(p)(50 + (x - 50) * (1 + flare * d * 1.6) + Math.sin(d * 3 + x * 0.09 + p.u * TAU) * amp * d, y - flare * d * 8); };
    let o = hook('M 50 54 L 50 66 C 50 78 66 78 64 68 L 68 62', p.seed, swingAt(p, 50, 54, 0.3));
    o += shape('M 32 48 C 24 68 21 82 25 91 L 33 84 L 39 95 L 46 85 L 53 96 L 60 85 L 67 94 L 71 84 L 78 90 C 77 76 73 60 67 48 Z', { fill: c.light, shade: c.fill }, { warp: sway, seed: p.seed, shadow: [-5, -3] });
    ['M 42 57 C 40 68 39 78 41 86', 'M 52 57 C 53 70 52 80 54 89', 'M 61 56 C 64 68 65 76 64 84'].forEach((d, i) => { o += warpLine(d, 2.4, p.seed + i, sway); });
    const W = body(p, about(50, 35, 1, 1, p.swing * 0.12));
    o += shape('M 28 31 C 29 13 63 9 71 26 C 76 39 67 52 50 54 C 36 55 27 44 28 31 Z', c, { warp: W, seed: p.seed + 1 });
    o += warpLine('M 34 33 C 37 42 44 46 51 46', 3.4, p.seed, W, c.light) + warpLine('M 29 52 C 43 56 58 56 71 51', 4.6, p.seed + 2, W);
    const e = W(57, 29); o += eye(e[0], e[1], 6.4, p.seed, p.anim === 'idle' && p.k === 3 ? 0.1 : 1);
    return o;
  },
  spinner(p, c) {
    const a = p.anim === 'win' ? p.u * TAU * 3 : p.anim === 'idle' ? p.swing * 0.9 : 0;
    const sx = Math.cos(a), W = body(p, about(52, 40, 1, 1, p.swing * 0.07));
    const bladeW = body(p, chain((x, y) => [48 + (x - 48) * (Math.abs(sx) < 0.14 ? 0.14 : sx), y], about(52, 20, 1, 1, p.swing * 0.12)));
    let o = warpLine('M 53 6 L 52 72', 6.6, p.seed, W) + warpLine('M 53 6 L 52 72', 2.2, p.seed + 1, W, '#e4e9ee');
    const top = W(53, 6); o += line(`M ${top[0] - 4} ${top[1]} C ${top[0] - 4} ${top[1] - 6} ${top[0] + 4} ${top[1] - 6} ${top[0] + 4} ${top[1]} C ${top[0] + 4} ${top[1] + 5} ${top[0] - 4} ${top[1] + 5} ${top[0] - 4} ${top[1]} Z`, 3, p.seed);
    const hw = swingAt(p, 52, 72, 0.45);
    o += hook('M 52 72 L 52 80 C 46 92 36 91 34 83', p.seed, hw) + hook('M 52 80 C 58 93 68 90 69 82', p.seed + 1, hw) + hook('M 52 80 L 52 91', p.seed + 2, hw);
    const side = sx >= 0 ? c : { fill: '#cdd6de', shade: '#8794a3' };
    o += shape('M 50 14 C 16 10 6 44 24 58 C 42 68 56 42 50 14 Z', side, { warp: bladeW, seed: p.seed + 1 });
    if (sx > 0.3) o += warpLine('M 37 22 C 23 27 17 40 22 49', 4.2, p.seed, bladeW, c.light) + [[34, 44], [40, 34], [29, 36]].map(([x, y]) => { const q = bladeW(x, y); return dot(q[0], q[1], 1.9, c.shade); }).join('');
    for (const [y, rx, ry, col] of [[41, 7.5, 5.2, { fill: c.light, shade: c.fill }], [53, 10, 6.6, c], [65, 6.6, 4.8, { fill: c.light, shade: c.fill }]])
      o += shape(`M ${52 - rx} ${y} C ${52 - rx} ${y - ry * 1.33} ${52 + rx} ${y - ry * 1.33} ${52 + rx} ${y} C ${52 + rx} ${y + ry * 1.33} ${52 - rx} ${y + ry * 1.33} ${52 - rx} ${y} Z`, col, { warp: W, seed: p.seed + y, hatch: false, w: 3, shadow: [-3, -2.4] });
    if (p.anim === 'win') o += spark(20, 14, [0, 4, 8, 3, 0, 0, 5, 8, 3, 0, 0, 0][p.k], p.seed) + spark(80, 34, [0, 0, 0, 4, 8, 4, 0, 0, 5, 8, 3, 0][p.k], p.seed);
    return o;
  },
  crank(p, c) {
    const wig = p.anim === 'win' ? [0, -3, 7, -9, 10, -9, 8, -6, 4, -2, 1, 0][p.k] : p.swing * 3;
    const bend = (x, y) => [x, y + Math.sin((x - 20) / 68 * Math.PI * 1.4 + 0.3) * wig * ((x - 10) / 80)];
    const dive = p.anim === 'win' ? Math.sin(p.u * Math.PI) * -0.22 : p.swing * 0.04;
    const W = body(p, chain(bend, about(50, 45, 1, 1, dive)));
    let o = hook('M 44 63 L 43 74 C 43 85 57 84 55 75 L 59 70', p.seed, swingAt(p, 46, 64, 0.6)) + hook('M 72 58 L 73 69 C 74 80 87 79 85 70 L 89 65', p.seed + 2, chain(about(72, 58, 1, 1, p.swing * 0.6), W));
    o += shape('M 23 49 L 4 61 C 8 66 16 66 24 60 Z', { fill: c.light, shade: '#a9bb78' }, { warp: W, seed: p.seed + 3, hatch: false, w: 3 });
    o += shape('M 20 43 C 28 26 58 22 79 33 C 85 36 89 30 96 29 C 92 38 92 45 96 55 C 89 54 86 50 82 55 C 72 64 48 67 30 61 C 20 57 16 50 20 43 Z', c, { warp: W, seed: p.seed });
    o += warpLine('M 30 33 C 48 26 68 27 82 37', 7, p.seed + 1, W, c.shade);
    o += warpLine('M 40 37 C 46 44 45 52 41 58', 2.8, p.seed + 2, W);
    ['M 57 40 L 62 45', 'M 66 41 L 71 47', 'M 60 50 L 65 55', 'M 72 49 L 76 54', 'M 50 45 L 54 50'].forEach((d, i) => { o += warpLine(d, 3.2, p.seed + i, W, c.light); });
    const e = W(30, 43); o += eye(e[0], e[1], 5.6, p.seed, p.anim === 'idle' && p.k === 6 ? 0.1 : 1);
    if (p.anim === 'win') for (let i = 0; i < 3; i++) { const t = p.k - 2 - i * 2; if (t >= 0 && t < 5) o += bubble(8 - t + i, 46 - t * 7, 2 + t * 0.5, p.seed + i); }
    return o;
  },
  // the wild: a dented bait tin with a live worm that will not sit still
  bait(p, c) {
    const up = p.anim === 'win' ? [0, -.25, .5, 1, 1.15, .9, 1.05, 1, .7, .35, -.05, 0][p.k] : p.anim === 'land' ? -p.squash : 0;
    const wig = p.anim === 'win' ? Math.sin(p.u * TAU * 3) * 9 : p.anim === 'idle' ? Math.sin(p.k / 8 * TAU) * 5 : 4;
    const W = body(p);
    const wormW = body(p, (x, y) => { const d = Math.max(0, Math.min(1, (52 - y) / 40)); return [x + wig * d * d, y - up * 13 * d]; });
    const worm = 'M 42 56 C 42 38 36 34 40 22 C 44 10 62 8 68 18 C 72 27 62 33 57 28 C 53 24 49 27 52 34 C 57 44 56 48 56 56 Z';
    let o = warpLine('M 20 50 C 24 34 76 34 80 50', 3, p.seed, W);
    o += shape(worm, { fill: '#ef8f9a', shade: '#b4505f' }, { warp: wormW, seed: p.seed, hatch: false, shadow: [-4, -3] });
    ['M 42 46 C 46 48 50 48 55 46', 'M 40 37 C 44 38 47 37 50 35', 'M 40 27 C 43 29 46 28 49 26', 'M 49 14 L 50 20'].forEach((d, i) => { o += warpLine(d, 1.8, p.seed + i, wormW); });
    const e = wormW(61, 18); o += eye(e[0], e[1], 4.4, p.seed, p.anim === 'idle' && p.k === 4 ? 0.1 : 1);
    o += shape('M 17 52 C 30 62 70 62 83 52 L 79 90 C 68 99 32 99 21 90 Z', c, { warp: W, seed: p.seed + 1 });
    o += shape('M 19 62 C 34 71 66 71 81 62 L 80 80 C 66 89 34 89 20 80 Z', { fill: '#e2ad3c', shade: '#a9791d' }, { warp: W, seed: p.seed + 2, hatch: false, w: 2.6, shadow: [-6, -2] });
    o += warpLine('M 34 76 C 42 70 52 70 60 76 L 68 71 L 68 83 L 60 78 C 52 84 42 84 34 76 Z', 2.6, p.seed + 3, W);
    o += warpLine('M 17 52 C 30 43 70 43 83 52', 3.4, p.seed + 4, W) + warpLine('M 27 68 L 28 58', 2.6, p.seed + 5, W, c.light);
    if (p.anim === 'win') o += spark(16, 30, [0, 0, 4, 9, 5, 0, 0, 0, 4, 8, 3, 0][p.k], p.seed) + spark(86, 24, [0, 0, 0, 0, 4, 9, 5, 0, 0, 0, 0, 0][p.k], p.seed);
    return o;
  },
};

// POP: each lure breaks in its own way (cut pieces of its own drawing fly apart; k 0 = the hit, 9 = last wisps)
const POP = {
  spoon: { bits: (c) => [c.fill, c.light, c.shade], kind: 'flake', n: 9 },
  popper: { bits: (c) => [c.fill, '#d8eef5', c.light], kind: 'bubble', n: 11 },
  fly: { bits: (c) => [c.fill, c.light, c.shade], kind: 'feather', n: 9 },
  jig: { bits: (c) => [c.fill, c.light, c.light], kind: 'strand', n: 12 },
  spinner: { bits: (c) => [c.fill, c.light, '#e4e9ee'], kind: 'ring', n: 8 },
  crank: { bits: (c) => [c.fill, c.shade, c.light], kind: 'chip', n: 10 },
  bait: { bits: () => ['#6b4c31', '#4a3624', '#8a6342'], kind: 'chip', n: 11 },
};
function popFrame(id, k, c) {
  const P = POP[id], cols = P.bits(c), seed = 3 + k; let o = '';
  if (k === 0) return draw[id](pose('land', 1), c);
  if (k === 1) { // the hit: the lure drawn swollen with a star of pen strokes
    o = draw[id]({ ...pose('rest', 0), squash: -0.2, seed }, c);
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + 0.3; o += line(`M ${50 + Math.cos(a) * 36} ${50 + Math.sin(a) * 36} L ${50 + Math.cos(a) * 48} ${50 + Math.sin(a) * 48}`, 4, seed + i); }
    return o;
  }
  const t = (k - 2) / 7, fade = 1 - t * t * 0.7;
  if (id === 'bait') { // the tin tips and drops away, the worm springs out of it, soil crumbs scatter (crumbs drawn below)
    const tin = about(50, 72, 1 - t * 0.55, 1 - t * 0.55, t * 1.4), drop = move(t * 16, t * t * 34);
    const worm = chain(about(50, 40, 1 - t * 0.3, 1 - t * 0.3, -t * 4.2), move(-t * 22, -Math.sin(t * Math.PI * 0.85) * 38));
    o += shape('M 17 52 C 30 62 70 62 83 52 L 79 90 C 68 99 32 99 21 90 Z', c, { warp: chain(tin, drop), seed });
    o += shape('M 19 62 C 34 71 66 71 81 62 L 80 80 C 66 89 34 89 20 80 Z', { fill: '#e2ad3c', shade: '#a9791d' }, { warp: chain(tin, drop), seed: seed + 2, hatch: false, w: 2.6 });
    o += shape(`M 34 56 C 34 ${38 + t * 14} 62 ${24 - t * 8} 66 34 C 68 42 58 44 56 40 C 48 44 46 50 46 60 Z`, { fill: '#ef8f9a', shade: '#b4505f' }, { warp: worm, seed, hatch: false, shadow: [-4, -3] });
    const e = worm(60, 35); o += eye(e[0], e[1], 4.4, seed);
  }
  for (let i = 0; i < P.n; i++) {
    const h = (i * 0.618 + 0.13) % 1, a = i / P.n * TAU + h, r = 10 + (24 + h * 18) * (1 - Math.pow(1 - t, 2));
    const x = 50 + Math.cos(a) * r, y = 50 + Math.sin(a) * r + t * t * (P.kind === 'bubble' ? -26 : 24);
    const s = (13 + h * 9) * fade, rot = a + t * 5 * (h - 0.5), col = cols[i % 3];
    const q = (dx, dy) => [x + dx * Math.cos(rot) - dy * Math.sin(rot), y + dx * Math.sin(rot) + dy * Math.cos(rot)];
    const fillPoly = (pts, w = 2.4) => `<path d="${poly(pts)}" fill="${col}"/>` + brush(pts, true, w, seed + i);
    if (id === 'bait') o += fillPoly(Array.from({ length: 7 }, (_, m) => { const am = m / 7 * TAU, rr = s * (0.28 + 0.22 * ((h * 7 + m * 0.37) % 1)); return q(Math.cos(am) * rr, Math.sin(am) * rr); }), 1.8);
    else if (P.kind === 'bubble') o += i % 3 ? bubble(x, y, s * 0.6, seed + i) : fillPoly([q(-s * .5, 0), q(0, -s * .5), q(s * .6, .5), q(0, s * .4)]);
    else if (P.kind === 'feather') { const pts = sample('M 0 -10 C 6 -5 6 4 0 10 C -5 4 -5 -5 0 -10 Z', 6).pts.map(([a1, b1]) => q(a1 * s / 9, b1 * s / 9)); o += fillPoly(pts, 2) + brush([q(0, -s), q(0, s * 1.3)], false, 1.6, seed + i); }
    else if (P.kind === 'strand') o += brush(sample(`M 0 0 C 4 4 -4 8 1 13`, 8).pts.map(([a1, b1]) => q(a1 * s / 9, b1 * s / 9 - s / 2)), false, 6 * fade, seed + i) + brush(sample(`M 0 0 C 4 4 -4 8 1 13`, 8).pts.map(([a1, b1]) => q(a1 * s / 9, b1 * s / 9 - s / 2)), false, 2.6 * fade, seed + i, col);
    else if (P.kind === 'ring') o += i % 2 ? fillPoly(sample(`M -6 0 C -6 -8 6 -8 6 0 C 6 8 -6 8 -6 0 Z`, 6).pts.map(([a1, b1]) => q(a1 * s / 11, b1 * s / 11))) : brush([q(-s * .7, 0), q(s * .7, 0)], false, 4 * fade, seed + i) ;
    else if (P.kind === 'chip') o += fillPoly([q(-s * .7, -s * .3), q(s * .2, -s * .7), q(s * .8, s * .1), q(0, s * .6)]);
    else o += fillPoly([q(-s * .8, 0), q(-s * .1, -s * .6), q(s * .9, -s * .1), q(s * .1, s * .5)]);
  }
  if (k < 6) for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + 1, r0 = 12 + k * 5, r1 = r0 + 10 - k; o += line(`M ${50 + Math.cos(a) * r0} ${50 + Math.sin(a) * r0} L ${50 + Math.cos(a) * r1} ${50 + Math.sin(a) * r1}`, 3, seed + i); }
  return o;
}
let fid = 0;
export function frame(id, anim = 'rest', k = 0, size = 100) {
  const c = LURES[id]; const inner = anim === 'pop' ? popFrame(id, k, c) : draw[id](pose(anim, k), c);
  const tag = `f${fid++}_`; // clip ids unique per frame
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-4 -6 108 110" width="${size}" height="${size}" overflow="visible">${inner.replace(/id="k/g, `id="${tag}k`).replace(/url\(#k/g, `url(#${tag}k`)}</svg>`;
}
export const LURE_IDS = Object.keys(LURES).filter((i) => i !== 'bait');
export const ALL_IDS = [...LURE_IDS, 'bait'];
