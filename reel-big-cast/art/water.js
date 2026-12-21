// living water: bobber (idle 8 / bite 10), splash 10, loon (flap 8), reeds (sway 8), mist banks. All redrawn per frame.
import { INK, shape, warpLine, line, dot, about, chain, move, sample, brush, poly } from './ink.js';
export const WATER = { bobIdle: 8, bobBite: 10, splash: 10, loon: 8, reeds: 8 };
const TAU = Math.PI * 2;
const ell = (cx, cy, rx, ry) => `M ${cx - rx} ${cy} C ${cx - rx} ${cy - ry * 1.33} ${cx + rx} ${cy - ry * 1.33} ${cx + rx} ${cy} C ${cx + rx} ${cy + ry * 1.33} ${cx - rx} ${cy + ry * 1.33} ${cx - rx} ${cy} Z`;
const arc = (cx, cy, rx, ry, a0, a1, w, seed, col) => brush(Array.from({ length: 16 }, (_, i) => { const a = a0 + (a1 - a0) * i / 15; return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]; }), false, w, seed, col);
const rings = (cx, cy, t, seed) => [0, 0.5].map((o, i) => { const q = (t + o) % 1, rx = 14 + q * 34, w = 3.4 * (1 - q) + 0.5; return arc(cx, cy, rx, rx * 0.3, 0.25, Math.PI - 0.25, w, seed + i) + arc(cx, cy, rx, rx * 0.3, Math.PI + 0.5, TAU - 0.5, w * 0.7, seed + i + 2); }).join('');
// droplets are drawn teardrops pointing back along their own path, not round dots
const drops = (cx, cy, t, n, reach, seed) => Array.from({ length: n }, (_, i) => { const h = (i * 0.618 + 0.2) % 1, a = -Math.PI * (0.12 + 0.76 * i / (n - 1)), r = reach * (0.5 + h * 0.6);
  const x = cx + Math.cos(a) * r * t, y = cy + Math.sin(a) * r * 1.6 * t + reach * 1.5 * t * t, vx = Math.cos(a) * r, vy = Math.sin(a) * r * 1.6 + reach * 3 * t, m = Math.hypot(vx, vy) || 1, s = (2.4 + h * 2.4) * (1 - t * 0.55);
  const q = (along, side) => [x + (vx * along - vy * side) / m, y + (vy * along + vx * side) / m];
  const pts = sample('M 1 0 C 1 0.8 0 1 -0.6 0.7 C -1.6 0.3 -2.6 0.1 -3.2 0 C -2.6 -0.1 -1.6 -0.3 -0.6 -0.7 C 0 -1 1 -0.8 1 0 Z', 7).pts.map(([u, v]) => q(u * s, v * s));
  return `<path d="${poly(pts)}" fill="#dcebef"/>` + brush(pts, true, 1.5, seed + i); }).join('');
