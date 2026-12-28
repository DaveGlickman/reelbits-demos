
const TAU = Math.PI * 2, cl = (v) => Math.max(0, Math.min(1, v)), io = (t) => t * t * (3 - 2 * t), back = (t) => 1 + 2.2 * Math.pow(t - 1, 3) + 1.2 * Math.pow(t - 1, 2), damp = (t, f, d) => Math.sin(t * f) * Math.exp(-t * d);

export function winPose(v, t) {
  const o = { x: 0, y: 0, r: 0, s: 1, px: 0, py: 0 }, w = cl(t / 0.13), a = cl((t - 0.13) / 0.55), up = Math.sin(Math.PI * cl((t - 0.1) / 0.5)); o.s = 1 + 0.16 * io(w) - 0.10 * io(cl((t - 0.75) / 0.3));
  if (v === 0) { o.r = -0.4 * io(w) * (1 - a) + (TAU) * back(a) * (a > 0 ? 1 : 0); o.y = -0.10 * up; if (a >= 1) o.r = damp(t - 0.68, 9, 4) * 0.16; }
  else if (v === 1) { const q = cl((t - 0.13) / 0.50), b = Math.max(0, t - 0.63), hop = b > 0 && b < 0.20 ? Math.sin(Math.PI * b / 0.20) * 0.09 : 0; o.y = 0.06 * io(w) * (q > 0 ? 0 : 1) - 0.62 * Math.sin(Math.PI * q) - hop; o.r = t < 0.13 ? -0.35 * io(w) : -0.35 + (TAU + 0.35) * io(q) + (b > 0 ? damp(b, 30, 6.5) * 0.24 : 0); o.s = 1 + 0.34 * Math.sin(Math.PI * q); }   
  else if (v === 2) { o.y = -0.16 * up; o.r = damp(t, 13, 2.6) * 0.30; o.glint = cl((t - 0.18) / 0.42); }
  else if (v === 3) { const h = Math.sin(Math.PI * cl((t - 0.13) / 0.38)), h2 = Math.sin(Math.PI * cl((t - 0.51) / 0.22)); o.y = 0.05 * w * (t < 0.13 ? 1 : 0) - 0.26 * h - 0.07 * h2; o.r = Math.sin(TAU * cl((t - 0.13) / 0.6)) * 0.22; o.py = 0.4; }
  else if (v === 4) { o.r = TAU * io(cl((t - 0.05) / 0.7)); o.x = Math.sin(TAU * io(cl((t - 0.05) / 0.7))) * 0.10; o.y = -0.10 * up; }
  else if (v === 5) { o.wipe = 1; o.y0 = t < 0.10 ? 1 - 0.72 * io(t / 0.10) : 0.28 + 0.72 * io(cl((t - 0.10) / 0.34)); o.y = -0.05 * up; o.s += 0.08 * up; o.r = damp(Math.max(0, t - 0.5), 12, 5) * 0.12; }
  else if (v === 6) { const k = cl(t / 0.9); o.r = Math.sin(t * 34) * 0.16 * (1 - k) + TAU * io(cl((t - 0.38) / 0.42)); o.y = -0.18 * Math.sin(Math.PI * cl(t / 0.42)); o.x = 0.10 * Math.sin(TAU * k); }
  else if (v === 7) { o.px = -0.42; o.py = 0.34; const h = Math.sin(Math.PI * cl((t - 0.1) / 0.55)); o.r = -0.62 * h + damp(Math.max(0, t - 0.65), 22, 9) * 0.12; }
  else if (v === 8) { o.r = -0.24 * io(w) * (t < 0.13 ? 1 : 0) + (t >= 0.13 ? damp(t - 0.13, 38, 3.4) * 0.15 : 0); o.glint = cl((t - 0.13) / 0.3); o.y = -0.05 * up; }
  else if (v === 9) { o.py = 0.46; o.r = damp(t, 12.5, 1.9) * 0.42; o.y = 0; }
  return o;
}
export const WIN_LEN = 1.05;


