// MIAMI DICE, Stage 4: the playable base game on the real books (math/library/ship -> assets/books, events per math/BOOK_FORMAT.md).
// Scene = the sunset boardwalk with its own living layers (sea loop, swaying palms, the motel's neon sign, passing chopper). No ambient car: the painting has no road for one (Dave, 16 Dec).
// Reel frame = the art-deco marquee with its own bulbs and five police lamps (the heat meter). Every symbol wins with its own 12 drawn frames.
// Plumbing (Engine RGS, social words, currency, capture) follows Well Cooked's page4/slot.js.
import * as PIXI from './pixi.min.mjs';
import { makeBonus } from './bonus.js';
import { makeInfo } from './info.js';
const QS0 = new URLSearchParams(location.search), qs = QS0.get('rgs_url') ? new URLSearchParams(QS0.has('capture') ? 'capture' : '') : QS0;
// ---------- Engine's game server (RGS) ----------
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
// ---------- social mode: Engine's restricted words swapped wherever text is set ----------
let SOCIAL = QS0.get('social') === 'true'; const TEXTS = new Set(); window.__texts = () => [...TEXTS];
const SOC = [[/COST AND MAX WIN ARE TIMES THE BASE BET/gi, 'EACH MODE AND MAX WIN IS A MULTIPLE OF THE PLAY AMOUNT'], [/COST MULTIPLIER/gi, 'PLAY MULTIPLIER'], [/PAYOUT MULTIPLIER/gi, 'WIN MULTIPLIER'], [/BASE BET/gi, 'PLAY AMOUNT'], [/TOTAL BET COST/gi, 'TOTAL PLAY'], [/\bBOUGHT\b/gi, 'CHOSEN'], [/\bBUY\b/gi, 'PICK'], [/\bPURCHASE\b/gi, 'PICK'], [/\bBETS\b/gi, 'PLAYS'], [/\bBET\b/gi, 'PLAY'], [/\bWAGERS?\b/gi, 'PLAY'], [/\bGAMBL\w*/gi, 'PLAY'],
  [/\bPAYS\b/gi, 'WINS'], [/\bPAYOUTS?\b/gi, 'WIN'], [/\bPAY\b/gi, 'WIN'], [/\bPAID\b/gi, 'WON'], [/\bCOSTS?\b/gi, 'PLAY'], [/\bCASH\b/gi, 'COINS'], [/\bMONEY\b/gi, 'COINS'], [/\bSTAKE\b/gi, 'PLAY'], [/\bDEPOSIT\b/gi, 'GET COINS'], [/\bCASINO\b/gi, 'GAME'], [/\bCREDITS?\b/gi, 'COINS'], [/\bCURRENCY\b/gi, 'COINS'], [/\bWITHDRAW\w*/gi, 'COLLECT'], [/\bREBET\b/gi, 'PLAY AGAIN']];
const caseLike = (m, r) => m === m.toUpperCase() ? r.toUpperCase() : m[0] === m[0].toUpperCase() ? r[0].toUpperCase() + r.slice(1).toLowerCase() : r.toLowerCase();
const socM = new Map(), soc = v => { if (!SOCIAL || !v) return v; let r = socM.get(v); if (r === undefined) { r = v; for (const [a, b] of SOC) r = r.replace(a, m => caseLike(m, b)); socM.set(v, r); } return r; };
{ let P = PIXI.Text.prototype, d; while (P && !(d = Object.getOwnPropertyDescriptor(P, 'text'))) P = Object.getPrototypeOf(P);
  Object.defineProperty(PIXI.Text.prototype, 'text', { configurable: true, get: d.get, set(v) { v = soc(v == null ? '' : String(v)); if (TEXTS.size < 5000) TEXTS.add(v); d.set.call(this, v); } }); }
// ---------- currency ----------
let CUR = (QS0.get('currency') || 'USD').toUpperCase();
const CURT = { USD: ['$'], CAD: ['CA$'], AUD: ['A$'], NZD: ['NZ$'], EUR: ['€'], GBP: ['£'], BRL: ['R$'], MXN: ['MX$'], SGD: ['SG$'], JPY: ['¥', 0], CNY: ['CN¥'], INR: ['₹'], KRW: ['', 0, 'KRW'], IDR: ['', 0, 'IDR'], VND: ['', 0, 'VND'], CLP: ['', 0, 'CLP'], XGC: ['', 2, 'GC'], XSC: ['', 2, 'SC'], SUSD: ['', 2, 'SC'], BTC: ['', 6, 'BTC'], XEC: ['', 2, 'SC'], ETH: ['', 6, 'ETH'], LTC: ['', 6, 'LTC'], USDT: ['', 2, 'USDT'] };
const curOf = () => CURT[CUR] || ['', 2, CUR];
const money = (v, to = v) => { const c = curOf(), dp = c[1] ?? 2; let n = CUR === 'BTC' ? 6 : Math.min(dp, 2); while (n < 6 && Math.abs(to - +to.toFixed(n)) > 1e-9) n++;   // never round a win away
  return (c[0] || '') + v.toLocaleString('en-US', { minimumFractionDigits: dp === 0 && n ? Math.max(n, 2) : n, maximumFractionDigits: dp === 0 && n ? Math.max(n, 2) : n }) + (c[2] ? ' ' + c[2] : ''); };
