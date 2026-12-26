

const P = CanvasRenderingContext2D.prototype, raw = P.drawImage, save0 = P.save, restore0 = P.restore, COPY = new Map(), PHONE = Math.min(innerWidth, innerHeight) < 700 || 'ontouchstart' in window, LIMIT = PHONE ? 64e6 : 230e6, CAP = { 'a_fx_pop.webp': 0.6, 'a_seven.webp': 0.7, 'velvet.webp': 0.75, 'mw_fire.webp': 0.75, 'bird7.webp': 0.72, 'jug_bird.webp': 0.8, 'jug_left.webp': 0.8, 'jug_right.webp': 0.8, 'jug_up.webp': 0.8, 'jug_hat.webp': 0.8 }, HOLD = /^(a_|screen|bird7|sign|fair_|logo|velvet|gar_|bulbs|snd|spin|hook|flame|ambient|btn_|frame|bar_|bg_|marquee)/; let bytes = 0, made = 0, late = 0, lost = 0, peak = 0, quick = false;
P.dim = 1; P.save = function () { (this.__d || (this.__d = [])).push(this.dim); save0.call(this); }; P.restore = function () { if (this.__d && this.__d.length) this.dim = this.__d.pop(); restore0.call(this); };
const LATE = {}, BEEN = new Set(); export const REC = {}, info = () => ({ copies: COPY.size, made, late, lost, LATE, MB: Math.round(bytes / 1e6), peak: Math.round(peak / 1e6) }), started = () => { quick = true; setTimeout(() => { for (const k of [...COPY.keys()]) if (/^ld_/.test(k)) drop(k); }, 4000); };
export const unit = () => { const p = innerWidth / innerHeight < 0.9; return { kind: p ? 'port' : 'wide', u: Math.min(2.5, devicePixelRatio || 1) * (p ? Math.min(innerWidth / 430, innerHeight / 940) : Math.min(innerWidth / 1280, innerHeight / 720)) }; };
const CRISP = /^(logo|spin|snd|btn_|a_buttons|name_plate|field|cream|sign_letters|bird_watch|menu)/;      
const name = (im) => im.__n || (im.__n = im.src.split('/').pop().split('?')[0]);
const drop = (k) => { const c = COPY.get(k); if (!c) return; bytes -= c.cv.width * c.cv.height * 4; c.cv.width = c.cv.height = 0; COPY.delete(k); };
function copyOf(im, need, dim) {
  const nm = name(im), key = nm + '|' + dim, less = PHONE && !CRISP.test(nm) ? 0.84 : 1; need *= less; if (CAP[nm]) need = Math.min(need, CAP[nm]); let c = COPY.get(key); if (c && (c.f >= (CAP[nm] || 1) || c.f >= need * 0.85)) { c.t = performance.now(); return c; } if (quick) { late++; LATE[key + (c ? ' larger ' + (need / c.f).toFixed(2) : BEEN.has(key) ? ' again' : ' new')] = 1; } BEEN.add(key);
  if (!im.naturalWidth) return null; drop(key); const q9 = unit(), top = ((NEEDS || {})[q9.kind] || {})[dim < 1 ? key : nm] || 0, f = Math.min(CAP[nm] || 1, Math.max(need, top * q9.u * less) * 1.02), W = im.naturalWidth, H = im.naturalHeight, cv = document.createElement('canvas'); cv.width = Math.max(1, Math.ceil(W * f)); const h9 = Math.max(1, Math.ceil(H * f)); cv.height = h9 + 3; if (bytes + cv.width * h9 * 4 > LIMIT) trim(cv.width * h9 * 4); const x = cv.getContext('2d'); if (!x) return null; x.imageSmoothingQuality = 'high'; raw.call(x, im, 0, 0, cv.width, h9);
  if (dim < 1) { x.globalCompositeOperation = 'source-atop'; x.fillStyle = `rgba(6,2,22,${(1 - dim).toFixed(3)})`; x.fillRect(0, 0, cv.width, h9); x.globalCompositeOperation = 'source-over'; } x.fillStyle = '#fff'; x.fillRect(0, h9 + 2, 1, 1);       
  cv.addEventListener('contextlost', () => { lost++; drop(key); }); bytes += cv.width * cv.height * 4; made++; if (bytes > peak) { peak = bytes; } c = { cv, f, kx: cv.width / W, ky: h9 / H, t: performance.now() }; COPY.set(key, c); return c;
}
P.drawImage = function (im, ...a) {
  if (!im) return;      
  if (!(im instanceof HTMLImageElement) || !im.naturalWidth) return raw.call(this, im, ...a);
  const W = im.naturalWidth, H = im.naturalHeight, s = a.length === 8, sx = s ? a[0] : 0, sy = s ? a[1] : 0, sw = s ? a[2] : W, sh = s ? a[3] : H, dx = s ? a[4] : a[0], dy = s ? a[5] : a[1], dw = s ? a[6] : a.length === 4 ? a[2] : W, dh = s ? a[7] : a.length === 4 ? a[3] : H; if (!sw || !sh || !dw || !dh || this.globalAlpha === 0) return;
  const m = this.getTransform(), need = Math.max(Math.hypot(m.a, m.b) * Math.abs(dw / sw), Math.hypot(m.c, m.d) * Math.abs(dh / sh)); 
  const c = copyOf(im, need, this.dim); if (!c || !c.cv.width) return raw.call(this, im, ...a);      
  raw.call(this, c.cv, sx * c.kx, sy * c.ky, sw * c.kx, sh * c.ky, dx, dy, dw, dh);
};

