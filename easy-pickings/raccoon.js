
import { RGS_ON } from './money.js';
import { follow, moving, shade } from './bake.js';
import { bend } from './bend.js';
import { picture } from './get.js';
const D0 = './art/raccoon/', M = {"idle": 155, "loss": 66, "ten": 69, "hold": 112, "back": 36, "crop": [170, 14, 1210, 710], "hub": [311, 468], "wr": 118, "base": 100, "loopback": 121, "foot": 709}, PK = {"file": "acts.mp4", "w": 686, "h": 458, "fps": 24, "at": {"idle": [0, 155], "loss": [155, 66], "ten": [221, 69], "hold": [290, 42], "home": [332, 34], "fist": [366, 32], "pat": [398, 24], "five": [422, 133]}}, F = {};
const img = (u) => (u.startsWith('./') ? picture(u).then((i) => { if (!i) throw new Error(u); return i.decode().then(() => i, () => i); }) : pic0(u)), pic0 = (u) => new Promise((r, j) => { const i = new Image(); i.onload = () => i.decode().then(() => r(i), () => r(i)); i.onerror = () => j(new Error(u)); i.src = u; });
let FIRST, wheel, GLOW, SOFT, ready = false;
async function unpack() { const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'auto'; v.src = URL.createObjectURL(await (await fetch(D0 + PK.file)).blob()); await new Promise((r, j) => { v.onloadeddata = r; v.onerror = () => j(new Error('his film does not open')); });
  const w = PK.w, h = PK.h, c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }); c.width = w; c.height = h * 2; const o = document.createElement('canvas'), y = o.getContext('2d'); o.width = w; o.height = h;
  for (const k in PK.at) { const [a, n] = PK.at[k], L = [];
    for (let i = 0; i < n; i++) { await new Promise((r) => { v.onseeked = r; v.currentTime = (a + i + 0.5) / PK.fps; }); x.drawImage(v, 0, 0); const d = x.getImageData(0, 0, w, h * 2), p = d.data, q = w * h * 4; for (let e = 0; e < q; e += 4) { if (k === 'five' && i > 14 && i < 122 && e > q * 0.42) { const hi = Math.max(p[e], p[e + 1], p[e + 2]), lo = Math.min(p[e], p[e + 1], p[e + 2]); if (hi > 110 && p[e] >= p[e + 2] && hi - lo < 0.45 * hi) { const g = Math.min(1, (i - 14) / 8, (122 - i) / 8); p[e] *= 1 + 0.085 * g; p[e + 1] *= 1 + 0.11 * g; p[e + 2] *= 1 + 0.14 * g; } }   const m = p[q + e + 1]; p[e + 3] = m < 12 ? 0 : m > 243 ? 255 : (m - 12) * 1.104; } y.putImageData(d, 0, 0, 0, 0, w, h);
      const b = await new Promise((r) => o.toBlob(r, 'image/webp', 0.92)); L.push(img(URL.createObjectURL(b))); }    
    F[k] = await Promise.all(L); FILM.state = FILM.state.replace(/ \| acts.*/, '') + ` | acts ${Object.keys(F).length} of 8`; (unpack.log ||= []).push(k + ' ' + (performance.now() / 1000).toFixed(1)); } }
 
const FILM = { on: false, state: 'waiting', got: new Map(), gops: [], last: '', late: 0, t0: performance.now(), t1: 0, w: null }, CAP = 96, at = ([k, i]) => PK.at[k][0] + i;
const pic = (c) => { if (!FILM.on) return F[c[0]] ? F[c[0]][c[1]] : null; const n = at(c), im = FILM.got.get(n); if (im) { FILM.got.delete(n); FILM.got.set(n, im); } return im; };
function ask(list) { const g = []; for (const c of list) { if (!c) continue; const n = at(c); if (FILM.got.has(n)) continue; let q = FILM.gops.length - 1; while (q > 0 && FILM.gops[q] > n) q--; if (!g.includes(q)) g.push(q); if (g.length > 3) break; } const k = g.join(); if (k && (k !== FILM.last || performance.now() - FILM.askT > 700)) { FILM.last = k; FILM.askT = performance.now(); FILM.w.postMessage({ want: g }); } }
const quick = () => new Promise((ok, no) => { let w; try { w = FILM.w = new Worker(new URL('./film.js', import.meta.url)); } catch (e) { return no(e); } const late = setTimeout(() => no(new Error('the film is not open after 20 s')), 20000);
  w.onerror = (e) => { clearTimeout(late); no(new Error(e.message || 'the worker does not start')); };
  w.onmessage = ({ data: d }) => { if (d.fail) { clearTimeout(late); FILM.on = false; no(new Error(d.fail)); return; } if (d.ready) { FILM.gops = d.gops; w.postMessage({ want: [Math.floor(M.base / 12), Math.floor(M.base / 12) + 1, Math.floor(M.base / 12) - 1] }); return; }
    const o = FILM.got.get(d.n); if (o) { d.im.close(); return; } FILM.got.set(d.n, d.im); for (const [n, im] of FILM.got) { if (FILM.got.size <= CAP) break; if (im === FILM.shown) continue; FILM.got.delete(n); im.close(); }
    if (!FILM.on && FILM.got.size >= 24) { clearTimeout(late); FILM.on = true; FILM.t1 = performance.now(); FILM.state = `all acts after ${((FILM.t1 - FILM.t0) / 1000).toFixed(1)} s`; for (const k in PK.at) F[k] = { length: PK.at[k][1] }; ok(); } }; w.postMessage({ url: new URL(D0 + PK.file, location.href).href, five: PK.at.five }); });
