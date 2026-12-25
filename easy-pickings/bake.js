

const P = CanvasRenderingContext2D.prototype, raw = P.drawImage, save0 = P.save, rest0 = P.restore, ID = 'none';
 
const COLD = Object.getOwnPropertyDescriptor(P, 'shadowColor'), CN = new Map();    
const st = (x) => x.__st || (x.__st = { f: ID, b: 0, c: '', o: '', k: [], m: null, ms: null, n: 0 });
const T0 = { setTransform: P.setTransform, translate: P.translate, scale: P.scale, rotate: P.rotate, transform: P.transform, resetTransform: P.resetTransform };
export function follow(x) { const s = st(x), m = x.getTransform(); s.m = new Float64Array([m.a, m.b, m.c, m.d, m.e, m.f]); s.ms = new Float64Array(6 * 64); s.n = 0; return x; }    
const mul = (m, a, b, c, d, e, f) => { const A = m[0], B = m[1], C = m[2], D = m[3]; m[4] += A * e + C * f; m[5] += B * e + D * f; m[0] = A * a + C * b; m[1] = B * a + D * b; m[2] = A * c + C * d; m[3] = B * c + D * d; };
P.setTransform = function (a, b, c, d, e, f) { const s = this.__st; if (typeof a === 'object') { T0.setTransform.call(this, a); if (s && s.m) { s.m[0] = a.a; s.m[1] = a.b; s.m[2] = a.c; s.m[3] = a.d; s.m[4] = a.e; s.m[5] = a.f; } return; } T0.setTransform.call(this, a, b, c, d, e, f); if (s && s.m) { const m = s.m; m[0] = a; m[1] = b; m[2] = c; m[3] = d; m[4] = e; m[5] = f; } };
P.resetTransform = function () { this.setTransform(1, 0, 0, 1, 0, 0); };
P.translate = function (x, y) { T0.translate.call(this, x, y); const s = this.__st; if (s && s.m) { const m = s.m; m[4] += m[0] * x + m[2] * y; m[5] += m[1] * x + m[3] * y; } };
P.scale = function (x, y) { T0.scale.call(this, x, y); const s = this.__st; if (s && s.m) { const m = s.m; m[0] *= x; m[1] *= x; m[2] *= y; m[3] *= y; } };
P.rotate = function (r) { T0.rotate.call(this, r); const s = this.__st; if (s && s.m) { const c = Math.cos(r), n = Math.sin(r); mul(s.m, c, n, -n, c, 0, 0); } };
P.transform = function (a, b, c, d, e, f) { T0.transform.call(this, a, b, c, d, e, f); const s = this.__st; if (s && s.m) mul(s.m, a, b, c, d, e, f); };
const ask = new Float64Array(6), at = (x) => { const s = x.__st; if (s && s.m) return s.m; const m = x.getTransform(); ask[0] = m.a; ask[1] = m.b; ask[2] = m.c; ask[3] = m.d; ask[4] = m.e; ask[5] = m.f; return ask; };
Object.defineProperty(P, 'shadowColor', { configurable: true, get() { return COLD.get.call(this); }, set(v) { COLD.set.call(this, v); let c = CN.get(v); if (c === undefined) { if (CN.size > 500) CN.clear(); CN.set(v, c = COLD.get.call(this)); } st(this).c = c; } });
Object.defineProperty(P, 'filter', { configurable: true, get() { return st(this).f; }, set(v) { st(this).f = v || ID; } });
Object.defineProperty(P, 'shadowBlur', { configurable: true, get() { return st(this).b; }, set(v) { st(this).b = +v || 0; } });    
 
const FD = Object.getOwnPropertyDescriptor(P, 'font'), MT = P.measureText, WD = new Map(); let wn = 0, lettered = false;
Object.defineProperty(P, 'font', { configurable: true, get() { return FD.get.call(this); }, set(v) { FD.set.call(this, v); st(this).o = v; } });
P.measureText = function (t) { const s = this.__st; if (!s || !s.o) return MT.call(this, t); if (!lettered) { if (!document.fonts.check('12px SafeBold') || !document.fonts.check('12px SafeInk')) return MT.call(this, t); lettered = true; }
  let q = WD.get(s.o); if (!q) WD.set(s.o, q = new Map()); let w = q.get(t); if (!w) { w = MT.call(this, t); if (++wn > 1500) { WD.clear(); wn = 1; WD.set(s.o, q = new Map()); } q.set(t, w); } return w; };
