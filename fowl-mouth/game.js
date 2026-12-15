// FOWL MOUTH, Stage 4: the playable base game on the real books (web/books locally; Engine's server in play, via net.js).
import { createSound } from './sound.js';
import { API, NET, REPLAY, dev, rgs, login, replay, words, asBook, amountParam, modeParam, setCurrency, money, soc, setSocial, isSocial } from './net.js';
import { Menus, MODE } from './menus.js';

const LADDER = [2, 3, 5, 10, 25, 50, 100], JAR_CAP = { VICARS_TEA: 28, LIVE_ON_AIR: 45 };
const BONUS_NAME = { VICARS_TEA: "VICAR'S TEA", LIVE_ON_AIR: 'LIVE ON AIR' };
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const get = async u => { for (let i = 0; ; i++) try { const r = await fetch(u); if (!r.ok) throw new Error(u); return r; } catch (e) { if (i >= 4) throw e; await new Promise(o => setTimeout(o, 300 * (i + 1))); } };

// ?cap=1 (our tests and videos only): nothing moves by itself; __game.step(seconds) advances the clock frame by frame
const CAP = !!dev('cap');
let T = 0, speed = 1, skip = false;
// ------------------------------------------------------------ loading
const L = await (await get('./layout.json')).json(), R = await (await get('./rules.json')).json();
const IMG = {};
await new FontFace('Fowl', 'url(./assets/font.woff2)').load().then(f => document.fonts.add(f));
{ const q = ['room_l', 'room_p', ...Object.keys(L.art), ...[0, 1, 2, 3, 4, 5, 6, 7].map(i => 'jsm' + i), 'air_l', 'air_p', 'card_air', ...[0, 1, 2, 3, 4].map(i => 'cloth' + i)]; await Promise.all(Array.from({ length: 6 }, async () => { while (q.length) { const n = q.shift(); IMG[n] = await createImageBitmap(await (await get(`./assets/${n}.webp`)).blob()); } })); }   // six at a time

// ------------------------------------------------------------ the two characters: colour over mask in one small clip, keyed here
class Actor {
  constructor(prefix, meta) {
    this.meta = meta; this.vid = {}; this.act = 'idle'; this.prefix = prefix;
    const c = this.out = document.createElement('canvas'); c.width = meta.w; c.height = meta.h;
    const gl = this.gl = c.getContext('webgl', { premultipliedAlpha: true, preserveDrawingBuffer: true });
    const sh = (t, src) => { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}'));
    gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, 'precision mediump float;varying vec2 v;uniform sampler2D t;void main(){float a=texture2D(t,vec2(v.x,.5+v.y*.5)).r;a=clamp((a-.04)*1.09,0.,1.);gl_FragColor=vec4(min(texture2D(t,vec2(v.x,v.y*.5)).rgb,vec3(a)),a);}'));
    gl.linkProgram(pr); gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  }
  async load(name) {
    const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'auto'; v.loop = name === 'idle';
    v.setAttribute('muted', ''); v.setAttribute('playsinline', '');
    // Engine's security rules (default-src 'self', no media-src) refuse blob: video, so play the file itself.
    // Only our own ?cap=1 tools use a blob: they scrub to any frame, which the local test server can't serve.
    const url = `./assets/${this.prefix}_${name}.mp4`;
    v.src = CAP ? URL.createObjectURL(await (await get(url)).blob()) : url;
    if (!CAP) v.addEventListener('error', () => setTimeout(() => v.load(), 800), { once: true });
    document.body.appendChild(v); this.vid[name] = v;
    await new Promise(ok => { v.addEventListener('loadeddata', ok, { once: true }); v.load(); setTimeout(ok, 4000); });
  }
  play(name, rate = 1) {
    const v = this.vid[name]; if (!v) return;
    if (this.act !== name) this.vid[this.act]?.pause();
    this.act = name; this.t0 = T; this.rate = rate; if (CAP) return; v.currentTime = 0; v.playbackRate = rate; v.play().catch(() => {});
  }
  async seek() {
    let v = this.vid[this.act]; if (this.act !== 'idle' && (T - this.t0) * this.rate >= v.duration) { this.play('idle'); v = this.vid.idle; }
    const at = (T - this.t0) * this.rate, want = v.loop ? at % v.duration : Math.min(at, v.duration - 0.02);
    if (Math.abs(v.currentTime - want) < 0.02) return;
    await new Promise(ok => { v.addEventListener('seeked', ok, { once: true }); v.currentTime = want; });
  }
  get frame() { return Math.floor(this.vid[this.act].currentTime * 24 + 0.01); }
  busy() { const v = this.vid[this.act]; return this.act !== 'idle' && v && !v.ended; }
  draw(ctx, x, y, w, h) {
    let v = this.vid[this.act];
    if (!CAP && this.act !== 'idle' && v.ended) { this.play('idle'); v = this.vid.idle; }
    if (!CAP && v.paused && !v.ended) v.play().catch(() => {});
    if (v.readyState >= 2 && !v.seeking) { const gl = this.gl; gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, v); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
    ctx.drawImage(this.out, x, y, w, h);
  }
}
const parrot = new Actor('p', L.par), vicar = new Actor('v', L.vic);
await Promise.all([parrot.load('idle'), vicar.load('idle')]);
const actsReady = (async () => { for (const n of Object.keys(L.par.acts)) if (n !== 'idle') await parrot.load(n); for (const n of Object.keys(L.vic.acts)) if (n !== 'idle') await vicar.load(n); })();
// Live on Air swaps the vicar for the presenter (her acts load quietly after the first screen)
const host = L.host ? new Actor('h', L.host) : null;
if (host) (async () => { for (const n of Object.keys(L.host.acts)) await host.load(n); host.play('idle'); })();
const reactor = () => (G.air && host?.vid.idle ? host : vicar);
document.getElementById('load').remove();
parrot.play('idle'); vicar.play('idle');

