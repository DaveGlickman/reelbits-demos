// WELL COOKED, Stage 4: the playable base game on the real books (math/library/ship, copied to assets/books).
// Scene = the Stage 2 lab (HeyGen ambient loop), the cook and the cat = stacked-alpha videos of clips idle / A / B (tools/s4/prep.py),
// reels on the empty shelf cubbies, the tube on the right, Dave's floating bar. Every symbol wins with its own drawn frames (assets/anim).
import * as PIXI from './pixi.min.mjs';
const QS0 = new URLSearchParams(location.search), qs = QS0.get('rgs_url') ? new URLSearchParams(QS0.has('capture') ? 'capture' : '') : QS0;   // on Engine's server none of our own test switches exist
// ---------- Stage 6: Engine's game server (RGS). With rgs_url + sessionID every round comes from the server; without them the local books play ----------
const RGSH = (QS0.get('rgs_url') || '').trim().replace(/^https?:\/\//i, '').replace(/\/+$/, ''), SID = QS0.get('sessionID') || '', API = 1e6;
const NET = !!RGSH, REPLAY = NET && QS0.get('replay') === 'true';
const rgsUrl = p => `${/^(localhost|127\.0\.0\.1|192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(RGSH) ? 'http' : 'https'}://${RGSH}${p}`;
async function rgsCall(path, body) {
  let res; try { res = await fetch(rgsUrl(path), body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ sessionID: SID, ...body }) } : {}); } catch { throw { code: 'NETWORK' }; }
  let d = null; try { d = await res.json(); } catch { /* no body */ }
  if (!res.ok || !d) throw { code: (d && d.error) || 'HTTP_' + res.status };
  return d;
}
const netWord = e => { const c = (e && e.code) || ''; return c === 'ERR_IPB' ? 'NOT ENOUGH BALANCE' : c === 'NETWORK' ? 'CONNECTION LOST' : /ERR_IS|ERR_ATE|HTTP_401|HTTP_403/.test(c) ? 'SESSION EXPIRED' : c === 'ERR_GLE' ? 'PLAY LIMIT REACHED' : c === 'ERR_MAINTENANCE' ? 'BACK SOON' : 'PLEASE TRY AGAIN'; };
const enc = k => encodeURIComponent(QS0.get(k) || '');
const NETP = REPLAY ? rgsCall(`/bet/replay/${enc('game')}/${enc('version')}/${enc('mode')}/${enc('event')}`) : NET ? rgsCall('/wallet/authenticate', { language: QS0.get('lang') || 'en' }) : Promise.resolve(null);
NETP.catch(() => {});
const SS = { m: {}, get(k) { try { return sessionStorage.getItem(k) ?? this.m[k] ?? null; } catch { return this.m[k] ?? null; } }, set(k, v) { this.m[k] = String(v); try { sessionStorage.setItem(k, v); } catch { /* blocked */ } } };
const fatal = msg => { if (window.__loadmsg) window.__loadmsg(msg); };
// social mode: Engine's restricted words are swapped wherever text is set (any case)
let SOCIAL = QS0.get('social') === 'true'; const TEXTS = new Set(); window.__texts = () => [...TEXTS];
const SOC = [[/THIS IS A REPLAY OF A PREVIOUS ROUND\. NO BETS WILL BE PLACED\./gi, 'THIS IS A REPLAY OF A PREVIOUS ROUND. NOTHING IS PLAYED FROM YOUR BALANCE.'], [/BET REPLAY/gi, 'REPLAY'], [/BASE BET/gi, 'PLAY AMOUNT'], [/TOTAL BET COST/gi, 'TOTAL PLAY'], [/COST MULTIPLIER/gi, 'PLAY MULTIPLIER'], [/PAYOUT MULTIPLIER/gi, 'WIN MULTIPLIER'],
  [/BUY A BATCH/gi, 'PICK A BATCH'], [/\bBOUGHT\b/gi, 'CHOSEN'], [/\bBUYS\b/gi, 'PICKS'], [/\bBUYING\b/gi, 'PICKING'], [/\bBUY\b/gi, 'PICK'], [/\bPURCHASE\b/gi, 'PICK'], [/\bBETS\b/gi, 'PLAYS'], [/\bBETTING\b/gi, 'PLAYING'], [/\bBET\b/gi, 'PLAY'], [/\bWAGERS?\b/gi, 'PLAY'], [/\bGAMBL\w*/gi, 'PLAY'],
  [/\bPAYS\b/gi, 'WINS'], [/\bPAYING\b/gi, 'WINNING'], [/\bPAYOUTS?\b/gi, 'WIN'], [/\bPAY\b/gi, 'WIN'], [/\bPAID\b/gi, 'WON'], [/\bCOSTS\b/gi, 'IS'], [/\bCOST\b/gi, 'PLAY'], [/\bCASH\b/gi, 'COINS'], [/\bMONEY\b/gi, 'COINS'], [/\bSTAKE\b/gi, 'PLAY'], [/\bDEPOSIT\b/gi, 'GET COINS'], [/\bCASINO\b/gi, 'GAME'], [/\bCREDITS?\b/gi, 'COINS'], [/\bCURRENCY\b/gi, 'COINS'], [/\bWITHDRAW\w*/gi, 'COLLECT'], [/\bBE AWARDED\b/gi, 'GET'], [/\bREBET\b/gi, 'PLAY AGAIN']];
const caseLike = (m, r) => m === m.toUpperCase() ? r.toUpperCase() : m[0] === m[0].toUpperCase() ? r[0].toUpperCase() + r.slice(1).toLowerCase() : r.toLowerCase();
const socM = new Map(), soc = v => { if (!SOCIAL || !v) return v; let r = socM.get(v); if (r === undefined) { r = v; for (const [a, b] of SOC) r = r.replace(a, m => caseLike(m, b)); if (socM.size > 4000) socM.clear(); socM.set(v, r); } return r; };
{ let P = PIXI.Text.prototype, d; while (P && !(d = Object.getOwnPropertyDescriptor(P, 'text'))) P = Object.getPrototypeOf(P);
  Object.defineProperty(PIXI.Text.prototype, 'text', { configurable: true, get: d.get, set(v) { v = soc(v == null ? '' : String(v)); if (TEXTS.size < 5000) TEXTS.add(v); d.set.call(this, v); } }); }
