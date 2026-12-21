// bet bar, painted once: a tackle-box lid with empty value windows. The game writes the values into the windows.
// layout(kind) gives every rectangle; bar(kind, state) draws the art. kind: 'port' 425x128, 'land' 190x104 (the 400x225 design size).
import { INK, shape, warpLine, line, dot, move, about, chain } from './ink.js';
import { textWidth } from './font/widths.js';
const fit = (s, size, room) => Math.min(size, size * room / textWidth(s, size));
export const LAYOUT = {
  // desktop: one row along the bottom. Balance / bet on the left, win in the middle, info / modes / CAST / turbo / auto on the right.
  wide: { w: 1024, h: 88, fs: 1.12, windows: { balance: [12, 14, 196, 68], win: [412, 14, 170, 68], bet: [216, 14, 188, 68] },
    buttons: { menu: [590, 14, 72, 68, 'INFO'], bonus: [666, 14, 84, 68, 'MODES'], cast: [756, 14, 116, 68, 'CAST'], turbo: [878, 14, 66, 68, 'TURBO'], auto: [950, 14, 66, 68, 'AUTO'] },
    minus: [222, 28, 30, 40], plus: [368, 28, 30, 40] },
  port: { w: 425, h: 128, fs: 1, windows: { balance: [12, 6, 130, 52], win: [150, 6, 106, 52], bet: [264, 6, 149, 52] },
    buttons: { menu: [12, 61, 66, 62, 'INFO'], bonus: [82, 61, 72, 62, 'MODES'], cast: [158, 61, 108, 62, 'CAST'], turbo: [270, 61, 68, 62, 'TURBO'], auto: [342, 61, 71, 62, 'AUTO'] },
    minus: [268, 16, 25, 32], plus: [384, 16, 25, 32] },
  land: { w: 190, h: 104, fs: 0.62, windows: { balance: [6, 4, 62, 32], win: [70, 4, 42, 32], bet: [114, 4, 70, 32] },
    buttons: { menu: [4, 38, 30, 56, 'INFO'], bonus: [36, 38, 34, 56, 'MODES'], cast: [72, 38, 50, 56, 'CAST'], turbo: [124, 38, 32, 56, 'TURBO'], auto: [158, 38, 28, 56, 'AUTO'] },
    minus: [116, 10, 12, 20], plus: [170, 10, 12, 20] },
};
const rr = (x, y, w, h, r) => `M ${x + r} ${y} L ${x + w - r} ${y} C ${x + w} ${y} ${x + w} ${y} ${x + w} ${y + r} L ${x + w} ${y + h - r} C ${x + w} ${y + h} ${x + w} ${y + h} ${x + w - r} ${y + h} L ${x + r} ${y + h} C ${x} ${y + h} ${x} ${y + h} ${x} ${y + h - r} L ${x} ${y + r} C ${x} ${y} ${x} ${y} ${x + r} ${y} Z`;
const ell = (cx, cy, rx, ry) => `M ${cx - rx} ${cy} C ${cx - rx} ${cy - ry * 1.33} ${cx + rx} ${cy - ry * 1.33} ${cx + rx} ${cy} C ${cx + rx} ${cy + ry * 1.33} ${cx - rx} ${cy + ry * 1.33} ${cx - rx} ${cy} Z`;
const txt = (x, y, s, size, fill, out = 0) => `<text x="${x}" y="${y}" text-anchor="middle" font-family="LureInk" font-size="${size}" fill="${fill}"${out ? ` stroke="${INK}" stroke-width="${out}" stroke-linejoin="round" paint-order="stroke"` : ''}>${s}</text>`;
// icons are drawn in a 24x24 box
const ICONS = {
  menu: (W) => warpLine('M 8 10 L 13 10 L 12 22', 4, 200, W, '#f3e7cf') + warpLine('M 8 22 L 17 22', 3.6, 201, W, '#f3e7cf') + (([x, y]) => dot(x, y, 2.4, '#f3e7cf'))(W(12, 3)),
  bonus: (W) => shape('M 2 12 C 6 4 14 4 18 10 L 23 5 L 22 12 L 23 19 L 18 14 C 14 20 6 20 2 12 Z', { fill: '#f3e7cf', shade: '#cbb98f' }, { warp: W, seed: 205, w: 2, hatch: false, shadow: [-2, -2] }) + (([x, y]) => dot(x, y, 1.6))(W(7, 11)),
  turbo: (W) => shape('M 14 1 L 4 14 L 11 14 L 9 23 L 20 9 L 13 9 Z', { fill: '#f3e7cf', shade: '#cbb98f' }, { warp: W, seed: 210, w: 2.2, hatch: false, shadow: [-2, -2] }),
  auto: (W) => warpLine('M 19 8 C 14 0 3 4 3 12 C 3 21 15 24 20 16', 3.6, 215, W, '#f3e7cf') + shape('M 14 10 L 23 2 L 23 12 Z', { fill: '#f3e7cf', shade: '#f3e7cf' }, { warp: W, seed: 216, w: 1.4, hatch: false }),
  cast: (W) => warpLine('M 3 20 C 6 6 14 3 21 5', 3, 220, W, '#24190e') + warpLine('M 21 5 L 21 15 C 21 21 14 21 14 16', 2.6, 221, W, '#24190e'),
};
const icon = (id, cx, cy, s) => ICONS[id](chain((x, y) => [cx + (x - 12) * s / 24, cy + (y - 12) * s / 24]));
function button(id, [x, y, w, h, label], state, f) {
  const down = state === 'down' ? 2.5 : 0, off = state === 'off', main = id === 'cast';
  const face = off ? { fill: '#6f665a', shade: '#544d44' } : main ? { fill: '#e2ad3c', shade: '#a9791d' } : { fill: '#56707a', shade: '#3a4e56' };
  let o = shape(rr(x, y + 3, w, h - 3, Math.min(14, h * 0.28)), { fill: '#1c2429', shade: '#1c2429' }, { seed: 230, w: 2.6, hatch: false });
  o += shape(rr(x, y + down, w, h - 5, Math.min(14, h * 0.28)), face, { seed: 231 + x % 7, w: main ? 3.6 : 2.8, hatch: false, shadow: [-4, -4] });
  const big = main ? Math.min(w * 0.26, h * 0.42) : Math.min(11 * f + 1, w / (label.length * 0.62)), ih = main ? h * 0.34 : Math.min(h * 0.46, w * 0.62);
  o += icon(id, x + w / 2, y + down + (h - 5) * (main ? 0.3 : 0.34), ih) + txt(x + w / 2, y + down + h - 5 - (main ? h * 0.16 : h * 0.09), label, big, main ? '#24190e' : '#f3e7cf');
  return o;
}
let gid = 0;
export function bar(kind, state = {}, values = null, scale = 1) {
  const L = LAYOUT[kind], f = L.fs; let o = '';
  o += shape(rr(1.5, 1.5, L.w - 3, L.h - 3, 14 * f + 2), { fill: '#6b4c31', shade: '#4a3421' }, { seed: 240, w: 4 * f + 1, shadow: [-6 * f, -6 * f], hatch: false });
  for (const [y, s] of [[L.h * 0.47, 1], [L.h * 0.93, 2]]) o += line(`M ${L.w * 0.05} ${y} C ${L.w * 0.3} ${y - 2} ${L.w * 0.6} ${y + 2} ${L.w * 0.95} ${y - 1}`, 1.6, 241 + s, '#3f2c1d');
  for (const [x, y] of [[9, 9], [L.w - 9, 9], [9, L.h - 9], [L.w - 9, L.h - 9]]) o += dot(x * 1, y * 1, 3.6 * f + 1) + dot(x - 0.5, y - 0.5, 2.2 * f + 0.5, '#c99a48');
  for (const [name, [x, y, w, h]] of Object.entries(L.windows)) {
    o += shape(rr(x, y, w, h, 8 * f + 1), { fill: '#241a12', shade: '#160f0a' }, { seed: 250 + w % 9, w: 2.8 * f + 0.6, hatch: false, shadow: [3, 3] });
    o += txt(x + w / 2, y + h * 0.36, name === 'bet' && state.play ? 'PLAY' : name.toUpperCase(), 9.5 * f + 0.8, '#c6b391');
    const room = name === 'bet' ? L.plus[0] - (L.minus[0] + L.minus[2]) - 2 : w - 6;   // the value shrinks to stay inside its window
    if (values) o += txt(x + w / 2, y + h * 0.86, values[name], fit(values[name], 18 * f + 0.5, room), name === 'win' ? '#f2c14e' : '#f3e7cf');
  }
  for (const [id, r] of [['minus', L.minus], ['plus', L.plus]]) { const [x, y, w, h] = r, cx = x + w / 2, cy = y + h / 2 + (state[id] === 'down' ? 1.5 : 0);
    o += shape(ell(cx, cy, w / 2, h / 2), state[id] === 'off' ? { fill: '#6f665a', shade: '#544d44' } : { fill: '#56707a', shade: '#3a4e56' }, { seed: 260 + x % 5, w: 2.2 * f + 0.5, hatch: false, shadow: [-2, -2] });
    o += line(`M ${cx - w * 0.24} ${cy} L ${cx + w * 0.24} ${cy}`, 3.2 * f + 0.6, 265, '#f3e7cf') + (id === 'plus' ? line(`M ${cx} ${cy - h * 0.24} L ${cx} ${cy + h * 0.24}`, 3.2 * f + 0.6, 266, '#f3e7cf') : ''); }
  for (const [id, r] of Object.entries(L.buttons)) o += button(id, r, state[id], f);
  const tag = `b${gid++}_`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${L.w} ${L.h}" width="${L.w * scale}" height="${L.h * scale}" overflow="visible" style="display:block">${o.replace(/id="k/g, `id="${tag}k`).replace(/url\(#k/g, `url(#${tag}k`)}</svg>`;
}