P.save = function () { const s = st(this); s.k.push(s.f, s.b, s.c, s.o); if (s.m && s.n < 64) s.ms.set(s.m, 6 * s.n); s.n++; save0.call(this); };
P.restore = function () { const s = st(this); if (s.k.length) { s.o = s.k.pop(); s.c = s.k.pop(); s.b = s.k.pop(); s.f = s.k.pop(); if (s.m && --s.n < 64) { const m = s.m, q = s.ms, o = 6 * s.n; for (let i = 0; i < 6; i++) m[i] = q[o + i]; } else if (!s.m) s.n--; } rest0.call(this); };
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
const wid = (im) => im.naturalWidth || im.width, hei = (im) => im.naturalHeight || im.height;
export const STAT = { made: 0, pixel: 0, moving: 0, px: 0, log: null };
export const moving = (c) => { if (c) c.__moving = true; return c; };    
let use = 0; const KEEP = new Map(), MAXPX = Math.min(screen.width, screen.height) < 600 ? 16e6 : 26e6; let kept = 0, uid = 0;    
const idOf = (im) => im.__bid || (im.__bid = ++uid);
const hit = (key) => { const e = KEEP.get(key); if (e) e.__u = ++use; return e; };
function keep(key, make) { let e = hit(key); if (e) return e; e = make(); e.__u = ++use; const c = e.c || e; STAT.made++; if (STAT.log) STAT.log.push([key, Math.round(performance.now())]); KEEP.set(key, e); kept += c.width * c.height;
  while (KEEP.size > 1 && (kept > MAXPX || KEEP.size > 420)) { let k = null, v = null; for (const [k1, v1] of KEEP) if (v1 !== e && (!v || v1.__u < v.__u)) { k = k1; v = v1; } const q = v.c || v; kept -= q.width * q.height; KEEP.delete(k); q.width = q.height = 0; } STAT.px = kept; return e; }