// currency: the sign where there is one, otherwise the code after the amount
let CUR = (QS0.get('currency') || 'USD').toUpperCase();
const CURT = { USD: ['$'], CAD: ['CA$'], AUD: ['A$'], NZD: ['NZ$'], EUR: ['€'], GBP: ['£'], BRL: ['R$'], MXN: ['MX$'], SGD: ['SG$'], JPY: ['¥', 0], CNY: ['CN¥'], INR: ['₹'], KRW: ['', 0, 'KRW'], IDR: ['', 0, 'IDR'], VND: ['', 0, 'VND'], CLP: ['', 0, 'CLP'], XGC: ['', 2, 'GC'], XSC: ['', 2, 'SC'], SUSD: ['', 2, 'SC'], BTC: ['', 8, 'BTC'], ETH: ['', 6, 'ETH'], LTC: ['', 6, 'LTC'], USDT: ['', 2, 'USDT'] };
const curOf = () => CURT[CUR] || ['', 2, CUR];
const money = v => { const c = curOf(), dp = c[1] ?? 2; return (c[0] || '') + v.toLocaleString('en-US', { minimumFractionDigits: dp === 0 && Math.abs(v - Math.round(v)) > 1e-6 ? 2 : Math.min(dp, 2), maximumFractionDigits: dp === 0 ? 2 : dp }) + (c[2] ? ' ' + c[2] : ''); };
const J = u => fetch(u).then(r => { if (!r.ok) throw new Error(u); return r.json(); });
const [GEO, DES, CHM, ANIMI] = await Promise.all([J('./assets/geo.json'), J('./assets/books/design.json'), J('./assets/chars/chars.json'), J('./assets/anim/index.json').catch(() => [])]);
const TRANS = await J('./assets/chars/trans.json').catch(() => ({}));   // pose-matched act changes (tools/s6/transitions.py)
const CAP = qs.has('capture'); let VT = 0;
if (CAP && qs.get('seed')) { let z = +qs.get('seed') >>> 0; Math.random = () => { z = (z + 0x6D2B79F5) >>> 0; let t = z; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }   // repeatable test films
const PORT = qs.has('port') || (!qs.has('land') && innerHeight > innerWidth * 1.05);
const LG = GEO.land, PG = GEO.port;
{ const ff = new FontFace('Lilita', 'url(./assets/ui/Lilita.ttf)'); await ff.load(); document.fonts.add(ff); }
const app = new PIXI.Application();
await app.init({ autoStart: !CAP, resizeTo: window, background: 0x14110f, antialias: true, resolution: Math.min(2, devicePixelRatio || 1), autoDensity: true, preference: 'webgl' });
document.body.prepend(app.canvas);
const now = () => CAP ? VT : performance.now() / 1000;
const prog = v => window.__progress && window.__progress(v);
// ---------- sound: produced CC0 recordings (assets/audio, LICENCES.md). A capture logs every cue so the film gets the same sound track ----------
const SND = { ctx: null, meta: {}, buf: {}, fx: SS.get('wc_fx') !== '0', mu: SS.get('wc_mu') !== '0', fxG: null, muG: null, loops: {}, mus: null, musK: 'base', last: {} };
const SFXLOG = [], MUSLOG = []; window.__sfx = () => SFXLOG; window.__mus = () => MUSLOG;
async function sndInit() {
  if (SND.ctx || CAP) return;
  try { const C = window.AudioContext || window.webkitAudioContext; SND.ctx = new C(); } catch (e) { return; }
  const c = SND.ctx; SND.fxG = c.createGain(); SND.muG = c.createGain(); SND.fxG.connect(c.destination); SND.muG.connect(c.destination); sndGains();
  try { SND.meta = await J('./assets/audio/sounds.json'); } catch (e) { return; }
  const first = k => k.startsWith('music_base') || k === 'bubbles' || k === 'click' ? 0 : 1;
  for (const k of Object.keys(SND.meta).sort((a, b) => first(a) - first(b)))
    fetch(`./assets/audio/${SND.meta[k].file}`).then(r => r.arrayBuffer()).then(a => c.decodeAudioData(a)).then(b => { SND.buf[k] = b;
      if (k === SND.musK.replace(/^/, 'music_') && !SND.mus) music(SND.musK); if (k === 'bubbles') loop('bubbles', true, 0.5); }).catch(() => {});
}
function sndGains() { if (!SND.ctx) return; SND.fxG.gain.value = SND.fx ? 1 : 0; SND.muG.gain.value = SND.mu ? 0.8 : 0; }
const unlock = () => { sndInit(); if (SND.ctx && SND.ctx.state !== 'running') SND.ctx.resume().catch(() => {}); };
addEventListener('pointerdown', unlock); addEventListener('keydown', unlock);
document.addEventListener('visibilitychange', () => { if (SND.ctx) (document.hidden ? SND.ctx.suspend() : SND.ctx.resume()).catch(() => {}); });
const gainOf = n => (SND.meta[n] && SND.meta[n].gain) ?? 1;
function sfx(name, vol = 1, rate = 1) {
  const t = now(); if (SND.last[name] !== undefined && t - SND.last[name] < 0.06) return; SND.last[name] = t;
  if (CAP) { SFXLOG.push([+t.toFixed(3), name, vol, 0]); return; }
  const c = SND.ctx, b = SND.buf[name]; if (!c || !b || !SND.fx) return;
  const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.playbackRate.value = rate; g.gain.value = vol * gainOf(name); s.connect(g).connect(SND.fxG); s.start();
}
function loop(name, on, vol = 1) {
  const t = now(), L = SND.loops[name];
  if (CAP) { if (on && !L) SND.loops[name] = { t0: t, vol }; else if (!on && L) { SFXLOG.push([+L.t0.toFixed(3), name, L.vol, +(t - L.t0).toFixed(3)]); delete SND.loops[name]; } return; }
  const c = SND.ctx; if (!c) return;
  if (on) { if (L || !SND.buf[name]) return; const s = c.createBufferSource(), g = c.createGain(); s.buffer = SND.buf[name]; s.loop = true; g.gain.setValueAtTime(0, c.currentTime); g.gain.linearRampToValueAtTime(vol * gainOf(name), c.currentTime + 0.08); s.connect(g).connect(SND.fxG); s.start(); SND.loops[name] = { s, g }; }
  else if (L) { const tt = c.currentTime; L.g.gain.cancelScheduledValues(tt); L.g.gain.setValueAtTime(L.g.gain.value, tt); L.g.gain.linearRampToValueAtTime(0, tt + 0.15); L.s.stop(tt + 0.2); delete SND.loops[name]; }
}
function music(k) {
  if (CAP) { if (SND.musK !== k) MUSLOG.push([+now().toFixed(3), k]); SND.musK = k; return; }
  SND.musK = k; const c = SND.ctx; if (!c) return; const name = 'music_' + k, b = SND.buf[name], old = SND.mus;
  if (old && old.k === k) return;
  if (old) { const tt = c.currentTime; old.g.gain.cancelScheduledValues(tt); old.g.gain.setValueAtTime(old.g.gain.value, tt); old.g.gain.linearRampToValueAtTime(0, tt + 0.8); old.s.stop(tt + 0.9); SND.mus = null; }
  if (!b) return; const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.loop = true; g.gain.setValueAtTime(0, c.currentTime); g.gain.linearRampToValueAtTime(gainOf(name), c.currentTime + 0.8); s.connect(g).connect(SND.muG); s.start(); SND.mus = { s, g, k };
}

// ---------- loading: first screen only, then the rest streams ----------
const U = {}; let nDone = 0;
const LETTERS = 'KCBWTMLAPOG';
const list = [
  ['plate', `./assets/scene/${PORT ? 'port' : 'land'}.webp`], ['liq', './assets/tube/liq.webp'], ['hi', './assets/tube/hi.webp'],
  ...(PORT ? [['shelf', './assets/scene/port_shelf.webp'], ['glass', './assets/tube/glass_port.webp']] : []),
  ['ui_goodies_social', './assets/ui/goodies_social.webp'],
  ...['balance', 'bet', 'minus', 'plus', 'goodies', 'turbo', 'spin', 'spin_down', 'auto', 'win', 'info', 'cog', 'sound', 'sound_dim'].map(n => ['ui_' + n, `./assets/ui/${n}.webp`]),
  ...[...LETTERS].map(L => ['sym_' + L, ANIMI.includes(L) ? `./assets/anim/${L}/f0.webp` : `./assets/sym/${L}.webp`]),
];
await Promise.all(list.map(async ([k, u]) => { U[k] = await PIXI.Assets.load(u); prog(++nDone / (list.length + 3)); }));
let TUBEPIC; PIXI.Assets.load('./assets/scene/land.webp').then(t => { TUBEPIC = new PIXI.Texture({ source: t.source, frame: new PIXI.Rectangle(1296, 40, 122, 760) }); });
const PANEL = {}; const panelP = Promise.all(['board', 'goo', 'blob'].map(async n => { PANEL[n] = await PIXI.Assets.load(`./assets/panel/${n}.webp`); }));
const GD = {}; const goodiesP = Promise.all(['slow', 'high', 'overtime', 'batch', 'mystery', 'super', 'mega', 'card', 'pink', 'green', 'close', 'plank'].map(async n => { try { GD[n] = await PIXI.Assets.load(`./assets/goodies/${n}.webp`); } catch (e) {} }));
const TITLES = {}; const titlesP = Promise.all(['nice', 'big', 'mega', 'legendary', 'total', 'batch', 'max'].map(async n => { try { TITLES[n] = await PIXI.Assets.load(`./assets/titles/${n}.webp`); } catch (e) { if (n === 'max') TITLES.max = null; } }));
const ANIM = {};
async function loadAnim() { for (const L of ANIMI) ANIM[L] = await Promise.all([...Array(8)].map((_, i) => PIXI.Assets.load(`./assets/anim/${L}/f${i}.webp`))); }
const animP = loadAnim();

// ---------- videos: the room loop and the two characters (colour above, matte below) ----------
function video(src, loop) {
  const v = document.createElement('video'); v.muted = true; v.defaultMuted = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.setAttribute('muted', ''); v.loop = loop; v.preload = 'auto'; v.crossOrigin = 'anonymous'; v.src = src;
  return new Promise(res => { v.addEventListener('loadeddata', () => res(v), { once: true }); v.load(); });
}
// each character has two players of the same film, so a change of act cross-fades instead of jumping a pose in one frame (Dave 15 Dec: the cat's tail snapped)
const [bgV, cookV, catV, cookV2, catV2] = await Promise.all([video(`./assets/scene/${PORT ? 'port' : 'land'}.mp4`, true), video('./assets/chars/cook.mp4', false), video('./assets/chars/cat.mp4', false), video('./assets/chars/cook.mp4', false), video('./assets/chars/cat.mp4', false)]);
prog(1);
const vtex = v => new PIXI.Texture({ source: new PIXI.VideoSource({ resource: v, autoPlay: false, autoUpdate: true, alphaMode: 'no-premultiply-alpha' }) });
const VS = `in vec2 aPosition; in vec2 aUV; out vec2 vUV;
uniform mat3 uProjectionMatrix; uniform mat3 uWorldTransformMatrix; uniform mat3 uTransformMatrix;
void main() { mat3 mvp = uProjectionMatrix * uWorldTransformMatrix * uTransformMatrix; gl_Position = vec4((mvp * vec3(aPosition, 1.0)).xy, 0.0, 1.0); vUV = aUV; }`;
const FS = `in vec2 vUV; uniform sampler2D uTexture; uniform float uAlpha;
void main() { vec3 c = texture2D(uTexture, vUV).rgb; float a = texture2D(uTexture, vec2(vUV.x, vUV.y + 0.5)).r; a = clamp((a - 0.02) * 1.03, 0.0, 1.0); gl_FragColor = vec4(min(c, vec3(a)), a) * uAlpha; }`;
function stacked(v, w, h) {   // w x h in world units
  const tex = vtex(v);
  const geometry = new PIXI.MeshGeometry({ positions: new Float32Array([0, 0, w, 0, w, h, 0, h]), uvs: new Float32Array([0, 0, 1, 0, 1, 0.5, 0, 0.5]), indices: new Uint32Array([0, 1, 2, 0, 2, 3]) });
  const shader = PIXI.Shader.from({ gl: { vertex: VS, fragment: FS }, resources: { uTexture: tex.source, u: new PIXI.UniformGroup({ uAlpha: { value: 1, type: 'f32' } }) } });
  return new PIXI.Mesh({ geometry, shader });
}
function charLayer(actor, w, h) { const c = new PIXI.Container(); c.m = actor.vs.map(v => stacked(v, w, h)); c.addChild(...c.m); actor.L = c; actor.alph(); return c; }
// acts (seconds in the joined video: idle 0-5, clip A from 5.0, clip B from 15.04; see tools/s4/prep.py chars)
const A0 = CHM.clips.clipA_vlayers[0], B0 = CHM.clips.clipB_vlayers[0];
const ACTS = {
  cook: { idle: [0, 4.96], brow: [A0 + 3, A0 + 6], thumbs: [A0 + 6, A0 + 9.95], grin: [B0, B0 + 2.5], hide: [B0 + 2.5, B0 + 6], celebrate: [B0 + 6, B0 + 9.95] },
  cat: { idle: [0, 4.96], scratch: [A0 + 3, A0 + 6], nuts: [A0 + 6, A0 + 9.95], tilt: [B0, B0 + 2.2], stalk: [B0 + 2.3, B0 + 6], blink: [B0 + 6, B0 + 9.95] },
};
// Act changes (Dave 15 Dec: "the cat's tail is weirdly animated"). A change used to jump to a fixed time, so the pose snapped in one frame.
// Now each change waits a few frames for the moment the two pictures match best and jumps into the act at the frame that matches
// (trans.json, built from the films), comes back to the idle loop at the best-matching idle frame, and blends 3 frames between two
// near-identical pictures, so nothing is ever seen half see-through.
const XF = 0.08;
class Actor {   // live: two players of the same film, the front one shows the act; capture: want() / wantB() give exact video times
  constructor(vs, acts, tr) { this.vs = vs; this.tr = tr || {};
    this.acts = this.tr._loop ? { ...acts, idle: [this.tr._loop[1] / 24, (this.tr._loop[0] + 1) / 24] } : acts;   // the film's idle ends in a baked dissolve: loop at the matched pair instead
    this.f = 0; this.pend = null;
    this.s = { n: 'idle', v0: this.acts.idle[0], t0: 0, end: this.acts.idle[1] }; this.p = this.s; this.fade = 1; this.fs = 0;
    vs.forEach(v => { v.currentTime = 0; }); if (!CAP) vs[0].play().catch(() => {}); }
  alph() { if (!this.L) return; const u = this.fade, fr = this.L.m[this.f], bk = this.L.m[1 - this.f];
    fr.shader.resources.u.uniforms.uAlpha = 1; const b = u >= 1 ? 0 : 1 - u; bk.shader.resources.u.uniforms.uAlpha = b; bk.visible = b > 0; fr.visible = true; }
  get cur() { return this.s.n; }
  get free() { return this.s.n === 'idle' && !this.pend && !this.queued; }
  vt(s) { const [i0, i1] = this.acts.idle; return s.n === 'idle' ? i0 + ((((s.v0 - i0 + now() - s.t0) % (i1 - i0)) + (i1 - i0)) % (i1 - i0)) : Math.min(s.end, s.v0 + now() - s.t0); }
  want() { return this.vt(this.s); }
  wantB() { return this.vt(this.p); }
  frameNow() { return Math.round((CAP ? this.want() : this.vs[this.f].currentTime) * 24); }
  act(n) { const a = this.acts[n]; if (!a) return; const T = this.tr[n];
    if (!T) { this.go({ n, v0: a[0], end: a[1] }); return; }
    const e = T.entry[Math.min(T.entry.length - 1, Math.max(0, this.frameNow()))];
    if (this.s.n !== 'idle' && e[2] > 3) { this.queued = n; return; }   // no close match from inside another act: play it once that act has settled
    this.pend = { at: now() + e[0] / 24, s: { n, v0: e[1] / 24, end: T.exit[0] / 24, back: T.exit[1] / 24 } }; }
  go(st) { if (this.fade < 1) this.endFade(); this.pend = null;
    if (CAP && qs.has('actlog')) console.log('ACT', this.acts === ACTS.cat || this.tr === TRANS.cat ? 'cat' : 'cook', this.s.n, '->', st.n, (now()).toFixed(3), (this.want()).toFixed(3), '->', st.v0.toFixed(3));
    this.p = this.s; this.s = { ...st, t0: now() }; if (st.n === 'idle') this.s.end = this.acts.idle[1];
    this.f = 1 - this.f; this.fade = 0; this.gt = now(); if (this.L) this.L.setChildIndex(this.L.m[this.f], 1);
    if (CAP) this.fs = now(); else { const v = this.vs[this.f]; this.fs = null; v.addEventListener('seeked', () => { this.fs = now(); }, { once: true }); v.currentTime = st.v0; v.play().catch(() => {}); }
    this.alph(); }
  endFade() { this.fade = 1; if (!CAP) this.vs[1 - this.f].pause(); this.alph(); }
  backToIdle() { const s = this.s; this.go({ n: 'idle', v0: s.back != null ? s.back : this.acts.idle[0] }); if (this.queued) { const n = this.queued; this.queued = null; this.act(n); } }
  tick() {
    if (this.fs == null && now() - this.gt > 0.5) this.fs = now();   // a seek that never reports back
    if (this.fade < 1 && this.fs != null) { this.fade = Math.min(1, (now() - this.fs) / XF); if (this.fade >= 1) this.endFade(); else this.alph(); }
    if (this.pend && now() >= this.pend.at) { this.go(this.pend.s); return; }
    if (CAP) { if (this.s.n !== 'idle' && now() - this.s.t0 >= this.s.end - this.s.v0 - 0.02) this.backToIdle(); return; }
    const v = this.vs[this.f]; if (this.fs == null) return;
    if (this.s.n === 'idle') { if (v.currentTime >= this.acts.idle[1] - 0.02 || v.ended) { v.currentTime = this.acts.idle[0]; v.play().catch(() => {}); } }
    else if (v.currentTime >= this.s.end - 0.02 || v.ended) this.backToIdle();
  }
}
const cook = new Actor([cookV, cookV2], ACTS.cook, TRANS.cook), cat = new Actor([catV, catV2], ACTS.cat, TRANS.cat);
if (CAP && qs.has('acttest')) { const L = ['scratch', 'nuts', 'tilt', 'stalk', 'blink'], K = ['brow', 'thumbs', 'grin', 'hide', 'celebrate']; let i = 0;   // test films: every act in turn
  const dt = +(qs.get('acttest') || 4.5); let nx = 1; app.ticker.add(() => { if (now() >= nx) { nx += dt; cat.act(L[i % 5]); cook.act(K[i % 5]); i++; } }); }
{ // their noises (no words): the cat scratches, yowls, hisses and grumbles; the cook gasps and whoops
  const CS = { scratch: ['scratch', 0.9], nuts: ['yowl', 0.8], stalk: ['hiss', 0.45], tilt: ['meow', 0.55] }, KS = { celebrate: ['cheer', 0.8], hide: ['gasp', 0.7] };
  const wrap = (a, M, p) => { const f = a.act.bind(a); a.act = n => { const q = M[n]; if (q && Math.random() < p) sfx(q[0], q[1]); f(n); }; };
  wrap(cat, CS, 0.85); wrap(cook, KS, 0.9); }
if (!CAP) bgV.play().catch(() => {});
addEventListener('pointerdown', () => { for (const v of [bgV, cook.vs[cook.f], cat.vs[cat.f]]) if (v.paused) v.play().catch(() => {}); }, { once: true });

// ---------- the world ----------
const fill = new PIXI.Sprite(U.plate); fill.alpha = 0.55; fill.filters = [new PIXI.BlurFilter({ strength: 24 })]; app.stage.addChild(fill);   // beyond the picture's edges on odd screens
const world = new PIXI.Container(); app.stage.addChild(world);
const PTOP = 100; let PH = 1957;
const bg = new PIXI.Sprite(vtex(bgV)); world.addChild(bg);
const plateTop = new PIXI.Sprite(new PIXI.Texture({ source: U.plate.source, frame: new PIXI.Rectangle(0, 0, U.plate.width, 6) }));
const plateBot = new PIXI.Sprite(new PIXI.Texture({ source: U.plate.source, frame: new PIXI.Rectangle(0, U.plate.height - 36, U.plate.width, 36) }));
if (PORT) { world.addChild(plateTop, plateBot); bg.y = PTOP; }
// THE BATCH plays in the same lab at night (painted to the same layout); it streams in after the first screen
const nightS = new PIXI.Sprite(); nightS.visible = false; world.addChild(nightS); if (PORT) nightS.y = PTOP;
const NIGHT = {}; const nightP = Promise.all(PORT ? [['plate', 'night_port'], ['shelf', 'night_port_shelf']] : [['plate', 'night_land']]).then(l => Promise.all(l.map(async ([k, n]) => { try { NIGHT[k] = await PIXI.Assets.load(`./assets/scene/${n}.webp`); } catch (e) {} })))
  .then(() => { if (NIGHT.plate) nightS.texture = NIGHT.plate; });
// the cook
const CW_ = PORT ? 520 * PG.cs : 520, CH_ = PORT ? 1024 * PG.cs : 1024;
const cookM = charLayer(cook, CW_, CH_); world.addChild(cookM);
if (PORT) cookM.position.set(PG.cookx, PTOP + PG.cookfeet - 985 * PG.cs);
// the tube group, in land coordinates (moved and scaled as one piece on the phone)
const tubeG = new PIXI.Container(); world.addChild(tubeG); const SHELF = {};
const T_ = LG.tube, [PX0, PY0, PX1, PY1] = T_.px, [TX0, TX1] = T_.tx, TOP = T_.top, BOT = T_.bot, RINGS = T_.rings;
if (PORT) { const gl = new PIXI.Sprite(U.glass); gl.position.set(1130, PY0 - 20); tubeG.addChild(gl); }
const liq = new PIXI.Sprite(U.liq), hi = new PIXI.Sprite(U.hi); liq.position.set(PX0, PY0); hi.position.set(PX0, PY0);
const liqMask = new PIXI.Graphics(); tubeG.addChild(liq, hi, liqMask); liq.mask = liqMask;
const bub = new PIXI.Graphics(); tubeG.addChild(bub);
const catM = charLayer(cat, 768, 1024); catM.position.set(768, 0); tubeG.addChild(catM);   // 16 Dec: cat re-made from cat-only HeyGen clips (tools/s6/cutcat2.py); window x 768-1536 (the whole clip) so the stalk is never clipped (Dave 16 Dec: cut off at 900)
if (PORT) {
  const s = PG.cs; tubeG.scale.set(s); const by0 = PY0 - 20;
  catM.y = 45;   // the cat sits on the counter top on the phone (tail resting on it, not floating)   // the footage's floor sits on the rail line, so a tail lying flat is behind the rail, not hanging in mid-air (Dave 15 Dec)
  tubeG.position.set(PG.catx - 1130 * s, PTOP + PG.catbase - (BOT + 30 - by0) * s - by0 * s);
  const m = new PIXI.Graphics().rect(768, by0, 768, PY1 + 60 - by0).fill(0xffffff); tubeG.addChild(m); catM.mask = m;
  // the shelf art's top rows are the cabinet's base, behind the cat; only the rail and below sit in front, so the tail goes behind the rail (Dave 15 Dec)
  const shB = new PIXI.Sprite(), sh = new PIXI.Sprite(); world.addChildAt(shB, world.getChildIndex(cookM)); world.addChild(sh);   // behind the cook too: in front of him its painted wall strip cut his trousers in a straight line above the rail (Dave 16 Dec: "legs cut off too early on mobile")
  SHELF.set = (t, cut) => { shB.texture = new PIXI.Texture({ source: t.source, frame: new PIXI.Rectangle(0, 0, t.width, cut) }); shB.y = PTOP + PG.shelf[0];
    sh.texture = new PIXI.Texture({ source: t.source, frame: new PIXI.Rectangle(0, cut, t.width, t.height - cut) }); sh.y = PTOP + PG.shelf[0] + cut; };
  SHELF.set(U.shelf, 10); SHELF.s = sh;
}
// ---------- foreground props, close to the camera ----------
const fgC = new PIXI.Container(); const FG = [];
Promise.all(['beaker', 'flask'].map(n => PIXI.Assets.load(`./assets/fg/${n}.webp`))).then(([bk, fl]) => {
  const put = (tex, x, y, h, rot) => { const s = new PIXI.Sprite(tex); s.anchor.set(0.5, 1); s.scale.set(h / tex.height); s.position.set(x, y); s.rotation = rot; s.r0 = rot; s.filters = [new PIXI.BlurFilter({ strength: 2.2, quality: 2 })]; s.tint = 0xd8d0c8; fgC.addChild(s); FG.push(s); };
  if (!PORT) { put(bk, -15, 842, 230, 0.07); put(fl, 1552, 842, 230, -0.06); }
});
// ---------- reels ----------
const RG = PORT ? PG : LG, OY = PORT ? PTOP : 0;
const COLS = RG.cols, ROWS = RG.rows, PITCH = RG.pitch;
const cellW = COLS[0][1] - COLS[0][0], cellH = ROWS[0][1] - ROWS[0][0];
const cellXY = i => [(COLS[Math.floor(i / 3)][0] + COLS[Math.floor(i / 3)][1]) / 2, OY + (ROWS[i % 3][0] + ROWS[i % 3][1]) / 2];
const reelC = new PIXI.Container(); world.addChild(reelC);
const reelMask = new PIXI.Graphics(); for (const [a, b] of COLS) for (const [c, d] of ROWS) reelMask.rect(a, OY + c, b - a, d - c); reelMask.fill(0xffffff); world.addChild(reelMask); reelC.mask = reelMask;
const winC = new PIXI.Container(); world.addChild(winC);
if (!PORT) world.setChildIndex(cookM, world.getChildIndex(winC) - 1);   // the cook stands in front of the reel frame, as in the footage: his thumb and clipboard thrust passes over the first column, never cut off (Dave 15 Dec)
if (!PORT) world.addChildAt(catM, world.getChildIndex(winC));   // the cat too: its tail swings left and its leap up the tube crosses the last column, which hid behind the symbols (Dave 16 Dec)
world.addChild(fgC);           // drawn wins above the reels (lifted symbols are not clipped)
const lineC = new PIXI.Container(); world.addChild(lineC);
// winning symbols are drawn IN FRONT of the slime line (Dave 16 Dec: the joint blobs sat on the symbols and hid their win animation); the
// amount tags sit above both. winTop holds a copy of each lit cell's sprite, kept in step with it every frame (syncTop).
const winTop = new PIXI.Container(); world.addChild(winTop); const tagC = new PIXI.Container(); world.addChild(tagC);
const WTOP = [];
function clearLines() { lineC.removeChildren(); tagC.removeChildren(); LINES.length = 0; }
function syncTop() { for (const { src, cp } of WTOP) { cp.texture = src.texture; cp.scale.copyFrom(src.scale); cp.rotation = src.rotation; cp.visible = src.visible; const g = src.getGlobalPosition(); const l = winTop.toLocal(g); cp.position.copyFrom(l); let k = 1; for (let o = src.parent; o && o !== world; o = o.parent) k *= o.scale.x; cp.scale.set(src.scale.x * k, src.scale.y * k); } }
const SYMFIT = 0.97;
function fitSym(s, L) { const tex = U['sym_' + L]; s.texture = tex; const k = Math.min(cellW * SYMFIT / tex.width, cellH * SYMFIT / tex.height); s.scale.set(k); s.k = k; }
const blurF = new PIXI.BlurFilter({ strengthX: 0, strengthY: 10, quality: 2 });
const REELS = COLS.map((col, c) => { const cont = new PIXI.Container(); reelC.addChild(cont); return { c, cont, sprites: [], strip: [], n: 0, p: 0, t0: 0, T: 0, state: 'still' }; });
const FILLER = 'GOAPLMBCKGOAPLGOAPLMMBW';
const rndSym = () => FILLER[Math.floor(Math.random() * FILLER.length)];
let shown = qs.get('board') || 'KMGTOBWAPLCGOAP';
function setStrip(R, strip, n) {
  R.strip = strip; R.n = n;
  while (R.sprites.length < strip.length) { const s = new PIXI.Sprite(); s.anchor.set(0.5); R.cont.addChild(s); R.sprites.push(s); }
  R.sprites.forEach((s, j) => { s.visible = j < strip.length; if (j < strip.length) fitSym(s, strip[j]); });
}
for (const R of REELS) setStrip(R, [...shown.slice(R.c * 3, R.c * 3 + 3)], 0);
function layReel(R) {
  const cx = (COLS[R.c][0] + COLS[R.c][1]) / 2, cy0 = OY + (ROWS[0][0] + ROWS[0][1]) / 2;
  R.sprites.forEach((s, j) => { if (j >= R.strip.length) return; s.position.set(cx, cy0 + ((j - R.n) + R.p) * PITCH); });
}
REELS.forEach(layReel);
function reelPos(R, now) {     // render.py's spin: a small wind-up, the run, an overshoot that settles
  if (R.state !== 'spin') return;
  const u = (now - R.t0) / R.T, D = R.n;
  if (u < 0) { R.p = 0; return; }
  if (u >= 1) { R.p = D; R.state = 'still'; R.cont.filters = null; setStrip(R, R.strip.slice(0, 3), 0); R.p = 0; R.onStop && R.onStop(); return; }
  if (u < 0.10) { R.p = -0.12 * Math.sin(Math.PI * u / 0.10); R.cont.filters = null; return; }
  const q = (u - 0.10) / 0.90;
  if (q < 0.84) { R.p = D * q / 0.84; R.cont.filters = [blurF]; return; }
  const v = (q - 0.84) / 0.16; R.p = D + 0.16 * Math.sin(Math.PI * v) * (1 - v) ** 1.5; R.cont.filters = null;
}
// ---------- the tube: liquid level, colour, bubbles ----------
const LEVELS = [BOT - 8, RINGS[0][0] - 6, RINGS[1][0] - 6, RINGS[2][0] - 6, RINGS[3][0] - 6, TOP + 4];
const RINGCOL = [0x46e83c, 0x24d6be, 0x3c78fa, 0xaa50eb, 0xffcd28, 0xffffff];
const TUBE = { y: LEVELS[0], to: LEVELS[0], col: RINGCOL[0], fizz: 0, burst: -9 };
const lerpC = (a, b, t) => { const c = k => Math.round(((a >> k) & 255) + (((b >> k) & 255) - ((a >> k) & 255)) * t); return (c(16) << 16) | (c(8) << 8) | c(0); };
const BUBS = [...Array(18)].map(() => ({ x: TX0 + 8 + Math.random() * (TX1 - TX0 - 16), ph: Math.random(), sp: 60 + Math.random() * 60, r: 2 + Math.random() * 2.5, w: Math.random() * 6.28 }));
const DROPS = [...Array(60)].map(() => ({ a: -Math.PI * (0.05 + Math.random() * 0.9), v: 260 + Math.random() * 440, r: 4 + Math.random() * 7, d: Math.random() * 0.3 }));
const GB = BOT - 62;   // the glass's bottom edge in the painting (the gold ring above the burner)
const inRing = (y, pad = 0) => RINGS.some(([a, b]) => a - pad <= y && y <= b + pad);
function drawTube(now, dt) {
  TUBE.y += (TUBE.to - TUBE.y) * Math.min(1, dt * 4.5);
  const lv = TUBE.y + Math.sin(now * 5.3) * 1.2;
  liq.tint = TUBE.col; hi.tint = 0xffffff;
  liqMask.clear().rect(PX0, lv, PX1 - PX0, PY1 - lv).fill(0xffffff); hi.mask = null;
  const light = lerpC(TUBE.col, 0xffffff, 0.6), ink = 0x181014;
  bub.clear();
  const span = GB - lv, sp = 1 + TUBE.fizz * 2.2;   // bubbles rise from the glass's own bottom (the gold ring at y 708), never over the burner and base below it (Dave 15 Dec: flicker at the tube's base in the bonus)
  if (span > 14) for (const b of BUBS) {
    const y = GB - ((b.ph * span + now * b.sp * sp) % span), x = b.x + 2.5 * Math.sin(now * 4 + b.w), r = b.r * Math.min(1, (GB - y) / 14);   // each bubble grows in from nothing: no pop
    if (y < lv + 6 || r < 0.8 || inRing(y, b.r + 2)) continue;
    bub.circle(x, y, r).fill(light).stroke({ color: ink, width: 1 }); bub.circle(x - r * 0.3, y - r * 0.3, r * 0.28).fill(0xffffff);
  }
  if (lv < GB - 3 && !inRing(lv, 4)) {
    bub.ellipse((TX0 + TX1) / 2, lv, (TX1 - TX0) / 2 - 0.5, 4.5).fill(light).stroke({ color: ink, width: 1.3 });
    for (let i = 0; i < 5; i++) bub.circle(TX0 + 8 + i * (TX1 - TX0 - 16) / 4 + 3 * Math.sin(now * 6 + i), lv - 3, 2.2 + 0.8 * Math.sin(now * 7 + i * 2)).fill(0xffffff).stroke({ color: ink, width: 1 });
  }
  const u = (now - TUBE.burst) / 1.2;
  if (u >= 0 && u < 1) {
    const cx = (TX0 + TX1) / 2, cy = TOP - 10;
    for (const d of DROPS) { const uu = u - d.d; if (uu < 0) continue; const r = d.r * (1 - uu * 0.6); if (r > 1) bub.circle(cx + Math.cos(d.a) * d.v * uu, cy + Math.sin(d.a) * d.v * uu + 900 * uu * uu, r).fill({ color: uu < 0.6 ? light : TUBE.col, alpha: uu < 0.6 ? 1 : 1 - uu }).stroke({ color: ink, width: 1, alpha: 1 - uu * 0.5 }); }
  }
}
// ---------- money, books, mode ----------
const MODES = DES.modes; let MODE = qs.get('mode') || (!CAP && SS.get('wc_mode')) || 'HIGH_HEAT'; if (!MODES[MODE] || MODES[MODE].cost > 3 && MODE !== 'OVERTIME') MODE = 'HIGH_HEAT';
const BK = {};
async function books(m) { if (NET) return null; if (!BK[m]) { const b = await J(`./assets/books/${m}.json`); b.T = b.books.reduce((q, x) => q + BigInt(x.weight), 0n); BK[m] = b; } return BK[m]; }
await books(MODE);
const FORCE = (qs.get('books') || '').split(',').filter(Boolean).map(Number); let forceI = 0;
function pickBook(m) {
  const B_ = BK[m]; if (forceI < FORCE.length) { const id = FORCE[forceI++]; const f = B_.books.find(b => b.id === id); if (f) return f; }
  let r = BigInt(Math.floor(Math.random() * 2 ** 31)) * B_.T / 2147483648n;
  for (const b of B_.books) { r -= BigInt(b.weight); if (r < 0n) return b; }
  return B_.books[B_.books.length - 1];
}
const BETS = [0.1, 0.2, 0.4, 0.6, 1, 2, 4, 6, 10, 20, 50, 100];
let JUR = {}, AUTH = null, REPB = null;
try { const r = await NETP; if (REPLAY) REPB = r; else AUTH = r; } catch (e) { fatal(REPLAY ? 'REPLAY NOT FOUND' : netWord(e)); console.warn('server: ' + ((e && e.code) || e)); await new Promise(() => {}); }   // the notice stays up; nothing further runs
if (AUTH) { JUR = (AUTH.config && AUTH.config.jurisdiction) || {}; CUR = ((AUTH.balance && AUTH.balance.currency) || CUR).toUpperCase(); const bl = AUTH.config && AUTH.config.betLevels; if (bl && bl.length) BETS.splice(0, 99, ...bl.map(v => v / API)); }
if (JUR.socialCasino) SOCIAL = true;
const DEFI = AUTH && AUTH.config && AUTH.config.betLevels ? Math.max(0, AUTH.config.betLevels.indexOf(AUTH.config.defaultBetLevel)) : 4;
const G = { bal: AUTH ? AUTH.balance.amount / API : CAP ? 1000 : +(SS.get('wc_bal') ?? 1000), betI: Math.min(BETS.length - 1, CAP ? DEFI : +(SS.get('wc_bet') ?? DEFI)), turbo: !CAP && SS.get('wc_turbo') === '1', auto: 0, busy: false, win: 0, shownWin: 0, inBatch: false, pours: 0, buy: null };
const bet = () => BETS[G.betI];
const STYLE = { SLOW_COOK: 'SLOW COOK', HIGH_HEAT: 'HIGH HEAT', OVERTIME: 'OVERTIME' };
// ---------- the bar ----------
const LAB = 0xbeffa0;
const TXT = (px, fill = 0xffffff, stroke = 0x142814) => { const t = new PIXI.Text({ text: '', style: { fontFamily: 'Lilita', fontSize: px, fill, stroke: { color: stroke, width: Math.max(2, px / 5.5), join: 'round' }, dropShadow: { color: 0x000000, alpha: 0.45, blur: 0, distance: px * 0.08, angle: Math.PI / 2 } } }); t.anchor.set(0.5); return t; };
const barC = new PIXI.Container(); app.stage.addChild(barC);
const modalC = new PIXI.Container(); app.stage.addChild(modalC);   // splash and intro cards: above everything, they wait for a tap
const BTN = {};   // 21 Dec 2026: the disabled flag is s.dis, not s.off (s.off is PixiJS's own off() method, always truthy, so SPIN, TURBO, AUTO and the menu icons ignored clicks)
function button(name, tex, cx, cy, w, onTap) {
  const s = new PIXI.Sprite(U['ui_' + tex]); s.anchor.set(0.5); s.position.set(cx, cy); const k = w / s.texture.width, fx = name === 'spin' ? -1 : 1; s.scale.set(k * fx, k); s.k = k; barC.addChild(s);
  if (onTap) {
    s.eventMode = 'static'; s.cursor = 'pointer';
    s.on('pointerdown', () => { if (s.dis) return; s.scale.set(k * 0.92 * fx, k * 0.92); s.tint = 0xd8d8d8; if (name === 'spin') s.texture = U.ui_spin_down; });
    const up = () => { s.scale.set(k * fx, k); s.tint = s.dis ? 0x777777 : 0xffffff; if (name === 'spin') s.texture = U.ui_spin; };
    s.on('pointerup', () => { up(); if (!s.dis) { if (name !== 'spin' && name !== 'minus' && name !== 'plus') sfx('click', 0.5); onTap(); } }); s.on('pointerupoutside', up);
  }
  BTN[name] = s; return s;
}
const enable = (name, on) => { const s = BTN[name]; if (!s) return; s.dis = !on; s.tint = on ? 0xffffff : 0x777777; s.alpha = on ? 1 : 0.75; };
const LBL = {};
function label(key, s, x, y, px, fill = 0xffffff) { const t = TXT(px, fill); t.text = s; t.position.set(x, y); barC.addChild(t); LBL[key] = t; return t; }
const MENU = { info: () => openRules(), cog: () => openSettings(), sound: () => setSound(!(SND.fx || SND.mu), !(SND.fx || SND.mu)) };
function buildBar() {
  barC.removeChildren(); const q = PORT ? Math.sqrt(0.85) : 0.85;
  const tapBet = d => () => { if (G.busy) return; G.betI = Math.max(0, Math.min(BETS.length - 1, G.betI + d)); SS.set('wc_bet', G.betI); sfx('tap', 0.6); updBar(); };
  if (!PORT && COMPACT) {
    // short landscape screens (the reviewers' 400x225, less Engine's title strip): the same pieces on an 800-wide row filling the screen width,
    // the three small icons moved to the top-right corner, so every number is about twice the size it would be on the full bar
    const y = 410, k = barC.scale.x;
    button('balance', 'balance', 69, y, 126); button('bet', 'bet', 222, y, 124);
    button('minus', 'minus', 160, y, 40, tapBet(-1)); button('plus', 'plus', 284, y, 40, tapBet(1));
    button('goodies', 'goodies', 358, y, 100, () => goodiesTap());
    button('turbo', 'turbo', 444, y, 60, toggleTurbo); button('spin', 'spin', 524, y - 4, 92, () => spinTap());
    button('auto', 'auto', 604, y, 60, toggleAuto); button('win', 'win', 718, y, 150);
    const W = app.screen.width, ix = i => (W - barC.x) / k - 26 - 44 * (2 - i), iy = (18 - barC.y) / k;
    ['info', 'cog', 'sound'].forEach((n, i) => button(n, n, ix(i), iy, 36, MENU[n]));
    label('balL', 'BALANCE', 69, y - 12, 12, LAB); label('bal', '', 69, y + 8, 23);
    label('betL', 'BET', 222, y - 11, 11, LAB); label('bet', '', 222, y + 7, 20);
    label('turboL', 'TURBO', 453, y + 1, 10); label('autoL', 'AUTO', 613, y + 1, 10);
    label('winL', 'WIN', 718, y - 14, 12, LAB); label('win', '', 718, y + 8, 26);
    label('spinN', '', 524, y - 4, 26); LBL.spinN.visible = false;
  } else if (!PORT) {
    const y = 660;
    button('balance', 'balance', 118, y, 156 * q); button('bet', 'bet', 300, y, 148 * q);
    button('minus', 'minus', 236, y, 56 * q, tapBet(-1)); button('plus', 'plus', 364, y, 56 * q, tapBet(1));
    button('goodies', 'goodies', 466, y, 140 * q, () => goodiesTap());
    button('turbo', 'turbo', 588, y, 96 * q, toggleTurbo); button('spin', 'spin', 706, y - 6, 140 * q, () => spinTap());
    button('auto', 'auto', 824, y, 96 * q, toggleAuto); button('win', 'win', 972, y, 176 * q);
    ['info', 'cog', 'sound'].forEach((n, i) => button(n, n, 1178 + 36 * i, y, 28, MENU[n]));
    label('balL', 'BALANCE', 118, y - 13 * q, 14 * q, LAB); label('bal', '', 118, y + 9 * q, 26 * q);
    label('betL', 'BET', 300, y - 13 * q, 14 * q, LAB); label('bet', '', 300, y + 9 * q, 26 * q);
    label('turboL', 'TURBO', 599, y + 1, 15 * q); label('autoL', 'AUTO', 834, y + 1, 15 * q);
    label('winL', 'WIN', 972, y - 14 * q, 14 * q, LAB); label('win', '', 972, y + 9 * q, 29 * q);
    label('spinN', '', 706, y - 6, 34 * q); LBL.spinN.visible = false;
  } else {
    const R = 1310, yA = R + (PH - R) * 0.30, yB = R + (PH - R) * 0.66;
    button('balance', 'balance', 180, yA, 330 * q); button('goodies', 'goodies', 512, yA, 236 * q, () => goodiesTap()); button('win', 'win', 844, yA, 340 * q);
    button('minus', 'minus', 88, yB, 118 * q, tapBet(-1)); button('bet', 'bet', 250, yB, 250 * q); button('plus', 'plus', 412, yB, 118 * q, tapBet(1));
    button('turbo', 'turbo', 590, yB - 80, 176 * q, toggleTurbo); button('auto', 'auto', 590, yB + 80, 176 * q, toggleAuto); button('spin', 'spin', 840, yB, 290 * q, () => spinTap());
    ['info', 'cog', 'sound'].forEach((n, i) => button(n, n, 800 + 84 * i, 50, 64, MENU[n]));
    label('balL', 'BALANCE', 180, yA - 28 * q, 30 * q, LAB); label('bal', '', 180, yA + 20 * q, 54 * q);
    label('winL', 'WIN', 844, yA - 30 * q, 30 * q, LAB); label('win', '', 844, yA + 20 * q, 60 * q);
    label('betL', 'BET', 250, yB - 21 * q, 24 * q, LAB); label('bet', '', 250, yB + 12 * q, 44 * q);
    label('turboL', 'TURBO', 612, yB - 79, 26 * q); label('autoL', 'AUTO', 612, yB + 81, 26 * q);
    label('spinN', '', 840, yB, 80 * q); LBL.spinN.visible = false;
  }
  if (JUR.disabledTurbo) { BTN.turbo.visible = false; LBL.turboL.visible = false; }
  if (JUR.disabledAutoplay) { BTN.auto.visible = false; LBL.autoL.visible = false; }
  if (REPLAY) for (const n of ['balance', 'bet', 'minus', 'plus', 'goodies', 'turbo', 'auto', 'spin']) if (BTN[n]) BTN[n].visible = false;
  if (REPLAY) for (const n of ['balL', 'bal', 'betL', 'bet', 'turboL', 'autoL', 'spinN']) if (LBL[n]) LBL[n].visible = false;
  if (BTN.sound) BTN.sound.alpha = SND.fx || SND.mu ? 1 : 0.4;
  if (SOCIAL && U.ui_goodies_social) BTN.goodies.texture = U.ui_goodies_social;
  { const g = BTN.goodies; label('style', '', g.x, g.y - g.height * 0.62, PORT ? 22 : COMPACT ? 11 : 12, 0xffe066); }
  if (G.inBatch) {          // in the batch the GOODIES button becomes the pours counter: three potion drops, lit = pours left
    const g = BTN.goodies, gw = g.width, pc = new PIXI.Container(); pc.position.copyFrom(g.position); g.visible = false; barC.addChild(pc);
    const tg = new PIXI.Sprite(BA.tag); tg.anchor.set(0.5); tg.scale.set(gw * 1.08 / BA.tag.width); pc.addChild(tg);
    const lb = TXT(PORT ? 24 : 13, LAB); lb.text = 'POURS'; lb.position.set(0, -tg.height * 0.27); pc.addChild(lb);
    BTN.drops = [0, 1, 2].map(i => { const d = new PIXI.Sprite(BA.drop); d.anchor.set(0.5); d.scale.set(tg.height * 0.42 / BA.drop.height); d.position.set((i - 1) * gw * 0.2, tg.height * 0.1); pc.addChild(d); return d; });
  } else BTN.drops = null;
  updBar();
}
function fitText(t, maxW) { t.scale.set(1); if (t.width > maxW) t.scale.set(maxW / t.width); }
function updBar() {
  if (!LBL.bal) return;
  LBL.bal.text = money(G.bal); LBL.bet.text = money(bet() * MODES[G.buy || MODE].cost); LBL.win.text = money(G.shownWin);
  LBL.betL.text = G.buy ? BUYNAME[G.buy] : 'BET'; fitText(LBL.betL, COMPACT ? 76 : (PORT ? 200 : 110) * (PORT ? 1 : 0.85));
  LBL.style.text = G.inBatch ? '' : STYLE[MODE] || ''; LBL.style.visible = !G.inBatch;
  if (BTN.drops) BTN.drops.forEach((d, i) => { const on = i < G.pours; d.tint = on ? 0xffffff : 0x404040; d.alpha = on ? 1 : 0.6; });
  const q = PORT ? 1 : 0.85; if (COMPACT) { fitText(LBL.bal, 112); fitText(LBL.win, 136); fitText(LBL.bet, 70); } else { fitText(LBL.bal, (PORT ? 290 : 140) * q); fitText(LBL.win, (PORT ? 300 : 160) * q); fitText(LBL.bet, PORT ? 200 * q : 78); }
  BTN.turbo.tint = G.turbo ? 0xfff2a0 : 0xffffff; LBL.turboL.style.fill = G.turbo ? 0xffe066 : 0xffffff;
  LBL.spinN.visible = G.auto > 0; LBL.spinN.text = String(G.auto);
  for (const n of ['minus', 'plus', 'goodies']) enable(n, !G.busy && G.auto === 0);
}
function toggleTurbo() { G.turbo = !G.turbo; sfx('click', 0.5); updBar(); }
function toggleAuto() { if (G.auto > 0) { G.auto = 0; updBar(); return; } G.auto = 10; updBar(); if (!G.busy) spin(); }
function spinTap() { if (G.auto > 0) { G.auto = 0; updBar(); return; } if (G.busy) { G.skip = true; return; } spin(); }
addEventListener('keydown', e => { if (e.code !== 'Space') return; e.preventDefault(); if (e.repeat || JUR.disabledSpacebar || REPLAY || menuOpen || PANEL_OPEN.n) return; spinTap(); });
// ---------- toasts, banners ----------
const topC = new PIXI.Container(); app.stage.addChildAt(topC, app.stage.getChildIndex(barC));   // banners sit under the bar: no callout ever covers the HUD
function toast(s) { const t = TXT(PORT ? 40 : 30); t.text = s; t.position.set(app.screen.width / 2, app.screen.height * 0.42); topC.addChild(t); const t0 = now(); const f = () => { const u = (now() - t0) / 1.4; t.alpha = 1 - Math.max(0, u - 0.6) / 0.4; t.y -= 0.3; if (u >= 1) { app.ticker.remove(f); t.destroy(); } }; app.ticker.add(f); }
// ---------- layout ----------
let COMPACT = false;
const LVY = 40;
function layout() {
  const W = app.screen.width, H = app.screen.height;
  if (!PORT) {
    const k = Math.min(W / 1536, H / 864); world.scale.set(k);
    world.position.set((W - 1536 * k) / 2, (H - 864 * k) / 2 - LVY * k);   // scene rows LVY..LVY+864: the painted title sign (rows 75-198) always whole (Dave 15 Dec)
    const kb = 864 * k / 720; COMPACT = kb < 0.7;   // up to the reviewers' 800x450: the full-width bar
    if (COMPACT) { const kc = W / 800; barC.scale.set(kc); barC.position.set(0, H - 450 * kc); }
    else { barC.scale.set(kb); barC.position.set((W - 1280 * kb) / 2, (H - 720 * kb) / 2); }
  } else {
    PH = Math.max(1840, Math.round(1024 * H / W)); /* short phones (390x664): the scene shrinks a little so the bar keeps its room */ const k = Math.min(W / 1024, H / PH); world.scale.set(k); world.position.set((W - 1024 * k) / 2, (H - PH * k) / 2);
    plateTop.position.set(0, 0); plateTop.width = 1024; plateTop.height = PTOP; plateBot.position.set(0, PTOP + 1536); plateBot.width = 1024; plateBot.height = Math.max(0, PH - PTOP - 1536);
    barC.scale.set(k); barC.position.copyFrom(world.position);
  }
  const kf = Math.max(W / fill.texture.width, H / fill.texture.height); fill.scale.set(kf); fill.position.set((W - fill.texture.width * kf) / 2, (H - fill.texture.height * kf) / 2);
  buildBar();
}
layout(); addEventListener('resize', () => setTimeout(layout, 50));
// ---------- timing helpers ----------
const sp = () => G.turbo ? 0.55 : 1;
const after = (s, fn) => { const t0 = now(); const f = () => { if (now() - t0 >= s) { app.ticker.remove(f); fn(); } }; app.ticker.add(f); };
const wait = s => new Promise(r => { const t0 = now(), d = s * sp(); const f = () => { if (now() - t0 >= d || (G.skip && s < 5)) { app.ticker.remove(f); r(); } }; app.ticker.add(f); });
const waitTap = () => CAP ? wait(1.8 / sp()) : new Promise(r => { const f = () => { removeEventListener('pointerdown', f); removeEventListener('keydown', f); r(); }; setTimeout(() => { addEventListener('pointerdown', f); addEventListener('keydown', f); }, 250); });
// ---------- the spin ----------
async function spinReels(board) {
  G.skip = false;
  const t0 = now(), tb = board.length ? board : shown, k = sp();
  const timerReels = [...Array(5)].map((_, c) => [0, 1, 2].some(r => tb[c * 3 + r] === 'T'));
  // anticipation: two timers down and reels still to stop -> those reels run on while the cat paws at the glass
  let landed = 0, antic = -1; const stops = [];
  for (let c = 0; c < 5; c++) {
    let T = (G.turbo ? 0.5 + 0.07 * c : 0.95 + 0.16 * c);
    if (antic >= 0) T += (G.turbo ? 0.45 : 0.85) * (c - antic + 1);
    stops.push(T); if (timerReels[c]) landed++; if (landed === 2 && antic < 0 && c < 4) antic = c + 1;
  }
  const done = REELS.map((R, c) => new Promise(res => {
    const n = 10 + 3 * c + (antic >= 0 && c >= antic ? 6 * (c - antic + 1) : 0);
    const nw = [...board.slice(c * 3, c * 3 + 3)], old = [...shown.slice(c * 3, c * 3 + 3)];
    const strip = [...nw, ...[...Array(n - 3)].map(rndSym), ...old];
    setStrip(R, strip, n); R.p = 0; R.t0 = t0 + 0.07 * c * k; R.T = stops[c]; R.state = 'spin';
    R.onStop = () => { R.onStop = null; onReelStop(c, board); res(); };
  }));
  loop('reelspin', true, 0.55);
  if (antic >= 0) after((stops[antic - 1] + 0.07 * (antic - 1)) * k, () => { sfx('anticip', 0.9); TUBE.fizz = 1; cat.act('scratch'); if (cook.free) cook.act('hide'); });
  await Promise.all(done); loop('reelspin', false); shown = board; TUBE.fizz = 0;
}
let stopTimers = 0;
function onReelStop(c, board) {
  sfx('reelstop' + (1 + c), 0.75);
  for (let r = 0; r < 3; r++) if (board[c * 3 + r] === 'W') ANIMS.push({ s: cellSprite(c * 3 + r), L: 'W', t0: now(), dur: 0.6, lift: 0.08 });
  for (let r = 0; r < 3; r++) if (board[c * 3 + r] === 'T') { stopTimers++; TUBE.to = LEVELS[Math.min(stopTimers, 5)]; popTimer(c * 3 + r); sfx(stopTimers >= 3 ? 'trigger' : 'drop', stopTimers >= 3 ? 0.9 : 0.8, 0.9 + 0.12 * stopTimers); }
}
const ANIMS = [];                     // [sprite, letter, t0, mode]
function cellSprite(i) { const R = REELS[Math.floor(i / 3)]; return R.sprites[i % 3]; }
function popTimer(i) { ANIMS.push({ s: cellSprite(i), L: 'T', t0: now(), dur: 0.7, lift: 0.12 }); }
function playCell(i, dur = 0.75, lift = 0.08) { const s = cellSprite(i); ANIMS.push({ s, L: shown[i], t0: now(), dur, lift }); }
function tickAnims(t) {
  for (let j = ANIMS.length - 1; j >= 0; j--) {
    const a = ANIMS[j], u = (t - a.t0) / a.dur, s = a.s;
    if (u >= 1) { s.scale.set(s.k); fitSym(s, a.L); ANIMS.splice(j, 1); continue; }
    const fr = ANIM[a.L]; if (fr) { s.texture = fr[Math.min(7, Math.floor(u * 8))]; s.scale.set(s.k * U['sym_' + a.L].width / s.texture.width); }
    // lift before, settle after (the drawn frames carry the motion; this only raises it off the shelf)
    const l = u < 0.12 ? -0.04 * Math.sin(Math.PI * u / 0.12) : u < 0.8 ? a.lift * Math.sin(Math.PI * (u - 0.12) / 0.68 / 2 + 0.0) : a.lift * (1 - (u - 0.8) / 0.2);
    const base = s.scale.x; s.scale.set(base * (1 + Math.max(-0.05, l)));
  }
}
function dimAll(keep) { winTop.removeChildren(); WTOP.length = 0; REELS.forEach((R, c) => R.sprites.slice(0, 3).forEach((s, r) => { const on = keep && keep.has(c * 3 + r); s.tint = keep && !on ? 0x5a5a5a : 0xffffff; if (on) { const cp = new PIXI.Sprite(s.texture); cp.anchor.copyFrom(s.anchor); winTop.addChild(cp); WTOP.push({ src: s, cp }); } })); syncTop(); }
// paylines: a painted-ink line through the cells with the line's own amount on it (art pass replaces the stroke with the chalk strip)
const LINES = [];   // live slime ropes, animated by the main ticker
function drawLine(cells, amount, keep) {   // a rope of the lab's green slime through the winning cells, poured in from the left, blobs on the joints
  if (!keep) clearLines();
  const pts = cells.map(cellXY);
  const ext = (a, b, d) => [a[0] + (a[0] - b[0]) / Math.hypot(a[0] - b[0], a[1] - b[1]) * d, a[1] + (a[1] - b[1]) / Math.hypot(a[0] - b[0], a[1] - b[1]) * d];
  const P = [ext(pts[0], pts[1], cellW * 0.42), ...pts, ext(pts[pts.length - 1], pts[pts.length - 2], cellW * 0.42)];
  const thick = PORT ? 50 : 42, segs = [], t0 = now(), L = P.length - 1;
  for (let i = 0; i < L; i++) {
    const [x0, y0] = P[i], [x1, y1] = P[i + 1], len = Math.hypot(x1 - x0, y1 - y0);
    const g = new PIXI.Sprite(PANEL.goo); g.anchor.set(0, 0.5); g.position.set(x0, y0); g.rotation = Math.atan2(y1 - y0, x1 - x0);
    g.full = (len + thick * 0.6) / g.texture.width; g.scale.set(0, thick / g.texture.height); g.x -= Math.cos(g.rotation) * thick * 0.3; g.y -= Math.sin(g.rotation) * thick * 0.3; lineC.addChild(g); segs.push(g);
  }
  for (const p of pts) { const bl = new PIXI.Sprite(PANEL.blob); bl.anchor.set(0.5); bl.position.set(...p); bl.k = thick * 1.5 / bl.texture.width; bl.scale.set(0); lineC.addChild(bl); segs.push(bl); }
  LINES.push({ segs, t0, L });
  if (amount != null) tagC.addChild(amountTag(amount, pts[Math.floor((pts.length - 1) / 2)]));
}
function tickLines(t) {
  for (const { segs, t0, L } of LINES) { const u = Math.min(1, (t - t0) / 0.28);
    segs.forEach((g, i) => { if (i < L) { const v = Math.max(0, Math.min(1, u * L - i)); g.scale.x = g.full * v; } else { const j = i - L, v = Math.max(0, Math.min(1, u * L - j - 0.5)); g.scale.set(g.k * (v < 1 ? v * 1.2 : 1 + 0.06 * Math.sin(t * 6 + j))); } }); }
}
function amountTag(amount, m) {
  const c = new PIXI.Container(), pl = new PIXI.Sprite(U.ui_win); pl.anchor.set(0.5); const w = cellW * 1.25; pl.scale.set(w / pl.texture.width); c.addChild(pl);
  const t = TXT(PORT ? 50 : 38); t.text = money(amount); t.y = 2; if (t.width > w * 0.82) t.scale.set(w * 0.82 / t.width); c.addChild(t);
  c.position.set(m[0], m[1] + cellH * 0.36); popIn(c); return c;
}
function popIn(o, d = 0.32) { const t0 = now(), k = o.scale.x; const f = () => { if (o.destroyed) { app.ticker.remove(f); return; } const u = Math.min(1, (now() - t0) / d); o.scale.set(k * (u < 0.6 ? 0.4 + u / 0.6 * 0.75 : 1.15 - (u - 0.6) / 0.4 * 0.15)); if (u >= 1) app.ticker.remove(f); }; app.ticker.add(f); }
function countTo(v, dur) { const a = G.shownWin, t0 = now(); if (dur * sp() > 0.6 && v > a) loop('rollup', true, 0.6); return new Promise(r => { const f = () => { const u = Math.min(1, (now() - t0) / (dur * sp())); G.shownWin = a + (v - a) * (1 - (1 - u) ** 2); updBar(); if (u >= 1 || G.skip) { G.shownWin = v; updBar(); app.ticker.remove(f); loop('rollup', false); r(); } }; app.ticker.add(f); }); }
const lineCells = (li, n) => [...Array(n)].map((_, c) => c * 3 + DES.lines[li][c]);
async function showWins(ev, b) {
  const lines = ev.lines || [], tc = ev.timerCells || [];
  if (!lines.length && !(ev.timerPay > 0)) return;
  const all = new Set(); lines.forEach(([li, , n]) => lineCells(li, n).forEach(i => all.add(i))); if (ev.timerPay > 0) tc.forEach(i => all.add(i));
  dimAll(all); for (const i of all) playCell(i, 0.8, 0.1); sfx('win_line', 0.9);
  clearLines(); for (const [li, , n] of lines) drawLine(lineCells(li, n), null, true);
  if (ev.win < 250) countTo(ev.win / 10 * b, 0.9);
  await wait(0.85);
  if (ev.win >= 250) return;            // a banner win: the sign takes over straight after the first flash
  if (lines.length > 1 || ev.timerPay > 0) {
    for (const [li, L, n, p] of lines.slice(0, 6)) { if (G.skip) break; sfx('win_line', 0.55, 1 + 0.05 * li % 3); const cs = lineCells(li, n); dimAll(new Set(cs)); drawLine(cs, p / 10 * b); cs.forEach(i => playCell(i, 0.7, 0.07)); await wait(0.8); }
    if (ev.timerPay > 0 && !G.skip) { dimAll(new Set(tc)); clearLines(); tc.forEach(i => playCell(i, 0.7, 0.12)); tagC.addChild(amountTag(ev.timerPay / 10 * b, cellXY(tc[1] ?? tc[0]))); await wait(0.8); }
  } else { const [li, , n, p] = lines[0]; drawLine(lineCells(li, n), p / 10 * b); await wait(0.5); }
}
// ---------- win banners: painted plank signs slam in, upgrade tier by tier as the count passes each line, goo splashes on every hit ----------
const TIERS = [[25, 'nice'], [100, 'big'], [300, 'mega'], [1000, 'legendary']];
function splash(c, x, y, n, col, sc) {
  const g = new PIXI.Graphics(); c.addChild(g); const P = [...Array(n)].map(() => ({ a: -Math.PI * (0.05 + Math.random() * 0.9), v: (300 + Math.random() * 600) * sc, r: (5 + Math.random() * 9) * sc }));
  const t0 = now(); const f = () => { if (g.destroyed) { app.ticker.remove(f); return; } const u = (now() - t0) / 0.9; g.clear(); if (u >= 1) { app.ticker.remove(f); g.destroy(); return; }
    for (const p of P) { const r = p.r * (1 - u * 0.5); g.circle(x + Math.cos(p.a) * p.v * u, y + Math.sin(p.a) * p.v * u + 1100 * sc * u * u, r).fill({ color: col, alpha: 1 - u * 0.6 }).stroke({ color: 0x181014, width: 2 * sc, alpha: 1 - u * 0.6 }); } };
  app.ticker.add(f);
}
async function banner(x, amt, title) {
  const W = app.screen.width, H = app.screen.height, c = new PIXI.Container(); topC.addChild(c);
  const dim = new PIXI.Graphics().rect(0, 0, W, H).fill({ color: 0x000000, alpha: 0.5 }); c.addChild(dim); dim.alpha = 0;
  const s = PORT ? W / 640 : Math.min(W / 1280, H / 720);
  const signY = H * (PORT ? 0.30 : 0.36), plateY = signY + 175 * s;
  const sign = new PIXI.Sprite(); sign.anchor.set(0.5, 0.5); sign.x = W / 2; c.addChild(sign);
  const plate = new PIXI.Container(), pl = new PIXI.Sprite(U.ui_win); pl.anchor.set(0.5); pl.scale.set(420 * s / pl.texture.width); plate.addChild(pl);
  const t2 = TXT(78 * s); t2.y = 6 * s; plate.addChild(t2); plate.position.set(W / 2, plateY); c.addChild(plate); plate.scale.set(0);
  const tiers = title ? [[0, title]] : TIERS.filter(([m]) => x >= m);
  let slamT = -9, tierI = -1, swingA = 0;
  const MAX = title === 'max';
  const show = i => { tierI = i; const n = tiers[i][1]; sign.texture = TITLES[n] || TITLES.legendary; sfx(n === 'total' ? 'total' : n === 'nice' ? 'win_nice' : n === 'big' ? 'win_big' : 'win_mega', 1); if (MAX) { sfx('perfect', 0.8); cook.act('celebrate'); cat.act('nuts'); shake(18, 0.5); } const k = Math.min(W * 0.86, 760 * s) / sign.texture.width; sign.k = k; slamT = now();
    splash(c, W / 2, signY + 40 * s, 26, n === 'nice' ? 0x40d8ff : n === 'mega' ? 0xb050f0 : n === 'legendary' || n === 'max' ? 0xffd21e : 0x9be22c, s);
    if (i > 0) { cook.act('celebrate'); cat.act('nuts'); } };
  show(0);
  const dur = (MAX ? 4.5 : title ? 2.2 : Math.min(5.5, 1.6 + 1.1 * tiers.length)) * sp(), t0 = now();
  // the cap: gold goo keeps bursting from both sides of the sign while the amount counts up
  if (MAX) { let k_ = 0; const burst = () => { if (c.destroyed) return; k_++; splash(c, W * (k_ % 2 ? 0.22 : 0.78), signY + 60 * s, 22, k_ % 3 ? 0xffd21e : 0x9be22c, s); after(0.45, burst); }; after(0.5, burst); }
  const anim = () => {
    const t = now(), u = (t - slamT);
    dim.alpha = Math.min(1, (t - t0) / 0.2);
    // slam: drops from above with a squash on landing, then swings on its nails
    const drop = Math.min(1, u / 0.22), ease = 1 - (1 - drop) ** 3;
    sign.y = signY - (1 - ease) * H * 0.45;
    const sq = u < 0.22 ? 1 : u < 0.42 ? 1 - 0.16 * Math.sin(Math.PI * (u - 0.22) / 0.2) : 1;
    sign.scale.set(sign.k * (2 - sq), sign.k * sq);
    sign.rotation = u < 0.22 ? -0.08 : 0.07 * Math.sin((u - 0.22) * 9) * Math.exp(-(u - 0.22) * 2.2) + 0.012 * Math.sin(t * 2.1);
    const pu = Math.min(1, (t - t0 - 0.18) / 0.3); plate.scale.set(pu <= 0 ? 0 : pu < 0.7 ? pu / 0.7 * 1.12 : 1.12 - (pu - 0.7) / 0.3 * 0.12);
  };
  app.ticker.add(anim);
  await new Promise(r => { const f = () => { const u = Math.min(1, (now() - t0) / dur), v = amt * (1 - (1 - u) ** 2.2);
      t2.text = money(v); if (t2.width > 380 * s) t2.scale.set(380 * s / (t2.width / t2.scale.x)); G.shownWin = v; updBar();
      // upgrade the sign as the count passes each tier line
      const xv = v / bet(); while (!title && tierI + 1 < tiers.length && xv >= tiers[tierI + 1][0]) show(tierI + 1);
      if (u >= 1 || G.skip) { t2.text = money(amt); G.shownWin = amt; updBar(); if (!title) { while (tierI + 1 < tiers.length) show(tierI + 1); } app.ticker.remove(f); r(); } };
    app.ticker.add(f); });
  if (MAX) { const t4 = TXT(46 * s, 0xffd21e); t4.text = `${fx(MODES[ROUND.cur ? ROUND.cur.m : MODE].cap)} THE BET`; t4.position.set(W / 2, plateY + 92 * s); c.addChild(t4); popIn(t4); }
  if (title) { const t3 = TXT(34 * s, 0xffe066); t3.text = 'PRESS TO CONTINUE'; t3.position.set(W / 2, plateY + (MAX ? 160 : 110) * s); c.addChild(t3); const bl = () => { t3.alpha = 0.6 + 0.4 * Math.sin(now() * 5); }; app.ticker.add(bl); await waitTap(); app.ticker.remove(bl); }
  else await wait(1.3);
  app.ticker.remove(anim); c.destroy({ children: true });
}
// ---------- painted pop-ups: the chalkboard on its chains (9-slice so it can be taller), chalk-white lettering ----------
function board(w, h) {   // the frame keeps its own proportions: built at the art's scale, then scaled to fit
  const sc = Math.min(w / 1300, h / 420, 1.2);
  const nb = new PIXI.NineSliceSprite({ texture: PANEL.board, leftWidth: 140, rightWidth: 140, topWidth: 175, bottomWidth: 90 });
  nb.width = w / sc; nb.height = h / sc; nb.pivot.set(nb.width / 2, nb.height / 2); nb.scale.set(sc); return nb;
}
function swingIn(o, y1, H) { const t0 = now(); const f = () => { if (o.destroyed) { app.ticker.remove(f); return; } const u = now() - t0, d = Math.min(1, u / 0.35); o.y = y1 - (1 - (1 - d) ** 3) * 0 - (1 - d) ** 3 * H * 0.7; o.rotation = d < 1 ? 0 : 0.035 * Math.sin((u - 0.35) * 7) * Math.exp(-(u - 0.35) * 1.8); if (u > 4) app.ticker.remove(f); }; app.ticker.add(f); }
async function splash3() {
  const W = app.screen.width, H = app.screen.height, s = PORT ? W / 620 : Math.min(W / 1280, H / 720), c = new PIXI.Container(); modalC.addChild(c);
  c.addChild(new PIXI.Graphics().rect(0, 0, W, H).fill({ color: 0x000000, alpha: 0.55 }));
  const bw = PORT ? W * 0.96 : Math.min(W * 0.9, 1180 * s), bh = PORT ? Math.min(H * 0.62, 820 * s) : Math.min(H * 0.66, 470 * s);
  const holder = new PIXI.Container(); holder.position.set(W / 2, H * 0.47); c.addChild(holder); holder.addChild(board(bw, bh));
  const lg = new PIXI.Sprite(TITLES.batch); lg.anchor.set(0.5); const lk = Math.min(bw * (PORT ? 0.8 : 0.5), 520 * s) / lg.texture.width; lg.scale.set(lk); lg.y = -bh / 2 + (PORT ? 0 : 18) * s; holder.addChild(lg);
    const cards = [
    [() => { const g = new PIXI.Container(); [-1, 0, 1].forEach(i => { const t = new PIXI.Sprite(U.sym_T); t.anchor.set(0.5); t.scale.set(120 / t.texture.width); t.x = i * 95; t.rotation = i * 0.12; g.addChild(t); }); return g; }, 'LAND 3 TIMERS', 'to start THE BATCH'],
    [() => { const g = new PIXI.Container(); const tb = new PIXI.Sprite(TUBEPIC); tb.anchor.set(0.5); tb.scale.set(190 / tb.texture.height); tb.x = -40; g.addChild(tb);
      ['x50', 'x10', 'x5', 'x3', 'x2'].forEach((m, i) => { const t = TXT(30 - i * 2, i ? 0xffffff : 0xffcd28, 0x1d120c); t.text = m; t.anchor.set(0, 0.5); t.position.set(10, -74 + i * 36); g.addChild(t); }); return g; }, 'FILL THE TUBE', 'every ring multiplies'],
    [() => { const g = new PIXI.Container(); const t = new PIXI.Sprite(U.sym_B); t.anchor.set(0.5); t.scale.set(170 / t.texture.width); g.addChild(t); return g; }, 'WIN UP TO', '50,000X YOUR BET'],
  ];
  const cw = (bw - 140 * s) / 3;
  cards.forEach(([pic, a, b], i) => {
    const x = PORT ? 0 : -bw / 2 + 70 * s + cw * (i + 0.5), y = PORT ? -bh / 2 + bh * (0.29 + i * 0.25) : -10 * s;
    const p = pic(); p.position.set(PORT ? -bw * 0.24 : x, PORT ? y : y - 40 * s); p.scale.set(s * (PORT ? 0.8 : 1)); holder.addChild(p);
    const t1 = TXT(40 * s, 0xffffff, 0x0c1a08); t1.text = a; const t2 = TXT(28 * s, 0xbeffa0, 0x0c1a08); t2.text = b;
    if (PORT) { t1.anchor.set(0, 0.5); t2.anchor.set(0, 0.5); t1.position.set(-bw * 0.02, y - 18 * s); t2.position.set(-bw * 0.02, y + 22 * s); }
    else { t1.position.set(x, y + 85 * s); t2.position.set(x, y + 122 * s); }
    holder.addChild(t1, t2);
  });
  const t3 = TXT(32 * s, 0xffe066); t3.text = 'PRESS TO CONTINUE'; t3.position.set(W / 2, H * 0.47 + bh / 2 + 34 * s); c.addChild(t3);
  swingIn(holder, H * 0.47, H);
  const bl = () => { t3.alpha = 0.6 + 0.4 * Math.sin(now() * 5); }; app.ticker.add(bl);
  await (CAP ? wait(2.6) : waitTap()); app.ticker.remove(bl); c.destroy({ children: true });
  try { localStorage.setItem('wc_seen', '1'); } catch (e) {}
}
// ---------- THE BATCH: art, jars, the cat's leap ----------
const BA = {}; const batchP = Promise.all([['crate', 'batch/crate'], ['badge', 'batch/badge'], ['tag', 'batch/tag'], ['drop', 'batch/drop'], ['crouch', 'leap/crouch'], ['launch', 'leap/launch'], ['fly', 'leap/fly'], ['past', 'leap/past'], ['perfect', 'titles/perfect']]
  .map(async ([k, p]) => { BA[k] = await PIXI.Assets.load(`./assets/${p}.webp`); }));
const JARLAB = await J('./assets/anim/jarlab.json').catch(() => null);
const glow = new PIXI.ColorMatrixFilter();
glow.matrix = [0.50, 0, 0, 0, 0.0,  0, 0.78, 0, 0, 0.05,  0, 0, 0.60, 0, 0.03,  0, 0, 0, 1, 0];
const jarC = new PIXI.Container(); world.addChildAt(jarC, world.getChildIndex(PORT ? winC : catM));   // under the cat: in THE BATCH its tail swept behind the last column's jars (Dave 16 Dec)
const tubeW = (x, y) => world.toLocal(tubeG.toGlobal(new PIXI.Point(x, y)));
const jarTier = v => v < 100 ? 'J' : v < 250 ? 'J1' : v < 500 ? 'J2' : v < 2500 ? 'J3' : 'J4';
const JARS = [];                        // live jars on the board: { cell, v, c, s, t, f, t0, slosh }
function makeJar(cell, v, b, delay = 0) {
  const [x, y] = cellXY(cell), L = jarTier(v), fr = ANIM[L] || ANIM.J, k = cellH * 0.95 / fr[0].height;
  const c = new PIXI.Container(); c.position.set(x, y); jarC.addChild(c);
  const s = new PIXI.Sprite(fr[0]); s.anchor.set(0.5); s.scale.set(k); c.addChild(s);
  const t = TXT(PORT ? 34 : 30, 0x2a1808, 0xfff4d6); t.text = money(v / 10 * b); c.addChild(t);
  const j = { cell, v, c, s, t, fr, k, f: 0, t0: now() + delay, slosh: now() + 2 + Math.random() * 5, landed: false }; c.visible = false; JARS.push(j); return j;
}
function jarFrame(j, f) {
  j.f = f; j.s.texture = j.fr[f]; const W_ = j.fr[f].width * j.k, H_ = j.fr[f].height * j.k, L = JARLAB ? JARLAB[f] : { x: 0.5, y: 0.7, w: 0.44, r: 0 };
  j.t.position.set((L.x - 0.5) * W_, (L.y - 0.5) * H_); j.t.rotation = L.r; fitText(j.t, L.w * W_ * 0.9);
}
function tickJars(t) {
  for (const j of JARS) {
    const u = t - j.t0; if (u < 0) continue; j.c.visible = true;
    const fall = 0.16 * sp();
    if (u < fall) { jarFrame(j, 0); j.s.y = -cellH * 0.9 * (1 - (u / fall) ** 2); continue; }
    j.s.y = 0;
    if (!j.landed) { j.landed = true; sfx('jar_land' + (1 + Math.floor(Math.random() * 3)), 0.8, 0.94 + Math.random() * 0.12); j.onLand && j.onLand(); }
    const v = (u - fall) / 0.07; if (v < 3) { jarFrame(j, 1 + Math.floor(v)); continue; }
    const w = (t - j.slosh) / 0.11;
    if (w >= 0 && w < 4) jarFrame(j, 4 + Math.floor(w)); else { if (w >= 4) j.slosh = t + 2.5 + Math.random() * 6; jarFrame(j, 3); }
  }
  for (let i = FLY.length - 1; i >= 0; i--) {
    const d = FLY[i], u = Math.min(1, (t - d.t0) / d.T); d.s.position.set(d.x0 + (d.x1 - d.x0) * u, d.y0 + (d.y1 - d.y0) * u - Math.sin(Math.PI * u) * d.arc);
    d.s.rotation = (d.x1 > d.x0 ? 1 : -1) * 0.6 * u; if (u >= 1) { FLY.splice(i, 1); d.s.destroy(); d.done(); }
  }
}
const FLY = [];
function dropToTube(from) {    // a drop of potion arcs from the jar into the top of the tube
  return new Promise(r => {
    const [x0, y0] = cellXY(from), p = tubeW((TX0 + TX1) / 2, TOP + 6), s = new PIXI.Sprite(BA.drop); s.anchor.set(0.5); s.scale.set((PORT ? 60 : 44) / BA.drop.height); world.addChild(s);
    sfx('pour', 0.6, 0.95 + Math.random() * 0.1); FLY.push({ s, x0, y0: y0 - cellH * 0.3, x1: p.x, y1: p.y, arc: PORT ? 260 : 220, t0: now(), T: 0.34 * sp(), done: () => { sfx('drop', 0.7, 0.9 + Math.random() * 0.2); r(); } });
  });
}
async function leap(on) {      // the cat jumps at the camera, fills it, and the scene changes behind it
  sfx('leap', 1); music(on ? 'bonus' : 'base');
  const W = app.screen.width, H = app.screen.height, c = new PIXI.Container(); modalC.addChild(c);
  const s = new PIXI.Sprite(BA.crouch); s.anchor.set(0.5, 1); c.addChild(s);
  const T = [0.16, 0.30, 0.62, 0.98], t0 = now(); let swapped = false;
  await new Promise(r => { const f = () => { const u = now() - t0;
    if (u < T[0]) { s.texture = BA.crouch; s.scale.set(H * 0.5 / BA.crouch.height); s.position.set(W * 0.78, H * 1.02); s.rotation = 0.04 * Math.sin(u * 60); }
    else if (u < T[1]) { const v = (u - T[0]) / (T[1] - T[0]); s.texture = BA.launch; s.scale.set(H * (0.42 + 0.2 * v) / BA.launch.height); s.position.set(W * (0.78 - 0.18 * v), H * (0.98 - 0.12 * v)); s.rotation = -0.12; }
    else if (u < T[2]) { const v = (u - T[1]) / (T[2] - T[1]); s.texture = BA.fly; s.anchor.set(0.5); s.scale.set(H * (0.7 + 2.0 * v * v) / BA.fly.height); s.position.set(W * (0.56 - 0.06 * v), H * (0.62 - 0.1 * v)); s.rotation = 0.05 * Math.sin(v * 9);
      if (v > 0.78 && !swapped) { swapped = true; scene(on); } }
    else if (u < T[3]) { if (!swapped) { swapped = true; scene(on); } const v = (u - T[2]) / (T[3] - T[2]); s.texture = BA.past; s.rotation = 0;
      // the pose is drawn running off its right edge, so that cut edge is the anchor and it never comes on screen
      s.anchor.set(1, 0.5); s.scale.set(Math.max(H * 2.2, W * 1.05 * BA.past.height / BA.past.width) / BA.past.height);
      s.position.set(W * 1.04 + (s.width + W * 0.02) * v * v, H * (0.5 - 0.12 * v)); }
    else { if (!swapped) { swapped = true; scene(on); } app.ticker.remove(f); c.destroy({ children: true }); r(); } }; app.ticker.add(f); });
}
function scene(on) {
  const n = on && !!NIGHT.plate; nightS.visible = n; bg.visible = !n;
  if (PORT) { plateTop.tint = plateBot.tint = on ? 0x2a4a34 : 0xffffff; if (SHELF.set && NIGHT.shelf) SHELF.set(n ? NIGHT.shelf : U.shelf, n ? 12 : 10); }
  world.filters = on && !n ? [glow] : null; cookM.filters = catM.filters = n ? [nightLit] : null;
  fill.texture = n ? NIGHT.plate : U.plate; fill.tint = on ? 0x9fcfa8 : 0xffffff;
}
const nightLit = new PIXI.ColorMatrixFilter(); nightLit.matrix = [0.62, 0, 0, 0, 0.0,  0, 0.86, 0, 0, 0.05,  0, 0, 0.72, 0, 0.04,  0, 0, 0, 1, 0];
function tickNight(t) { if (!nightS.visible) return; const p = 0.5 + 0.5 * Math.sin(t * 2.3) * Math.sin(t * 0.71 + 1), fl = Math.random() < 0.015 ? 0.85 : 1; nightS.tint = lerpC(0xd4e6d6, 0xffffff, p * fl); }
// the multiplier badge on top of the tube, and the ring moments
const badge = new PIXI.Container(); badge.visible = false; tubeG.addChild(badge); if (!PORT) world.addChildAt(badge, world.getChildIndex(winC));   // the multiplier badge stays in front of the cat
const badgeT = TXT(46, 0x2a1808, 0xfff4d6); let badgeS;
function setBadge(x, pop) {
  if (!badgeS) { badgeS = new PIXI.Sprite(BA.badge); badgeS.anchor.set(0.5); badgeS.scale.set(118 / BA.badge.width); badge.addChild(badgeS, badgeT); badge.position.set(TX0 - 66, TOP + 96); }
  badge.visible = true; badgeT.text = 'x' + x; fitText(badgeT, 84);
  if (pop) { const t0 = now(); const f = () => { const u = (now() - t0) / 0.45; badge.scale.set(u < 0.3 ? 1 + 0.5 * u / 0.3 : 1.5 - 0.5 * Math.min(1, (u - 0.3) / 0.7)); badge.rotation = 0.25 * Math.sin(u * 14) * (1 - Math.min(1, u)); if (u >= 1) { app.ticker.remove(f); badge.scale.set(1); badge.rotation = 0; } }; app.ticker.add(f); }
}
function shake(a = 10, d = 0.3) { const t0 = now(), x0 = world.x, y0 = world.y; const f = () => { const u = (now() - t0) / d; if (u >= 1) { world.position.set(x0, y0); app.ticker.remove(f); return; } const k = a * (1 - u); world.position.set(x0 + k * Math.sin(u * 70), y0 + k * Math.cos(u * 53)); }; app.ticker.add(f); }
function ringUp(r, rings) {
  sfx(r >= 4 ? 'ring_big' : 'ring', 1, 1 + 0.04 * r);
  TUBE.col = RINGCOL[Math.min(5, r)]; TUBE.burst = now(); setBadge(rings[r], true); shake(r >= 4 ? 16 : 8, 0.35);
  if (r >= 4) { cook.act('celebrate'); cat.act('nuts'); } else { cook.act(r % 2 ? 'thumbs' : 'grin'); if (cat.free) cat.act(r === 3 ? 'stalk' : 'tilt'); }
}
// the board in the batch: empty cubbies show dim junk, poured cells flicker like a reel and stop one by one
const FLICK = [];
function tickFlick(t) {
  for (let i = FLICK.length - 1; i >= 0; i--) {
    const q = FLICK[i], s = cellSprite(q.cell);
    if (t >= q.until) { FLICK.splice(i, 1); s.filters = null; fitSym(s, q.L); s.tint = 0x3c3c3c; s.y = q.y; q.done && q.done(); continue; }
    if (t >= q.next) { q.next = t + 0.05; fitSym(s, rndSym()); s.tint = 0x8a8a8a; s.filters = [blurF]; }
    s.y = q.y + ((t * 900) % 40) - 20;
  }
}
function flickCell(cell, L, T) { return new Promise(r => { const s = cellSprite(cell); FLICK.push({ cell, L, until: now() + T, next: 0, y: s.y, done: r }); }); }
const BUYNAME = { BATCH: 'BATCH', MYSTERY_BATCH: 'MYSTERY BATCH', SUPER_BATCH: 'SUPER BATCH', MEGA_BATCH: 'MEGA BATCH' };
async function intro(bo, picked) {
  after(0.25, () => sfx('crate', 1));
  const W = app.screen.width, H = app.screen.height, c = new PIXI.Container(); modalC.addChild(c);
  const dim = new PIXI.Graphics().rect(0, 0, W, H).fill({ color: 0x000000, alpha: 0.45 }); c.addChild(dim);
  const s = PORT ? W / 620 : Math.min(W / 1280, H / 720), cy = H * (PORT ? 0.50 : 0.56);
  const cr = new PIXI.Sprite(BA.crate); cr.anchor.set(0.5, 1); const ck = (PORT ? 330 : 270) * s / BA.crate.height; c.addChild(cr);
  const tg = new PIXI.Sprite(BA.tag); tg.anchor.set(0.5); tg.scale.set((PORT ? 560 : 520) * s / BA.tag.width); tg.position.set(W / 2, cy + (PORT ? 72 : 66) * s); c.addChild(tg);
  const name = picked ? BUYNAME[picked] : (bo.bought ? BUYNAME[bo.bought] : 'THE BATCH');
  const t1 = TXT(34 * s); t1.text = `${name === 'THE BATCH' ? '' : name + ':  '}${bo.count} JARS IN THE TUBE`; t1.position.set(W / 2, cy + 52 * s); c.addChild(t1); const tIn = tg.width * 0.72; fitText(t1, tIn);   // the card's dark panel is ~78% of its width (Dave 16 Dec: text ran onto the green rim)
  const t2 = TXT(22 * s, 0xbeffa0); t2.text = 'Every jar pours in. Rings multiply. 3 dry pours and it is done.'; t2.position.set(W / 2, cy + 88 * s); c.addChild(t2); fitText(t2, tIn);
  const t3 = TXT(32 * s, 0xffe066); t3.text = 'PRESS TO CONTINUE'; t3.position.set(W / 2, tg.y + tg.height / 2 + 30 * s); c.addChild(t3);   // under the card, not on its rim
  const t0 = now(); const anim = () => { const u = now() - t0, d = Math.min(1, u / 0.28);
    cr.position.set(W / 2, cy + 20 * s - (1 - d * d) * H * 0.7);
    const sq = u < 0.28 ? 1 : u < 0.5 ? 1 + 0.16 * Math.sin(Math.PI * (u - 0.28) / 0.22) : 1 + 0.025 * Math.sin(u * 3);
    cr.scale.set(ck * sq, ck / sq); cr.rotation = u > 0.28 ? 0.03 * Math.sin((u - 0.28) * 8) * Math.exp(-(u - 0.28) * 2) : 0;
    tg.alpha = t1.alpha = t2.alpha = Math.min(1, Math.max(0, (u - 0.3) / 0.2)); t3.alpha = u < 0.6 ? 0 : 0.6 + 0.4 * Math.sin(u * 5); };
  app.ticker.add(anim); await wait(0.35); shake(8, 0.25); cook.act('thumbs'); cat.act('nuts');
  await waitTap(); app.ticker.remove(anim); c.destroy({ children: true });
}
async function mysteryReveal(picked) {     // the ? crate rattles, bursts, and names the batch inside
  sfx('mystery', 1);
  const W = app.screen.width, H = app.screen.height, c = new PIXI.Container(); modalC.addChild(c);
  c.addChild(new PIXI.Graphics().rect(0, 0, W, H).fill({ color: 0x000000, alpha: 0.45 }));
  const s = PORT ? W / 620 : Math.min(W / 1280, H / 720), pic = GD.mystery || BA.crate, cr = new PIXI.Sprite(pic); cr.anchor.set(0.5); const k = 300 * s / pic.height; cr.position.set(W / 2, H * 0.42); c.addChild(cr);
  const names = ['BATCH', 'SUPER BATCH', 'MEGA BATCH'], t1 = TXT(54 * s, 0xffe066); t1.position.set(W / 2, H * 0.42 + 200 * s); c.addChild(t1);
  const t0 = now(), fin = 1.9; let flipped = false;
  await new Promise(r => { const f = () => { const u = now() - t0;
    if (u < fin) { cr.scale.set(k * (1 + 0.04 * Math.sin(u * 40) * u)); cr.rotation = 0.08 * Math.sin(u * 33) * u / fin; t1.text = names[Math.floor(u * (6 + u * 8)) % 3]; }
    else { if (!flipped) { flipped = true; t1.text = BUYNAME[picked]; shake(14, 0.4); TUBE.burst = now(); cat.act('nuts'); }
      const v = (u - fin) / 0.4; cr.scale.set(k * (1 + v)); cr.alpha = Math.max(0, 1 - v); t1.scale.set(1 + 0.3 * Math.max(0, 1 - v)); if (u > fin + 1.4) { app.ticker.remove(f); r(); } } }; app.ticker.add(f); });
  c.destroy({ children: true });
}
async function perfectFinale() {
  sfx('perfect', 1);
  const W = app.screen.width, H = app.screen.height, s = PORT ? W / 640 : Math.min(W / 1280, H / 720), c = new PIXI.Container(); topC.addChild(c);
  const sg = new PIXI.Sprite(BA.perfect); sg.anchor.set(0.5, 0.2); const k = (PORT ? 560 : 620) * s / BA.perfect.width; c.addChild(sg);
  cook.act('celebrate'); cat.act('nuts'); shake(20, 0.6);
  JARS.forEach((j, i) => { j.slosh = now() + i * 0.04; });
  const t0 = now(); const f = () => { if (sg.destroyed) { app.ticker.remove(f); return; } const u = now() - t0, d = Math.min(1, u / 0.3); sg.position.set(W / 2, H * 0.2 - (1 - d) * H * 0.6); sg.scale.set(k * (u < 0.3 ? 1 : 1 + 0.1 * Math.sin(Math.PI * Math.min(1, (u - 0.3) / 0.25)))); sg.rotation = u > 0.3 ? 0.06 * Math.sin((u - 0.3) * 8) * Math.exp(-(u - 0.3) * 1.5) : -0.1;
    TUBE.col = lerpC(0xffcd28, 0xfff6d0, 0.5 + 0.5 * Math.sin(u * 7));
    if (Math.floor(u / 0.7) !== f.k) { f.k = Math.floor(u / 0.7); TUBE.burst = now(); } }; app.ticker.add(f);
  await wait(2.6); cat.act('blink'); await wait(1.2); app.ticker.remove(f); TUBE.col = 0xffcd28; c.destroy({ children: true });
}
async function batch(evs, b, buy) {
  const bo = evs.find(e => e.type === 'bonus'); if (!bo) return 0;
  const my = evs.find(e => e.type === 'mystery');
  if (!buy) { TUBE.to = LEVELS[5]; await wait(0.5); sfx('trigger', 1); TUBE.burst = now(); cook.act('thumbs'); cat.act('nuts'); await wait(1.3); }
  if (my) await mysteryReveal(my.picked);
  await intro(bo, my && my.picked);
  clearLines(); dimAll(null);
  await leap(true);
  G.inBatch = true; G.shownWin = 0; buildBar();
  const lvl = n => BOT - 8 - (BOT - 8 - (TOP + 4)) * n / 15, rings = bo.rings, ringAt = bo.ringAt;
  const ringOf = n => ringAt.filter(a => n >= a).length;
  // empty the shelves: junk in the dark, then the starting jars drop in
  for (let i = 0; i < 15; i++) { const sp_ = cellSprite(i); sp_.tint = 0x3c3c3c; sp_.visible = true; }
  TUBE.y = TUBE.to = lvl(0); TUBE.col = RINGCOL[0]; setBadge(rings[0], false);
  let count = 0, ring = 0;
  const pourJar = (cell, v, delay) => new Promise(r => { const j = makeJar(cell, v, b, delay); j.onLand = async () => { cellSprite(cell).visible = false; if (j.v >= 500) shake(6, 0.2); await dropToTube(cell); count++; TUBE.to = lvl(count); TUBE.fizz = 1;
    const nr = ringOf(count); if (nr > ring) { ring = nr; ringUp(ring, rings); } r(); }; });
  await Promise.all(bo.jars.map(([cell, v], i) => pourJar(cell, v, 0.12 * i * sp())));
  G.pours = bo.pours; updBar(); await wait(0.3);
  for (const e of evs.filter(e => e.type === 'pour')) {
    G.pours = e.pours === 3 && e.jars.length ? 3 : Math.max(0, G.pours - 1); updBar();
    const newJ = new Map(e.jars.map(([c_, v]) => [c_, v])), stops = [];
    for (let cell = 0; cell < 15; cell++) {
      if (e.board[cell] === 'H') continue;
      if (cell === 0 || !stops.length) sfx('flicker', 0.35);
      const T = (0.30 + 0.06 * Math.floor(cell / 3) + 0.015 * (cell % 3)) * sp();
      if (newJ.has(cell)) stops.push(flickCell(cell, 'G', T).then(() => pourJar(cell, newJ.get(cell), 0)));
      else stops.push(flickCell(cell, e.board[cell], T));
    }
    await Promise.all(stops); TUBE.fizz = 0; if (!e.jars.length) sfx('dry', 0.8);
    G.pours = e.pours; G.shownWin = e.total / 10 * b; updBar();
    if (e.jars.length) { if (cook.free && Math.random() < 0.5) cook.act('grin'); }
    else if (e.pours === 1 && cat.free) cat.act('scratch');
    await wait(e.jars.length ? 0.22 : 0.12);
  }
  const end = evs.find(e => e.type === 'bonusEnd');
  if (end.perfect) await perfectFinale();
  // the batch is counted: every jar flashes in turn, then sum x ring = pay
  const W = app.screen.width, H = app.screen.height, s = PORT ? W / 620 : Math.min(W / 1280, H / 720), c = new PIXI.Container(); topC.addChild(c);
  const tg = new PIXI.Sprite(BA.tag); tg.anchor.set(0.5); tg.scale.set((PORT ? 560 : 480) * s / BA.tag.width); tg.position.set(W / 2, H * (PORT ? 0.36 : 0.40)); c.addChild(tg);
  const tt = TXT(46 * s); tt.position.copyFrom(tg.position); c.addChild(tt);
  let run = 0; const order = [...JARS].sort((a_, b_) => a_.cell - b_.cell), step = Math.min(0.12, 1.4 / order.length) * sp();
  for (const j of order) { run += j.v; sfx('tap', 0.35, 0.9 + 0.5 * run / Math.max(1, end.sum)); tt.text = `${money(run / 10 * b)}  x${end.x}`; fitText(tt, 440 * s); j.slosh = now(); j.c.scale.set(1.15); after(0.15, () => j.c.scale.set(1)); await wait(step); }
  await wait(0.3); tt.text = `${money(end.sum / 10 * b)}  x${end.x}`; fitText(tt, 440 * s); shake(8, 0.3); await wait(0.9);
  tt.text = money(end.pay / 10 * b); sfx('win_big', 0.9); fitText(tt, 440 * s); G.shownWin = end.pay / 10 * b; updBar(); TUBE.burst = now(); await wait(1.0);
  c.destroy({ children: true });
  await leap(false);
  JARS.splice(0).forEach(j => j.c.destroy({ children: true })); badge.visible = false; G.inBatch = false; G.pours = 0; buildBar();
  for (let i = 0; i < 15; i++) { const sp_ = cellSprite(i); sp_.visible = true; sp_.tint = 0xffffff; }
  TUBE.to = LEVELS[0]; TUBE.col = RINGCOL[0];
  return end.pay / 10 * b;
}
// ---------- GOODIES: cooking styles (ACTIVATE) over batches to buy (BUY); a CONFIRM card for anything over 2x ----------
const GOOD = {
  SLOW_COOK: { pic: 'slow', name: 'SLOW COOK', line: 'volatility low', kind: 'style', say: 'Gentler rings, steadier wins. 1x your bet per spin.' },
  HIGH_HEAT: { pic: 'high', name: 'HIGH HEAT', line: 'volatility very high', kind: 'style', say: 'The full recipe: rings up to x50. 1x your bet per spin.' },
  OVERTIME: { pic: 'overtime', name: 'OVERTIME', line: 'lines x2, batch 5x as often', kind: 'style', say: 'Every spin costs 3x your bet: line wins pay double and THE BATCH comes 5 times as often.' },
  BATCH: { pic: 'batch', name: 'BATCH', line: '3 jars in', kind: 'buy', say: 'Starts THE BATCH with 3 jars already in the tube.' },
  MYSTERY_BATCH: { pic: 'mystery', name: 'MYSTERY', line: 'a surprise batch', kind: 'buy', say: 'Opens a mystery crate: a BATCH, a SUPER BATCH or a MEGA BATCH.' },
  SUPER_BATCH: { pic: 'super', name: 'SUPER BATCH', line: '6 jars in', kind: 'buy', say: 'Starts THE BATCH with 6 jars already in the tube: ring 1 is lit.' },
  MEGA_BATCH: { pic: 'mega', name: 'MEGA BATCH', line: '9 jars in', kind: 'buy', say: 'Starts THE BATCH with 9 jars already in the tube: rings 1 and 2 are lit.' },
};
function pill(tex, w, label, px, onTap) {
  const c = new PIXI.Container(), p = new PIXI.Sprite(GD[tex]); p.anchor.set(0.5); const k = w / GD[tex].width; p.scale.set(k); c.addChild(p);
  const t = TXT(px); t.text = label; t.y = -2; c.addChild(t); fitText(t, w * 0.8); c.t = t;
  if (onTap) { c.eventMode = 'static'; c.cursor = 'pointer'; c.on('pointerdown', () => c.scale.set(0.92)); c.on('pointerupoutside', () => c.scale.set(1)); c.on('pointerup', () => { c.scale.set(1); onTap(); }); }
  return c;
}
function card(mode, w, h, onTap) {
  const g = GOOD[mode], c = new PIXI.Container(), fr = new PIXI.NineSliceSprite({ texture: GD.card, leftWidth: 40, rightWidth: 40, topWidth: 40, bottomWidth: 40 });
  { const k = w / 190; fr.width = w / k; fr.height = h / k; fr.scale.set(k); fr.pivot.set(w / k / 2, h / k / 2); } c.addChild(fr);
  const pic = new PIXI.Sprite(GD[g.pic]); pic.anchor.set(0.5); pic.scale.set(Math.min(w * 0.62 / GD[g.pic].width, h * 0.34 / GD[g.pic].height)); pic.y = -h * 0.235; c.addChild(pic);
  const n = TXT(h * 0.085); n.text = g.name; n.y = h * 0.0; c.addChild(n); fitText(n, w * 0.84);
  const pr = TXT(h * 0.072, 0xffe066); pr.y = h * 0.095; c.addChild(pr); c.pr = pr;
  const ln = TXT(h * 0.05, LAB); ln.text = g.line; ln.y = h * 0.18; c.addChild(ln); fitText(ln, w * 0.84);
  const active = g.kind === 'style' && MODE === mode;
  const b = pill(g.kind === 'buy' ? 'pink' : 'green', w * 0.64, g.kind === 'buy' ? 'BUY' : active ? 'ACTIVE' : 'ACTIVATE', h * 0.07, onTap); b.y = h * 0.355; c.addChild(b);
  if (active) { const e = w / 48, hl = new PIXI.Graphics().roundRect(-w / 2 - e, -h / 2 - e, w + 2 * e, h + 2 * e, w / 10).stroke({ color: 0xb6ff3a, width: w / 40 }); c.addChild(hl); }
  c.upd = () => { const cost = MODES[mode].cost; pr.text = g.kind === 'buy' ? money(bet() * cost) : cost === 1 ? '1x BET' : `${cost}x BET`; fitText(pr, w * 0.84); };
  c.upd(); return c;
}
let menuOpen = null;
function openGoodies() {
  if (G.busy || menuOpen) return Promise.resolve(null);
  return new Promise(resolve => {
    // portrait: sized by width AND height, so on short phones (Safari bars + Engine's title strip) the last row of buys stays on screen (Dave 15 Dec)
    const W = app.screen.width, H = app.screen.height, s = PORT ? Math.min(W / 620, H / 1140) : Math.min(W / 1280, H / 720), c = new PIXI.Container(); modalC.addChild(c); menuOpen = c;
    const dim = new PIXI.Graphics().rect(0, 0, W, H).fill({ color: 0x050a06, alpha: 0.78 }); dim.eventMode = 'static'; c.addChild(dim);
    const close = v => { c.destroy({ children: true }); menuOpen = null; resolve(v); };
    const pk = new PIXI.Sprite(GD.plank); pk.anchor.set(0.5); pk.scale.set((PORT ? 420 : 380) * s / GD.plank.width); pk.position.set(W / 2, (PORT ? 70 : 52) * s); c.addChild(pk);
    const hd = TXT((PORT ? 58 : 50) * s, 0xb6ff3a, 0x16300a); hd.text = 'GOODIES'; hd.position.copyFrom(pk.position); c.addChild(hd);
    const x = pill('close', 1, '', 1); x.removeChildren(); const xs = new PIXI.Sprite(GD.close); xs.anchor.set(0.5); xs.scale.set((PORT ? 70 : 56) * s / GD.close.width); x.addChild(xs);
    x.position.set(W - (PORT ? 50 : 50) * s, (PORT ? 60 : 46) * s); x.eventMode = 'static'; x.cursor = 'pointer'; x.on('pointerup', () => close(null)); c.addChild(x);
    // the bet stepper, so prices can be set here
    const by = (PORT ? 150 : 112) * s, bp = new PIXI.Sprite(U.ui_bet); bp.anchor.set(0.5); bp.scale.set((PORT ? 220 : 170) * s / U.ui_bet.width); bp.position.set(W / 2, by); c.addChild(bp);
    const bl = TXT((PORT ? 28 : 22) * s); bl.position.set(W / 2, by + 2 * s); c.addChild(bl);
    const cards = [], updAll = () => { bl.text = 'BET ' + money(bet()); fitText(bl, (PORT ? 190 : 150) * s); cards.forEach(cd => cd.upd()); };
    [[-1, 'ui_minus'], [1, 'ui_plus']].forEach(([d, tex]) => { const m = new PIXI.Sprite(U[tex]); m.anchor.set(0.5); m.scale.set((PORT ? 62 : 48) * s / U[tex].width); m.position.set(W / 2 + d * (PORT ? 145 : 112) * s, by); m.eventMode = 'static'; m.cursor = 'pointer';
      m.on('pointerup', () => { G.betI = Math.max(0, Math.min(BETS.length - 1, G.betI + d)); updBar(); updAll(); }); c.addChild(m); });
    const pick = mode => async () => {
      const g = GOOD[mode];
      if (g.kind === 'style' && MODES[mode].cost <= 2) { MODE = mode; SS.set('wc_mode', mode); await books(mode); updBar(); close(null); toast(g.name + ' ON'); return; }
      const ok = await confirmCard(mode); if (!ok) return;
      if (g.kind === 'style') { MODE = mode; SS.set('wc_mode', mode); await books(mode); updBar(); close(null); toast(g.name + ' ON'); } else close(mode);
    };
    const row = (modes, y, cw, ch, label) => {
      const lb = TXT((PORT ? 26 : 20) * s, LAB); lb.text = label; lb.position.set(W / 2, y - ch / 2 - (PORT ? 22 : 14) * s); c.addChild(lb);
      const gap = (PORT ? 14 : 18) * s, tw = modes.length * cw + (modes.length - 1) * gap;
      modes.forEach((m, i) => { const cd = card(m, cw, ch, pick(m)); cd.position.set(W / 2 - tw / 2 + cw / 2 + i * (cw + gap), y); c.addChild(cd); cards.push(cd); });
    };
    if (!PORT) { row(['SLOW_COOK', 'HIGH_HEAT', 'OVERTIME'], 302 * s, 186 * s, 232 * s, 'COOKING STYLE'); if (!JUR.disabledBuyFeature) row(['BATCH', 'MYSTERY_BATCH', 'SUPER_BATCH', 'MEGA_BATCH'], 576 * s, 186 * s, 232 * s, 'BUY A BATCH'); }
    else { const cw = 190 * s, ch = 262 * s, y0 = H * 0.5 - 1.5 * ch + 60 * s;
      const r1 = Math.max(by + 90 * s + ch / 2, y0); row(['SLOW_COOK', 'HIGH_HEAT', 'OVERTIME'], r1, cw, ch, 'COOKING STYLE');
      const y1 = r1 + ch + 60 * s; if (!JUR.disabledBuyFeature) { row(['BATCH', 'MYSTERY_BATCH'], y1, cw, ch, 'BUY A BATCH'); row(['SUPER_BATCH', 'MEGA_BATCH'], y1 + ch + 22 * s, cw, ch, ''); } }
    updAll();
    const t0 = now(); c.alpha = 0; const f = () => { if (c.destroyed) { app.ticker.remove(f); return; } const u = Math.min(1, (now() - t0) / 0.2); c.alpha = u; if (u >= 1) app.ticker.remove(f); }; app.ticker.add(f);
    c.pick = m => pick(m)(); c.closeMenu = () => close(null);
  });
}
function confirmCard(mode) {
  return new Promise(resolve => {
    const g = GOOD[mode], W = app.screen.width, H = app.screen.height, s = PORT ? W / 620 : Math.min(W / 1280, H / 720), c = new PIXI.Container(); modalC.addChild(c);
    const dim = new PIXI.Graphics().rect(0, 0, W, H).fill({ color: 0x000000, alpha: 0.55 }); dim.eventMode = 'static'; c.addChild(dim);
    // laid out top-down from the measured pieces, then the card is sized to hold them: the BUY pill sits inside the frame (Dave 15 Dec)
    const w = (PORT ? 470 : 380) * s, h0 = (PORT ? 620 : 500) * s, cd = new PIXI.Container(); cd.position.set(W / 2, H / 2); c.addChild(cd);
    const k = w / 380, bord = 40 * k;
    const fr = new PIXI.NineSliceSprite({ texture: GD.card, leftWidth: 40, rightWidth: 40, topWidth: 40, bottomWidth: 40 }); fr.scale.set(k); cd.addChild(fr);
    const pk = new PIXI.Sprite(GD.plank); pk.anchor.set(0.5); pk.scale.set(w * 0.9 / GD.plank.width); cd.addChild(pk);
    const nm = TXT(h0 * 0.07, 0xb6ff3a, 0x16300a); nm.text = g.name; cd.addChild(nm); fitText(nm, w * 0.7);
    const pic = new PIXI.Sprite(GD[g.pic]); pic.anchor.set(0.5); pic.scale.set(Math.min(w * 0.55 / GD[g.pic].width, h0 * 0.30 / GD[g.pic].height)); cd.addChild(pic);
    const say = TXT(h0 * 0.042); say.text = g.say; say.style.wordWrap = true; say.style.wordWrapWidth = w * 0.8 / (say.scale.x || 1); say.style.align = 'center'; cd.addChild(say);
    const pr = TXT(h0 * 0.07, 0xffe066); pr.text = g.kind === 'buy' ? `${money(bet() * MODES[mode].cost)} (${MODES[mode].cost}x BET)` : `${money(bet() * MODES[mode].cost)} PER SPIN (${MODES[mode].cost}x BET)`; cd.addChild(pr); fitText(pr, w * 0.8);
    const done = v => { if (v) sfx(g.kind === 'buy' ? 'buy' : 'confirm', 0.9); c.destroy({ children: true }); resolve(v); };
    const b = pill(g.kind === 'buy' ? 'pink' : 'green', w * 0.6, g.kind === 'buy' ? 'BUY' : 'ACTIVATE', h0 * 0.065, () => done(true)); cd.addChild(b);
    let y = 6 * s; pk.y = y; nm.y = y;                                         // positions from the card's top edge
    y = pk.y + pk.height / 2 + 0.03 * h0; pic.y = y + pic.height / 2; y = pic.y + pic.height / 2 + 0.025 * h0;
    say.y = y + say.height / 2; y = say.y + say.height / 2 + 0.02 * h0;
    pr.y = y + pr.height / 2; y = pr.y + pr.height / 2 + 0.01 * h0;
    b.y = y + b.height * 0.5; y = b.y + b.height * 0.36 + bord;               // the pill art has a soft shadow below its body
    const h = Math.max(h0, y); [pk, nm, pic, say, pr, b].forEach(o => { o.y -= h / 2; });
    fr.width = w / k; fr.height = h / k; fr.pivot.set(w / k / 2, h / k / 2);
    const x = new PIXI.Sprite(GD.close); x.anchor.set(0.5); x.scale.set(52 * s / GD.close.width); x.position.set(w / 2 - 8 * s, -h / 2 + 8 * s); x.eventMode = 'static'; x.cursor = 'pointer'; x.on('pointerup', () => done(false)); cd.addChild(x);
    c.ok = () => done(true); c.cancel = () => done(false); confirmCard.open = c;
    const t0 = now(); const f = () => { if (cd.destroyed) { app.ticker.remove(f); return; } const u = Math.min(1, (now() - t0) / 0.25); cd.scale.set(0.7 + 0.3 * (1 - (1 - u) ** 3) + (u >= 1 ? 0 : 0.06 * Math.sin(u * Math.PI))); if (u >= 1) app.ticker.remove(f); }; app.ticker.add(f);
  });
}
async function goodiesTap() { const buy = await openGoodies(); if (buy) spin(buy); }
// ---------- Stage 6 panels on the painted kit: notice, rules (open on the mode table), settings, Bet Replay ----------
const PANEL_OPEN = { n: 0 }, OPENP = new Set();
const crisp = (t, k) => { t.resolution = (app.renderer.resolution || 1) * Math.max(1, k); return t; };
function panel(wD, hD, title, onClose) {
  const W = app.screen.width, H = app.screen.height, c = new PIXI.Container(); modalC.addChild(c); PANEL_OPEN.n++;
  const dim = new PIXI.Graphics().rect(0, 0, W, H).fill({ color: 0x050a06, alpha: 0.8 }); dim.eventMode = 'static'; c.addChild(dim);
  const k = Math.min(W * (PORT ? 0.97 : 0.95) / wD, H * 0.97 / (hD + 64)), p = new PIXI.Container(); p.position.set(W / 2, H / 2 + 24 * k); c.addChild(p); p.scale.set(k);
  const fr = new PIXI.NineSliceSprite({ texture: GD.card, leftWidth: 40, rightWidth: 40, topWidth: 40, bottomWidth: 40 }); fr.width = wD; fr.height = hD; fr.pivot.set(wD / 2, hD / 2); p.addChild(fr);
  const pk = new PIXI.Sprite(GD.plank); pk.anchor.set(0.5); pk.scale.set(Math.min(wD * 0.6, 480) / GD.plank.width); pk.y = -hD / 2 - 6; p.addChild(pk);
  const ti = crisp(TXT(44, 0xb6ff3a, 0x16300a), k); ti.text = title; ti.y = pk.y; p.addChild(ti); fitText(ti, pk.width * 0.78);
  const x = new PIXI.Sprite(GD.close); x.anchor.set(0.5); x.scale.set(70 / GD.close.width); x.position.set(wD / 2 - (PORT ? 34 : 4), -hD / 2 + (PORT ? 30 : 4)); x.eventMode = 'static'; x.cursor = 'pointer'; p.addChild(x);
  const P = { c, p, ti, k, wD, hD, x, closed: false }; OPENP.add(P);
  P.close = () => { if (P.closed) return; P.closed = true; OPENP.delete(P); sfx('close', 0.6); c.destroy({ children: true }); PANEL_OPEN.n--; onClose && onClose(); };
  x.on('pointerup', P.close); sfx('open', 0.6); popIn(p, 0.22);
  return P;
}
// a paragraph in design units, left or centred, shrunk until it fits maxH
function para(P, parent, str, x, y, w, px, fill = 0xffffff, align = 'left', maxH = 9999) {
  const t = crisp(TXT(px, fill), P.k); t.anchor.set(align === 'center' ? 0.5 : 0, 0); t.style.align = align; t.style.wordWrap = true; t.style.wordWrapWidth = w; t.style.lineHeight = px * 1.22; t.text = str;
  let q = px; while (t.height > maxH && q > 8) { q *= 0.95; t.style.fontSize = q; t.style.lineHeight = q * 1.22; t.style.stroke = { color: 0x142814, width: Math.max(2, q / 5.5), join: 'round' }; }
  t.position.set(x, y); parent.addChild(t); return t;
}
function notice(a, b = '') {
  return new Promise(res => {
    const P = panel(PORT ? 560 : 720, PORT ? 360 : 300, 'HEADS UP', () => res());
    para(P, P.p, a, 0, -P.hD / 2 + 70, P.wD - 120, 40, 0xffe066, 'center', 110);
    para(P, P.p, b, 0, 10, P.wD - 120, 30, 0xffffff, 'center', 100);
    const go = pill('green', 300, 'CONTINUE', 34, () => P.close()); go.y = P.hD / 2 - 62; P.p.addChild(go);
    if (CAP) after(2.2, () => P.close());
  });
}
// ---- the rules ----
const DIS = 'MALFUNCTION VOIDS ALL WINS AND PLAYS. A CONSISTENT INTERNET CONNECTION IS REQUIRED. IN THE EVENT OF A DISCONNECTION, RELOAD THE GAME TO FINISH ANY UNCOMPLETED ROUNDS. THE EXPECTED RETURN IS CALCULATED OVER MANY PLAYS. THE GAME DISPLAY IS NOT REPRESENTATIVE OF ANY PHYSICAL DEVICE AND IS FOR ILLUSTRATIVE PURPOSES ONLY. WINNINGS ARE SETTLED ACCORDING TO THE AMOUNT RECEIVED FROM THE REMOTE GAME SERVER AND NOT FROM EVENTS WITHIN THE WEB BROWSER. TM AND © 2026 ENGINE.';
const MNAME = { SLOW_COOK: 'SLOW COOK', HIGH_HEAT: 'HIGH HEAT', OVERTIME: 'OVERTIME', BATCH: 'BATCH', MYSTERY_BATCH: 'MYSTERY BATCH', SUPER_BATCH: 'SUPER BATCH', MEGA_BATCH: 'MEGA BATCH' };
const fx = v => (+v).toLocaleString('en-US', { maximumFractionDigits: 2 }) + 'x';
const PAYT = [['K', 5, 20, 100], ['C', 3, 12, 40], ['B', 2, 6, 20], ['M', 1, 3, 10], ['L', 0.8, 2, 7], ['A', 0.6, 1.5, 5], ['P', 0.6, 1.5, 5], ['O', 0.5, 1.2, 3.5], ['G', 0.5, 1.2, 3.5]];
const RULES = [
  { ti: 'THE MODES', table: () => [['MODE', 'COST', 'RTP', 'MAX WIN'], ...Object.keys(MODES).filter(m => !(JUR.disabledBuyFeature && MODES[m].cost > 3)).map(m => [MNAME[m] || m, fx(MODES[m].cost), '96.50%', fx(MODES[m].cap)])],
    foot: 'COST AND MAX WIN ARE TIMES THE BASE BET. THE RTP IS 96.50% IN EVERY MODE. ANY MODE OVER 2x THE BET ASKS YOU TO CONFIRM FIRST.' },
  { ti: 'HOW IT PAYS', pays: 1, foot: 'TIMES THE BASE BET FOR 3, 4 OR 5 OF A KIND ON A LINE, FROM THE LEFTMOST REEL. OVERTIME PAYS EVERY LINE AND TIMER WIN DOUBLE.' },
  { ti: 'WILD AND TIMER', feats: [['W', 'WILD: THE GLOWING FLASK. LANDS ON REELS 2, 3 AND 4 ONLY AND STANDS IN FOR EVERY LINE SYMBOL.'], ['T', 'TIMER: AT MOST ONE PER REEL. 3, 4 OR 5 TIMERS ANYWHERE PAY 2x, 10x OR 50x THE BASE BET, AND 3 OR MORE START THE BATCH. A TIMER BREAKS A LINE.']] },
  { ti: '20 LINES', lines: 1, foot: 'ALL 20 LINES ARE ALWAYS PLAYED. A LINE PAYS ITS LONGEST RUN FROM THE LEFTMOST REEL; WINS ON DIFFERENT LINES ARE ADDED.' },
  { ti: 'THE BATCH', tube: 1, body: 'EACH TIMER THAT STARTED IT PUTS A JAR IN THE TUBE. THEN THE SHELVES POUR: EVERY JAR THAT LANDS GOES IN THE TUBE AND RESETS THE POURS TO 3. THREE DRY POURS IN A ROW END IT. EACH JAR HOLDS A PRIZE OF 1x TO 1,000x THE BASE BET. THE RINGS LIGHT AT 6, 9, 12, 14 AND 15 JARS: x2, x3, x5, x10, AND x50 WHEN THE TUBE IS FULL (THE PERFECT BATCH). SLOW COOK: x2, x3, x5, x8, x15. THE WIN IS EVERY JAR ADDED TOGETHER, TIMES THE HIGHEST RING LIT.' },
  { ti: 'GOODIES', goods: 1 },
  { ti: 'THE BUTTONS', btns: 1 },
  { ti: 'GOOD TO KNOW', body: () => `THE RTP (RETURN TO PLAYER) IS 96.50% IN EVERY MODE. MAX WIN IS 50,000x THE BASE BET IN EVERY MODE EXCEPT SLOW COOK, WHOSE MAX WIN IS 1,460x. A ROUND STOPS AS SOON AS IT REACHES THE MAX WIN. EVERY ROUND IS DECIDED BY THE GAME SERVER BEFORE IT IS SHOWN. IF YOU LEAVE IN THE MIDDLE OF A ROUND, IT IS SHOWN AND FINISHED THE NEXT TIME YOU OPEN THE GAME. BETS FROM ${money(BETS[0])} TO ${money(BETS[BETS.length - 1])}.` },
  { ti: 'DISCLAIMER', body: DIS }];
function openRules() {
  if (PANEL_OPEN.n || menuOpen) return; const L = !PORT, wD = L ? 1100 : 600, hD = L ? 620 : 980;
  const P = panel(wD, hD, 'HOW TO PLAY'); let page = 0, pc = null;
  const x0 = -wD / 2 + 56, y0 = -hD / 2 + 64, iw = wD - 112, ih = hD - 64 - 120, f = L ? 26 : 30;
  const pg = crisp(TXT(26, 0xbeffa0), P.k); pg.y = hD / 2 - 58; P.p.addChild(pg);
  const nav = d => () => { page = (page + d + RULES.length) % RULES.length; show(); sfx('tap', 0.6); };
  const prev = pill('green', L ? 220 : 170, 'BACK', 30, nav(-1)), next = pill('green', L ? 220 : 170, 'NEXT', 30, nav(1));
  prev.position.set(-wD / 2 + (L ? 170 : 125), hD / 2 - 58); next.position.set(wD / 2 - (L ? 170 : 125), hD / 2 - 58); P.p.addChild(prev, next);
  function show() {
    if (pc) pc.destroy({ children: true }); pc = new PIXI.Container(); P.p.addChild(pc); const R = RULES[page];
    P.ti.text = R.ti; fitText(P.ti, 360); pg.text = `${page + 1} / ${RULES.length}`;
    let y = y0, footH = 0;
    if (R.foot) { const ft = para(P, pc, R.foot, 0, 0, iw, f * 0.82, 0xbeffa0, 'center', 90); footH = ft.height + 12; ft.y = y0 + ih - ft.height; }
    const room = ih - footH;
    if (R.table) { const rows = R.table(), cw = L ? [0.40, 0.18, 0.2, 0.22] : [0.38, 0.17, 0.21, 0.24], rh = Math.min(L ? 54 : 74, room / rows.length);
      rows.forEach((row, i) => { let x = x0; if (i % 2 === 0 && i) pc.addChild(new PIXI.Graphics().roundRect(x0 - 10, y + i * rh - 4, iw + 20, rh, 10).fill({ color: 0xffffff, alpha: 0.06 }));
        row.forEach((cell, j) => { const t = crisp(TXT(i ? f * (L ? 1.05 : 0.95) : f * 0.9, i ? (j === 3 ? 0xffe066 : 0xffffff) : 0xbeffa0), P.k); t.anchor.set(j ? 0.5 : 0, 0.5); t.text = cell; t.position.set(j ? x + cw[j] * iw / 2 : x, y + i * rh + rh / 2 - 4); fitText(t, cw[j] * iw - 10); pc.addChild(t); x += cw[j] * iw; }); }); }
    if (R.pays) { const cols = 3, cw = iw / cols, rh = room / 3, sz = Math.min(rh * 0.78, L ? 120 : 130);
      PAYT.forEach(([Lt, a, b2, c5], i) => { const cx = x0 + (i % cols) * cw, cy = y + Math.floor(i / cols) * rh; const sp_ = new PIXI.Sprite(U['sym_' + Lt]); sp_.anchor.set(0.5); sp_.scale.set(sz / Math.max(sp_.texture.width, sp_.texture.height));
        if (L) { sp_.position.set(cx + sz / 2 + 6, cy + rh / 2); pc.addChild(sp_); [[5, c5], [4, b2], [3, a]].forEach(([n, v], r) => { const t = crisp(TXT(f * 0.95, r ? 0xffffff : 0xffe066), P.k); t.anchor.set(0, 0.5); t.text = `${n}   ${fx(v)}`; t.position.set(cx + sz + 22, cy + rh / 2 + (r - 1) * f * 1.15); pc.addChild(t); }); }
        else { sp_.position.set(cx + cw / 2, cy + sz / 2 + 4); pc.addChild(sp_); const t = crisp(TXT(f * 0.8), P.k); t.anchor.set(0.5, 0); t.style.align = 'center'; t.text = `5: ${fx(c5)}\n4: ${fx(b2)}   3: ${fx(a)}`; t.position.set(cx + cw / 2, cy + sz + 8); fitText(t, cw - 8); pc.addChild(t); } }); }
    if (R.feats) { const rh = room / R.feats.length, sz = Math.min(rh * 0.8, L ? 190 : 200);
      R.feats.forEach(([Lt, txt], i) => { const cy = y + i * rh, sp_ = new PIXI.Sprite(U['sym_' + Lt]); sp_.anchor.set(0.5); sp_.scale.set(sz / Math.max(sp_.texture.width, sp_.texture.height));
        if (L) { sp_.position.set(x0 + sz / 2, cy + rh / 2); pc.addChild(sp_); const t = para(P, pc, txt, x0 + sz + 36, 0, iw - sz - 36, f * 1.1, 0xffffff, 'left', rh - 10); t.y = cy + (rh - t.height) / 2; }
        else { sp_.position.set(0, cy + sz / 2); pc.addChild(sp_); para(P, pc, txt, 0, cy + sz + 6, iw, f, 0xffffff, 'center', rh - sz - 14); } }); }
    if (R.lines) { const cols = L ? 5 : 4, rows = Math.ceil(20 / cols), cw = iw / cols, rh = room / rows, gw = Math.min(cw * (L ? 0.78 : 0.84), rh * 0.8 * 5 / 3), gh = gw * 3 / 5;
      DES.lines.forEach((ln, i) => { const gx = x0 + (i % cols) * cw + (cw - gw) / 2, gy = y + Math.floor(i / cols) * rh + (rh - gh) / 2 + 6, g = new PIXI.Graphics(), u = gw / 5;
        for (let c = 0; c < 5; c++) for (let r = 0; r < 3; r++) g.rect(gx + c * u + 1, gy + r * gh / 3 + 1, u - 2, gh / 3 - 2).fill({ color: ln[c] === r ? 0x9be22c : 0x2c3a2c });
        pc.addChild(g); const t = crisp(TXT(f * 0.7, 0xbeffa0), P.k); t.anchor.set(1, 0.5); t.text = String(i + 1); t.position.set(gx - 6, gy + gh / 2); pc.addChild(t); }); }
    if (R.tube) { const tw = L ? 120 : 0; if (L && TUBEPIC) { const tb = new PIXI.Sprite(TUBEPIC); tb.anchor.set(0.5); tb.scale.set(room * 0.95 / tb.texture.height); tb.position.set(x0 + tw / 2, y + room / 2); pc.addChild(tb); }
      para(P, pc, R.body, x0 + (L ? tw + 40 : 0), y, iw - (L ? tw + 40 : 0), f * 1.05, 0xffffff, 'left', room); }
    else if (R.body) para(P, pc, typeof R.body === 'function' ? R.body() : R.body, 0, y, iw, page === RULES.length - 1 ? f * 0.95 : f * 1.1, 0xffffff, 'center', room);
    if (R.goods) { const items = [['slow', 'SLOW COOK (1x): LOW VOLATILITY. GENTLER RINGS, STEADIER WINS.'], ['high', 'HIGH HEAT (1x): VERY HIGH VOLATILITY. THE FULL RECIPE, RINGS UP TO x50.'], ['overtime', 'OVERTIME (3x): LINE AND TIMER WINS PAY DOUBLE AND THE BATCH COMES ABOUT 5 TIMES AS OFTEN.'],
        ...(JUR.disabledBuyFeature ? [] : [['batch', 'BATCH (100x): THE BATCH WITH 3 JARS IN THE TUBE.'], ['mystery', 'MYSTERY BATCH (200x): A BATCH, SUPER BATCH OR MEGA BATCH AT RANDOM.'], ['super', 'SUPER BATCH (300x): 6 JARS IN, RING x2 ALREADY LIT.'], ['mega', 'MEGA BATCH (500x): 9 JARS IN, RINGS x2 AND x3 ALREADY LIT.']])];
      const rh = room / items.length, sz = rh * 0.86;
      items.forEach(([pic, txt], i) => { const cy = y + i * rh, sp_ = new PIXI.Sprite(GD[pic]); sp_.anchor.set(0.5); sp_.scale.set(sz / Math.max(GD[pic].width, GD[pic].height)); sp_.position.set(x0 + sz / 2, cy + rh / 2); pc.addChild(sp_);
        const t = para(P, pc, txt, x0 + sz + 22, 0, iw - sz - 22, f * (L ? 0.95 : 0.8), 0xffffff, 'left', rh - 4); t.y = cy + (rh - t.height) / 2; }); }
    if (R.btns) { const items = [['spin', 'SPIN, OR THE SPACE BAR. PRESS AGAIN TO SPEED UP A ROUND.'], ['minus', 'CHANGE THE BET.'], ['goodies', 'GOODIES: CHOOSE A COOKING STYLE OR BUY A BATCH.'], ['turbo', 'TURBO: FASTER ROUNDS.'], ['auto', 'AUTO: 10 SPINS IN A ROW. PRESS AGAIN OR SPIN TO STOP.'], ['cog', 'SETTINGS: SOUND AND MUSIC. THE SPEAKER MUTES EVERYTHING.']]
        .filter(([n]) => !(n === 'turbo' && JUR.disabledTurbo) && !(n === 'auto' && JUR.disabledAutoplay));
      const rh = room / items.length, sz = Math.min(rh * 0.82, 96);
      items.forEach(([n, txt], i) => { const cy = y + i * rh, tex = n === 'goodies' && SOCIAL ? U.ui_goodies_social || U.ui_goodies : U['ui_' + n], sp_ = new PIXI.Sprite(tex); sp_.anchor.set(0.5); sp_.scale.set(sz / tex.height); if (sp_.width > sz * 2) sp_.scale.set(sz * 2 / tex.width); sp_.position.set(x0 + sz, cy + rh / 2); pc.addChild(sp_);
        const t = para(P, pc, txt, x0 + sz * 2 + 24, 0, iw - sz * 2 - 24, f * (L ? 1 : 0.85), 0xffffff, 'left', rh - 4); t.y = cy + (rh - t.height) / 2; }); }
  }
  show();
}
// ---- settings: sound effects and music, each on its own switch ----
function setSound(fxOn, muOn) { SND.fx = fxOn; SND.mu = muOn; SS.set('wc_fx', fxOn ? '1' : '0'); SS.set('wc_mu', muOn ? '1' : '0'); sndGains(); if (BTN.sound) BTN.sound.alpha = fxOn || muOn ? 1 : 0.4; }
function openSettings() {
  if (PANEL_OPEN.n || menuOpen) return; const P = panel(PORT ? 560 : 640, PORT ? 420 : 380, 'SETTINGS');
  const rows = [['SOUND EFFECTS', () => SND.fx, v => setSound(v, SND.mu)], ['MUSIC', () => SND.mu, v => setSound(SND.fx, v)]];
  rows.forEach(([name, get, set], i) => { const y = -P.hD / 2 + 110 + i * 110, t = crisp(TXT(36), P.k); t.anchor.set(0, 0.5); t.text = name; t.position.set(-P.wD / 2 + 60, y); P.p.addChild(t);
    let b; const mk = () => { if (b) b.destroy({ children: true }); b = pill(get() ? 'green' : 'pink', 190, get() ? 'ON' : 'OFF', 34, () => { set(!get()); mk(); }); b.position.set(P.wD / 2 - 140, y); P.p.addChild(b); }; mk(); });
  const r = pill('green', 300, 'HOW TO PLAY', 30, () => { P.close(); openRules(); }); r.y = P.hD / 2 - 64; P.p.addChild(r);
}
// ---- Bet Replay (Engine's layout): what was played, START REPLAY, a compact copy while it runs, the same panel again with PLAY AGAIN ----
const REP = { mode: 'HIGH_HEAT', bet: 1, cm: 1, pm: 0, book: null, strip: null };
if (REPLAY) { const R = REPB || {}, q0 = (QS0.get('mode') || '').toUpperCase(), r0 = (R.mode || '').toUpperCase(), k = MODES[r0] ? r0 : MODES[q0] ? q0 : 'HIGH_HEAT', a = +(QS0.get('amount') || 0);
  REP.mode = k; REP.bet = a > 0 ? a / API : 1; REP.cm = R.costMultiplier || MODES[k].cost; REP.book = asBook(R); REP.pm = R.payoutMultiplier != null ? +R.payoutMultiplier : REP.book.payoutMultiplier / 100; }
function replayPanel(again) {
  const P = panel(PORT ? 580 : 760, PORT ? 800 : 620, 'BET REPLAY'); P.x.visible = false;
  const rows = [['MODE', MNAME[REP.mode] || REP.mode], ['BASE BET', money(REP.bet)], ['COST MULTIPLIER', fx(REP.cm)], ['TOTAL BET COST', money(REP.bet * REP.cm)], ['PAYOUT MULTIPLIER', fx(REP.pm)], ['TOTAL WIN', money(REP.bet * REP.pm)]];
  const y0 = -P.hD / 2 + 70, rh = PORT ? 72 : 52, iw = P.wD - 120;
  rows.forEach(([a, b], i) => { const y = y0 + i * rh; if (i % 2 === 0) P.p.addChild(new PIXI.Graphics().roundRect(-iw / 2 - 10, y, iw + 20, rh - 4, 10).fill({ color: 0xffffff, alpha: 0.07 }));
    const ta = crisp(TXT(PORT ? 28 : 26, 0xbeffa0), P.k); ta.anchor.set(0, 0.5); ta.text = a; ta.position.set(-iw / 2, y + rh / 2 - 2); fitText(ta, iw * 0.55); P.p.addChild(ta);
    const tb = crisp(TXT(PORT ? 32 : 30, i === 5 ? 0xffe066 : 0xffffff), P.k); tb.anchor.set(1, 0.5); tb.text = b; tb.position.set(iw / 2, y + rh / 2 - 2); fitText(tb, iw * 0.45); P.p.addChild(tb); });
  para(P, P.p, 'THIS IS A REPLAY OF A PREVIOUS ROUND. NO BETS WILL BE PLACED.', 0, y0 + rows.length * rh + 10, iw, PORT ? 24 : 22, 0xffffff, 'center', P.hD / 2 - 118 - (y0 + rows.length * rh + 10));
  const go = pill('pink', PORT ? 380 : 400, again ? 'PLAY AGAIN' : 'START REPLAY', 40, () => { P.close(); runReplay(); }); go.y = P.hD / 2 - 66; P.p.addChild(go);
  window.__replayGo = () => { if (!P.closed) { P.close(); runReplay(); } };
}
function runReplay() {
  const W = app.screen.width, s = PORT ? W / 620 : Math.min(W / 1280, app.screen.height / 720), c = new PIXI.Container(); topC.addChild(c); REP.strip = c;
  const tg = new PIXI.Sprite(BA.tag); tg.anchor.set(0, 0.5); tg.scale.set((PORT ? 520 : 420) * s / BA.tag.width); c.addChild(tg);
  const a = TXT((PORT ? 26 : 22) * s, 0xbeffa0), b = TXT((PORT ? 22 : 18) * s); a.anchor.set(0, 0.5); b.anchor.set(0, 0.5); c.addChild(a, b);
  a.text = 'REPLAY: ' + (MNAME[REP.mode] || REP.mode); b.text = `${money(REP.bet)} x ${fx(REP.cm)} = ${money(REP.bet * REP.cm)}   WIN ${fx(REP.pm)}`;
  a.position.set(tg.width * 0.08, -tg.height * 0.16); b.position.set(tg.width * 0.08, tg.height * 0.17); fitText(a, tg.width * 0.84); fitText(b, tg.width * 0.84);
  c.position.set(PORT ? (W - tg.width) / 2 : 12 * s, (PORT ? 60 : 44) * s);
  const k = REP.mode, buy = MODES[k].cost > 3; if (!buy) MODE = k; G.shownWin = 0; updBar();
  spin(buy ? k : null, { mode: k, bet: REP.bet, book: REP.book, open: false });
}
function replayDone() { if (REP.strip) { REP.strip.destroy({ children: true }); REP.strip = null; } after(0.6, () => replayPanel(true)); }
// ---------- one round ----------
// every round: a local book (demo, films), the server's round (Engine), a replay, or a round left open on the server (resume)
async function spin(buy, given) {
  if (G.busy || menuOpen) return; const m = given ? given.mode : buy || MODE, cost = MODES[m].cost, b = given ? given.bet : bet();
  if (!given && !NET) await books(m);
  if (!given && G.bal < b * cost - 1e-9) { toast('NOT ENOUGH BALANCE'); G.auto = 0; updBar(); return; }
  G.busy = true; G.skip = false; G.shownWin = 0; const tStart = performance.now(); updBar();
  let book, open = false;
  if (given) { book = given.book; open = !!given.open; }
  else if (NET) {
    try { const r = await rgsCall('/wallet/play', { amount: Math.round(b * API), mode: m }); book = asBook(r.round); open = !!r.round.active; if (r.balance) G.bal = r.balance.amount / API; }
    catch (e) { G.busy = false; G.auto = 0; updBar(); toast(netWord(e)); return; }
  } else { book = pickBook(m); G.bal -= b * cost; }
  updBar(); sfx('click', 0.4); clearLines(); dimAll(null);
  BTN.spin.rotation = 0; ROUND.cur = { book, m, b, cost };
  const evs = book.events, ev = evs.find(e => e.type === 'spin');
  stopTimers = 0; TUBE.to = LEVELS[0];
  if (!ev) {                                  // a bought batch: no reels, straight in
    G.buy = buy; updBar();
    const p = await batch(evs, b, true); await banner(0, p, evs.some(e => e.type === 'end' && e.maxWin) ? 'max' : 'total');
    const end = evs.find(e => e.type === 'end'); const total = end.win / 10 * b;
    G.buy = null; G.shownWin = total; await settle(total, open, tStart); return;
  }
  await spinReels(ev.board);
  const x = ev.win / 10;                       // in base bets
  // the hero acts on every spin (ladder): loss / one timer / small / building / big
  const tm = ev.timers;
  if (!evs.some(e => e.type === 'bonus')) {
    if (x >= 25) { cook.act('celebrate'); cat.act('nuts'); }
    else if (x >= 5) { cook.act('brow'); cat.act('stalk'); }
    else if (x > 0) { cook.act('grin'); cat.act('tilt'); }
    else if (tm === 2) { /* the near miss already played (scratch / hide) */ }
    else if (tm === 1) { cat.act('tilt'); if (Math.random() < 0.5) cook.act('brow'); }
    else { if (Math.random() < 0.5) cook.act(Math.random() < 0.5 ? 'brow' : 'hide'); else cat.act(Math.random() < 0.5 ? 'tilt' : 'stalk'); }
  }
  await showWins(ev, b);
  let total = ev.win / 10 * b;
  if (x >= 25) await banner(x, total);
  if (evs.some(e => e.type === 'bonus')) { const p = await batch(evs, b); total += p; await banner(0, total, evs.some(e => e.type === 'end' && e.maxWin) ? 'max' : 'total'); }
  const end = evs.find(e => e.type === 'end'); total = end.win / 10 * b;
  G.shownWin = total;
  TUBE.to = LEVELS[0]; TUBE.col = RINGCOL[0];
  await settle(total, open, tStart);
  if (G.auto > 0 && !REPLAY) { G.auto--; updBar(); await wait(0.25); spin(); }
}
const ROUND = { cur: null };
function asBook(r) { return { id: r.betID || r.id || 0, payoutMultiplier: Math.round((r.payoutMultiplier || 0) * 1e8) / 1e6, events: r.state || [] }; }
// the round is paid: locally by adding the win; on Engine the server pays at end-round and its balance is the last word
async function settle(total, open, tStart) {
  updBar(); await wait(total > 0 ? 0.4 : 0.15);
  const left = (JUR.minimumRoundDuration || 0) - (performance.now() - tStart); if (left > 0 && !CAP) await new Promise(r => setTimeout(r, left));   // real time: SKIP and turbo never shorten it
  if (REPLAY) { G.busy = false; updBar(); replayDone(); return; }
  if (NET) { if (open) await endRound(); }
  else G.bal += total;
  G.busy = false; updBar();
}
async function endRound() {
  // keep trying on the real clock (not the game's, which SKIP shortens) until the server has the round closed: the win must land exactly once
  for (let i = 0; ; i++) {
    try { const r = await rgsCall('/wallet/end-round', {}); if (r.balance) G.bal = r.balance.amount / API; return; }
    catch (e) { if (e && (e.code === 'NETWORK' || /^HTTP_5/.test(e.code))) { toast('CONNECTION LOST: TRYING AGAIN'); await new Promise(r => setTimeout(r, Math.min(10000, 2000 + 1000 * i))); continue; } toast(netWord(e)); return; }
  }
}
// Engine keeps a round left unfinished (the player closed the game mid-round): say so, play it, then close it
async function resumeOpen(r) {
  const m = MODES[r.mode] ? r.mode : 'HIGH_HEAT', b = (r.amount || API) / API; let i = 0; BETS.forEach((v, j) => { if (Math.abs(v - b) < Math.abs(BETS[i] - b)) i = j; }); G.betI = i;
  if (MODES[m].cost <= 3) MODE = m; updBar();
  await notice('YOU LEFT A ROUND UNFINISHED', `${(GOOD[m] && GOOD[m].name) || m}, BET ${money(b)}. PRESS TO FINISH IT`);
  await spin(MODES[m].cost > 3 ? m : null, { mode: m, bet: b, book: asBook(r), open: true });
}
// ---------- the ticker ----------
let last = now();
app.ticker.add(() => {
  const t = now(), dt = Math.min(0.1, t - last); last = t;
  for (const R of REELS) { reelPos(R, t); layReel(R); }
  tickAnims(t); syncTop(); tickLines(t); tickJars(t); tickFlick(t); tickNight(t); drawTube(t, dt); FG.forEach((s, i) => { s.rotation = s.r0 + 0.012 * Math.sin(t * 0.9 + i * 2); }); cook.tick(); cat.tick();
  if (BTN.spin && G.busy) BTN.spin.rotation += dt * 1.5 * (G.turbo ? 2 : 1); else if (BTN.spin) BTN.spin.rotation *= 0.85;
});
await Promise.all([animP, titlesP, panelP, batchP, goodiesP, nightP]);
window.__loaded && window.__loaded();
let seen = false; try { seen = !!localStorage.getItem('wc_seen'); } catch (e) {}
const wantSplash = qs.has('splash') || (!CAP && !seen && !qs.has('nosplash'));
window.__game = { G, spin, REELS, TUBE, cook, cat, lineC, PANEL, LINES, tickLines, now, app, REP };
Object.assign(window.__game, { openRules, openSettings, openGoodies, pickMenu: m => menuOpen && menuOpen.pick(m), cancelAll: () => { if (confirmCard.open && !confirmCard.open.destroyed) confirmCard.open.cancel(); if (menuOpen) menuOpen.closeMenu(); [...OPENP].forEach(P => P.close()); } });
// the screen turned (or a window was dragged from wide to tall): reload into the other layout when nothing is going on, keeping bet, turbo and the demo balance
if (!CAP && !qs.has('port') && !qs.has('land')) setInterval(() => { const want = innerHeight > innerWidth * 1.05; if (want !== PORT && !G.busy && !menuOpen && !PANEL_OPEN.n && !REPLAY) { SS.set('wc_bet', G.betI); SS.set('wc_turbo', G.turbo ? 1 : 0); if (!NET) SS.set('wc_bal', G.bal.toFixed(2)); location.reload(); } }, 400);
if (REPLAY) replayPanel(false);
else if (!CAP && wantSplash) splash3();
if (!REPLAY && AUTH && AUTH.round && AUTH.round.active) resumeOpen(AUTH.round);
if (CAP) {
  // a scripted session: the forced books (?books=...) one after another, a short beat between rounds
  const nR = +(qs.get('rounds') || FORCE.length || 6); let done = 0;
  window.__DUR = +(qs.get('dur') || 60);
  const seek = (v, t) => new Promise(r => { if (Math.abs(v.currentTime - t) < 0.001) return r(); const f = () => { v.removeEventListener('seeked', f); r(); }; v.addEventListener('seeked', f); v.currentTime = t; });
  const srcs = [bg, ...cookM.m, ...catM.m].map(o => o.texture ? o.texture.source : o.shader.resources.uTexture);
  let started = false;
  window.__render = async t => {
    if (!started) { started = true; if (wantSplash) after(0.3, () => splash3()); after(wantSplash ? 3.6 : 1.2, async function loop() { if (done >= nR) return;
      const mAt = +(qs.get('menuat') ?? -1), mm = qs.get('menu');
      if (qs.get('panel')) { const pn = qs.get('panel'); if (pn === 'settings') openSettings(); else { openRules(); for (let i = 0; i < +(qs.get('page') || 0); i++) modalC.children.at(-1).children[1].children.find(o => o.t && o.t.text === 'NEXT').emit('pointerup'); } done = nR; return; }
      if (mm && done === mAt) { const p = openGoodies(); await wait(2.4 / sp()); menuOpen && menuOpen.pick(mm); await wait(2.0 / sp()); confirmCard.open && confirmCard.open.ok && confirmCard.open.ok(); const b_ = await p; if (b_) await spin(b_); else { await wait(0.8); await spin(); } }
      else await spin();
      done++; if (done < nR) after(0.7, loop); }); }
    VT = t;
    app.ticker.update(t * 1000);
    for (let i = 0; i < 4; i++) await null;
    await Promise.all([seek(bgV, (t % bgV.duration) - (t % bgV.duration) % (1 / 24) + 0.5 / 24), ...[cook, cat].flatMap(A => [seek(A.vs[A.f], A.want() + 0.5 / 24), seek(A.vs[1 - A.f], A.wantB() + 0.5 / 24)])]);
    srcs.forEach(s => s.update());
    app.renderer.render(app.stage);
  };
  window.__ready = true;
}