const port = () => innerWidth / innerHeight < 0.9;
const load = () => (load.p ||= (async () => { [FIRST, wheel, GLOW, SOFT] = await Promise.all([img(D0 + 'idle_100.webp'), img(D0 + 'wheel.webp'), img(D0 + 'door_strain_glow.webp'), fetch(D0 + 'soft.json').then((r) => r.json())]); ready = true; if (load.still) load.still(); if (!/noedge/.test(location.search) || /rgs_url/.test(location.search)) while (document.getElementById('load')) await new Promise((r) => setTimeout(r, 120));    
  const u = (/slowacts/.test(location.search) && !RGS_ON ? Promise.reject(new Error('test')) : quick()).catch((e) => { FILM.state = 'slow way: ' + e.message; try { FILM.w.terminate(); } catch (x) {} return unpack(); }).catch((e) => { FILM.state = 'NO ACTS: ' + e.message; console.warn('raccoon stays still:', e.message); }); if (!RGS_ON && /noedge/.test(location.search)) await u; })().catch((e) => console.warn('no raccoon:', e.message)));    
 
const FACE = ['listen', 'look', 'wide', 'smile', 'grin', 'laugh', 'cap', 'sigh', 'yikes', 'cover', 'cheeks', 'snap'], PC = [369, 338], P = { face: 'listen', y: 0, up: false, next: null, hop: 0, q: [], idleAt: 0, lossN: 0 }, SHY = ['cap', 'sigh', 'yikes', 'cover', 'pout', 'shake'];
let PEEK; const loadP = () => (loadP.p ||= img(D0 + 'peek.webp').then((i) => { PEEK = i; }).catch((e) => console.warn('no peeking raccoon:', e.message)));    
const pc = moving(document.createElement('canvas')), pq = pc.getContext('2d'); pc.width = PC[0] + 40; pc.height = PC[1] + 30;
const sec = () => performance.now() / 1000;
const pFace = (f, hold = 0, flip = f === 'look' || f === 'smile') => { const n = sec(); P.until = hold ? n + hold : 0; if (P.face === f && P.flip === flip && P.up && !P.next) { P.hop = n; return; } P.next = { f, flip }; };    
const pHide = () => { P.up = false; P.next = null; };
function pStep(G) { const now = sec(), dt = Math.min(0.1, now - (P.last || now)); P.last = now; const spin = (G.spinning || []).some(Boolean), V = G.vault;
  P.out = !!(G.swing && G.swing.shut == null && now >= G.swing.t0 && now < G.swing.t0 + 0.75);    
  if (spin && !P.spin) { P.t0 = now; P.seen = 0; P.lost = 0; P.won = 0; P.keyed = 0; if (P.face !== 'listen') pFace('listen'); else P.hop = now; }
  if (spin && !P.seen && now - P.t0 > 0.75) { P.seen = 1; pFace('look'); }
  P.spin = spin;
  if (G.keyT && G.keyT !== P.kt) { P.kt = G.keyT; if (now - G.keyT < 1) { P.keyed = 1; pFace('wide', 0.9); } }
  if (G.busy && G.lineT && G.lineT !== P.lt) { P.lt = G.lineT; P.won = Math.min(3, (V ? P.won + 1 : Math.max(1, G.ladder || 1))); pFace(P.won >= 3 ? 'laugh' : P.won === 2 ? 'grin' : 'smile', 1.6); }    
  if (V && G.boxHit && G.boxHit.t !== P.bh) { P.bh = G.boxHit.t; pFace(P.miss = P.miss === 'yikes' ? 'cover' : 'yikes', 0.8); }
  if (P.until && now > P.until && !P.next) { P.until = 0; pFace(spin ? 'look' : 'listen'); P.idleAt = now + 4; }
  if (!G.busy && !P.until && !P.next && now > P.idleAt) { P.idleAt = now + 3.2 + Math.random() * 2.4; pFace(P.face === 'listen' ? 'look' : P.face === 'look' && Math.random() < 0.4 ? 'smile' : 'listen'); }
  const hide = P.out || P.hide || !!P.next;
  if (hide) { P.y -= dt / 0.11; if (P.y <= 0) { P.y = 0; if (P.next) { P.face = P.next.f; P.flip = P.next.flip; P.next = null; P.rise = now; } } } else P.y = Math.min(1, P.y + dt / 0.15);
  P.up = P.y > 0; }
const faceOf = (n) => (faceOf[n] ||= (() => { const c = document.createElement('canvas'); [c.width, c.height] = PC; c.getContext('2d').drawImage(PEEK, (n % 6) * PC[0], Math.floor(n / 6) * PC[1], PC[0], PC[1], 0, 0, PC[0], PC[1]); return c; })());
 