const OPS = new Map();    
function ops(f) { let o = OPS.get(f); if (o) return o; o = []; for (const m of f.matchAll(/([a-z-]+)\(\s*(-?[\d.]+)/g)) { let v = +m[2], n = m[1]; if (n === 'grayscale') { n = 'saturate'; v = 1 - Math.min(1, v); } if (n === 'brightness') { v = v > 1 ? Math.round(v * 10) / 10 : Math.round(v * 20) / 20; if (v === 1) continue; } else if (n === 'contrast') { if (v === 1) continue; } else if (n === 'saturate' || n === 'sepia') { v = Math.round(v * 10) / 10; if (v === (n === 'sepia' ? 0 : 1)) continue; } else if (n === 'hue-rotate') { v = Math.round(v / 4) * 4; if (!v) continue; } o.push([n, v]); }
  if (OPS.size > 2000) OPS.clear(); o.key = o.map((q) => q.join('')).join(' '); o.hard = o.some(([n, v]) => n === 'sepia' || n === 'hue-rotate' || n === 'contrast' || (n === 'saturate' && v > 1)); OPS.set(f, o); return o; }
 
const TAP = [-2, -1.5, -1, -0.5, 0, 0.5, 1, 1.5, 2].map((d) => [d, Math.exp(-d * d / 2)]), SUM = TAP.reduce((a, q) => a + q[1], 0);
const TMP = new Map();    
function tmp(slot, w, h) { w = Math.max(1, Math.round(w)); h = Math.max(1, Math.round(h)); const k = slot + '|' + w + '|' + h; let c = TMP.get(k); if (!c) { if (TMP.size > 11) TMP.clear(); TMP.set(k, c = mk(w, h)); } const x = c.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, w, h); return c; }
function soften(c, s, own) { if (s > 3) { const z = 2 / s, d = mk(c.width * z, c.height * z), x = d.getContext('2d'); raw.call(x, c, 0, 0, d.width, d.height); const e = soften(d, 2), o = mk(c.width, c.height); raw.call(o.getContext('2d'), e, 0, 0, c.width, c.height); return o; } for (const ax of [0, 1]) { const n = own && (own === 'all' || !ax) ? tmp('soft' + ax, c.width, c.height) : mk(c.width, c.height), x = n.getContext('2d'); x.globalCompositeOperation = 'lighter'; for (const [d, w] of TAP) { x.globalAlpha = w / SUM; raw.call(x, c, ax ? 0 : d * s, ax ? d * s : 0); } c = n; } return c; }
function pixels(c, o, y0 = 0, rows = c.height) { STAT.pixel++; const x = c.getContext('2d'), D = x.getImageData(0, y0, c.width, rows), d = D.data; let M;
  const run = () => { for (let i = 0; i < d.length; i += 4) { if (!d[i + 3]) continue; const r = d[i], g = d[i + 1], b = d[i + 2]; d[i] = M[0] * r + M[1] * g + M[2] * b; d[i + 1] = M[3] * r + M[4] * g + M[5] * b; d[i + 2] = M[6] * r + M[7] * g + M[8] * b; } };
  for (const [n, v] of o) { if (n === 'contrast') { for (let i = 0; i < d.length; i++) if (i % 4 < 3) d[i] = (d[i] - 127.5) * v + 127.5; continue; } if (n === 'brightness') M = [v, 0, 0, 0, v, 0, 0, 0, v]; else if (n === 'saturate') M = [0.213 + 0.787 * v, 0.715 - 0.715 * v, 0.072 - 0.072 * v, 0.213 - 0.213 * v, 0.715 + 0.285 * v, 0.072 - 0.072 * v, 0.213 - 0.213 * v, 0.715 - 0.715 * v, 0.072 + 0.928 * v];
    else if (n === 'sepia') { const q = 1 - Math.min(1, v); M = [0.393 + 0.607 * q, 0.769 - 0.769 * q, 0.189 - 0.189 * q, 0.349 - 0.349 * q, 0.686 + 0.314 * q, 0.168 - 0.168 * q, 0.272 - 0.272 * q, 0.534 - 0.534 * q, 0.131 + 0.869 * q]; }
    else if (n === 'hue-rotate') { const a = v * Math.PI / 180, C = Math.cos(a), N = Math.sin(a); M = [0.213 + C * 0.787 - N * 0.213, 0.715 - C * 0.715 - N * 0.715, 0.072 - C * 0.072 + N * 0.928, 0.213 - C * 0.213 + N * 0.143, 0.715 + C * 0.285 + N * 0.14, 0.072 - C * 0.072 - N * 0.283, 0.213 - C * 0.213 - N * 0.787, 0.715 - C * 0.715 + N * 0.715, 0.072 + C * 0.928 + N * 0.072]; } else continue; run(); }
  x.putImageData(D, 0, y0); return c; }
 
export async function tonedLater(im, f, z = 1) { const c = mk(wid(im) * z, hei(im) * z), x = c.getContext('2d', { willReadFrequently: true }), o = ops(f); raw.call(x, im, 0, 0, c.width, c.height); let n = 8;
  for (let y = 0; y < c.height;) { await new Promise((r) => requestAnimationFrame(r)); const t = performance.now(), k = Math.min(n, c.height - y); pixels(c, o, y, k); y += k; const d = Math.max(0.2, performance.now() - t); n = Math.max(2, Math.min(200, Math.round(k * Math.min(2, 5 / d)))); } return c; }