function float(cx, cy, tilt, sink, seed) {
  const R = about(cx, cy, 1, 1, tilt);
  const W = (x, y) => R(x, y + sink);
  const clip = `<clipPath id="kb${seed}${sink | 0}"><rect x="0" y="0" width="100" height="${cy + 8}"/></clipPath>`;
  let o = warpLine(`M ${cx} ${cy - 22} L ${cx} ${cy - 34}`, 3.4, seed, W);
  o += shape(ell(cx, cy - 4, 13, 17), { fill: '#f3e7cf', shade: '#bfae8b' }, { warp: W, seed, shadow: [-4, -4] });
  o += shape(`M ${cx - 13} ${cy - 5} C ${cx - 13} ${cy - 28} ${cx + 13} ${cy - 28} ${cx + 13} ${cy - 5} C ${cx + 4} ${cy - 1} ${cx - 4} ${cy - 1} ${cx - 13} ${cy - 5} Z`, { fill: '#d9463d', shade: '#96262a' }, { warp: W, seed: seed + 1, hatch: false, shadow: [-4, -3] });
  return clip + `<g clip-path="url(#kb${seed}${sink | 0})">${o}</g>` + arc(cx, cy + 8, 17, 4, 0.15, Math.PI - 0.15, 3, seed + 3);
}
const draw = {
  bobIdle: (k) => rings(50, 66, k / 8, 5) + float(50, 58 + Math.sin(k / 8 * TAU) * 2.4, Math.sin(k / 8 * TAU + 1) * 0.14, 0, 90 + (k >> 1)),
  bobBite: (k) => { const sink = [2, -5, 12, 26, 34, 20, -8, 6, -2, 0][k]; return rings(50, 66, k / 10, 8) + float(50, 58, [0, .1, -.3, .35, -.2, .25, -.15, .08, -.03, 0][k], sink, 95 + (k >> 1)) + (k >= 2 && k < 8 ? drops(50, 62, (k - 1) / 7, 7, 30, k) : ''); },
  splash: (k) => { const t = k / 9, h = Math.sin(Math.min(1, t * 1.5) * Math.PI) * 30; let o = rings(50, 74, t * 0.9, 12);
    if (h > 3) o += shape(`M 24 74 C 30 ${70 - h} 36 ${66 - h} 38 ${62 - h} C 42 ${70 - h * 0.6} 46 ${68 - h * 0.6} 50 ${56 - h} C 55 ${68 - h * 0.6} 59 ${70 - h * 0.6} 63 ${60 - h} C 66 ${68 - h} 72 ${70 - h} 76 74 C 62 80 38 80 24 74 Z`, { fill: '#dcebef', shade: '#a9c3cc' }, { seed: 20 + k, hatch: false, w: 3.2 });
    return o + (k ? drops(50, 60, t, 9, 46, k) : ''); },
  loon: (k) => { const f = Math.sin(k / 8 * TAU), y = 50 - f * 3, B = { fill: '#2f3a44', shade: '#1d252d' };
    const wing = (s, seed) => shape(`M 44 ${y} C ${54} ${y - 26 * f * s - 4} 66 ${y - 36 * f * s} 82 ${y - 32 * f * s} C 70 ${y - 18 * f * s + 4} 66 ${y + 4} 60 ${y + 5} Z`, B, { seed, hatch: false, w: 2.8 });
    return wing(0.8, 30) + shape(`M 6 ${y - 7} C 14 ${y - 10} 20 ${y - 10} 26 ${y - 5} C 40 ${y - 9} 66 ${y - 6} 84 ${y} L 96 ${y - 1} L 88 ${y + 5} C 68 ${y + 12} 40 ${y + 11} 26 ${y + 3} C 18 ${y + 1} 12 ${y - 2} 6 ${y - 7} Z`, B, { seed: 31, w: 3 }) + warpLine(`M 34 ${y + 6} C 46 ${y + 10} 62 ${y + 10} 78 ${y + 4}`, 3.4, 32, (x, yy) => [x, yy], '#e8e4d8') + dot(17, y - 6, 1.7, '#d9463d') + wing(1, 33); },
  reeds: (k) => { const s = Math.sin(k / 8 * TAU); let o = '';
    [[18, 30, 1], [32, 14, .7], [46, 36, 1.2], [60, 22, .9], [74, 46, .6], [84, 34, 1.1]].forEach(([x, top, a], i) => { const tx = x + s * a * 5 + (i % 2 ? 4 : -4); o += shape(`M ${x - 4} 100 C ${x - 3} 70 ${x} ${top + 30} ${tx} ${top} C ${x + 3} ${top + 30} ${x + 4} 70 ${x + 4} 100 Z`, { fill: '#566b43', shade: '#37472b' }, { seed: 40 + i, hatch: false, w: 2.6 });
      if (i % 2 === 0) { const cx = x + 5 + s * a * 4; o += line(`M ${x + 4} 100 C ${x + 6} 70 ${cx} 60 ${cx} ${top + 8}`, 2.8, 50 + i) + shape(ell(cx, top + 18, 4.2, 11), { fill: '#7a5332', shade: '#52351d' }, { seed: 55 + i, hatch: false, w: 2.6 }); } });
    return o; },
};
let wid = 0;
export function water(id, k = 0, size = 100) {
  const tag = `w${wid++}_`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="${size}" height="${size}" overflow="visible">${draw[id](k).replace(/id="k/g, `id="${tag}k`).replace(/url\(#k/g, `url(#${tag}k`)}</svg>`;
}
