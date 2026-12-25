import { moving } from './bake.js';
import { picture } from './get.js';


const IM = {}, now = () => performance.now() / 1000; let ready = 0;
const NAMES = ['wallfull', 'keyA', 'keyB', 'keyC', 'keyA_bg', 'keyB_bg', 'keyC_bg', 'plB', 'plC', 'plB_bg', 'plC_bg', ...['A', 'B', 'C'].flatMap((d) => [0, 1, 2, 3, 4, 5, 6, 7].map((n) => d + n))];
let begun = 0; const get = async (n) => { const i = await picture('./art/wall/' + n + '.webp'); if (!i) return; try { IM[n] = await createImageBitmap(i); } catch (e) { IM[n] = i; } ready++; if (ready === NAMES.length) warm(); };
 
const begin = () => { if (begun) return begun; return begun = get('wallfull').then(() => { setTimeout(() => NAMES.slice(1).forEach(get), 600); }); };
const WX = 1240, WY = 100, WS = 520 / 1024;    
const T = [0.06, 0.15, 0.29, 0.45, 0.62, 0.8, 1, 1.035];
const D = {    
  A: { box: [560, 640], ins: [[638, 853], [838, 763], [1018, 787], [910, 861]], shut: [[842, 750], [1022, 716], [1022, 944], [842, 952]], key: [906, 838, 958, 922], sz: 146 },
  B: { box: [470, 270], ins: [[525, 445], [668, 387], [813, 396], [699, 449]], shut: [[652, 391], [811, 304], [811, 500], [652, 561]], key: [704, 438, 746, 514], pl: [516, 440, 612, 522], piv: [527, 496], nb: [[[503, 468], [630, 402], [630, 566], [503, 612]], [[840, 286], [1022, 198], [1022, 430], [840, 495]]], sz: 92 },
  C: { box: [330, 930], ins: [[387, 1034], [512, 985], [625, 1006], [550, 1048]], shut: [[505, 985], [628, 982], [628, 1155], [505, 1137]], key: [542, 1061, 578, 1127], pl: [388, 996, 476, 1048], piv: [403, 1021], nb: [[[386, 988], [486, 986], [486, 1136], [386, 1120]], [[650, 981], [810, 980], [810, 1174], [650, 1156]]], sz: 88 } };
const S = {}; for (const k of 'ABC') S[k] = { mode: 'shut', t: 0, piece: 0, n: 0, up: 1, left: 0, slam: -9, dust: false };
const JERK = [[0, 0.05], [-1, 0.05], [0, 0.06]], T_KEY = 0.2, T_JERK = 0.16, STEP = 0.042, T_SLIDE = STEP * 6, T_OPEN = T_KEY + T_JERK + T_SLIDE;
let H = {}, turn = 0, LC = null, LM = null;
 
function warm() { LC = moving(document.createElement('canvas')); LC.width = LC.height = LR; LM = litMask(); const q = LC.getContext('2d'); for (const n of NAMES) q.drawImage(IM[n], 0, 0, LR, LR); q.drawImage(LM, 0, 0); q.clearRect(0, 0, LR, LR); }
const LR = 300;    
function litMask() { const m = document.createElement('canvas'); m.width = m.height = LR; const g = m.getContext('2d'), r = g.createRadialGradient(LR / 2, LR / 2, 0, LR / 2, LR / 2, LR / 2); for (let i = 0; i <= 8; i++) r.addColorStop(i / 8, `rgba(0,0,0,${Math.pow(1 - i / 8, 1.5)})`); g.fillStyle = r; g.fillRect(0, 0, LR, LR); return m; }    
const lerp = (a, b, t) => a + (b - a) * t, mix = (p, q, t) => [lerp(p[0], q[0], t), lerp(p[1], q[1], t)];
const say = (ms, f, rid) => setTimeout(() => { if (H.rid() === rid) f(); }, ms);
function open(k, piece, n, up) { const d = S[k]; if (d.mode !== 'shut') return false; Object.assign(d, { mode: 'open', t: now(), piece, n, up, left: 3 }); const lo = k === 'A' ? 1 : 0.7, r = H.rid(); H.sfx('padlock', 0.5 * lo, k === 'A' ? 1.1 : 1.35); say(200, () => H.sfx('door', 0.55 * lo, k === 'A' ? 1.4 : 1.8), r); say(600, () => { H.sfx('thud', 0.7 * lo, k === 'A' ? 0.95 : 1.3); H.sfx('gem', 0.4 * lo, 1.1); }, r); return true; }
 
