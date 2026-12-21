// angler: seated on the jetty, drawn frame by frame (breath 8, blink 4, check 12). Box 200 x 200, seat at y 150.
import { INK, shape, warpLine, line, dot, about, chain, move } from './ink.js';
export const ANGLER = { breath: 8, blink: 4, check: 12 };
const coat = { fill: '#5e6b4c', shade: '#3d4733' }, skin = { fill: '#d49a72', shade: '#a86f4e' }, hat = { fill: '#8a7350', shade: '#5f4e34' };
const jeans = { fill: '#4a5a6e', shade: '#303c4c' }, boot = { fill: '#4a3524', shade: '#2d2015' }, beard = { fill: '#c9c3b5', shade: '#958f82' };
export function angler(anim = 'breath', k = 0, size = 200) {
  const n = ANGLER[anim], cyc = k / n;
  const b = anim === 'breath' ? Math.sin(cyc * Math.PI * 2) : 0;                                   // chest rise
  const lift = anim === 'check' ? [0, -.3, .5, 1, 1, .85, 1.05, 1, .6, .25, -.08, 0][k] : 0;       // rod raise
  const lid = anim === 'blink' ? [1, .3, 0, .5][k] : 1;
  const seed = 40 + (k >> 1);
  const chest = (x, y) => { const d = Math.max(0, Math.min(1, (150 - y) / 70)); return [62 + (x - 62) * (1 + b * 0.028 * d), y - b * 2.2 * d]; };
  const head = chain((x, y) => chest(x, y), about(66, 82, 1, 1, lift * 0.09), move(lift * 2.2, -lift * 1.2));
  const rod = chain(about(98, 116, 1, 1, -lift * 0.17 + b * 0.008), move(0, -lift * 3 - b * 0.8));
  let o = '';
  // legs hang over the jetty edge
  o += shape('M 52 140 C 70 132 104 134 118 142 C 124 148 124 156 121 172 L 104 172 C 104 162 103 158 96 156 C 82 157 66 160 52 156 C 45 152 45 144 52 140 Z', jeans, { seed: 3 });
  o += shape('M 103 169 C 110 167 119 167 123 170 C 126 178 130 182 137 184 C 139 190 134 193 126 193 L 104 192 C 101 185 101 176 103 169 Z', boot, { seed: 4 });
  // coat body
  o += shape('M 34 148 C 32 118 40 90 58 84 C 72 80 86 86 92 100 C 98 114 96 132 94 148 C 76 154 52 154 34 148 Z', coat, { warp: chest, seed, shadow: [-7, -6] });
  o += warpLine('M 66 90 C 68 108 68 128 66 150', 2.6, seed + 1, chest) + warpLine('M 44 126 C 50 124 56 126 58 128 L 56 140', 2.2, seed + 2, chest);
  o += shape('M 50 88 C 56 80 76 80 84 90 C 76 96 66 100 62 96 C 58 94 52 92 50 88 Z', { fill: '#b14a3a', shade: '#7d3027' }, { warp: chest, seed: seed + 3, hatch: false, w: 2.8 });
  // head: nose, beard, eye, hat
  o += shape('M 53 62 C 54 50 80 48 83 62 C 85 66 90 69 91 72 C 89 75 85 74 83 75 C 83 86 74 90 66 89 C 57 87 52 76 53 62 Z', skin, { warp: head, seed: seed + 4 });
  o += shape('M 55 70 C 60 76 68 75 74 74 C 78 77 82 76 84 77 C 84 90 74 99 66 97 C 57 94 53 82 55 70 Z', beard, { warp: head, seed: seed + 5, w: 3 });
  o += warpLine('M 70 80 L 67 89', 1.6, seed, head) + warpLine('M 76 80 L 74 90', 1.6, seed + 1, head) + warpLine('M 63 80 L 61 87', 1.6, seed + 2, head);
  const e = head(76, 64);
  o += lid > 0.45 ? dot(e[0], e[1], 2.5 * Math.min(1, lid + 0.1)) : line(`M ${e[0] - 3} ${e[1]} L ${e[0] + 3} ${e[1] + 0.6}`, 2.2, seed);
  o += warpLine('M 70 58 C 74 55 79 56 82 59', 3, seed + 6, head);
  o += shape('M 50 57 C 48 40 56 34 68 34 C 80 34 86 42 84 55 C 74 53 62 54 50 57 Z', hat, { warp: head, seed: seed + 7 });
  o += shape('M 37 58 C 52 50 84 49 100 56 C 96 63 82 59 70 59 C 58 60 44 66 37 58 Z', hat, { warp: head, seed: seed + 8, hatch: false, w: 3.2 });
  o += warpLine('M 52 50 C 62 47 74 47 83 49', 4.6, seed + 9, head, '#3f3424');
  // rod behind the near hand, line to the water
  o += warpLine('M 80 124 C 116 104 150 74 194 36', 5.4, seed + 10, rod) + warpLine('M 80 124 C 116 104 150 74 194 36', 1.8, seed + 11, rod, '#b98f55');
  const tip = rod(194, 36);
  o += line(`M ${tip[0]} ${tip[1]} C ${tip[0] + 3} ${tip[1] + 50} ${tip[0] + 1 + lift * 4} ${150 - lift * 14} 197 ${186 - lift * 30}`, 1.2, 7);
  const reel = rod(106, 110); o += shape(`M ${reel[0] - 6} ${reel[1] + 4} C ${reel[0] - 6} ${reel[1] - 4} ${reel[0] + 6} ${reel[1] - 4} ${reel[0] + 6} ${reel[1] + 4} C ${reel[0] + 6} ${reel[1] + 12} ${reel[0] - 6} ${reel[1] + 12} ${reel[0] - 6} ${reel[1] + 4} Z`, { fill: '#9aa6b0', shade: '#66717c' }, { seed: 12, hatch: false, w: 2.6 });
  // near arm and hand
  const arm = (x, y) => { const d = Math.max(0, Math.min(1, (x - 60) / 40)); const a = chest(x, y), r = rod(x, y); return [a[0] * (1 - d) + r[0] * d, a[1] * (1 - d) + r[1] * d]; };
  o += shape('M 52 96 C 62 92 70 102 74 112 C 82 116 90 110 96 106 L 104 118 C 94 128 80 134 68 130 C 56 122 50 106 52 96 Z', coat, { warp: arm, seed: seed + 13 });
  o += shape('M 96 107 C 102 102 110 106 111 112 C 112 119 104 123 100 120 C 96 117 93 112 96 107 Z', skin, { warp: rod, seed: seed + 14, w: 2.8 });
  o += warpLine('M 103 109 L 109 114', 1.6, seed, rod);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="${size}" height="${size}" overflow="visible">${o.replace(/id="k/g, `id="g${anim}${k}_`).replace(/url\(#k/g, `url(#g${anim}${k}_`)}</svg>`;
}