// ------------------------------------------------------------ sound (temporary: a bleep on the swear, coin ticks, china; produced sound is Stage 6)
const snd = createSound({ cap: CAP, now: () => T }), sfx = snd.play, SFX = snd.log;
addEventListener('pointerdown', () => { snd.unlock(); snd.music(BONUS_MUSIC()); });
const BONUS_MUSIC = () => (G.free ? (G.air ? 'music_air' : 'music_tea') : 'music_base');
const after = (s, f) => { wait(s).then(f); };
// whoever is watching takes a beat to hear it, then reacts, a touch slower than the footage
const HEARD = 0.35, TAKE = 0.75;      // seconds after the swear; playback speed of the reaction
// the presenter has four turns (sip-and-wince, gasp, giggle, spit-take). The one she used longest ago goes next, never the
// same twice running, and the coffee at most one turn in four. No randomness: a replayed round plays the same way.
const HOST_POOL = { wince: ['giggle', 'wince', 'gasp'], choke: ['gasp', 'giggle', 'wince'], spiton: ['gasp', 'giggle', 'spit'], spit: ['spit', 'giggle', 'gasp'], faint: ['spit'] };
let hostRecent = [];                  // newest first
function hostTurn(act) {
  const ago = a => { const i = hostRecent.indexOf(a); return i < 0 ? 99 : i; }, pool = HOST_POOL[act];
  let ok = pool.filter(a => ago(a) > 0 && (a !== 'spit' || ago(a) >= 3));
  if (!ok.length) ok = pool;
  const pick = act === 'faint' ? 'spit' : act === 'spit' && ok.includes('spit') ? 'spit' : ok.reduce((b, a) => (ago(a) > ago(b) ? a : b));
  hostRecent = [pick, ...hostRecent].slice(0, 8);
  return pick;
}
function react(act, rate, beat = HEARD) { after(beat, () => { const who = reactor(), a = who === vicar ? act : hostTurn(act); who.play(a, rate * TAKE); reactorSound(a, rate * TAKE); }); }
// the reactor's noises, timed to her or his act
function reactorSound(act, rate) {
  const at = x => x / rate;
  if (reactor() === vicar) {
    if (act === 'wince' || act === 'choke') sfx('gasp');
    if (act === 'spit' || act === 'spiton') { sfx('gasp'); after(at(0.5), () => sfx('spit')); }
    if (act === 'faint') { sfx('gasp'); after(at(1.0), () => sfx('thud')); }
  } else {
    if (act === 'wince' || act === 'gasp') sfx('gasp_f', act === 'wince' ? { vol: 0.6 } : {});
    if (act === 'giggle') after(at(0.9), () => sfx('giggle_f'));
    if (act === 'spit') { sfx('sip'); after(at(0.45), () => sfx('spit')); after(at(1.45), () => sfx('thud')); }
  }
}

// ------------------------------------------------------------ state
const BETS = [0.1, 0.2, 0.4, 0.6, 0.8, 1, 2, 4, 5, 8, 10, 20, 50, 100];
let bets = BETS, betI = 5, balance = 1000, turbo = false, auto = 0, busy = false, splash = !dev('nosplash') && !REPLAY, mode = 'BASE';
let AUTH = null, JUR = {}, BOOKS = {}, REP = null;
const idleSign = () => (mode === 'BASE' ? null : MODE[mode].name.toUpperCase());
const G = {
  board: Array.from({ length: 20 }, (_, i) => ({ sym: [6, 0, 5, 1, 2, 1, 7, 4, 3, 8, 4, 9, 10, 6, 0, 2, 3, 9, 5, 7][i], drop: 0, vy: 0, smash: -1, gone: false, dim: false, glow: 0 })),
  lv: Array(20).fill(-1), lvT: Array(20).fill(-9), coins: 0, cap: R.modes.BASE.cap, jarGone: -1, jarShake: 0,
  win: 0, hideWin: false, banner: null, pending: [], pace: 1, crack: -1, air: false, cloth: null, sign: null, card: null, flights: [], bits: [], shardsT: -9, lift: null,
};
const waits = [];
const wait = s => new Promise(ok => waits.push({ at: T + s, ok }));
const amt = tenths => tenths / 10 * bets[betI];

// ------------------------------------------------------------ the two layouts (design units)
const cv = document.getElementById('c'), ctx = cv.getContext('2d');
let port = false, S = 1, ox = 0, oy = 0, dw = 1280, dh = 720, tiny = false, Y = null;
function resize() {
  const d = Math.min(2, devicePixelRatio || 1), W = innerWidth, H = innerHeight;
  cv.width = W * d; cv.height = H * d; cv.style.width = W + 'px'; cv.style.height = H + 'px';
  port = H / W > 1.15; [dw, dh] = port ? [425, 812] : [1280, 720]; tiny = !port && H < 300;
  S = Math.min(W / dw, H / dh) * d; ox = (cv.width - dw * S) / 2; oy = (cv.height - dh * S) / 2; Y = port ? layoutP() : layoutL();
}
function layoutP() {
  const cs = 384 / L.cab.w, sp = 0.32, px = 212, py = 52;       // his whole wingspan and crest stay on screen
  const bh = 414 * L.art.bar_p[1] / L.art.bar_p[0], bx = 5.5, by = 804 - bh, b = L.barP, at = u => bx + u * 414;
  return { cab: { x: 20.5, y: 176, s: cs, h: L.cab.phoneH }, par: { px, py, sp }, vic: { x: 0, y: 8, h: 214 }, title: { x: 108, y: 12, w: 128 }, top: { x: 170, y: 134, w: 104, h: 42 },
    win: { x: 80, y: 601, w: 142 }, bal: { x: 228, y: 601, w: 142 }, jar: { x: 420 - 170 * L.art.jar[0] / L.art.jar[1], y: by - 171, h: 170 },
    bar: { img: 'bar_p', x: bx, y: by, w: 414, h: bh }, bet: { x: at(b.bet), y: by + bh * 0.565, px: bh * 0.215, w: at(b.plus) - at(b.minus) - 44 },
    hit: { menu: [at(b.menu), by + bh * .56, 24], minus: [at(b.minus), by + bh * .56, 20], plus: [at(b.plus), by + bh * .56, 20], spin: [at(b.spin), by + bh * .5 - 2, 44], turbo: [at(b.turbo), by + bh * .56, 24], auto: [at(b.auto), by + bh * .56, 24], bonus: [398, 535, 27] },
    banner: { x: 212, y: 380, w: [260, 370, 400] } };
}
function layoutL() {
  const cs = 586 / L.cab.h, w = 802, h = w * L.art.bar_l[1] / L.art.bar_l[0], x = 644 - w / 2, y = 717 - h;
  const u = o => x + (o + 0.035 * ((o > 0.260) + (o > 0.3752))) / 1.07 * w, v = y + h * 0.56;
  return { cab: { x: 640 - L.cab.w * cs / 2, y: 4, s: cs, h: L.cab.h }, par: { px: 900, py: 62, sp: 0.57, lift: 22 }, vic: { x: null, y: 116, h: 424 }, title: { x: 14, y: 2, w: 262 }, top: { x: 640, y: 573, w: 250, h: 40 },
    win: { x: 196, y: 546, w: 214 }, bal: null, jar: { x: 1056, y: 708 - 260, h: 260 },
    bar: { img: tiny ? 'bar_s' : 'bar_l', x, y, w, h }, balText: { x: u(0.320), y: y + h * (tiny ? .52 : .59), px: h * (tiny ? .34 : .25), w: w * (tiny ? .175 : .165) }, bet: { x: u(0.499), y: y + h * .565, px: h * (tiny ? .31 : .24), w: w * .09 },
    hit: { menu: [u(.0935), v, 40], bonus: [u(.1995), v, 40], minus: [u(.415), v, 32], plus: [u(.585), v, 32], turbo: [u(.668), v, 40], spin: [u(.787), y + h * .513, h * .46], auto: [u(.906), v, 40] },
    banner: { x: 640, y: 325, w: [420, 640, 640] } };
}
addEventListener('resize', resize); resize();