function pDraw(ctx, x, base, w) { if (!PEEK || P.y <= 0) return; const now = sec(), n = FACE.indexOf(P.face === 'pout' || P.face === 'shake' ? 'sigh' : P.face), sx = (n % 6) * PC[0], sy = Math.floor(n / 6) * PC[1], k = w / PC[0], h = PC[1] * k, u = P.y, a = now - (P.rise || 0), land = a > 0.13 && a < 0.42 ? 0.05 * Math.sin((a - 0.13) / 0.29 * Math.PI * 2) * (1 - (a - 0.13) / 0.29) : 0, ha = now - P.hop, hop = ha >= 0 && ha < 0.4 ? 0.07 * Math.sin(ha / 0.4 * Math.PI) : 0;
  const glad = P.face === 'laugh' || P.face === 'cheeks' || P.face === 'grin', shake = P.face === 'shake' || P.face === 'yikes' ? 7 * Math.sin(a * 17) * Math.max(0, 1 - a / 0.8) : 0, amp = P.face === 'listen' ? 5 : 4, sway = amp * Math.sin(now * 1.9) + 1.5 * Math.sin(now * 4.7) + shake + (glad ? 4 * Math.sin(now * 13) : 0), sq = 1 + 0.012 * Math.sin(now * 2.6) + (glad ? 0.022 * Math.abs(Math.sin(now * 9)) : 0) + land + hop;
  const W = pc.width, H = pc.height, st = 6; pq.setTransform(1, 0, 0, 1, 0, 0); pq.clearRect(0, 0, W, H);
  for (let y = 0; y < PC[1]; y += st) { const up = 1 - (y + st / 2) / PC[1], b = Math.max(0, (up - 0.16) / 0.84), dx = sway * b * (2 - b), lift = (v) => { const q = Math.max(0, 1 - v / PC[1] - 0.12); return H - (PC[1] - v) - q * PC[1] * (sq - 1); }, y0 = lift(y), y1 = lift(Math.min(PC[1], y + st)); pq.drawImage(PEEK, sx, sy + y, PC[0], Math.min(st, PC[1] - y), 20 + dx, y0, PC[0], y1 - y0 + 0.6); }
  const m = ctx.getTransform().a, z = u * u * (3 - 2 * u); ctx.save(); ctx.translate(x, base + (1 - z) * h * 1.04); if (P.flip) ctx.scale(-1, 1); const Z = shade(faceOf(n), 9, 'rgba(0,0,0,0.6)'), g = Z.pad / Z.q * k; ctx.drawImage(Z.c, -w / 2 - g + (P.flip ? -2 : 2), -h - g + 3, Z.c.width / Z.q * k, Z.c.height / Z.q * k);     ctx.drawImage(pc, -w / 2 - 20 * k, -H * k, W * k, H * k); ctx.restore(); }
if (!port()) setTimeout(() => loadP(), 6000);    
 
{ const films = /noedge/.test(location.search) && !RGS_ON, still = new Promise((r) => { load.still = r; }); if (!port()) await Promise.race([films ? load() : Promise.race([still, load()]), new Promise((r) => setTimeout(r, films ? 60000 : 5000))]); }
const on = () => { if (port()) return false; if (!ready) load(); return ready; };
const K = 1.09, WX = 900, FOOT = 1012;    
const run = (n, a, b, s = 1) => { const o = []; for (let i = a; a <= b ? i <= b : i >= b; i += a <= b ? s : -s) o.push([n, i]); return o; };


const BASE = M.base, TURN = 84, NOTCH = 2, LOW = 74;
const ACT = { sigh: run('pat', 0, 23), shake: [...run('pat', 0, 11), ...Array.from({ length: 16 }, () => ['pat', 11]), ...run('pat', 12, 23)], wince: [...run('pat', 0, 9, 2), ...run('pat', 9, 23)], loss: run('loss', 1, 65),
  nod: [...run('idle', 101, 118, 2), ...run('idle', 118, 101, 2)], fist: run('fist', 0, 31), fist2: [...run('fist', 0, 18), ...run('fist', 17, 8), ...run('fist', 9, 31)],
  five: run('five', 0, PK.at.five[1] - 1), ten: run('ten', 0, 68), hold: [...run('hold', 0, 41), ...run('hold', 40, 1)], home: [...run('home', 0, 33), ...run('loss', 10, 0)], again: [...run('ten', 68, 34), ['ten', 34], ['ten', 34], ...run('ten', 35, 68)] };
 
const SAG = { loss: [0, 0, 0, 0.6, 1.3, 1.4, 1.4, 1.4, 1.4, 1.5, 1.8, 2.6, 2.9, 3.4, 3.9, 4.3, 5.2, 5.6, 5.8, 6, 5.9, 5.7, 5.6, 5.4, 5.3, 5, 4.9, 4.9, 4.9, 4.9, 5, 5, 5, 5.1, 5.2, 5.1, 5.1, ...Array(12).fill(5.3), ...Array(13).fill(5.2), 4.1, 3.1, 2.1, 1], home: { 28: 5.2, 29: 4.3, 30: 3.9, 31: 3.4, 32: 3, 33: 2.6 } };
const sag = ([n, i]) => ((SAG[n] || 0)[i] || 0) * Math.PI / 180;
 