function refill(k, piece, n, up) { const d = S[k], id = d.ref = (d.ref || 0) + 1, r = H.rid(); let left = 400;
  if (d.mode === 'shutting') left = Math.max(60, 400 - (now() - d.t) * 1000);    
  else { Object.assign(d, { mode: 'shutting', t: now() }); setTimeout(() => { H.sfx('thud', 0.45, 1.25); d.slam = now(); d.dust = false; }, 250); }
  say(left, () => { if (d.ref !== id || (d.mode !== 'shutting' && d.mode !== 'shut')) return; d.mode = 'shut'; open(k, piece, n, up); }, r); }
const stale = (k) => S[k].mode === 'open' && (S[k].left < 3 || now() - S[k].t > 1.3);    
const one = () => H.mini() || H.tab();    
const TA = 0.88, TX = -89, TY = 121, moved = (n) => n === 'A' && H.tab();    
export const __dr = {
  first() { return innerWidth > innerHeight * 0.8 ? begin() : null; },
  set(h) { H = h; }, S, T_OPEN, glow: 0,
   
  win(lines, x, late = false) { const no = late ? this.no : (this.no = (this.no || 0) + 1), ls = [...lines].sort((a, b) => (b.pay || 0) - (a.pay || 0)), up = x >= 3 ? 1.18 : 1, has = (k, l) => S[k].mode === 'open' && S[k].piece === l.piece && S[k].n === l.len, used = this.used = late ? this.used : new Set(); let rest = ls;
    if (x >= 5 && !late && !(has('A', ls[0]) && S.A.left === 3)) { if (S.A.mode === 'shut') { open('A', ls[0].piece, ls[0].len, 1); used.add('A'); rest = ls.slice(1); } else if (stale('A')) { refill('A', ls[0].piece, ls[0].len, 1); used.add('A'); rest = ls.slice(1); } }
    if (H.turbo()) return;
    const wait = []; for (const l of rest) { const h = ['A', 'B', 'C'].find((q) => has(q, l) && S[q].left === 3); if (h) { used.add(h); continue; }
      const two = (one() ? ['B'] : turn % 2 ? ['C', 'B'] : ['B', 'C']).filter((k) => !used.has(k)); if (!two.length) break;    
      const old = (q) => [...q].sort((a, b) => S[a].t - S[b].t)[0], f = two.find((k) => S[k].mode === 'shut') || old(two.filter(stale)) || (late ? old(two.filter((k) => S[k].mode === 'open')) || two[0] : null);
      if (!f) { wait.push(l); continue; } used.add(f); (S[f].mode === 'shut' ? open : refill)(f, l.piece, l.len, up); turn++; }
    if (wait.length) say(300, () => { if (this.no === no) this.win(wait, x, true); }, H.rid()); },    
  lose() { if (H.turbo()) return; const r = H.rid(); say(320, () => this.peek(), r); },    
  peek() { const k = one() ? 'B' : ['B', 'C'][turn % 2], f = S[k].mode === 'shut' ? k : one() ? null : S[k === 'B' ? 'C' : 'B'].mode === 'shut' ? (k === 'B' ? 'C' : 'B') : null; if (!f) return; turn++; const d = S[f]; Object.assign(d, { mode: 'peek', t: now() }); H.sfx('padlock', 0.45, 1.25); setTimeout(() => { H.sfx('thud', 0.75, 1.1); H.sfx('padlock', 0.3, 0.8); d.slam = now(); d.dust = true; }, 900); },
   
  spin() { let q = 0; for (const k of ['B', 'C', 'A']) { const d = S[k]; if (d.mode === 'open') { d.mode = 'shutting'; d.t = now() + q * 0.16; setTimeout(() => { H.sfx('thud', k === 'A' ? 0.6 : 0.4, k === 'A' ? 0.95 : 1.25); d.slam = now(); d.dust = false; }, q * 160 + 260); q++; } } },
  draw(c, ox, oy, k) {
    begin(); if (!IM.wallfull) return; this.at = [ox, oy, k]; this.glow = 0; this.pass(c, 1); },
   
  top(c) { if (this.at) this.pass(c, 2); this.at = null; },
  pass(c, p) { const [ox, oy, k] = this.at, t = now(); c.save(); c.translate(ox, oy); c.scale(k, k); c.translate(WX, WY); c.scale(WS, WS); if (p === 1) c.drawImage(IM.wallfull, 0, 0); if (ready === NAMES.length) for (const n of 'ABC') this.box(c, n, t, p); c.restore(); },
  box(c, n, t, p) {
    const d = S[n], G = D[n], a = this.hold == null ? t - d.t : this.hold, s = t - d.slam; let f = -1, key = 0, g = 0, out = 0;    
    if (d.mode === 'open') {
      if (a < T_KEY) key = Math.sin(a / T_KEY * Math.PI / 2);
      else if (a < T_KEY + T_JERK) { let b = a - T_KEY; for (const [q, w] of JERK) { if (b < w) { f = q; break; } b -= w; } }
      else { const b = a - T_KEY - T_JERK; f = b < T_SLIDE ? 1 + Math.floor(b / STEP) : b < T_SLIDE + 0.06 ? 7 : 6; out = Math.max(0, b - T_SLIDE); }
      if (a > T_KEY) { const b = a - T_KEY; g = b < 0.12 ? b / 0.12 : b < 0.45 ? 1 : 0.2 + 0.8 * Math.exp(-(b - 0.45) * 2.6); } }
    else if (d.mode === 'peek') { if (a < T_KEY) key = Math.sin(a / T_KEY * Math.PI / 2); else if (a < 0.25) f = 0; else if (a < 0.3) f = -1; else if (a < 0.36) f = 0; else if (a < 0.4) f = 1; else if (a < 0.44) f = 2; else if (a < 0.48) f = 3; else if (a < 0.8) f = 4; else if (a < 0.835) f = 3; else if (a < 0.87) f = 2; else if (a < 0.9) f = 0; else if (a > 0.95 && a < 1) f = 0; else if (a > 1.6) d.mode = 'shut'; }
    else if (d.mode === 'shutting') { f = a < 0 ? 6 : 5 - Math.floor(a / 0.045); if (f < 0) { f = -1; if (a > 0.7) d.mode = 'shut'; } }
    if (n === 'A') this.glow = Math.max(this.glow, g); else this.glow = Math.max(this.glow, g * 0.5);
    const clipC = n === 'C' && S.A.mode === 'open' && t - S.A.t > T_KEY + T_JERK; if (clipC) { c.save(); c.beginPath(); c.rect(0, 0, 623, 1536); c.clip(); }
    const mv = moved(n); if (mv) { c.save(); c.translate(TX, TY); c.scale(TA, TA); }
    if (p === 1 && f >= 0) { if (mv) { c.save(); c.beginPath(); c.rect(lerp(G.shut[0][0], G.ins[0][0], T[f]) - 5, G.box[1], 2000, 2000); c.clip(); } c.drawImage(IM[n + f], G.box[0], G.box[1]); if (mv) c.restore(); }
    if (p === 1 && key && !mv) { const [x0, y0, x1, y1] = G.key, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2; c.drawImage(IM['key' + n + '_bg'], x0, y0); c.save(); c.translate(cx, cy); c.rotate(-key * 0.6); c.translate(-cx, -cy); c.drawImage(IM['key' + n], x0, y0); c.restore(); }
    if (mv) c.restore();
    d.f = f; if (p === 2 && g > 0.01) {    
      const q = LC.getContext('2d'), m = mix(mix(G.shut[0], G.shut[2], 0.5), mix(G.ins[0], G.ins[2], 0.5), f > 0 ? T[f] * 0.6 : 0); if (mv) { m[0] = m[0] * TA + TX; m[1] = m[1] * TA + TY; } const x0 = m[0] - LR, y0 = m[1] - LR + 30;
      q.setTransform(1, 0, 0, 1, 0, 0); q.globalCompositeOperation = 'source-over'; q.clearRect(0, 0, LR, LR); q.setTransform(0.5, 0, 0, 0.5, -x0 / 2, -y0 / 2); q.drawImage(IM.wallfull, 0, 0); for (const o of 'ABC') if (S[o].f >= 0) { const z = moved(o) ? TA : 1, im = IM[o + S[o].f]; q.drawImage(im, D[o].box[0] * z + (z < 1 ? TX : 0), D[o].box[1] * z + (z < 1 ? TY : 0), im.width * z, im.height * z); }
      q.setTransform(1, 0, 0, 1, 0, 0); q.globalCompositeOperation = 'multiply'; q.fillStyle = '#ffd489'; q.fillRect(0, 0, LR, LR); q.globalCompositeOperation = 'destination-in'; q.drawImage(LM, 0, 0);
      c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = Math.min(1, g * 0.95); c.drawImage(LC, x0, y0, LR * 2, LR * 2); c.restore(); }
    if (mv) { c.save(); c.translate(TX, TY); c.scale(TA, TA); }
    if (p === 2 && d.mode === 'open' && f >= 3) this.haul(c, d, G, f, out, t); else if (p === 2 && d.mode === 'shutting' && f >= 3) this.haul(c, d, G, f, 9, t);
    if (mv) c.restore();
    if (clipC) c.restore();
    if (p === 2) return;
    if (s < 0.5 && G.nb) { const dx = Math.exp(-s * 9) * Math.sin(s * 95) * 4; for (const q of G.nb) { c.save(); c.beginPath(); q.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.clip(); c.drawImage(IM.wallfull, dx, -dx * 0.35); c.restore(); } }    
    if (s < 1.3 && G.pl && d.dust) { const [x0, y0] = G.pl; c.drawImage(IM['pl' + n + '_bg'], x0, y0); c.save(); c.translate(...G.piv); c.rotate(0.75 * Math.exp(-s * 3.2) * Math.sin(s * 15)); c.translate(-G.piv[0], -G.piv[1]); c.drawImage(IM['pl' + n], x0, y0); c.restore(); }    
    if (s < 0.75 && d.dust) for (const p of [0, 1, 2]) { const im = H.puff(Math.min(7, Math.floor(s / 0.75 * 8))); if (!im) continue; const b = mix(G.shut[3], G.shut[2], 0.12 + p * 0.38), w = 150 * (0.7 + s), h = w * im.height / im.width; c.globalAlpha = 0.8 * (1 - s / 0.75); c.drawImage(im, b[0] - w / 2 + s * 22 * (p - 1), b[1] - h * 0.7, w, h); c.globalAlpha = 1; } },
  haul(c, d, G, f, out, t) {    
    const im = H.stone(d.piece); if (!im) return; const tt = T[f], S0 = G.shut, sh = [S0[0], S0[0], S0[1], S0[1]], q = [0, 1, 2, 3].map((i) => mix(sh[i], G.ins[i], tt)), at = (u, v) => mix(mix(q[0], q[3], u), mix(q[1], q[2], u), v);
    const n = d.n, k = (q[3][0] - q[0][0]) / (G.ins[3][0] - G.ins[0][0]), sz = G.sz * d.up * k * (n > 5 ? 0.82 : 1) * (d.piece === 1 ? 0.8 : 1), h = sz * im.height / im.width, slip = (out > 0 ? 16 * Math.exp(-out * 9) * Math.cos(out * 16) : 14) * (out > 3 ? 0 : 1);
    c.save(); c.beginPath(); c.moveTo(q[0][0] - 12, q[0][1] - 320); c.lineTo(q[0][0] - 12, q[0][1]); c.lineTo(q[0][0], q[0][1]); c.lineTo(q[3][0], q[3][1]); c.lineTo(q[2][0], q[2][1]); c.lineTo(q[2][0], q[2][1] - 320); c.closePath(); c.clip();
    const fr = n > 3 ? Math.ceil((n + 1) / 2) : n, back = n - fr, U = (i) => 0.13 + 0.74 * i / Math.max(1, fr - 1), P = []; for (let i = 0; i < back; i++) P.push([(U(i) + U(i + 1)) / 2, 0.5, -h * 0.3]); for (let i = 0; i < fr; i++) P.push([fr < 2 ? 0.5 : U(i), 0.2 + 0.06 * (i % 2), 0]);    
    P.forEach(([u, v, up], i) => { const [x, y] = at(u, v); c.save(); c.globalAlpha = 0.5; c.fillStyle = '#020a06'; c.beginPath(); c.ellipse(x - slip + sz * 0.1, y + h * 0.24 + up, sz * 0.5, sz * 0.18, -0.1, 0, 7); c.fill(); c.globalAlpha = 1; c.translate(x - slip, y - h * 0.12 + up); c.rotate([-0.12, 0.1, -0.05, 0.14][i % 4]); c.drawImage(im, -sz / 2, -h / 2, sz, h); c.restore();
      const g = H.glint(), z = out - 0.12 - i * 0.12; if (g && z > 0 && z < 0.4 && d.mode === 'open') { const e = Math.sin(z / 0.4 * Math.PI), w = sz * 0.55 * e; c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = e; c.drawImage(g, x - slip + sz * 0.14 - w / 2, y - h * 0.38 + up - w / 2, w, w * g.height / g.width); c.restore(); } });    
    c.restore(); } };
