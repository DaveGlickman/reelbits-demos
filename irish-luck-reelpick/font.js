import { getJ } from './getj.js'; import { fetchPic, decode } from './pict.js';

let M = null, S = null, F = null, P = null, pg = 0, at0 = 0, row = 0, high = 0; const RING = '\u00a9', V = new Map(), GAP = 0.085, SPACE = 0.36, AW = 1024, AH = 512, PAGES = 6, STEP = 1.18;
const pic = async (u, late) => { const i = await fetchPic(u, async (l) => late(await decode(l))); return i ? decode(i) : null; };
export const loadFont = async (b = './art/') => { const full = async () => { if (S && F && !M) M = await getJ(b + 'font.json'); if (M) sheets(); }; [S, F] = await Promise.all([pic(b + 'font_s.webp', (l) => { S = l; full(); }), pic(b + 'font_f.webp', (l) => { F = l; full(); })]); await full(); };
const board = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; return [c, x]; };

export const sheets = () => { if (!P) P = Array.from({ length: PAGES }, () => board(AW, AH)); };
function letter(ch, kind, fill, ink, z) {
  const k = ch + kind + (kind ? fill : ink) + '|' + z; let q = V.get(k); if (q) return q; sheets();
  const g = M.g[ch], s = Math.min(1, STEP ** z), w = Math.max(1, Math.ceil(g[2] * s)), h = Math.max(1, Math.ceil(g[3] * s)); if (at0 + w + 2 > AW) { at0 = 0; row += high + 2; high = 0; }
  if (row + h + 2 > AH) { at0 = row = high = 0; pg++; if (pg >= PAGES) { pg = 0; V.clear(); for (const [, x] of P) x.clearRect(0, 0, AW, AH); } }   
  const [A, ax] = P[pg], X = at0 + 1, Y = row + 1, I = kind ? F : S, put = () => ax.drawImage(I, g[0], g[1], g[2], g[3], X, Y, w, h); ax.save(); ax.beginPath(); ax.rect(X, Y, w, h); ax.clip(); put(); ax.globalCompositeOperation = kind ? 'multiply' : 'source-in'; ax.fillStyle = kind ? fill : ink; ax.fillRect(X, Y, w, h); if (kind) { ax.globalCompositeOperation = 'destination-in'; put(); } ax.restore();
  q = [X, Y, w, h, A]; at0 += w + 2; high = Math.max(high, h); V.set(k, q); return q; }
export const canPaint = (s) => { if (!M) return false; for (const ch of s) if (ch !== ' ' && ch !== '\u00a0' && ch !== RING && !M.g[ch]) return false; return true; };

export const width = (s, px) => { const k = px * 0.74 / M.cap; let w = 0, n = 0; for (const ch of s) { if (ch === ' ' || ch === '\u00a0') w += M.cap * SPACE; else { w += ch === RING ? M.cap * 1.04 : M.g[ch][6]; n++; } w += M.cap * GAP; } return Math.max(0, w - M.cap * GAP) * k; };
 
let GROW = 1; export const growing = (u) => { GROW = Math.max(0.03, u || 1); };
export const paint = (c, s, x, y, px, fill, ink, align) => {
  const k = px * 0.74 / M.cap, t = c.getTransform(), z = Math.min(0, Math.ceil(Math.log(Math.max(0.02, k * Math.hypot(t.a, t.b) / GROW)) / Math.log(STEP))), w = width(s, px), from = align === 'left' ? x : align === 'right' ? x - w : x - w / 2;
   
  for (const kind of ink ? [0, 1] : [1]) for (const ch of s) if (ch !== ' ' && ch !== '\u00a0') letter(ch === RING ? 'C' : ch, kind, kind ? fill : '', ink || '', z);
  const line = (at, base, kind) => { for (const ch of s) { if (ch === ' ' || ch === '\u00a0') { at += M.cap * (SPACE + GAP) * k; continue; } if (ch === RING) { const R = M.cap * 0.47 * k, X = at + M.cap * 0.52 * k, Y = base - M.cap * 0.5 * k, C = M.g.C, q = letter('C', kind, kind ? fill : '', ink || '', z), s = 0.52 * k; c.strokeStyle = kind ? fill : ink; c.lineWidth = Math.max(0.8, M.cap * 0.11 * k); c.beginPath(); c.arc(X, Y, R, 0, 6.2832); c.stroke(); c.drawImage(q[4], q[0], q[1], q[2], q[3], X - C[2] * s / 2, Y - C[3] * s / 2, C[2] * s, C[3] * s); at += M.cap * (1.04 + GAP) * k; continue; } const g = M.g[ch], q = letter(ch, kind, kind ? fill : '', ink || '', z); c.drawImage(q[4], q[0], q[1], q[2], q[3], at + g[4] * k, base + g[5] * k, g[2] * k, g[3] * k); at += (g[6] + M.cap * GAP) * k; } };
  if (ink && px > 15) { const r = px * 0.045; for (const [ox, oy] of [[-1, 0], [1, 0], [0, -1], [0, 1.5], [-0.7, -0.7], [0.7, -0.7], [-0.8, 1.1], [0.8, 1.1]]) line(from + ox * r, y + px * 0.37 + oy * r, 0); }   
  if (ink) line(from, y + px * 0.37, 0);
  line(from, y + px * 0.37, 1); };
 
const Q = [], stepOf = (k, scale) => Math.min(0, Math.ceil(Math.log(Math.max(0.02, k * scale)) / Math.log(STEP)));
export const ahead = (s, px, dpr, fill, ink) => { if (!M || !(px > 0)) return; const z = stepOf(px * 0.74 / M.cap, dpr); for (const kind of ink ? [0, 1] : [1]) for (const ch of new Set(s)) if (M.g[ch]) Q.push([ch, kind, kind ? fill : '', ink || '', z]); };
export const aheadStep = (n = 2) => { while (n-- > 0 && Q.length) letter(...Q.shift()); return Q.length; }; export const aheadNone = () => { Q.length = 0; };
export const kept = () => [V.size, pg * AH + row + high];
