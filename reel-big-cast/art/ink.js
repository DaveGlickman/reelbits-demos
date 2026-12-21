// REEL BIG CAST ink pen: turns paths into hand-inked SVG (variable-width brush outlines, off-register flat fills, hatched shadow).
export const INK = '#1a2027';
const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const noise = (s, x) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return (hash(s * 57 + i) * (1 - u) + hash(s * 57 + i + 1) * u) * 2 - 1; };
// "M x y C ... L ... Z" (absolute only) -> { pts, closed }
export function sample(d, steps = 14) {
  const t = d.match(/[MCLZ]|-?\d+(\.\d+)?/g); const pts = []; let i = 0, cmd = '', cur = [0, 0], closed = false;
  const num = () => +t[i++];
  while (i < t.length) {
    if (/[MCLZ]/.test(t[i])) cmd = t[i++];
    if (cmd === 'Z') { closed = true; continue; }
    if (cmd === 'M') { cur = [num(), num()]; pts.push(cur); cmd = 'L'; }
    else if (cmd === 'L') { const e = [num(), num()]; for (let k = 1; k <= 6; k++) pts.push([cur[0] + (e[0] - cur[0]) * k / 6, cur[1] + (e[1] - cur[1]) * k / 6]); cur = e; }
    else { const a = [num(), num()], b = [num(), num()], e = [num(), num()];
      for (let k = 1; k <= steps; k++) { const u = k / steps, v = 1 - u; pts.push([0, 1].map((j) => v * v * v * cur[j] + 3 * v * v * u * a[j] + 3 * v * u * u * b[j] + u * u * u * e[j])); }
      cur = e; }
  }
  if (closed && Math.hypot(pts[0][0] - cur[0], pts[0][1] - cur[1]) < 0.5) pts.pop();
  return { pts, closed };
}
const P = (a) => a.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(2)} ${p[1].toFixed(2)}`).join('');
export const poly = (pts) => P(pts) + 'Z';
// brush outline: a filled shape whose width swells and thins like a pen under changing pressure
export function brush(pts, closed, w, seed, colour = INK) {
  const n = pts.length; if (n < 2) return '';
  const L = [], R = [];
  for (let i = 0; i < n; i++) {
    const a = pts[closed ? (i - 1 + n) % n : Math.max(0, i - 1)], b = pts[closed ? (i + 1) % n : Math.min(n - 1, i + 1)];
    let tx = b[0] - a[0], ty = b[1] - a[1]; const m = Math.hypot(tx, ty) || 1; tx /= m; ty /= m;
    const s = i / n, x = i * 0.11;
    let wd = w * (1 + 0.34 * noise(seed, x * 1.3) + (closed ? 0.28 * Math.sin((s + hash(seed)) * Math.PI * 2) : 0));
    if (!closed) wd *= 0.35 + 0.65 * Math.pow(Math.sin(Math.PI * (0.08 + 0.84 * i / (n - 1))), 0.6);
    const j = 0.35 * noise(seed + 9, x);
    const nx = -ty, ny = tx, cx = pts[i][0] + nx * j, cy = pts[i][1] + ny * j;
    L.push([cx + nx * wd / 2, cy + ny * wd / 2]); R.push([cx - nx * wd / 2, cy - ny * wd / 2]);
  }
  const cap = (p, r) => `<circle cx="${p[0].toFixed(2)}" cy="${p[1].toFixed(2)}" r="${r.toFixed(2)}" fill="${colour}"/>`;
  if (closed) return `<path fill="${colour}" fill-rule="evenodd" d="${poly(L)}${poly(R)}"/>`;
  return `<path fill="${colour}" d="${poly([...L, ...R.reverse()])}"/>` + cap(pts[0], w * 0.2) + cap(pts[n - 1], w * 0.2);
}
export const line = (d, w, seed, colour) => { const s = sample(d); return brush(s.pts, s.closed, w, seed, colour); };
export const dot = (x, y, r, fill = INK) => `<circle cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r="${r.toFixed(2)}" fill="${fill}"/>`;
// a solid shape: off-register flat fill, shadow crescent with pen hatching, inked outline. warp(x,y) deforms the drawing itself.
let uid = 0;
export function shape(d, c, o = {}) {
  const { warp = (x, y) => [x, y], w = 3.6, seed = 1, hatch = true, shadow = [-5.5, -5.5], id = 'k' + (uid++) } = o;
  const s = sample(d); const pts = s.pts.map((p) => warp(p[0], p[1]));
  const reg = pts.map((p) => [p[0] + 0.9, p[1] + 0.7]);
  let out = `<clipPath id="${id}"><path d="${poly(reg)}"/></clipPath><path d="${poly(reg)}" fill="${c.shade}"/>` +
    `<g clip-path="url(#${id})"><path d="${poly(reg.map((p) => [p[0] + shadow[0], p[1] + shadow[1]]))}" fill="${c.fill}"/>`;
  if (hatch) {
    const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]); const x1 = Math.max(...xs), y1 = Math.max(...ys), x0 = Math.min(...xs), y0 = Math.min(...ys);
    for (let k = 0; k < 7; k++) { const cx = x1 - (x1 - x0) * 0.1 - k * (x1 - x0) * 0.055, cy = y0 + (y1 - y0) * (0.52 + k * 0.07);
      out += brush(sample(`M ${cx - 3} ${cy + 3.6} L ${cx + 3} ${cy - 2.6}`).pts, false, 1.5, seed + k * 3); }
  }
  return out + '</g>' + brush(pts, true, w, seed);
}
export const move = (dx, dy) => (x, y) => [x + dx, y + dy];
export const about = (cx, cy, sx, sy, rot = 0) => (x, y) => { const a = (x - cx) * sx, b = (y - cy) * sy, c = Math.cos(rot), s = Math.sin(rot); return [cx + a * c - b * s, cy + a * s + b * c]; };
export const chain = (...f) => (x, y) => f.reduce((p, g) => g(p[0], p[1]), [x, y]);
export const jitterPath = (d, warp) => { const s = sample(d); return poly(s.pts.map((p) => warp(p[0], p[1]))); };
export const warpLine = (d, w, seed, warp, colour) => { const s = sample(d); return brush(s.pts.map((p) => warp(p[0], p[1])), s.closed, w, seed, colour); };
export const hook = (d, seed, warp = (x, y) => [x, y]) => warpLine(d, 7.4, seed, warp) + warpLine(d, 2.6, seed + 4, warp, '#e4e9ee');