let NEEDS = null; const Q = []; let going = false; fetch('./art2/needs.json').then((r) => r.json()).then((j) => { NEEDS = j; }).catch(() => { NEEDS = {}; });
const tick = () => { const t0 = performance.now(); while (Q.length && (document.hidden || performance.now() - t0 < 5)) Q.shift()(); if (Q.length) (document.hidden ? setTimeout : requestAnimationFrame)(tick, 0); else going = false; };
export const warm = (im, when, early) => new Promise((res) => { if (!im) return res(); im.decode().catch(() => {}).then(() => { Q.push(() => { if (early && PHONE && bytes > 60e6 && !HOLD.test(name(im))) return res();      
   const q = unit(), t = (NEEDS || {})[q.kind] || {}, n = name(im), was = quick; quick = false; const ks = Object.keys(t).filter((k) => k.split('|')[0] === n), dark = ks.some((k) => k.includes('|')); for (const k of ks) { const d = k.split('|')[1]; if (dark && (when === 'night' && !d || when === 'day' && d)) continue; copyOf(im, t[k] * q.u, d ? +d : 1); }      
    quick = was; res(); }); if (!going) { going = true; tick(); } }); });

const BUSY = new Set(); export const slowly = (im) => { if (!im || !im.src || !NEEDS) return; const nm = name(im), key = nm + '|1', q = unit(), top = (NEEDS[q.kind] || {})[nm]; if (!top || COPY.has(key) || BUSY.has(key)) return; BUSY.add(key);
  im.decode().catch(() => {}).then(() => { const f = Math.min(CAP[nm] || 1, top * q.u * (PHONE && !CRISP.test(nm) ? 0.84 : 1) * 1.02), W = im.naturalWidth, H = im.naturalHeight, cv = document.createElement('canvas'), w = Math.max(1, Math.ceil(W * f)), h = Math.max(1, Math.ceil(H * f)); cv.width = w; cv.height = h + 3; const x = cv.getContext('2d'); if (!x) { BUSY.delete(key); return; } x.imageSmoothingQuality = 'high'; let n = 0; const N = 10;
    const go = () => { if (COPY.has(key)) { BUSY.delete(key); cv.width = cv.height = 0; return; } const y0 = Math.round(h * n / N), y1 = Math.round(h * (n + 1) / N); save0.call(x); x.beginPath(); x.rect(0, y0, w, y1 - y0); x.clip(); raw.call(x, im, 0, 0, w, h); restore0.call(x); if (++n < N) { (document.hidden ? setTimeout : requestAnimationFrame)(go, 0); return; }
      x.fillStyle = '#fff'; x.fillRect(0, h + 2, 1, 1); cv.addEventListener('contextlost', () => { lost++; drop(key); }); bytes += w * (h + 3) * 4; made++; if (bytes > peak) peak = bytes; COPY.set(key, { cv, f, kx: w / W, ky: h / H, t: performance.now() }); BUSY.delete(key); }; go(); }); };
export const release = (im) => { if (im && im.src) for (const k of [...COPY.keys()]) if (k.split('|')[0] === name(im)) drop(k); };
let GO = null; export const unseen = (re) => { GO = PHONE ? re : null; };      
export function trim(room = 0) {
  if (GO) { const n = performance.now(); for (const [k, c] of [...COPY]) if (GO.test(k) && n - c.t > 1000) drop(k); }
       
  if (bytes + room < LIMIT) return; const n = performance.now(), old = [...COPY].filter(([k, c]) => n - c.t > (HOLD.test(k) ? 40000 : room ? 1500 : 5000)).sort((a, b) => a[1].t - b[1].t); for (const [k] of old) { if (bytes + room < LIMIT * 0.92) break; drop(k); }
}
const GL = new Map(); export function glow(ctx, stops, x, y, rx, ry = rx) { const k = stops.join(); let c = GL.get(k); if (!c) { c = document.createElement('canvas'); c.width = c.height = 128; const o = c.getContext('2d'), g = o.createRadialGradient(64, 64, 0, 64, 64, 64); for (let i = 0; i < stops.length; i += 2) g.addColorStop(stops[i], stops[i + 1]); o.fillStyle = g; o.fillRect(0, 0, 128, 128); GL.set(k, c); } raw.call(ctx, c, x - rx, y - ry, 2 * rx, 2 * ry); }


const alive = (c) => { try { return c.cv.getContext('2d').getImageData(0, c.cv.height - 1, 1, 1).data[3] > 0; } catch (e) { return false; } }; let turn = 0;
export const look = (n = 1) => { const ks = [...COPY.keys()]; for (let i = 0; i < Math.min(n, ks.length); i++) { const k = ks[turn++ % ks.length]; if (COPY.has(k) && !alive(COPY.get(k))) { lost++; drop(k); if (n === 1) look(1e3); } } };      
document.addEventListener('visibilitychange', () => { if (!document.hidden) look(1e3); });
