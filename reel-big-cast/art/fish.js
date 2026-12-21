// fish for the fish fight: five species, drawn pose by pose (swim 8, jump 12). Box 200 x 120, facing left.
import { shape, warpLine, line, dot, about, chain, move } from './ink.js';
export const FISH_ANIMS = { rest: 1, swim: 8, jump: 12 };
export const FISH = {
  perch: { name: 'PERCH', back: '#c9a63a', shade: '#8d7120', belly: '#f1e3b0', fin: '#d96a33', len: 0.66, deep: 1.15 },
  trout: { name: 'TROUT', back: '#8fa79a', shade: '#5c7468', belly: '#eadfd2', fin: '#c98a7d', len: 0.8, deep: 0.92 },
  bass: { name: 'BASS', back: '#6f8f3e', shade: '#465f22', belly: '#e3e3b4', fin: '#55752c', len: 0.88, deep: 1.18 },
  pike: { name: 'PIKE', back: '#3f7a5c', shade: '#27533d', belly: '#d9dfb6', fin: '#b5722f', len: 1, deep: 0.72 },
  whiskers: { name: 'OLD WHISKERS', back: '#6d5a4a', shade: '#453628', belly: '#d8c6a8', fin: '#4f3e30', len: 1.02, deep: 1.34 },
};
const TAU = Math.PI * 2;
export function fishBody(id, anim = 'rest', k = 0) {
  const f = FISH[id], n = FISH_ANIMS[anim], u = n > 1 ? k / (n - 1) : 0, ph = k / n * TAU;
  const amp = anim === 'swim' ? 9 : anim === 'jump' ? 15 : 0;
  const bend = anim === 'jump' ? Math.sin(u * Math.PI * 3) : Math.sin(ph);
  const seed = 70 + (k >> 1), d = f.deep;
  const size = (x, y) => [100 + (x - 100) * f.len, 60 + (y - 60) * f.len];
  const wag = (x, y) => { const t = Math.max(0, (x - 60) / 120); return [x, y + bend * amp * t * t + (anim === 'jump' ? Math.sin(u * Math.PI) * 14 * ((x - 100) / 90) ** 2 : 0)]; };
  const deep = (x, y) => [x, 60 + (y - 60) * d];
  let fly = (x, y) => [x, y];
  if (anim === 'jump') fly = chain(about(100, 60, 1, 1, 0.75 - u * 1.5), move(0, -Math.sin(u * Math.PI) * 34 + 8));
  const W = chain(deep, wag, size, fly), F = chain(wag, size, fly);
  const B = { fill: f.back, shade: f.shade }, Y = { fill: f.belly, shade: f.belly }, N = { fill: f.fin, shade: f.shade };
  const fin = (p, s) => shape(p, N, { warp: W, seed: seed + s, hatch: false, w: 3, shadow: [-4, -3] });
  let o = fin('M 150 58 C 168 48 178 34 192 30 C 186 48 184 60 192 92 C 178 84 166 72 150 66 Z', 1);
  o += fin(id === 'pike' ? 'M 126 42 C 136 26 148 26 154 34 L 150 54 Z' : id === 'whiskers' ? 'M 76 34 C 80 8 96 10 102 36 Z' : 'M 70 36 C 80 10 92 22 98 14 C 106 24 114 18 120 26 C 126 30 130 36 132 44 Z', 2);
  o += fin(id === 'pike' ? 'M 128 76 C 136 94 148 94 156 86 L 150 66 Z' : 'M 112 82 C 116 100 130 102 140 94 L 136 74 Z', 3);
  o += shape('M 12 62 C 18 44 46 30 82 30 C 116 30 140 46 158 56 L 158 68 C 140 76 116 92 82 92 C 48 92 24 80 12 62 Z', B, { warp: W, seed, w: 4 });
  o += shape('M 14 65 C 40 70 60 66 90 74 C 116 80 138 72 156 67 C 138 76 116 92 82 92 C 48 92 24 80 14 65 Z', Y, { warp: W, seed: seed + 4, hatch: false, w: 2.6 });
  if (id === 'perch') [66, 86, 106, 126].forEach((x, i) => { o += warpLine(`M ${x} ${33 + i * 2} C ${x + 6} 46 ${x + 4} 58 ${x - 1} 70`, 7, seed + i, W, f.shade); });
  if (id === 'trout') { o += warpLine('M 56 58 C 84 52 116 58 148 62', 5, seed, W, f.fin); [[70, 40], [86, 46], [102, 39], [116, 50], [130, 48], [94, 53], [140, 60]].forEach(([x, y]) => { const q = W(x, y); o += dot(q[0], q[1], 2.1); }); }
  if (id === 'bass') o += warpLine('M 54 56 L 66 52 L 76 58 L 90 52 L 102 58 L 116 54 L 128 60 L 144 58', 5.5, seed, W, f.shade);
  if (id === 'pike') [[64, 46], [78, 56], [86, 40], [100, 52], [112, 44], [122, 62], [136, 56], [72, 66], [104, 66]].forEach(([x, y], i) => { o += warpLine(`M ${x - 4} ${y + 1} L ${x + 4} ${y - 1}`, 5, seed + i, W, f.belly); });
  if (id === 'whiskers') [[78, 44], [112, 52], [134, 58], [96, 40]].forEach(([x, y]) => { const q = W(x, y); o += dot(q[0], q[1], 3.2, f.shade); });
  o += warpLine('M 52 38 C 62 50 62 70 50 84', 3, seed + 5, W);                                    // gill
  o += shape('M 60 66 C 72 62 84 68 88 80 C 76 82 64 78 60 66 Z', N, { warp: W, seed: seed + 6, hatch: false, w: 2.8 });
  const gape = anim === 'jump' ? Math.sin(u * Math.PI) * 9 : anim === 'swim' ? Math.max(0, Math.sin(ph)) * 2 : 0;
  if (gape > 2) o += shape(`M 12 62 C 24 ${58 - gape * 0.4} 36 62 40 68 C 30 ${70 + gape} 18 ${68 + gape} 12 62 Z`, { fill: '#4a1c20', shade: '#4a1c20' }, { warp: W, seed: seed + 7, hatch: false, w: 3 });
  else o += warpLine(id === 'bass' ? 'M 12 62 C 26 68 38 66 44 60' : 'M 13 63 C 22 68 30 68 38 65', 3, seed + 7, W);
  const e = W(34, 52), r = 7.4 * f.len;
  o += shape(`M ${e[0] - r} ${e[1]} C ${e[0] - r} ${e[1] - r * 1.33} ${e[0] + r} ${e[1] - r * 1.33} ${e[0] + r} ${e[1]} C ${e[0] + r} ${e[1] + r * 1.33} ${e[0] - r} ${e[1] + r * 1.33} ${e[0] - r} ${e[1]} Z`, { fill: '#fdfaf0', shade: '#fdfaf0' }, { w: 2.6, seed, hatch: false }) + dot(e[0] - 1, e[1] + 0.5, r * 0.45);
  if (id === 'whiskers') ['M 18 58 C 4 50 2 66 8 76', 'M 22 70 C 16 86 26 96 20 104', 'M 36 76 C 38 90 48 92 46 104', 'M 26 52 C 18 36 8 36 4 40'].forEach((p, i) => { o += warpLine(p, 4.6, seed + i, chain((x, y) => [x + Math.sin(ph + y * 0.08) * 3, y], F)); });
  return o;
}
let fid = 0;
export function fish(id, anim = 'rest', k = 0, w = 200) {
  const tag = `s${fid++}_`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 120" width="${w}" height="${w * 0.6}" overflow="visible">${fishBody(id, anim, k).replace(/id="k/g, `id="${tag}k`).replace(/url\(#k/g, `url(#${tag}k`)}</svg>`;
}
export const FISH_IDS = Object.keys(FISH);
