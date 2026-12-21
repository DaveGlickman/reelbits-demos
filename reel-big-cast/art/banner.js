// win tiers: a hanging plank sign drops in on its ropes and a fish leaps over it. 14 drawn frames. Box 400 x 300.
import { INK, shape, warpLine, line, dot, about, chain, move } from './ink.js';
import { fishBody } from './fish.js';
export const TIERS = [
  { id: 'keeper', name: 'KEEPER', at: 10, fish: 'perch', fill: '#e2ad3c', scale: 0.8 },
  { id: 'trophy', name: 'TROPHY', at: 50, fish: 'bass', fill: '#f3e7cf', scale: 1 },
  { id: 'lunker', name: 'LUNKER', at: 200, fish: 'pike', fill: '#8fd4c6', scale: 1.2 },
  { id: 'record', name: 'LAKE RECORD', at: 1000, fish: 'whiskers', fill: '#f2c14e', scale: 1.35 },
];
export const BANNER_FRAMES = 14;
const rr = (x, y, w, h, r) => `M ${x + r} ${y} L ${x + w - r} ${y} C ${x + w} ${y} ${x + w} ${y} ${x + w} ${y + r} L ${x + w} ${y + h - r} C ${x + w} ${y + h} ${x + w} ${y + h} ${x + w - r} ${y + h} L ${x + r} ${y + h} C ${x} ${y + h} ${x} ${y + h} ${x} ${y + h - r} L ${x} ${y + r} C ${x} ${y} ${x} ${y} ${x + r} ${y} Z`;
let bid = 0;
export function banner(tier, k = 13, w = 400, amount = '') {
  const T = TIERS[tier], seed = 100 + (k >> 1);
  const drop = [-190, -90, -20, 16, -8, 6, -3, 1, 0, 0, 0, 0, 0, 0][k], tilt = [0, 0, -.02, .05, -.045, .035, -.025, .016, -.01, .006, -.004, .002, 0, 0][k];
  const sq = [0, -.06, -.08, .14, -.07, .04, 0, 0, 0, 0, 0, 0, 0, 0][k];
  const S = chain(about(200, 190, 1 + sq * 0.6, 1 - sq), about(200, 40, 1, 1, tilt), move(0, drop));
  let o = warpLine('M 84 -20 C 80 50 74 90 70 136', 6, seed, S, '#b98f55') + warpLine('M 316 -20 C 320 50 326 90 330 136', 6, seed + 1, S, '#b98f55');
  o += shape(rr(34, 130, 332, 62, 12), { fill: '#8a6342', shade: '#5b3f28' }, { warp: S, seed, w: 5, shadow: [-8, -8] });
  o += shape(rr(46, 190, 308, 54, 12), { fill: '#7a563a', shade: '#4e3622' }, { warp: S, seed: seed + 2, w: 5, shadow: [-8, -8] });
  for (const d of ['M 48 146 C 90 142 130 150 160 146', 'M 250 178 C 290 182 320 174 350 178', 'M 60 228 C 90 232 120 226 140 230', 'M 270 204 L 340 202']) o += warpLine(d, 2.4, seed + 3, S, '#3f2c1d');
  for (const [x, y] of [[50, 146], [350, 146], [62, 228], [338, 228]]) { const q = S(x, y); o += dot(q[0], q[1], 6) + dot(q[0] - 1, q[1] - 1, 3.6, '#c99a48'); }
  // the fish leaps up from behind the sign
  const j = k < 3 ? -1 : Math.min(11, k - 3);
  if (j >= 0) { const settle = [3, 4, 5, 6, 6, 6, 6, 5, 5, 6, 6, 6][j]; const fk = k < 9 ? j : settle; const s = T.scale;
    o += `<g transform="translate(${200 - 100 * s} ${70 - 60 * s - [-40, -10, 6, 8, 2, -2, 0, 0, 0, 0, 0][k - 3]}) scale(${s})">${fishBody(T.fish, 'jump', fk)}</g>`; }
  const fs = T.name.length > 8 ? 44 : 58, c = S(200, 180);
  const txt = (s, y, size, fill) => `<text x="${c[0]}" y="${c[1] + y}" text-anchor="middle" font-family="LureInk" font-size="${size}" fill="${fill}" stroke="${INK}" stroke-width="${size * 0.17}" stroke-linejoin="round" paint-order="stroke" transform="rotate(${tilt * 57} ${c[0]} ${c[1]})">${s}</text>`;
  if (k >= 2) o += txt(T.name, 0, fs, T.fill) + txt(amount, 52, 40, '#f3e7cf');
  if (k >= 4 && k < 12) for (let i = 0; i < 9; i++) { const a = -Math.PI * (i / 8), t = (k - 4) / 8, r = 90 + t * 110, x = 200 + Math.cos(a) * r * 1.5, y = 170 + Math.sin(a) * r + t * t * 60, s = 9 * (1 - t); o += line(`M ${x} ${y} L ${x - Math.cos(a) * s * 2.2} ${y - Math.sin(a) * s * 2.2 + t * 12}`, s + 2.5, 120 + i) + line(`M ${x} ${y} L ${x - Math.cos(a) * s * 2.2} ${y - Math.sin(a) * s * 2.2 + t * 12}`, s * 0.7, 120 + i, '#dcebef'); }
  const tag = `n${bid++}_`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300" width="${w}" height="${w * 0.75}" overflow="visible">${o.replace(/id="k/g, `id="${tag}k`).replace(/url\(#k/g, `url(#${tag}k`)}</svg>`;
}