const cellXY = i => { const c = L.cab.cells[i], C = Y.cab; return { x: C.x + (c[0] + c[2] / 2) * C.s, y: C.y + (c[1] + c[3] / 2) * C.s, w: c[2] * C.s, h: c[3] * C.s }; };
const jarRect = () => { const h = Y.jar.h; return { x: Y.jar.x, y: Y.jar.y, h, w: h * L.art.jar[0] / L.art.jar[1] }; };
function beakXY() {
  const P = L.par, q = Y.par, a = P.acts[parrot.act], o = a.open, f = parrot.frame;
  const b = o && a.beak.length ? a.beak[clamp(f - o[0], 0, a.beak.length - 1)] : [1309 - P.wbox[0], 500 - P.wbox[1]];
  return { x: q.px + (P.wbox[0] - P.pbox[0] + b[0]) * q.sp, y: q.py + (P.wbox[1] - P.pbox[1] + b[1]) * q.sp, open: !!(o && f >= o[0] && f < o[1]) };
}

// ------------------------------------------------------------ the jar: every coin keeps its place in the pile
let slotsFor = 0, slots = [];
function pile(cap) {
  if (slotsFor === cap) return slots; slotsFor = cap; slots = []; let seed = 5; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const cw = 0.27 * Math.sqrt(26 / cap), ratio = L.art.jar[0] / L.art.jar[1];     // in jar widths
  let y = 0.945 / ratio - cw * 0.3, row = 0;
  while (slots.length < cap) {
    for (let x = 0.07 + cw / 2 + (row % 2) * cw * 0.3; x < 0.79 - cw * 0.35 && slots.length < cap; x += cw * 0.72)
      slots.push({ x: x + (rnd() - .5) * .02, y: y + (rnd() - .5) * .02, r: (rnd() - .5) * 1.05, c: Math.floor(rnd() * 12), w: cw, hit: -9 });
    y -= cw * 0.34; row++;
  }
  return slots;
}
function coin(c, x, y, w, rot, flip = 1) { ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(1, flip); const im = IMG['coin' + c], k = w * 1.08 / Math.max(im.width, im.height); ctx.drawImage(im, -im.width * k / 2, -im.height * k / 2, im.width * k, im.height * k); ctx.restore(); }
function landCoin() {
  const s = pile(G.cap), n = G.coins; if (n >= G.cap) return; const me = s[n]; G.coins++; G.jarShake = T;
  for (let i = 0; i < n; i++) if (Math.hypot(s[i].x - me.x, s[i].y - me.y) < me.w) s[i].hit = T;        // the neighbours give a little
  sfx('coin', { gap: 0.07 });
}
// the drawn smash: three cracking frames as it strains, then the burst and the heap it leaves
const BURST = [[0, 3], [0.09, 4], [0.22, 5], [0.38, 6], [0.56, 7]];
function drawJar() {
  const j = jarRect();
  if (G.jarGone > 0 || G.crack >= 0) {
    let f = G.crack; if (G.jarGone > 0) for (const [at, k] of BURST) if (T - G.shardsT >= at) f = k;
    const side = j.w * 1.42, sh = G.jarGone > 0 ? 0 : Math.max(0, 1 - (T - G.jarShake) / 0.18) * j.w * 0.03 * Math.sin(T * 70);
    ctx.drawImage(IMG['jsm' + f], j.x + j.w * 0.43 - side / 2 + sh, j.y + j.h * 0.975 - side * 453 / 460, side, side); return;
  }
  const sh = Math.max(0, 1 - (T - G.jarShake) / 0.18) * 0.012 * Math.sin(T * 70);
  ctx.save(); ctx.translate(j.x + j.w / 2, j.y + j.h); ctx.rotate(sh); ctx.translate(-j.w / 2, -j.h);
  const s = pile(G.cap);
  for (let i = 0; i < G.coins; i++) { const q = s[i], a = Math.max(0, 1 - (T - q.hit) / 0.3); coin(q.c, q.x * j.w, q.y * j.w - a * Math.sin(a * 9) * j.w * .012, q.w * j.w, q.r + a * 0.12); }
  fallingCoins(j);
  ctx.drawImage(IMG.jar, 0, 0, j.w, j.h); ctx.restore();
}
// A coin flies over to a point straight above the mouth, drops in through it, then falls to its place BEHIND the glass
const FLY_C = 0.46, FALL_C = 0.24;
const mouthOf = j => ({ x: j.x + j.w * 0.43, y: j.y + j.h * 0.07 });
function drawFlights() {
  const j = jarRect(), s = pile(G.cap);
  for (let k = G.flights.length - 1; k >= 0; k--) {
    const f = G.flights[k], u = T - f.t0; if (u < 0) continue;
    if (u >= FLY_C + FALL_C) { G.flights.splice(k, 1); landCoin(); continue; }
    if (u >= FLY_C) continue;                             // inside the jar now: drawn with the jar
    const m = mouthOf(j), q = f.slot < s.length ? s[f.slot] : s[s.length - 1], p = u / FLY_C, a = 1 - p;
    const cy = Math.min(m.y - j.h * 0.55, f.y - j.h * 0.1);      // the pull above the mouth: he always comes down into it
    coin(f.c, a * a * f.x + 2 * a * p * m.x + p * p * m.x, a * a * f.y + 2 * a * p * cy + p * p * m.y, q.w * j.w, u * 9, Math.cos(u * 17) * a + p * 0.45);
  }
}
function fallingCoins(j) {                                // in the jar's own coordinates, drawn under the glass and label
  const s = pile(G.cap);
  for (const f of G.flights) {
    const u = T - f.t0 - FLY_C; if (u < 0 || u >= FALL_C) continue;
    const q = f.slot < s.length ? s[f.slot] : s[s.length - 1], p = u / FALL_C, mx = j.w * 0.43, my = j.h * 0.07;
    coin(f.c, mx + (q.x * j.w - mx) * p * p * p, my + (q.y * j.w - my) * p * p, q.w * j.w, q.r + (1 - p) * 2, 0.45 + 0.55 * p);      // sideways only once past the neck
  }
}