export const LAYERED = new Set();
let I = null, M = null; export const setLayers = (img, meta) => { I = img; M = meta; for (const v of [0, 2, 3, 4, 5, 6, 7, 8, 9]) LAYERED.add(v); };
const lay = (c, n, hx, hy) => { const p = M[n]; c.drawImage(I, p[0], p[1], p[2], p[3], p[4] - hx, p[5] - hy, p[6], p[7]); };
const at = (c, x, y, r, s, f) => { c.save(); c.translate(x, y); if (r) c.rotate(r); if (s !== 1) c.scale(s, s); f(); c.restore(); };
const note = (c, N, x, y, q, s, i) => { if (!N || q <= 0 || q > 0.75) return; const u = q / 0.75, z = s * 0.27 * (u < 0.2 ? back(u / 0.2) : u > 0.75 ? (1 - u) / 0.25 : 1); if (z < 1) return; c.save(); c.translate(x + Math.sin(u * 7 + i * 2) * s * 0.07 + (i - 1.2) * s * 0.10 * u, y - u * s * 0.70); c.rotate(Math.sin(u * 8 + i) * 0.3); c.drawImage(N, -z * 0.45, -z / 2, z * 0.9, z); c.restore(); };   
const FAC = ['#eaf7ff', '#7fd0ff', '#2f8bf5', '#bfe9ff', '#1b56d8', '#ffffff', '#59b6ff', '#cfe0ff'];