let countT = null;   // the win count-up in progress
const J = u => fetch(u).then(r => { if (!r.ok) throw new Error(u); return r.json(); });
const PORT = qs.has('port') || (!qs.has('land') && innerHeight > innerWidth * 1.05);
const SCENE = PORT ? 'port' : 'land';
const [FG, SGS, DES, RIG] = await Promise.all([J('./assets/frame/geo.json'), J('./assets/scene/geo.json'), J('./assets/books/design.json'), J('./assets/gator/rig.json')]);
const SG = SGS[SCENE];
const CAP = qs.has('capture'); let VT = 0;
if (CAP && qs.get('seed')) { let z = +qs.get('seed') >>> 0; Math.random = () => { z = (z + 0x6D2B79F5) >>> 0; let t = z; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
{ const ff = new FontFace('Bangers', 'url(./assets/ui/Bangers.ttf)'); await ff.load(); document.fonts.add(ff); }
// sharp at every size: phones draw at their own 3x, and small screens use clean half-size copies (nearest level, so big screens stay crisp)
PIXI.TextureSource.defaultOptions.autoGenerateMipmaps = true; PIXI.TextureSource.defaultOptions.mipmapFilter = 'nearest';
// draw at least at 2x (ordinary screens are supersampled), phones at their own 3x, never more than a 4K screen's worth of pixels
const DPR0 = devicePixelRatio || 1, RES = Math.max(Math.min(DPR0, 2), Math.min(3, Math.max(2, DPR0), Math.sqrt(8.3e6 / (innerWidth * innerHeight))));
const app = new PIXI.Application();
await app.init({ autoStart: !CAP, resizeTo: window, background: 0x2a1036, antialias: true, resolution: RES, autoDensity: true, preference: 'webgl' });
document.body.prepend(app.canvas); if (qs.has('capture')) window.__app = app;
const now = () => CAP ? VT : performance.now() / 1000;
const prog = v => window.__progress && window.__progress(v);

// ---------- sound (CC0 recordings, LICENCES.md; a capture logs every cue for the film's sound track) ----------
const SND = { ctx: null, meta: {}, buf: {}, fx: SS.get('md_fx') !== '0', mu: SS.get('md_mu') !== '0', g: null, mg: null, loops: {}, last: {} };
const isMusic = n => n === 'waves' || n.startsWith('music_');
function sndGains() { if (SND.g) SND.g.gain.value = SND.fx ? 1 : 0; if (SND.mg) SND.mg.gain.value = SND.mu ? 1 : 0; }
const SFXLOG = []; window.__sfx = () => SFXLOG;
const MUSLOG = []; window.__mus = () => MUSLOG;   // the music changes, for the film's sound track
async function sndInit() {
  if (SND.ctx || CAP) return;
  try { const C = window.AudioContext || window.webkitAudioContext; SND.ctx = new C(); } catch (e) { return; }
  const c = SND.ctx; SND.g = c.createGain(); SND.g.connect(c.destination); SND.mg = c.createGain(); SND.mg.connect(c.destination); sndGains();
  try { SND.meta = await J('./assets/audio/sounds.json'); } catch (e) { return; }
  for (const k of Object.keys(SND.meta)) fetch(`./assets/audio/${SND.meta[k].file}`).then(r => r.arrayBuffer()).then(a => c.decodeAudioData(a)).then(b => { SND.buf[k] = b; }).catch(() => {});
}
const unlock = () => { sndInit(); if (SND.ctx && SND.ctx.state !== 'running') SND.ctx.resume().catch(() => {}); };
addEventListener('pointerdown', unlock); addEventListener('keydown', unlock);
document.addEventListener('visibilitychange', () => { if (SND.ctx) (document.hidden ? SND.ctx.suspend() : SND.ctx.resume()).catch(() => {}); });
function sfx(name, vol = 1, rate = 1) {
  const t = now(); if (SND.last[name] !== undefined && t - SND.last[name] < 0.05) return; SND.last[name] = t;
  if (CAP) { SFXLOG.push([+t.toFixed(3), name, vol, 0]); return; }
  const c = SND.ctx, b = SND.buf[name]; if (!c || !b || !SND.fx) return;
  const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.playbackRate.value = rate; g.gain.value = vol * ((SND.meta[name] && SND.meta[name].gain) ?? 1); s.connect(g).connect(SND.g); s.start();
}
function loop(name, on, vol = 1) {
  const t = now(), L = SND.loops[name];
  if (CAP) { if (on && !L) SND.loops[name] = { t0: t, vol }; else if (!on && L) { SFXLOG.push([+L.t0.toFixed(3), name, L.vol, +(t - L.t0).toFixed(3)]); delete SND.loops[name]; } return; }
  const c = SND.ctx; if (!c) return;
  if (on) { if (L || !SND.buf[name]) return; const s = c.createBufferSource(), g = c.createGain(); s.buffer = SND.buf[name]; s.loop = true; g.gain.value = vol * ((SND.meta[name] && SND.meta[name].gain) ?? 1); s.connect(g).connect(isMusic(name) ? SND.mg : SND.g); s.start(); SND.loops[name] = { s, g }; }
  else if (L) { const tt = c.currentTime; L.g.gain.setValueAtTime(L.g.gain.value, tt); L.g.gain.linearRampToValueAtTime(0, tt + 0.12); L.s.stop(tt + 0.15); delete SND.loops[name]; }
}

// the bed: waves under a synth loop that turns to the faster one once the heat is at 2 or more
function music() {
  const want = G.heat >= 2 ? 'heat' : 'base';
  if (CAP) { if ((MUSLOG.at(-1)?.[1] || 'base') !== want) MUSLOG.push([+now().toFixed(3), want]); return; }
  if (!SND.ctx) return; loop('waves', true); if (SND.buf['music_' + want]) { loop('music_' + (want === 'base' ? 'heat' : 'base'), false); loop('music_' + want, true); }
}

// ---------- loading: the first screen, then the win frames stream in ----------
const U = {}; let nDone = 0;
const LET = ['A', 'B', 'C', 'D', 'e', 'f', 'g', 'h', 'i', 'S'];
const first = [
  ['plate', `./assets/scene/${SCENE}.webp`], ['sea', `./assets/scene/sea_${SCENE}.webp`],
  ...['palm1', 'palm2', 'palm3', 'palm4', 'frond_l', 'frond_r', 'sign_on', 'sign_off'].map(n => [n, `./assets/scene/${n}.webp`]),
  ['frame', './assets/frame/frame.webp'], ['glow_pink', './assets/frame/glow_pink.webp'], ['glow_teal', './assets/frame/glow_teal.webp'], ...[0, 1, 2, 3, 4].map(i => ['lamp' + i, `./assets/frame/lamp${i}.webp`]), ...[1, 2, 3, 4, 5, 6].map(i => ['c' + i, `./assets/dice/c${i}.webp`]),
  ...['bar_plate', 'minus', 'plus', 'turbo', 'auto', 'menu', 'sound', 'spin', 'spin_down', 'heat_sign', 'pedestal', 'bonus_dice', 'logo', 'title1', 'title2', 'title3'].map(n => ['ui_' + n, `./assets/ui/${n}.webp`]),
  ...LET.map(L => [`s${L}0`, `./assets/sym/${L}/f00.webp`]), ['M_tile', './assets/sym/M_tile.webp'], ['beam', './assets/fx/beam.webp'],
  ...[1, 2, 3, 4, 5, 6].map(i => ['d' + i, `./assets/dice/d${i}.webp`]), ...['chair', 'body', 'body_blink', 'body_laugh', 'arm', 'pose1', 'pose2', 'pose3', 'pose4'].map(n => ['g_' + n, `./assets/gator/${n}.webp`]),
];
await Promise.all(first.map(async ([k, u]) => { U[k] = await PIXI.Assets.load(u); prog(++nDone / (first.length + 2)); }));
const later = [
  ...LET.flatMap(L => [...Array(11)].map((_, i) => [`s${L}${i + 1}`, `./assets/sym/${L}/f${String(i + 1).padStart(2, '0')}.webp`])),
  ...[...Array(8)].map((_, i) => ['fx' + (i + 4), `./assets/fx/f${String(i + 4).padStart(2, '0')}.webp`]),
  ...[...Array(16)].map((_, i) => ['bst' + i, `./assets/fx/b${String(i).padStart(2, '0')}.webp`]), ...[1, 2, 3, 4, 5].map(i => ['ui_heat' + i, `./assets/ui/heat${i}.webp`]),
  ...[...Array(8)].map((_, i) => ['roll' + i, `./assets/dice/roll/f${i}.webp`]),
];
const laterP = Promise.all(later.map(async ([k, u]) => { try { U[k] = await PIXI.Assets.load(u); } catch (e) { /* optional */ } }));

// ---------- modes, books ----------
const MODES = DES.modes; let MODE = qs.get('mode') || SS.get('md_mode') || 'BASE'; if (!['BASE', 'HOT_STREAK'].includes(MODE) && !(qs.has('capture') && DES.modes[MODE])) MODE = 'BASE';
const BK = {};
async function books(m) { if (NET) return null; if (!BK[m]) { const b = await J(`./assets/books/${m}.json`); b.T = b.books.reduce((q, x) => q + BigInt(x.weight), 0n); BK[m] = b; } return BK[m]; }
await books(MODE); prog(1);
const FORCE = (qs.get('books') || '').split(',').filter(Boolean).map(Number); let forceI = 0;
function pickBook(m) {
  const B_ = BK[m]; if (forceI < FORCE.length) { const id = FORCE[forceI++]; const f = B_.books.find(b => b.id === id); if (f) return f; }
  let r = BigInt(Math.floor(Math.random() * 2 ** 31)) * B_.T / 2147483648n;
  for (const b of B_.books) { r -= BigInt(b.weight); if (r < 0n) return b; }
  return B_.books[B_.books.length - 1];
}
const BETS = [0.1, 0.2, 0.4, 0.6, 1, 2, 4, 6, 10, 20, 50, 100];
let JUR = {}, AUTH = null, REPB = null;
try { const r = await NETP; if (REPLAY) REPB = r; else AUTH = r; } catch (e) { fatal(REPLAY ? 'REPLAY NOT FOUND' : netWord(e)); await new Promise(() => {}); }
if (AUTH) { JUR = (AUTH.config && AUTH.config.jurisdiction) || {}; CUR = ((AUTH.balance && AUTH.balance.currency) || CUR).toUpperCase(); const bl = AUTH.config && AUTH.config.betLevels; if (bl && bl.length) { const c = AUTH.config, ok = bl.filter(v => v >= (c.minBet || 0) && v <= (c.maxBet || Infinity)); BETS.splice(0, 99, ...(ok.length ? ok : bl).map(v => v / API)); } }
if (JUR.socialCasino) SOCIAL = true;
if (JUR.disabledBuyFeature) MODE = 'BASE';
const DEFI = AUTH && AUTH.config && AUTH.config.betLevels ? Math.max(0, BETS.indexOf(AUTH.config.defaultBetLevel / API)) : 4;
const ROT = SS.get('md_rot') === '1'; SS.set('md_rot', 0);
const G = { bal: AUTH ? AUTH.balance.amount / API : CAP ? 1000 : +(SS.get('md_bal') ?? 1000), betI: Math.min(BETS.length - 1, CAP ? DEFI : +((ROT || !AUTH ? SS.get('md_bet') : null) ?? DEFI)), turbo: !CAP && SS.get('md_turbo') === '1', auto: 0, busy: false, shownWin: 0, heat: 0, skip: false };
const bet = () => BETS[G.betI];

// ---------- tweens and timing (one clock: real time, or the film's virtual time) ----------
const TW = new Set();
const sp = () => G.turbo ? 0.5 : 1;
function tween(d, f, ease = u => u) { return new Promise(r => { const t0 = now(); const T = { f: t => { const u = d <= 0 ? 1 : Math.min(1, (t - t0) / d); f(ease(u), u); if (u >= 1) { TW.delete(T); r(); } } }; TW.add(T); }); }
const wait = s => tween(s * sp(), () => {});
const outC = u => 1 - (1 - u) ** 3, inQ = u => u * u, outBack = u => 1 + 2.4 * (u - 1) ** 3 + 1.4 * (u - 1) ** 2;
const EVERY = []; const every = f => EVERY.push(f);

every(music);

// ---------- the scene: plate, sea loop, palms, neon sign, traffic ----------
const bgC = new PIXI.Container(); app.stage.addChild(bgC);
const plate = new PIXI.Sprite(U.plate); bgC.addChild(plate);
// the sea rolls: the painting's own water bent by two travelling swells, faster and taller toward the shore
const SEAW = 24, SEAH = 10, K = SG.w / (PORT ? 1620 : 3840);
const sea = new PIXI.MeshPlane({ texture: U.sea, verticesX: SEAW, verticesY: SEAH }); sea.position.set(SG.sea[0], SG.sea[1]); bgC.addChild(sea);
{ const buf = sea.geometry.getBuffer('aPosition'), base = Float32Array.from(buf.data);
  every(t => { for (let i = 0; i < buf.data.length; i += 2) { const x = base[i] / K, v = base[i + 1] / U.sea.height;
    buf.data[i] = base[i] + K * (2 + 7 * v) * Math.sin(t * 1.3 + v * 9 + x * 0.006);
    buf.data[i + 1] = base[i + 1] + K * (1 + 6 * v) * Math.sin(t * 2.1 - v * 14 + x * 0.011); } buf.update(); }); }
// sunlight glinting on the water under the sun
{ const sx = SG.w * (PORT ? 0.51 : 0.55), top = SG.sea[1], h = U.sea.height;
  const G2 = [...Array(14)].map((_, i) => { const g = new PIXI.Graphics().poly([0, -9, 2, -2, 22, 0, 2, 2, 0, 9, -2, 2, -22, 0, -2, -2]).fill(0xfff2c0); g.blendMode = 'add'; bgC.addChild(g); return Object.assign(g, { ph: i * 2.39, p: 1.1 + (i % 5) * 0.23, n: -1 }); });
  every(t => G2.forEach(g => { const u = (t + g.ph) / g.p, n = Math.floor(u), f = u - n; if (n !== g.n) { g.n = n; const v = Math.random(); g.position.set(sx + (Math.random() - 0.5) * SG.w * (0.03 + 0.08 * v), top + h * (0.04 + 0.8 * v)); g.sz = K * (0.5 + v); } const a = Math.sin(f * Math.PI); g.alpha = a * a * 0.9; g.scale.set(g.sz * a); })); }
const skyC = new PIXI.Container(); bgC.addChild(skyC);            // the chopper's fly-by: behind the palms, over the sea
// the motel's sign sits on the motel facade (plate px); palms keep clear of it (Dave: do not cover the hotel signage)
const U0 = SG.w / (PORT ? 941 : 1672);   // plate px per painting unit
const [SX, SY, SH] = PORT ? [62, 250, 330] : [215, 34, 330];
const sign = new PIXI.Sprite(U.sign_on); sign.anchor.set(0.5, 0); sign.position.set(SX * U0, SY * U0); sign.scale.set(SH * U0 / U.sign_on.height); bgC.addChild(sign);
sign.visible = !PORT;   // the tall screen only has room for half of it beside the frame
{ let nx = 4; every(t => { if (t > nx) { const k = Math.floor(t * 9) % 3; sign.texture = k === 1 ? U.sign_off : U.sign_on; if (t > nx + 0.35) { sign.texture = U.sign_on; nx = t + 5 + Math.random() * 6; } } }); }
// [art, x, base y, height, flip, trunk base across the art]; bases sit where the painting has open ground behind the rail
const PALMS = PORT ? [['palm2', 40, 1075, 620, 1, 0.3], ['palm1', 912, 1070, 520, -1, 0.27]]
  : [['palm2', -52, 560, 560, 1, 0.3], ['palm3', 1296, 558, 390, -1, 0.435], ['palm1', 1668, 548, 470, -1, 0.27]];
const palmS = PALMS.map(([n, x, y, h, fx, ax], i) => { const s = new PIXI.Sprite(U[n]); s.anchor.set(ax, 1); s.position.set(x * U0, y * U0); const k = h * U0 / U[n].height; s.scale.set(k * fx, k); s.k = k; s.fx = fx; s.ph = i * 1.7; bgC.addChild(s); return s; });
every(t => palmS.forEach((s, i) => { const w = Math.sin(t * 0.8 + s.ph) + 0.35 * Math.sin(t * 1.9 + s.ph * 2); s.rotation = 0.014 * w; s.skew.x = 0.02 * w; }));
function flyBy() {   // a distant chopper crosses the sky behind the reels, nose first, on a level path
  if (!U.fx8) return; const s = new PIXI.Sprite(U.fx8); s.anchor.set(0.5); s.scale.set(SG.h * 0.075 / U.fx8.height); const y = SG.h * (0.07 + Math.random() * 0.05); skyC.addChild(s);
  const t0 = now(); const T = { f: t => { const u = (t - t0) / 14; s.texture = U['fx' + (8 + Math.floor(t * 16) % 4)] || s.texture; s.position.set(SG.w + 150 - u * (SG.w + 300), y - u * SG.h * 0.02); if (u >= 1) { TW.delete(T); s.destroy(); } } }; TW.add(T);
}
{ let nx = 6; every(t => { if (t > nx) { if (G.busy) { nx = t + 3; return; } flyBy(); nx = t + 18 + Math.random() * 10; } }); }

// ---------- the reel frame ----------
const OW = FG.open[2] - FG.open[0], OH = FG.open[3] - FG.open[1];
const GAP = 0.035, CS = Math.min(OW * 0.985 / (6 + 5 * GAP), OH * 0.985 / (5 + 4 * GAP)), GP = CS * GAP;
const GW = 6 * CS + 5 * GP, GH = 5 * CS + 4 * GP, GX = FG.open[0] + (OW - GW) / 2, GY = FG.open[1] + (OH - GH) / 2;
const cx = c => GX + c * (CS + GP) + CS / 2, cy = r => GY + r * (CS + GP) + CS / 2;
const frameC = new PIXI.Container(); app.stage.addChild(frameC);
const board = new PIXI.Graphics().rect(FG.open[0] - 6, FG.open[1] - 6, OW + 12, OH + 12).fill({ color: 0x1e0d33, alpha: 0.9 }); frameC.addChild(board);
const reelC = new PIXI.Container(); frameC.addChild(reelC);
const mask = new PIXI.Graphics().rect(FG.open[0], FG.open[1], OW, OH).fill(0xffffff); frameC.addChild(mask); reelC.mask = mask;
const cellC = new PIXI.Container(), liftC = new PIXI.Container(), fxC = new PIXI.Container(); reelC.addChild(cellC, liftC, fxC);
const frameS = new PIXI.Sprite(U.frame); frameC.addChild(frameS);
const lightC = new PIXI.Container(); frameC.addChild(lightC);
const topFx = new PIXI.Container(); frameC.addChild(topFx);           // the chopper and callouts: over the frame, never clipped
// the neon: bloom layers cut from the painted tubes, added over the frame. A slow breath at rest, a travelling surge when the
// heat climbs (pink and turquoise take turns, like a squad car), a bright burst on a win, and now and then a tube stutters.
const GLOW = ['glow_pink', 'glow_teal'].map(n => { const s = new PIXI.Sprite(U[n]); s.scale.set(FG.size[0] / U[n].width); s.blendMode = 'add'; lightC.addChild(s); return s; });
const LAMP = FG.lamps.map(([x, y], i) => { const s = new PIXI.Sprite(U['lamp' + i]); s.anchor.set(0.5); s.position.set(x, y); s.blendMode = 'normal'; s.visible = false; lightC.addChild(s); return s; });
const LIGHT = { flash: 0 };
{ let stut = 7, which = 0; every(t => {
  if (t > stut + 0.4) { stut = t + 6 + Math.random() * 9; which = which ^ 1; }
  GLOW.forEach((s, i) => {
    let v = 0.42 + 0.1 * Math.sin(t * 1.7 + i * 2.4);
    if (G.heat) v = 0.45 + 0.4 * Math.max(0, Math.sin(t * (2 + G.heat * 1.6) + i * Math.PI)) + G.heat * 0.03;
    if (i === which && t > stut && t < stut + 0.4) v *= Math.floor(t * 22) % 3 ? 1 : 0.15;
    if (LIGHT.flash > t) v = 0.75 + 0.25 * Math.sin(t * 24 + i * Math.PI);
    s.alpha = Math.min(1, v);
  });
  LAMP.forEach((s, i) => { s.visible = i < G.heat || LIGHT.flash > t; s.alpha = i < G.heat ? 0.6 + 0.4 * Math.max(0, Math.sin(t * 9 + i * Math.PI)) : 0.55 * Math.max(0, Math.sin(t * 12 + i * 1.3)); });
}); }

// the two dice on the crest. They rattle when a spin starts, but only ever change face to show a real dice result from the book.
const CREST = FG.dice.map(([x, y, rot], i) => { const s = new PIXI.Sprite(U['c' + (i ? 5 : 2)]); s.anchor.set(0.5); s.position.set(x, y); s.rotation = rot; const k = FG.die / Math.max(U.c1.width, U.c1.height); s.scale.set(k); lightC.addChild(s); return Object.assign(s, { k, bx: x, by: y, rot, face: i ? 5 : 2, busy: 0 }); });
every(t => CREST.forEach((s, i) => { if (s.busy) return; const u = ((t + i * 0.9) % 5.5) / 0.5; const h = u < 1 ? Math.sin(u * Math.PI) : 0; s.y = s.by - h * FG.die * 0.12; s.rotation = s.rot + h * (i ? -0.2 : 0.2); }));
function crestRattle() { sfx('dice_shake', 0.6); return Promise.all(CREST.map((s, i) => { s.busy++; return tween(0.42 * sp(), u => { s.y = s.by - Math.sin(u * Math.PI) * FG.die * 0.3; s.rotation = s.rot + Math.sin(u * Math.PI * 4) * 0.22 * (1 - u) * (i ? -1 : 1); }).then(() => { s.busy--; s.y = s.by; }); })); }
function crestRoll(d1, d2) { sfx('dice_roll', 0.9); const f = [d1, d2]; return Promise.all(CREST.map((s, i) => { s.busy++; return tween((0.75 + i * 0.12) * sp(), u => {
  const h = Math.sin(Math.min(1, u / 0.82) * Math.PI), land = u > 0.82 ? Math.sin((u - 0.82) / 0.18 * Math.PI) : 0;
  s.y = s.by - h * FG.die * 0.95; s.rotation = s.rot + (1 - outC(Math.min(1, u / 0.82))) * Math.PI * (i ? -4 : 4);
  s.texture = U['c' + (u < 0.8 ? 1 + Math.floor(u * 18 + i * 3) % 6 : f[i])]; s.scale.set(s.k * (1 + 0.18 * h + 0.14 * land), s.k * (1 + 0.18 * h - 0.14 * land));
}).then(() => { s.busy--; s.face = f[i]; s.texture = U['c' + f[i]]; s.scale.set(s.k); s.y = s.by; s.rotation = s.rot; }); })); }

// ---------- the grid ----------
const KS = CS / 320;
const GRID = [...Array(6)].map(() => Array(5).fill(null));     // GRID[c][r] = cell {L, s, dice}
function texOf(L, f = 0) { return L === 'M' ? U.M_tile : (U[`s${L}${f}`] || U[`s${L}0`]); }
function makeCell(L, c, r) {
  const s = new PIXI.Sprite(texOf(L)); s.anchor.set(0.5); s.scale.set(KS); s.position.set(cx(c), cy(r)); cellC.addChild(s);
  return { L, s, dice: null };
}
function setDice(cell, d1, d2, value) {
  cell.L = 'M'; cell.s.texture = U.M_tile; if (cell.dice) cell.dice.destroy({ children: true });
  const dc = new PIXI.Container(); const a = new PIXI.Sprite(U['d' + d1]), b = new PIXI.Sprite(U['d' + d2]);
  [a, b].forEach((s, i) => { s.anchor.set(0.5); s.scale.set(157 / s.texture.width); s.position.set(i ? 59 : -61, i ? 8 : -40); s.rotation = i ? 0.16 : -0.12; dc.addChild(s); });
  const v = TXT(104, 0xffffff, 0x2a0d3a); v.text = 'x' + value; v.position.set(77, 104); dc.addChild(v); dc.v = v; dc.faces = [a, b];
  cell.s.addChild(dc); cell.dice = dc; cell.d = { d1, d2, value };
}
function fillGrid(cols) { cellC.removeChildren().forEach(o => o.destroy({ children: true })); for (let c = 0; c < 6; c++) for (let r = 0; r < 5; r++) GRID[c][r] = makeCell(cols[c][r], c, r); }
const FILL = 'AABBCCDDeeeffggghhiii';
fillGrid([...Array(6)].map(() => [...Array(5)].map(() => FILL[Math.floor(Math.random() * FILL.length)])));

// ---------- text: Bangers, outlined (bundled OFL font, never a system font) ----------
function TXT(px, fill = 0xffffff, stroke = 0x2a0d3a) { const t = new PIXI.Text({ text: '', style: { fontFamily: 'Bangers', fontSize: px, fill, letterSpacing: px * 0.03, stroke: { color: stroke, width: Math.max(2, px / 6), join: 'round' }, dropShadow: { color: 0x14061e, alpha: 0.55, blur: 0, distance: px * 0.07, angle: Math.PI / 2 } } }); t.anchor.set(0.5); return t; }

// ---------- the gator: one painted character rigged as a body and an arm on bendable meshes ----------
// Every move is a set of joint values eased toward a target, so clips blend into each other and nothing ever snaps.
const gator = new PIXI.Container(); app.stage.addChild(gator);
const GA = { k: 1, clip: null, t0: 0, idle: 3, last: 0, blink: 2, cur: {}, last2: '' };
const RB = RIG.box, RK = RB[2] / U.g_body.width;   // painting px per texture px
function rigMesh(tex) { const m = new PIXI.MeshPlane({ texture: tex, verticesX: 36, verticesY: 30 }); m.position.set(RB[0] - RIG.mid, RB[1] - RIG.floor); m.scale.set(RK); gator.addChild(m); return { m, buf: m.geometry.getBuffer('aPosition'), base: Float32Array.from(m.geometry.getBuffer('aPosition').data) }; }
const gChair = rigMesh(U.g_chair), gBody = rigMesh(U.g_body), gArm = rigMesh(U.g_arm);
const sstep = (a, b, x) => { const u = Math.max(0, Math.min(1, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
const gau = (x, y) => Math.exp(-x * x - y * y);
function bend(part, S, arm) {   // joint values -> vertex positions (all maths in painting px)
  const d = part.buf.data, base = part.base;
  for (let i = 0; i < d.length; i += 2) {
    const px = RB[0] + base[i] * RK, py = RB[1] + base[i + 1] * RK; let x = px, y = py;
    if (arm) { const w = sstep(505, 415, py); if (w) { const a = S.armA * w, dx = x - 890, dy = y - 480, c = Math.cos(a), s = Math.sin(a); x = 890 + dx * c - dy * s + S.armX * w; y = 480 + dx * s + dy * c + S.armY * w; } }
    const g = gau((px - 560) / 210, (py - 470) / 180); x += g * S.breath * 6 * (px - 560) / 210; y -= g * S.breath * 9;
    const up = sstep(1.35, 0.7, Math.hypot((px - 520) / 390, (py - 310) / 330)); y += up * S.jolt; 
    if (!arm) {
      const h = sstep(1.45, 0.85, Math.hypot((px - 565) / 265, (py - 175) / 180));
      if (h) { const a = S.headA * h, dx = x - 470, dy = y - 360, c = Math.cos(a), s = Math.sin(a); x = 470 + dx * c - dy * s + S.headX * h; y = 360 + dx * s + dy * c + S.headY * h - S.breath * 4 * h; }
      y += gau((px - 470) / 90, (py - 350) / 60) * S.gulp * 16;
      const f = Math.min(1, 1.6 * gau((px - 1310) / 150, (py - 590) / 140)) * sstep(1110, 1210, px);
      if (f) { const a = S.foot * f, dx = x - 1180, dy = y - 690, c = Math.cos(a), s = Math.sin(a); x = 1180 + dx * c - dy * s; y = 690 + dx * s + dy * c; }
      const tl = gau((px - 690) / 170, (py - 1000) / 65); if (tl > 0.02) { const a = S.tail * tl, dx = x - 380, dy = y - 930, c = Math.cos(a), s = Math.sin(a); x = 380 + dx * c - dy * s; y = 930 + dx * s + dy * c; }
    }
    d[i] = (x - RB[0]) / RK; d[i + 1] = (y - RB[1]) / RK;
  }
  part.buf.update();
}
const env = (u, a, b) => sstep(0, a, u) * (1 - sstep(b, 1, u));   // up by a, held, back down from b
const wind = (u, a) => (u < a ? -Math.sin(u / a * Math.PI) * 0.35 : 0);   // a small move the other way first
// each clip: [seconds, (u 0..1, joints) -> face]
const CLIPS = {
  sip: [3.0, (u, S) => { if (u < 0.13) { const a = sstep(0, 0.13, u); S.armY += 40 * a; S.armX -= 22 * a; S.armA -= 0.13 * a; return ''; }
    if (u < 0.26) return 'p1'; if (u < 0.7) { S.gulp += Math.max(0, Math.sin((u - 0.26) * Math.PI * 14)); S.breath += 1.5 * Math.sin((u - 0.26) * 30); S.jolt += 7 * Math.sin((u - 0.26) * 44); return 'p2'; }
    if (u < 0.76) return 'p1'; if (u < 0.93) { S.jolt -= 10 * env((u - 0.76) / 0.17, 0.3, 0.7); return 'p4'; } return ''; }],
  toast: [1.5, (u, S) => { const a = env(u, 0.3, 0.7) + wind(u, 0.14); S.armY -= 125 * a; S.armX += 48 * a; S.armA += 0.34 * a + Math.sin(u * 22) * 0.09 * env(u, 0.3, 0.6); S.headA -= 0.1 * a; S.headY -= 16 * a; S.jolt -= 12 * a; S.foot += 0.12 * Math.sin(u * 20) * a; return ''; }],
  look: [1.6, (u, S) => { const a = env(u, 0.22, 0.72) + wind(u, 0.14); S.headA -= 0.27 * a; S.headX += 62 * a; S.headY -= 62 * a; S.armY -= 55 * a; S.armX += 20 * a; S.foot += 0.2 * a; S.tail += 0.16 * a; S.jolt -= 18 * a; return u < 0.1 ? 'blink' : ''; }],
  nod: [1.3, (u, S) => { const w = Math.sin(u * Math.PI * 4) * (1 - 0.5 * u); S.headY += 62 * w; S.headA += 0.2 * w; S.armY += 40 * w; S.jolt += 14 * w; S.foot += 0.2 * w; return ''; }],
  foot: [1.7, (u, S) => { const a = env(u, 0.15, 0.8); S.foot += Math.sin(u * Math.PI * 8) * 0.62 * a; S.headA += 0.13 * Math.sin(u * Math.PI * 4) * a; S.headY += 22 * Math.abs(Math.sin(u * Math.PI * 4)) * a; S.armY -= 60 * Math.abs(Math.sin(u * Math.PI * 4)) * a; S.jolt -= 12 * Math.abs(Math.sin(u * Math.PI * 8)) * a; return ''; }],
  tail: [1.7, (u, S) => { const a = env(u, 0.3, 0.7); S.tail += Math.sin(u * Math.PI * 5) * 0.55 * env(u, 0.15, 0.8); S.headA += 0.22 * a; S.headX -= 34 * a; S.headY += 34 * a; S.armY -= 40 * a; S.foot -= 0.2 * a; return ''; }],
  laugh: [1.8, (u, S) => { const a = env(u, 0.14, 0.82), hop = Math.abs(Math.sin(u * Math.PI * 7)) * a; S.jolt -= 20 * hop; S.breath += 1.6 * hop; S.foot += 0.16 * Math.sin(u * 30) * a; return u > 0.1 && u < 0.88 ? 'p3' : ''; }],
  cheer: [2.4, (u, S) => { const a = env(u, 0.16, 0.82), hop = Math.abs(Math.sin(u * Math.PI * 9)) * a; S.jolt -= 30 * hop; S.breath += 2 * hop; S.foot += 0.22 * Math.sin(u * 34) * a; S.tail += 0.14 * Math.sin(u * 24) * a; if (u < 0.08) S.armY -= 90 * sstep(0, 0.08, u); return u >= 0.08 && u < 0.84 ? 'p3' : u >= 0.84 && u < 0.96 ? 'p4' : ''; }],
};
function gDo(n) { GA.clip = CLIPS[n]; GA.t0 = null; GA.last2 = n; }
const SPIN_ACT = ['sip', 'sip', 'toast', 'look', 'nod', 'foot', 'laugh'];
function gSpin() { const c = SPIN_ACT.filter(n => n !== GA.last2); gDo(c[Math.floor(Math.random() * c.length)]); }
every(t => {
  const dt = Math.min(0.1, Math.max(0, t - GA.last)); GA.last = t;
  const S = { breath: Math.sin(t * 2.1), headA: 0.017 * Math.sin(t * 0.9), headX: 0, headY: 3 * Math.sin(t * 2.1 - 0.7), armA: 0.012 * Math.sin(t * 1.4), armX: 0, armY: 5 * Math.sin(t * 2.1 + 1), jolt: 0, gulp: 0, foot: 0.035 * Math.sin(t * 2.6), tail: 0.035 * Math.sin(t * 1.3) };
  let face = '';
  if (GA.clip) { if (GA.t0 === null) GA.t0 = t; const u = (t - GA.t0) / (GA.clip[0] * (G.turbo ? 0.75 : 1)); if (u >= 1) { GA.clip = null; GA.idle = t + 2.5 + Math.random() * 3; } else face = GA.clip[1](u, S); }
  else if (t > GA.idle) { gDo(['sip', 'sip', 'foot', 'tail', 'look'][Math.floor(Math.random() * 5)]); }
  if (t > GA.blink) { if (!face) face = 'blink'; if (t > GA.blink + 0.13) GA.blink = t + 2.5 + Math.random() * 3; }
  const k = 1 - Math.exp(-dt * 16); for (const n in S) GA.cur[n] = n in GA.cur ? GA.cur[n] + (S[n] - GA.cur[n]) * k : S[n];
  const posed = face[0] === 'p'; if (posed) for (const n of ['headA', 'headX', 'headY', 'armA', 'armX', 'armY']) GA.cur[n] = 0;
  const tex = posed ? U['g_pose' + face[1]] : face === 'laugh' ? U.g_body_laugh : face === 'blink' ? U.g_body_blink : U.g_body; if (gBody.m.texture !== tex) gBody.m.texture = tex;
  gArm.m.visible = !posed;
  bend(gBody, GA.cur, false); bend(gArm, GA.cur, true);
  gator.scale.set(GA.k);
});

// ---------- the bar: floating painted controls, the standard slot layout ----------
const LOGO = new PIXI.Sprite(U.ui_logo); LOGO.anchor.set(0.5); app.stage.addChild(LOGO);
const barC = new PIXI.Container(); app.stage.addChild(barC);
const calloutC = new PIXI.Container(); app.stage.addChildAt(calloutC, app.stage.getChildIndex(barC));   // under the bar: callouts never cover the HUD
const BTN = {}, LBL = {};
function button(name, tex, x, y, w, onTap) {
  const s = new PIXI.Sprite(U['ui_' + tex]); s.anchor.set(0.5); s.position.set(x, y); const k = w / s.texture.width; s.scale.set(k); s.k = k; barC.addChild(s);
  if (onTap) {
    s.eventMode = 'static'; s.cursor = 'pointer';
    s.on('pointerdown', () => { if (s.dis) return; s.scale.set(k * 0.92); s.tint = 0xdddddd; if (name === 'spin') s.texture = U.ui_spin_down; });
    const up = () => { s.scale.set(k); s.tint = s.dis ? 0x808080 : 0xffffff; };
    s.on('pointerup', () => { up(); if (!s.dis) { sfx('click', 0.5); onTap(); } }); s.on('pointerupoutside', up);
  }
  BTN[name] = s; return s;
}
function pill(name, tex, x, y, w, h) {   // never stretched: the plate's two ends at true scale, joined to the width needed
  const t = U['ui_' + tex], k = h / t.height, half = Math.min(t.width / 2, w / k / 2), c = new PIXI.Container();
  for (const [sx, dx] of [[0, 0], [t.width - half, half]]) { const s = new PIXI.Sprite(new PIXI.Texture({ source: t.source, frame: new PIXI.Rectangle(sx, 0, half, t.height) })); s.x = dx; c.addChild(s); }
  c.scale.set(k); c.position.set(x - half * k, y - h / 2); barC.addChild(c); BTN[name] = c; return c;
}
function label(key, s, x, y, px, fill = 0xffffff) { const t = TXT(px, fill); t.text = s; t.position.set(x, y); barC.addChild(t); LBL[key] = t; return t; }
const LAB = 0xd9c4ff;
const tapBet = d => () => { if (G.busy || G.auto) return; G.betI = Math.max(0, Math.min(BETS.length - 1, G.betI + d)); SS.set('md_bet', G.betI); updBar(); };
function toggleTurbo() { G.turbo = !G.turbo; SS.set('md_turbo', G.turbo ? 1 : 0); updBar(); }
function toggleAuto() { if (G.auto > 0) { G.auto = 0; updBar(); return; } if (JUR.disabledAutoplay || INFO.isOpen()) return; INFO.autoAsk(10, bet() * MODES[MODE].cost, () => { G.auto = 10; updBar(); if (!G.busy) spin(); }); }
function openMenu() { if (!G.busy && !G.auto) INFO.menu(); }
function spinTap() { if (G.auto > 0) { G.auto = 0; updBar(); return; } if (G.busy) { G.skip = true; return; } spin(); }
function buy(m) { if (G.busy || G.auto) return; const prev = MODE; MODE = m; spin(); MODE = prev; updBar(); }
function toggleMode() { if (G.busy) return; MODE = MODE === 'BASE' ? 'HOT_STREAK' : 'BASE'; SS.set('md_mode', MODE); books(MODE); updBar(); callout(MODE === 'BASE' ? 'HOT STREAK OFF' : 'HOT STREAK ON', 'every spin win x2  |  2x bet', 1.4); }
function setSound(fxOn, muOn) { SND.fx = fxOn; SND.mu = muOn; SS.set('md_fx', fxOn ? 1 : 0); SS.set('md_mu', muOn ? 1 : 0); sndGains(); updBar(); }
function toggleSound() { const on = !(SND.fx || SND.mu); setSound(on, on); }
addEventListener('keydown', e => { if (e.code !== 'Space') return; e.preventDefault(); if (e.repeat || JUR.disabledSpacebar || REPLAY || INFO.isOpen() || BONUS.isOpen()) return; spinTap(); });
let LAY = 'L';
let HUDOFF = false;   // a bonus scene keeps only the balance, bet, win and sound
function hud(on) { HUDOFF = !on; for (const n of ['spin', 'turbo', 'auto', 'ped', 'bonus', 'menu', 'minus', 'plus']) if (BTN[n]) BTN[n].visible = on; for (const n of ['turboL', 'autoL', 'bonusL', 'spinN']) if (LBL[n]) LBL[n].visible = on && (n !== 'spinN' || G.auto > 0); LOGO.visible = on && LAY !== 'C'; if (on) buildBar(); }
function buildBar() {
  barC.removeChildren().forEach(o => o.destroy());
  const plateRow = (y, xs, ws, h, lp, vp) => {   // [balance, bet, win]
    pill('balP', 'bar_plate', xs[0], y, ws[0], h); label('balL', 'BALANCE', xs[0], y - h * 0.17, lp, LAB); label('bal', '', xs[0], y + h * 0.11, vp);
    pill('betP', 'bar_plate', xs[1], y, ws[1], h); label('betL', 'BET', xs[1], y - h * 0.17, lp, LAB); label('bet', '', xs[1], y + h * 0.11, vp);
    button('minus', 'minus', xs[1] - ws[1] / 2 - h * 0.42, y, h * 0.78, tapBet(-1)); button('plus', 'plus', xs[1] + ws[1] / 2 + h * 0.42, y, h * 0.78, tapBet(1));
    pill('winP', 'bar_plate', xs[2], y, ws[2], h); label('winL', 'WIN', xs[2], y - h * 0.17, lp, LAB); label('win', '', xs[2], y + h * 0.11, vp * 1.1);
  };
  const ctl = (x, y, ss, tw, gapx, lp, dy = 0.45) => {
    button('spin', 'spin', x, y, ss, spinTap); label('spinN', '', x, y, ss * 0.3); LBL.spinN.visible = false;
    button('turbo', 'turbo', x - gapx, y + ss * dy, tw, toggleTurbo); label('turboL', 'TURBO', x - gapx, y + ss * dy + tw * 0.66, lp);
    button('auto', 'auto', x + gapx, y + ss * dy, tw, toggleAuto); label('autoL', 'AUTO', x + gapx, y + ss * dy + tw * 0.66, lp);
  };
  const bonus = (x, y, w, lp) => { button('ped', 'pedestal', x, y + w * 0.28, w * 0.9); button('bonus', 'bonus_dice', x, y + w * 0.02, w * 0.72, () => BONUS.menu()); label('bonusL', 'BONUS MENU', x, y + w * 0.5, lp, 0xffe066); };
  if (LAY === 'L') {
    plateRow(848, [500, 800, 1115], [250, 190, 270], 98, 21, 39);
    ctl(1420, 500, 220, 92, 100, 22); bonus(1420, 262, 150, 22);
    button('menu', 'menu', 1500, 840, 56, openMenu); button('sound', 'sound', 1565, 840, 56, toggleSound);
  } else if (LAY === 'C') {
    plateRow(416, [96, 300, 508], [176, 130, 180], 66, 14, 25);
    ctl(694, 232, 128, 58, 66, 14); bonus(694, 96, 100, 14);
    button('menu', 'menu', 724, 410, 38, openMenu); button('sound', 'sound', 770, 410, 38, toggleSound);
  } else {
    plateRow(1528, [145, 450, 760], [260, 180, 260], 114, 26, 46);
    ctl(450, 1310, 220, 100, 235, 27, 0.12); bonus(760, 1130, 190, 27);
    button('menu', 'menu', 770, 50, 70, openMenu); button('sound', 'sound', 850, 50, 70, toggleSound);
  }
  if (JUR.disabledBuyFeature) { for (const n of ['ped', 'bonus']) BTN[n].visible = false; LBL.bonusL.visible = false; }
  if (HUDOFF) hud(false);
  if (REPLAY) { for (const n of ['balP', 'betP', 'winP', 'minus', 'plus', 'spin', 'turbo', 'auto', 'ped', 'bonus']) if (BTN[n]) BTN[n].visible = n === 'winP'; for (const n of ['balL', 'bal', 'betL', 'bet', 'turboL', 'autoL', 'bonusL', 'spinN']) if (LBL[n]) LBL[n].visible = false; }
  if (JUR.disabledTurbo) { BTN.turbo.visible = false; LBL.turboL.visible = false; }
  if (JUR.disabledAutoplay) { BTN.auto.visible = false; LBL.autoL.visible = false; }
  updBar();
}
function fitText(t, maxW) { t.scale.set(1); if (t.width > maxW) t.scale.set(maxW / t.width); }
function updBar() {
  if (!LBL.bal) return; const cost = MODES[MODE].cost;
  LBL.bal.text = money(G.bal); LBL.bet.text = money(bet() * cost); LBL.win.text = money(G.shownWin, countT ? countT.v : G.shownWin);
  fitText(LBL.bal, BTN.balP.width * 0.63); fitText(LBL.bet, BTN.betP.width * 0.62); fitText(LBL.win, BTN.winP.width * 0.66);
  BTN.turbo.tint = G.turbo ? 0xfff2a0 : 0xffffff; LBL.turboL.style.fill = G.turbo ? 0xffe066 : 0xffffff;
  LBL.spinN.visible = G.auto > 0; LBL.spinN.text = String(G.auto);
  LBL.bonusL.text = MODE === 'HOT_STREAK' ? 'HOT STREAK: ON' : 'BONUS MENU'; LBL.bonusL.style.fill = MODE === 'HOT_STREAK' ? 0xff7ad0 : 0xffe066;
  BTN.sound.alpha = SND.fx || SND.mu ? 1 : 0.45;
  for (const n of ['minus', 'plus', 'bonus']) { const s = BTN[n]; s.dis = G.busy || G.auto > 0; s.tint = s.dis ? 0x808080 : 0xffffff; }
}

// ---------- layout: landscape 1600x900, short landscape 800x450, portrait 900x1600 (stage units) ----------
function layout() {
  const W = app.screen.width, H = app.screen.height;
  LAY = PORT ? 'P' : H < 520 && W / H > 1.4 ? 'C' : 'L';
  const [DW, DH] = LAY === 'L' ? [1600, 900] : LAY === 'C' ? [800, 450] : [900, 1600];
  const k = Math.min(W / DW, H / DH), ox = (W - DW * k) / 2, oy = (H - DH * k) / 2;
  const at = (o, x, y, s) => { o.position.set(ox + x * k, oy + y * k); o.scale.set(s * k); };
  // background: cover, held so the motel sign and the sea stay in view
  const kb = Math.max(W / SG.w, H / SG.h); bgC.scale.set(kb);
  bgC.position.set((W - SG.w * kb) / 2, (H - SG.h * kb) * 0.4);
  if (LAY === 'L') { at(frameC, 800 - FG.size[0] * 0.3 / 2, 4, 0.3); at(LOGO, 1420, 92, 330 / U.ui_logo.width); GA.k = 380 / RB[2] * k; gator.position.set(ox + 195 * k, oy + 868 * k); }
  else if (LAY === 'C') { at(frameC, 300 - FG.size[0] * 0.139 / 2, 2, 0.139); at(LOGO, 694, 36, 0.001); LOGO.visible = false; GA.k = 120 / RB[2] * k; gator.position.set(ox + 58 * k, oy + 378 * k); }
  else { at(frameC, 0, 128, 900 / FG.size[0]); at(LOGO, 450, 68, 430 / U.ui_logo.width); GA.k = 355 / RB[2] * k; gator.position.set(ox + 196 * k, oy + 1236 * k); }
  if (LAY !== 'C') LOGO.visible = true;
  barC.scale.set(k); barC.position.set(ox, oy); calloutC.scale.set(k); calloutC.position.set(ox, oy); calloutC.DW = DW; calloutC.DH = DH;
  buildBar();
}
layout(); addEventListener('resize', () => setTimeout(layout, 60));

// ---------- callouts (heat steps, multipliers): painted-style lettering in the grid's space ----------
function callout(a, b, d = 1.1) {
  const c = new PIXI.Container(); c.position.set(LAY === 'C' ? 300 : calloutC.DW / 2, LAY === 'P' ? 330 : LAY === 'C' ? 44 : 92); calloutC.addChild(c);
  const big = LAY === 'C' ? 34 : LAY === 'P' ? 74 : 64; const art = U['ui_heat' + HEATW.findIndex(w => w && a.endsWith(w))];
  if (art) { const h = new PIXI.Sprite(art); h.anchor.set(0.5, 0.6); h.scale.set(Math.min(big * 8.5 / art.width, big * 1.9 / art.height)); c.addChild(h); }
  else { const t1 = TXT(big, 0xffe066); t1.text = a; c.addChild(t1); }
  if (b) { const t2 = TXT(big * 0.5, 0xffffff); t2.text = b; t2.y = big * 0.68; c.addChild(t2); }
  const t0 = now(), D = d * sp(); const T = { f: t => { const u = (t - t0) / D; c.scale.set(u < 0.15 ? outBack(u / 0.15) : 1); c.alpha = u > 0.8 ? 1 - (u - 0.8) / 0.2 : 1; c.y -= 0.15; if (u >= 1) { TW.delete(T); c.destroy({ children: true }); } } }; TW.add(T);
}
function amountTag(cells, v) {   // the win amount over the winners, on the reels
  let x = 0, y = 0; cells.forEach(([c, r]) => { x += cx(c); y += cy(r); }); x /= cells.length; y /= cells.length;
  const t = TXT(CS * 0.68, 0xffe066); t.text = money(v); t.position.set(x, y); topFx.addChild(t);
  const t0 = now(); const T = { f: tt => { const u = (tt - t0) / (1.1 * sp()); t.scale.set(u < 0.18 ? outBack(u / 0.18) : 1); t.y = y - u * CS * 0.25; t.alpha = u > 0.75 ? 1 - (u - 0.75) / 0.25 : 1; if (u >= 1) { TW.delete(T); t.destroy(); } } }; TW.add(T);
}
function burst(x, y, sc = 1) {   // the painted burst (16 frames); each cell's one is turned, sized and started a little differently
  const s = new PIXI.Sprite(U.bst0); s.anchor.set(0.5); s.position.set(x, y); s.rotation = Math.random() * 6.283; s.scale.set(CS * 1.9 * sc * (0.85 + Math.random() * 0.3) / U.bst0.width); fxC.addChild(s);
  return tween((0.5 + Math.random() * 0.1) * sp(), u => { s.texture = U['bst' + Math.min(15, Math.floor(u * 16))]; s.alpha = u > 0.9 ? (1 - u) / 0.1 : 1; }).then(() => s.destroy());
}

// ---------- the spin ----------
async function dropIn(cols) {      // the old grid falls out column by column, the new one drops in with a landing squash
  const old = GRID.map(col => col.slice());
  sfx('reelspin', 0.3);
  await Promise.all(old.map((col, c) => wait(c * 0.06).then(async () => {
    await tween(0.16 * sp(), u => col.forEach((cell, r) => { cell.s.y = cy(r) + inQ(u) * (GH + CS); }));
    col.forEach(cell => cell.s.destroy({ children: true }));
    for (let r = 0; r < 5; r++) { GRID[c][r] = makeCell(cols[c][r], c, r); GRID[c][r].s.y = cy(r) - GH - CS; }
    await land(GRID[c].map((cell, r) => [cell, cy(r) - GH - CS, cy(r)]), 0.26, c);
  })));
}
function land(list, d, c = 0) {   // [cell, fromY, toY]: falls under gravity, then squashes on landing
  return tween(d * sp(), u => list.forEach(([cell, a, b]) => { cell.s.y = a + (b - a) * inQ(u); })).then(() => {
    sfx('reelstop' + (1 + (c % 5)), 0.55);
    return tween(0.12 * sp(), u => list.forEach(([cell]) => { const q = Math.sin(u * Math.PI); cell.s.scale.set(KS * (1 + 0.08 * q), KS * (1 - 0.1 * q)); }));
  });
}
async function showWin(e, b) {
  const cells = e.cells.map(([c, r]) => GRID[c][r]); const set = new Set(cells);
  GRID.flat().forEach(cell => { if (!set.has(cell)) cell.s.tint = 0x77708a; });
  cells.forEach(cell => { liftC.addChild(cell.s); });
  sfx(e.tumbleWin >= 20 ? 'win_nice' : 'win_line', 0.8); LIGHT.flash = now() + 0.9 * sp(); gDo('toast');
  amountTag(e.cells, e.tumbleWin / 10 * b);
  const L = cells[0].L;
  await tween(0.78 * sp(), (u, raw) => {
    const f = Math.min(11, 1 + Math.floor(raw * 11)); const lift = raw < 0.15 ? outBack(raw / 0.15) : raw > 0.88 ? 1 - (raw - 0.88) / 0.12 * 0.5 : 1;
    cells.forEach(cell => { cell.s.texture = texOf(cell.L, f); cell.s.scale.set(KS * (1 + 0.1 * lift)); });
  });
  countTo(e.spinWin / 10 * b, 0.4);
  await Promise.all(cells.map(cell => { const p = burst(cell.s.x, cell.s.y); cell.s.destroy({ children: true }); cell.gone = true; return p; }));
  GRID.flat().forEach(cell => { if (!cell.gone) cell.s.tint = 0xffffff; });
  for (const [c, r] of e.cells) GRID[c][r] = null;
}
async function fall(e) {
  const jobs = [];
  for (let c = 0; c < 6; c++) {
    const surv = GRID[c].filter(x => x && !x.gone), add = [...(e.fill[c] || '')];
    if (!add.length) continue;
    const col = [...add.map((L, i) => { const cell = makeCell(L, c, i); cell.s.y = cy(i - add.length) - CS * 0.3; return cell; }), ...surv];
    const list = col.map((cell, r) => [cell, cell.s.y, cy(r)]);
    GRID[c] = col; jobs.push(wait(c * 0.035).then(() => land(list, 0.26, c)));
  }
  await Promise.all(jobs);
}
const HEATW = ['', 'PATROL CAR!', 'CHOPPER SPOTLIGHT!', 'ROADBLOCK!', 'DICE RE-ROLL!', 'THE GETAWAY!'];
const HEATS = ['', 'blasts a row: new loot drops in', 'drops a dice multiplier', 'loot turns premium', 'every dice pair rolls again', ''];
async function heatStep(n) {
  G.heat = n; sfx('trigger', 0.5); if (n >= 3) sfx('siren', 0.6); LAMP[n - 1] && (LAMP[n - 1].visible = true);
  if (n < 5) callout('HEAT ' + n + ': ' + HEATW[n], HEATS[n], 1.0); else callout(HEATW[5], 'heat 5', 1.2);
  gDo(n >= 3 ? 'cheer' : 'look');
  await wait(0.45);
}
async function patrol(e) {      // a patrol car drives along the row; the lows it passes leave
  sfx('siren', 0.8); sfx('car', 0.9);
  const s = new PIXI.Sprite(U.fx4 || U.L4); s.anchor.set(0.5); const k = CS * 1.05 / (U.fx4 ? U.fx4.height : 100); s.scale.set(k); const y = cy(e.row); liftC.addChild(s);
  const x0 = GX + GW + CS * 1.2, x1 = GX - CS * 1.4; const todo = e.cells.map(([c, r]) => GRID[c][r]); sfx('anticip', 0.5);
  await tween(1.0 * sp(), u => {
    s.texture = U['fx' + (4 + Math.floor(now() * 12) % 4)] || s.texture; s.position.set(x0 + (x1 - x0) * u, y + 4 * Math.sin(u * 40));
    for (const cell of todo) if (!cell.gone && s.x < cell.s.x + CS * 0.2) { cell.gone = true; burst(cell.s.x, cell.s.y); cell.s.destroy({ children: true }); sfx('drop', 0.5); }
  });
  s.destroy(); for (const [c, r] of e.cells) GRID[c][r] = null;
}
async function chopper(e) {     // the chopper swoops in, its beam marks the cell, the dice drop and roll to the book's faces
  loop('chopper', true, 0.8);
  const [c, r] = e.cell, tx = cx(c), ty = cy(r);
  const s = new PIXI.Sprite(U.fx8 || U.L4); s.anchor.set(0.5); const k = CS * 2.2 / (U.fx8 ? U.fx8.width : 100); s.scale.set(k); topFx.addChild(s);
  const hx = tx + CS * 1.7, hy = ty - CS * 1.9, sx = FG.size[0] + CS * 2, sy = -CS * 2;
  sfx('anticip', 0.6);
  await tween(0.6 * sp(), u => { s.texture = U['fx' + (8 + Math.floor(now() * 14) % 4)] || s.texture; const v = outC(u); s.position.set(sx + (hx - sx) * v, sy + (hy - sy) * v); });
  // searchlight from the nose to the marked cell, swinging slightly while it hovers
  const beam = new PIXI.Sprite(U.beam); beam.anchor.set(0.5, 0); beam.blendMode = 'add'; topFx.addChildAt(beam, topFx.getChildIndex(s));
  const aim = () => { const nx = s.x - s.width * 0.3, ny = s.y + s.height * 0.3, d = Math.hypot(tx - nx, ty - ny); beam.position.set(nx, ny); beam.rotation = Math.atan2(nx - tx, ty - ny) + 0.05 * Math.sin(now() * 7); beam.scale.set(CS * 1.5 / 320, d * 1.25 / 420); };
  aim();
  const cell = GRID[c][r]; burst(tx, ty, 0.9);
  cell.s.texture = U.M_tile; if (cell.dice) { cell.dice.destroy({ children: true }); cell.dice = null; }
  const roll = new PIXI.Sprite(U.roll0 || U.d1); roll.anchor.set(0.5); roll.scale.set(KS * 0.95 * 320 / (U.roll0 ? U.roll0.width : 320)); roll.position.set(tx, ty); liftC.addChild(roll);
  crestRoll(e.d1, e.d2);
  await tween(0.6 * sp(), u => { s.texture = U['fx' + (8 + Math.floor(now() * 14) % 4)] || s.texture; s.y = hy + 6 * Math.sin(now() * 9); aim(); if (U.roll0) roll.texture = U['roll' + Math.min(7, Math.floor(u * 8))]; roll.rotation = (1 - u) * 2; });
  tween(0.2 * sp(), u => { beam.alpha = 1 - u; }).then(() => beam.destroy());
  roll.destroy(); setDice(cell, e.d1, e.d2, e.value); popScale(cell.s); sfx('win_line', 0.6, 1.3);
  tween(0.6 * sp(), u => { s.texture = U['fx' + (8 + Math.floor(now() * 14) % 4)] || s.texture; s.position.set(hx - u * CS * 6, hy - inQ(u) * CS * 4); }).then(() => { s.destroy(); loop('chopper', false); });
  await wait(0.3);
}
function popScale(s, a = 0.22) { return tween(0.3 * sp(), u => s.scale.set(KS * (1 + a * Math.sin(u * Math.PI)))).then(() => s.scale.set(KS)); }
async function roadblock(e) {
  if (BONUS.B.roadblock) { const rb = new PIXI.Sprite(BONUS.B.roadblock); rb.anchor.set(0.5); const k = GW * 0.96 / rb.texture.width; rb.scale.set(k); topFx.addChild(rb); const y = GY + GH * 0.62; sfx('siren', 0.7);
    await tween(0.35 * sp(), u => { rb.position.set(GX + GW / 2, y - (1 - outBack(u)) * GH); }); await wait(0.35); tween(0.3 * sp(), u => { rb.alpha = 1 - u; rb.y = y + u * CS; }).then(() => rb.destroy()); }
  for (const [c, r] of e.cells) { const cell = GRID[c][r]; burst(cell.s.x, cell.s.y, 0.7); cell.L = e.to; cell.s.texture = texOf(e.to); popScale(cell.s, 0.3); await wait(0.06); }
  sfx('win_line', 0.6, 0.8); await wait(0.35);
}
async function reroll(e) {
  for (const R of e.rolls) {
    const [c, r] = R.cell, cell = GRID[c][r]; if (!cell || !cell.dice) continue;
    if (R.kept) crestRoll(R.d1, R.d2); else crestRattle();
    const fs = cell.dice.faces; await tween(0.45 * sp(), u => { fs.forEach((f, i) => { f.texture = U['d' + (1 + Math.floor((now() * 20 + i * 3)) % 6)]; f.rotation = Math.sin(u * 12 + i) * 0.4; }); });
    if (R.kept) setDice(cell, R.d1, R.d2, R.value); else setDice(cell, cell.d.d1, cell.d.d2, cell.d.value);
    popScale(cell.s, R.kept ? 0.3 : 0.1); if (R.kept) sfx('win_line', 0.6, 1.4);
  }
  await wait(0.3);
}
function countTo(v, d) { const a = G.shownWin, t0 = now(); countT = { a, v, t0, d: d * sp() }; }
every(t => { if (!countT) return; const u = Math.min(1, (t - countT.t0) / countT.d); G.shownWin = countT.a + (countT.v - countT.a) * outC(u); updBar(); if (u >= 1) countT = null; });
async function multiplier(e, b) {
  const dc = GRID.flat().filter(x => x && x.dice); dc.forEach(cell => popScale(cell.s, 0.35)); crestRattle();
  callout('x' + e.x, e.dice.length > 1 ? 'dice ' + e.dice.join(' + ') : 'dice multiplier', 1.3); sfx('win_big', 0.7); LIGHT.flash = now() + 1.2;
  await wait(0.5); countTo(e.after / 10 * b, 0.8); await wait(0.9);
}
const TIERS = [[50, 'title3', 1], [25, 'title2', 0.9], [10, 'title1', 0.82]];   // painted titles; the bigger the tier, the bigger the title
async function bigWin(x, total) {
  const T_ = TIERS.find(([m]) => x >= m); if (!T_) return;
  const c = new PIXI.Container(); c.position.set(calloutC.DW / 2, calloutC.DH * (LAY === 'P' ? 0.33 : 0.4)); calloutC.addChild(c);
  const big = LAY === 'C' ? 50 : 104; const t1 = new PIXI.Sprite(U['ui_' + T_[1]]); t1.anchor.set(0.5, 1); t1.scale.set(Math.min(big * 7.4 * T_[2] / t1.texture.width, big * 4 / t1.texture.height)); t1.y = big * 0.45; c.addChild(t1);
  const t2 = TXT(big * 0.95, 0xffe066); t2.y = big * 1.05; c.addChild(t2);
  sfx(x >= 50 ? 'win_mega' : 'win_big', 0.9); LIGHT.flash = now() + 2.5; gDo('cheer');
  const d = 2.2 * sp(), t0 = now(); loop('rollup', true, 0.5);
  await tween(d, (u, raw) => { c.scale.set(raw < 0.12 ? outBack(raw / 0.12) : 1 + 0.02 * Math.sin(raw * 30)); t2.text = money(total * Math.min(1, raw / 0.85)); });
  loop('rollup', false); sfx('total', 0.8); await wait(0.8);
  await tween(0.25, u => { c.alpha = 1 - u; }); c.destroy({ children: true });
}
async function bonusStart(e) {   // in a spin the trigger is called out on the reels before the scene opens
  if (e.via === 'mode') return;
  callout(e.kind === 'CHOP' ? 'PARTS RUN!' : e.kind === 'GETAWAY' ? 'THE GETAWAY!' : 'BEAT THE RAID!', '', 1.6);
  sfx('trigger', 0.9); sfx('siren', 0.6); LIGHT.flash = now() + 1.6; gDo('cheer'); await wait(1.5);
}
async function spin(given) {
  if (G.busy || (!given && INFO.isOpen())) return; const m = given ? given.mode : MODE, cost = MODES[m].cost, b = given ? given.b : bet();
  if (!given && !NET) await books(m);
  if (!given && G.bal < b * cost - 1e-9) { callout('NOT ENOUGH BALANCE', '', 1.2); G.auto = 0; updBar(); return; }
  G.busy = true; G.skip = false; G.shownWin = 0; G.heat = 0; updBar(); const t0 = performance.now();
  let book, open = false;
  if (given) { book = given.book; open = !!given.open; }
  else if (NET) {
    try { const r = await rgsCall('/wallet/play', { amount: Math.round(b * API), mode: m }); book = { payoutMultiplier: r.round.payoutMultiplier, events: r.round.state || [] }; open = !!r.round.active; if (r.balance) G.bal = r.balance.amount / API; }
    catch (e) { G.busy = false; G.auto = 0; updBar(); callout(netWord(e), '', 1.4); return; }
  } else { book = pickBook(m); G.bal -= b * cost; }
  updBar(); if (!given) SS.set('md_bal', G.bal.toFixed(2));
  gSpin(); crestRattle();
  const evs = book.events; let inBonus = false;
  for (const e of evs) {
    if (inBonus && e.type !== 'end') continue;
    switch (e.type) {
      case 'reveal': await dropIn(e.grid.map(s => [...s])); break;
      case 'win': await showWin(e, b); break;
      case 'fall': await fall(e); break;
      case 'heat': await heatStep(e.heat); break;
      case 'patrol': await patrol(e); break;
      case 'dice': await chopper(e); break;
      case 'roadblock': await roadblock(e); break;
      case 'reroll': await reroll(e); break;
      case 'multiplier': await multiplier(e, b); break;
      case 'winsX': callout('HOT STREAK x' + e.x, '', 1.0); countTo(e.after / 10 * b, 0.6); await wait(0.8); break;
      case 'bonus': await bonusStart(e); await BONUS.run(e.kind, evs.slice(evs.indexOf(e) + 1), b, m); G.shownWin = countT ? countT.v : G.shownWin; inBonus = true; break;
      case 'end': {
        const total = e.win / 10 * b; if (Math.abs(total - G.shownWin) > 1e-9) countTo(total, 0.6);
        await wait(0.6); if (total / b >= 10 && !inBonus) await bigWin(total / b, total); G.shownWin = total; countT = null; updBar();
        const left = (JUR.minimumRoundDuration || 0) - (performance.now() - t0); if (left > 0 && !CAP) await new Promise(r => setTimeout(r, left));
        if (given && !given.open) { /* a replay moves no balance */ } else if (NET) { if (open) await endRound(); } else G.bal += total;
        break;
      }
    }
  }
  await wait(0.15); G.heat = 0; G.busy = false; if (REPLAY) { updBar(); await wait(0.6); INFO.replay(REP, true, runReplay); return; }
  SS.set('md_bal', G.bal.toFixed(2)); updBar();
  if (G.auto > 0) { G.auto--; updBar(); if (!G.auto) return; await wait(0.3); if (G.auto > 0) spin(); }
}
async function endRound() {
  for (let i = 0; ; i++) {
    try { const r = await rgsCall('/wallet/end-round', {}); if (r.balance) G.bal = r.balance.amount / API; return; }
    catch (e) { if (e && (e.code === 'NETWORK' || /^HTTP_5/.test(e.code))) { await new Promise(r => setTimeout(r, Math.min(10000, 2000 + 1000 * i))); continue; } callout(netWord(e), '', 1.4); return; }
  }
}

const BONUS = makeBonus({ PIXI, app, U, TXT, money, tween, wait, sfx, loop, now, every, outC, outBack, inQ, G, barC, PORT, sp, bet, MODES, mode: () => MODE, lay: () => LAY, countTo, toggleMode, buy, hud });
const INFO = makeInfo({ PIXI, app, U, TXT, B: BONUS.B, load: BONUS.load, box: BONUS.box, money, sfx, MODES, JUR, G, BETS, pay: DES.pay, payScale: DES.spin.BASE.payScale, social: () => SOCIAL, lay: () => LAY, snd: SND, setSound, toggleTurbo });
const asBook = r => ({ id: r.betID || r.id || 0, payoutMultiplier: Math.round((r.payoutMultiplier || 0) * 100), events: r.state || [] });
const REP = { mode: 'BASE', bet: 1, cm: 1, pm: 0, book: null };
if (REPLAY) { const R = REPB || {}, q = (QS0.get('mode') || '').toUpperCase(), r = (R.mode || '').toUpperCase(), a = +(QS0.get('amount') || 0);
  REP.mode = MODES[r] ? r : MODES[q] ? q : 'BASE'; REP.bet = a > 0 ? a / API : 1; REP.cm = R.costMultiplier || MODES[REP.mode].cost; REP.book = asBook(R); REP.pm = R.payoutMultiplier != null ? +R.payoutMultiplier : 0; MODE = REP.mode; G.bal = 0; }
function runReplay() { MODE = REP.mode; const i = BETS.findIndex(v => Math.abs(v - REP.bet) < 1e-9); if (i >= 0) G.betI = i; spin({ mode: REP.mode, b: REP.bet, book: REP.book, open: false }); }
// Engine keeps a round left unfinished (the player closed the game mid-round): say so, play it, then close it
async function resumeOpen(r) {
  const m = MODES[r.mode] ? r.mode : 'BASE', b = (r.amount || API) / API; let i = 0; BETS.forEach((v, j) => { if (Math.abs(v - b) < Math.abs(BETS[i] - b)) i = j; }); G.betI = i; updBar();
  await INFO.notice('ROUND UNFINISHED', `YOU LEFT A ROUND PART WAY THROUGH. PRESS CONTINUE TO FINISH IT.`);
  await spin({ mode: m, b, book: asBook(r), open: true });
}
// ---------- the ticker ----------
app.ticker.add(() => { const t = now(); for (const T of [...TW]) T.f(t); for (const f of EVERY) f(t); const b = BTN.spin; if (b) { const tx = G.busy ? U.ui_spin_down : U.ui_spin; if (b.texture !== tx) b.texture = tx; b.scale.set(b.k * (G.busy ? 0.96 + 0.015 * Math.sin(t * 9) : 1)); } });
await laterP; await BONUS.load().catch(() => {});
if (CAP) document.getElementById('load')?.remove(); else window.__loaded && window.__loaded();
window.__game = { G, spin, GRID, app, books, BK, BONUS, buy, INFO };
if (REPLAY) INFO.replay(REP, false, runReplay);
else if (AUTH && AUTH.round && AUTH.round.active) resumeOpen(AUTH.round);
if (!CAP && !qs.has('port') && !qs.has('land')) setInterval(() => { const want = innerHeight > innerWidth * 1.05; if (want !== PORT && !G.busy && !INFO.isOpen() && !REPLAY) { SS.set('md_bal', G.bal.toFixed(2)); SS.set('md_bet', G.betI); SS.set('md_rot', 1); location.reload(); } }, 400);
if (CAP) {   // a scripted session for the film: forced books (?books=...) one after another
  const nR = +(qs.get('rounds') || FORCE.length || 6); let done = 0; window.__DUR = +(qs.get('dur') || 60); let started = false;
  window.__render = async t => {
    if (!started) { started = true; tween(1.2, () => {}).then(async function go() { if (done >= nR) return; await spin(); done++; if (done < nR) tween(0.8, () => {}).then(go); }); }
    VT = t; app.ticker.update(t * 1000); for (let i = 0; i < 4; i++) await null; app.renderer.render(app.stage);
  };
  window.__gDo = gDo; window.__ready = true;
}