// ------------------------------------------------------------ playing a round
async function dropIn(syms, which) {
  for (const i of which) { const c = G.board[i]; c.sym = syms[i]; c.gone = false; c.smash = -1; c.dim = false; c.drop = -(Math.floor(i / 5) + 1.3) * 1.0 - (i % 5) * (which.length > 8 ? 0.9 : 0.1); c.vy = 0; }
  await wait(which.length > 8 ? 0.45 : 0.22);
}
function lineUp(t) { return Math.round(t * 100) / 100; }
// the reaction is as big as the win (this spin's total against the bet); the faint is kept for a smashed jar or a bonus
function actFor(step, n, won) {
  const x = won / 10, odd = (step.coins + step.pay + n) % 2;
  if (x >= 20 || step.marks >= 1 && x >= 1 || n >= 3) return ['rant', 'spit'];
  if (x >= 5) return ['flare', 'spiton'];
  if (x >= 1) return ['squawk', odd ? 'wince' : 'choke'];
  return ['grumble', odd ? 'wince' : null];
}
async function playSpin(ev) {
  G.win = G.total || 0; G.coins = Math.max(G.free ? G.coins : 0, G.free ? 0 : ev.coins); G.jarGone = -1; G.flights = [];
  G.lv = ev.lv.slice(); G.lvT.fill(-9); sfx('spinstart');
  for (const c of G.board) c.gone = true;                                        // the last spin's china falls away
  await dropIn(ev.board, [...Array(20).keys()]);
  sfx('land');
  let n = 0, won = 0;
  for (const st of ev.steps) {
    const q8 = Math.max(0.45, Math.pow(0.75, n)), hold_ = s => wait(s * q8);      // each later step of a chain is a quarter quicker
    won += st.pay;
    const hit = new Set(st.hit);
    G.board.forEach((c, i) => { c.dim = !hit.has(i); if (hit.has(i)) c.glow = T; });
    await hold_(0.1);
    const [pa, va] = actFor(st, n, won);
    G.pace = q8; G.pending = st.swears.map(([at, size, value]) => ({ at, size, value })); wasOpen = false;
    parrot.play(pa, speed / q8);
    for (let k = 0; k < 40 && G.pending.length; k++) await wait(0.03);      // for the beak to open
    if (G.pending.length) swear();
    if (va) react(va, speed / q8, HEARD * q8);              // only once the swear is out
    const b = beakXY();
    await hold_(HOLD + FLY);
    for (const [at, , value] of st.swears) { G.lv[at] = LADDER.indexOf(value); G.lvT[at] = T; }
    sfx('sworn');
    const q = Y.par, from = { x: b.x, y: b.y + 40 * q.sp }, add = Math.max(0, st.coins - G.coins - G.flights.length);
    for (let k = 0; k < add; k++) G.flights.push({ t0: T + k * Math.min(0.07, 0.5 / add), x: from.x + (Math.random() - .5) * 30 * q.sp, y: from.y, c: (k * 5 + n) % 12, slot: G.coins + k });
    if (st.marks) { await hold_(0.2); G.lv = G.lv.map(v => v < 0 ? -1 : Math.min(LADDER.length - 1, v + st.marks)); G.lv.forEach((v, i) => { if (v >= 0) G.lvT[i] = T; }); sfx('step'); }
    G.win += st.pay; G.bits.push({ kind: 'pay', t0: T, dur: 0.75, at: st.hit, value: amt(st.pay), mult: st.mult });
    await hold_(0.22);
    for (let f = 0; f < 4; f++) { for (const i of st.hit) G.board[i].smash = f; if (f === 0) { sfx('break'); } await wait(0.055 * Math.max(0.8, q8)); }
    const next = G.board.map(c => c.sym); for (const [i, s] of st.fresh) next[i] = s;
    G.board.forEach(c => { c.dim = false; });
    await dropIn(next, st.hit);
    n++;
  }
  G.total = G.win;
  await wait(ev.steps.length ? 0.15 : 0.2);
}
async function jarBreak(value) {
  const j = jarRect(); for (let i = 0; i < 3; i++) { G.crack = i; G.jarShake = T; sfx('jarcrack', { rate: 1 + i * 0.12 }); await wait(0.22); }
  G.crack = -1; G.jarGone = 1; G.shardsT = T; parrot.play('rage', speed); react('faint', speed);
  sfx('jarsmash'); after(0.5, () => sfx('win_big'));
  await wait(0.9);
  G.total = (G.total || 0) + value; G.win = G.total;
  G.hideWin = true; G.banner = { level: 0, t0: T, from: value, to: value }; await hold(1.3); G.banner = null; G.hideWin = false; G.coins = 0;
}
async function hold(s) { skip = false; const end = T + s; while (T < end && !skip) await wait(0.05); skip = false; }
// the story beat that ends a bonus: a cloth goes over him, he fights it, then sulks under it until the next spin
const COVER = [[0, 0], [0.12, 1], [0.28, 2], [0.5, 3], [0.72, 4], [0.94, 3], [1.16, 4], [1.4, 2]];
async function coverUp() {
  G.cloth = { t0: T };
  sfx('cloth'); await wait(0.5); sfx('muffled'); await wait(0.45); sfx('cloth', { vol: 0.6 }); await wait(0.25);
  await wait(0.9);
}
const covered = () => !!G.cloth && !G.cloth.off && T - G.cloth.t0 >= COVER[1][0];      // from the moment it lands until it is whipped off
function liftCloth() { if (G.cloth && !G.cloth.off) G.cloth.off = T; }
function drawCloth(q, P) {
  const c = G.cloth; if (!c) return;
  const u = T - c.t0; let f = 0; for (const [at, k] of COVER) if (u >= at) f = k;
  let up = u < 0.12 ? (1 - u / 0.12) * 140 : 0;
  if (c.off) { const v = T - c.off; if (v > 0.26) { G.cloth = null; return; } f = v < 0.1 ? 1 : 0; up = v * v * 4200; }
  const bw = (P.pbox[2] - P.pbox[0]) * q.sp, bh = (P.pbox[3] - P.pbox[1]) * q.sp, w = bw * 1.55 * 520 / 471, h = bh * 0.83 * 520 / 393;
  const x = q.px + bw * 0.5 - w * 277 / 520, y = q.py + bh * 0.84 - h * 508 / 520 - up * q.sp * 2;
  if (covered()) { const [tx, ty, tw, th] = L.tail; ctx.drawImage(IMG.tail, q.px + (tx - P.pbox[0]) * q.sp, q.py + (ty - P.pbox[1]) * q.sp, tw * q.sp, th * q.sp); }      // his own tail hangs out under the hem
  ctx.drawImage(IMG['cloth' + f], x, y, w, h);
  if (!c.off && (f === 3 || f === 4)) { const s = bw * 0.5; img('swear' + (f === 3 ? 0 : 1), f === 3 ? x + w * 0.86 : x + w * 0.12, y + h * 0.3, s); }
}
async function playRound(book, m = 'BASE') {
  hostRecent = []; liftCloth(); G.total = 0; G.win = 0; G.free = false; G.air = false; G.cap = R.modes[m].cap; G.sign = null; G.banner = null; G.card = null;
  let spinNo = 0, bonus = null, of = 0;
  for (const ev of book.events) {
    if (ev.type === 'spin') {
      if (ev.free) { spinNo++; G.sign = `${BONUS_NAME[bonus]}  SPIN ${spinNo} OF ${of}`; }
      await playSpin(ev);
    } else if (ev.type === 'smash') await jarBreak(ev.prize);
    else if (ev.type === 'bonus') {
      bonus = ev.name; of = R.modes[m].spins || (m === 'TOP_UP' || m === 'LAST_DROP' ? R.tea.spins : R.quick); G.card = { t0: T, name: bonus }; G.air = bonus === 'LIVE_ON_AIR'; sfx('card'); snd.music(bonus === 'LIVE_ON_AIR' ? 'music_air' : 'music_tea'); await hold(2.4); G.card = null;
      G.free = true; G.coins = 0; G.cap = m === 'TEA_AND_CAKE' ? R.modes[m].cap : JAR_CAP[bonus]; G.jarGone = -1;
    } else if (ev.type === 'jarSmash') await jarBreak(ev.jarPrize);
    else if (ev.type === 'end') {
      const x = ev.win / 10; G.total = ev.win; G.win = ev.win; G.sign = idleSign();
      if (x >= 8 || (G.free && x > 0)) {      // a bonus always ends on its plaque
        const level = x >= 100 ? 2 : x >= 25 ? 1 : 0, dur = [1.4, 2.2, 3.2][level];
        parrot.play('rant', speed); react('spit', speed, 0.5);
        sfx(['win_small', 'win_big', 'win_huge'][level]); const roll = sfx('count'); after(dur, () => roll.stop());
        G.hideWin = true; G.banner = { level, t0: T, from: 0, to: ev.win, count: dur }; await hold(dur + 1.2); G.banner = null; G.hideWin = false;
      }
      if (G.free) await coverUp();
      snd.music('music_base');
    }
  }
}