export function drawLayered(c, v, t, s, cw, ch, still, small, P = {}, out = null) {
  out = out || [0, -1];
  const pop = 1 + 0.18 * io(cl(t / 0.14)) - 0.12 * io(cl((t - 0.85) / 0.25));
  if (v === 6) {   
    const open = io(cl((t - 0.12) / 0.16)), fly = cl((t - 0.24) / 0.94), h = cl(fly * 2.5), far = 0.45 * fly + 2.3 * fly * fly, x = out[0] * far * cw + Math.sin(TAU * fly) * 0.16 * cw, y = out[1] * far * ch - fly * 0.35 * ch, r = Math.atan2(out[0], -out[1] + 0.35) * h * 0.9 + Math.sin(TAU * 2 * fly) * 0.16 + (t < 0.14 ? Math.sin(t * 90) * 0.08 : 0);
    c.save(); c.translate(x, y); c.rotate(r); { const z = pop * (1 + 0.18 * Math.sin(Math.PI * cl(fly * 1.6))) * (1 - 0.92 * fly ** 4); c.scale(z, z); } if (open < 0.02) { c.drawImage(still, -s / 2, -s / 2, s, s); c.restore(); return; }
    const k = 0.95 * s / 411; c.scale(k, k); c.translate(-269, -237); lay(c, 'lb_body', 0, 0); const fl = Math.sin(t * 95) * 0.34;
    if (open > 0.4) { at(c, 262, 196, 0.30 + fl, 0.86 * open, () => lay(c, 'lb_wgL', 1266, 204)); at(c, 276, 196, -0.30 - fl, 0.86 * open, () => lay(c, 'lb_wgR', 1266, 204)); }
    at(c, 266, 170, -0.41 + 1.21 * open, 0.80, () => lay(c, 'lb_shL', 757, 112)); at(c, 272, 170, 0.41 - 1.21 * open, 0.80, () => lay(c, 'lb_shR', 757, 112)); c.restore(); return;
  }
  if (v === 9) {   
    const k = 0.95 * s / 476; c.save(); c.scale(pop, pop); c.translate(0, s * 0.475); c.rotate(damp(t, 8, 2.2) * 0.16); c.translate(0, -s * 0.475); c.scale(k, k); c.translate(-272, -737); lay(c, 'bb_stem', 0, 0); const grow = 0.40 + 0.16 * io(cl(t / 0.12)) * (1 - io(cl((t - 0.95) / 0.2)));
    [[149, 628, 0.06], [250, 698, 0.24], [442, 686, 0.42]].forEach(([x, y, d]) => { const q = Math.max(0, t - d), rr = q > 0 ? Math.sin(q * 13) * Math.exp(-q * 1.9) * 1.25 : 0; at(c, x, y, rr, grow, () => lay(c, 'bb_bell', 762, 545)); }); c.restore();
    [[-0.26, 0.10], [0.02, 0.28], [0.34, 0.46]].forEach(([nx, d], i) => note(c, P.p_note, nx * s, -s * 0.05, t - d, s, i)); return;
  }
  if (v === 8) {   
    const k = 0.95 * s / 488; c.save(); c.rotate(damp(t, 22, 3.4) * 0.10); c.scale(pop * k, pop * k); c.translate(-1264, -720); c.lineCap = 'round';
    for (let i = 0; i < 3; i++) { const x = 1200 + i * 52, y0 = 590, y1 = Math.min(872, 604 + (1356 - x) / 132 * 272), q = t - 0.12 - i * 0.18, a = q > 0 ? Math.sin(q * 52) * Math.exp(-q * 2.8) * 46 : 0, hot = q > 0 && q < 0.30, ln = (w, col) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(x, y0); c.quadraticCurveTo(x + a * 2, (y0 + y1) / 2, x, y1); c.stroke(); }; ln(30, '#2a1408'); ln(18, hot ? '#ffffff' : '#ffe9a8'); }
    lay(c, 'hp', 0, 0); c.restore(); for (let i = 0; i < 3; i++) note(c, P.p_note, (-0.18 + i * 0.18) * s, -s * 0.10, t - 0.12 - i * 0.18, s * 1.45, i); return;
  }
  if (v === 5) {   
    const q = io(cl((t - 0.06) / 0.62)), R = s * 0.37, cy = s * 0.24, a = Math.PI * (1 + q), F = P.foam, w = s * 0.62 * Math.sin(Math.PI * cl((t - 0.04) / 0.70)); c.save(); c.translate(0, -Math.sin(Math.PI * q) * ch * 0.08); c.rotate(Math.sin(TAU * q) * 0.10); c.scale(pop * (1 + 0.10 * Math.sin(Math.PI * q)), pop * (1 + 0.10 * Math.sin(Math.PI * q))); c.drawImage(still, -s / 2, -s / 2, s, s); if (F && w > 2) c.drawImage(F, Math.cos(a) * R - w / 2, cy + Math.sin(a) * R - w * 0.24, w, w * F.height / F.width); c.restore(); return;
  }
  if (v === 0) {   
    const L = P.p_leaf, S = P.p_stem, z = pop * (1 + 0.10 * Math.sin(Math.PI * cl((t - 0.2) / 0.7))), lw = s * 0.49, lh = lw * L.height / L.width, sh = s * 0.44, sw = sh * S.width / S.height, shut = io(cl(t / 0.14)); c.save(); c.translate(0, -s * 0.05); c.scale(z, z); c.rotate(damp(t, 10, 3) * 0.16); c.drawImage(S, -sw * 0.72, 0, sw, sh);
    for (let i = 0; i < 4; i++) { const op = back(cl((t - 0.20 - i * 0.11) / 0.24)), f = shut * (1 - op); c.save(); c.rotate(-Math.PI / 4 + i * Math.PI / 2 + f * 0.6); c.scale(1 - 0.60 * f, 1 - 0.60 * f); c.drawImage(L, -lw / 2, -lh * 0.965, lw, lh); c.restore(); } c.restore(); return;
  }
  if (v === 3) {   
    const E = P.p_pot, h = Math.sin(Math.PI * cl((t - 0.10) / 0.30)), pw = s * 0.95, ph = pw * E.height / E.width, by = s * 0.475; if (t < 0.10) { c.save(); c.translate(0, by); c.scale(1, 1); c.rotate(damp(Math.max(0, t - 1.0), 26, 9) * 0.10); c.translate(0, -by); c.scale(pop, pop); c.drawImage(still, -s / 2, -s / 2, s, s); c.restore(); return; }
    c.save(); c.translate(0, by - h * ch * 0.10); c.rotate(Math.sin(t * 24) * 0.12 * (1 - cl((t - 0.1) / 0.9))); c.scale(pop, pop); c.drawImage(E, -pw / 2, -ph, pw, ph); const rim = -ph * 0.86;
    c.beginPath(); c.rect(-s, -s * 3, s * 2, s * 3 + rim + s * 0.05); c.save(); c.clip(); for (let i = 0; i < 7; i++) { const q = cl((t - 0.12 - i * 0.035) / (0.50 + i * 0.025)), x = ((i * 37 % 7) / 6 - 0.5) * s * (0.42 + 0.75 * Math.sin(Math.PI * q)), y = rim + s * 0.10 - Math.sin(Math.PI * Math.min(1, q * 0.72)) * s * (0.72 + (i % 3) * 0.18) * (1 - 0.0 * q), cs = s * 0.27 * (1 - 0.75 * cl((q - 0.65) / 0.35)), I2 = Math.floor(q * 9 + i) % 2 ? P.gold2 : P.gold; if (q > 0 && q < 1) { c.save(); c.translate(x, y); c.rotate(q * 9 + i); c.drawImage(I2, -cs / 2, -cs / 2, cs, cs); c.restore(); } } c.restore(); c.restore(); return;
  }
  if (v === 4) {   
    const T = P.turn, up = Math.sin(Math.PI * cl((t - 0.06) / 0.85)), q = io(cl((t - 0.10) / 0.84)), f = Math.min(16, Math.floor(q * 16.99)) % 8, hh = s * 0.90; c.save(); c.translate(0, -up * ch * 0.20); c.rotate(Math.sin(q * TAU) * 0.12); c.scale(pop, pop); const put = (n, m) => { const r = M[n], h = hh, w = h * r[2] / r[3]; c.scale(m, 1); c.drawImage(I, r[0], r[1], r[2], r[3], -w / 2, -h / 2, w, h); };
    if (f === 0) c.drawImage(still, -s / 2, -s / 2, s, s); else if (f === 4) c.drawImage(P.p_back, -hh / 2, -hh / 2, hh, hh); else if (f === 2 || f === 6) put('md_edge', 1); else put(f === 1 || f === 7 ? 'md_knot' : 'md_harp', f === 1 || f === 5 ? 1 : -1); c.restore(); return;
  }
  if (v === 7) {   
    const h = Math.sin(Math.PI * cl((t - 0.12) / 0.72)), land = damp(Math.max(0, t - 0.84), 24, 9), z = s * (0.30 + 0.34 * back(cl((t - 0.2) / 0.28))) * (1 - io(cl((t - 0.70) / 0.14))); if (h > 0.02 && z > 1) { c.save(); c.translate(0, ch * 0.16); c.rotate(Math.sin(t * 9) * 0.25); c.drawImage(small, -z / 2, -z / 2, z, z); c.restore(); }
    c.save(); c.translate(-s * 0.30 * h * 0.4, -h * ch * 0.50 + (t < 0.12 ? s * 0.05 * (t / 0.12) : 0)); c.rotate(-0.42 * h + land * 0.12); c.scale(pop, pop); c.drawImage(still, -s / 2, -s / 2, s, s); c.restore(); return;
  }
  if (v === 2) {   
    const q = cl((t - 0.16) / 0.55); if (q > 0 && q < 1) FAC.forEach((col, i) => { const a = i / 8 * TAU + 0.35, d = s * (0.34 + 0.62 * (1 - (1 - q) ** 2)), z = s * 0.17 * (1 - q); c.save(); c.translate(Math.cos(a) * d, Math.sin(a) * d * 0.9); c.rotate(a + q * 2); c.fillStyle = '#0d2c72'; c.beginPath(); c.moveTo(z * 1.35, 0); c.lineTo(0, z * 0.72); c.lineTo(-z * 1.0, 0); c.lineTo(0, -z * 0.72); c.fill(); c.fillStyle = col; c.beginPath(); c.moveTo(z, 0); c.lineTo(0, z * 0.45); c.lineTo(-z * 0.65, 0); c.lineTo(0, -z * 0.45); c.fill(); c.restore(); });
    const up = Math.sin(Math.PI * cl((t - 0.08) / 0.5)); c.save(); c.translate(0, -up * ch * 0.16); c.rotate(damp(t, 14, 2.8) * 0.26); c.scale(pop, pop); c.drawImage(still, -s / 2, -s / 2, s, s); c.restore(); return Math.max(0, 1 - Math.abs(q - 0.3) / 0.3);
  }
}