function paint(im, o, c) { const w = wid(im), h = hei(im); if (!c) c = mk(w, h); const x = c.getContext('2d'); save0.call(x); x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = 'copy'; raw.call(x, im, 0, 0, w, h);
  if (o.hard) { rest0.call(x); pixels(c, o); for (const [n, v] of o) if (n === 'blur') c = soften(c, v); return c; }
  for (const [n, v] of o) {
    if (n === 'brightness' && v <= 0) { x.globalCompositeOperation = 'source-in'; x.fillStyle = '#000'; x.fillRect(0, 0, w, h); }
    else if (n === 'brightness' && v < 1) { x.globalCompositeOperation = 'source-atop'; x.fillStyle = `rgba(0,0,0,${1 - v})`; x.fillRect(0, 0, w, h); }
    else if (n === 'brightness') { const b = mk(w, h); raw.call(b.getContext('2d'), c, 0, 0); x.globalCompositeOperation = 'lighter'; for (let q = v - 1; q > 0.01; q -= 1) { x.globalAlpha = Math.min(1, q); raw.call(x, b, 0, 0); } x.globalAlpha = 1; x.globalCompositeOperation = 'destination-in'; raw.call(x, im, 0, 0, w, h); }
    else if (n === 'saturate') { x.globalCompositeOperation = 'saturation'; x.globalAlpha = 1 - v; x.fillStyle = '#808080'; x.fillRect(0, 0, w, h); x.globalAlpha = 1; x.globalCompositeOperation = 'destination-in'; raw.call(x, im, 0, 0, w, h); }
    else if (n === 'blur') { rest0.call(x); c = soften(c, v); return c; } }
  rest0.call(x); return c; }
const isStill = (im) => !im.__moving;
export function toned(im, f) { const o = ops(f); if (!o.length || !wid(im)) return im; if (isStill(im)) { if (im.__tf !== f) { im.__tf = f; im.__tk = idOf(im) + '|' + o.key; } return hit(im.__tk) || keep(im.__tk, () => paint(im, o)); } STAT.moving++; return paint(im, o); }    
 
export function shade(im, r, col) { const step0 = Math.max(1, Math.round(Math.log(Math.max(1, r)) / 0.25)); if (isStill(im) && !(im instanceof ImageBitmap)) { if (im.__ss !== step0 || im.__sc !== col) { im.__ss = step0; im.__sc = col; im.__sk = idOf(im) + '|s' + step0 + col; } const e = hit(im.__sk); if (e) return e; } else if (im.__sh && im.__sh.s === step0 && im.__sh.f === col) return im.__sh; return shadeNew(im, r, col); }
function shadeNew(im, r, col) { const w = wid(im), h = hei(im), step = Math.max(1, Math.round(Math.log(Math.max(1, r)) / 0.25)), rr = Math.exp(step * 0.25);
  const make = (own) => { const q = Math.min(1, 128 / Math.max(w, h)), s = Math.max(0.4, rr * q), pad = Math.ceil(2.2 * s) + 1; let c = own ? tmp('shade', w * q + 2 * pad, h * q + 2 * pad) : mk(w * q + 2 * pad, h * q + 2 * pad); const x = c.getContext('2d'); raw.call(x, im, pad, pad, w * q, h * q); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height); c = soften(c, s, own); const y = c.getContext('2d'); y.globalAlpha = 1; y.globalCompositeOperation = 'source-in'; y.fillStyle = col; y.fillRect(0, 0, c.width, c.height); return { c, pad, q }; };
  if (typeof ImageBitmap !== 'undefined' && im instanceof ImageBitmap) { const k = step + col; if (!im.__sh || im.__sh.k !== k) { im.__sh = make('part'); im.__sh.k = k; im.__sh.s = step; im.__sh.f = col; } return im.__sh; }    
  return isStill(im) ? keep(idOf(im) + '|s' + step + col, () => make()) : make('all'); }
 