// ------------------------------------------------------------ controls
const minDur = () => (JUR.minimumRoundDuration || 0);
const wallet = r => { balance = r.balance.amount / API; };
async function closeRound() { for (let i = 0; i < 5; i++) try { wallet(await rgs('/wallet/end-round', {})); return; } catch (e) { if (e.code !== 'NETWORK') { Menus.note(...words(e)); break; } await new Promise(o => setTimeout(o, 2000)); } auto = 0; }
async function localBook(m) {
  const set = BOOKS[m] ||= await (await get(`./books/${m}.json`)).json(), f = dev('show'), list = f ? f.split(',').filter(k => set.show?.[k]) : [];
  return list.length ? set.show[list[spinCount++ % list.length]] : set.books[Math.floor(Math.random() * set.books.length)];
}
async function spin(buy) {
  if (REPLAY || Menus.open) return;
  if (busy) { speed = 8; skip = true; return; }
  const m = buy || mode, bet = bets[betI], price = bet * R.modes[m].cost;
  if (balance < price - 1e-9) { auto = 0; Menus.note(...words({ code: 'ERR_IPB' })); return; }
  busy = true; speed = turbo ? 2 : 1; const started = performance.now();
  try {
    await actsReady;
    let book, open = false;
    if (NET) { const r = await rgs('/wallet/play', { amount: Math.round(bet * API), mode: m }); book = asBook(r.round); open = !!r.round.active; wallet(r); }
    else { book = await localBook(m); balance -= price; }
    await playRound(book, m);
    const left = minDur() - (performance.now() - started); if (left > 0) await new Promise(o => setTimeout(o, left));
    if (NET) { if (open) await closeRound(); } else balance += amt(G.total);
  } catch (e) { Menus.note(...words(e)); auto = 0; }
  busy = false; speed = 1;
  if (auto > 0) { if (--auto > 0) setTimeout(() => auto > 0 && spin(), 300); }
}
let spinCount = 0;
function press(id) {
  if (REPLAY) return;
  if (id === 'spin') { if (auto) { if (busy) auto = 0; } return spin(); }
  if (id === 'turbo') { if (!JUR.disabledTurbo) turbo = !turbo; return; }
  if (id === 'auto' && auto) { auto = 0; return; }
  if (id === 'menu') { if (!busy) Menus.rules(); return; }
  if (busy) return;
  if (id === 'minus') betI = Math.max(0, betI - 1);
  if (id === 'plus') betI = Math.min(bets.length - 1, betI + 1);
  if (id === 'bonus') Menus.bonus();
  if (id === 'auto' && !JUR.disabledAutoplay) Menus.auto(n => { auto = n; spin(); }, bets[betI] * R.modes[mode].cost);
}
Menus.init({ R, bet: () => bets[betI], mode: () => mode, setMode: m => { mode = m; G.sign = idleSign(); }, buy: m => spin(m),
  click: () => sfx('click'), muted: snd.muted, mute: snd.mute,
  get noBuy() { return !!JUR.disabledBuyFeature; } });
cv.addEventListener('pointerdown', e => {
  const d = cv.width / innerWidth, x = (e.clientX * d - ox) / S, y = (e.clientY * d - oy) / S;
  if (splash) { splash = false; return; }
  if (REPLAY) { if (busy) { speed = 3; skip = true; } return; }
  for (const [id, [hx, hy, r]] of Object.entries(Y.hit)) if (Math.hypot(x - hx, y - hy) < r) { sfx('click'); return press(id); }
  if (busy) { speed = 3; skip = true; }
});
addEventListener('keydown', e => { if (e.code !== 'Space') return; e.preventDefault(); if (e.repeat || JUR.disabledSpacebar || REPLAY || Menus.open) return; if (splash) splash = false; else spin(); });

// ------------------------------------------------------------ drawing
function text(s, x, y, px, fill = '#3a1e0e', maxW = 1e9, stroke = 0, sc = '#28120a') {
  s = soc(s); ctx.font = `${px}px Fowl`; let w = ctx.measureText(s).width; if (w > maxW) { px *= maxW / w; ctx.font = `${px}px Fowl`; }
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  if (stroke) { ctx.lineJoin = 'round'; ctx.lineWidth = stroke; ctx.strokeStyle = sc; ctx.strokeText(s, x, y); }
  ctx.fillStyle = fill; ctx.fillText(s, x, y);
}
const img = (n, cx, cy, w, h = w * IMG[n].height / IMG[n].width) => ctx.drawImage(IMG[n], cx - w / 2, cy - h / 2, w, h);
function panel(p, label, value) { img('panel', p.x, p.y, p.w, p.h); text(label, p.x, p.y - p.h * 0.2, p.h * 0.27, undefined, p.w * 0.7); text(value, p.x, p.y + p.h * 0.15, p.h * 0.42, undefined, p.w * 0.76); }
// the painted WIN and BALANCE boxes: their names are part of the art, so only the figure is written, on the cream panel
function box(p, name, value) {
  const n = 'box_' + name, h = p.w * IMG[n].height / IMG[n].width; img(n, p.x, p.y, p.w, h);
  text(value, p.x, p.y + h * 0.085, h * 0.38, undefined, p.w * 0.6);
}
const popScale = u => u < 0 ? 0 : u < 0.1 ? 0.4 + u * 9 : u < 0.2 ? 1.3 - (u - 0.1) * 3 : 1;
const dim = a => { ctx.fillStyle = `rgba(30,16,8,${a})`; ctx.fillRect(-ox / S, -oy / S, cv.width / S, cv.height / S); };