const LOOSE = -5.5 * Math.PI / 180, DEG = { idle: [-36.9, -35.5, -33.8, -31.4, -29.1, -27.5, -25.7, -23.9, -22.2, -20.4, -18.8, -17, -15.3, -13.7, -12.2, -10.6, -9.2, -7.8, -6.5, -5.4, -4.3, -3.4, -2.4, -1.5, -0.7, -0.1], fist: [0, 2, 5, 7, 17, 28, 38, 47, 55, 63, 70, 76, 83, 90, 95, 99, 103, 107, 110, 113, 116, 118, 119, 120, 121, 121, 121, 121, 120, 120, 120, 120], ten: { 5: -1.2, 19: -2, 20: -7.7, 21: -14.4 } };
const wheelDeg = () => { const [n, i] = cur(); return n === 'idle' ? DEG.idle[i - LOW] || 0 : (DEG[n] || 0)[i] || 0; };
const lead = (p) => { p = Math.floor(p); const d = BASE - p, s = Math.max(1, Math.ceil(Math.abs(d) / 5)); return Math.abs(d) < 2 ? [] : run('idle', p, BASE, s); };    
const R = { list: [], o: 0, st: 'idle', p: BASE, goal: BASE, f: 0, rate: 1, mode: 'rest', bag: [], lossN: 0 };
const TL = []; const mark = (w) => { TL.push([performance.now(), w]); if (TL.length > 600) TL.shift(); };    
const FC = moving(document.createElement('canvas')), OC = moving(document.createElement('canvas')), O = follow(OC.getContext('2d'));
 
function soft(im, q, tail, ear) { if (OC.width !== im.width || OC.height !== im.height) { OC.width = im.width; OC.height = im.height; } else O.clearRect(0, 0, OC.width, OC.height);    
  O.drawImage(im, 0, 0); const W = im.width, SA = SOFT.ya, SB = SOFT.yb, H = SB - SA;
  for (let j = 0, y = SA; y < SB; y += 3, j++) { const h = (SB - y) / H, dx = tail * h * h * (3 - 2 * h), x0 = q[0][j], b = Math.max(0, Math.min(1, (h - 0.45) / 0.25)), l = dx * b * b * (3 - 2 * b), sw = W - 8 - x0; O.clearRect(x0, y, W - x0, 3); O.drawImage(im, x0, y, sw, 3, x0 + l, y, sw + dx - l, 3); if (l > 0.5 && h < 0.58) O.drawImage(im, x0, y, 1, 3, x0, y, l + 0.5, 3); }    
  if (ear) { const ex = q[1] + 4, ey = q[2], n = SOFT.eh - 8; for (let y = 0; y < n; y += 2) { const h = 1 - y / n, dx = ear * h * h, w = SOFT.ew; O.clearRect(ex, ey + y, w + 12, 2); O.drawImage(im, ex, ey + y, w, 2, ex, ey + y, w + dx, 2); O.drawImage(im, ex + w, ey + y, 12, 2, ex + w + dx, ey + y, 12, 2); } } return OC; }
function start(n) { if (ACT[n].some(([k]) => !F[k])) { back(); return; } const L = R.st === 'idle' ? lead(R.p) : []; R.o = L.length; R.list = [...L, ...ACT[n]]; R.st = n; R.f = 0; R.rate = 1; R.q = null; R.rush = false; R.free = false; R.mode = 'act'; R.t0 = performance.now() / 1000; mark('act ' + n); }
function rest() { R.st = 'idle'; R.p = BASE; R.goal = BASE; R.mode = 'rest'; R.blinkAt = performance.now() / 1000 + 1.2 + Math.random() * 2; }
function back() { if (R.st === 'idle' && R.mode !== 'rest') { R.mode = 'back'; R.goal = BASE; mark('back'); } }
 
function rush() { if (R.rush || R.st === 'idle') return; R.rush = true; const f = Math.max(0, Math.floor(R.f)), n = R.list.length - f; if (f - R.o < n && !/^(home|hold|again|ten)$/.test(R.st) && f >= R.o) { R.list = R.list.slice(R.o, f + 1).reverse(); R.f = 0; R.o = 0; } R.rf = R.f; R.rt = performance.now() / 1000; }    
 
