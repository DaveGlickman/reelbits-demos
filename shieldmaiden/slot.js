// SHIELDMAIDEN, Stage 4: the playable base game (5 reels x 4 rows, ways), adapted from Well Cooked's page4 kit.
// Scene = the Stage 1 painted screen (tools/s4/prep.py: the clip's first frame, the mentor painted out, the reel window emptied).
// She is a stacked-alpha video of the HeyGen clip (colour above, matte below): in the base game the clip's own background
// shows round her (rect alpha in the shader), in the hall only her matte. The old man appears only in the bonus.
// Spins come from outcome.js (a local stand-in) until the real books land in math/library.
import * as PIXI from './pixi.min.mjs';
import * as OUT from './outcome.js';
const QS0 = new URLSearchParams(location.search), qs = QS0.get('rgs_url') ? new URLSearchParams(QS0.has('capture') ? 'capture' : '') : QS0;
// ---------- Engine's game server (RGS): kept from Well Cooked. With rgs_url + sessionID every round comes from the server ----------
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
  [/BONUS BUY/gi, 'BONUS PICK'], [/\bBOUGHT\b/gi, 'CHOSEN'], [/\bBUYS\b/gi, 'PICKS'], [/\bBUYING\b/gi, 'PICKING'], [/\bBUY\b/gi, 'PICK'], [/\bPURCHASE\b/gi, 'PICK'], [/\bBETS\b/gi, 'PLAYS'], [/\bBETTING\b/gi, 'PLAYING'], [/\bBET\b/gi, 'PLAY'], [/\bWAGERS?\b/gi, 'PLAY'], [/\bGAMBL\w*/gi, 'PLAY'],
  [/\bPAYS\b/gi, 'WINS'], [/\bPAYING\b/gi, 'WINNING'], [/\bPAYOUTS?\b/gi, 'WIN'], [/\bPAY\b/gi, 'WIN'], [/\bPAID\b/gi, 'WON'], [/\bCOSTS\b/gi, 'IS'], [/\bCOST\b/gi, 'PLAY'], [/\bCASH\b/gi, 'COINS'], [/\bMONEY\b/gi, 'COINS'], [/\bSTAKE\b/gi, 'PLAY'], [/\bDEPOSIT\b/gi, 'GET COINS'], [/\bCASINO\b/gi, 'GAME'],
  [/THE PLAYER'S CURRENCY/gi, "THE PLAYER'S COIN TYPE"], [/\bCURRENCY\b/gi, 'COIN TYPE'], [/\bCREDITS?\b/gi, 'COINS'], [/\bWITHDRAW\w*/gi, 'COLLECT'], [/\bPAYERS?\b/gi, 'PLAYER'], [/\bREBET\b/gi, 'PLAY AGAIN'], [/\bBE AWARDED\b/gi, 'BE GIVEN']];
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
const [GEO, ANIMI] = await Promise.all([J('./assets/geo.json'), J('./assets/anim/index.json').catch(() => ({}))]);
const CAP = qs.has('capture'); let VT = 0;
if (CAP) { let ms = 0x9e3779b9; Math.random = () => { ms = (ms + 0x6D2B79F5) >>> 0; let t = ms; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; OUT.seed(4242); }   // films repeat exactly (the audit films the page twice, with and without the characters)
const PORT = qs.has('port') || (!qs.has('land') && innerHeight > innerWidth * 1.05);
const L = PORT ? GEO.port : GEO.land, KEY = PORT ? 'port' : 'land';
// laptop2 (15 Dec): the laptop characters use no mattes. Base: her clip region with its own background, the base plate's frame drawn
// in front of her. Hall: two clips of one painting (she moves in one, he in the other), joined under the reel frame. Phone is unchanged.
const L2 = !PORT && !!L.hall2;
{ const ff = new FontFace('Cinzel', 'url(./assets/ui/Cinzel.ttf)', { weight: '400 900' }); await ff.load(); document.fonts.add(ff); }
const app = new PIXI.Application();
await app.init({ autoStart: !CAP, resizeTo: window, background: 0x0d0f14, antialias: true, resolution: Math.min(2, devicePixelRatio || 1), autoDensity: true, preference: 'webgl' });
document.body.prepend(app.canvas);
const now = () => CAP ? VT : performance.now() / 1000;
const prog = v => window.__progress && window.__progress(v);
// ---------- sound: the SHIELDMAIDEN kit (assets/audio, CC0). Older cue names map onto it (ALIAS). A capture logs every cue for the film's track ----------
const ALIAS = { anticip: 'anticipation', reelspin: 'reel_spin', reelstop1: 'reel_stop1', reelstop2: 'reel_stop2', reelstop3: 'reel_stop3', reelstop4: 'reel_stop4', reelstop5: 'reel_stop5',
  ring: 'rune_light', ring_big: 'rune_light', total: 'total_win', trigger: 'fire_whoosh', win_line: 'win_small', win_nice: 'win_medium', win_mega: 'win_big', drop: 'rune_light',
  tap: 'click', open: 'click', close: 'click', confirm: 'click', buy: 'click', rollup: 'coin_tick', cheer: 'win_big', gasp: 'anticipation', perfect: 'total_win' };
const SYMSND = { axe: 'axe_chop', raven: 'raven_caw', horn: 'war_horn', wild: 'shield_thump' };
const SND = { ctx: null, meta: {}, buf: {}, fx: SS.get('sm_fx') !== '0', fxG: null, loops: {}, last: {} };
const SFXLOG = [], MUSLOG = []; window.__sfx = () => SFXLOG; window.__mus = () => MUSLOG;
async function sndInit() {
  if (SND.ctx || CAP) return;
  try { const C = window.AudioContext || window.webkitAudioContext; SND.ctx = new C(); } catch (e) { return; }
  const c = SND.ctx; SND.fxG = c.createGain(); SND.fxG.connect(c.destination); SND.fxG.gain.value = SND.fx ? 1 : 0;
  try { SND.meta = await J('./assets/audio/sounds.json'); } catch (e) { return; }
  for (const k of Object.keys(SND.meta)) fetch(`./assets/audio/${SND.meta[k].file}`).then(r => r.arrayBuffer()).then(a => c.decodeAudioData(a)).then(b => { SND.buf[k] = b; }).catch(() => {});
}
const unlock = () => { sndInit().then && setTimeout(() => { if (!MUS || !SND.loops['music_' + MUS]) { const k = MUS || 'base'; MUS = null; music(k); } }, 1500); if (SND.ctx && SND.ctx.state !== 'running') SND.ctx.resume().catch(() => {}); };
addEventListener('pointerdown', unlock); addEventListener('keydown', unlock);
document.addEventListener('visibilitychange', () => { if (SND.ctx) (document.hidden ? SND.ctx.suspend() : SND.ctx.resume()).catch(() => {}); });
const gainOf = n => (SND.meta[n] && SND.meta[n].gain) ?? 1;
function sfx(name, vol = 1, rate = 1) {
  name = ALIAS[name] || name;
  const t = now(); if (SND.last[name] !== undefined && t - SND.last[name] < 0.06) return; SND.last[name] = t;
  if (CAP) { SFXLOG.push([+t.toFixed(3), name, vol, 0]); return; }
  const c = SND.ctx, b = SND.buf[name]; if (!c || !b || !SND.fx) return;
  const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.playbackRate.value = rate; g.gain.value = vol * gainOf(name); s.connect(g).connect(SND.fxG); s.start();
}
function loop(name, on, vol = 1) {
  name = ALIAS[name] || name;
  const t = now(), Lp = SND.loops[name];
  if (CAP) { if (on && !Lp) SND.loops[name] = { t0: t, vol }; else if (!on && Lp) { SFXLOG.push([+Lp.t0.toFixed(3), name, Lp.vol, +(t - Lp.t0).toFixed(3)]); delete SND.loops[name]; } return; }
  const c = SND.ctx; if (!c) return;
  if (on) { if (Lp || !SND.buf[name]) return; const s = c.createBufferSource(), g = c.createGain(); s.buffer = SND.buf[name]; s.loop = true; g.gain.setValueAtTime(0, c.currentTime); g.gain.linearRampToValueAtTime(vol * gainOf(name), c.currentTime + 0.08); s.connect(g).connect(SND.fxG); s.start(); SND.loops[name] = { s, g }; }
  else if (Lp) { const tt = c.currentTime; Lp.g.gain.cancelScheduledValues(tt); Lp.g.gain.setValueAtTime(Lp.g.gain.value, tt); Lp.g.gain.linearRampToValueAtTime(0, tt + 0.15); Lp.s.stop(tt + 0.2); delete SND.loops[name]; }
}
let MUS = null;
function music(k) {   // base: music_base + amb_wind; bonus: music_bonus + amb_fire (crossfaded loops)
  if (MUS === k) return; const was = MUS; MUS = k;
  if (CAP) { MUSLOG.push([+now().toFixed(3), k]); return; }
  if (was) { loop('music_' + was, false); loop(was === 'base' ? 'amb_wind' : 'amb_fire', false); }
  loop('music_' + k, true, 1); loop(k === 'base' ? 'amb_wind' : 'amb_fire', true, 1);
}
function setSound(on) { SND.fx = on; SS.set('sm_fx', on ? '1' : '0'); if (SND.fxG) SND.fxG.gain.value = on ? 1 : 0; updBar(); }

// ---------- loading: the first screen, then the rest streams ----------
const U = {}; let nDone = 0;
const SYMS = ['axe', 'helmet', 'ship', 'horn', 'raven', 'r_teal', 'r_cream', 'r_violet', 'r_ember', 'wild', 'scatter', 'empty'];
const list = [['base', `./assets/scene/${KEY}_base.webp`], ['slotlit', `./assets/scene/${KEY}_slot_lit.webp`], ...SYMS.map(n => ['sym_' + n, `./assets/sym/${n}.webp`]), ...(L2 ? [['bframe', './assets/scene/land_base_frame.webp'], ['title', './assets/scene/land_title.webp']] : [])];
await Promise.all(list.map(async ([k, u]) => { U[k] = await PIXI.Assets.load(u); prog(++nDone / (list.length + 3)); }));
const hallP = Promise.all([['hall', 'hall'], ['fTop', 'frame_top'], ['fBand', 'frame_band'], ['fBot', 'frame_bot']].map(([k, n]) => PIXI.Assets.load(`./assets/scene/${KEY}_${n}.webp`).then(t => { U[k] = t; })));
const fxP = Promise.all([...[...Array(8)].map((_, i) => ['emb' + i, `fx/embers${i}`]), ...[...Array(6)].map((_, i) => ['dust' + i, `fx/dust${i}`])].map(([k, p]) => PIXI.Assets.load(`./assets/${p}.webp`).then(t => { U[k] = t; }).catch(() => {})));
// painted UI pieces (art/ui, when they land): used where present, code placeholders otherwise (TODO)
const UIN = ['spin', 'spin_down', 'turbo', 'auto', 'bonus', 'minus', 'plus', 'info', 'sound', 'menu', 'plaque', 'counter', 'strip', 'tag', 'panel'];
const uiP = await Promise.all(UIN.map(n => PIXI.Assets.load(`./assets/ui/${n}.webp`).then(t => { U['ui_' + n] = t; }).catch(() => {})));
// painted win titles, buy cards and panels: streamed after the first screen
const ART2 = [['t_big', 'titles/big'], ['t_mega', 'titles/mega'], ['t_epic', 'titles/epic'], ['t_total', 'titles/total'], ['b_elder', 'buy/elder'], ['b_first', 'buy/first'], ['b_two', 'buy/two'], ['b_four', 'buy/four'],
  ['p_land', 'panel/land'], ['p_port', 'panel/port'], ['p_btn', 'panel/btn_big'], ['p_btns', 'panel/btn_small']];
const artP = Promise.all(ART2.map(([k, p]) => PIXI.Assets.load(`./assets/${p}.webp`).then(t => { U[k] = t; }).catch(() => {})));
const ANIM = {};
const animP = Promise.all(Object.entries(ANIMI).map(async ([n, m]) => { ANIM[n] = await Promise.all([...Array(m.n)].map((_, i) => PIXI.Assets.load(`./assets/anim/${n}/f${i}.webp`))); ANIM[n].k = m.k; }));

// ---------- the characters: stacked-alpha videos ----------
function video(src) {
  const v = document.createElement('video'); v.muted = true; v.defaultMuted = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.setAttribute('muted', ''); v.loop = false; v.preload = 'auto'; v.crossOrigin = 'anonymous'; v.src = src;
  return new Promise(res => { v.addEventListener('loadeddata', () => res(v), { once: true }); v.addEventListener('error', () => res(null), { once: true }); v.load(); });
}
const [herV, himV] = await Promise.all([video(`./assets/chars/${KEY}_her.mp4`), L2 ? null : video(`./assets/chars/${KEY}_him.mp4`)]);
// laptop2: the hall clips (she / he), streamed after the first screen
const hallVP = L2 ? Promise.all([video('./assets/chars/land_hall_her.mp4'), video('./assets/chars/land_hall_him.mp4')]) : Promise.resolve([null, null]);
// the warm-lit hall clips (both characters lit by the fire): streamed after the first screen, used in the bonus
const bonusVP = L.charsB ? Promise.all([video(`./assets/chars/${KEY}_her_b.mp4`), video(`./assets/chars/${KEY}_him_b.mp4`)]) : Promise.resolve([null, null]);
prog(1);
const vtex = v => new PIXI.Texture({ source: new PIXI.VideoSource({ resource: v, autoPlay: false, autoUpdate: true, alphaMode: 'no-premultiply-alpha' }) });
const VS = `in vec2 aPosition; in vec2 aUV; out vec2 vUV;
uniform mat3 uProjectionMatrix; uniform mat3 uWorldTransformMatrix; uniform mat3 uTransformMatrix;
void main() { mat3 mvp = uProjectionMatrix * uWorldTransformMatrix * uTransformMatrix; gl_Position = vec4((mvp * vec3(aPosition, 1.0)).xy, 0.0, 1.0); vUV = aUV; }`;
// uBase 1: the clip's own background shows inside uBox (x0,x1,y0,y1 feather, in the character's uv), the matte everywhere else
const FS = `in vec2 vUV; uniform sampler2D uTexture; uniform float uBase; uniform vec4 uBox; uniform float uBright; uniform float uCut; uniform vec3 uTint; uniform float uMk;
void main() { vec3 c = texture2D(uTexture, vUV).rgb; float m = texture2D(uTexture, vec2(vUV.x, vUV.y + 0.5)).r; m = clamp((m - 0.03) * uMk, 0.0, 1.0);
  vec2 p = vec2(vUV.x, vUV.y * 2.0); float r = (1.0 - smoothstep(uBox.x, uBox.y, p.x)) * (1.0 - smoothstep(uBox.z, uBox.w, p.y));
  float a = max(m, r * uBase); a *= mix(1.0 - smoothstep(uCut, uCut + 0.02, p.x), 1.0, uBase); c = c * uBright * uTint; gl_FragColor = vec4(c * a, a); }`;
// laptop2: a plain video (no matte), full opacity, with an optional soft left / right edge (uF: x0,x1 fade in, x2,x3 fade out, in uv)
// 16 Dec: uZ = a lower-right zone (uv x, y where it starts, then the matte offset) where only HER is kept (cut by her matte): her clip's
// own baked ground there did not match the repainted plate beside the frame's bottom-left foot and read as a block (Dave)
const FSP = `in vec2 vUV; uniform sampler2D uTexture; uniform vec4 uF; uniform vec4 uZ;
void main() { vec3 c = texture2D(uTexture, vUV).rgb; float a = smoothstep(uF.x, uF.y, vUV.x) * (1.0 - smoothstep(uF.z, uF.w, vUV.x));
  float z = smoothstep(uZ.x, uZ.x + 0.035, vUV.x) * smoothstep(uZ.y, uZ.y + 0.06, vUV.y);
  float m = smoothstep(0.22, 0.78, texture2D(uTexture, vec2(vUV.x + uZ.z, vUV.y)).r); a *= mix(1.0, m, z * uZ.w); gl_FragColor = vec4(c * a, a); }`;
const VTX = new Map(), vtexC = v => { if (!VTX.has(v)) VTX.set(v, vtex(v)); return VTX.get(v); };   // laptop4: one texture per clip, shared by its meshes
function plainV(v, w, h, f = [-2, -1, 2, 3], u1 = 1, zone = [2, 2, 0, 0]) {   // u1: the colour part's right edge in the video (laptop4: her matte strip sits right of it)
  const tex = vtexC(v);
  const geometry = new PIXI.MeshGeometry({ positions: new Float32Array([0, 0, w, 0, w, h, 0, h]), uvs: new Float32Array([0, 0, u1, 0, u1, 1, 0, 1]), indices: new Uint32Array([0, 1, 2, 0, 2, 3]) });
  const U_ = new PIXI.UniformGroup({ uF: { value: new Float32Array(f), type: 'vec4<f32>' }, uZ: { value: new Float32Array(zone), type: 'vec4<f32>' } });
  const m = new PIXI.Mesh({ geometry, shader: PIXI.Shader.from({ gl: { vertex: VS, fragment: FSP }, resources: { uTexture: tex.source, chr: U_ } }) }); m.u = U_.uniforms; m.ug = U_; return m;
}
// laptop4: her copy IN FRONT of the frame and reels, only over x ox0..ox1 (world): the clip's colour there, cut by her matte (a
// strip of the same video, right of the colour part, so the two can never drift apart). Compression noise in the matte is cut off.
// 16 Dec: uK = a keep-out box (uv) over the base frame's bottom-left foot: her matte picks up the misty ground there and washed the
// foot out, so her front copy is cut inside it (uKon = 0 during the strike, when the axe really lands in front of it).
const FSO = `in vec2 vUV; uniform sampler2D uTexture; uniform float uAo; uniform vec4 uK; uniform float uKon;
void main() { vec3 c = texture2D(uTexture, vUV).rgb; float m = texture2D(uTexture, vec2(vUV.x + uAo, vUV.y)).r; float a = smoothstep(0.22, 0.78, m);
  float k = step(uK.x, vUV.x) * step(vUV.x, uK.z) * step(uK.y, vUV.y) * step(vUV.y, uK.w); a *= 1.0 - uKon * k; gl_FragColor = vec4(c * a, a); }`;
function overV(v, s) {   // s: { ov: [x0, x1], tw, ao, h } in world px (tw = the video's whole width, ao = where the matte strip starts)
  const tex = vtexC(v), [x0, x1] = s.ov, w = x1 - x0, h = s.h;
  const geometry = new PIXI.MeshGeometry({ positions: new Float32Array([0, 0, w, 0, w, h, 0, h]), uvs: new Float32Array([x0 / s.tw, 0, x1 / s.tw, 0, x1 / s.tw, 1, x0 / s.tw, 1]), indices: new Uint32Array([0, 1, 2, 0, 2, 3]) });
  const kb = s.keep || [0, 0, 0, 0]; const U_ = new PIXI.UniformGroup({ uAo: { value: (s.ao - x0) / s.tw, type: 'f32' }, uK: { value: new Float32Array([kb[0] / s.tw, kb[1] / h, kb[2] / s.tw, kb[3] / h]), type: 'vec4<f32>' }, uKon: { value: s.keep ? 1 : 0, type: 'f32' } });
  const m = new PIXI.Mesh({ geometry, shader: PIXI.Shader.from({ gl: { vertex: VS, fragment: FSO }, resources: { uTexture: tex.source, ov: U_ } }) }); m.position.set(x0, 0); m.u = U_.uniforms; return m;
}
function stacked(v, w, h, box) {
  const tex = vtex(v);
  const geometry = new PIXI.MeshGeometry({ positions: new Float32Array([0, 0, w, 0, w, h, 0, h]), uvs: new Float32Array([0, 0, 1, 0, 1, 0.5, 0, 0.5]), indices: new Uint32Array([0, 1, 2, 0, 2, 3]) });
  const U_ = new PIXI.UniformGroup({ uBase: { value: 1, type: 'f32' }, uBox: { value: new Float32Array(box), type: 'vec4<f32>' }, uBright: { value: 1, type: 'f32' }, uCut: { value: 2, type: 'f32' }, uTint: { value: new Float32Array([1, 1, 1]), type: 'vec3<f32>' }, uMk: { value: 1.04, type: 'f32' } });
  const shader = PIXI.Shader.from({ gl: { vertex: VS, fragment: FS }, resources: { uTexture: tex.source, chr: U_ } });
  const m = new PIXI.Mesh({ geometry, shader }); m.u = U_.uniforms; m.ug = U_; return m;
}
const CHM = L.chars, MAPACT = { roar: 'strike', strike: 'roar', grip: 'nod' };
class Actor {   // 15 Dec: no jumps. An act waits for the idle frame it was cut to follow (acts[n][2]: idle offsets, two per ping-pong
  // cycle), plays, then hands back to the idle frame it ends on (acts[n][3]). act() resolves when the act really starts.
  // live: the video plays and is seeked at those seams only; capture: want() gives the exact video time for the virtual clock.
  constructor(v, acts) { this.v = v; this.acts = acts; this.cur = 'idle'; this.t0 = 0; this.pend = null; if (v) { v.currentTime = acts.idle[0]; if (!CAP) v.play().catch(() => {}); } }
  act(n) {
    if (this.alt) n = this.alt(n); if (!this.acts[n]) n = MAPACT[n]; const a = this.acts[n || '-']; if (!a || !this.v) return Promise.resolve(0);
    if (this.cur === n) return Promise.resolve(a[4] || 0);
    if (this.pend) { this.pend.n = n; return this.pend.p; }
    let res; const p = new Promise(r => { res = r; }); this.pend = { n, p, res, t: now() }; return p;
  }
  untilHit(n, max) {   // laptop3: resolves once act n has reached its hit (axe overhead), or it is not coming, or after max seconds
    if (this.alt) n = this.alt(n); if (!this.acts[n]) n = MAPACT[n]; const a = this.acts[n || '-'], t0 = now(); if (!a || !this.v) return Promise.resolve();
    return new Promise(r => { const f = () => { const on = this.cur === n, q = this.pend && this.pend.n === n;
      if ((on && now() - this.t0 >= (a[4] || 0)) || (!on && !q) || now() - t0 >= max) { app.ticker.remove(f); r(); } }; app.ticker.add(f); });
  }
  get free() { return this.cur === 'idle' && !this.pend; }
  idleOff() { const i = this.acts.idle, L = i[1] - i[0]; return CAP ? ((now() - this.t0) % L + L) % L : this.v.currentTime - i[0]; }
  want() { const a = this.acts[this.cur]; return Math.min(a[1] - 0.6 / 24, this.cur === 'idle' ? a[0] + this.idleOff() : a[0] + now() - this.t0); }
  start(n) { const a = this.acts[n]; this.cur = n; this.t0 = now(); const P = this.pend; this.pend = null; if (!CAP) { this.v.currentTime = a[0] + 0.001; this.v.play().catch(() => {}); } P.res(a[4] || 0); }
  back() { const a = this.acts[this.cur], i = this.acts.idle, r = a[3] || 0; this.cur = 'idle'; this.t0 = now() - r; if (this.pend) this.pend.t = now(); if (!CAP) { this.v.currentTime = i[0] + r + 0.001; this.v.play().catch(() => {}); } }
  tick() {
    if (!this.v) return; const a = this.acts[this.cur], i = this.acts.idle;
    if (this.cur === 'idle') {
      if (!CAP && (this.v.currentTime >= i[1] - 0.02 || this.v.ended || this.v.currentTime < i[0] - 0.05)) { this.v.currentTime = i[0] + 0.001; this.v.play().catch(() => {}); }
      if (this.pend) { const e = this.acts[this.pend.n][2], o = this.idleOff(), L = i[1] - i[0];
        const near = e.some(x => { const d = ((o - x) % L + L) % L; return d < 1.5 / 24; });
        if (near || now() - this.pend.t > (this.acts.idle[1] - this.acts.idle[0]) + 0.1) this.start(this.pend.n); }
      return;
    }
    if (CAP ? now() - this.t0 >= a[1] - a[0] - 0.02 : (this.v.currentTime >= a[1] - 0.03 || this.v.ended)) this.back();
  }
}
const herA = new Actor(herV, CHM.her.acts), himA = new Actor(himV, CHM.him.acts); let her = herA, him = himA, herB = null, himB = null;
addEventListener('pointerdown', () => { for (const v of [herV, himV]) if (v && v.paused) v.play().catch(() => {}); }, { once: true });

// ---------- the world ----------
const fill = new PIXI.Sprite(U.base); fill.alpha = 0.6; fill.filters = [new PIXI.BlurFilter({ strength: 24 })]; app.stage.addChild(fill);
const world = new PIXI.Container(); app.stage.addChild(world);
const plate = new PIXI.Sprite(U.base); world.addChild(plate);
const [GX0, GY0, GX1] = L.grid, PXc = L.px, TW = L.tile[0], PYc = L.py, TH = L.tile[1]; let GY1 = L.grid[3];
let ROWS = 4;                                    // the bonus grows this to 5 and 6: the painted frame grows with it (Stage 5)
const cellXY = (c, r) => [GX0 + (c + 0.5) * PXc, GY0 + (r + 0.5) * PYc];
// the embers (painted loop, art/embers) sit on the plate, behind the frame
const embC = new PIXI.Container(); world.addChild(embC);
// the frame group: the painted frame pieces (hall only; the base plate has its frame painted in), the reels, the rune row.
// It grows with the grid (top / repeated band / bottom, cells keep their size) and is fitted to the screen (fitFrame).
const frameG = new PIXI.Container(); world.addChild(frameG);
const FRM = L.frame, FCX = PORT ? L.W / 2 : (L.grid[0] + L.grid[2]) / 2;
const fTop = new PIXI.Sprite(), fBot = new PIXI.Sprite(); let fBand = null; fTop.y = FRM.top; fBot.y = FRM.band; frameG.addChild(fTop, fBot); fTop.visible = fBot.visible = false;
const reelC = new PIXI.Container(); frameG.addChild(reelC);
const winBack = new PIXI.Graphics(); winBack.blendMode = 'add'; frameG.addChild(winBack);   // anticipation: the reels still to stop glow blue
const reelMask = new PIXI.Graphics(); frameG.addChild(reelMask); reelC.mask = reelMask;
const glowC = new PIXI.Container(); frameG.addChild(glowC); glowC.mask = new PIXI.Graphics(); frameG.addChild(glowC.mask);
// 16 Dec: in the laptop bonus hall the frame's bottom corner feet reach ~55 px over the window's bottom corners, but the reels draw above
// the frame, so symbols (and the new row while the frame grows) painted over the feet. The window mask now has the feet's bevel cut out
// (traced from land_frame_bot: texture y + FRM.band + ext = frame y; right foot mirrored at x' = 2093 - x), so symbols pass behind them.
const drawMasks = h => { for (const m of [reelMask, glowC.mask]) { m.clear();
  if (L2 && fTop.visible) { const oy = FRM.band + (h - (GY0 + 4 * PYc)), x0 = GX0 - 4, x1 = GX1 + 4, yb = h + 2;
    const N = [[556, 447], [559, 456], [566, 464], [578, 469], [606, 472]], P = [x0, GY0 - 2, x1, GY0 - 2, x1, oy + 447];   // 16 Dec: the bottom corners are now the top capitals flipped
    for (const [x, y] of N) P.push(2093 - x, oy + y); P.push(2093 - 606, yb, 606, yb); for (const [x, y] of [...N].reverse()) P.push(x, oy + y); P.push(x0, oy + 447);
    m.poly(P).fill(0xffffff); }
  else m.rect(GX0 - 4, GY0 - 2, GX1 - GX0 + 8, h - GY0 + 4).fill(0xffffff); } };
drawMasks(GY1);
const winC = new PIXI.Container(); frameG.addChild(winC);                 // winning symbols lifted out of the reel window
// the rune row in the lintel: each slot can light (base: rune stones landed this spin; bonus: the Elder's runes, kept)
const SLOTS = L.slots.map(([x, y]) => { const s = new PIXI.Sprite(U.slotlit); s.anchor.set(0.5); s.position.set(x, y); s.alpha = 0; s.k = (L.sr * 2 + 2) / U.slotlit.width; s.scale.set(s.k); frameG.addChild(s); return s; });
const slotState = SLOTS.map(() => ({ on: false, t: -9 }));
function lightSlot(i, on = true) { if (i < 0 || i > 4) return; slotState[i].on = on; slotState[i].t = now(); if (on) sfx('ring', 0.8, 1 + 0.08 * i); }
function tickSlots(t) { SLOTS.forEach((s, i) => { const st = slotState[i], u = t - st.t; s.alpha += ((st.on ? 1 : 0) - s.alpha) * 0.25; const p = st.on && u < 0.45 ? 1 + 0.3 * Math.sin(Math.PI * u / 0.45) : 1; s.scale.set(s.k * p * (st.on ? 1 + 0.025 * Math.sin(t * 4 + i) : 1)); }); }
// laptop2: the layers under the frame. baseL = her clip with its own background + the base plate's frame in front of her;
// hallL = the two hall clips. Only one shows at a time (the fire burn crosses from one to the other, both live)
const baseL = new PIXI.Container(), hallL = new PIXI.Container(); hallL.visible = false;
const baseO = new PIXI.Container(), hallO = new PIXI.Container(); hallO.visible = false;   // laptop4: her copy in front of the frame and reels
if (L2) { world.addChildAt(hallL, world.getChildIndex(embC)); world.addChildAt(baseL, world.getChildIndex(embC));
  world.addChild(baseO, hallO);
  // laptop3: the page's own title, over both scenes' clips (their own titles are painted out in tools/s4/prep_land2.py), so the axe passes behind it
  const ts = new PIXI.Sprite(U.title); ts.position.set(...L.title); world.addChild(ts); }
const herM = L2 ? plainV(herV, CHM.her.w, CHM.her.h, [-2, -1, CHM.her.feather[0] / CHM.her.tw, CHM.her.feather[1] / CHM.her.tw], CHM.her.w / CHM.her.tw, CHM.her.ao ? [430 / CHM.her.tw, 830 / CHM.her.h, (CHM.her.ao - CHM.her.ov[0]) / CHM.her.tw, 1] : undefined) : stacked(herV, CHM.her.w, CHM.her.h, PORT ? [688 / CHM.her.w, 722 / CHM.her.w, 0.935, 0.965] : [0.43, 0.448, 2, 3]);
herM.position.set(CHM.her.x, CHM.her.y);
if (L2) { baseL.addChild(herM); const bf = new PIXI.Sprite(U.bframe); bf.position.set(...L.baseFrame); baseL.addChild(bf); const fo = overV(herV, Object.assign({}, CHM.her, { keep: [430, 700, 680, 1015] })); baseO.addChild(fo);
  app.ticker.add(() => { fo.u.uKon = herA.cur === 'strike' ? 0 : 1; }); }
else { herM.u.uBase = 0; world.addChild(herM); }   // cleanup: she is her matte alone in both scenes; the plate behind her is clean (tools/s4/cleanplate.py)
let herBM = null, himBM = null;
const himM = himV ? stacked(himV, CHM.him.w, CHM.him.h, [0, 0, 0, 0]) : Object.assign(new PIXI.Container(), { u: {}, ug: { update() {} } }); himM.position.set(CHM.him.x, CHM.him.y); himM.u.uBase = 0; himM.visible = false; world.addChildAt(himM, world.getChildIndex(frameG));
let herH = null, himH = null, herE = null, himF = null;   // laptop2: the hall actors and their clips
async function hallCast() {
  if (!L2 || herH) return; const [hv, mv] = await hallVP; if (!hv || !mv) return; const B = L.hall2, j = B.join;
  herH = new Actor(hv, B.her.acts); himH = new Actor(mv, B.him.acts);
  herH.alt = n => n === 'roar' && ROWS < 5 ? 'grip' : n;   // laptop3: with the 4-row frame her roar's shield goes behind the pillar; she grips the axe instead
  herE = plainV(hv, B.her.w, B.her.h, [-2, -1, 2, 3], B.her.w / B.her.tw); herE.position.set(B.her.x, B.her.y); hallO.addChild(overV(hv, B.her));
  himF = plainV(mv, B.him.w, B.him.h, [(j[0] - B.him.x) / B.him.w, (j[1] - B.him.x) / B.him.w, 2, 3]); himF.position.set(B.him.x, B.him.y);   // his side fades in over the join, under the frame
  hallL.addChild(herE, himF);
  if (G.inBonus) scene(true); else if (!CAP) { hv.pause(); mv.pause(); }
}
// phone: the old man stands just behind the frame's right shoulder and moves with the frame group, so the frame always hides where his cut-out ends
if (PORT) { frameG.addChildAt(himM, 0); himM.y += 80; }
const fxC = new PIXI.Container(); world.addChild(fxC);                  // dust puffs, sparks
const tagC = new PIXI.Container(); frameG.addChild(tagC);                // amount tags (frame coordinates)
// ---------- reels ----------
const SYMFIT = 1.0;
function fitSym(s, n) { const tex = U['sym_' + n]; s.texture = tex; const k = Math.min(TW * SYMFIT / tex.width, TH * SYMFIT / tex.height); s.scale.set(k); s.k = k; s.n = n; }
const blurF = new PIXI.BlurFilter({ strengthX: 0, strengthY: 14, quality: 2 });
// 16 Dec (Dave: "when the reels are spinning they slightly go outside of the frame"): the blurred strip is one solid column, so it filled
// the whole window to its edges and ran over the frame's bottom bar, where the still symbols stop short of it. While a reel runs blurred
// it is clipped to its own column of symbol art (the tiles' painted edge, rounded like them), so it never reaches the frame.
const REELS = [0, 1, 2, 3, 4].map(c => { const w = new PIXI.Container(), cont = new PIXI.Container(), cm = new PIXI.Graphics(); w.addChild(cont, cm); reelC.addChild(w); cm.visible = false; return { c, w, cont, cm, sprites: [], strip: [], n: 0, p: 0, t0: 0, T: 0, state: 'still' }; });
function reelBlur(R, on) {
  if (on === !!R.blur) return; R.blur = on;
  R.cont.filters = on ? [blurF] : null;
  if (on) { const cx = GX0 + (R.c + 0.5) * PXc, aw = TW * 0.968, ah = TH * 0.968, iy = (PYc - ah) / 2;
    R.cm.clear().roundRect(cx - aw / 2, GY0 + iy, aw, GY1 - GY0 - 2 * iy, TW * 0.07).fill(0xffffff); R.cm.visible = true; R.w.mask = R.cm; }
  else { R.w.mask = null; R.cm.visible = false; }
}
const FILL = ['axe', 'helmet', 'ship', 'horn', 'raven', 'r_teal', 'r_cream', 'r_violet', 'r_ember', 'r_teal', 'r_cream', 'r_violet', 'r_ember', 'helmet', 'raven'];
const rndSym = c => { const s = FILL[Math.floor(Math.random() * FILL.length)]; return Math.random() < 0.04 && c > 0 && c < 4 ? 'wild' : Math.random() < 0.03 ? 'scatter' : s; };
let shown = OUT.board(4, 0.06);
function setStrip(R, strip, n) {
  R.strip = strip; R.n = n;
  while (R.sprites.length < strip.length) { const s = new PIXI.Sprite(); s.anchor.set(0.5); R.cont.addChild(s); R.sprites.push(s); }
  R.sprites.forEach((s, j) => { s.visible = j < strip.length; if (j < strip.length) { fitSym(s, strip[j]); s.tint = 0xffffff; s.filters = null; } });
}
for (const R of REELS) setStrip(R, [...shown[R.c]], 0);
// ---------- Stage 5: the frame grows with the grid. 4 -> 5 -> 6 rows: the painted frame opens by a band per row (cells keep their
// size), grinding like stone (grid_grow, a rumble, dust at the base, a thump and a camera nudge), then the whole frame group is
// fitted: phone keeps its base above the bet bar and grows up over the hall (scaling a little past 5 rows); laptop keeps the
// lintel at the top and scales to stay clear of the values row. instant: already grown (a bought bonus as the hall appears) ----------
const FR = { ext: 0, from: 0, to: 0, t0: -9, d: 1.0, after: null };
function fitFrame() {
  const ext = FR.ext;
  if (fBand) { fBand.height = Math.max(1, ext); fBand.visible = fTop.visible && ext > 0.5; } fBot.y = FRM.band + ext;
  drawMasks(GY0 + 4 * PYc + ext);
  if (PORT) { const s = Math.min(1, (FRM.bot - 700) / (FRM.bot - FRM.top + ext)); frameG.scale.set(s); frameG.pivot.set(FCX, FRM.bot + ext); frameG.position.set(FCX, FRM.bot); }
  else { const s = Math.min(1, 1050 / (FRM.bot + ext)); frameG.scale.set(s); frameG.pivot.set(FCX, 0); frameG.position.set(FCX, 0); }
}
function setRowsNow(n) { ROWS = n; GY1 = GY0 + n * PYc;
  shown = shown.map((col, c) => { const a = col.slice(0, n); while (a.length < n) a.push(rndSym(c)); return a; });
  for (const R of REELS) { setStrip(R, [...shown[R.c]], 0); R.p = 0; layReel(R); } }
function growRows(n, instant = false) {
  const to = (n - 4) * PYc; if (n === ROWS && Math.abs(FR.to - to) < 0.5 && (instant ? Math.abs(FR.ext - to) < 0.5 : true)) return Promise.resolve();
  if (n > ROWS) setRowsNow(n);
  FR.from = FR.ext; FR.to = to; FR.after = n < ROWS ? () => setRowsNow(n) : null;
  if (instant) { FR.ext = to; FR.t0 = -9; fitFrame(); if (FR.after) { FR.after(); FR.after = null; } return Promise.resolve(); }
  FR.t0 = now(); FR.d = 1.05 * Math.min(1, sp() * 1.4); sfx('grid_grow', 1); shakeW(5, FR.d); camNudge(0.012, FR.d);
  grindDust(0.25);
  return new Promise(r => { FR.done = r; });
}
function tickFrame(t) {
  if (FR.t0 < 0) return; const u = Math.min(1, (t - FR.t0) / FR.d);
  // heavy stone: slow to start, grinding judder, a hard stop with a small settle
  const e = u < 1 ? u * u * (3 - 2 * u) + 0.012 * Math.sin(u * 46) * Math.sin(Math.PI * u) : 1;
  FR.ext = FR.from + (FR.to - FR.from) * e; fitFrame();
  if (u >= 1) { FR.t0 = -9; shakeW(14, 0.3); camNudge(-0.015, 0.35); grindDust(1); sfx('ground_strike', 0.45); if (FR.after) { FR.after(); FR.after = null; } if (FR.done) { const d = FR.done; FR.done = null; d(); } }
}
function layReel(R) { const cx = GX0 + (R.c + 0.5) * PXc, cy0 = GY0 + 0.5 * PYc; R.sprites.forEach((s, j) => { if (j < R.strip.length) s.position.set(cx, cy0 + ((j - R.n) + R.p) * PYc); }); }
REELS.forEach(layReel);
function reelPos(R, t) {     // a wind-up (the reel lifts), the run with blur, an overshoot past the stop that settles back
  if (R.state !== 'spin') return;
  const u = (t - R.t0) / R.T, D = R.n;
  if (u < 0) { R.p = 0; return; }
  if (u >= 1) { R.p = D; R.state = 'still'; reelBlur(R, false); setStrip(R, R.strip.slice(0, ROWS), 0); R.p = 0; R.onStop && R.onStop(); return; }
  if (u < 0.10) { R.p = -0.14 * Math.sin(Math.PI * u / 0.10); reelBlur(R, false); return; }
  const q = (u - 0.10) / 0.90;
  if (q < 0.84) { R.p = D * q / 0.84; reelBlur(R, true); return; }
  const v = (q - 0.84) / 0.16; R.p = D + 0.2 * Math.sin(Math.PI * v) * (1 - v) ** 1.5; reelBlur(R, false);
}
const cellSprite = (c, r) => REELS[c].sprites[r];
// ---------- money and the round source ----------
const BETS = [0.1, 0.2, 0.4, 0.6, 1, 2, 4, 6, 10, 20, 50, 100];
let JUR = {}, AUTH = null, REPB = null;
try { const r = await NETP; if (REPLAY) REPB = r; else AUTH = r; } catch (e) { fatal(REPLAY ? 'REPLAY NOT FOUND' : netWord(e)); console.warn('server: ' + ((e && e.code) || e)); await new Promise(() => {}); }
if (AUTH) { JUR = (AUTH.config && AUTH.config.jurisdiction) || {}; CUR = ((AUTH.balance && AUTH.balance.currency) || CUR).toUpperCase(); const bl = AUTH.config && AUTH.config.betLevels; if (bl && bl.length) BETS.splice(0, 99, ...bl.map(v => v / API)); }
if (JUR.socialCasino) SOCIAL = true;
const DEFI = AUTH && AUTH.config && AUTH.config.betLevels ? Math.max(0, AUTH.config.betLevels.indexOf(AUTH.config.defaultBetLevel)) : 4;
const MODES = { BASE: { cost: 1, name: 'BASE GAME', max: '50,000x' }, STEADY: { cost: 1, name: 'STEADY', max: '3,469x', spin: true }, RUNE_HUNT: { cost: 3, name: 'RUNE HUNT', max: '50,000x', spin: true }, ELDERS_RUNES: { cost: 100, name: "THE ELDER'S RUNES", card: 'b_elder', lit: 0 }, ONE_RUNE: { cost: 160, name: 'FIRST RUNE LIT', card: 'b_first', lit: 1 },
  TWO_RUNES: { cost: 240, name: 'TWO RUNES LIT', card: 'b_two', lit: 2 }, FOUR_RUNES: { cost: 420, name: 'FOUR RUNES LIT', card: 'b_four', lit: 4 } };
const PAYTAB = { axe: [0.6, 2, 7.5], helmet: [0.5, 1.5, 4], ship: [0.4, 1, 3], horn: [0.3, 0.8, 2], raven: [0.3, 0.6, 1.5], r_teal: [0.1, 0.3, 0.8], r_cream: [0.1, 0.3, 0.8], r_violet: [0.1, 0.2, 0.6], r_ember: [0.1, 0.2, 0.6] };
const MAXWIN = '50,000x'; for (const k in MODES) MODES[k].max = MODES[k].max || MAXWIN;
const G = { bal: AUTH ? AUTH.balance.amount / API : CAP ? 1000 : +(SS.get('sm_bal') ?? 1000), betI: Math.min(BETS.length - 1, CAP || (NET && SS.get('sm_rot') !== '1') ? DEFI : +(SS.get('sm_bet') ?? DEFI)), turbo: !CAP && SS.get('sm_turbo') === '1', auto: 0, busy: false, shownWin: 0, inBonus: false, mode: !CAP && MODES[SS.get('sm_mode')] && !MODES[SS.get('sm_mode')].card ? SS.get('sm_mode') : 'BASE', fs: 0, fsN: 0, skip: false };
SS.set('sm_rot', '0');
const bet = () => G.betX ?? BETS[G.betI];   // betX: the bet of a replay or of a round left open (it need not be one of today's levels)
if (qs.get('seed')) OUT.seed(+qs.get('seed'));
// ONE place the page gets a round: the Stage 3 books (assets/books/<MODE>.json, loaded on demand, picked by weight), adapted to the
// page's events. `want` (films only) picks a kind of round from the same books. outcome.js stays as the fallback if a book file is missing.
const LET = { A: 'axe', H: 'helmet', L: 'ship', N: 'horn', R: 'raven', T: 'r_teal', C: 'r_cream', V: 'r_violet', E: 'r_ember', W: 'wild', S: 'scatter' };
const BOOKS = {};
// Stage 6: gzipped books only (the plain .json copies are gone); on Engine (NET) the server deals every round, so no book is fetched
const loadBooks = m => NET ? Promise.resolve(null) : BOOKS[m] || (BOOKS[m] = fetch(`./assets/books/${m}.json.gz`).then(r => r.ok && typeof DecompressionStream !== 'undefined' ? new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).json() : null).then(d => { if (d) { d.tw = BigInt(d.totalWeight); d.books.forEach(b => { b.w = BigInt(b.weight); }); } return d; }).catch(() => null));
let rs = qs.get('seed') ? +qs.get('seed') >>> 0 : 0; const rnd = () => { if (!qs.get('seed')) return Math.random(); rs = (rs + 0x6D2B79F5) >>> 0; let t = rs; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
function pickBook(d) { const r = BigInt(Math.floor(rnd() * 2 ** 52)) * d.tw / BigInt(2 ** 52); let acc = 0n; for (const b of d.books) { acc += b.w; if (acc > r) return b; } return d.books[d.books.length - 1]; }
const toBoard = (str, rows) => [0, 1, 2, 3, 4].map(c => [...Array(rows)].map((_, r) => LET[str[c * rows + r]]));
const toCells = (cells, rows) => cells.map(i => [Math.floor(i / rows), i % rows]);
const toWins = (b, ways) => ways.map(([l, n, w, p]) => { const sy = LET[l], cells = []; for (let c = 0; c < n; c++) b[c].forEach((x, r) => { if (x === sy || x === 'wild') cells.push([c, r]); }); return { sym: sy, n, ways: w, pay: p / 10, cells }; }).sort((a, b_) => b_.pay - a.pay);
function adapt(bk) {
  const ev = bk.events.map(e => {
    if (e.type === 'spin') { const b = toBoard(e.board, e.rows); return { type: 'spin', rows: e.rows, board: b, wins: toWins(b, e.ways), scat: toCells(e.stoneCells, e.rows), scatPay: e.stonePay / 10, win: e.win / 10 }; }
    if (e.type === 'bonus') return { ...e };
    if (e.type === 'freeSpin') { const b = toBoard(e.board, e.rows); return { type: 'fs', i: e.n, rows: e.rows, board: b, wins: toWins(b, e.ways), scat: toCells(e.stoneCells, e.rows), litFrom: e.lit, lit: e.litAfter, rowsAfter: e.rowsAfter, x: e.mult, blessing: !!e.blessing, win: e.pay / 10, total: e.total / 10, spinsLeft: e.spinsLeft }; }
    if (e.type === 'bonusEnd') return { type: 'bonusEnd', win: e.pay / 10, lit: e.lit, blessing: e.blessing };
    return { type: 'end', win: e.win / 10, maxWin: e.maxWin };
  });
  return { payoutMultiplier: bk.payoutMultiplier / 100, events: ev, id: bk.id };
}
const WANT = { lose: b => b.payoutMultiplier === 0 && b.events[0].stones < 2, small: b => b.payoutMultiplier > 0 && b.payoutMultiplier < 300 && b.events.length === 2 && b.events[0].ways.length >= 1,
  multi: b => b.events.length === 2 && b.events[0].ways.length >= 2 && b.payoutMultiplier < 1000, tease: b => b.events.length === 2 && b.events[0].stones === 2,
  big: b => b.events.length === 2 && b.payoutMultiplier >= 1200 && b.payoutMultiplier < 4000,
  trigger: b => b.events.some(e => e.blessing) && b.events.filter(e => e.type === 'freeSpin').length <= 17 && b.payoutMultiplier < 30000 };
async function getRound(mode, want) {
  const d = await loadBooks(mode);
  if (!d) return localRound(mode, want);
  if (want && WANT[want]) { const pool = d.books.filter(WANT[want]); if (pool.length) return adapt(pool[Math.floor(rnd() * pool.length)]); }
  return adapt(pickBook(d));
}
loadBooks('BASE');
function localRound(mode, want) {   // fallback stand-in (outcome.js)
  if (!want) return OUT.round(mode);
  if (want === 'trigger') return OUT.round(mode, { trigger: [1, 0, 1, 0, 1] });
  for (let i = 0; i < 5000; i++) { const r = OUT.round(mode), s = r.events[0], x = r.payoutMultiplier, sc = s.scat.length;
    if (sc >= 3) continue;
    if (want === 'lose' && x === 0 && sc < 2) return r; if (want === 'small' && x > 0 && x < 3 && s.wins.length >= 1) return r; if (want === 'multi' && s.wins.length >= 2 && x < 10) return r;
    if (want === 'big' && x >= 12) return r; if (want === 'tease' && sc === 2) return r; }
  return OUT.round(mode);
}
// ---------- the bar (Dave's layout: balance + bet with -/+ left, win centre, turbo / SPIN / auto right; a small BONUS coin) ----------
// TODO(art): every button is a code placeholder until the painted pieces land in art/ui (spin, turbo, auto, bonus, minus, plus, info, sound)
const GOLD = 0xffcf6a, LAB = 0xe9c89a, BRONZE = 0xc8892e, DARK = 0x15110d;
const TXT = (px, fill = 0xffffff, stroke = 0x1a0e06) => { const t = new PIXI.Text({ text: '', style: { fontFamily: 'Cinzel', fontWeight: '900', fontSize: px, fill, stroke: { color: stroke, width: Math.max(2, px / 5.5), join: 'round' }, dropShadow: { color: 0x000000, alpha: 0.5, blur: 0, distance: px * 0.07, angle: Math.PI / 2 } } }); t.anchor.set(0.5); return t; };
function fitText(t, maxW) { t.scale.set(1); if (t.width > maxW) t.scale.set(maxW / t.width); }
const barC = new PIXI.Container(); app.stage.addChild(barC);
const topC = new PIXI.Container(); app.stage.addChildAt(topC, app.stage.getChildIndex(barC));   // banners sit under the bar: no callout covers the HUD
const modalC = new PIXI.Container(); app.stage.addChild(modalC);
const BTN = {}, LBL = {};
function icon(kind, r) {     // TODO(art) placeholder icons, drawn: carved dark stone discs with a bronze rim
  const g = new PIXI.Graphics(); const big = kind === 'spin';
  g.circle(0, 0, r).fill({ color: DARK, alpha: 0.88 }).stroke({ color: BRONZE, width: r * (big ? 0.1 : 0.13) });
  g.circle(0, 0, r * 0.8).stroke({ color: 0x6a4618, width: r * 0.04 });
  const ink = { color: 0xf4d9a0, width: r * 0.13, cap: 'round', join: 'round' };
  if (kind === 'spin') { for (const a0 of [0.35, 0.35 + Math.PI]) { g.arc(0, 0, r * 0.46, a0, a0 + 2.3).stroke(ink); const a1 = a0 + 2.3, x = Math.cos(a1) * r * 0.46, y = Math.sin(a1) * r * 0.46, tx = -Math.sin(a1), ty = Math.cos(a1); g.poly([x + tx * r * 0.2, y + ty * r * 0.2, x + Math.cos(a1) * r * 0.16, y + Math.sin(a1) * r * 0.16, x - Math.cos(a1) * r * 0.16, y - Math.sin(a1) * r * 0.16]).fill(0xf4d9a0); } }
  else if (kind === 'turbo') g.poly([r * 0.12, -r * 0.55, -r * 0.3, r * 0.08, -r * 0.02, r * 0.08, -r * 0.14, r * 0.55, r * 0.32, -r * 0.1, r * 0.04, -r * 0.1]).fill(0xf4d9a0);
  else if (kind === 'auto') { g.arc(0, 0, r * 0.42, -2.6, 1.9).stroke(ink); g.poly([-r * 0.62, -r * 0.08, -r * 0.2, -r * 0.08, -r * 0.42, -r * 0.42]).fill(0xf4d9a0); }
  else if (kind === 'minus' || kind === 'plus') { g.moveTo(-r * 0.4, 0).lineTo(r * 0.4, 0).stroke(ink); if (kind === 'plus') g.moveTo(0, -r * 0.4).lineTo(0, r * 0.4).stroke(ink); }
  else if (kind === 'info') { g.circle(0, -r * 0.36, r * 0.1).fill(0xf4d9a0); g.moveTo(0, -r * 0.1).lineTo(0, r * 0.42).stroke(ink); }
  else if (kind === 'sound') { g.poly([-r * 0.45, -r * 0.18, -r * 0.2, -r * 0.18, r * 0.12, -r * 0.45, r * 0.12, r * 0.45, -r * 0.2, r * 0.18, -r * 0.45, r * 0.18]).fill(0xf4d9a0); g.arc(r * 0.2, 0, r * 0.32, -0.8, 0.8).stroke({ ...ink, width: r * 0.08 }); }
  else if (kind === 'bonus') { g.clear(); g.circle(0, 0, r).fill(0x7a4a12).stroke({ color: 0xffd27a, width: r * 0.12 }); g.circle(0, 0, r * 0.74).fill(0xb57a22).stroke({ color: 0x5a3208, width: r * 0.06 }); }
  return g;
}
function button(parent, name, x, y, r, onTap, label) {
  const c = new PIXI.Container(); c.position.set(x, y); parent.addChild(c);
  const tex = U['ui_' + name]; const art = tex ? new PIXI.Sprite(tex) : icon(name, r); if (tex) { art.anchor.set(0.5); art.scale.set(2 * r / tex.width); } c.addChild(art); c.art = art;
  if (name === 'bonus' && !tex) { const t = TXT(r * 0.46, 0xfff1c8, 0x3a1e04); t.text = 'BONUS'; c.addChild(t); fitText(t, r * 1.5); }
  if (label && !NOLAB) { const t = TXT(Math.max(LABMIN, r * 0.4), LAB); t.text = label; t.y = r + Math.max(10, r * 0.3); c.addChild(t); LBL[name + 'L'] = t; }
  if (onTap) {
    c.eventMode = 'static'; c.cursor = 'pointer'; c.hitArea = new PIXI.Circle(0, 0, r * 1.15);
    c.on('pointerdown', () => { if (c.dis) return; art.scale.set(art.scale.x * 0.92); c.down = true; if (name === 'spin' && U.ui_spin_down) art.texture = U.ui_spin_down; });
    const up = () => { if (c.down) { art.scale.set(art.scale.x / 0.92); c.down = false; if (name === 'spin' && U.ui_spin) art.texture = U.ui_spin; } };
    c.on('pointerup', () => { const was = c.down; up(); if (!c.dis && was) { sfx('click', 0.5); onTap(); } }); c.on('pointerupoutside', up);
  }
  BTN[name] = c; return c;
}
function value(parent, key, lab, x, y, px, w = px * 5.2) {
  if (U.ui_plaque) { const p = new PIXI.NineSliceSprite({ texture: U.ui_plaque, leftWidth: 34, rightWidth: 34, topWidth: 26, bottomWidth: 26 }); const k = px * 1.55 / U.ui_plaque.height; p.width = w / k; p.height = U.ui_plaque.height; p.scale.set(k); p.pivot.set(p.width / 2, p.height / 2); p.position.set(x, y + px * 0.14); parent.addChild(p); value.last = p; } else value.last = null;
  const a = TXT(Math.max(LABMIN, px * 0.58), LAB); a.visible = !NOLAB; a.text = lab; a.position.set(x, y - px * (U.ui_plaque ? 1.02 : 0.62)); parent.addChild(a); const v = TXT(px, 0xffffff); v.position.set(x, y + px * 0.12); parent.addChild(v); LBL[key + 'L'] = a; LBL[key] = v; v.plaque = value.last; return v; }
const enable = (name, on) => { const b = BTN[name]; if (!b) return; b.dis = !on; b.alpha = on ? 1 : 0.45; };
const tapBet = d => () => { if (G.busy || G.inBonus) return; G.betI = Math.max(0, Math.min(BETS.length - 1, G.betI + d)); SS.set('sm_bet', G.betI); sfx('tap', 0.6); updBar(); };
let LABMIN = 17, NOLAB = false;   // label sizes: never under ~9.5 screen px; on the tiniest screens the captions go and the values grow
let BS = 1, VIEW = { top: 0, bot: 0 }, WB = { k: 1, x: 0, y: 0 };
function buildBar() {
  barC.removeChildren(); for (const k in BTN) delete BTN[k]; for (const k in LBL) delete LBL[k];
  const W = app.screen.width, H = app.screen.height;
  let fsAt;
  NOLAB = false; LABMIN = PORT ? Math.max(23, 9.5 / world.scale.x) : 17;
  if (PORT) {   // world units (Stage 2 stills): SPIN centre under the frame with turbo / auto beside it, menu + info left, sound + BONUS right; values row on the iron strip below
    const C = new PIXI.Container(); barC.addChild(C); C.scale.set(world.scale.x); C.position.copyFrom(world.position);
    const yV = Math.min(VIEW.bot - 52, L.fbot + 241), yS = Math.min(yV - 150, L.fbot + 94);
    if (U.ui_strip) { const st = new PIXI.Sprite(U.ui_strip); st.anchor.set(0.5); st.width = 900; st.height = 70; st.position.set(489, yV + 6); C.addChild(st); }
    value(C, 'bal', 'BALANCE', 205, yV, 36, 250); value(C, 'win', 'WIN', 489, yV, 40, 250); value(C, 'bet', 'BET', 773, yV, 36, 190);
    button(C, 'minus', 62, yV + 6, 34, tapBet(-1)); button(C, 'plus', 916, yV + 6, 34, tapBet(1));
    // 16 Dec (Dave: "too small for someone with fat fingers"): INFO and SOUND go to the top corners, so the bottom row has
    // room for bigger MENU / TURBO / SPIN / AUTO / BUY.
    button(C, 'spin', 489, yS, 100, () => spinTap());
    button(C, 'turbo', 298, yS - 10, 56, toggleTurbo, 'TURBO'); button(C, 'auto', 680, yS - 10, 56, toggleAuto, 'AUTO');
    button(C, 'menu', 88, yS - 16, 52, () => openMenu(), 'MENU'); button(C, 'bonus', 890, yS - 20, 62, () => bonusTap(), 'BUY');
    const yT = VIEW.top + 52;
    button(C, 'info', 50, yT, 40, () => openRules(), 'INFO'); button(C, 'sound', 928, yT, 40, () => setSound(!SND.fx), 'SOUND');
    for (const k of ['menuL', 'infoL', 'soundL', 'bonusL', 'turboL', 'autoL']) if (LBL[k]) fitText(LBL[k], 120);
    fsAt = [C, 489, yS, 1.25];
  } else {      // Stage 2 stills: the SPIN column in the open sky on the right, the values row along the bottom under the frame, menu / info / sound bottom right.
    // Laid out in world units but scaled up on small screens (bs) so values stay readable at 400x225; kept on screen and apart.
    const k = world.scale.x, bs = Math.max(k, Math.min(0.34, W / 1250)); BS = bs;
    const wx = x => world.position.x + x * k, wy = y => world.position.y + y * k;
    const T = H < 330;   // the tiniest screens (400x225): no captions, bigger values; menu / info / sound go to the top-right corner
    LABMIN = Math.max(17, 9.5 / bs); NOLAB = T;
    const ib = T ? 1.3 : 1;
    const Mc = new PIXI.Container(); Mc.scale.set(bs); barC.addChild(Mc);
    if (T) Mc.position.set(W - 4 * bs, 34 * bs * ib); else Mc.position.set(Math.min(W, wx(L.W)) - 8 * bs, Math.min(H, wy(L.H)) - (52 + (LABMIN - 17) * 1.3) * bs);   // Stage 6: 8 up, the MENU / INFO / SOUND captions were cut by the screen's foot
    const mg = T ? 74 * ib : Math.max(82, LABMIN * 4);
    button(Mc, 'sound', -40 * ib, 0, 30 * ib, () => setSound(!SND.fx), 'SOUND'); button(Mc, 'info', -40 * ib - mg, 0, 30 * ib, () => openRules(), 'INFO'); button(Mc, 'menu', -40 * ib - 2 * mg, 0, 30 * ib, () => openMenu(), 'MENU');
    const Vc = new PIXI.Container(); Vc.scale.set(bs); barC.addChild(Vc);
    if (T) { Vc.position.set(W / 2 - 22 * bs, H - 30 * bs * ib);
      value(Vc, 'bal', 'BALANCE', -380, 0, 32 * ib, 270); value(Vc, 'win', 'WIN', -70, 0, 36 * ib, 250);
      button(Vc, 'minus', 112, 4, 26 * ib, tapBet(-1)); value(Vc, 'bet', 'BET', 280, 0, 32 * ib, 230); button(Vc, 'plus', 448, 4, 26 * ib, tapBet(1)); }
    else { Vc.position.set(Math.min(wx(959), Mc.x - 250 * bs - 540 * bs), Math.min(H, wy(L.H)) - 36 * bs);
      value(Vc, 'bal', 'BALANCE', -359, 0, 32, 240); value(Vc, 'win', 'WIN', 0, 0, 36, 240);
      button(Vc, 'minus', 207, 4, 26, tapBet(-1)); value(Vc, 'bet', 'BET', 359, 0, 32, 200); button(Vc, 'plus', 511, 4, 26, tapBet(1)); }
    const Sc = new PIXI.Container(); barC.addChild(Sc);
    if (T) { const sc = bs * 0.8; Sc.scale.set(sc); Sc.position.set(W - 104 * sc - 4, Math.min(H - 70 * bs * ib - 170 * sc, Math.max(Mc.y + 50 * bs + 260 * sc, H * 0.5)));
      button(Sc, 'spin', 0, 0, 100, () => spinTap()); button(Sc, 'turbo', -50, 150, 42, toggleTurbo, 'TURBO'); button(Sc, 'auto', 50, 150, 42, toggleAuto, 'AUTO'); button(Sc, 'bonus', 0, -175, 62, () => bonusTap(), 'BUY BONUS');
      fsAt = [Sc, 0, 120, 0.85]; }
    else { Sc.scale.set(bs); Sc.position.set(Math.min(wx(1755), W - 160 * bs), Math.max(250 * bs, Math.min(wy(560), Mc.y - 290 * bs)));
      button(Sc, 'spin', 0, 0, 100, () => spinTap());
      button(Sc, 'turbo', -112, 128, 39, toggleTurbo, 'TURBO'); button(Sc, 'auto', 112, 128, 39, toggleAuto, 'AUTO');
      button(Sc, 'bonus', 0, -180, 56, () => bonusTap(), 'BUY BONUS');
      fsAt = [Sc, 0, Math.min(365, (Mc.y - 70 * bs - Sc.y) / bs), 1]; }
  }
  // the FREE SPINS box, shown in the bonus over the BET value
  const fsB = new PIXI.Container(); fsAt[0].addChild(fsB); fsB.position.set(fsAt[1], fsAt[2]); fsB.scale.set(fsAt[3]);
  if (U.ui_counter) { const fr = new PIXI.Sprite(U.ui_counter); fr.anchor.set(0.5); fr.scale.set(270 / U.ui_counter.width); fsB.addChild(fr); }
  else fsB.addChild(new PIXI.Graphics().roundRect(-90, -40, 180, 80, 14).fill({ color: DARK, alpha: 0.9 }).stroke({ color: GOLD, width: 4 }));
  const fa = TXT(19, LAB); fa.text = 'FREE SPINS'; fa.y = -17; fsB.addChild(fa); const fv = TXT(34, GOLD); fv.y = 14; fsB.addChild(fv); LBL.fs = fv; BTN.fsBox = fsB;
  { const sb = BTN.spin, ml = TXT(PORT ? 24 : 26, 0x9fe0ff, 0x06203a); ml.position.set(sb.x, sb.y + (PORT ? -122 : 128 + 72)); sb.parent.addChild(ml); LBL.mode = ml; }
  if (JUR.disabledTurbo) BTN.turbo.visible = false;
  if (JUR.disabledAutoplay) BTN.auto.visible = false;
  if (JUR.disabledBuyFeature) { BTN.bonus.visible = false; if (LBL.bonusL) LBL.bonusL.visible = false; }
  if (REPLAY) { for (const n of ['minus', 'plus', 'spin', 'turbo', 'auto', 'bonus']) if (BTN[n]) BTN[n].visible = false; for (const n of ['bal', 'balL', 'bet', 'betL', 'bonusL', 'turboL', 'autoL', 'mode']) if (LBL[n]) LBL[n].visible = false;
    for (const n of ['bal', 'bet']) if (LBL[n] && LBL[n].plaque) LBL[n].plaque.visible = false; }
  updBar();
}
function updBar() {
  if (!LBL.bal) return;
  LBL.bal.text = money(G.bal); LBL.bet.text = money(bet()); LBL.win.text = money(G.shownWin);
  fitText(LBL.bal, NOLAB ? 250 : 210); fitText(LBL.win, NOLAB ? 230 : 210); fitText(LBL.bet, PORT ? 160 : NOLAB ? 205 : 170);
  BTN.fsBox.visible = G.inBonus; if (BTN.bonus) BTN.bonus.visible = !REPLAY && !G.inBonus && !JUR.disabledBuyFeature; for (const n of ['spin', 'turbo', 'auto']) if (BTN[n]) BTN[n].visible = !REPLAY && !G.inBonus && !(n === 'turbo' && JUR.disabledTurbo) && !(n === 'auto' && JUR.disabledAutoplay); LBL.fs.text = `${G.fs} / ${G.fsN}`;
  if (BTN.turbo) BTN.turbo.art.tint = G.turbo ? 0xffe27a : 0xffffff;
  if (BTN.auto) { BTN.auto.art.tint = G.auto > 0 ? 0xffe27a : 0xffffff; if (LBL.autoL) LBL.autoL.text = G.auto > 0 ? `AUTO ${G.auto}` : 'AUTO'; }
  if (BTN.sound) BTN.sound.alpha = SND.fx ? 1 : 0.45;
  if (LBL.mode) { LBL.mode.text = G.mode === 'BASE' ? '' : `${MODES[G.mode].name} ${MODES[G.mode].cost}X`; LBL.mode.visible = !G.inBonus; }
  for (const n of ['minus', 'plus', 'bonus']) enable(n, !G.busy && G.auto === 0 && !G.inBonus);
}
function toggleTurbo() { G.turbo = !G.turbo; updBar(); }
function toggleAuto() { if (G.auto > 0) { G.auto = 0; updBar(); return; } G.auto = 10; updBar(); if (!G.busy) spin(); }
function spinTap() { if (G.auto > 0) { G.auto = 0; updBar(); return; } if (G.busy) { G.skip = true; return; } spin(); }
addEventListener('keydown', e => { if (e.code !== 'Space') return; e.preventDefault(); if (e.repeat || JUR.disabledSpacebar || REPLAY || menuOpen || PANEL_OPEN.n) return; spinTap(); });
const TOASTS = new Set();   // a new spin clears any toast still on screen (the '+1 FREE SPIN' used to linger into the next spin)
function clearToasts() { for (const t of TOASTS) t.kill = now(); }
function toast(s, yf = 0.42, px = 1) { const t = TXT((PORT ? 34 : 28) * px * Math.max(0.6, Math.min(app.screen.width / (PORT ? 425 : 1280), app.screen.height / (PORT ? 812 : 720)))); t.text = s; fitText(t, app.screen.width * 0.9); t.position.set(app.screen.width / 2, app.screen.height * yf); topC.addChild(t); TOASTS.add(t); const t0 = now(); const f = () => { const u = (now() - t0) / 1.4, k = t.kill ? (now() - t.kill) / 0.18 : 0; t.alpha = Math.max(0, 1 - Math.max(0, u - 0.6) / 0.4 - k); t.y -= 0.3; if (u >= 1 || k >= 1) { app.ticker.remove(f); TOASTS.delete(t); t.destroy(); } }; app.ticker.add(f); }
// ---------- layout ----------
function layout() {
  const W = app.screen.width, H = app.screen.height;
  if (!PORT) { const k = Math.min(W / L.W, H / L.H); world.scale.set(k); world.position.set((W - L.W * k) / 2, (H - L.H * k) / 2); VIEW = { top: 0, bot: L.H }; }
  else {        // fill the width; when the screen is short, crop the title band first (never the bar)
    const need = L.fbot + 282, minTop = 200; let k = W / L.W; if (H / k < need - minTop) k = H / (need - minTop);
    const visH = H / k, bot = Math.min(L.H, Math.max(need, visH)), top = Math.max(0, bot - visH);
    world.scale.set(k); world.position.set((W - L.W * k) / 2, -top * k + Math.max(0, (visH - L.H) / 2) * k); VIEW = { top, bot: Math.min(L.H, top + visH) };
  }
  WB = { k: world.scale.x, x: world.position.x, y: world.position.y };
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
let scatN = 0, ANTIC = null;
async function spinReels(board) {
  G.skip = false; const t0 = now(), k = sp();
  const scReel = board.map(col => col.includes('scatter'));
  // anticipation: two rune stones down with reels still to stop -> those reels run on, glowing, and she grips the shield
  let landed = 0, antic = -1; const stops = [];
  for (let c = 0; c < 5; c++) { let T = G.turbo ? 0.5 + 0.08 * c : 0.85 + 0.17 * c; if (antic >= 0) T += (G.turbo ? 0.5 : 1.0) * (c - antic + 1); stops.push(T); if (scReel[c]) landed++; if (landed === 2 && antic < 0 && c < 4) antic = c + 1; }
  scatN = 0;
  const done = REELS.map((R, c) => new Promise(res => {
    const n = 12 + 3 * c + (antic >= 0 && c >= antic ? 7 * (c - antic + 1) : 0);
    const strip = [...board[c], ...[...Array(n - ROWS)].map(() => rndSym(c)), ...shown[c]];
    setStrip(R, strip, n); R.p = 0; R.t0 = t0 + 0.07 * c * k; R.T = stops[c]; R.state = 'spin';
    R.onStop = () => { R.onStop = null; onReelStop(c, board); res(); };
  }));
  loop('reelspin', true, 0.5);
  if (antic >= 0) after((stops[antic - 1] + 0.07 * (antic - 1)) * k, () => { sfx('anticip', 0.9); ANTIC = { from: antic, t0: now() }; if (her.free) her.act(G.inBonus ? 'grip' : 'nod'); });
  await Promise.all(done); loop('reelspin', false); shown = board; ANTIC = null;
}
function onReelStop(c, board) {
  sfx('reelstop' + (1 + c), 0.75);
  if (ANTIC && c >= ANTIC.from) ANTIC.from = c + 1;
  for (let r = 0; r < ROWS; r++) {
    const s = board[c][r];
    if (s === 'scatter') { scatN++; play(c, r, 0.9, 0.14); sfx('drop', 0.9, 0.9 + 0.12 * scatN); if (!G.inBonus) lightSlot(scatN - 1); shakeW(4 + 2 * scatN, 0.2); }
    if (s === 'wild') play(c, r, 0.6, 0.06);
  }
}
function tickAntic(t) {
  winBack.clear(); glowC.removeChildren();
  if (!ANTIC) return; const pulse = 0.5 + 0.5 * Math.sin((t - ANTIC.t0) * 9);
  for (let c = ANTIC.from; c < 5; c++) { const x = GX0 + c * PXc; winBack.rect(x + 2, GY0, PXc - 4, PYc * ROWS).fill({ color: 0x2a78d8, alpha: 0.16 + 0.16 * pulse }).stroke({ color: 0x8fd0ff, width: 5, alpha: 0.5 + 0.5 * pulse }); }
}
// ---------- symbols win: drawn frames where they exist, otherwise brighten + lift; everything else dims ----------
const ANIMS = [];
const brightF = new PIXI.ColorMatrixFilter(); brightF.brightness(1.3, false);
function play(c, r, dur = 0.9, lift = 0.08) { const s = cellSprite(c, r); if (!s) return; if (SYMSND[s.n]) sfx(SYMSND[s.n], 0.8); ANIMS.push({ s, n: s.n, t0: now(), dur: dur * sp(), lift }); }
function tickAnims(t) {
  for (let j = ANIMS.length - 1; j >= 0; j--) {
    const a = ANIMS[j], u = (t - a.t0) / a.dur, s = a.s;
    if (u >= 1 || !s.visible) { fitSym(s, a.n); s.filters = null; s.rotation = 0; ANIMS.splice(j, 1); continue; }
    const fr = ANIM[a.n];
    if (fr) { s.texture = fr[Math.min(fr.length - 1, Math.floor(u * fr.length))]; s.scale.set(Math.min(TW / s.texture.width, TH / s.texture.height) * fr.k); }
    else { s.texture = U['sym_' + a.n]; s.scale.set(s.k); s.rotation = 0.05 * Math.sin(u * Math.PI * 3) * (1 - u); }
    // anticipation dip, lift, settle (the drawn frames carry the motion; this lifts it off the stone)
    const l = u < 0.1 ? -0.05 * Math.sin(Math.PI * u / 0.1) : u < 0.75 ? a.lift * Math.sin(Math.PI * Math.min(1, (u - 0.1) / 0.3) / 2) : a.lift * (1 - (u - 0.75) / 0.25);
    s.scale.set(s.scale.x * (1 + l));
  }
}
function dimAll(keep) { REELS.forEach((R, c) => R.sprites.slice(0, ROWS).forEach((s, r) => { s.tint = keep && !keep.has(c * 10 + r) ? 0x4a4a52 : 0xffffff; })); }
// the amount over each ways win: a dark carved plate (TODO(art): painted plate) with the win and how it was made
function amountTag(amount, x, y, sub) {
  const c = new PIXI.Container(), w = Math.max(TW * 1.5, 230), h = sub ? 96 : 70;
  const tex = U.ui_tag; if (tex) { const p = new PIXI.Sprite(tex); p.anchor.set(0.5); p.scale.set(w / tex.width, h / tex.height); c.addChild(p); }
  else c.addChild(new PIXI.Graphics().roundRect(-w / 2, -h / 2, w, h, 16).fill({ color: 0x1a120c, alpha: 0.9 }).stroke({ color: GOLD, width: 4 }));
  const t = TXT(PORT ? 44 : 40, 0xffe9a8); t.text = money(amount); t.y = sub ? -14 : 2; fitText(t, w * 0.86); c.addChild(t);
  if (sub) { const s2 = TXT(20, LAB); s2.text = sub; s2.y = 26; fitText(s2, w * 0.86); c.addChild(s2); }
  c.position.set(x, y); popIn(c); tagC.addChild(c); return c;
}
function popIn(o, d = 0.3) { const t0 = now(), k = o.scale.x; const f = () => { if (o.destroyed) { app.ticker.remove(f); return; } const u = Math.min(1, (now() - t0) / d); o.scale.set(k * (u < 0.6 ? 0.4 + u / 0.6 * 0.75 : 1.15 - (u - 0.6) / 0.4 * 0.15)); if (u >= 1) app.ticker.remove(f); }; app.ticker.add(f); }
function countTo(v, dur) { const a = G.shownWin, t0 = now(); if (dur * sp() > 0.6 && v > a) loop('rollup', true, 0.5); return new Promise(r => { const f = () => { const u = Math.min(1, (now() - t0) / (dur * sp())); G.shownWin = a + (v - a) * (1 - (1 - u) ** 2); updBar(); if (u >= 1 || G.skip) { G.shownWin = v; updBar(); app.ticker.remove(f); loop('rollup', false); r(); } }; app.ticker.add(f); }); }
const NAMES = { axe: 'AXE', helmet: 'HELMET', ship: 'LONGSHIP', horn: 'WAR HORN', raven: 'RAVEN', r_teal: 'RUNE', r_cream: 'RUNE', r_violet: 'RUNE', r_ember: 'RUNE' };
async function showWins(wins, b, mult = 1, base = 0) {
  if (!wins.length) return;
  const all = new Set(); wins.forEach(w => w.cells.forEach(([c, r]) => all.add(c * 10 + r)));
  dimAll(all); for (const k of all) play(Math.floor(k / 10), k % 10, 1.0, 0.1); sfx('win_line', 0.9);
  const tot = wins.reduce((q, w) => q + w.pay, 0) * mult;
  countTo(base + tot * b, 0.8); await wait(1.0);
  for (const w of wins.slice(0, 5)) {        // each ways win on its own: its cells, its amount, how it was made
    if (G.skip) break; tagC.removeChildren(); sfx('win_line', 0.5, 1.05);
    const set = new Set(w.cells.map(([c, r]) => c * 10 + r)); dimAll(set); w.cells.forEach(([c, r]) => play(c, r, 0.8, 0.08));
    const mid = w.cells.filter(([c]) => c === Math.floor((w.n - 1) / 2)), [x, y] = cellXY(Math.floor((w.n - 1) / 2), mid.length ? mid[0][1] : 1);
    amountTag(w.pay * b, x, Math.min(y + PYc * 0.45, GY1 - 50), `${w.n} ${NAMES[w.sym]} x ${w.ways} ${w.ways > 1 ? 'WAYS' : 'WAY'}${mult > 1 ? `  x${mult}` : ''}`);
    await wait(wins.length > 1 ? 0.85 : 1.0);
  }
  tagC.removeChildren();
}
// ---------- win banners: the painted titles (art/titles) slam in and upgrade BIG -> MEGA -> EPIC as the count passes each tier ----------
const TIERS = [[10, 't_big', 0xffcf6a], [30, 't_mega', 0x7fd0ff], [100, 't_epic', 0xff7a3a]];
function sparks(c, x, y, n, col, sc) {   // a burst of embers on each slam
  const g = new PIXI.Graphics(); c.addChild(g); const P = [...Array(n)].map(() => ({ a: -Math.PI * (0.05 + Math.random() * 0.9), v: (320 + Math.random() * 640) * sc, r: (3 + Math.random() * 6) * sc }));
  const t0 = now(); const f = () => { const u = (now() - t0) / 1.0; g.clear(); if (u >= 1 || g.destroyed) { app.ticker.remove(f); if (!g.destroyed) g.destroy(); return; }
    for (const p of P) g.circle(x + Math.cos(p.a) * p.v * u, y + Math.sin(p.a) * p.v * u + 900 * sc * u * u, p.r * (1 - u * 0.6)).fill({ color: u < 0.4 ? 0xfff0b0 : col, alpha: 1 - u }); };
  app.ticker.add(f);
}
async function banner(x, amt, title) {
  const W = app.screen.width, H = app.screen.height, c = new PIXI.Container(); topC.addChild(c);
  const dim = new PIXI.Graphics().rect(0, 0, W, H).fill({ color: 0x000000, alpha: 0.55 }); c.addChild(dim); dim.alpha = 0;
  const s = PORT ? W / 640 : Math.min(W / 1280, H / 720), y0 = H * (PORT ? 0.36 : 0.4), tw = PORT ? W * 0.86 : Math.min(W * 0.56, 760 * s * 1.25);
  const t1 = new PIXI.Sprite(); t1.anchor.set(0.5); t1.position.set(W / 2, y0); c.addChild(t1);
  const t2 = TXT(84 * s, 0xffe9a8, 0x2a1204); c.addChild(t2);
  const tiers = title ? [[0, 't_total', 0xffcf6a]] : TIERS.filter(([m]) => x >= m);
  let slamT = -9, tierI = -1;
  const show = i => { tierI = i; const [, k, col] = tiers[i]; t1.texture = U[k] || U.t_big; const tt = title ? tw * 1.08 : tw * [0.8, 0.95, 1.1][Math.min(2, TIERS.findIndex(q => q[1] === k))]; t1.k = tt / t1.texture.width; slamT = now();
    if (title) t2.position.set(W / 2, y0 + t1.texture.height * t1.k * 0.30); else t2.position.set(W / 2, y0 + t1.texture.height * t1.k * 0.5 + 56 * s);
    sfx('banner_slam', 1); sfx(title ? 'total' : i === 0 ? 'win_big' : 'win_mega', 1); sparks(c, W / 2, y0, 30 + 12 * i, col, s); shakeW(6 + 5 * i, 0.3);
    if ((i > 0 || title) && her.cur !== 'roar' && her.cur !== 'strike') her.act('roar'); else if (her.free) her.act('nod'); };
  show(0);
  const fitAmt = () => fitText(t2, title ? t1.texture.width * t1.k * 0.56 : W * 0.8);
  const dur = (title ? 2.4 : Math.min(5.5, 1.8 + 1.1 * tiers.length)) * sp(), t0 = now();
  const anim = () => { const t = now(), u = t - slamT; dim.alpha = Math.min(1, (t - t0) / 0.2);
    const sq = u < 0.12 ? 2.2 - 1.2 * (u / 0.12) : u < 0.32 ? 1 - 0.12 * Math.sin(Math.PI * (u - 0.12) / 0.2) : 1 + 0.02 * Math.sin(t * 3);
    t1.scale.set(t1.k * sq, t1.k * (u < 0.12 ? sq : 2 - sq)); t1.rotation = u < 0.12 ? -0.04 : 0.03 * Math.sin((u - 0.12) * 10) * Math.exp(-(u - 0.12) * 3); t1.alpha = Math.min(1, u / 0.06); };
  app.ticker.add(anim);
  await new Promise(r => { const f = () => { const u = Math.min(1, (now() - t0) / dur), v = amt * (1 - (1 - u) ** 2.2); t2.text = money(v); fitAmt(); G.shownWin = Math.max(G.shownWin, v); updBar();
      const xv = v / bet(); while (!title && tierI + 1 < tiers.length && xv >= tiers[tierI + 1][0]) show(tierI + 1);
      if (u >= 1 || G.skip) { t2.text = money(amt); fitAmt(); G.shownWin = Math.max(G.shownWin, amt); updBar(); if (!title) while (tierI + 1 < tiers.length) show(tierI + 1); app.ticker.remove(f); r(); } };
    app.ticker.add(f); });
  if (title) { const t3 = TXT(30 * s, 0xffe9a8); t3.text = 'PRESS TO CONTINUE'; t3.position.set(W / 2, y0 + t1.texture.height * t1.k * 0.62 + 30 * s); c.addChild(t3); const bl = () => { t3.alpha = 0.6 + 0.4 * Math.sin(now() * 5); }; app.ticker.add(bl); await waitTap(); app.ticker.remove(bl); }
  else await wait(1.3);
  app.ticker.remove(anim); c.destroy({ children: true });
}
function shakeW(a = 10, d = 0.3) { const t0 = now(); SHK.push({ t0, a, d }); }
const SHK = []; let CAMZ = [];
function camNudge(a, d) { CAMZ.push({ t0: now(), a, d }); }   // a quick push in (or pull out) of the whole scene, about the screen centre
function tickShake(t) { let x = 0, y = 0, z = 1; for (let i = SHK.length - 1; i >= 0; i--) { const q = SHK[i], u = (t - q.t0) / q.d; if (u >= 1) { SHK.splice(i, 1); continue; } const k = q.a * (1 - u); x += k * Math.sin(u * 70); y += k * Math.cos(u * 53); }
  for (let i = CAMZ.length - 1; i >= 0; i--) { const q = CAMZ[i], u = (t - q.t0) / q.d; if (u >= 1) { CAMZ.splice(i, 1); continue; } z += q.a * Math.sin(Math.PI * u); }
  const W = app.screen.width, H = app.screen.height, k = WB.k * z; world.scale.set(k);
  world.position.set(W / 2 + (WB.x - W / 2) * z + x, H / 2 + (WB.y - H / 2) * z + y); }
const DUSTK = 1 / 2.1;   // Stage 6: the Norse dust frames (art/fx/norse_dust) are ~2.1x the old puff's pixel size: same size on screen
// laptop4: the trigger strike's impact: painted dust puffs both ways and painted embers thrown up from the axe head (world x, y)
function impactPop(x, y) {
  // the cloud over the axe head first (slow, big: it hides where the clip's own dust meets the frame's foot), then puffs rolling out both ways
  if (U.dust0) for (let j of [0, 2, 1]) { const sp_ = new PIXI.Sprite(U.dust0); sp_.anchor.set(0.5, 0.85); fxC.addChild(sp_); const ox = (j - 1) * 70, k0 = 1.5 + 0.2 * (j % 2), t0 = now(), D = 1.0 + 0.1 * j;
    const f = () => { const u = (now() - t0) / D; if (u >= 1 || sp_.destroyed) { app.ticker.remove(f); if (!sp_.destroyed) sp_.destroy(); return; }
      sp_.texture = U['dust' + Math.min(5, Math.floor(u * 6))]; sp_.alpha = 0.95 * (1 - Math.max(0, u - 0.6) / 0.4); sp_.scale.set(DUSTK * k0 * (0.8 + 0.5 * u)); sp_.x = x + ox * (1 + 0.6 * u); sp_.y = y + [22, -6, 30][j] - [40, 62, 34][j] * u; sp_.rotation = [-0.14, 0.04, 0.16][j]; };
    app.ticker.add(f); }
  if (U.dust0) for (let j = 0; j < 4; j++) { const sp_ = new PIXI.Sprite(U.dust0); sp_.anchor.set(0.5, 0.85); fxC.addChild(sp_); const dir = j % 2 ? 1 : -1, k0 = 0.9 + 0.35 * (j >> 1), t0 = now() + 0.04 * (j >> 1), D = 0.7 + 0.12 * j;
    const f = () => { const u = (now() - t0) / D; if (u < 0) { sp_.alpha = 0; return; } if (u >= 1 || sp_.destroyed) { app.ticker.remove(f); if (!sp_.destroyed) sp_.destroy(); return; }
      sp_.texture = U['dust' + Math.min(5, Math.floor(u * 6))]; sp_.alpha = 0.95 * (1 - Math.max(0, u - 0.55) / 0.45); sp_.scale.set(DUSTK * k0 * (0.6 + 0.8 * u)); sp_.x = x + dir * (20 + 150 * u * k0); sp_.y = y - 30 * u; };
    app.ticker.add(f); }
  if (U.emb0) for (let j = 0; j < 7; j++) { const e = new PIXI.Sprite(U.emb0); e.anchor.set(0.5); e.blendMode = 'add'; fxC.addChild(e); const t0 = now(), ang = -Math.PI / 2 + (j - 3) * 0.32 + (Math.random() - 0.5) * 0.2, v = 300 + 160 * Math.random(), k = 0.7 + 0.5 * Math.random();
    const f = () => { const u = (now() - t0) / 0.75; if (u >= 1 || e.destroyed) { app.ticker.remove(f); if (!e.destroyed) e.destroy(); return; } e.texture = U['emb' + Math.min(7, Math.floor(u * 8))]; e.scale.set(k * (1 - 0.4 * u)); e.x = x + Math.cos(ang) * v * u; e.y = y + Math.sin(ang) * v * u + 520 * u * u; e.alpha = 1 - Math.max(0, u - 0.7) / 0.3; }; app.ticker.add(f); }
}
// dust puffs (painted, art/fx/dust) at the frame's base corners while it grinds; a few painted ember sparks fly off on the stop
function grindDust(power) {
  if (!U.dust0) return; const loc = (x, y) => world.toLocal(frameG.toGlobal(new PIXI.Point(x, y)));
  const yb = FRM.bot + FR.ext - 20, xs = PORT ? [70, L.W - 70] : [GX0 - 70, GX1 + 70];
  xs.forEach((x0, side) => { for (let j = 0; j < (power > 0.5 ? 3 : 2); j++) {
    const p = loc(x0, yb), sp_ = new PIXI.Sprite(U.dust0); sp_.anchor.set(0.5, 0.8); const dir = side ? 1 : -1, k0 = (PORT ? 0.9 : 0.75) * (0.6 + 0.5 * power) * (0.8 + 0.4 * Math.random());
    sp_.position.set(p.x + dir * j * 30, p.y); fxC.addChild(sp_); const t0 = now() + j * 0.08, D = 0.55 + 0.15 * j;
    const f = () => { const u = (now() - t0) / D; if (u < 0) { sp_.alpha = 0; return; } if (u >= 1 || sp_.destroyed) { app.ticker.remove(f); if (!sp_.destroyed) sp_.destroy(); return; }
      sp_.texture = U['dust' + Math.min(5, Math.floor(u * 6))]; sp_.alpha = 0.9 * (1 - Math.max(0, u - 0.6) / 0.4); sp_.scale.set(DUSTK * k0 * (0.7 + 0.6 * u));
      sp_.x = p.x + dir * (j * 30 + 120 * u * k0); sp_.y = p.y - 40 * u; };
    app.ticker.add(f); }
    if (power > 0.5 && U.emb0) for (let j = 0; j < 2; j++) { const p = loc(x0, yb - 30), e = new PIXI.Sprite(U.emb0); e.anchor.set(0.5); e.blendMode = 'add'; e.position.copyFrom(p); fxC.addChild(e); const t0 = now(), dir = side ? 1 : -1, ang = -0.5 - 0.6 * Math.random();
      const f = () => { const u = (now() - t0) / 0.6; if (u >= 1 || e.destroyed) { app.ticker.remove(f); if (!e.destroyed) e.destroy(); return; } e.texture = U['emb' + Math.min(7, Math.floor(u * 8))]; e.scale.set(0.8 + 0.4 * j); e.x = p.x + dir * Math.cos(ang) * 260 * u; e.y = p.y + Math.sin(ang) * 260 * u + 300 * u * u; }; app.ticker.add(f); } });
}
// ---------- embers drifting up in front of the scene (drawn particles; Stage 5 swaps in the painted ember loop) ----------
// the painted ember loop (art/embers, 8 frames): clusters at different sizes, each on its own frame and speed, rising from the
// braziers / lower edges and fading out at the top of their path. Many and warm in the hall; a few by her fire glow in the valley.
const EMSRC = { land: { hall: L2 ? [] : [[160, 780, 60, 30], [1760, 780, 60, 30], [960, 1080, 900, 10], [300, 1000, 250, 60], [1650, 1000, 250, 60]], base: L2 ? [[18, 820, 18, 120]] : [[200, 1040, 220, 40], [80, 700, 80, 200]] },
  port: { hall: [[60, 1820, 60, 120], [918, 1820, 60, 120], [489, 1880, 450, 20], [70, 760, 70, 80], [910, 760, 70, 80]], base: [[90, 700, 90, 120], [120, 1820, 120, 40]] } }[KEY];
const EMB = [...Array(16)].map((_, i) => { const s = new PIXI.Sprite(); s.anchor.set(0.5); s.blendMode = 'add'; s.visible = false; embC.addChild(s); return { s, t0: -99, d: 1, i }; });
function spawnEmber(e, t, hall) { const src = EMSRC[hall ? 'hall' : 'base'], q = src[Math.floor(Math.random() * src.length)];
  e.x0 = q[0] + (Math.random() * 2 - 1) * q[2]; e.y0 = q[1] + (Math.random() * 2 - 1) * q[3]; e.k = 0.4 + Math.random() * 0.8; e.d = 2.6 + Math.random() * 2.6; e.h = (220 + Math.random() * 420) * (PORT ? 1.2 : 1);
  e.fps = 10 + Math.random() * 2; e.f0 = Math.floor(Math.random() * 8); e.w = Math.random() * 6.28; e.t0 = t; e.s.visible = true; }
function tickEmbers(t) { const hall = plate.texture === U.hall, n = EMSRC[hall ? 'hall' : 'base'].length ? (hall ? 16 : 5) : 0;
  for (const e of EMB) { if (!U.emb0) return;
    if (e.t0 < -50 || t - e.t0 >= e.d) { if (e.i < n && (e.t0 > -50 || Math.random() < 0.03)) spawnEmber(e, t + Math.random() * 0.8, hall); else { e.s.visible = false; e.t0 = -99; continue; } }
    const v = (t - e.t0) / e.d; if (v < 0) { e.s.visible = false; continue; } e.s.visible = true; e.s.texture = U['emb' + ((e.f0 + Math.floor((t - e.t0) * e.fps)) % 8)];
    e.s.position.set(e.x0 + Math.sin((t - e.t0) * 1.3 + e.w) * 22 * e.k, e.y0 - e.h * v); e.s.scale.set(e.k * (1 - 0.3 * v));
    e.s.alpha = Math.min(1, v * 5) * (1 - Math.max(0, v - 0.55) / 0.45) * (hall ? 1 : 0.75); e.s.tint = hall ? 0xffffff : 0xffd0a0; } }
// ---------- the fire burn-through (render_s1.py's transition, in a shader): the old screen burns away from the strike point ----------
const FIRE_FS = `in vec2 vUV; uniform sampler2D uTexture; uniform float uR; uniform vec2 uC; uniform vec2 uSize; uniform float uS; uniform float uFade;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y); }
void main() { vec2 px = vUV * uSize; float n = noise(px / (60.0 * uS)) * 0.65 + noise(px / (22.0 * uS)) * 0.35;
  float edge = (distance(px, uC) + (n - 0.5) * 2.0 * 70.0 * uS - uR) / uS;
  vec4 col = texture2D(uTexture, vUV); vec3 c = col.rgb;
  float m = clamp(-edge / 18.0, 0.0, 1.0); float a = 1.0 - m;
  float ch = clamp((edge + 10.0) / 90.0, 0.0, 1.0) * step(-10.0, edge) * (1.0 - clamp(edge / 160.0, 0.0, 1.0));
  c = c * (1.0 - 0.55 * ch);
  float glow = exp(-pow(edge / 46.0, 2.0)) * uFade, core = exp(-pow(edge / 14.0, 2.0)) * uFade;
  vec3 g = glow * vec3(1.0, 0.43, 0.08) * 0.95 + core * vec3(1.0, 0.92, 0.6) * 0.85;
  float ga = max(a, clamp(glow * 0.85 + core, 0.0, 1.0));
  gl_FragColor = vec4(c * a + g, ga); }`;
let BURN = null;   // laptop2: the burn in progress (its old layer is drawn live)
async function burn(cx, cy, swap, dur = 1.1) {   // cx, cy in screen px. swap() changes the scene underneath
  const W = app.screen.width, H = app.screen.height, res = app.renderer.resolution;
  const rt = PIXI.RenderTexture.create({ width: W, height: H, resolution: res });
  app.renderer.render({ container: app.stage, target: rt, clear: true });
  const geometry = new PIXI.MeshGeometry({ positions: new Float32Array([0, 0, W, 0, W, H, 0, H]), uvs: new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]), indices: new Uint32Array([0, 1, 2, 0, 2, 3]) });
  const UG = new PIXI.UniformGroup({ uR: { value: -80, type: 'f32' }, uC: { value: new Float32Array([cx, cy]), type: 'vec2<f32>' }, uSize: { value: new Float32Array([W, H]), type: 'vec2<f32>' }, uS: { value: Math.max(0.4, Math.min(W, H) / 900), type: 'f32' }, uFade: { value: 1, type: 'f32' } });
  const m = new PIXI.Mesh({ geometry, shader: PIXI.Shader.from({ gl: { vertex: VS, fragment: FIRE_FS }, resources: { uTexture: rt.source, fire: UG } }) });
  m.pivot.set(cx, cy); m.position.set(cx, cy); modalC.addChildAt(m, 0);
  // laptop2: the old layer keeps playing under the fire (her strike follow-through, his beam): each frame it is drawn live into the
  // burning texture, with a still of everything above it (frame, reels, bar) laid on top
  let live = null;
  if (L2) {
    const old = baseL.visible ? baseL : hallL, oldO = baseL.visible ? baseO : hallO, oldTex = plate.texture, olda = [her, him].filter(a => a && a.v);
    const hide = [plate, fill, old, oldO, fxC].map(o => [o, o.visible]); for (const [o] of hide) o.visible = false;
    const topRT = PIXI.RenderTexture.create({ width: W, height: H, resolution: res }); app.renderer.render({ container: app.stage, target: topRT, clear: true });
    for (const [o, v] of hide) o.visible = v;
    const topS = new PIXI.Sprite(topRT), wk = world.children.filter(o => o !== plate && o !== old), sk = app.stage.children.filter(o => o !== world && o !== fill);
    live = { olda, old, topRT, draw() {
      const vs = [...wk, ...sk].map(o => [o, o.visible]), pt = plate.texture, ft = fill.texture, ov = old.visible, pv = plate.visible, fv = fill.visible;
      for (const [o] of vs) o.visible = false; old.visible = true; plate.texture = oldTex; fill.texture = oldTex;
      app.renderer.render({ container: app.stage, target: rt, clear: true }); app.renderer.render({ container: topS, target: rt, clear: false });
      old.visible = false; plate.visible = fill.visible = false; oldO.visible = true;   // laptop4: her front copy, live, over the frame and reels
      app.renderer.render({ container: app.stage, target: rt, clear: false }); oldO.visible = false;
      fxC.visible = true; app.renderer.render({ container: app.stage, target: rt, clear: false }); fxC.visible = false;   // the impact's dust keeps rolling over her
      plate.visible = pv; fill.visible = fv;
      for (const [o, v] of vs) o.visible = v; old.visible = ov; plate.texture = pt; fill.texture = ft;
      for (const c of [barC, modalC]) if (c.visible) app.renderer.render({ container: c, target: rt, clear: false }); } };   // laptop4: the bet bar stays over her axe
    BURN = live;
  }
  swap();
  const D = Math.hypot(Math.max(cx, W - cx), Math.max(cy, H - cy)) + 260 * UG.uniforms.uS, t0 = now(); sfx('trigger', 1); loop('reelspin', false);
  await new Promise(r => { const f = () => { const u = Math.min(1, (now() - t0) / dur), e = u * u * (3 - 2 * u);
    UG.uniforms.uR = Math.pow(e, 1.3) * D - 60; UG.uniforms.uFade = u < 0.97 ? 1 : 0; m.scale.set(1 + 0.06 * e);
    if (live) { for (const a of live.olda) if (a !== her && a !== him) a.tick(); if (!CAP) live.draw(); }
    if (u >= 1) { app.ticker.remove(f); r(); } }; app.ticker.add(f); });
  if (live) { BURN = null; live.topRT.destroy(true); if (!CAP) for (const a of live.olda) if (a !== her && a !== him) a.v.pause(); }   // the hidden layer's clips rest until it shows again
  m.destroy(); rt.destroy(true);
}
async function bonusCast() {   // build the warm hall cast once its clips have streamed in
  if (herBM || !L.charsB) return; const [hv, mv] = await bonusVP; if (!hv || !mv) return; const B = L.charsB;
  herB = new Actor(hv, B.her.acts); himB = new Actor(mv, B.him.acts);
  herBM = stacked(hv, B.her.w, B.her.h, [0, 0, 0, 0]); herBM.u.uBase = 0; herBM.position.set(B.her.x, B.her.y); herBM.visible = false;
  himBM = stacked(mv, B.him.w, B.him.h, [0, 0, 0, 0]); himBM.u.uBase = 0; himBM.position.set(B.him.x, B.him.y); himBM.visible = false;
  world.addChildAt(himBM, world.getChildIndex(herM)); world.addChildAt(herBM, world.getChildIndex(herM) + 1);
  if (!PORT) world.addChild(herBM);   // on laptop her shield crosses reel column 1 at the peak: she draws over the frame
}
function scene(bonus) {
  music(bonus ? 'bonus' : 'base'); loop('rune_hum', false);
  plate.texture = bonus && U.hall ? U.hall : U.base; fill.texture = plate.texture; fill.tint = bonus ? 0xffb070 : 0xffffff;
  fTop.visible = fBot.visible = bonus && !!U.fTop; fitFrame(); WARM = bonus && !L2;
  if (L2) {   // laptop2: whole layers swap; no grade, no matte settings (the hall paintings are lit warm already)
    baseL.visible = baseO.visible = !bonus; hallL.visible = hallO.visible = bonus && !!herH;
    const nh = bonus && herH ? herH : herA, nm = bonus && himH ? himH : himA;
    for (const [o, n] of [[her, nh], [him, nm]]) if (o !== n && n) { n.t0 = now(); n.cur = 'idle'; n.pend = null; if (!CAP && n.v) { n.v.currentTime = n.acts.idle[0] + 0.001; n.v.play().catch(() => {}); } }
    her = nh; him = nm; return;
  }
  for (const m of [herM, himM]) { m.u.uTint = new Float32Array(bonus ? [1.1, 0.9, 0.74] : [1, 1, 1]); m.u.uBright = 1; m.ug.update(); }
  if (PORT) { himM.u.uMk = 1.25; himM.ug.update(); world.removeChild(herM); world.addChildAt(herM, world.getChildIndex(frameG) + (bonus ? 0 : 1)); }   // phone hall: she stands behind the grown frame
  const warm = bonus && herBM; herM.visible = !warm; herM.u.uBase = 0; himM.visible = bonus && !warm; if (herBM) { herBM.visible = himBM.visible = !!warm; }
  // only a DIFFERENT clip pair starts fresh; the same actors carry on (no snap back to idle in the middle of her strike)
  const nh = warm ? herB : herA, nm = warm ? himB : himA;
  for (const [o, n] of [[her, nh], [him, nm]]) if (o !== n && n) { n.t0 = now(); n.cur = 'idle'; n.pend = null; if (!CAP) { n.v.currentTime = n.acts.idle[0] + 0.001; n.v.play().catch(() => {}); } }
  her = nh; him = nm;
}
// the hall's fire light on the two characters: a warm grade with a slow fire flicker on brightness (bonus only)
let WARM = false;
function tickWarm(t) { if (!WARM) return; const f = 1.07 + 0.035 * Math.sin(t * 7.3) + 0.02 * Math.sin(t * 12.7 + 1.3) + 0.015 * Math.sin(t * 19.1 + 0.4);
  herM.u.uBright = f; himM.u.uBright = f * (PORT ? 1.16 : 1.08); herM.ug.update(); himM.ug.update(); }
const strikeXY = () => world.toGlobal(new PIXI.Point(...L.strike));
// ---------- the bonus (Stage 4 placeholder; Stage 5 builds the hall scene, the growing grid and the Elder's rune lift) ----------
async function card(lines, sub) {   // the bonus intro, on the painted panel
  const W = app.screen.width, H = app.screen.height, s = PORT ? W / 620 : Math.min(W / 1280, H / 720), c = new PIXI.Container(); modalC.addChild(c);
  const dim = new PIXI.Graphics().rect(0, 0, W, H).fill({ color: 0x000000, alpha: 0.5 }); dim.eventMode = 'static'; c.addChild(dim);   // Stage 6: the card blocks the buttons under it (the tap still reaches waitTap)
  const p = panelBox(c, PORT ? W * 0.94 : 820 * s, PORT ? H * 0.66 : 560 * s, s, lines[0], H * 0.45), w = p.iw, h = p.ih;
  const b = TXT(52 * s, 0xffffff); b.text = lines[1]; b.y = p.iy - h * (PORT ? 0.2 : 0.12); fitText(b, w * 0.9); p.addChild(b);
  const d = TXT(24 * s, LAB); d.text = sub; d.style.wordWrap = true; d.style.wordWrapWidth = w * 0.86 / 1; d.style.align = 'center'; d.style.fontWeight = '700'; d.y = p.iy + h * 0.13; fitText(d, w * 0.9); p.addChild(d);
  const t3 = TXT(26 * s, 0xffe9a8); t3.text = 'PRESS TO CONTINUE'; t3.y = p.iy + h * 0.4; fitText(t3, w * 0.8); p.addChild(t3);
  const bl = () => { t3.alpha = 0.6 + 0.4 * Math.sin(now() * 5); }; app.ticker.add(bl);
  await waitTap(); app.ticker.remove(bl); c.destroy({ children: true });
}
const multBadge = TXT(PORT ? 64 : 58, 0xffcf6a, 0x2a1204); multBadge.visible = false; frameG.addChild(multBadge);
multBadge.position.set(PORT ? L.slots[4][0] + 150 : L.slots[4][0] + 140, L.slots[4][1] + (PORT ? 0 : 4));
async function blessing(x, from, to) {   // ALL FIVE LIT: the Elder's Blessing. The runes blaze, she raises the axe, the total jumps xN, every later win xN
  sfx('ring_big', 1); her.act('roar'); him.act('raise'); shakeW(22, 0.8);
  const W = app.screen.width, H = app.screen.height, s = PORT ? W / 640 : Math.min(W / 1280, H / 720), c = new PIXI.Container(); topC.addChild(c);
  const fl = new PIXI.Graphics().rect(0, 0, W, H).fill({ color: 0x8fd0ff, alpha: 1 }); fl.blendMode = 'add'; c.addChild(fl);
  const t1 = TXT(64 * s, 0x9fe0ff, 0x06203a); t1.text = "THE ELDER'S BLESSING"; t1.position.set(W / 2, H * 0.3); fitText(t1, W * 0.9); t1.k = t1.scale.x; c.addChild(t1);
  const t2 = TXT(190 * s, 0xffe9a8, 0x2a1204); t2.text = 'x' + x; t2.position.set(W / 2, H * 0.3 + 150 * s); t2.k = 1; c.addChild(t2);
  const t3 = TXT(70 * s, 0xffffff, 0x2a1204); t3.position.set(W / 2, H * 0.3 + 300 * s); c.addChild(t3);
  multBadge.text = 'x' + x; multBadge.visible = true; popIn(multBadge, 0.45);
  for (let i = 0; i < 4; i++) sparks(c, W * (0.2 + 0.2 * i), H * 0.32, 30, 0x8fd0ff, s);
  const t0 = now(), D = 3.2 * sp();
  await new Promise(r => { const f = () => { const u = (now() - t0) / D; fl.alpha = Math.max(0, 0.7 - u * 3);
      const q = Math.min(1, u * 5); t2.scale.set(q < 1 ? 3 - 2 * q : 1 + 0.04 * Math.sin(now() * 6)); t1.scale.set(t1.k * (u < 0.1 ? 1.4 - 4 * u : 1));
      const v = u < 0.3 ? from : from + (to - from) * Math.min(1, (u - 0.3) / 0.4); t3.text = money(v); fitText(t3, W * 0.8); G.shownWin = v; updBar();
      if (u >= 1 || G.skip) { app.ticker.remove(f); r(); } }; app.ticker.add(f); });
  sfx('win_mega', 1); await wait(0.6); c.destroy({ children: true });
}
async function bonus(evs, b, bought, baseWin = 0, lead = null) {
  const bo = evs.find(e => e.type === 'bonus'); if (!bo) return 0;
  // the trigger: rune stones flare, she strikes the ground, the fire burns from the strike point into the hall
  const sp0 = lead || evs[0]; if (sp0.scat && sp0.scat.length) { dimAll(new Set(sp0.scat.map(([c, r]) => c * 10 + r))); sp0.scat.forEach(([c, r]) => play(c, r, 1.4, 0.16)); }
  sfx('anticip', 0.9); const hit = await her.act('strike'); shakeW(8, 0.4);
  await wait(hit || 1.2);                  // her axe hits the ground here in the clip (acts[n][4], from prep.py)
  shakeW(18, 0.5); sfx('ground_strike', 1);
  if (L2) { impactPop(...L.strike); await wait(0.45); }   // laptop4: the impact plays out (rocks, dust, the axe in the ground) before the fire
  const p = strikeXY();
  await burn(p.x, p.y, () => { scene(true); G.inBonus = true; G.fs = 0; G.fsN = bo.spins; growRows(bo.rows || 4, true); for (let i = 0; i < 5; i++) slotState[i] = { on: false, t: -9 }; SLOTS.forEach(s => { s.alpha = 0; }); dimAll(null); G.shownWin = 0; updBar(); });
  him.act('raise'); await wait(0.6); if (CAP && qs.has('fsturbo')) G.turbo = true;
  for (let i = 0; i < (bo.lit || 0); i++) { lightSlot(i); shakeW(5, 0.2); await wait(0.3); }   // a bought bonus starts with its runes lit (Stage 5: rows grow to match)
  await card(["THE ELDER'S RUNES", `${bo.spins} FREE SPINS`], (bo.lit ? `${bo.lit} RUNE${bo.lit > 1 ? 'S' : ''} ALREADY LIT. ` : '') + `EVERY RUNE STONE LIGHTS A RUNE AND ADDS A FREE SPIN. 2 AND 4 LIT ADD A ROW. ALL FIVE LIT: THE ELDER\'S BLESSING, THE TOTAL X${bo.fullMult || 10} AND EVERY LATER WIN X${bo.fullMult || 10}.`);
  let tot = 0; const fsl = evs.filter(e => e.type === 'fs'), lastFs = fsl[fsl.length - 1];
  for (const e of fsl) {
    G.fs = e.i; G.skip = false; clearToasts(); updBar(); dimAll(null); tagC.removeChildren(); sfx('click', 0.4);
    if (L2 && (e.blessing || e === lastFs)) her.act('roar');   // laptop3: the roar starts with the spin, so the axe is up for the Blessing / TOTAL WIN
    growRows(e.rows || 4); await spinReels(e.board);
    if (e.wins.length) { await showWins(e.wins, b, e.x, tot * b); if (her.free) her.act('nod'); }
    tot = e.win ? +(tot + e.win).toFixed(4) : tot; if (!e.blessing) tot = e.total; G.shownWin = tot * b; updBar();
    if (e.lit > e.litFrom) {   // the stones fly to the rune row: each lights a slot and adds a free spin; 2 and 4 lit add a row for the next spin
      loop('rune_hum', true, 0.6); for (let i = e.litFrom; i < e.lit; i++) { lightSlot(i); him.act('raise'); shakeW(6, 0.25); G.fsN = e.i + (e.spinsLeft ?? 0); updBar(); toast('+1 FREE SPIN'); await wait(0.4); }
      if ((e.rowsAfter || 0) > (e.rows || 4)) { await wait(0.2); toast(`${e.rowsAfter} ROWS: ${e.rowsAfter === 5 ? '3,125' : '7,776'} WAYS`, 0.56, 1.3); await growRows(e.rowsAfter); await wait(0.25); }
      if (e.blessing) { if (L2) await her.untilHit('roar', 3); await blessing(bo.fullMult || e.x || 10, tot * b, e.total * b); tot = e.total; G.shownWin = tot * b; updBar(); }
    }
    if (e.spinsLeft != null) G.fsN = e.i + e.spinsLeft; updBar();
    await wait(e.wins.length ? 0.35 : 0.25);
  }
  const end = evs.find(e => e.type === 'bonusEnd'); loop('rune_hum', false);
  if (CAP && qs.has('fsturbo')) G.turbo = false;
  if (L2) await her.untilHit('roar', 3);
  await banner(0, end.win * b + baseWin, 'TOTAL WIN');
  if (ROWS > 4) { dimAll(null); await growRows(4); await wait(0.3); }     // the frame grinds back down to 4 rows in the hall
  const W = app.screen.width, H = app.screen.height;
  await burn(W / 2, H * 0.45, () => { growRows(4, true); scene(false); G.inBonus = false; multBadge.visible = false; for (let i = 0; i < 5; i++) slotState[i] = { on: false, t: -9 }; SLOTS.forEach(s => { s.alpha = 0; }); dimAll(null); tagC.removeChildren(); updBar(); }, 0.9);
  return end.win * b;
}
// ---------- the BONUS coin: a placeholder menu of bonus buys, a CONFIRM card for anything over 2x ----------
let menuOpen = null; const PANEL_OPEN = { n: 0 }; let REST_OK = false;
const restWait = () => REST_OK ? Promise.resolve() : new Promise(r => { const f = () => { if (REST_OK) { app.ticker.remove(f); r(); } }; app.ticker.add(f); });
function pill(label, w, h, col, onTap) {   // the painted plaques: wide wooden (primary) or small iron (secondary)
  const c = new PIXI.Container(), tex = col === 'iron' ? U.p_btns : U.p_btn;
  if (tex) { const a = new PIXI.Sprite(tex); a.anchor.set(0.5); a.scale.set(h / tex.height * 1.25); c.addChild(a); w = Math.min(w, a.width); }
  else c.addChild(new PIXI.Graphics().roundRect(-w / 2, -h / 2, w, h, h / 2).fill(0x5a3a12).stroke({ color: 0xffe3a0, width: Math.max(2, h * 0.07) }));
  const t = TXT(h * 0.46, col === 'iron' ? 0xf3e2c0 : 0xfff1c8); t.text = label; fitText(t, (c.width || w) * (tex === U.p_btn ? 0.64 : 0.8)); c.addChild(t);
  c.eventMode = 'static'; c.cursor = 'pointer'; c.on('pointerdown', () => c.scale.set(0.93)); c.on('pointerupoutside', () => c.scale.set(1)); c.on('pointerup', () => { c.scale.set(1); sfx('click', 0.5); onTap(); }); return c;
}
// the painted board (art/panel land / port), fitted inside w x h at its own shape; p.iw / p.ih / p.iy = the dark inner panel for text
const PIN = { p_land: [0.065, 0.2, 0.937, 0.872], p_port: [0.101, 0.176, 0.899, 0.902] };
function panelBox(c, w, h, s, title, cy) {
  const p = new PIXI.Container(); p.position.set(app.screen.width / 2, cy ?? app.screen.height / 2); c.addChild(p);
  const key = w / h > 1.05 ? 'p_land' : 'p_port', tex = U[key];
  if (tex) { const k = Math.min(w / tex.width, h / tex.height); w = tex.width * k; h = tex.height * k; const a = new PIXI.Sprite(tex); a.anchor.set(0.5); a.scale.set(k); p.addChild(a);
    const [x0, y0, x1, y1] = PIN[key]; p.iw = (x1 - x0) * w; p.ih = (y1 - y0) * h; p.iy = ((y0 + y1) / 2 - 0.5) * h; }
  else { p.addChild(new PIXI.Graphics().roundRect(-w / 2, -h / 2, w, h, 26 * s).fill({ color: 0x1c130c, alpha: 0.96 }).stroke({ color: GOLD, width: 5 * s })); p.iw = w * 0.9; p.ih = h * 0.8; p.iy = h * 0.06; }
  p.w = w; p.h = h;
  const t = TXT(46 * s, 0xffcf6a, 0x2a1204); t.text = title; t.y = p.iy - p.ih / 2 + 40 * s; fitText(t, p.iw * 0.8); p.addChild(t); p.ty = t.y; popIn(p, 0.25); return p;
}
function closeX(p, w, h, s, fn) {   // the iron plus button, turned into an X
  const x = new PIXI.Container(); const tex = U.ui_plus;
  if (tex) { const a = new PIXI.Sprite(tex); a.anchor.set(0.5); a.scale.set(58 * s / tex.width); a.rotation = Math.PI / 4; x.addChild(a); }
  else { const g = new PIXI.Graphics().circle(0, 0, 26 * s).fill(DARK).stroke({ color: GOLD, width: 4 * s }); x.addChild(g); }
  x.position.set((p.w ?? w) / 2 - 30 * s, -(p.h ?? h) / 2 + 30 * s); x.eventMode = 'static'; x.cursor = 'pointer'; x.hitArea = new PIXI.Circle(0, 0, 40 * s); x.on('pointerup', () => { sfx('close', 0.6); fn(); }); p.addChild(x);
}
function openBonusMenu() {   // the four painted buy cards; the price goes in each card's plaque; every buy is over 2x so each asks to CONFIRM
  if (G.busy || menuOpen) return Promise.resolve(null);
  return new Promise(resolve => {
    const W = app.screen.width, H = app.screen.height, c = new PIXI.Container(); modalC.addChild(c); menuOpen = c; sfx('open', 0.7);
    const dim = new PIXI.Graphics().rect(0, 0, W, H).fill({ color: 0x05070a, alpha: 0.8 }); dim.eventMode = 'static'; c.addChild(dim);
    const close = v => { c.destroy({ children: true }); menuOpen = null; resolve(v); };
    const keys = Object.keys(MODES).filter(k => MODES[k].card), cols = PORT ? 2 : 4, rows = keys.length / cols;
    const top = H * (PORT ? 0.1 : 0.14), cw = Math.min(W * 0.92 / cols, (H * (PORT ? 0.82 : 0.8) - top * 0.2) / rows * 0.54 / 1.12), chh = cw / 0.54, gx = cw * 1.06, gy = chh * 1.1;
    const s = cw / 300;
    const ti = TXT(PORT ? W / 13 : Math.min(54, H / 13), 0xffcf6a, 0x2a1204); ti.text = 'BONUS BUY'; ti.position.set(W / 2, top * 0.55); fitText(ti, W * 0.7); c.addChild(ti);
    const p = new PIXI.Container(); p.position.set(W / 2, top + (H - top) / 2 - (PORT ? 0 : 10 * s)); c.addChild(p); p.w = W - 20; p.h = H - 20;
    keys.forEach((k, i) => { const m = MODES[k], cx = ((i % cols) - (cols - 1) / 2) * gx, cy = (Math.floor(i / cols) - (rows - 1) / 2) * gy - (rows > 1 ? 0 : 0);
      const cd = new PIXI.Container(); cd.position.set(cx, cy); p.addChild(cd);
      const tex = U[m.card]; if (tex) { const a = new PIXI.Sprite(tex); a.anchor.set(0.5); a.scale.set(cw / tex.width); cd.addChild(a); }
      const pr = TXT(34 * s, 0xffe9a8); pr.text = money(bet() * m.cost); pr.y = chh * (0.86 - 0.5); fitText(pr, cw * 0.66); cd.addChild(pr);
      const x_ = TXT(22 * s, LAB); x_.text = `${m.cost}x BET`; x_.y = chh * 0.5 + 18 * s; cd.addChild(x_);
      cd.eventMode = 'static'; cd.cursor = 'pointer'; cd.on('pointerover', () => cd.scale.set(1.04)); cd.on('pointerout', () => cd.scale.set(1));
      cd.on('pointerup', async () => { sfx('click', 0.5); const ok = await confirmCard(k); if (ok) close(k); }); popIn(cd, 0.25 + 0.06 * i); });
    // the spin modes: STEADY (1x) and RUNE HUNT (3x, CONFIRM); tap the active one again for the base game
    const mh = Math.min(64 * s, H * 0.075), my = PORT ? H - mh * 0.9 : top * 0.55;
    [['STEADY', -1], ['RUNE_HUNT', 1]].forEach(([k, sgn]) => { const on = G.mode === k, m = MODES[k];
      const b_ = pill(`${m.name} ${m.cost}X${on ? ' ✓' : ''}`.replace(' ✓', ': ON'), mh * 4, mh, on ? 'wood' : 'iron', async () => {
        if (G.mode === k) { G.mode = 'BASE'; close(null); updBar(); return; }
        if (m.cost > 2 && !(await confirmCard(k, true))) return; G.mode = k; loadBooks(k); updBar(); close(null); });
      b_.position.set(PORT ? W / 2 + sgn * mh * 2.4 : W / 2 + sgn * W * 0.29, my); c.addChild(b_); });
    const xb = new PIXI.Container(); c.addChild(xb); xb.position.set(W / 2, H / 2); closeX(xb, W - 40, H - 40, Math.max(0.6, s), () => close(null));
    c.pick = k => confirmCard(k).then(ok => ok && close(k));
  });
}
function confirmCard(k, isMode) {
  const m = MODES[k];
  return new Promise(resolve => {
    const W = app.screen.width, H = app.screen.height, s = PORT ? W / 620 : Math.min(W / 1280, H / 720), c = new PIXI.Container(); modalC.addChild(c);
    const dim = new PIXI.Graphics().rect(0, 0, W, H).fill({ color: 0x000000, alpha: 0.5 }); dim.eventMode = 'static'; c.addChild(dim);
    const p = panelBox(c, PORT ? W * 0.9 : 700 * s, PORT ? H * 0.45 : 480 * s, s, 'CONFIRM');
    const done = v => { if (v) sfx('buy', 0.9); c.destroy({ children: true }); confirmCard.open = null; resolve(v); };
    const t = TXT(30 * s); t.text = isMode ? `PLAY ${m.name}?\nEVERY SPIN COSTS ${money(bet() * m.cost)}` : `BUY ${m.name}\nFOR ${money(bet() * m.cost)} (${m.cost}X BET)?`; t.style.align = 'center'; t.y = p.iy - p.ih * 0.02; fitText(t, p.iw * 0.86); p.addChild(t);
    const bw = Math.min(p.iw * 0.46, 240 * s), bh = bw / 3.2;
    const y = pill(isMode ? 'PLAY' : 'BUY', bw, bh, 'wood', () => done(true)); y.position.set(-p.iw * 0.24, p.iy + p.ih * 0.3); p.addChild(y);
    const n = pill('CANCEL', bw, bh, 'iron', () => done(false)); n.position.set(p.iw * 0.24, p.iy + p.ih * 0.3); p.addChild(n);
    confirmCard.open = { ok: () => done(true) };
  });
}
function openMenu() {
  if (PANEL_OPEN.n || menuOpen) return; if (!REST_OK) { restWait().then(openMenu); return; } PANEL_OPEN.n++;
  const W = app.screen.width, H = app.screen.height, s = PORT ? W / 620 : Math.min(W / 1280, H / 720), c = new PIXI.Container(); modalC.addChild(c);
  const dim = new PIXI.Graphics().rect(0, 0, W, H).fill({ color: 0x05070a, alpha: 0.75 }); dim.eventMode = 'static'; c.addChild(dim);
  const w = Math.min(W * 0.9, 520 * s), h = 560 * s, p = panelBox(c, w, h, s, 'MENU'); const shut = () => { c.destroy({ children: true }); PANEL_OPEN.n--; };
  closeX(p, w, h, s, shut);
  let snd; const mk = () => { if (snd) snd.destroy({ children: true }); snd = pill(SND.fx ? 'SOUND: ON' : 'SOUND: OFF', 320 * s, 64 * s, SND.fx ? 'wood' : 'iron', () => { setSound(!SND.fx); mk(); }); snd.y = p.iy - 10 * s; p.addChild(snd); }; mk();
  const r = pill('HOW TO PLAY', 320 * s, 64 * s, 'wood', () => { shut(); openRules(); }); r.y = p.iy + 90 * s; p.addChild(r);
}
async function bonusTap() { if (G.busy || G.inBonus) return; await restWait(); const m = await openBonusMenu(); if (m) spin(m); }
// ---------- rules: four painted pages on the panel board (art/panel), BACK / NEXT plaques and a page count ----------
const BODY = (px, fill = 0xf3e2c0) => { const t = new PIXI.Text({ text: '', style: { fontFamily: 'Cinzel', fontWeight: '700', fontSize: px, fill, stroke: { color: 0x120a04, width: Math.max(1.5, px / 8), join: 'round' }, wordWrap: false, lineHeight: px * 1.28 } }); t.anchor.set(0.5); return t; };
function para(parent, text, px, x, y, wrapW, maxH, opts = {}) {   // a wrapped block, shrunk until it fits wrapW x maxH
  const t = BODY(px, opts.fill); t.style.wordWrap = true; t.style.wordWrapWidth = wrapW; t.style.align = opts.align || 'center'; t.anchor.set(opts.ax ?? 0.5, 0); t.text = text;
  let k = 1; while ((t.height > maxH || t.width > wrapW * 1.01) && k > 0.45) { k *= 0.93; t.style.fontSize = px * k; t.style.lineHeight = px * k * 1.28; t.style.wordWrapWidth = wrapW; }
  t.position.set(x, y); parent.addChild(t); return t;
}
// ---------- rules (Stage 6): the painted board, paged. The content is laid out in screen px at a type size that stays readable
// (never under ~11.5 px at 400x225, ~13 px on phone) and split over as many pages as that needs: the small sizes get more, shorter pages.
// Page 1 always opens with the mode | cost | RTP | max win table; the RTP is always shown (displayRTP is ignored); the last page is
// the disclaimer Engine asks for. ----------
const DIS = ['MALFUNCTION VOIDS ALL WINS AND PLAYS.', 'A CONSISTENT INTERNET CONNECTION IS REQUIRED. IN THE EVENT OF A DISCONNECTION, RELOAD THE GAME TO FINISH ANY UNCOMPLETED ROUNDS.',
  'THE EXPECTED RETURN IS CALCULATED OVER MANY PLAYS. THE THEORETICAL RTP OF EVERY MODE IS 96.50%.', 'THE GAME DISPLAY IS NOT REPRESENTATIVE OF ANY PHYSICAL DEVICE AND IS FOR ILLUSTRATIVE PURPOSES ONLY.',
  'WINNINGS ARE SETTLED ACCORDING TO THE AMOUNT RECEIVED FROM THE REMOTE GAME SERVER AND NOT FROM EVENTS WITHIN THE WEB BROWSER. EVERY ROUND IS DECIDED WHEN IT STARTS; THE ANIMATIONS ONLY SHOW THE RESULT.',
  'ALL VALUES ARE SHOWN IN THE PLAYER\'S CURRENCY. TM AND © 2026 ENGINE.'];
const RULES = () => [
  { title: 'GAME MODES', blocks: [{ t: 'table' },
    { t: 'text', s: 'THE THEORETICAL RTP OF EVERY MODE IS 96.50%. WINS ARE IN TIMES THE BASE BET; THE MAX WIN ENDS THE ROUND.' },
    { t: 'text', s: 'STEADY: SMALLER, STEADIER BONUSES (BLESSING X3). RUNE HUNT: MORE RUNE STONES, EVERY WIN X2.' },
    { t: 'text', s: 'BOUGHT BONUSES LAND RUNE STONES SLIGHTLY MORE OFTEN THAN THE TRIGGERED BONUS.' }] },
  { title: 'PAYTABLE', blocks: [{ t: 'pay' }, { t: 'text', s: 'PAYS PER WAY X BASE BET, LEFT TO RIGHT ON ADJACENT REELS FROM REEL 1. 4 ROWS = 1,024 WAYS.' }] },
  { title: "THE ELDER'S RUNES", blocks: [{ t: 'runes' },
    { t: 'text', s: '3, 4 OR 5 RUNE STONES START THE ELDER\'S RUNES WITH 10, 12 OR 15 FREE SPINS.' },
    { t: 'text', s: 'THE RUNE ROW: EVERY RUNE STONE THAT LANDS IN THE BONUS LIGHTS THE NEXT RUNE IN THE LINTEL AND ADDS 1 FREE SPIN.' },
    { t: 'text', s: 'THE FRAME GROWS: 2 RUNES LIT ADD A 5TH ROW (3,125 WAYS), 4 RUNES LIT A 6TH ROW (7,776 WAYS).' },
    { t: 'text', s: 'ALL 5 LIT: THE ELDER\'S BLESSING. THE BONUS TOTAL SO FAR IS MULTIPLIED X10 AT ONCE, AND EVERY LATER WIN IN THE BONUS IS X10 (X3 IN STEADY).' },
    { t: 'text', s: 'BOUGHT BONUSES START WITH 10 FREE SPINS AND 0, 1, 2 OR 4 RUNES ALREADY LIT.' }] },
  { title: 'CONTROLS', blocks: [{ t: 'ctl' }] },
  { title: 'GOOD TO KNOW', newPage: true, blocks: DIS.map(s => ({ t: 'text', s, fill: LAB })) }];
const CTL = [['spin', 'SPIN (SPACE): TAP AGAIN TO SKIP'], ['turbo', 'TURBO: FASTER SPINS'], ['auto', 'AUTO: 10 SPINS, TAP TO STOP'], ['minus', 'BET - / +: CHANGE THE BET'],
  ['bonus', 'BUY: BONUS BUYS, STEADY AND RUNE HUNT'], ['info', 'INFO: THESE RULES'], ['sound', 'SOUND: ON / OFF'], ['menu', 'MENU: SOUND AND RULES']];
function rulesPages(cw, ch, fs, tiny) {   // -> [{ title, atoms: [{ h, gap, draw(parent, y) }] }]
  const atomsOf = b => {
    if (b.t === 'table') {
      const rows = Object.values(MODES).map(m => [m.name + (m.card ? ' (BUY)' : ''), m.cost + 'x', '96.50%', m.max]), cwk = [0.49, 0.14, 0.18, 0.19], rh = fs * (tiny ? 1.36 : 1.7);
      const row = (r, i) => ({ h: rh, gap: 0, draw(P, y) { let x = -cw / 2;
        if (i >= 0) P.addChild(new PIXI.Graphics().rect(-cw / 2, y + rh - Math.max(1, fs * 0.06), cw, Math.max(1, fs * 0.06)).fill({ color: 0x8a5a24, alpha: 0.6 }));
        r.forEach((v, j) => { const t = TXT(i < 0 ? fs * 0.9 : fs * 1.02, i < 0 ? LAB : j === 3 ? 0xffe9a8 : 0xffffff); t.anchor.set(j ? 0.5 : 0, 0.5); t.text = v; t.position.set(j ? x + cwk[j] * cw / 2 : x, y + rh / 2); fitText(t, cwk[j] * cw - fs * 0.4); P.addChild(t); x += cwk[j] * cw; }); } });
      const head = row(['MODE', 'COST', 'RTP', 'MAX WIN'], -1); head.isHead = true;
      return [head, ...rows.map((r, i) => Object.assign(row(r, i), { head }))].map((a, i, A) => (i === A.length - 1 ? Object.assign(a, { gap: fs * 0.8 }) : a));
    }
    if (b.t === 'text') {   // one atom per chunk of whole sentences that fits a page
      const mk = s => { const t = BODY(fs, b.fill); t.style.wordWrap = true; t.style.wordWrapWidth = cw; t.style.align = 'center'; t.anchor.set(0.5, 0); t.text = s; return t; };
      const sent = b.s.split(/(?<=[.;:])\s+/).map(x => x.trim()).filter(Boolean), out = []; let cur = '';
      for (const x of sent) { const tryS = cur ? cur + ' ' + x : x, t = mk(tryS), h = t.height; t.destroy(); if (h > ch * 0.92 && cur) { out.push(cur); cur = x; } else cur = tryS; }
      if (cur) out.push(cur);
      return out.map((s, i) => { const t = mk(s), h = t.height; t.destroy(); return { h, gap: i === out.length - 1 ? fs * 0.75 : fs * 0.2, draw(P, y) { const q = mk(s); q.y = y; P.addChild(q); } }; });
    }
    if (b.t === 'pay') {
      const items = [...Object.entries(PAYTAB).map(([n, v]) => [n, `5  ${v[2]}X\n4  ${v[1]}X\n3  ${v[0]}X`]), ['wild', 'WILD ON\nREELS\n2, 3, 4'], ['scatter', '3  2X\n4  10X\n5  50X']];
      const cols = Math.max(2, Math.min(4, Math.floor(cw / (fs * 8.6)))), cwid = cw / cols, sz = Math.min(fs * 3.7, cwid * 0.42), rh = Math.max(sz, fs * 3.7) + fs * 0.5, out = [];
      for (let i = 0; i < items.length; i += cols) { const its = items.slice(i, i + cols);
        out.push({ h: rh, gap: 0, draw(P, y) { its.forEach(([n, txt], j) => { const cx = -cw / 2 + j * cwid, cy = y + rh / 2;
          const im = new PIXI.Sprite(U['sym_' + n]); im.anchor.set(0, 0.5); im.scale.set(sz / Math.max(im.texture.width, im.texture.height)); im.position.set(cx + cwid * 0.03, cy); P.addChild(im);
          const t = TXT(fs * 0.98, n === 'wild' || n === 'scatter' ? 0xffe9a8 : 0xffffff); t.style.align = 'left'; t.style.lineHeight = fs * 1.18; t.anchor.set(0, 0.5); t.text = txt; t.position.set(cx + cwid * 0.07 + sz, cy); fitText(t, cwid * 0.92 - sz); P.addChild(t); }); } }); }
      out[out.length - 1].gap = fs * 0.7; return out;
    }
    if (b.t === 'ctl') {
      const cols = cw > fs * 44 ? 2 : 1, cwid = cw / cols, isz = fs * 2.1, rh = fs * 2.5, out = [];
      for (let i = 0; i < CTL.length; i += cols) { const its = CTL.slice(i, i + cols);
        out.push({ h: rh, gap: 0, draw(P, y) { its.forEach(([n, txt], j) => { const cx = -cw / 2 + j * cwid, cy = y + rh / 2, tex = U['ui_' + n];
          if (tex) { const im = new PIXI.Sprite(tex); im.anchor.set(0.5); im.scale.set(isz / Math.max(tex.width, tex.height)); im.position.set(cx + isz / 2, cy); P.addChild(im); }
          const t = TXT(fs, 0xffffff); t.anchor.set(0, 0.5); t.text = txt; t.position.set(cx + isz * 1.25, cy); fitText(t, cwid - isz * 1.35); P.addChild(t); }); } }); }
      return out;
    }
    if (b.t === 'runes') {   // the rune stone and the rune row, lit three of five (a picture; left out on the tiniest screens)
      if (tiny) return []; const sz = Math.min(ch * 0.24, fs * 5);
      return [{ h: sz * 1.05, gap: fs * 0.6, draw(P, y) { const im = new PIXI.Sprite(U.sym_scatter); im.anchor.set(0.5, 0); im.scale.set(sz / im.texture.height); im.position.set(-sz * 1.9, y); P.addChild(im);
        for (let i = 0; i < 5; i++) { const sl = new PIXI.Sprite(U.slotlit); sl.anchor.set(0.5); sl.scale.set(sz * 0.5 / sl.texture.width); sl.tint = i < 3 ? 0xffffff : 0x4a4a52; sl.position.set(-sz * 0.6 + i * sz * 0.58, y + sz * 0.52); P.addChild(sl); } } }];
    }
    return [];
  };
  // the sections flow on from page to page: a section that starts part-way down a page gets its own heading there (never left alone
  // at a page's foot); a table split over two pages repeats its header row
  const pages = []; let pg = null;
  const newPage = title => { pg = { title, atoms: [], h: 0 }; pages.push(pg); };
  RULES().forEach(sec => {
    const atoms = sec.blocks.flatMap(atomsOf); if (!atoms.length) return;
    const hd = { h: fs * 2.0, gap: 0, draw(P, y) { const t = TXT(fs * 1.3, 0xffcf6a, 0x2a1204); t.text = sec.title; t.position.set(0, y + fs * 1.05); fitText(t, cw * 0.9); P.addChild(t); } };
    if (!pg || sec.newPage || pg.h + hd.h + atoms[0].h > ch) newPage(sec.title); else { pg.atoms.push(hd); pg.h += hd.h; }
    for (const a of atoms) {
      if (pg.atoms.length && pg.h + a.h > ch) { const last = pg.atoms[pg.atoms.length - 1]; if (last.isHead) { pg.atoms.pop(); pg.h -= last.h; }
        newPage(sec.title); if (a.head && a !== a.head) { pg.atoms.push(a.head); pg.h += a.head.h; } }
      pg.atoms.push(a); pg.h += a.h + a.gap;
    }
  });
  return pages.filter(p => p.atoms.length);
}
function openRules(page0 = 0) {
  if (PANEL_OPEN.n || menuOpen) return; if (!REST_OK) { restWait().then(() => openRules(page0)); return; } PANEL_OPEN.n++;
  const W = app.screen.width, H = app.screen.height, tiny = !PORT && H < 330, small = !PORT && H < 620, c = new PIXI.Container(); modalC.addChild(c);
  const dim = new PIXI.Graphics().rect(0, 0, W, H).fill({ color: 0x05070a, alpha: 0.8 }); dim.eventMode = 'static'; c.addChild(dim);
  // the board: on the tiniest landscape screens and on phone it is drawn bigger than the screen, so its slate fills the view and only
  // the wood shows at the edges (more room for large type); elsewhere it sits whole in the middle
  const s = PORT ? W / 620 : Math.min(W / 1280, H / 720);
  const p = small ? panelBox(c, W * 1.32, H * 1.45, s, '') : PORT ? panelBox(c, W * 1.16, H * 0.985, s, '') : panelBox(c, Math.min(W * 0.99, Math.max(1200 * s, W * 0.92)), H * 0.97, s, '');
  if (!PORT && U.p_land) { p.iw = 0.85 * p.w; p.ih = 0.6 * p.h; p.iy = 0.075 * p.h; }   // the landscape board's slate (x 0.075-0.925, y 0.27-0.87 of the art)
  p.children[p.children.length - 1].visible = false;   // panelBox's own title: the rules place theirs
  const pad = Math.max(6, Math.min(W, H) * 0.02);
  const bx0 = Math.max(-p.iw / 2, -W / 2 + pad), bx1 = Math.min(p.iw / 2, W / 2 - pad), by0 = Math.max(p.iy - p.ih / 2, -H / 2 + pad), by1 = Math.min(p.iy + p.ih / 2, H / 2 - pad);
  const BW = bx1 - bx0, BH = by1 - by0, minF = tiny ? 11.5 : PORT ? 13 : H < 600 ? 12.5 : 13;
  // the type size: as large as fits, then shrunk (never under minF) while that saves pages, so no page carries a lone line
  const geo = f => { const tH = f * (tiny ? 1.6 : 2.1), nH = tiny ? 25 : Math.max(30, f * 2.3); return { f, tH, nH, cw: BW * (tiny ? 0.97 : 0.92), ch: BH - tH - nH - f * 0.6 }; };
  const f0 = Math.max(minF, Math.min(BH * (PORT ? 0.034 : 0.05), BW * (PORT ? 0.05 : 0.03))), tries = [];
  for (let f = f0; ; f = Math.max(minF, f * 0.94)) { const g = geo(f); tries.push([g, rulesPages(g.cw, g.ch, f, tiny)]); if (f <= minF) break; }
  const minN = Math.min(...tries.map(q => q[1].length)), [G_, pages] = tries.find(q => q[1].length <= minN + (tiny ? 0 : 1) && q[1].every((pp, i, A) => i === A.length - 1 || pp.h > G_q(q) * 0.45)) || tries[tries.length - 1];
  function G_q(q) { return q[0].ch; }
  const fs = G_.f, tH = G_.tH, nH = G_.nH, cw = G_.cw, ch = G_.ch, N = pages.length, cx = (bx0 + bx1) / 2;
  const title = TXT(fs * (tiny ? 1.45 : 1.75), 0xffcf6a, 0x2a1204); title.position.set(cx, by0 + tH * 0.55); p.addChild(title);
  const body = new PIXI.Container(); body.x = cx; p.addChild(body);
  const shut = () => { c.destroy({ children: true }); PANEL_OPEN.n--; };
  { const x = new PIXI.Container(), tex = U.ui_plus, r = Math.max(14, fs * 1.25); if (tex) { const a = new PIXI.Sprite(tex); a.anchor.set(0.5); a.scale.set(2 * r / tex.width); a.rotation = Math.PI / 4; x.addChild(a); }
    x.position.set(bx1 - r * 0.9, by0 + Math.max(r * 0.9, tH * 0.5)); x.eventMode = 'static'; x.cursor = 'pointer'; x.hitArea = new PIXI.Circle(0, 0, r * 1.6); x.on('pointerup', () => { sfx('close', 0.6); shut(); }); p.addChild(x); }
  let cur = Math.min(page0, N - 1);
  const ny = by1 - nH / 2, bh = nH * 0.86;
  const back = pill('BACK', bh * 3.4, bh, 'iron', () => show(cur - 1)), next = pill('NEXT', bh * 3.4, bh, 'iron', () => show(cur + 1));
  for (const b of [back, next]) b.hitArea = new PIXI.Rectangle(-bh * 2.2, -bh * 0.9, bh * 4.4, bh * 1.8);
  back.position.set(bx0 + bh * 2.1 + BW * 0.02, ny); next.position.set(bx1 - bh * 2.1 - BW * 0.02, ny); p.addChild(back, next);
  const pg = TXT(fs * 1.05, LAB); pg.position.set(cx, ny); p.addChild(pg);
  function show(i) {
    cur = (i + N) % N; body.removeChildren().forEach(o => o.destroy({ children: true })); const P = pages[cur];
    title.text = P.title; fitText(title, BW * 0.72); pg.text = `${cur + 1} / ${N}`; sfx('tap', 0.5);
    let y = by0 + tH + fs * 0.3 + Math.max(0, (ch - P.h) * (P.atoms[0].isHead ? 0 : 0.35)); for (const a of P.atoms) { a.draw(body, y); y += a.h + a.gap; }
  }
  show(cur); openRules.go = show; openRules.n = N;
}
// a bought bonus opens with one quick base spin that lands three rune stones (one per reel, as in the game), then her strike.
// It is only the show: the book starts at the bonus, so this spin pays nothing and the board is not part of the round.
function leadIn() {
  const st = [0, 2, 4].map(c => [c, Math.floor(Math.random() * 4)]);
  const board = [0, 1, 2, 3, 4].map(c => [0, 1, 2, 3].map(r => { if (st.some(([c2, r2]) => c2 === c && r2 === r)) return 'scatter'; let x; do { x = rndSym(c); } while (x === 'scatter' || x === 'wild'); return x; }));
  return { type: 'spin', board, rows: 4, wins: [], scat: st, scatPay: 0, win: 0, lead: true };
}
// ---------- one round ----------
// every round: a local book (demo, films), the server's round (Engine), a replay, or a round left open on the server (resume: given)
const netBook = r => adapt({ events: r.state || [], payoutMultiplier: Math.round((r.payoutMultiplier || 0) * 100), id: r.betID || 0 });
async function spin(buy, want, given) {
  if (!REST_OK) { if (G.busy || spin.waiting) return; spin.waiting = true; toast('LOADING'); await restWait(); spin.waiting = false; }
  if (G.busy || menuOpen || G.inBonus || (REPLAY && !given)) return; const m = given ? given.mode : buy || G.mode || 'BASE', cost = MODES[m].cost;
  G.betX = given ? given.bet : undefined; const b = bet();
  if (!given && G.bal < b * cost - 1e-9) { toast('NOT ENOUGH BALANCE'); G.auto = 0; updBar(); return; }
  G.busy = true; G.skip = false; G.shownWin = 0; clearToasts(); updBar(); const tStart = performance.now();
  let book, open = false;
  if (given) { book = given.book; open = !!given.open; }
  else if (NET) {   // Engine: the server deals the round and takes the bet; a round that pays stays open until end-round
    try { const r = await rgsCall('/wallet/play', { amount: Math.round(b * API), mode: m }); book = netBook(r.round); open = !!r.round.active; if (r.balance) G.bal = r.balance.amount / API; }
    catch (e) { G.busy = false; G.auto = 0; updBar(); toast(netWord(e)); return; }
  } else { G.bal -= b * cost; updBar(); book = await getRound(m, want); }
  updBar(); tagC.removeChildren(); dimAll(null); for (let i = 0; i < 5; i++) if (slotState[i].on) lightSlot(i, false);
  const evs = book.events, ev = evs[0].type === 'spin' ? evs[0] : leadIn();
  if (L2 && ev.win >= 10 && !evs.some(e => e.type === 'bonus')) her.act('roar');   // laptop3: the raise starts with the spin so the axe is up for the banner
  growRows(4, true); if (!ev.none) await spinReels(ev.board);
  const x = ev.win, trig = evs.some(e => e.type === 'bonus');
  // she reacts on every spin: a nod for a win, the roar for a big one, the strike for the trigger (in bonus())
  if (!trig) { if (x >= 10) her.act('roar'); else if (x > 0) her.act('nod'); }
  await showWins(ev.wins, b);
  if (ev.scatPay > 0) { G.shownWin += ev.scatPay * b; updBar(); }
  let total = ev.win * b;
  if (x >= 10 && !trig) { if (L2) await her.untilHit('roar', 3); await banner(x, total); }
  if (trig) { const p = await bonus(evs, b, !!(MODES[m] && MODES[m].card), total, ev.lead ? ev : null); total += p; }
  const endE = evs.find(e => e.type === 'end'); if (endE) total = endE.win * b;   // the WIN box ends on exactly what the round paid (the max win cap included)
  G.shownWin = total; updBar();
  await wait(total > 0 ? 0.35 : 0.12);
  const left = (JUR.minimumRoundDuration || 0) - (performance.now() - tStart); if (left > 0 && !CAP) await new Promise(r => setTimeout(r, left));   // real time: skip and turbo never shorten it
  if (REPLAY) { G.busy = false; updBar(); replayDone(); return; }
  if (NET) { if (open) await endRound(); } else G.bal += total;
  G.betX = undefined; G.busy = false; updBar();
  if (G.auto > 0 && !given) { G.auto--; updBar(); await wait(0.25); spin(); }
}
async function endRound() {   // keep trying on the real clock until the server has closed the round: the win lands exactly once
  for (let i = 0; ; i++) {
    try { const r = await rgsCall('/wallet/end-round', {}); if (r.balance) G.bal = r.balance.amount / API; return; }
    catch (e) { if (e && (e.code === 'NETWORK' || /^HTTP_5/.test(e.code))) { toast('CONNECTION LOST: TRYING AGAIN'); await new Promise(r => setTimeout(r, Math.min(10000, 2000 + 1000 * i))); continue; } toast(netWord(e)); return; }
  }
}
// Engine keeps a round the player left unfinished (closed the game mid-round): say so, play it, then close it
async function resumeOpen(r) {
  const m = MODES[r.mode] ? r.mode : 'BASE', b = (r.amount || API) / API;
  await restWait(); await card(['WELCOME BACK', 'YOU LEFT A ROUND UNFINISHED'], `${MODES[m].name}, BET ${money(b)}. PRESS TO FINISH IT.`);
  await spin(null, null, { mode: m, bet: b, book: netBook(r), open: true });
}
// ---------- Bet Replay (Engine's layout): what was played, START REPLAY, a compact copy while it runs, the same panel again with PLAY AGAIN ----------
const REP = { mode: 'BASE', bet: 1, cm: 1, pm: 0, book: null, strip: null, done: false };
if (REPLAY) { const R = REPB || {}, q0 = (QS0.get('mode') || '').toUpperCase(), r0 = (R.mode || '').toUpperCase(), k = MODES[r0] ? r0 : MODES[q0] ? q0 : 'BASE', a = +(QS0.get('amount') || 0);
  REP.mode = k; REP.bet = a > 0 ? a / API : 1; REP.cm = +R.costMultiplier || MODES[k].cost; REP.book = netBook(R); REP.pm = R.payoutMultiplier != null ? +R.payoutMultiplier : 0; }
const fx = v => (+v).toLocaleString('en-US', { maximumFractionDigits: 2 }) + 'x';
function replayPanel(again) {
  const W = app.screen.width, H = app.screen.height, small = !PORT && H < 620, c = new PIXI.Container(); modalC.addChild(c); PANEL_OPEN.n++;
  const dim = new PIXI.Graphics().rect(0, 0, W, H).fill({ color: 0x05070a, alpha: 0.72 }); dim.eventMode = 'static'; c.addChild(dim);
  const s = PORT ? W / 620 : Math.min(W / 1280, H / 720);
  const p = small ? panelBox(c, W * 1.32, H * 1.45, s, '') : PORT ? panelBox(c, W * 1.16, Math.min(H * 0.8, W * 1.6), s, '') : panelBox(c, 1100 * s, 700 * s, s, '');
  p.children[p.children.length - 1].visible = false;
  if (!PORT && U.p_land) { p.iw = 0.85 * p.w; p.ih = 0.6 * p.h; p.iy = 0.075 * p.h; }
  const pad = Math.max(6, Math.min(W, H) * 0.02), x0 = Math.max(-p.iw / 2, -W / 2 + pad), x1 = Math.min(p.iw / 2, W / 2 - pad), y0 = Math.max(p.iy - p.ih / 2, -H / 2 + pad), y1 = Math.min(p.iy + p.ih / 2, H / 2 - pad);
  // laid out top-down at a readable size, then the whole block is fitted into the board's slate (and the screen)
  const BW = x1 - x0, BH = y1 - y0, fs = Math.max(PORT ? 15 : 12, Math.min(BH / 17, BW / 24)), cx = (x0 + x1) / 2, iw = Math.min(BW * 0.9, fs * 30);
  const cc = new PIXI.Container(); p.addChild(cc); let y = 0;
  const ti = TXT(fs * 1.7, 0xffcf6a, 0x2a1204); ti.text = 'BET REPLAY'; ti.position.set(0, fs * 0.9); fitText(ti, iw); cc.addChild(ti); y = fs * 2.1;
  const rows = [['MODE', MODES[REP.mode].name], ['BASE BET', money(REP.bet)], ['COST MULTIPLIER', fx(REP.cm)], ['TOTAL BET COST', money(REP.bet * REP.cm)], ['PAYOUT MULTIPLIER', fx(REP.pm)], ['TOTAL WIN', money(REP.bet * REP.pm)]];
  const rh = fs * 1.65;
  rows.forEach(([a, v], i) => { const yy = y + rh * (i + 0.5); cc.addChild(new PIXI.Graphics().rect(-iw / 2, yy + rh / 2 - 1, iw, Math.max(1, fs * 0.06)).fill({ color: 0x8a5a24, alpha: 0.6 }));
    const A = TXT(fs, LAB); A.anchor.set(0, 0.5); A.text = a; A.position.set(-iw / 2, yy); fitText(A, iw * 0.5); cc.addChild(A);
    const V = TXT(fs * (i === 5 ? 1.2 : 1.05), i === 5 ? 0xffe9a8 : 0xffffff); V.anchor.set(1, 0.5); V.text = v; V.position.set(iw / 2, yy); fitText(V, iw * 0.48); cc.addChild(V); });
  y += rh * 6 + fs * 0.45;
  const no = BODY(fs * 0.82, LAB); no.style.wordWrap = true; no.style.wordWrapWidth = iw; no.style.align = 'center'; no.anchor.set(0.5, 0); no.text = 'THIS IS A REPLAY OF A PREVIOUS ROUND. NO BETS WILL BE PLACED.'; no.position.set(0, y); cc.addChild(no);
  y += no.height + fs * 0.5;
  const bh = fs * 2.3, go = pill(again ? 'PLAY AGAIN' : 'START REPLAY', bh * 4.2, bh, 'wood', () => start());
  go.hitArea = new PIXI.Rectangle(-bh * 2.6, -bh * 0.8, bh * 5.2, bh * 1.6); go.position.set(0, y + bh * 0.62); cc.addChild(go); y += bh * 1.25;
  const k = Math.min(1, BH / y, BW / (iw * 1.02)); cc.scale.set(k); cc.position.set(cx, y0 + (BH - y * k) / 2);
  const bl = () => { go.alpha = 0.85 + 0.15 * Math.sin(now() * 4); }; app.ticker.add(bl);
  let gone = false; const start = () => { if (gone) return; gone = true; app.ticker.remove(bl); c.destroy({ children: true }); PANEL_OPEN.n--; runReplay(); };
  REP.go = start;
}
function runReplay() {   // the compact copy sits where the balance and bet were (top-left on laptop, over the values row on phone)
  REP.done = false; const W = app.screen.width, H = app.screen.height, c = new PIXI.Container(); topC.addChild(c); REP.strip = c;
  const k = PORT ? W / 425 : Math.max(0.62, Math.min(W / 1280, H / 720)), w = (PORT ? 300 : 380) * k, h = (PORT ? 60 : 64) * k;
  if (U.ui_plaque) { const q = new PIXI.NineSliceSprite({ texture: U.ui_plaque, leftWidth: 34, rightWidth: 34, topWidth: 26, bottomWidth: 26 }); const sc = h / U.ui_plaque.height; q.width = w / sc; q.height = U.ui_plaque.height; q.scale.set(sc); c.addChild(q); }
  const a = TXT(Math.max(11, 20 * k), 0x9fe0ff, 0x06203a), b2 = TXT(Math.max(10.5, 16 * k), 0xffffff); a.text = 'REPLAY: ' + MODES[REP.mode].name; b2.text = `${money(REP.bet)} x ${fx(REP.cm)} = ${money(REP.bet * REP.cm)}   WIN ${fx(REP.pm)}`;
  a.position.set(w / 2, h * 0.34); b2.position.set(w / 2, h * 0.7); fitText(a, w * 0.86); fitText(b2, w * 0.86); c.addChild(a, b2);
  c.position.set(PORT ? (W - w) / 2 : 10 * k, PORT ? H * 0.012 + 4 : 10 * k);
  G.shownWin = 0; updBar(); spin(null, null, { mode: REP.mode, bet: REP.bet, book: REP.book, open: false });
}
function replayDone() { if (REP.strip) { REP.strip.destroy({ children: true }); REP.strip = null; } REP.done = true; after(0.6, () => replayPanel(true)); }
// ---------- the ticker ----------
let last = now();
app.ticker.add(() => {
  const t = now(), dt = Math.min(0.1, t - last); last = t;
  for (const R of REELS) { reelPos(R, t); layReel(R); }
  tickAnims(t); tickAntic(t); tickSlots(t); tickEmbers(t); tickFrame(t); tickWarm(t); tickShake(t); her.tick(); him.tick();
  if (BTN.spin && G.busy && !G.inBonus) BTN.spin.art.rotation += dt * 2.2 * (G.turbo ? 2 : 1); else if (BTN.spin) BTN.spin.art.rotation *= 0.85;
});
// Stage 6: the loading card goes as soon as the first screen is up (base scene, symbols, bar, her clip); the rest (hall, frame
// pieces, win frames, titles, buy cards, panels, hall clips) streams in behind it. A spin, the buy menu or the rules wait for it.
if (!CAP) { layout(); window.__loaded && window.__loaded(); window.__firstScreen = performance.now(); }
const REST = (async () => { await Promise.all([animP, hallP, artP, fxP]); await bonusCast(); await hallCast();
  fTop.texture = U.fTop; fBot.texture = U.fBot; fBand = new PIXI.TilingSprite({ texture: U.fBand, width: U.fBand.width, height: 1 }); fBand.y = FRM.band; fBand.visible = false; frameG.addChildAt(fBand, 1); fitFrame();
  layout(); REST_OK = true; window.__allLoaded = performance.now(); })();
if (CAP) { await REST; window.__loaded && window.__loaded(); }
// test helper (Stage 6): every visible bar control / value box on screen and apart? -> list of problems
const checkBar = () => { const W = app.screen.width, H = app.screen.height, out = [], bx = [];
  const vis = o => { for (let q = o; q; q = q.parent) if (!q.visible || q.alpha === 0) return false; return true; };
  for (const [k, o] of [...Object.entries(BTN).filter(([k]) => k !== 'fsBox'), ...['bal', 'win', 'bet'].map(k => [k, LBL[k]])]) { if (!o || !vis(o)) continue; const r = o.getBounds(); const R = { k, x0: r.minX, y0: r.minY, x1: r.maxX, y1: r.maxY };
    if (R.x0 < -1 || R.y0 < -1 || R.x1 > W + 1 || R.y1 > H + 1) out.push(`${k} off screen ${[R.x0, R.y0, R.x1, R.y1].map(Math.round)}`); bx.push(R); }
  for (let i = 0; i < bx.length; i++) for (let j = i + 1; j < bx.length; j++) { const A = bx[i], B = bx[j], ox = Math.min(A.x1, B.x1) - Math.max(A.x0, B.x0), oy = Math.min(A.y1, B.y1) - Math.max(A.y0, B.y0); if (ox > 2 && oy > 2) out.push(`${A.k} overlaps ${B.k} (${Math.round(ox)}x${Math.round(oy)})`); }
  const vs = ['bal', 'win', 'bet'].map(k => LBL[k]).filter(Boolean).map(t => Math.round(t.getBounds().height)); out.minValuePx = Math.min(...vs); return out.length ? out : [`ok, value text ${Math.min(...vs)} px high`]; };
window.__game = { checkBar, confirmCard, BTN, G, spin, REELS, her, him, burn, scene, openBonusMenu, openRules, openMenu, app, L, layout, pickMenu: k => menuOpen && menuOpen.pick(k), REP, replayGo: () => REP.go && REP.go() };
// the screen turned (or the window went from wide to tall, or back): reload into the other layout as soon as nothing is going on,
// keeping the bet, turbo, the mode and the demo balance. Every layer (scene, clips, frame, bar) is built fresh for the new shape.
if (!CAP && !QS0.has('port') && !QS0.has('land')) setInterval(() => { const want = innerHeight > innerWidth * 1.05;
  if (want !== PORT && !G.busy && !G.inBonus && !menuOpen && !PANEL_OPEN.n && !confirmCard.open && !REPLAY) { SS.set('sm_bet', G.betI); SS.set('sm_turbo', G.turbo ? '1' : '0'); SS.set('sm_mode', G.mode); SS.set('sm_rot', '1'); if (!NET) SS.set('sm_bal', G.bal.toFixed(2)); location.reload(); } }, 400);
if (REPLAY) after(0.3, () => replayPanel(false));
else if (AUTH && AUTH.round && AUTH.round.active) resumeOpen(AUTH.round);
if (CAP) {
  // a scripted session: ?script=lose,small,tease,big,trigger (one round each), a beat between rounds
  const SCRIPT = (qs.get('script') || 'small,lose,multi,tease,big,trigger').split(',');
  window.__DUR = +(qs.get('dur') || 40); let i = 0;
  const seek = (v, t) => new Promise(r => { if (!v || Math.abs(v.currentTime - t) < 0.001) return r(); const f = () => { v.removeEventListener('seeked', f); r(); }; v.addEventListener('seeked', f); v.currentTime = t; });

  let started = !!qs.get('pose'); if (qs.get('turbo')) G.turbo = true;
  if (qs.get('pose')) { const n = +qs.get('pose') || 4; scene(true); G.inBonus = true; G.fs = 3; G.fsN = 10; growRows(n, true); for (let i = 0; i < (n === 6 ? 4 : n === 5 ? 2 : 0); i++) lightSlot(i); updBar(); }
  window.__render = async t => {
    if (!started) { started = true; after(+(qs.get('lead') || 0.8), async function go() { if (i >= SCRIPT.length) return; const k = SCRIPT[i++];
      if (k === 'menu') { const p = openBonusMenu(); await wait(1.6); menuOpen && menuOpen.pick(qs.get('buy') || 'TWO_RUNES'); await wait(1.4); confirmCard.open && confirmCard.open.ok(); const m = await p; if (m) await spin(m); }
      else if (k === 'rules') { openRules(); for (let pg = 1; pg < (openRules.n || 4); pg++) { await wait(2.2); openRules.go(pg); } await wait(2.2); modalC.removeChildren(); PANEL_OPEN.n = 0; }
      else if (k.startsWith('page')) { openRules(+k.slice(4)); }
      else await spin(null, k);
      after(0.6, go); }); }
    VT = t; app.ticker.update(t * 1000);
    for (let j = 0; j < 4; j++) await null;
    if (L2) {   // laptop2 log: the clip time of every clip on screen (base her / hall her / hall him), -1 when not shown
      const shown = new Set([her, him, ...(BURN ? BURN.olda : [])]), lt = a => a && a.v && shown.has(a) ? +a.want().toFixed(4) : -1;
      (window.__wl = window.__wl || []).push([lt(herA), lt(herH), lt(himH)]);
      await Promise.all([...shown].filter(a => a && a.v).map(a => seek(a.v, a.want() + 0.5 / 24)));
      for (const o of [herM, herE, himF]) if (o) o.shader.resources.uTexture.update();
      if (BURN) BURN.draw();
    } else {
    const on = G.inBonus || (herBM && herBM.visible) || himM.visible;
    (window.__wl = window.__wl || []).push([+her.want().toFixed(4), on ? +him.want().toFixed(4) : -1]);
    await Promise.all([seek(her.v, her.want() + 0.5 / 24), on ? seek(him.v, him.want() + 0.5 / 24) : null]);
    for (const o of [herM, himM, herBM, himBM]) if (o && o.visible) o.shader.resources.uTexture.update();
    }
    if (qs.has('nochar')) for (const o of [herM, himM, herBM, himBM, herE, himF]) if (o) o.renderable = false;
    if (qs.has('audit')) { embC.renderable = false; fxC.renderable = false; }   // the audit films leave out the drifting embers and dust (they pass behind her and read as noise)
    app.renderer.render(app.stage);
  };
  window.__ready = true;
}