function half(im, n) { let c = im; for (let i = 1; i <= n; i++) { const from = c, K = im.__hk || (im.__hk = []), key = K[i] || (K[i] = idOf(im) + '|h' + i); c = hit(key) || keep(key, () => { const q = mk(wid(from) / 2, hei(from) / 2), x = q.getContext('2d'); x.imageSmoothingQuality = 'high'; raw.call(x, from, 0, 0, q.width, q.height); return q; }); } return c; }
const draw0 = (x, im, n, a, b, c, d, e, f, g, h) => { if (n > 4) raw.call(x, im, a, b, c, d, e, f, g, h); else if (n > 2) raw.call(x, im, a, b, c, d); else raw.call(x, im, a, b); };
function put(x, im, n, a, b, c, d, e, f, g, h) { const W = wid(im), H = hei(im); if (W * H < 16000 || !isStill(im) || n < 4) return draw0(x, im, n, a, b, c, d, e, f, g, h);
  const cut = n > 4, sw = cut ? c : W, sh = cut ? d : H, dw = Math.abs(cut ? g : c), dh = Math.abs(cut ? h : d), m = at(x), k = Math.min(sw / (dw * Math.sqrt(m[0] * m[0] + m[1] * m[1])), sh / (dh * Math.sqrt(m[2] * m[2] + m[3] * m[3]))); if (!(k >= 2) || !isFinite(k)) return draw0(x, im, n, a, b, c, d, e, f, g, h);
  if ((im.__seen = (im.__seen || 0) + 1) < (HURRY.on ? 2 : 8)) return draw0(x, im, n, a, b, c, d, e, f, g, h); if (im.__seen < 1e9 && !im.__halved) { const now = performance.now(); if (!HURRY.on && now - put.t < 12) return draw0(x, im, n, a, b, c, d, e, f, g, h); put.t = now; im.__halved = true; }    
  const z = half(im, Math.min(4, Math.floor(Math.log2(k) + 0.01))), u = z.width / W, v = z.height / H; if (cut) raw.call(x, z, a * u, b * v, sw * u, sh * v, e, f, g, h); else raw.call(x, z, a, b, c, d); }
put.t = 0; export const HURRY = { on: false };    
const CLEAR = /^(transparent|rgba\(0, 0, 0, 0\))$/;
P.drawImage = function (im, a, b, c, d, e, f, g, h) { const n = arguments.length - 1, s = this.__st; if (!s || (s.f === ID && !(s.b > 0))) { if (n < 4 || im.__moving || wid(im) * hei(im) < 16000) { if (n > 4) raw.call(this, im, a, b, c, d, e, f, g, h); else if (n > 2) raw.call(this, im, a, b, c, d); else raw.call(this, im, a, b); return; } return put(this, im, n, a, b, c, d, e, f, g, h); }
  if (!wid(im) || !hei(im)) return; const src = s.f === ID ? im : toned(im, s.f);
  if (s.b > 0 && !s.c) s.c = COLD.get.call(this);
  if (s.b > 0 && !CLEAR.test(s.c) && this.globalCompositeOperation === 'source-over') { const cut = n > 4, sx = cut ? a : 0, sy = cut ? b : 0, sw = cut ? c : wid(im), sh = cut ? d : hei(im), x = cut ? e : a, y = cut ? f : b, w = cut ? g : n > 2 ? c : sw, hh = cut ? h : n > 2 ? d : sh, M = at(this), m0 = M[0], m1 = M[1], m2 = M[2], m3 = M[3], m4 = M[4], m5 = M[5], k = Math.sqrt(m0 * m0 + m1 * m1) * Math.abs(w) / sw;
    if (k > 0) { const S = shade(im, s.b / 2 / k, s.c), u = w / sw, v = hh / sh, q = S.q, L = sx <= 0 ? S.pad : 0, T = sy <= 0 ? S.pad : 0, R = sx + sw >= wid(im) - 0.5 ? S.pad : 0, D = sy + sh >= hei(im) - 0.5 ? S.pad : 0, px = sx * q + S.pad - L, py = sy * q + S.pad - T, pw = sw * q + L + R, ph = sh * q + T + D, ox = this.shadowOffsetX, oy = this.shadowOffsetY;
      save0.call(this); COLD.set.call(this, 'transparent'); T0.setTransform.call(this, m0, m1, m2, m3, m4 + ox, m5 + oy); raw.call(this, S.c, px, py, Math.min(pw, S.c.width - px), Math.min(ph, S.c.height - py), x - L / q * u, y - T / q * v, pw / q * u, ph / q * v); T0.setTransform.call(this, m0, m1, m2, m3, m4, m5); put(this, src, n, a, b, c, d, e, f, g, h); rest0.call(this); return; } }
  if (s.b > 0) { COLD.set.call(this, 'transparent'); put(this, src, n, a, b, c, d, e, f, g, h); COLD.set.call(this, s.c); return; }
  return put(this, src, n, a, b, c, d, e, f, g, h); };