const B = { a: 0, av: 0, t: 0, tv: 0, y: 0, yv: 0, left: 0 };
function body(dt) { const now = performance.now() / 1000, still = R.mode === 'turn' && B.left < 2 ? 0 : 1; R.br = (R.br ?? 1) + (still - (R.br ?? 1)) * Math.min(1, dt * 6); const w = Math.sin(now * 1.75) * R.br; let A = 0.007 * w, T = 0.004 * Math.sin(now * 1.75 - 0.7) * R.br, Y = 1.3 * w;
  if (R.mode === 'turn') { A += 0.03; T += 0.035; }    
  else if (R.mode === 'act') { const f = R.f - R.o, i = ((R.list[Math.floor(R.f)] || [0, 0])[1]); if (R.st === 'sigh' && f > 2 && i < 18) { A += 0.012; Y += 5; } if (R.st === 'shake' && f > 9 && f < 28) T += 0.075 * Math.sin((f - 9) / 19 * Math.PI * 4); if (R.st === 'wince' && f >= 0 && i < 13) { A -= 0.045; T -= 0.06; Y += 3; } if (!/^(sigh|shake|wince|nod)$/.test(R.st)) A = T = Y = 0; }
  const m = Math.min(dt, 0.05) / 4; for (let q = 0; q < 4; q++) { B.av += ((A - B.a) * 190 - B.av * 23) * m; B.a += B.av * m; B.tv += ((T - B.t) * 230 - B.tv * 25) * m; B.t += B.tv * m; B.yv += ((Y - B.y) * 260 - B.yv * 28) * m; B.y += B.yv * m; }
  B.a = Math.max(-0.07, Math.min(0.075, B.a)); B.t = Math.max(-0.12, Math.min(0.13, B.t)); B.y = Math.max(-9, Math.min(8, B.y)); }    
function step(dt, G) { const n = dt * 24; if (!F.idle) return; const now = performance.now() / 1000, sp = G.spinning || [], N = G.n || 4, was = B.left; let c = 0; for (let q = 0; q < N; q++) for (let r = 0; r < N; r++) if (sp[r * N + q]) { c++; break; } B.left = c; body(dt); if (G.busy || G.info || G.menu || R.st !== 'idle') R.calm = now;
  if (c > was) { R.due = true; R.q = null; } if (c && R.st !== 'idle') rush();
  if (R.due && R.st === 'idle') { if (c) { R.due = false; const re = G.ladder != null; R.goal = re ? Math.max(LOW, Math.min(BASE, Math.floor(R.p)) - 10) : TURN; R.sp = re ? 1.3 : 1; R.mode = 'turn'; R.tT = now; mark(re ? 'turn small' : 'turn'); } else R.due = false; }
  if (c < was && R.mode === 'turn') { if (!G.turbo) { R.goal = Math.max(LOW, R.goal - NOTCH); R.sp = 2.2; mark('notch'); } if (!c) R.tE = now; }
   
  const H = G.his; if (H && H.k !== R.hk && G.busy && G.lineT >= H.t) { R.hk = H.k; const x = H.x, top = !H.more && G.capT == null; R.q = [x < 1 - 1e-9 ? 'nod' : top && x >= 10 ? 'ten' : top && x >= 5 ? 'five' : x >= 3 ? 'fist2' : 'fist', now + 0.7]; }
  if (R.q && now > R.q[1]) R.q = null; if (R.q && !c && R.st === 'idle') { const a = R.q[0]; start(a); R.rate = H && H.more ? a === 'fist2' ? 2 : 1.5 : a === 'sigh' ? 0.8 : 1; }
  if (R.st !== 'idle') { R.f = R.rush ? Math.max(R.f, R.rf + (R.list.length - R.rf) * Math.min(1, (now - R.rt) / 0.17)) : R.f + n * R.rate; const over = R.f >= R.list.length, f = R.f - R.o;
    if (R.st === 'ten') { if (!R.free && f > 19) { R.sw = (R.sw || 0) + n; R.f = R.o + 17 + 1.6 * Math.sin(R.sw * 0.42); if (G.swing || !G.busy || now - (R.let || 0) < 1.5 || now - R.t0 > 7) R.free = true; return; } R.rate = f < 22 ? 1.6 : 1; if (G.swing) R.door = 1; if (over) { start('hold'); } return; }    
    if (R.st === 'again') { R.rate = G.swing && G.swing.shut != null ? 2.4 : 1.3; if (over) { const t0 = R.t0; start('hold'); R.t0 = t0; R.beat = 1; } return; }
    if (R.st === 'hold') { if (R.door && G.swing && G.swing.shut == null && !R.beat && over && now - R.t0 > 2.2) { start('again'); return; } if (G.swing) R.door = 1; const closing = G.swing && G.swing.shut != null; if (R.door ? !G.swing || closing : (!G.busy && !R.party) || now - R.t0 > 2.5 || (R.party && c)) { R.door = 0; R.beat = 0; R.party = false; start('home'); if (c) rush(); else if (G.busy) R.rate = 3.6; } else if (over) R.f = 0; return; }    
    if (over) { rest(); mark('rest'); } return; }
   
  if (R.mode === 'turn') { const d = R.goal - R.p, v = R.sp === 1 ? Math.min(1.15, 0.45 + (now - R.tT) * 3, 0.3 + Math.abs(d) * 0.16) : R.sp; R.p += Math.sign(d) * Math.min(Math.abs(d), v * n * (G.turbo ? 2 : 1)); if (!c && !G.busy && now - (R.tE || 0) > 0.4) back(); return; }
  if (R.mode === 'back') { const d = BASE - R.p; R.p += Math.sign(d) * Math.min(Math.abs(d), 1.4 * n); if (Math.abs(d) < 0.05) { rest(); mark('rest'); } return; }
  if (R.mode === 'look') { const a = (now - R.lookT) * 24, U = 20; R.p = a < U ? BASE + a : a < U + 26 ? BASE + U : Math.max(BASE, BASE + U - (a - U - 26)); if (a > 2 * U + 26) rest(); return; }
  if (R.mode === 'blink') { const a = (now - R.blT) * 30; R.p = a < 13 ? BASE + a : Math.max(BASE, BASE + 26 - a); if (a > 26) rest(); return; }
  R.p = BASE; if (now - (R.calm ||= now) > (R.calmN ||= 16)) { R.calm = now; R.calmN = 15 + Math.random() * 5; R.mode = 'look'; R.lookT = now; mark('look'); return; }    
  if (!G.busy && now > (R.blinkAt ||= now + 2)) { R.mode = 'blink'; R.blT = now; mark('blink'); } }
 