function drawReels(dt) {
  const C = Y.cab, cells = L.cab.cells, x0 = C.x + cells[0][0] * C.s, y0 = C.y + cells[0][1] * C.s, x1 = C.x + (cells[19][0] + cells[19][2]) * C.s, y1 = C.y + (cells[19][1] + cells[19][3]) * C.s;
  ctx.save(); ctx.beginPath(); ctx.rect(x0, y0, x1 - x0, y1 - y0); ctx.clip();
  for (let i = 0; i < 20; i++) {
    const c = G.board[i], q = cellXY(i);
    if (c.gone) { c.vy += 40 * dt * speed; c.drop += c.vy * dt * speed; }
    else if (c.drop < 0 || c.vy) { c.vy += 55 * dt * speed; c.drop += c.vy * dt * speed; if (c.drop >= 0) { c.drop = 0; c.vy = c.vy > 3 ? -c.vy * 0.16 : 0; if (c.vy) c.drop = -0.001; } }
    if (c.drop > 4.5) continue;
    const name = c.smash >= 0 ? `s${c.sym}_${c.smash}` : `s${c.sym}`, im = IMG[name], glow = c.smash < 0 && T - c.glow < 0.5 ? 1 + 0.12 * Math.sin((T - c.glow) / 0.5 * Math.PI) : 1;
    ctx.globalAlpha = 1; img(name, q.x, q.y + c.drop * q.h, im.width * C.s * glow);
    if (c.dim) { ctx.fillStyle = 'rgba(52,10,12,.62)'; ctx.fillRect(q.x - q.w / 2 + 3, q.y - q.h / 2 + 3, q.w - 6, q.h - 6); }
  }
  ctx.restore();
}
function drawSworn() {
  for (let i = 0; i < 20; i++) {
    const v = G.lv[i]; if (v < 0) continue; const q = cellXY(i), u = T - G.lvT[i], s = u < 0.3 ? popScale(u) : 1, w = q.w * 0.76 * s; if (w < 1) continue;
    img('burst', q.x, q.y + q.h * 0.16, w); text('x' + LADDER[v], q.x, q.y + q.h * 0.17, w * 0.4, '#1c100a', w * 0.66);
  }
}
function drawBits() {
  G.bits.sort((a, b) => (b.kind === 'pay') - (a.kind === 'pay'));     // drawn from the end, so figures come last
  for (let k = G.bits.length - 1; k >= 0; k--) {
    const b = G.bits[k], u = T - b.t0; if (u > (b.kind === 'swear' ? (HOLD + FLY) * b.q + 0.3 : b.dur)) { G.bits.splice(k, 1); continue; }
    if (b.kind === 'swear') { drawSwear(b, u);
    } else if (b.kind === 'pay') {
      let x = 0, y = 0; for (const i of b.at) { const q = cellXY(i); x += q.x; y += q.y; } x /= b.at.length; y /= b.at.length;
      const px = (port ? 45 : 81) * popScale(u); if (px > 2) { text(money(b.value), x, y - u * 34, px, '#ffe27a', 1e9, px * 0.3, '#4a1008'); text(money(b.value), x, y - u * 34, px, '#ffe27a', 1e9, px * 0.07, '#fff6da'); }
    } else if (b.kind === 'spray') coin(b.c, b.x + b.vx * u, b.y + b.vy * u + 700 * u * u, b.w, u * 9, Math.cos(u * 15));
    else { const j = jarRect(), im = IMG.jar, sw = im.width / 4, sh = im.height / 4; ctx.save(); ctx.translate(b.x + b.vx * u, b.y + b.vy * u + 650 * u * u); ctx.rotate(b.rot * u); ctx.beginPath(); ctx.moveTo(-j.w / 8, -j.h / 9); ctx.lineTo(j.w / 7, -j.h / 16); ctx.lineTo(-j.w / 20, j.h / 8); ctx.closePath(); ctx.clip(); ctx.drawImage(im, b.sx * sw, b.sy * sh, sw, sh, -j.w / 8, -j.h / 8, j.w / 4, j.h / 4); ctx.restore(); }
  }
}
// The swear: on the frame his beak opens, a burst of symbols pops out in front of it (and the bleep with it). That same
// burst then flies to its square and lands as the multiplier. Never a word; nothing while the beak is shut.
const HOLD = 0.24, FLY = 0.28;
let wasOpen = false, voice = null;
const VOICE = { mutter: 'mutter', grumble: 'mutter', squawk: 'squawk', flare: 'squawk', rant: 'rant', rage: 'rant' };
function mouth() {
  if (covered()) { voice?.stop(); wasOpen = false; return; }
  const b = beakXY();
  // the parrot is only ever heard while his beak is open: his voice starts and stops with it
  if (b.open && !wasOpen) { swear(); voice = sfx(VOICE[parrot.act] || 'mutter', { gap: 0.15 }); }
  if (!b.open && wasOpen) voice?.stop();
  wasOpen = b.open;
}
function swear() {
  sfx('bleep');
  const big = ['flare', 'rant', 'rage'].includes(parrot.act), list = G.pending.splice(0); if (!list.length) list.push({});
  const first = (Math.random() * 3) | 0;
  list.forEach((w, k) => G.bits.push({ kind: 'swear', t0: T, q: G.pace || 1, art: (first + k) % 3 + (big ? 3 : 0), big, k, n: list.length, ...w }));
}
function drawSwear(b, u) {
  const sp = Y.par.sp, m = beakXY(), hold = HOLD * b.q, w = (b.big ? 380 : 300) * sp * (b.n > 1 ? 0.75 : 1) * (port ? 1.15 : 1);
  if (u < hold || !b.from) { const off = b.k - (b.n - 1) / 2; b.from = { x: m.x - w * (0.6 + 0.22 * Math.abs(off)), y: m.y + off * w * 0.62 - 8 * sp }; }   // it follows his head, then lets go
  const jit = Math.sin(u * 60) * 3 * sp;
  if (b.at === undefined) { if (u < hold + 0.35) img('swear' + b.art, b.from.x - u * 60 * sp + jit, b.from.y, w * popScale(u) * clamp((hold + 0.35 - u) * 6)); return; }
  const to = cellXY(b.at), p = clamp((u - hold) / (FLY * b.q));
  if (u < hold) img('swear' + b.art, b.from.x + jit, b.from.y, w * popScale(u));
  else if (p < 1) img('swear' + b.art, b.from.x + (to.x - b.from.x) * p, b.from.y + (to.y - b.from.y) * p - Math.sin(p * Math.PI) * to.h * 0.9, w * (1 - 0.35 * p));
  else { const s = popScale(u - hold - FLY * b.q), wd = to.w * 1.2 * s; if (wd > 1) { img('burst', to.x, to.y, wd); text('x' + b.value, to.x, to.y + wd * 0.02, wd * 0.4, '#1c100a', wd * 0.66); } }
}
let last = performance.now();
function advance(dt) {
  T += dt * speed;
  for (let i = waits.length - 1; i >= 0; i--) if (T >= waits[i].at) waits.splice(i, 1)[0].ok();
}
function render(dt) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const room = G.air ? (port ? IMG.air_p : IMG.air_l) : port ? IMG.room_p : IMG.room_l, k = Math.max(cv.width / room.width, cv.height / room.height);
  ctx.drawImage(room, (cv.width - room.width * k) / 2, (cv.height - room.height * k) / 2, room.width * k, room.height * k);
  ctx.setTransform(S, 0, 0, S, ox, oy);
  const C = Y.cab; ctx.drawImage(IMG.cab, 0, 0, IMG.cab.width, IMG.cab.height * C.h / L.cab.h, C.x, C.y, L.cab.w * C.s, C.h * C.s);
  drawReels(dt); drawSworn();
  // the parrot on his perch, the vicar in the frame
  const P = L.par, q = Y.par, ks = 253 * q.sp / 487, sx = q.px + (1298 - P.pbox[0]) * q.sp - 278 * ks, sy = q.py + (697 - P.pbox[1]) * q.sp - 102 * ks, srcH = port ? L.stand.topH : L.stand.src[1];
  const kk = IMG.stand.height / L.stand.src[1], cut = 150;      // the crossbar and cup come with the parrot's own clip
  ctx.drawImage(IMG.stand, 0, cut * kk, IMG.stand.width, (srcH - cut) * kk, sx, sy + cut * ks, L.stand.src[0] * ks, (srcH - cut) * ks + (q.lift || 0));
  ctx.drawImage(IMG.title, Y.title.x, Y.title.y, Y.title.w, Y.title.w * IMG.title.height / IMG.title.width);      // under both of them: what they fling goes in front of the sign
  ctx.save();
  if (port) {                  // on the phone his post stops at the top of the cabinet, where the stand's does
    const clip = new Path2D(); clip.rect(-ox / S, -oy / S, cv.width / S, cv.height / S);
    clip.rect(q.px + (1458 - P.pbox[0]) * q.sp - 26 * q.sp, sy + srcH * ks, 52 * q.sp, 400); ctx.clip(clip, 'evenodd');
  }
  if (!covered()) parrot.draw(ctx, q.px + (P.wbox[0] - P.pbox[0]) * q.sp, q.py + (P.wbox[1] - P.pbox[1]) * q.sp, P.w * q.sp, P.h * q.sp); ctx.restore(); drawCloth(q, P);
  const who = reactor(), vs = Y.vic.h / L.vic.h, vw = L.vic.core[1] * vs, vx = Y.vic.x ?? 196 - vw / 2;      // vw: the frame; his layer is wider than it
  if (who === vicar) vicar.draw(ctx, vx - L.vic.core[0] * vs, Y.vic.y, L.vic.w * vs, Y.vic.h);
  let coffee = null;
  if (who === host) {
    const fw = vw * (port ? 1.15 : 1.25), w = fw / L.host.fw, h = w * L.host.h / L.host.w, y = Y.vic.y + Y.vic.h / 2 - L.host.cy * h;
    let x = vx + vw / 2 - L.host.cx * w; if (port) x = Math.max(fw * 0.5 - L.host.cx * w, x);
    const u = host.act === 'spit' ? T - host.t0 - SPRAY_AT / 24 / host.rate : -1;
    if (u >= 0) coffee = [u, x + L.host.mouth[0] * w, y + L.host.mouth[1] * h, fw / 340];
    if (u >= 0 && u < 16 / 24 / host.rate) x -= Math.abs(Math.sin(u * 46)) * w * 0.008;      // the blast shoves her back
    who.draw(ctx, x, y, w, h);
  }
  if (splash) {} else if (port) panel(Y.top, 'WIN UP TO', '50,000x'); else { img('panel', Y.top.x, Y.top.y, Y.top.w, Y.top.h); text(G.sign || 'WIN UP TO 50,000x', Y.top.x, Y.top.y, 23, undefined, 220); }
  if (port && G.sign) { img('panel', 212, 560, 190, 34); text(G.sign, 212, 560, 16, undefined, 165); }
  box(Y.win, 'win', G.hideWin ? '' : money(amt(G.win)));
  if (Y.bal && !REPLAY) box(Y.bal, 'bal', money(balance));
  drawJar();
  if (!REPLAY) drawBar();
  mouth(); drawFlights(); drawBits(); if (coffee) drawCoffee(...coffee); drawOver();
}
const SPRAY_AT = 5;      // the frame of her act where her cheeks go
/* her mouthful: two painted bursts from her lips, each falling faster and faster until it has left the bottom of the screen */
function drawCoffee(u, mx, my, k) {
  const floor = (cv.height - oy) / S;
  for (const [late, size] of [[0, 1], [0.3, 0.85]]) {
    const v = u - late; if (v < 0 || v > 1.45) continue;
    const [sx, sy, sw, sh, dx, dy] = L.coffee[Math.min(L.coffee.length - 1, Math.floor(v / 0.085))], s = k * size;
    const drop = (floor - my) * Math.pow(Math.max(0, v - 0.45) / 0.95, 2);
    ctx.drawImage(IMG.coffee, sx, sy, sw, sh, mx + dx * s + Math.max(0, v - 0.85) * 60 * s, my + dy * s + drop, sw * s, sh * s);
  }
}
function drawBar() {
  const B = Y.bar; ctx.drawImage(IMG[B.img], B.x, B.y, B.w, B.h);
  if (isSocial() && !tiny) {      // "BET" is painted on the bar and is a restricted word on social sites
    const [fx, fy] = port ? [0.2855, 0.2] : [0.532, 0.197], cx = B.x + B.w * fx, cy = B.y + B.h * fy;
    ctx.fillStyle = '#fdeec1'; ctx.fillRect(cx - B.h * 0.27, cy - B.h * 0.11, B.h * 0.54, B.h * 0.22); text('PLAY', cx, cy, B.h * 0.17, '#1f1009', B.h * 0.6);
  }
  if (Y.balText) text(money(balance), Y.balText.x, Y.balText.y, Y.balText.px, undefined, Y.balText.w);
  text(money(bets[betI]), Y.bet.x, Y.bet.y, Y.bet.px, undefined, Y.bet.w);
  if (port) { const [sx2, sy2] = Y.hit.spin; img('spin_btn', sx2, sy2, 76); const [bx, by] = Y.hit.bonus; img('bonus_btn', bx, by - 5, 44); img('panel', bx, by + 18, 52, 17); text('BONUS', bx, by + 18, 11); }
  for (const [on, id] of [[turbo, 'turbo'], [auto > 0, 'auto']]) if (on) { const [hx, hy] = Y.hit[id], r = port ? 17 : 36; ctx.strokeStyle = '#ffe27a'; ctx.lineWidth = r * 0.16; ctx.beginPath(); ctx.arc(hx, hy, r, 0, 7); ctx.stroke(); }
}
function drawOver() {
  if (G.banner) {
    const b = G.banner, u = T - b.t0, n = 'plaque' + b.level, w = Y.banner.w[b.level] * popScale(u), h = w * IMG[n].height / IMG[n].width, x = Y.banner.x, y = Y.banner.y, m = L.plaque[b.level];
    img(n, x, y, w, h); const v = b.count ? b.from + (b.to - b.from) * (1 - Math.pow(1 - clamp(u / b.count), 2)) : b.to;
    text(money(amt(Math.round(v))), x + (m[0] - 0.5) * w, y + (m[1] - 0.5) * h, m[3] * h * 0.74, undefined, m[2] * w * 0.9);
  }
  if (G.card) {
    const u = T - G.card.t0; dim(0.45);
    if (G.card.name === 'VICARS_TEA') img('card', dw / 2, dh / 2, Math.min(820, dw - 14) * popScale(u));
    else img('card_air', dw / 2, dh / 2, Math.min(820, dw - 14) * popScale(u));
  }
  if (splash) drawSplash();
}
function frame(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; advance(dt); render(dt); requestAnimationFrame(frame); }
async function step(sec, fps = 30) {
  for (let i = 0; i < Math.round(sec * fps); i++) { advance(1 / fps); for (let k = 0; k < 20; k++) await null; await parrot.seek(); await reactor().seek(); render(1 / fps); }
}
function drawSplash() {
  dim(0.72); const cards = [['A WIN MAKES HIM SWEAR', c => { img('s1', c.x - 30, c.y + 14, 80); img('ov_bubble', c.x + 26, c.y - 30, 100); }],
    ['SWEARS MULTIPLY WINS', c => { img('s0', c.x - 20, c.y, 92); img('ov_x3', c.x + 30, c.y - 8, 100); }],
    ['FILL THE JAR: PRIZE + BONUS', c => { const h = 128, w = h * L.art.jar[0] / L.art.jar[1]; for (let i = 0; i < 9; i++) coin(i, c.x - w * .24 + (i % 3) * w * .22, c.y + h * .34 - Math.floor(i / 3) * h * .1, w * .3, (i % 4 - 2) * .2); ctx.drawImage(IMG.jar, c.x - w / 2, c.y - h / 2, w, h); }]];
  img('title', dw / 2, port ? 92 : 108, port ? 190 : 250);
  cards.forEach(([label, pic], i) => {
    const c = port ? { x: dw / 2, y: 268 + i * 170, w: 300, h: 160 } : { x: 290 + i * 350, y: 375, w: 320, h: 270 };
    const u = clamp((T - 0.15 * i) / 0.25); if (!u) return;
    const k = port ? 0.68 : 1; ctx.save(); ctx.globalAlpha = u; img('panel', c.x, c.y, c.w, c.h); ctx.save(); ctx.translate(c.x, c.y - (port ? 13 : 30)); ctx.scale(k, k); pic({ x: 0, y: 0 }); ctx.restore(); text(label, c.x, c.y + c.h * (port ? 0.27 : 0.3), port ? 18 : 25, '#a3201a', c.w * 0.8); ctx.restore();
  });
  const py = port ? 724 : 566, pw = port ? 300 : 440; img('panel', dw / 2, py, pw, port ? 56 : 66); text('WIN UP TO 50,000x', dw / 2, py + 2, port ? 27 : 36, '#a3201a', pw * 0.86);
  text('TAP TO PLAY', dw / 2, port ? 780 : 648, port ? 26 : 36, '#fff3d2', 1e9, 8);
}