const PA = { url: 'phone10.mp4', w: 640, h: 0, edge: 0, mid: 290, n: 0, got: new Map(), gops: [], state: 'not loaded', t: 0, shown: null };
function paLoad() { if (PA.p) return PA.p; PA.p = (async () => { Object.assign(PA, await (await fetch(D0 + 'phone10.json')).json()); const w = PA.wk = new Worker(new URL('./film.js', import.meta.url)); PA.state = 'loading'; w.onerror = () => { PA.state = 'NO PHONE ACT'; };
  w.onmessage = ({ data: d }) => { if (d.fail) { PA.state = 'NO PHONE ACT: ' + d.fail; PA.ok = false; return; } if (d.ready) { PA.gops = d.gops; paAsk(0); return; } if (PA.got.has(d.n) || PA.ok && !PA.due) return void d.im.close(); PA.got.set(d.n, d.im); if (!PA.ok && PA.got.size >= 12) { PA.ok = true; PA.state = 'phone act ready after ' + (performance.now() / 1000).toFixed(1) + ' s'; if (!PA.due) paFree(); } };     w.postMessage({ url: new URL(D0 + PA.url, location.href).href, five: [-9999, 0] }); })().catch((e) => { PA.state = 'NO PHONE ACT: ' + e.message; }); return PA.p; }
function paAsk(i) { const g = []; let q = 0; while (q < PA.gops.length - 1 && PA.gops[q + 1] <= i) q++; for (const k of [q, q + 1, q + 2]) if (k < PA.gops.length && !g.includes(k)) { let all = true; const e = PA.gops[k + 1] ?? PA.n; for (let n = Math.max(i, PA.gops[k]); n < e; n++) if (!PA.got.has(n)) all = false; if (!all) g.push(k); } const key = g.join(); if (g.length && (key !== PA.k || performance.now() - PA.kt > 500)) { PA.k = key; PA.kt = performance.now(); PA.wk.postMessage({ want: g }); } }
function paFree() { for (const im of PA.got.values()) im.close(); PA.got.clear(); PA.shown = null; PA.k = ''; }
function paDraw(ctx, L, G, ledge) { const now = performance.now() / 1000, B = G.swing; if (!PA.p) { if (now > 6) paLoad(); return; }
  if (B && B.max > 0.8 && !G.vault && !B.seen) { B.seen = 1; if (PA.ok && !G.turbo) { PA.t = B.t0 + (B.pre || 0) + 0.7; PA.t1 = PA.t + 0.7; PA.on = PA.due = true; paAsk(0); } }
  if (!PA.on) return; if (now > PA.t && !PA.shown && !PA.got.has(0)) { if (now > PA.t1) { PA.on = PA.due = false; paFree(); PA.missed = (PA.missed || 0) + 1; return; } PA.t = now; }    
  const i = Math.floor((now - PA.t) * 24); if (i < 0) return paAsk(0); if (i >= PA.n || G.vault) { PA.on = PA.due = false; paFree(); return; }
  paAsk(i); let im = PA.got.get(i); if (im) PA.shown = im; else im = PA.shown; for (const [n, o] of PA.got) if (n < i - 1 && o !== im) { o.close(); PA.got.delete(n); } if (!im) return;
  const k = L.w * 0.6 / 470, x = L.w * 0.6 - PA.mid * k; ctx.save(); const a = ctx.getTransform().a; ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 16 * a; ctx.shadowOffsetX = 5 * a; ctx.shadowOffsetY = 5 * a; ctx.drawImage(im, x, ledge - PA.edge * k, PA.w * k, PA.h * k); ctx.restore(); }
let last = 0;
const HAND = [...run('idle', 120, LOW)].reverse(), SOONS = { spin: ['sigh', 'fist', 'loss'], won: ['fist'], rest: ['sigh', 'fist'] };
 
const ahead = () => { const o = []; if (R.st !== 'idle') { const f = Math.max(0, Math.floor(R.f)); for (let i = 0; i < 30; i++) o.push(R.list[Math.min(R.list.length - 1, f + i)]); if (R.st === 'ten' && !R.free) for (let i = 18; i < 36; i++) o.push(['ten', i]); if (f + 30 >= R.list.length) o.push(['idle', BASE], ['idle', BASE - 8]); return o; } if (R.q) o.push(...ACT[R.q[0]].slice(0, 10)); o.push(...HAND); for (const k of SOONS[R.mode === 'turn' ? 'spin' : 'rest']) o.push(...ACT[k].slice(0, 10)); return o; };
let shown = null;    
function now3(G) { const now = performance.now() / 1000, dt = Math.min(0.1, now - (last || now)); last = now; { const f0 = R.f, p0 = R.p, l0 = R.list, s0 = R.st; step(dt, G); if (FILM.on) { ask(ahead()); if (!pic(cur())) { FILM.late++; (FILM.by ||= {})[R.st] = (FILM.by[R.st] || 0) + 1; if (R.st === s0 && R.list === l0) { R.f = f0; R.p = p0; } } } }
  const c = FILM.on && !pic(cur()) && shown ? shown : (shown = cur()), idle = R.st === 'idle' && R.mode !== 'turn'; R.amp = (R.amp ?? 1) + ((idle ? 1 : R.mode === 'turn' ? 0.35 : 0) - (R.amp ?? 1)) * Math.min(1, dt * (idle ? 1.5 : 6)); R.ph = (R.ph || 0) + dt * (1.5 + 0.4 * Math.sin(now * 0.37));
  if (!R.earT || now > R.earT + 0.55) R.earT = R.earT && now < R.earN ? R.earT : (R.earN = now + 3.5 + Math.random() * 3.5, now); const ea = now - R.earT, ear = idle && ea < 0.5 ? 7 * Math.abs(Math.sin(ea / 0.5 * Math.PI * 2)) * (1 - ea) : 0, q = (SOFT.f[c[0]] || [])[c[1]], im = pic(c) || FIRST; FILM.shown = im;
  return bend(q && (R.amp > 0.01 || ear) ? soft(im, q, R.amp * (17 * Math.sin(R.ph) + 4 * Math.sin(R.ph * 2.3 + 1)), ear) : im, B.a, B.t, 0, B.y, sag(c)); }
const cur = () => R.st === 'idle' ? ['idle', Math.max(LOW, Math.min(120, Math.round(R.p)))] : R.list[Math.max(0, Math.min(R.list.length - 1, Math.floor(R.f)))];
 