// ------------------------------------------------------------ start
let dropped = null;
try {
  if (REPLAY) REP = await replay();
  else if (NET) { AUTH = await login(); JUR = AUTH.config?.jurisdiction || {}; setSocial(JUR.socialCasino); setCurrency(AUTH.balance.currency);
    bets = AUTH.config.betLevels.map(v => v / API); betI = Math.max(0, AUTH.config.betLevels.indexOf(AUTH.config.defaultBetLevel)); wallet(AUTH); }
} catch (e) { dropped = words(e); }
if (CAP) render(0); else requestAnimationFrame(frame);
if (dropped) Menus.note(dropped[0], REPLAY ? 'This replay could not be loaded.' : dropped[1]);
else if (REP) {
  const named = [String(REP.mode || '').toUpperCase(), modeParam()].find(k => R.modes[k]) || 'BASE';
  const v = { mode: named, bet: amountParam(), cost: REP.costMultiplier || R.modes[named].cost, book: asBook(REP) };
  bets = [v.bet]; betI = 0; mode = named;
  const run = async () => { Menus.replayStrip(v); busy = true; speed = 1; await actsReady; await playRound(v.book, v.mode); busy = false; await new Promise(o => setTimeout(o, 900)); Menus.replay(v, true, run); };
  Menus.replay(v, false, run);
} else if (AUTH?.round?.active) {
  const r = AUTH.round, m = R.modes[String(r.mode || '').toUpperCase()] ? String(r.mode).toUpperCase() : 'BASE';
  Menus.note('Welcome back', 'Your last round has not finished yet.', 'Finish it', async () => { splash = false; busy = true; betI = Math.max(0, bets.indexOf((r.amount || API) / API)); await actsReady; await playRound(asBook(r), m); await closeRound(); busy = false; });
}
// where a button is on the page (our pre-submit checks press it there)
const where = id => { const [x, y] = Y.hit[id], d = cv.width / innerWidth; return [(x * S + ox) / d, (y * S + oy) / d]; };
window.__game = { where, G, reactor, step, SFX, spin, press, Menus, get busy() { return busy; }, get T() { return T; }, parrot, vicar };