const inPic = () => { const [n, i] = cur(); return !(n === 'five' && i >= 24 && i < 112 || n === 'ten' && i >= 22 || n === 'hold' || n === 'home' && i < 28); };
export const __rac = { F, FILM, PA, B, TL, phoneAct: () => !!PA.on, state: () => FILM.state, log: () => unpack.log, get glow() { return GLOW; }, on, R, M, ACT, get wheel() { return wheel; }, start, port, wheelAt: () => !on() ? (port() ? [874, 511, 190] : [856, 511, 128]) : [WX, FOOT - (M.foot - M.hub[1]) * K, M.wr * 2 * K],
  shadowAt: () => wheelDeg() * Math.PI / 180 + LOOSE, wheelDeg,
  hasWheel: () => on(),    
  async letGo() { if (!on()) return; R.let = performance.now() / 1000; const t = performance.now(); while (inPic() && performance.now() - t < 1100) await new Promise((r) => setTimeout(r, 16)); },    
  result(x, xb, near) {
    { const v = this.G && this.G.vault; if (v ? xb < 0.95 : x <= 0) { let f = near ? 'snap' : SHY[Math.floor(Math.random() * SHY.length)]; while (!near && f === P.lastLoss) f = SHY[Math.floor(Math.random() * SHY.length)]; if (near && P.lastLoss === 'snap') f = 'yikes'; P.lastLoss = f; pFace(f, v ? 2.4 : 0.85); } else pFace(xb >= 10 ? 'cheeks' : xb >= 5 ? 'laugh' : xb >= 2 ? 'grin' : 'smile', xb >= 10 ? 5 : xb >= 5 ? 2.4 : 1.2); }    
    if (!on()) return;
    if (x <= 0) return void this.lose(near, this.G && this.G.rid); if (/^(five|ten|hold|again)$/.test(R.st) || R.q && /five|ten/.test(R.q[0])) return;    
    if (xb >= 5) { R.q = [xb >= 10 ? 'ten' : 'five', performance.now() / 1000 + 1]; if (R.st !== 'idle') rush(); } else back(); },    
   
  lose(near, rid) { if (!on() || rid != null && rid === this.lostR) return; this.lostR = rid; R.lossN++; const big = !near && R.lossN >= (R.lossAt ||= 5); if (big) { R.lossN = 0; R.lossAt = 5 + Math.floor(Math.random() * 2); } R.q = [near ? 'wince' : big ? 'loss' : (this.ln = this.ln === 'sigh' ? 'shake' : 'sigh'), performance.now() / 1000 + 0.6]; },
  P, SHY, pFace, pHide, pDraw,
   
  peek(ctx, L, G, ledge) { this.G = G; const pt = L.kind === 'port', V = G.vault && G.vault.boxes; if (pt) return paDraw(ctx, L, G, ledge); if (G.goldT || !(V && L.kind === 'wide')) return;     if (!PEEK) return void loadP(); if (G.tally) return; if (P.mode) { P.mode = null; P.y = 0; P.up = false; } P.hide = pt && V && !(G.spinning || []).some(Boolean); pStep(G); ctx.save(); ctx.beginPath(); ctx.rect(-2000, -2000, 6000, 2000 + ledge); ctx.clip(); pDraw(ctx, pt ? L.w - (P.face === 'snap' ? 60 : 50) : L.w - 84, ledge, pt ? 113 : 176); ctx.restore(); },
   
  over(ctx, x, base, w, G, face) { if (!PEEK) return; const n = sec(); if (P.mode !== 'over') { P.mode = 'over'; P.y = 0; P.up = false; P.next = null; P.face = face; P.flip = false; P.rise = n + 0.1; P.t1 = n; } P.y = Math.min(1, Math.max(0, (n - P.t1 - 0.15) / 0.22)); P.last = n; ctx.save(); ctx.beginPath(); ctx.rect(-2000, -2000, 6000, 2000 + base); ctx.clip(); pDraw(ctx, x, base, w); ctx.restore(); },
   
  rise(ctx, x, base, w, G, coin) { const n = sec(), T = 5.4, a = P.mode === 'over' ? n - P.t1 - 0.4 : 0, c = a % T, f = a <= 0 || c < 0.8 ? 'cheeks' : c < 3.6 ? 'snap' : 'laugh'; if (P.mode === 'over' && f !== P.face) { P.face = f; P.rise = n; P.hop = n; }
    const k = w / PC[0], b = c >= 0.8 && c < 3.6 && a > 0 ? (c - 0.8) % 1.4 : -1, bob = Math.sin(n * 4.4) * w * 0.018, X = x + bob; this.over(ctx, X, base, w, G, 'cheeks');
    if (b >= 0 && b < 1.25 && coin) { const u = b < 0.12 ? 0 : Math.min(1, (b - 0.12) / 0.98), hx = X + 141 * k, hy = base - 158 * k, up = 4 * u * (1 - u); coin(hx - w * 0.05 * up, hy - up * w * 0.62, w * 0.22, Math.floor(b * 22) % 8, 0.2); if (u >= 1 && P.caught !== Math.round((n - b) * 5)) { P.hop = n; P.caught = Math.round((n - b) * 5); } } },
   
  home(xb) { P.mode = null; P.y = 1; P.up = true; P.next = null; P.face = 'cheeks'; P.flip = false; P.until = sec() + 2.6; if (!port() && F.hold && xb >= 5) { R.mode = 'act'; R.list = ACT.hold; R.o = 0; R.rush = false; R.st = 'hold'; R.f = 0; R.rate = 1; R.q = null; R.t0 = sec(); R.door = 0; R.party = true; } },
  draw(ctx, L, D, G, fx, fy, pull) { const pt = L.kind === 'port';
    if (!on() || pt || G.vault || G.goldT) return;
    const pic = now3(G), [x0, y0, x1, y1] = M.crop, [wx, wy] = this.wheelAt(), k = K * D.k;
    ctx.save(); ctx.translate(fx, fy); ctx.scale(1 / pull, 1 / pull); ctx.translate(-fx, -fy);    
    if (!inPic() && !(G.swing && performance.now() / 1000 >= G.swing.t0)) { const wr = M.wr * 2 * k; ctx.save(); ctx.translate(D.x + wx * D.k, D.y + wy * D.k); ctx.rotate(LOOSE); ctx.drawImage(wheel, -wr / 2, -wr / 2, wr, wr); ctx.restore(); }    
    if (R.st === 'five' && !inPic()) { const X = D.x + wx * D.k + (x0 - M.hub[0]) * k, w = (x1 - x0) * k; ctx.beginPath(); ctx.rect(X + w * 0.247, D.y - 9999, 99999, 99999); ctx.clip(); }    
    const P0 = pic.pad || [0, 0, 0], qx = (x1 - x0) * k / (pic.width - P0[0] - P0[2]), qy = (y1 - y0) * k / (pic.height - P0[1]);
    { const X = D.x + wx * D.k + (x0 - M.hub[0]) * k - P0[0] * qx, Y = D.y + wy * D.k + (y0 - M.hub[1]) * k - P0[1] * qy, W = pic.width * qx, H = pic.height * qy, st = 60, hs = H * st / pic.height; ctx.save(); ctx.translate(0, 2 * (Y + H) - 1); ctx.scale(1, -1); ctx.drawImage(pic, 0, pic.height - st, pic.width, st, X, Y + H - hs, W, hs); ctx.restore(); }    
    const a = ctx.getTransform().a; ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 26 * D.k * a; ctx.shadowOffsetX = 14 * D.k * a; ctx.shadowOffsetY = 12 * D.k * a;
    ctx.drawImage(pic, D.x + wx * D.k + (x0 - M.hub[0]) * k - P0[0] * qx, D.y + wy * D.k + (y0 - M.hub[1]) * k - P0[1] * qy, pic.width * qx, pic.height * qy); ctx.restore(); } };
