// HOOYAH! Stage 4: the playable base game on the real maths books.
// Every round is drawn at random from the BASE book (weighted, BigInt, as game/math/BOOK_FORMAT.md says) and played back event by event:
// the board, every tumble, the operators' steps, Demolitions' blasts, the Intel dial and its drop, the multiplier and every amount come
// from the book. The page decides nothing. The look and motion are the Stage 2 proof's (game/proof/proof.js, approved by Dave 16 Dec).
// The Raid and Extraction are placeholder plaques for now: playRaid() and playExtraction() are the hooks Stage 5's scenes replace.
// URL options: ?layout=land|port  ?auto=ext (wait for window.__go(n), used by the recorder)  ?seed=n (repeatable draws, tests only)
//              ?speed=n (debug time scale)  ?check=n (play n rounds unattended and log the money self-check)  ?mode=BASE
import { Application, Assets, Container, NineSliceSprite, Sprite, Texture, Rectangle, Text, Graphics, VideoSource, Matrix, Filter, GlProgram, defaultFilterVert, RenderTexture } from 'pixi.js';
import { SYM, isOp, cellRC, boardToGrid, gridToBoard, winCells, applyTumble } from './logic.js';

const Q0 = new URLSearchParams(location.search);
// ---------- Stage 6: Engine's game server (RGS), ported from WELL COOKED (tested there). With rgs_url + sessionID every round comes from the
// server; without them the local books play exactly as before. On Engine none of our own test switches exist (Q is empty there).
const Q = Q0.get('rgs_url') && !Q0.has('nettest') ? new URLSearchParams('') : Q0;   // nettest: our own server tests keep their switches (never on Engine)
const RGSH = (Q0.get('rgs_url') || '').trim().replace(/^https?:\/\//i, '').replace(/\/+$/, ''), SID = Q0.get('sessionID') || '', API = 1e6;
const NET = !!RGSH, REPLAY = NET && Q0.get('replay') === 'true';
const rgsUrl = (p) => `${/^(localhost|127\.0\.0\.1|192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(RGSH) ? 'http' : 'https'}://${RGSH}${p}`;
async function rgsCall(path, body) {
  let res; try { res = await fetch(rgsUrl(path), body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ sessionID: SID, ...body }) } : {}); } catch (e) { throw { code: 'NETWORK' }; }
  let d = null; try { d = await res.json(); } catch (e) { /* no body */ }
  if (!res.ok || !d) throw { code: (d && d.error) || 'HTTP_' + res.status };
  return d;
}
const netWord = (e) => { const c = (e && e.code) || ''; return c === 'ERR_IPB' ? 'NOT ENOUGH BALANCE' : c === 'NETWORK' ? 'CONNECTION LOST' : /ERR_IS|ERR_ATE|HTTP_401|HTTP_403/.test(c) ? 'SESSION EXPIRED' : c === 'ERR_GLE' ? 'PLAY LIMIT REACHED' : c === 'ERR_MAINTENANCE' ? 'BACK SOON' : 'PLEASE TRY AGAIN'; };
const enc = (k) => encodeURIComponent(Q0.get(k) || '');
const NETP = REPLAY ? rgsCall(`/bet/replay/${enc('game')}/${enc('version')}/${enc('mode')}/${enc('event')}`) : NET ? rgsCall('/wallet/authenticate', { language: Q0.get('lang') || 'en' }) : Promise.resolve(null);
NETP.catch(() => {});
// social mode: Engine's restricted words are swapped wherever text is set (any case); every text shown is kept for the scan (window.__texts)
let SOCIAL = Q0.get('social') === 'true'; const TEXTS = new Set(); window.__texts = () => [...TEXTS];
const SOC = [[/THIS IS A REPLAY OF A PREVIOUS ROUND\. NO BETS WILL BE PLACED\./gi, 'THIS IS A REPLAY OF A PREVIOUS ROUND. NOTHING IS PLAYED FROM YOUR BALANCE.'], [/BET REPLAY/gi, 'REPLAY'], [/COSTS AND WINS ARE TIMES THE BASE BET/gi, 'PRICES AND WINS ARE TIMES THE PLAY AMOUNT'], [/COST \(x BET\)/gi, 'PRICE (x PLAY)'], [/EACH SPIN COSTS/gi, 'EACH SPIN IS'], [/\(x BET\)/gi, '(x PLAY)'], [/\bWIN PAYS\b/gi, 'WIN COUNTS'], [/WINS PAY FROM/gi, 'WINS COUNT FROM'], [/\bTHE BET\b/gi, 'THE PLAY AMOUNT'],   // whole phrases first (17 Dec: word swaps alone gave 'IS AND WINS ARE...')
  [/BASE BET/gi, 'PLAY AMOUNT'], [/TOTAL BET COST/gi, 'TOTAL PLAY'], [/COST MULTIPLIER/gi, 'PLAY MULTIPLIER'], [/PAYOUT MULTIPLIER/gi, 'WIN MULTIPLIER'],
  [/BUY A BATCH/gi, 'PICK A BATCH'], [/\bBOUGHT\b/gi, 'CHOSEN'], [/\bBUYS\b/gi, 'PICKS'], [/\bBUYING\b/gi, 'PICKING'], [/\bBUY\b/gi, 'PICK'], [/\bPURCHASE\b/gi, 'PICK'], [/\bBETS\b/gi, 'PLAYS'], [/\bBETTING\b/gi, 'PLAYING'], [/\bBET\b/gi, 'PLAY'], [/\bWAGERS?\b/gi, 'PLAY'], [/\bGAMBL\w*/gi, 'PLAY'],
  [/\bPAYS\b/gi, 'WINS'], [/\bPAYING\b/gi, 'WINNING'], [/\bPAYOUTS?\b/gi, 'WIN'], [/\bPAY\b/gi, 'WIN'], [/\bPAID\b/gi, 'WON'], [/\bCOSTS\b/gi, 'IS'], [/\bCOST\b/gi, 'PLAY'], [/\bCASH\b/gi, 'COINS'], [/\bMONEY\b/gi, 'COINS'], [/\bSTAKE\b/gi, 'PLAY'], [/\bDEPOSIT\b/gi, 'GET COINS'], [/\bCASINO\b/gi, 'GAME'], [/\bCREDITS?\b/gi, 'COINS'], [/\bCURRENCY\b/gi, 'COINS'], [/\bWITHDRAW\w*/gi, 'COLLECT'], [/\bBE AWARDED\b/gi, 'GET'], [/\bREBET\b/gi, 'PLAY AGAIN']];
const caseLike = (m, r) => m.replace(/\bx\b/g, 'X') === m.toUpperCase() ? r.toUpperCase().replace(/\bX\b/g, 'x') : m[0] === m[0].toUpperCase() ? r[0].toUpperCase() + r.slice(1).toLowerCase() : r.toLowerCase();
const socM = new Map(), soc = v => { if (!SOCIAL || !v) return v; let r = socM.get(v); if (r === undefined) { r = v; for (const [a, b] of SOC) r = r.replace(a, m => caseLike(m, b)); if (socM.size > 4000) socM.clear(); socM.set(v, r); } return r; };
{ let P = Text.prototype, d; while (P && !(d = Object.getOwnPropertyDescriptor(P, 'text'))) P = Object.getPrototypeOf(P);
  Object.defineProperty(Text.prototype, 'text', { configurable: true, get: d.get, set(v) { v = soc(v == null ? '' : String(v)); if (TEXTS.size < 5000) TEXTS.add(v); d.set.call(this, v); } }); }
// currency: the sign where there is one, otherwise the code after the amount (money() below takes hundredths of the currency unit)
let CUR = (Q0.get('currency') || 'USD').toUpperCase();
const CURT = { USD: ['$'], CAD: ['CA$'], AUD: ['A$'], NZD: ['NZ$'], EUR: ['€'], GBP: ['£'], BRL: ['R$'], MXN: ['MX$'], SGD: ['SG$'], JPY: ['¥', 0], CNY: ['CN¥'], INR: ['₹'], KRW: ['', 0, 'KRW'], IDR: ['', 0, 'IDR'], VND: ['', 0, 'VND'], CLP: ['', 0, 'CLP'], XGC: ['', 2, 'GC'], XSC: ['', 2, 'SC'], XEC: ['', 2, 'SC'], SUSD: ['', 2, 'SC'], BTC: ['', 6, 'BTC'], ETH: ['', 6, 'ETH'], LTC: ['', 6, 'LTC'], USDT: ['', 2, 'USDT'] };
const curOf = () => CURT[CUR] || ['', 2, CUR];
const FORCED_LAYOUT = Q.get('layout');
const LAYOUT = FORCED_LAYOUT || (innerWidth >= innerHeight ? 'land' : 'port');
const MODE = Q.get('mode') || 'BASE';
const A = './assets/';

// ---------- tiny tween / timing kit (game time runs at SPEED: 1 normal, 2 turbo) ----------
let SPEED = +(Q.get('speed') || 1), turbo = false;
const fast = () => SPEED > 1;
const tweens = new Set();
const ease = {
  lin: (t) => t, in: (t) => t * t, out: (t) => 1 - (1 - t) * (1 - t), io: (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2),
  back: (t) => { const c = 1.9; return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2; },
  bounce: (t) => { const n = 7.5625, d = 2.75; if (t < 1 / d) return n * t * t; if (t < 2 / d) return n * (t -= 1.5 / d) * t + 0.75; if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + 0.9375; return n * (t -= 2.625 / d) * t + 0.984375; },
};
function tween(o, to, dur, e = ease.out, delay = 0) {
  return new Promise((res) => {
    if (!o || o.destroyed) return res();   // the sprite went away (e.g. blown up) before its tween started
    const from = {}; for (const k in to) from[k] = o[k];
    tweens.add({ o, to, from, dur: Math.max(dur, 0.001), e, t: -delay, res });
  });
}
function stepTweens(dt) {
  for (const tw of tweens) {
    if (!tw.o || tw.o.destroyed) { tweens.delete(tw); tw.res && tw.res(); continue; }
    tw.t += dt; if (tw.t < 0) continue;
    const p = Math.min(tw.t / tw.dur, 1), k = tw.e(p);
    for (const key in tw.to) tw.o[key] = tw.from[key] + (tw.to[key] - tw.from[key]) * k;
    if (p >= 1) { tweens.delete(tw); tw.res(); }
  }
}
const timers = new Set();
const wait = (s) => new Promise((res) => timers.add({ t: s, res }));
function stepTimers(dt) { for (const w of timers) { w.t -= dt; if (w.t <= 0) { timers.delete(w); w.res(); } } }

// ---------- random: cosmetic picks (ambient life) and, with ?seed, repeatable book draws for tests ----------
const SEEDED = Q.has('seed');
let seed = +(Q.get('seed') || Date.now() % 1e9);
const rnd = () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
function rand64() {
  if (SEEDED) return (BigInt(Math.floor(rnd() * 4294967296)) << 32n) | BigInt(Math.floor(rnd() * 4294967296));
  const a = new Uint32Array(2); crypto.getRandomValues(a); return (BigInt(a[0]) << 32n) | BigInt(a[1]);
}

// ---------- sound ----------
// mix (16 Dec, after two "Bad sound design" tags): produced ElevenLabs effects and music (art/audio_src/el_sfx, el_music), each file levelled
// by tools/s6/sfx_master.py / mus_master.py. Buses: effects, voice, music + sea bed. The music dips under every line the Leader says.
// The master ends in a brick-wall limiter so stacked hits (thud + burst + voice) never clip.
const AC = new (window.AudioContext || window.webkitAudioContext)(); const SFX = {};
const MASTER_V = 0.8;   // 1 dB of headroom: the film peaked at -0.2 dBFS at 0.9
const master = AC.createGain(); master.gain.value = MASTER_V;
const lim = AC.createDynamicsCompressor(); lim.threshold.value = -4; lim.knee.value = 2; lim.ratio.value = 20; lim.attack.value = 0.002; lim.release.value = 0.12;
master.connect(lim).connect(AC.destination);
const sfxBus = AC.createGain(); sfxBus.gain.value = 0.85; sfxBus.connect(master);
const voBus = AC.createGain(); voBus.gain.value = 0.72; voBus.connect(master);   // -3 dB: the listen found the voice above the effects
const musBus = AC.createGain(); musBus.gain.value = 1; musBus.connect(master);   // the duck acts here (music + sea bed)
async function loadSfx(n) { try { SFX[n] = await AC.decodeAudioData(await (await fetch('./assets/sfx/' + n + '.m4a')).arrayBuffer()); } catch (e) {} }
const lastSfxAt = {};
const SFXV = { burst: ['burst', 'burst_b', 'burst_c'], thunder: ['thunder', 'thunder_b', 'thunder_c'], wave: ['wave', 'wave_b', 'wave_c'], hit: ['hit', 'hit_b'], step: ['step', 'step_b'] };   // round robin: never the same take twice in a row
const JIT = { burst: 0.06, land: 0.04, step: 0.05, hit: 0.02, thud: 0.04, wave: 0.06, thunder: 0.08 }, lastV = {};
function sfx(n, vol = 1, rate = 1) { if (SFXV[n]) { const ok = SFXV[n].filter((v) => SFX[v] && v !== lastV[n]); if (ok.length) { const v = ok[Math.floor(Math.random() * ok.length)]; lastV[n] = v; rate *= 1 + (Math.random() * 2 - 1) * (JIT[n] || 0); return sfx1(v, vol, rate); } } if (JIT[n]) rate *= 1 + (Math.random() * 2 - 1) * JIT[n]; return sfx1(n, vol, rate); }
function sfx1(n, vol = 1, rate = 1) { const b = SFX[n]; if (!b) return; const t = AC.currentTime; if (t - (lastSfxAt[n] || -1) < 0.035) return; lastSfxAt[n] = t;   // the same sound twice within 35 ms only stacks volume
  const s = AC.createBufferSource(); s.buffer = b; s.playbackRate.value = rate; const g = AC.createGain(); g.gain.value = vol; s.connect(g).connect(sfxBus); s.start(); }
function duck(secs) { const t = AC.currentTime, g = musBus.gain; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(0.45, t + 0.08); g.setValueAtTime(0.45, t + secs); g.linearRampToValueAtTime(1, t + secs + 0.5); }
let ambOn = false; const BED = {};
function bed(n, to, secs) { const b = SFX[n]; if (!b) return; if (!BED[n]) { const s = AC.createBufferSource(); s.buffer = b; s.loop = true; const g = AC.createGain(); g.gain.value = 0; s.connect(g).connect(musBus); s.start(); BED[n] = g; }
  const g = BED[n].gain, t = AC.currentTime; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(to, t + secs); }
// the storm outside (sea bed, thunder, waves on the hull) and the burning rig inside (fire, steam, metal) follow the scene
function beds(kind) { if (!ambOn) return; const inside = kind === 'raid'; bed('amb_sea', inside ? 0.12 : 1.2, 1.5); bed('amb_rig', inside ? 0.7 : 0, 1.5); }
function stormTick() { let sc = null; try { sc = scene; } catch (e) {} if (ambOn && sc) { if (sc !== 'raid' && Math.random() < 0.3) sfx('thunder', 0.55 + Math.random() * 0.3); if (sc === 'base' && Math.random() < 0.55) sfx('wave', 0.4 + Math.random() * 0.25); } setTimeout(stormTick, 7000 + Math.random() * 7000); }
function seaBed() { if (ambOn || !SFX.amb_sea) return; ambOn = true; bed('amb_sea', 1.2, 2.5); startMus(); setTimeout(stormTick, 6000); }
function startMus() { try { musicTo(scene); beds(scene); } catch (e) { setTimeout(startMus, 400); } }   // a tap during loading comes before the scene exists
// music: one loop per scene (base, the Raid, Extraction), streamed after the first screen, cross-faded on every scene change
const MUS = {}, MUS_FILE = { base: 'mus_base', raid: 'mus_raid', extraction: 'mus_ext' }, MUS_VOL = { base: 0.55, raid: 0.7, extraction: 0.75 };
let musNow = null;
const MUSIC_READY = true;   // ElevenLabs Music loops, tools/s6/mus_master.py (17 Dec)
async function loadMus(k) { if (MUS[k] !== undefined) return MUS[k]; MUS[k] = null; if (!MUSIC_READY) return null; try { MUS[k] = await AC.decodeAudioData(await (await fetch('./assets/music/' + MUS_FILE[k] + '.m4a')).arrayBuffer()); } catch (e) {} return MUS[k]; }
async function musicTo(k) {
  if (!ambOn || !MUS_FILE[k] || (musNow && musNow.k === k)) return;
  const want = k; const b = await loadMus(k); if (!b || scene !== want || (musNow && musNow.k === k)) return;
  const t = AC.currentTime;
  if (musNow) { const o = musNow; o.g.gain.cancelScheduledValues(t); o.g.gain.setValueAtTime(o.g.gain.value, t); o.g.gain.linearRampToValueAtTime(0, t + 1.2); o.s.stop(t + 1.3); }
  const s = AC.createBufferSource(); s.buffer = b; s.loop = true; const g = AC.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(MUS_VOL[k], t + (musNow ? 1.2 : 2.5)); s.connect(g).connect(musBus); s.start(t); musNow = { k, s, g };
}
addEventListener('pointerdown', () => { AC.resume(); seaBed(); }, { once: true });

// ---------- books: any mode file from game/math/library/ship (copied to ./books by tools/sync_books.sh) ----------
async function loadMode(name) {
  const d = await (await fetch('./books/' + name + '.json')).json();
  const cum = []; let s = 0n; for (const b of d.books) { s += BigInt(b.weight); cum.push(s); }
  if (s !== BigInt(d.totalWeight)) console.error('book weights do not sum to totalWeight', name);
  return { ...d, cum, total: s };
}
function drawBook(M) {
  const r = rand64() % M.total; let lo = 0, hi = M.cum.length - 1;
  while (lo < hi) { const mid = (lo + hi) >> 1; if (M.cum[mid] > r) hi = mid; else lo = mid + 1; }
  return M.books[lo];
}

// ---------- app ----------
const app = new Application();
await app.init({ backgroundAlpha: 0, resizeTo: window, antialias: true, resolution: Math.min(devicePixelRatio, 2), autoDensity: true });
document.body.appendChild(app.canvas);
await document.fonts.load('900 40px Stencil');
// the server's answer: the session (balance, bet levels, jurisdiction) or the replayed round; a failure is shown once the scene is up
let JUR = {}, AUTH = null, REPB = null, NETFAIL = null;
try { const r = await NETP; if (REPLAY) REPB = r; else AUTH = r; } catch (e) { NETFAIL = e; console.warn('server: ' + ((e && e.code) || e)); }
if (AUTH) { JUR = (AUTH.config && AUTH.config.jurisdiction) || {}; CUR = ((AUTH.balance && AUTH.balance.currency) || CUR).toUpperCase(); }
if (JUR.socialCasino) SOCIAL = true;
const BOOKS_P = loadMode('BASE')   // the first screen always draws a base board; a ?mode= book loads on demand;
await Promise.all('click land thud burst burst_b burst_c step step_b spark lamp win tick latch hit hit_b whoosh golock multup amb_sea'.split(' ').map(loadSfx));   // everything an ordinary spin uses (about 0.6 MB) AC.resume().catch(() => {});
Promise.all('fanfare breach heli riser gauge boom klaxon thunder thunder_b thunder_c wave wave_b wave_c amb_rig'.split(' ').map(loadSfx)).then(() => loadMus('base')).then(() => loadMus('raid')).then(() => loadMus('extraction'));   // streamed behind the first screen

// ---------- the hero's voice: every line goes through say(event) (pack: art/audio_src/vo2/VO_PLAN.md, files in assets/sfx/vo2/) ----------
// v4 pack (ElevenLabs Jerry B.): no lip-synced clips yet (VO_PLAN v4 section): lines ride radio / scan / binoc / pump or no clip.
// Each event lists its lines; a line with a clip is lip-synced: the clip plays and the line lands on its cue, or nothing is said.
// Rules from the plan: never the same file twice in a row, at most one line per spin (by priority; hooyah exempt), turbo keeps only the
// hooyah and raid_trigger, the chance column keeps him from being chatty.
const VO_DIR = './assets/sfx/vo2/';
const L = (f, clip, cue) => ({ f, clip, cue });
const VO = {
  spin:             { p: 1 / 30, pri: 1, lines: [L('spin_eyes_up_radio', 'radio_eyesup', 1.2), L('spin_stay_sharp_radio', 'radio_sharp', 1.2), L('spin_moving_radio', 'radio_moving', 1.2)] },
  loss:             { p: 0,   // off: a radio 'Negative' on a lost spin read as punishing (listen 3)
                      _p: 1 / 10, pri: 2, lines: [L('loss_negative_radio', 'radio_negative', 1.2), L('loss_nothing_here_radio', 'radio_nothing', 1.2), L('loss_hold_position_radio', 'radio_hold', 1.2), L('loss_reset_radio', 'radio_reset', 1.2)] },
  small_win:        { p: 1 / 5, pri: 3, lines: [L('win_roger_that_radio', 'radio_roger', 1.2), L('win_good_copy_radio', 'radio_goodcopy', 1.2), L('win_copy_that_radio', 'radio_copythat', 1.2)] },
  intel:            { p: 0.5, pri: 4, lines: [L('intel_confirmed_radio', 'radio_intel', 1.2)], free: true },
  op_land:          { p: 1, pri: 5, lines: [L('land_team_incoming', 'signal_team', 0.72), L('land_operator_on_board', 'signal_board', 0.72)] },
  op_drop:          { p: 1, pri: 6, lines: [L('drop_go_go_go', 'signal_dropgo', 0.72), L('drop_package', 'signal_package', 0.72)], free: true },
  big_win:          { p: 1, pri: 7, lines: [L('big_outstanding', 'pump_outstanding', 0.9), L('big_thats_a_hit', 'pump_hit', 0.9)], queue: true },   // hero busy: the shout waits for the clip he is in to end
  extraction_armed: { p: 1, pri: 8, lines: [L('exfil_needed', 'radio_exfil', 1.2), L('exfil_chopper_inbound', 'radio_chopper', 1.2)], free: true },
  raid_trigger:     { p: 1, pri: 9, lines: [L('raid_going_in', 'signal_goingin', 0.72)], turbo: true },
  raid_start:       { p: 1, pri: 9, lines: [L('raidgo_move_move', 'signal_move', 0.72), L('raidgo_stack_up', 'signal_stackup', 0.72), L('raid_breach', 'signal_breach', 0.72)], free: true },
  retrigger:        { p: 1, pri: 8, lines: [L('retrig_more_spins', 'signal_morespins', 0.72), L('retrig_extra_time', 'signal_extratime', 0.72)], free: true },
  extraction_start: { p: 1, pri: 9, lines: [L('exfilgo_exfil_exfil', 'signal_exfil', 0.72), L('exfilgo_wheels_up', 'signal_wheelsup', 0.72)], free: true },
  total_win:        { p: 1, pri: 9, lines: [L('total_mission_complete', 'radio_mission', 1.2), L('total_objective_secured', 'radio_secured', 1.2)], free: true, afterIdle: true },
  hooyah:           { p: 1, pri: 0, lines: [L('hooyah_1'), L('hooyah_2'), L('hooyah_3')], free: true, turbo: true },
  hooyah_team:      { p: 1, pri: 0, lines: [L('hooyah_team')], free: true, turbo: true },
};
const voBuf = {}, lastOf = {};
let chainN = 0;   // wins in this spin's tumble chain
let spinSaid = 0;   // the highest priority already spoken this spin (reset on every paid spin and every Raid spin)
async function loadVo(n) { if (voBuf[n] !== undefined) return; voBuf[n] = null; try { voBuf[n] = await AC.decodeAudioData(await (await fetch(VO_DIR + n + '.m4a')).arrayBuffer()); } catch (e) {} }
const allVo = [...new Set(Object.values(VO).flatMap((d) => [...d.lines, ...(d.busy ? [d.busy] : [])].map((l) => l.f)))];
// the few lines of the first spins load with the page; the rest stream in behind it
await Promise.all(['spin_eyes_up_radio', 'spin_stay_sharp_radio', 'spin_moving_radio', 'loss_negative_radio', 'win_roger_that_radio'].map(loadVo));
const VO_P = Promise.all(allVo.map(loadVo));
const voLog = (window.__voLog = []); let lastVoAt = -1e9, lastSaid = null;
// two lines never step on each other: a line within 1.2 s of the last one is dropped (the hooyah shout is part of the celebration and always plays)
function playVo(f) { const b = voBuf[f]; if (!b) return; const now = performance.now(); if (!/^hooyah/.test(f) && now - lastVoAt < 1200) return; lastVoAt = now; voLog.push([Math.round(now / 100) / 10, f]); lastSaid = f; const s = AC.createBufferSource(); s.buffer = b; const g = AC.createGain(); g.gain.value = /^hooyah/.test(f) ? 1.45 : 1; s.connect(g).connect(voBus); s.start(); duck(b.duration); }   // the shout stays big
function pickLine(ev) {
  const d = VO[ev], ok = d.lines.filter((l) => voBuf[l.f]); if (!ok.length) return null;
  let pool = ok.filter((l) => l.f !== lastOf[ev] && l.f !== lastSaid); if (!pool.length) { if (ok.length === 1 && ok[0].f === lastSaid) return null; pool = ok.filter((l) => l.f !== lastSaid); if (!pool.length) pool = ok; }
  const l = pool[Math.floor(rnd() * pool.length)]; lastOf[ev] = l.f; return l;
}
// should this event speak now? (chance, the one-line-per-spin rule, turbo)
function sayRoll(ev) {
  const d = VO[ev]; if (!d) return false;
  if (fast() && !d.turbo) return false;
  if (!d.free && spinSaid >= d.pri) return false;
  return d.p >= 1 || rnd() < d.p;
}
// say(event): returns the clip it started (or null). opts.clipOnly: only speak if the lip-sync clip can play now.
function say(ev, rolled = false) {
  if (!rolled && !sayRoll(ev)) return null;
  const d = VO[ev], l = pickLine(ev); if (!l) return null;
  if (!l.clip || !hv[l.clip]) return null;   // 16 Dec (Dave): he never speaks without his lip-synced clip
  const go = () => {
    if (playClip(l.clip, [{ t: l.cue, fn: () => playVo(l.f) }], !!d.queue)) { spinSaid = Math.max(spinSaid, d.pri); return true; }
    if (d.queue && queued && (queued.n === l.clip || (queued.next && queued.next.n === l.clip))) { spinSaid = Math.max(spinSaid, d.pri); return true; }   // he says it right after the clip he is in
    return false;
  };
  if (d.afterIdle) { heroIdle().then(() => { if (!go() && d.busy) playVo(d.busy.f); }); return l.clip; }
  if (go()) return l.clip;
  if (d.busy && voBuf[d.busy.f]) { playVo(d.busy.f); spinSaid = Math.max(spinSaid, d.pri); return 'line'; }
  return null;
}
const LJ = await (await fetch(A + LAYOUT + '.json')).json();
const SYMDIR = Q.get('symset') === 'old' ? 'sym_old/' : 'sym/';   // ?symset=old: the 15 Dec webp atlases, for side-by-side checks only
const SYMJ = await (await fetch(A + SYMDIR + 'sym.json')).json();
let TRACK = null; if (!LJ.hero) try { const r = await fetch(A + 'track_' + LAYOUT + '.json'); if (r.ok) TRACK = await r.json(); } catch (e) {}
const W = LJ.W, H = LJ.H, B = LJ.board;

const tex = {};
const load = async (k, url) => { tex[k] = await Assets.load(url); };
await Promise.all([
  load('ui', A + LAYOUT + (SOCIAL ? '_ui_soc.webp' : '_ui.webp')), load('under', A + LAYOUT + '_under.webp'), load('spin', A + 'spin.webp'), load('plaque', A + 'plaque.webp'),
  ...Object.keys(SYMJ).map((s) => load('still_' + s, { src: A + 'sym0/' + s + '.webp', data: { autoGenerateMipmaps: true } })),   // 16 Dec (Stage 6 bundle): first screen shows each symbol's still (0.5 MB); the animation sheets (9.6 MB) stream in after   // avif 4:4:4 keeps the painted colour detail
  ...LJ.lampOff.map((l, i) => load('lampoff' + i, A + l[2])),
  load('needle', A + 'needle.webp'), load('hub', A + 'needle_hub.webp'), load('burst', A + 'fx/burst.webp').catch(() => {}), load('spark', A + 'fx/spark.webp').catch(() => {}), load('blast', A + 'fx/blast.webp').catch(() => {}),
]);
let FX = null; try { const r = await fetch(A + 'fx/fx.json'); if (r.ok) FX = await r.json(); } catch (e) {}
const frames = {};
const BASEF = {};   // the base animation sheets once streamed in (same size as the stills, so a still sprite can play them)
for (const s in SYMJ) frames[s] = [tex['still_' + s]];
const BASE_P = (async () => {
  await new Promise((r) => setTimeout(r, 300));
  for (const s in SYMJ) {
    try {
      const m = SYMJ[s], src = (await Assets.load({ src: A + SYMDIR + s + '.' + (m.ext || 'webp'), data: { autoGenerateMipmaps: true } })).source;
      const n = m.n || 8, cols = m.cols || 4;
      BASEF[s] = [...Array(n)].map((_, i) => new Texture({ source: src, frame: new Rectangle((i % cols) * m.fw, Math.floor(i / cols) * m.fh, m.fw, m.fh) }));
      if (hdState !== 2) frames[s] = BASEF[s];
    } catch (e) {}
  }
})();
// HD symbol atlases (440 px tiles, assets/sym_hd/): streamed in only when a reel cell is over ~300 device pixels (4K, hi-DPI laptops);
// phones and ordinary screens keep the 280 px set from the first screen. New symbols use the HD set once it is in; ?hd=1 / ?hd=0 forces it.
let hdState = 0;
function maybeHD() {
  const cellPx = B.cell * S * app.renderer.resolution, want = Q.get('hd') === '1' || (Q.get('hd') !== '0' && (cellPx > 220 || app.renderer.resolution >= 2))   // 16 Dec: every Retina screen gets the HD set;
  if (!want || hdState) return; hdState = 1;
  (async () => {
    try {
      const J = await (await fetch(A + 'sym_hd/sym.json')).json(), names = Object.keys(J).filter((k) => SYMJ[k]);
      await BASE_P; const T = await Promise.all(names.map((k) => Assets.load({ src: A + 'sym_hd/' + k + '.' + (J[k].ext || 'webp'), data: { autoGenerateMipmaps: true } })));
      names.forEach((k, j) => { const m = J[k], src = T[j].source; SYMJ[k] = m;
        frames[k] = [...Array(m.n)].map((_, i) => new Texture({ source: src, frame: new Rectangle((i % m.cols) * m.fw, Math.floor(i / m.cols) * m.fh, m.fw, m.fh) })); });
      hdState = 2; console.log('HD symbols in, cell', Math.round(cellPx), 'device px');
    } catch (e) { hdState = 0; }
  })();
}
window.__hd = () => hdState; window.__symSheets = () => Object.keys(BASEF).length;
function fxFrames(key) {
  if (!tex[key] || !FX || !FX[key]) return null; const m = FX[key], src = tex[key].source;
  return [...Array(m.n)].map((_, i) => new Texture({ source: src, frame: new Rectangle((i % m.cols) * m.fw, Math.floor(i / m.cols) * m.fh, m.fw, m.fh) }));
}
const BURST = fxFrames('burst'), SPARK = fxFrames('spark'), BLAST = fxFrames('blast');

// ---------- scene graph ----------
const stage = new Container(); app.stage.addChild(stage);
const heroLayer = new Container(), under = new Sprite(tex.under), reelLayer = new Container(), rattle = new Container(), topLayer = new Container(), fxLayer = new Container();
const ui = new Sprite(tex.ui);
const amtLayer = new Container(), plaqueLayer = new Container();
stage.addChild(heroLayer, rattle, fxLayer, amtLayer, plaqueLayer);
rattle.addChild(under, reelLayer, ui, topLayer);
const reelMask = new Graphics().rect(B.x - B.gap, B.y - B.gap, B.w + 2 * B.gap, B.h + 2 * B.gap).fill(0xffffff); rattle.addChild(reelMask); reelLayer.mask = reelMask;
// only the controls take pointer events; everything else is skipped by the hit test
for (const c of [heroLayer, under, reelLayer, ui, topLayer, fxLayer, amtLayer, plaqueLayer, reelMask]) { c.eventMode = 'none'; c.interactiveChildren = false; }
const NLAMP = LJ.lampOff.length;   // 2 painted lamp sockets
const lampOff = LJ.lampOff.map((l, i) => { const s = new Sprite(tex['lampoff' + i]); s.position.set(l[0], l[1]); rattle.addChild(s); return s; });
// the plaque's number is drawn (17 Dec): 2 tumbles in base and Recon, 3 in Hot Zone and the Raid (the painted 2 was erased from *_ui.webp)
const PLQN = LAYOUT === 'port' ? { x: 349, y: 1154, px: 34, fill: 0xf2f0ea } : { x: 2392, y: 946, px: 40, fill: 0x231a0c };
const plqN = new Text({ text: '2', style: { fontFamily: 'Stencil', fontWeight: '900', fontSize: PLQN.px, fill: PLQN.fill, ...(LAYOUT === 'port' ? { stroke: { color: 0x14100a, width: PLQN.px * 0.14 } } : {}), padding: 8 } });
plqN.anchor.set(0.5); plqN.position.set(PLQN.x, PLQN.y); plqN.eventMode = 'none'; rattle.addChild(plqN);
function setPlqN(n) { const t = String(n); if (plqN.text !== t) { plqN.text = t; if (window.__ready) popText(plqN); } }
const spinBtn = new Sprite(tex.spin); spinBtn.anchor.set(0.5); spinBtn.position.set(LJ.spin.cx, LJ.spin.cy); spinBtn.scale.set(LJ.spin.d / tex.spin.width); rattle.addChild(spinBtn);
const spinBase = spinBtn.scale.x;
const label = (px, fill = 0xf2f0ea) => new Text({ text: '', style: { fontFamily: 'Stencil', fontWeight: '900', fontSize: px, fill, stroke: { color: 0x14100a, width: px * 0.12 }, padding: px * 0.4 } });
const vals = {};
for (const [k, col] of [['panel_bal', 0xf2f0ea], ['panel_bet', 0xf2f0ea], ['panel_win', 0xffd65a]]) {
  const P = LJ[k], t = label(P.px, col); t.anchor.set(0.5); t.position.set(P.cx, P.cy); rattle.addChild(t); vals[k] = t;
}
// keep a value inside its painted window (the bet window is the small one between - and +)
function fitVal(k, s) { const t = vals[k], P = LJ[k], maxW = P.w * (k === 'panel_bet' ? 0.3 : 0.78); t.text = s; t.scale.set(1); if (t.width > maxW) t.scale.set(maxW / t.width); t._base = t.scale.x; }
const gauge = (() => {
  const D = B.dial; if (!D) return null;
  const n = new Sprite(tex.needle), h = new Sprite(tex.hub); n.anchor.set(0.5); h.anchor.set(0.5);
  const gc = new Container(); gc.setFromMatrix(D[3] ? new Matrix(0, 1, 1, 0, D[0], D[1]) : new Matrix(1, 0, 0, 1, D[0], D[1]));
  n.scale.set(D[2]); h.scale.set(D[2]); gc.addChild(n, h); rattle.addChild(gc);
  const g = { v: 0.1, vel: 0, target: 0.1, t: 0, n, kick(x) { g.vel += x; } };
  g.step = (dt) => {
    g.t += dt; const k = 70, c = 8; g.vel += (k * (g.target - g.v) - c * g.vel) * dt; g.v += g.vel * dt;
    const q = 0.006 + 0.03 * Math.max(0, g.v - 0.6);
    const shown = Math.min(1.02, Math.max(-0.02, g.v + q * (Math.sin(g.t * 37) * 0.6 + Math.sin(g.t * 23.7) * 0.4) + 0.012 * Math.sin(g.t * 1.3)));
    n.rotation = ((143 + 270 * shown) - 327.2) * Math.PI / 180;
  };
  return g;
})();
const GAUGE_AT = [0.1, 0.52, 0.96];   // needle per lit lamp (two lamps: Intel fills at 2 tumbles)
const intelNeed = (X) => (X && (X.inRaid || X.hot) ? INTEL_AT + 1 : INTEL_AT);   // the plaque number and the lamps follow it
let INTEL_AT = 3;   // tumbles that fill the Intel dial: read from the books at load (the first step that carries an Intel drop)
const multT = label(LJ.mult.px, 0xfff0c8); multT.anchor.set(0.5); multT.position.set(LJ.mult.cx, LJ.mult.cy); multT.text = 'x1'; rattle.addChild(multT);

// background video, laid out exactly as compose6 placed the still (cover, centred)
const video = document.getElementById('bg'); video.crossOrigin = 'anonymous'; video.src = A + 'bg_' + LAYOUT + '.mp4';
let vFrame = 0; const onVF = (now, meta) => { vFrame = meta.mediaTime; video.requestVideoFrameCallback(onVF); };
if (video.requestVideoFrameCallback) video.requestVideoFrameCallback(onVF);
await new Promise((r) => { if (video.readyState >= 1) r(); else video.onloadedmetadata = r; });
video.play().catch(() => {});
const VW = video.videoWidth, VH = video.videoHeight, VS = Math.max(W / VW, H / VH), VOX = (VW * VS - W) / 2, VOY = (VH * VS - H) / 2;
let S = 1, flipPending = false, busy = false, vidBox = {};
function layout() {
  S = Math.min(innerWidth / W, innerHeight / H); stage.scale.set(S); stage.position.set((innerWidth - W * S) / 2, (innerHeight - H * S) / 2);
  const big = Math.max(innerWidth / (VW * VS * S), innerHeight / (VH * VS * S), 1);
  const vw = VW * VS * S * big, vh = VH * VS * S * big;
  const cx = stage.x + (W / 2) * S, cy = stage.y + (H / 2) * S;
  vidBox = { width: vw + 'px', height: vh + 'px', left: cx - vw / 2 + 'px', top: cy - vh / 2 + 'px' };
  Object.assign(video.style, vidBox); for (const v of document.querySelectorAll('video.scene')) Object.assign(v.style, vidBox);   // bonus scenes sit exactly where the base scene sits
  // the window turned from wide to tall (or back): reload into the other layout once the round is over, keeping balance and bet
  if (!FORCED_LAYOUT && (innerWidth >= innerHeight ? 'land' : 'port') !== LAYOUT) { flipPending = true; maybeFlip(); }
}
function maybeFlip() { if (!flipPending || busy) return; sessionStorage.setItem('hooyah_state', JSON.stringify({ balanceC, betI, muted, turbo })); location.reload(); }
layout(); addEventListener('resize', () => { layout(); maybeHD(); });
// track coordinates (TRACK.w x TRACK.h) -> design: independent of the video's own pixel size, so a sharper encode of the same loop needs no re-track
const TS = TRACK ? (VS * VW) / TRACK.w : VS;
const toDesign = (x, y) => [x * TS - VOX, y * TS - VOY];

// ---------- the Leader: fully animated clips (HeyGen, keyed) riding the tracked boat ----------
const hv = {}, ht = {}, HJ = {};
// the idle clip is part of the first screen; the other clips stream in behind it (a clip that is not ready yet is simply skipped)
async function loadClip(n) {
  try {
    const r = await fetch(A + 'hero/' + n + '.json'); if (!r.ok) return; HJ[n] = await r.json();
    const v = document.createElement('video'); v.crossOrigin = 'anonymous'; v.src = A + 'hero/' + n + '.webm'; v.muted = true; v.playsInline = true; v.preload = 'auto'; v.loop = n === 'idle';
    await new Promise((res) => { v.oncanplaythrough = res; v.onerror = res; v.load(); });
    hv[n] = v; ht[n] = new Texture({ source: new VideoSource({ resource: v, autoPlay: false, alphaMode: 'premultiply-alpha-on-upload' }) });
  } catch (e) {}
}
await loadClip('idle');
const CLIPS_P = (async () => { for (const n of ['binoc', 'cheer', 'pump', 'wipe', 'scan', 'radio_eyesup', 'radio_sharp', 'radio_moving', 'radio_negative', 'radio_nothing', 'radio_hold', 'radio_reset', 'radio_roger', 'radio_goodcopy', 'radio_copythat', 'radio_intel', 'pump_outstanding', 'pump_hit', 'signal_team', 'signal_board', 'signal_dropgo', 'signal_package', 'signal_goingin', 'signal_move', 'radio_exfil', 'radio_chopper', 'radio_mission', 'radio_secured', 'signal_morespins', 'signal_extratime', 'signal_exfil', 'signal_wheelsup', 'signal_stackup', 'signal_breach']) await loadClip(n); })();   // 16 Dec: 12 lip-synced line clips (re-timed HeyGen); every gesture clip has its mouth held shut
const hub = HJ.idle || HJ.cheer;
const heroRig = new Container(); heroLayer.addChild(heroRig);
let hero = null, cur = null, queued = null;
if ((TRACK || LJ.hero) && hub) {
  const sp = new Sprite(ht.idle || ht.cheer); sp.anchor.set(hub.feet[0] / hub.w, hub.feet[1] / hub.h);
  sp.scale.set(LJ.hero ? LJ.hero.h / (hub.feet[1] - hub.top) : 0.88 * (TRACK.height * TS) / (hub.feet[1] - hub.top)); heroRig.addChild(sp);
  if (LJ.hero) heroRig.position.set(LJ.hero.x, LJ.hero.feet);
  hero = { sp };
  cur = hv.idle ? 'idle' : null; if (cur) hv.idle.play().catch(() => {});
}
let cues = [], idleWaiters = [];
function startClip(n, cueList = []) {
  if (cur && hv[cur]) hv[cur].pause();
  cur = n; const v = hv[n]; v.currentTime = 0; v.playbackRate = 1; hero.sp.texture = ht[n]; v.play().catch(() => {});
  cues = cueList.map((c) => ({ ...c, done: false }));
  v.onended = () => {
    cues = [];
    if (queued) { const q = queued; queued = q.next || null; startClip(q.n, q.cues); return; }   // a win that came while he was busy plays straight after, no cut
    if (hv.idle) { cur = 'idle'; hero.sp.texture = ht.idle; hv.idle.currentTime = 0; hv.idle.play().catch(() => {}); } else cur = null;
    const w = idleWaiters; idleWaiters = []; w.forEach((f) => f());
  };
}
function stepCues() { if (!cur || cur === 'idle' || !cues.length) return; const t = hv[cur].currentTime; for (const c of cues) if (!c.done && t >= c.t) { c.done = true; c.fn(); } }
const heroBusy = () => cur && cur !== 'idle';
const heroIdle = () => (heroBusy() ? new Promise((r) => idleWaiters.push(r)) : Promise.resolve());
// wait for him to finish, but never longer than `cap` seconds (and not at all in turbo)
const heroSettle = (cap) => (fast() ? Promise.resolve() : Promise.race([heroIdle(), new Promise((r) => setTimeout(r, cap * 1000))]));
function playClip(n, cueList, queue = false) {
  if (!hero || !hv[n]) return false;
  if (heroBusy()) { if (queue) { const q = { n, cues: cueList || [], voiced: !!(cueList && cueList.length) };   // a clip that carries a line or shout is never dropped by a silent one
    if (!queued || (!queued.voiced)) queued = q; else if (!queued.next || (q.voiced && !queued.next.voiced)) queued.next = q; } return false; }
  startClip(n, cueList); return true;
}
// a celebration: the cheer clip with the hooyah on his widest shout (team shout at a Raid / Extraction end); small wins get a silent fist pump
function cheer(kind = 'small') {
  if (kind === 'small') { playClip('pump', [], true); return; }
  const ev = kind === 'team' ? 'hooyah_team' : 'hooyah', l = pickLine(ev);
  const CUE = { hooyah_1: 0.98, hooyah_2: 0.98, hooyah_3: 1.02, hooyah_team: 0.94 };   // v4 pack: YAH lands on his widest shout (1.46 s)
  if (!l) { playClip('pump', [], true); return; }   // never a silent open-mouthed shout (Dave, 16 Dec)
  playClip('cheer', [{ t: CUE[l.f] || 0.98, fn: () => playVo(l.f) }], true);
}
// a hand signal: the event's lip-synced clip (operator lands, drop, the Raid); resolves when the hand comes down (0.8 s)
function signal(ev) {
  const p = new Promise((res) => {
    const clip = say(ev);
    if (clip && clip !== 'line' && hv[clip]) { cues.push({ t: 0.8, fn: res, done: false }); setTimeout(res, 2500); }
    else res();   // 16 Dec: no silent hand-signal clip (its HeyGen mouth talks); he stays at rest
  });
  return fast() ? Promise.resolve() : p;
}
let TM = null, TMR = null;
const smoothTrack = (R) => { const n = TRACK.m.length; return TRACK.m.map((_, i) => { const acc = [0, 0, 0, 0, 0, 0]; let c = 0; for (let j = -R; j <= R; j++) { const w = R + 1 - Math.abs(j), r = TRACK.m[(i + j + n) % n]; for (let q = 0; q < 6; q++) acc[q] += r[q] * w; c += w; } return acc.map((v) => v / c); }); };
if (TRACK) { TM = smoothTrack(2); TMR = TM; }
let swayT = 0;
function heroFollow() {
  if (!hero) return;
  if (!TRACK) { swayT += 1 / 60; heroRig.position.y = LJ.hero.feet + Math.sin(swayT * 1.1) * 3; heroRig.rotation = Math.sin(swayT * 0.8) * 0.012; return; }
  const t = vFrame * TRACK.fps, i0 = Math.floor(t) % TM.length, i1 = (i0 + 1) % TM.length, f = t - Math.floor(t);
  const m = TM[i0].map((v, q) => v + (TM[i1][q] - v) * f), ax = TRACK.anchor[0], ay = TRACK.anchor[1] + (+Q.get('sink') || 12);   // 16 Dec (Dave: left boot hovering above the tube): stand him 12 video px lower so both soles tuck behind the tube's top edge
  const px = m[0] * ax + m[1] * ay + m[2], py = m[3] * ax + m[4] * ay + m[5];
  const [dx, dy] = toDesign(px, py); heroRig.position.set(dx, dy);
  heroRig.rotation = Math.atan2(m[3], m[0]); heroRig.scale.set(Math.hypot(m[0], m[3]));
  if (occMask) { const r = TMR[i0].map((v, q) => v + (TMR[i1][q] - v) * f); const mx = new Matrix(r[0], r[3], r[1], r[4], r[2], r[5]); occMask.setFromMatrix(mx); if (sprayMask) sprayMask.setFromMatrix(mx); }
}
let occMask = null, sprayMask = null;
if (TRACK && TRACK.front && hero) {
  const occ = new Container(); occ.visible = false; heroLayer.addChild(occ); occ.position.set(-VOX, -VOY); occ.scale.set(TS);   // 16 Dec: hidden until the check below has picked a working texture (no black block at start on software graphics)
  const vt = new Texture({ source: new VideoSource({ resource: video, autoPlay: false }) });
  const vsp = new Sprite(vt); vsp.width = TRACK.w; vsp.height = TRACK.h; occ.addChild(vsp);
  // 16 Dec (asset audit): the tube's top edge fades over ~5 px instead of a hard polygon cut, which left a thin light seam along the tube by his boots
  const omc = document.createElement('canvas'); omc.width = TRACK.w; omc.height = TRACK.h; const omx = omc.getContext('2d'); omx.fillStyle = '#fff';
  omx.globalCompositeOperation = 'lighter'; omx.globalAlpha = 1 / 6;
  for (let d = 0; d < 6; d++) { omx.beginPath(); TRACK.front.forEach(([x, y], i) => { const yy = y + (y < 700 ? d - 1 : 0); i ? omx.lineTo(x, yy) : omx.moveTo(x, yy); }); omx.closePath(); omx.fill(); }
  occMask = new Sprite(Texture.from(omc)); occ.addChild(occMask); vsp.mask = occMask;
  if (Q.get('occtint')) vsp.tint = 0xff3030;   // debug: show the redrawn boat edge in red
  const BH = +Q.get('bh') || 90, top = TRACK.front.filter((q) => q[1] < 700), band = [...top.map(([x, y]) => [x, y - BH]), ...top.slice().reverse().map(([x, y]) => [x, y + 2])];
  const ssp = new Sprite(vt); ssp.width = TRACK.w; ssp.height = TRACK.h; occ.addChild(ssp);
  const FKLO = (+Q.get('fklo') || 0.22).toFixed(3), FKHI = (+Q.get('fkhi') || 0.38).toFixed(3);   // foam key edge (tunable for testing)
  const foam = `in vec2 vTextureCoord; out vec4 finalColor; uniform sampler2D uTexture;
void main() { vec4 c = texture(uTexture, vTextureCoord); vec3 r = c.a > 0.0 ? c.rgb / c.a : c.rgb;
  float foam = 3.0 * r.r + 3.0 * r.g - 4.4; float water = smoothstep(0.15, 0.28, r.b - r.r) * smoothstep(0.22, 0.36, r.b);
  float a = smoothstep(${FKLO}, ${FKHI}, max(foam, water)) * c.a; finalColor = vec4(r * a, a); }`;
  const cm = new Filter({ glProgram: GlProgram.from({ vertex: defaultFilterVert, fragment: foam, name: 'foam-key' }) }); ssp.filters = [cm];
  const mc = document.createElement('canvas'); mc.width = TRACK.w; mc.height = TRACK.h; const mx = mc.getContext('2d');
  // the foam band fades in over its top 44 px, following the boat's curve, and its sides are softened by drawing it at quarter size and scaling
  // up (no canvas blur filter: Safari ignores ctx.filter, which left a hard straight cut and see-through blocks over his boots on wave hits)
  const FE = +Q.get('fe') || 44, ST = 12, RS = 4, sc = document.createElement('canvas'); sc.width = Math.ceil(TRACK.w / RS); sc.height = Math.ceil(TRACK.h / RS);
  const sx = sc.getContext('2d'); sx.scale(1 / RS, 1 / RS); sx.fillStyle = '#fff'; sx.globalCompositeOperation = 'lighter'; sx.globalAlpha = 1 / ST;
  for (let d = 0; d < ST; d++) { const o = ((d + 0.5) * FE) / ST; sx.beginPath(); top.forEach(([x, y], i) => (i ? sx.lineTo(x, y - BH + o + 14) : sx.moveTo(x, y - BH + o + 14))); top.slice().reverse().forEach(([x, y]) => sx.lineTo(x, y + 16)); sx.closePath(); sx.fill(); }
  mx.imageSmoothingEnabled = true; mx.imageSmoothingQuality = 'high'; mx.drawImage(sc, 0, 0, TRACK.w, TRACK.h);
  sprayMask = new Sprite(Texture.from(mc)); occ.addChild(sprayMask); ssp.mask = sprayMask;
  // some machines (no graphics chip / software WebGL) upload the video as black: then the boat's front edge became a black block.
  // Check once it plays; if black, feed both sprites from a 2D-canvas copy of the frame instead (Dave, 16 Dec 2026).
  // (16 Dec) The check renders a throwaway copy into its own small texture, never the live sprite: reading the live one
  // took it out of the scene, so the boat edge vanished and his boots stood on top of the tube.
  const checkWhenPlaying = () => { if (video.readyState >= 2 && video.currentTime > 0.04) occCheck(); else setTimeout(checkWhenPlaying, 80); };
  setTimeout(checkWhenPlaying, 80);
  function occCheck() {
    let probe = null, rt = null;
    try {
      probe = new Sprite(vt); probe.width = 64; probe.height = 64; rt = RenderTexture.create({ width: 64, height: 64 });
      app.renderer.render({ container: probe, target: rt, clear: true });
      const px = app.renderer.extract.pixels(rt).pixels;
      let sum = 0; for (let i = 0; i < px.length; i += 4) sum += px[i] + px[i + 1] + px[i + 2];
      if (sum / (px.length / 4) > 6) return;
      const cc = document.createElement('canvas'); cc.width = video.videoWidth; cc.height = video.videoHeight; const cx = cc.getContext('2d');
      const ct = Texture.from(cc); vsp.texture = ct; ssp.texture = ct; vsp.width = ssp.width = TRACK.w; vsp.height = ssp.height = TRACK.h;
      app.ticker.add(() => { cx.drawImage(video, 0, 0); ct.source.update(); });
    } catch (e) { console.warn('boat-edge check failed', e); }
    finally { if (probe) probe.destroy(); if (rt) rt.destroy(true); occ.visible = true; }
  }
}
function heroHand() { if (!hero) return stage.toGlobal({ x: W * 0.1, y: H * 0.2 }); const k = hero.sp.scale.x; return heroRig.toGlobal({ x: (115 * hub.w / 480 - hub.feet[0]) * k, y: (195 * hub.h / 945 - hub.feet[1]) * k }); }   // the fist, in clip pixels of the 480x945 cut, so any clip size works

// ---------- reels ----------
const cellXY = (c, r) => [B.x + c * (B.cell + B.gap) + B.cell / 2, B.y + r * (B.cell + B.gap) + B.cell / 2];
const SC = B.cell / 240;
function makeSym(s, c, r) {
  const m = SYMJ[s], sp = new Sprite(frames[s][0]), k = SC / (m.res || 1); sp.fr = frames[s];   // a sprite keeps the atlas set it was made with
  if (m.n) sp.anchor.set(m.ax, m.ay); else sp.anchor.set((m.tx + m.tw / 2) / m.fw, (m.ty + m.th / 2) / m.fh); sp.scale.set(k);
  const [x, y] = cellXY(c, r); sp.position.set(x, y); sp.sym = s; sp.base = k; sp.row = r; reelLayer.addChild(sp); return sp;
}
let grid = Array.from({ length: 6 }, () => Array(4).fill(null)), sprites = Array.from({ length: 6 }, () => Array(4).fill(null));
const anims = new Set();
function playFrames(sp, fps = 13, loops = 1) {
  return new Promise((res) => { const fr = sp.fr && sp.fr.length > 1 ? sp.fr : (BASEF[sp.sym] || sp.fr || frames[sp.sym]); const n = fr.length * loops; anims.add({ sp, fr, fps, t: 0, n, res }); });
}
function stepAnims(dt) { for (const a of anims) { if (a.sp.destroyed) { anims.delete(a); a.res(); continue; } a.t += dt; const i = Math.floor(a.t * a.fps); if (i >= a.n) { a.sp.texture = a.fr[0]; anims.delete(a); a.res(); } else a.sp.texture = a.fr[i % a.fr.length]; } }

let goN = 0;   // GO buttons landed this spin: each lock-on rings higher
async function dropIn(g, held = []) { goN = 0; // a full spin: each reel is one strip; a small wind-up, then the new symbols push the old ones down and out
  // held: cells of operators carried in the Raid; they stay on their squares while everything else falls past them
  const STEP = B.cell + B.gap, FALL = 4 * STEP, heldSet = new Set(held);
  const cols = []; let tension = 0, goSeen = 0; antiN = 0;
  for (let c = 0; c < 6; c++) {
    const olds = [], news = [];
    for (let r = 0; r < 4; r++) {
      if (heldSet.has(c * 4 + r) && sprites[c][r]) { topLayer.addChild(sprites[c][r]); continue; }
      if (sprites[c][r]) olds.push(sprites[c][r]);
      const sp = makeSym(g[c][r], c, r); sp.home = sp.y; sp.y -= FALL; news.push(sp); sprites[c][r] = sp;
    }
    // anticipation: two GO buttons are already down, so every later reel holds back, rumbles and lands slowly
    const tense = goSeen >= 2; if (tense) tension += fast() ? 0.25 : 0.7;
    goSeen += g[c].filter((x) => x === 's_go').length;
    const all = [...olds, ...news], d = c * 0.11 + tension;   // 110 ms apart: at 70 ms the six reel stops blurred into one thud (listens 2-4)
    cols.push((async () => {
      await wait(d - (tense ? (fast() ? 0.25 : 0.7) : 0));
      if (tense) await anticipate(c, fast() ? 0.25 : 0.7);
      await Promise.all(all.map((sp) => tween(sp, { y: sp.y - B.cell * 0.1 }, 0.08, ease.out)));
      for (const sp of all) sp.scale.y = sp.base * 1.1;
      const tgt = all.map((sp) => sp.y + FALL + B.cell * 0.1);
      await Promise.all(all.map((sp, k) => tween(sp, { y: tgt[k] }, tense ? 0.36 : 0.24, ease.in)));
      for (const sp of olds) sp.destroy();
      sfx('land', 0.7, 0.92 + c * 0.03); landKick(c);
      news.forEach((sp, r) => { sp.y = sp.home; sp.scale.set(sp.base * 1.06, sp.base * 0.84); tween(sp.scale, { x: sp.base, y: sp.base }, 0.22, ease.back, (3 - r) * 0.02); if (sp.sym === 's_go' || /^(h|w_)/.test(sp.sym)) playFrames(sp, 14); }); dustAt(c);
      if (news.some((sp) => sp.sym === 's_go')) { goN++; sfx('golock', 1, 1 + 0.09 * (goN - 1)); for (const sp of news) if (sp.sym === 's_go') burstAt(sp.x, sp.y, 0.5); }
      await wait(0.1);
    })());
  }
  grid = g.map((c) => c.slice()); await Promise.all(cols);
  for (const cell of held) { const [c, r] = cellRC(cell); if (sprites[c][r]) reelLayer.addChild(sprites[c][r]); }
}
// the tension beat before a reel that could land the third GO: the landed GO buttons pulse, the frame hums, he raises the binoculars
let antiN = 0;
async function anticipate(c, secs) {
  if (antiN++ === 0 && !heroBusy()) playClip('binoc');
  const gos = []; for (let k = 0; k < c; k++) for (let r = 0; r < 4; r++) if (grid[k] && sprites[k][r] && sprites[k][r].sym === 's_go') gos.push(sprites[k][r]);
  const [x] = cellXY(c, 0); const glow = new Graphics().rect(x - B.cell / 2, B.y, B.cell, B.h).fill({ color: 0xffb020, alpha: 0.22 }); fxLayer.addChild(glow);
  let el = 0, k = 0; sfx('riser', 0.9, 1 + 0.04 * (c - 3));
  while (el < secs) { if (k++ % 3 === 0) { sfx('lamp', 0.3, 0.7 + 0.1 * c); for (const sp of gos) { playFrames(sp, 18); tween(sp.scale, { x: sp.base * 1.18, y: sp.base * 1.18 }, 0.08, ease.out).then(() => tween(sp.scale, { x: sp.base, y: sp.base }, 0.14, ease.back)); } } rattle.x = (k % 2 ? 1 : -1) * B.cell * 0.012; glow.alpha = 0.6 + 0.4 * Math.sin(el * 20); await wait(0.06); el += 0.06; }
  rattle.x = 0; glow.destroy();
}
function dustAt(c) { const [x] = cellXY(c, 3); if (BURST) { const sp = new Sprite(BURST[2] || BURST[0]); sp.anchor.set(0.5, 0.2); sp.position.set(x, B.y + B.h); sp.alpha = 0.55; sp.scale.set((B.cell * 0.9) / BURST[0].width, (B.cell * 0.45) / BURST[0].width); fxLayer.addChild(sp); tween(sp, { alpha: 0 }, 0.35, ease.out).then(() => sp.destroy()); } }
let ambT = 1.2;
function ambient(dt) {
  if ((ambT -= dt) > 0) return; ambT = 1.5 + rnd() * 1.4;
  const pool = []; for (let c = 0; c < 6; c++) for (let r = 0; r < 4; r++) { const sp = sprites[c][r]; if (sp && !sp.destroyed) { if (sp.tint !== 0xffffff) return; } if (sp && !sp.destroyed && sp.parent === reelLayer && Math.abs(sp.scale.y - sp.base) < 1e-4 && Math.abs(sp.y - cellXY(c, r)[1]) < 1 && /^(h|m|w_|s_)/.test(sp.sym) && ![...anims].some((a) => a.sp === sp)) pool.push(sp); }
  if (!pool.length) return; const sp = pool[Math.floor(rnd() * pool.length)]; playFrames(sp, 12);
  const b = sp.base; tween(sp.scale, { x: b * 1.06, y: b * 1.06 }, 0.18, ease.out).then(() => tween(sp.scale, { x: b, y: b }, 0.3, ease.back));
}
function landKick() { rattle.y = 3; tween(rattle, { y: 0 }, 0.12, ease.out); }

// ---------- effects ----------
function blastAt(x, y, scale = 1) {
  if (!BLAST) return burstAt(x, y, scale);
  const sp = new Sprite(BLAST[0]); sp.anchor.set(0.5); sp.position.set(x, y); sp.scale.set((B.cell * 2.5 * scale) / BLAST[0].width); sp.rotation = rnd() * 0.5 - 0.25; fxLayer.addChild(sp);
  anims.add({ sp, fr: BLAST, fps: 24, t: 0, n: BLAST.length, res: () => sp.destroy() }); tween(sp, { alpha: 0 }, 0.3, ease.in, 0.38);
}
function burstAt(x, y, scale = 1) {
  if (!BURST) return;
  const sp = new Sprite(BURST[0]); sp.anchor.set(0.5); sp.position.set(x, y); sp.scale.set((B.cell * 1.5 * scale) / BURST[0].width); sp.rotation = rnd() * 0.6 - 0.3; fxLayer.addChild(sp);
  anims.add({ sp, fr: BURST, fps: 22, t: 0, n: BURST.length, res: () => sp.destroy() });
}
async function rattleHard(px = 10) { for (const d of [px, -px * 0.7, px * 0.4, 0]) await tween(rattle, { x: d }, 0.04, ease.lin); }
function popText(t) { const s = t._base || 1; t.scale.set(s * 1.6); return tween(t.scale, { x: s, y: s }, 0.35, ease.back); }
async function flyTo(from, to, dur = 0.34) {
  const t0 = SPARK ? SPARK[0] : BURST ? BURST[0] : null; if (!t0) return wait(dur);
  sfx('whoosh', 0.8); const a = stage.toLocal(from); const sp = new Sprite(t0); sp.anchor.set(0.5); sp.scale.set((B.cell * 0.6) / t0.width); fxLayer.addChild(sp); sp.position.set(a.x, a.y);
  const fr = SPARK || BURST; let k = 0; const iv = setInterval(() => { if (!sp.destroyed) sp.texture = fr[(++k) % Math.min(fr.length, 4)]; }, 45);
  const mid = { x: (a.x + to.x) / 2, y: Math.min(a.y, to.y) - B.cell * 1.2 }; const o = { t: 0 };
  await new Promise((res) => { tweens.add({ o, to: { t: 1 }, from: { t: 0 }, dur, e: ease.io, t: 0, res }); const f = () => { if (sp.destroyed) return; const t = o.t, u = 1 - t; sp.x = u * u * a.x + 2 * u * t * mid.x + t * t * to.x; sp.y = u * u * a.y + 2 * u * t * mid.y + t * t * to.y; if (t < 1) requestAnimationFrame(f); }; f(); });
  clearInterval(iv); sp.destroy();
}

// ---------- money (integer cents; book amounts are tenths of the base bet) ----------
const BETS = [10, 20, 40, 60, 80, 100, 200, 400, 600, 800, 1000, 2000, 5000, 10000];   // cents
const saved = (() => { try { return JSON.parse(sessionStorage.getItem('hooyah_state') || 'null'); } catch (e) { return null; } })();
sessionStorage.removeItem('hooyah_state');
let balanceC = saved ? saved.balanceC : 100000, betI = saved ? saved.betI : 5, roundC = 0, mult = 1;
// on Engine: the bet levels, default level and balance are the server's (micro-units -> hundredths)
if (AUTH) {
  const cf = AUTH.config || {}, bl = cf.betLevels, lo = cf.minBet ? cf.minBet / 1e4 : 0, hi = cf.maxBet ? cf.maxBet / 1e4 : Infinity;
  if (bl && bl.length) BETS.splice(0, 99, ...bl.map((v) => v / 1e4));
  const inR = BETS.filter((v) => v >= lo - 1e-9 && v <= hi + 1e-9); if (inR.length) BETS.splice(0, 99, ...inR);   // the server's min / max bet (guideline 242)
  if (AUTH.balance) balanceC = AUTH.balance.amount / 1e4;
  const d = AUTH.config && AUTH.config.defaultBetLevel; if (!saved) { betI = 0; if (d) BETS.forEach((v, j) => { if (Math.abs(v - d / 1e4) < Math.abs(BETS[betI] - d / 1e4)) betI = j; }); }
  betI = Math.min(betI, BETS.length - 1);
}
if (REPLAY) balanceC = 0;
const RUN = { open: false, replay: false, betOverride: null };   // the round in play: left open on the server (end-round due), a replay, its own bet
const betC = () => RUN.betOverride ?? BETS[betI];
const tenthsToC = (t) => (t * betC()) / 10;
// money: the currency's own decimals (BTC 6 etc.), and never rounds a sub-cent amount away: more places are shown until it is exact, up to 6 (guidelines 219, 273)
const money = (c) => { const v = c / 100, k = curOf(), dp = k[1] ?? 2; let mn = dp === 0 && Math.abs(v - Math.round(v)) > 1e-6 ? 2 : dp, mx = Math.max(mn, dp);
  while (mx < 6 && v !== 0 && Math.abs(v * 10 ** mx - Math.round(v * 10 ** mx)) > 1e-6) mx++;
  return (k[0] || '') + v.toLocaleString('en-US', { minimumFractionDigits: mn, maximumFractionDigits: mx }) + (k[2] ? ' ' + k[2] : ''); };
fitVal('panel_bal', money(balanceC)); fitVal('panel_bet', money(betC())); fitVal('panel_win', money(0));
let winTween = null;
function countWin(toC) {   // the WIN window counts up to the round's total so far
  const t0 = vals.panel_win, o = { v: roundC }; roundC = toC; if (winTween) winTween.stop = true;
  const me = { stop: false }; winTween = me;
  tweens.add({ o, to: { v: toC }, from: { v: o.v }, dur: 0.45, e: ease.out, t: 0, res: () => {} });
  const tick = () => { if (me.stop) return; fitVal('panel_win', money(Math.round(o.v))); if (Math.abs(o.v - toC) > 0.5) requestAnimationFrame(tick); else { fitVal('panel_win', money(toC)); popText(t0); } };
  tick();
}
function setMult(m) { if (m === mult) return; if (m > mult && m > 1) sfx('multup', 0.85, 1 + 0.03 * Math.min(m, 10)); mult = m; multT.text = 'x' + m; popText(multT); }
function lamps(n) { if (gauge) { const was = gauge.target; gauge.target = GAUGE_AT[Math.min(n, NLAMP)]; if (gauge.target > was) gauge.kick(2.2); if (n >= NLAMP) burstAt(B.dial[0], B.dial[1], 0.5); } lampOff.forEach((s, i) => { const on = i < n; if (on && s.visible) { s.visible = false; sfx('lamp', 0.6); const [x, y] = [LJ.board.lamps[i][0], LJ.board.lamps[i][1]]; burstAt(x, y, 0.35); } if (!on) s.visible = true; }); }

// ---------- one tumble's win: lift, own animation, amount on the reels, burst, settle (book cells and amount) ----------
async function showWins(cells, cents) {
  const lifted = cells.map((cell) => { const [c, r] = cellRC(cell); const sp = sprites[c][r]; topLayer.addChild(sp); return sp; });
  for (const sp of reelLayer.children) sp.tint = 0x5c5c66;
  await Promise.all(lifted.map((sp, k) => Promise.all([tween(sp.scale, { x: sp.base * 1.24, y: sp.base * 1.24 }, 0.16, ease.back, k * 0.015),
    tween(sp, { rotation: (k % 2 ? 1 : -1) * 0.07 }, 0.08, ease.out, k * 0.015).then(() => tween(sp, { rotation: 0 }, 0.18, ease.back))])));
  const xs = lifted.map((s) => s.x), ys = lifted.map((s) => s.y);
  const amt = label(B.cell * 0.62, 0xffe27a); amt.anchor.set(0.5); amt.text = money(cents);
  amt.position.set((Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2); amtLayer.addChild(amt); popText(amt);
  sfx('hit', 1, 1 + 0.055 * Math.min(chainN++, 8)); if (cents >= 5 * betC()) sfx('win', 0.75); cheer('small');   // each tumble in a chain hits higher
  await Promise.all(lifted.map((sp) => playFrames(sp, 20, 1)));
  for (const sp of lifted) {
    if (isOp(sp.sym)) { tween(sp.scale, { x: sp.base, y: sp.base }, 0.15, ease.out); reelLayer.addChild(sp); continue; }
    blastAt(sp.x, sp.y); tween(sp.scale, { x: sp.base * 1.35, y: sp.base * 1.35 }, 0.06, ease.out).then(() => tween(sp.scale, { x: sp.base * 0.1, y: sp.base * 0.1 }, 0.14, ease.in)).then(() => sp.destroy());
  }
  sfx('burst', 0.7); rattleHard(B.cell * 0.05); countWin(roundC + cents);
  await wait(0.16); tween(amt, { alpha: 0, y: amt.y - B.cell * 0.4 }, 0.3, ease.in).then(() => amt.destroy());
  for (const cell of cells) { const [c, r] = cellRC(cell); if (!isOp(grid[c][r])) { grid[c][r] = null; sprites[c][r] = null; } }
}
// the book's drop: operators hold their squares, the rest slide down, the new symbols (top to bottom) fall in from above
async function gravity(drop) {
  for (const sp of reelLayer.children) sp.tint = 0xffffff;
  const moves = [];
  for (let c = 0; c < 6; c++) {
    const keep = []; for (let r = 3; r >= 0; r--) if (grid[c][r] && !isOp(grid[c][r])) keep.push([grid[c][r], sprites[c][r]]);
    const slots = []; for (let r = 3; r >= 0; r--) if (!isOp(grid[c][r])) slots.push(r);
    const col = grid[c].map((s) => (isOp(s) ? s : null)), sc = sprites[c].map((sp, r) => (isOp(grid[c][r]) ? sp : null));
    let j = 0;
    for (const r of slots) { if (j >= keep.length) break; const [s, sp] = keep[j++]; col[r] = s; sc[r] = sp; if (sp.row !== r) { const [, y] = cellXY(c, r); moves.push(tween(sp, { y }, 0.24, ease.bounce)); } }
    const free = slots.slice(j).sort((a, b) => a - b), neu = drop[c].split('');
    if (neu.length !== free.length) throw new Error('drop does not fit reel ' + c);
    free.forEach((r, k) => { const s = SYM[neu[k]]; col[r] = s; const sp = makeSym(s, c, r); const y = sp.y; sp.y = B.y - B.cell * (free.length - k) - B.gap * (free.length - k); sc[r] = sp; moves.push(tween(sp, { y }, 0.28, ease.bounce, 0.05 + c * 0.03)); });
    grid[c] = col; sprites[c] = sc;
  }
  for (let c = 0; c < 6; c++) for (let r = 0; r < 4; r++) if (sprites[c][r]) sprites[c][r].row = r;
  if (moves.length) setTimeout(() => sfx('land', 0.4, 1.25), 230 / SPEED)   // the refill is lighter than a reel stop;
  await Promise.all(moves);
}
// every operator steps one reel left at once (a beat of its own); the square stepped onto is cleared; each Leader step adds +1
async function operatorMoves(moves, multAfter) {
  if (!moves || !moves.length) return;
  const movers = moves.map(([from, to, op]) => { const [c, r] = cellRC(from); return { sp: sprites[c][r], to, op }; });
  for (const [from] of moves) { const [c, r] = cellRC(from); grid[c][r] = null; sprites[c][r] = null; }
  const anim = [];
  for (const m of movers) {
    const sp = m.sp; if (!sp) continue; topLayer.addChild(sp);
    if (m.to < 0) { // off reel 1: he or she leaves the grid
      anim.push(Promise.all([tween(sp, { x: sp.x - (B.cell + B.gap), alpha: 0 }, 0.34, ease.io), tween(sp, { y: sp.y - B.cell * 0.35 }, 0.17, ease.out).then(() => tween(sp, { y: sp.y }, 0.17, ease.in))]).then(() => sp.destroy()));
      continue;
    }
    const [c, r] = cellRC(m.to), [x, y] = cellXY(c, r), old = sprites[c][r];
    if (old && !isOp(grid[c][r])) { burstAt(old.x, old.y, 0.7); old.destroy(); }
    grid[c][r] = SYM[m.op]; sprites[c][r] = sp;
    anim.push(Promise.all([tween(sp, { x }, 0.3, ease.io), tween(sp, { y: y - B.cell * 0.35 }, 0.15, ease.out).then(() => tween(sp, { y }, 0.15, ease.in))]).then(() => { reelLayer.addChild(sp); sp.row = r; }));
  }
  await Promise.all(anim); sfx('step', 0.8); rattleHard(B.cell * 0.04); landKick();
  // each Leader step: a spark flies from the Leader's hand to the multiplier plaque, which pops
  const leads = movers.filter((m) => m.op === 'X').length;
  for (let k = 0; k < leads; k++) { await flyTo(heroHand(), { x: LJ.mult.cx, y: LJ.mult.cy }); setMult(Math.min(mult + 1, multAfter)); burstAt(LJ.mult.cx, LJ.mult.cy, 0.5); }
  setMult(multAfter);
  for (const m of movers) if (m.to >= 0 && m.sp && !m.sp.destroyed) playFrames(m.sp, 14);
}
// Demolitions blows the 3x3 block around her new square: those symbols leave without paying
async function blasts(list) {
  if (!list || !list.length) return;
  for (const [cell, cells] of list) {
    const [c, r] = cellRC(cell), [x, y] = cellXY(c, r), d = sprites[c][r];
    if (d) { playFrames(d, 18); tween(d.scale, { x: d.base * 1.2, y: d.base * 1.2 }, 0.1, ease.out).then(() => tween(d.scale, { x: d.base, y: d.base }, 0.25, ease.back)); }
    sfx('thud', 0.9); sfx('burst', 0.8); blastAt(x, y, 1.5); rattleHard(B.cell * 0.08);
    await wait(0.12);
    for (const bc of cells) { const [cc, rr] = cellRC(bc), sp = sprites[cc][rr]; if (!sp) continue; blastAt(sp.x, sp.y, 0.8); tween(sp.scale, { x: sp.base * 0.1, y: sp.base * 0.1 }, 0.16, ease.in).then(() => sp.destroy()); grid[cc][rr] = null; sprites[cc][rr] = null; }
    await wait(0.3);
  }
}
// an operator drops onto a square (Intel full: from the gauge; HOT_ZONE: from above)
async function opDrop(cell, op, fromGauge, ev = 'op_drop') {
  const [c, r] = cellRC(cell), [x, y] = cellXY(c, r), key = SYM[op];
  if (ev) await signal(ev);
  const d = makeSym(key, c, r); topLayer.addChild(d); d.y = y - B.cell * 3; d.scale.set(d.base * 1.3);
  await flyTo(stage.toGlobal(fromGauge && B.dial ? { x: B.dial[0], y: B.dial[1] } : { x, y: B.y - B.cell }), { x, y: B.y }, 0.35);
  await Promise.all([tween(d, { y }, 0.32, ease.bounce), tween(d.scale, { x: d.base, y: d.base }, 0.32, ease.out)]);
  const old = sprites[c][r]; if (old && old !== d) { burstAt(old.x, old.y, 0.7); old.destroy(); }
  reelLayer.addChild(d); grid[c][r] = key; sprites[c][r] = d; sfx('boom', 0.6, 1.15); sfx('golock', 0.95, 0.85); sfx('thud', 0.7); burstAt(x, y, 0.8); rattleHard(B.cell * 0.07);
  await playFrames(d, 18);
}
async function intelFull() {
  sfx('gauge', 1); gauge && gauge.kick(5); rattleHard(B.cell * 0.03); say('intel');
  const t = label(B.cell * 0.5, 0xffc23a); t.text = 'OPERATOR DROP!'; t.anchor.set(0.5); t.position.set(B.x + B.w / 2, B.y + B.h * 0.5); t.scale.set(0.2); fxLayer.addChild(t);
  tween(t.scale, { x: 1, y: 1 }, 0.35, ease.back);
  for (let k = 0; k < 3; k++) { lampOff.forEach((l) => (l.visible = true)); await wait(0.1); lampOff.forEach((l) => (l.visible = false)); sfx('lamp', 0.55); LJ.board.lamps.forEach(([x, y]) => burstAt(x, y, 0.3)); await wait(0.15); }
  await wait(0.25);
  tween(t, { y: B.y + B.cell * 0.32 }, 0.35, ease.out); tween(t.scale, { x: 0.62, y: 0.62 }, 0.35, ease.out);
  return t;
}

// =====================================================================================================================================
// STAGE 5: THE RAID, EXTRACTION, big wins and the bonus modes. Scene clips, cut-outs and mode books are streamed only when needed.
// =====================================================================================================================================
const SA = A + 'scenes/';
const TESTFAST = +(Q.get('speed') || 1) > 2;            // the unattended checks run sped up: cutscene clips are skipped there
const lazy = {};
const texL = (n) => (lazy[n] ||= Assets.load(SA + n + '.webp'));
let skipNow = false;
// ---------- background scenes (looping clips laid exactly over the base scene) and full-screen cutscenes ----------
video.style.transition = 'opacity .45s';
const sceneVids = {};
function sceneVideo(kind) {
  if (sceneVids[kind]) return sceneVids[kind];
  const v = document.createElement('video'); v.crossOrigin = 'anonymous'; v.className = 'scene'; v.muted = true; v.loop = true; v.playsInline = true; v.preload = 'auto';
  v.poster = SA + kind + '_' + LAYOUT + '_poster.webp'; v.src = SA + kind + '_' + LAYOUT + '_loop.mp4';
  Object.assign(v.style, { position: 'absolute', objectFit: 'fill', pointerEvents: 'none', opacity: 0, transition: 'opacity .45s', ...vidBox });
  document.body.insertBefore(v, app.canvas);
  const ready = new Promise((res) => { v.addEventListener('loadeddata', res, { once: true }); v.addEventListener('error', res, { once: true }); setTimeout(res, 6000); });
  return (sceneVids[kind] = { v, ready });
}
const cuts = {};
function preCut(name) {
  if (cuts[name]) return cuts[name];
  const v = document.createElement('video'); v.crossOrigin = 'anonymous'; v.muted = true; v.playsInline = true; v.preload = 'auto'; v.src = SA + name + '_' + LAYOUT + '.mp4';
  Object.assign(v.style, { position: 'fixed', left: 0, top: 0, width: '100%', height: '100%', objectFit: 'cover', pointerEvents: 'none', opacity: 0, zIndex: 5, transition: 'opacity .2s', background: '#000' });
  document.body.appendChild(v);
  const ready = new Promise((res) => { v.addEventListener('loadeddata', res, { once: true }); v.addEventListener('error', res, { once: true }); setTimeout(res, 6000); });
  return (cuts[name] = { v, ready });
}
// plays a ~2 s cutscene full screen (a tap skips it); resolves while the clip still covers the screen and returns the function that lifts it
async function playCut(name, hits = []) {
  if (TESTFAST) return () => {};
  const c = preCut(name); await Promise.race([c.ready, wait(3)]);
  const v = c.v; v.currentTime = 0; v.style.opacity = 1; skipNow = false;
  try { await v.play(); } catch (e) {}
  const timers = hits.map(([t, f]) => setTimeout(f, t * 1000));
  const t0 = performance.now();
  await new Promise((res) => { const f = () => { if (skipNow || v.ended || performance.now() - t0 > 3200) return res(); requestAnimationFrame(f); }; f(); });
  timers.forEach(clearTimeout); skipNow = false;
  return () => { v.style.opacity = 0; setTimeout(() => v.pause(), 250); };
}
let scene = 'base';
function setScene(kind) {
  for (const k in sceneVids) { const sv = sceneVids[k].v; if (k === kind) { sv.style.opacity = 1; sv.play().catch(() => {}); } else { sv.style.opacity = 0; setTimeout(() => { if (scene !== k) sv.pause(); }, 500); } }
  if (kind === 'base') { video.style.opacity = 1; video.play().catch(() => {}); } else video.style.opacity = 0;
  heroLayer.visible = kind === 'base' || LAYOUT === 'port';   // on the laptop the Leader rides the boat in the base scene; in the rig he talks on the radio
  scene = kind; musicTo(kind); beds(kind);
}

// ---------- painted plaques: brass (small notes), the Raid and Extraction intro plaques, the ornate total-win plaque ----------
const dim = new Graphics().rect(-W, -H, W * 3, H * 3).fill({ color: 0x05070d, alpha: 0.62 }); dim.alpha = 0; plaqueLayer.addChild(dim);
const PK = {   // y of the three lines and their sizes, as fractions of the plaque's height; w = share of the plaque width text may use
  brass: { tex: () => Promise.resolve(tex.plaque), w: LAYOUT === 'port' ? 0.98 : 0.78, ys: [-0.24, 0.03, 0.29], px: [0.2, 0.26, 0.11], fill: [0x2a1a08, 0xfff2c0, 0x2a1a08], tw: 0.74 },
  raid: { tex: () => texL('intro_plaque_raid'), w: LAYOUT === 'port' ? 1.0 : 0.8, ys: [-0.08, 0.085, 0.22], px: [0.14, 0.1, 0.08], fill: [0xffd65a, 0xffffff, 0xd9ffd0], tw: 0.8 },
  ext: { tex: () => texL('intro_plaque_extraction'), w: LAYOUT === 'port' ? 1.0 : 0.8, ys: [-0.05, 0.11, 0.245], px: [0.14, 0.1, 0.085], fill: [0xffd65a, 0xffffff, 0xd8e6ff], tw: 0.8 },
  total: { tex: () => texL('totalwin_plaque'), w: LAYOUT === 'port' ? 1.0 : 0.84, ys: [-0.085, 0.07, 0.2], px: [0.1, 0.2, 0.065], fill: [0xffd65a, 0xffffff, 0xd8e6ff], tw: 0.76 },
};
const plq = new Container(); plq.position.set(B.x + B.w / 2, B.y + B.h / 2); plq.visible = false; plaqueLayer.addChild(plq);
const plqImg = new Sprite(); plqImg.anchor.set(0.5);
const plqT1 = label(40), plqT2 = label(40), plqT3 = label(40);
for (const t of [plqT1, plqT2, plqT3]) t.anchor.set(0.5);
plq.addChild(plqImg, plqT1, plqT2, plqT3);
let plqKind = null, PH = 100;
async function setPlaqueKind(kind) {
  if (plqKind === kind) return; plqKind = kind; const k = PK[kind], t = await k.tex();
  plqImg.texture = t; plqImg.scale.set((B.w * k.w) / t.width); PH = t.height * plqImg.scale.y;
  [plqT1, plqT2, plqT3].forEach((tx, i) => {
    const px = PH * k.px[i]; tx.style.fontSize = px; tx.style.padding = px * 0.4; tx.style.fill = k.fill[i];
    tx.style.stroke = kind === 'brass' && i !== 1 ? { color: 0xf6dc8e, width: px * 0.06 } : { color: 0x100a04, width: px * 0.14 };
    tx.y = PH * k.ys[i];
  });
}
function plqText(t, s) { t.text = s; t.scale.set(1); const maxW = plqImg.width * PK[plqKind].tw; if (t.width > maxW) t.scale.set(maxW / t.width); t._base = t.scale.x; }
async function plaqueIn(kind, a, b, c) {
  if (kind === 'raid' || kind === 'extraction') sfx('fanfare', 0.8);
  const swap = plq.visible && plqKind !== kind;
  if (swap) await tween(plq.scale, { x: 0.7, y: 0.7 }, 0.12, ease.in);
  await setPlaqueKind(kind);
  plqText(plqT1, a); plqText(plqT2, b); plqText(plqT3, c || '');
  if (!plq.visible || swap) {
    if (!plq.visible) { plq.visible = true; plq.scale.set(0.2); plq.alpha = 0; tween(dim, { alpha: 1 }, 0.25); tween(plq, { alpha: 1 }, 0.15); }
    await tween(plq.scale, { x: 1, y: 1 }, 0.38, ease.back); sfx('thud', 0.8); rattleHard(B.cell * 0.04);
  } else { plq.scale.set(1.08); await tween(plq.scale, { x: 1, y: 1 }, 0.25, ease.back); }
}
async function plaqueOut() { if (!plq.visible) return; tween(dim, { alpha: 0 }, 0.3); await tween(plq.scale, { x: 0.6, y: 0.6 }, 0.22, ease.in); plq.visible = false; }
async function hold(secs) { skipNow = false; let el = 0; while (el < secs && !skipNow) { await wait(0.05); el += 0.05; } skipNow = false; }
async function countUp(t, toC, secs, fmt = money, fromC = 0, tick = false) {
  skipNow = false; let el = 0, last = null; const TK = secs >= 1.2 ? 0.2 : 0.11;   // long count-ups: a rising swell, sparse ticks (the steady rattle read as a Geiger counter)
  if (!tick && secs >= 1.2) sfx('riser', 0.55, 1.1);
  while (el < secs && !skipNow) {
    const v = Math.round(fromC + (toC - fromC) * ease.out(el / secs)); plqText(t, fmt(v));
    if (tick && v !== last) { sfx('tick', 0.9, 0.8 + Math.min(1, v / 50)); t.scale.set(t._base * 1.15); } else t.scale.set(t._base + (t.scale.x - t._base) * 0.8);
    if (!tick && Math.floor(el / TK) !== Math.floor((el - 1 / 30) / TK)) sfx('tick', secs >= 1.2 ? 0.24 : 0.32, 0.85 + 0.45 * el / secs);
    last = v; await wait(1 / 30); el += 1 / 30;
  }
  plqText(t, fmt(toC)); popText(t); skipNow = false; sfx('win', 0.7);
}
// a big word stamped over the reels (THE RAID!, +5 SPINS ...)
async function stamp(text, fill = 0xffc23a, secs = 0.9, size = 0.7) {
  const t = label(B.cell * size, fill); t.text = text; t.anchor.set(0.5); t.position.set(B.x + B.w / 2, B.y + B.h / 2);
  const maxW = B.w * 0.92; t.scale.set(0.2); fxLayer.addChild(t); const k = Math.min(1, maxW / (t.width / 0.2));
  sfx('burst', 0.8); rattleHard(B.cell * 0.06); await tween(t.scale, { x: k, y: k }, 0.32, ease.back);
  await wait(secs); await tween(t, { alpha: 0, y: t.y - B.cell * 0.4 }, 0.3, ease.in); t.destroy();
}

// ---------- big-win emblem with a counting figure (20x BIG, 50x MEGA, 100x EPIC, the cap MAX); it sits over the reels, never on the controls ----------
const emb = new Container(); emb.visible = false; plaqueLayer.addChild(emb);
const embImg = new Sprite(); embImg.anchor.set(0.5); const embTier = label(60, 0xffd65a), embFig = label(80, 0xffffff);
embTier.anchor.set(0.5); embFig.anchor.set(0.5); emb.addChild(embImg, embTier, embFig);
async function bigWin(cents, tier) {
  const t = await texL('bigwin_emblem'); embImg.texture = t;
  const EH = LAYOUT === 'port' ? 600 : B.h * 0.8, k = EH / t.height; embImg.scale.set(k); const EW = t.width * k;
  emb.position.set(B.x + B.w / 2, LAYOUT === 'port' ? B.y + B.h / 2 - 110 : B.y + B.h * 0.45);
  embTier.style.fontSize = EH * 0.11; embTier.style.stroke = { color: 0x100a04, width: EH * 0.012 }; embTier.y = EH * -0.045; embTier.text = tier; embTier.scale.set(1); if (embTier.width > EW * 0.78) embTier.scale.set((EW * 0.78) / embTier.width);
  embFig.style.fontSize = EH * 0.13; embFig.style.stroke = { color: 0x100a04, width: EH * 0.02 }; embFig.style.fill = 0xfff2c0; embFig.y = EH * 0.56;
  const fitFig = (s) => { embFig.text = s; embFig.scale.set(1); const m = LAYOUT === 'port' ? B.w * 0.96 : B.w * 0.8; if (embFig.width > m) embFig.scale.set(m / embFig.width); embFig._base = embFig.scale.x; };
  fitFig(money(0)); emb.visible = true; emb.scale.set(0.15); emb.alpha = 0; emb.rotation = -0.2;
  tween(dim, { alpha: 1 }, 0.25); tween(emb, { alpha: 1, rotation: 0 }, 0.3, ease.out); await tween(emb.scale, { x: 1, y: 1 }, 0.45, ease.back);
  sfx('boom', 0.8); sfx('fanfare', 1); rattleHard(B.cell * 0.08); for (let i = 0; i < 5; i++) burstAt(emb.x + (rnd() - 0.5) * EW, emb.y + (rnd() - 0.5) * EH, 1.2);
  say('big_win');
  const secs = tier === 'BIG WIN' ? 2 : tier === 'MEGA WIN' ? 2.8 : 3.6;
  skipNow = false; let el = 0;
  while (el < secs && !skipNow) { if (Math.floor(el / 0.08) !== Math.floor((el - 1 / 30) / 0.08)) sfx('tick', 0.5, 0.9 + 0.6 * el / secs); fitFig(money(Math.round(cents * ease.out(el / secs)))); emb.scale.set(1 + 0.02 * Math.sin(el * 14)); if (Math.floor(el * 6) !== Math.floor((el - 1 / 30) * 6)) burstAt(emb.x + (rnd() - 0.5) * EW, emb.y + (rnd() - 0.5) * EH * 0.8, 0.7); await wait(1 / 30); el += 1 / 30; }
  fitFig(money(cents)); emb.scale.set(1); popText(embFig); sfx('burst', 0.8); skipNow = false; cheer('big');
  await hold(1.6);
  tween(dim, { alpha: 0 }, 0.3); await tween(emb.scale, { x: 0.5, y: 0.5 }, 0.25, ease.in); emb.visible = false;
}
const tierOf = (x) => (x >= 100 ? 'EPIC WIN' : x >= 50 ? 'MEGA WIN' : x >= 20 ? 'BIG WIN' : null);

// ---------- night-vision squares: the painted NV tile glows under the square, a steel rim and the goggles badge with its x value on top ----------
const nvUnder = new Container(), nvTop = new Container(); nvUnder.eventMode = nvTop.eventMode = 'none';
rattle.addChildAt(nvUnder, rattle.getChildIndex(reelLayer)); rattle.addChildAt(nvTop, rattle.getChildIndex(reelLayer) + 1);
let nvSq = [], nvT = 0;
async function showNV(list) {
  clearNV(); if (!list || !list.length) return;
  const [tg, tf, tb] = await Promise.all([texL('nv_glow'), texL('nv_frame'), texL('nv_goggles')]);
  for (const [cell, val] of list) {
    const [c, r] = cellRC(cell), [x, y] = cellXY(c, r);
    const g = new Sprite(tg); g.anchor.set(0.5); g.width = g.height = B.cell; g.position.set(x, y); g.tint = 0x9dff9d; g.blendMode = 'add'; nvTop.addChild(g);
    const f = new Sprite(tf); f.anchor.set(0.5); f.width = f.height = B.cell + B.gap * 1.5; f.position.set(x, y);
    const bd = new Container(); bd.position.set(x - B.cell * 0.3, y - B.cell * 0.32);
    const gg = new Sprite(tb); gg.anchor.set(0.5); gg.scale.set((B.cell * 0.5) / tb.width);
    const t = label(B.cell * 0.4, 0x9dff6a); t.text = 'x' + val; t.anchor.set(0, 0.5); t.position.set(B.cell * 0.36, B.cell * 0.02);
    bd.addChild(gg); nvTop.addChild(f, bd, t); t.position.set(x + B.cell * 0.02, y - B.cell * 0.3); t.anchor.set(0, 0.5);
    for (const o of [g, f, bd, t]) o.alpha = 0;
    nvSq.push({ cell, val, g, f, bd, t });
  }
  sfx('lamp', 0.9, 1.1);   // the goggles squares light (the goggles whine read as a howl)
  await Promise.all(nvSq.map((q, k) => { q.bd.scale.set(0.2); return Promise.all([tween(q.g, { alpha: 0.5 }, 0.25, ease.out, k * 0.12), tween(q.f, { alpha: 1 }, 0.2, ease.out, k * 0.12), tween(q.bd, { alpha: 1 }, 0.1, ease.out, k * 0.12), tween(q.t, { alpha: 1 }, 0.1, ease.out, k * 0.12), tween(q.bd.scale, { x: 1, y: 1 }, 0.3, ease.back, k * 0.12)]); }));
}
function clearNV() { for (const q of nvSq) for (const o of [q.g, q.f, q.bd, q.t]) o.destroy(); nvSq = []; }
function nvPulse(dt) { nvT += dt; for (const q of nvSq) q.g.alpha = q.g.alpha > 0.2 ? 0.38 + 0.14 * Math.sin(nvT * 5 + q.cell) : q.g.alpha; }
// a win that uses night-vision squares: their badges flare and the sum shows
function nvHit(cells, nvSum) {
  const hit = nvSq.filter((q) => cells.includes(q.cell)); if (!hit.length) return;
  sfx('multup', 0.8, 1.15);
  for (const q of hit) { burstAt(q.bd.x, q.bd.y, 0.6); tween(q.bd.scale, { x: 1.6, y: 1.6 }, 0.12, ease.out).then(() => tween(q.bd.scale, { x: 1, y: 1 }, 0.3, ease.back)); popText(q.t); }
  if (nvSum > 1) { const t = label(B.cell * 0.42, 0x9dff6a); t.text = 'NIGHT VISION x' + nvSum; t.anchor.set(0.5); t.position.set(B.x + B.w / 2, B.y + B.cell * 0.35); fxLayer.addChild(t); popText(t); tween(t, { alpha: 0 }, 0.4, ease.in, 0.9).then(() => t.destroy()); }
}

// ---------- the Raid's own panel: spins counter and the Extraction lamp (helicopter medal lights when Extraction is armed) ----------
const raidHud = new Container(); raidHud.visible = false; raidHud.eventMode = 'none'; stage.addChildAt(raidHud, stage.getChildIndex(fxLayer));
let hudImg = null, hudSpin = null, hudSub = null, hudMedal = null, hudExt = null;
async function buildHud() {
  if (hudImg) return;
  const [tp, tm] = await Promise.all([texL('intro_plaque_raid'), texL('ext_medal')]);
  const port = LAYOUT === 'port', w = port ? 400 : 620;
  hudImg = new Sprite(tp); hudImg.anchor.set(0.5); hudImg.scale.set(w / tp.width); const h = tp.height * hudImg.scale.y;
  hudSpin = label(h * 0.2, 0xffffff); hudSpin.anchor.set(0.5); hudSpin.y = h * 0.03;
  hudSub = label(h * 0.1, 0xd9ffd0); hudSub.anchor.set(0.5); hudSub.y = h * 0.21;
  hudMedal = new Sprite(tm); hudMedal.anchor.set(0.5); hudMedal.scale.set((w * (port ? 0.6 : 0.8)) / tm.width);   // the whole winged badge, uncropped
  hudExt = label(h * (port ? 0.13 : 0.15), 0xffd65a); hudExt.anchor.set(0.5);
  const mh = tm.height * hudMedal.scale.y;
  if (port) { raidHud.position.set(630, 250); hudMedal.position.set(0, -h * 0.5 - mh * 0.28); hudExt.position.set(0, h * 0.62); }   // phone: the badge rides on the plaque's top rail
  else { raidHud.position.set(395, 560); hudMedal.position.set(0, h * 0.5 + 30 + mh / 2); hudExt.position.set(0, h * 0.5 + 60 + mh + 30); }
  raidHud.addChild(hudImg, hudSpin, hudSub, hudExt, hudMedal);
}
function hudSpins(n, total) { hudSpin.text = n ? `SPIN ${n} OF ${total}` : `${total} FREE SPINS`; const m = hudImg.width * 0.78; hudSpin.scale.set(1); if (hudSpin.width > m) hudSpin.scale.set(m / hudSpin.width); hudSpin._base = hudSpin.scale.x; }
function hudExtraction(armed, pop) {
  hudMedal.tint = armed ? 0xffffff : 0x8a8a96; hudMedal.alpha = 1;
  hudExt.text = armed ? 'EXTRACTION ARMED' : '3 GO = +5 SPINS + EXTRACTION'; hudExt.style.fill = armed ? 0xffd65a : 0xc8c8d0;
  hudExt.scale.set(1); const m = LAYOUT === 'port' ? 380 : 640; if (hudExt.width > m) hudExt.scale.set(m / hudExt.width); hudExt._base = hudExt.scale.x;
  hudSub.text = 'OPERATORS AND MULTIPLIER STAY';
  if (pop) { popText(hudExt); const k = hudMedal.scale.x; hudMedal.scale.set(k * 1.5); tween(hudMedal.scale, { x: k, y: k }, 0.4, ease.back); burstAt(raidHud.x + hudMedal.x, raidHud.y + hudMedal.y, 1.2); }
}

// ---------- one round, played from its book: base spins, the Raid, Extraction ----------
const LOSS_CLIPS = ['binoc', 'wipe', 'scan'];   // 16 Dec: radio / watch dropped, their mouths could not be held still cleanly
let lossN = 0;
const stats = { rounds: 0, raids: 0, extractions: 0, retriggers: 0, tumbles: 0, wageredC: 0, paidC: 0, bookC: 0, faults: 0, boardsChecked: 0, maxMult: 1, intelDrops: 0, opSteps: 0, blasts: 0, nvSpins: 0, bigWins: 0, maxWins: 0, byMode: {}, faultLog: [] };
window.__stats = stats;
function logFault(msg) { stats.faults++; if (stats.faultLog.length < 20) stats.faultLog.push(msg); console.error('FAULT', msg); }
async function press(costC) {
  sfx('click', 0.6); await tween(spinBtn.scale, { x: spinBase * 0.88, y: spinBase * 0.88 }, 0.07, ease.out); tween(spinBtn.scale, { x: spinBase, y: spinBase }, 0.25, ease.back);
  balanceC -= costC; fitVal('panel_bal', money(balanceC)); roundC = 0; if (winTween) winTween.stop = true; fitVal('panel_win', money(0));
  if (mult !== 1) { mult = 1; multT.text = 'x1'; } lamps(0); gauge && gauge.kick(1.6); if (queued) { if (queued.voiced) queued.next = null; else queued = null; }   // a waiting shout (big-win line, hooyah) still plays
  spinSaid = 0; chainN = 0; say('spin');
}
async function onSpinEv(e, X) {
  X.spinTumbles = 0; X.intelSpent = false; X.shadow = boardToGrid(e.board);
  if (X.inRaid) { spinSaid = 0; chainN = 0; X.raidN = e.n; hudSpins(e.n, X.raidTotal); popText(hudSpin); setMult(e.mult); }
  await dropIn(boardToGrid(e.board), e.held || []);
  if (e.nv) { stats.nvSpins++; await showNV(e.nv); }
  if (e.dropIn) await opDrop(e.dropIn.cell, e.dropIn.op, false, 'op_drop');
  // operators that land: the Leader points, a spark lands on each, it slams in (operators carried in the Raid are already there)
  const skip = new Set([...(e.held || []), ...(e.dropIn ? [e.dropIn.cell] : [])]);
  const ops = []; for (let c = 0; c < 6; c++) for (let r = 0; r < 4; r++) if (isOp(grid[c][r]) && !skip.has(c * 4 + r)) ops.push(sprites[c][r]);
  if (ops.length) {
    await signal('op_land');
    for (const ws of ops) { await flyTo(heroHand(), { x: ws.x, y: ws.y }, 0.3); sfx('thud', 0.9); burstAt(ws.x, ws.y, 0.6); rattleHard(B.cell * 0.06); playFrames(ws, 18); }
    await wait(0.35);
  }
}
async function onTumbleEv(e, X) {
  X.spinTumbles++; stats.tumbles++;
  try { applyTumble(X.shadow, e); } catch (err) { logFault('book check: ' + err.message); }
  const cells = winCells(grid, e.wins);
  const removed = cells.filter((cell) => { const [c, r] = cellRC(cell); return !isOp(grid[c][r]); });
  if (removed.join() !== [...e.removed].sort((a, b) => a - b).join()) logFault(`step ${e.step}: removed ${removed} vs ${e.removed}`);
  await wait(0.08);
  if (nvSq.length) nvHit(cells, Math.max(...e.wins.map((w) => w[3])));
  await showWins(cells, tenthsToC(e.win));
  if (X.spinTumbles === 1 && e.win < 200) say('small_win');
  if (e.maxWin && !e.drop) { for (const sp of reelLayer.children) sp.tint = 0xffffff; return; }
  if (!X.intelSpent) lamps(Math.min(NLAMP, Math.floor((e.step * NLAMP) / intelNeed(X))));   // 3 tumbles in Hot Zone and the Raid (17 Dec: both lamps lit after 2 there)
  await wait(0.1);
  if (e.intel) X.callout = await intelFull();
  await operatorMoves(e.moves, e.mult); stats.opSteps += (e.moves || []).length; stats.maxMult = Math.max(stats.maxMult, e.mult);
  await blasts(e.blasts); stats.blasts += (e.blasts || []).length;
  if (e.intel) {
    if (e.intel.cell >= 0) { await opDrop(e.intel.cell, e.intel.op, true, 'op_drop'); stats.intelDrops++; }
    if (X.callout) { const c0 = X.callout; tween(c0, { alpha: 0 }, 0.4, ease.out, 0.3).then(() => c0.destroy()); X.callout = null; }
    X.intelSpent = true; setTimeout(() => lamps(0), 700 / SPEED);
  }
  await gravity(e.drop);
  const b = gridToBoard(grid); stats.boardsChecked++;
  if (b !== e.board) logFault(`step ${e.step}: page board ${b} vs book ${e.board}`);
  await wait(0.15);
}
async function lightGos(cells) {
  const gos = (cells || []).map((cell) => { const [c, r] = cellRC(cell); return sprites[c][r]; }).filter((sp) => sp && sp.sym === 's_go');
  sfx('burst', 0.8); rattleHard(B.cell * 0.06);
  await Promise.all(gos.map((sp, k) => { topLayer.addChild(sp); burstAt(sp.x, sp.y, 0.8); return Promise.all([tween(sp.scale, { x: sp.base * 1.3, y: sp.base * 1.3 }, 0.2, ease.back, k * 0.08), playFrames(sp, 16, 2)]); }));
  await wait(0.3);
  for (const sp of gos) { tween(sp.scale, { x: sp.base, y: sp.base }, 0.2, ease.out); reelLayer.addChild(sp); }
}
async function onSpinEndEv(e, X) {
  if (X.inRaid) clearNV();
  if (!X.spinTumbles && (!X.inRaid || LAYOUT === 'port')) {   // a losing spin: he reacts the moment the last reel lands (never the same twice running)
    if (!heroBusy() && sayRoll('loss') && say('loss', true)) {}   // a loss line: he puts a hand to his earpiece (the lip-synced radio clip)
    else if (playClip(LOSS_CLIPS[lossN % LOSS_CLIPS.length])) lossN++;
    await wait(0.3);
  }
  if (e.trigger) {   // the GO buttons on the final board light up, he gives the signal, THE RAID!
    await lightGos(e.goCells);
    signal('raid_trigger');
    sfx('klaxon', 0.8); await stamp('THE RAID!', 0xffc23a, fast() ? 0.4 : 0.9, 0.85);
  } else if (X.inRaid && e.go >= 3) await lightGos(e.goCells);
}
async function raidIn(e, X) {
  X.inRaid = true; setPlqN(intelNeed(X)); X.raidTotal = e.spins; X.raidSum = 0; X.ext = e.extraction; stats.raids++; stats.retrigN = 0;
  const sv = sceneVideo('raid'); await Promise.all([buildHud(), texL('intro_plaque_raid'), Promise.race([sv.ready, wait(4)])]);
  signal('raid_start');
  const lift = await playCut('cut_door', [[0.45, () => { sfx('breach', 1); sfx('boom', 0.9); }], [0.9, () => sfx('thud', 0.6)]]);
  setScene('raid'); raidHud.visible = true; hudSpins(0, e.spins); hudExtraction(e.extraction, false); setMult(e.mult); lamps(0);
  lift(); sfx('thud', 0.8);
  const ops = e.operators.length > 1 ? 'BOTH OPERATORS IN.' : 'THE LEADER IS IN.';
  await plaqueIn('raid', 'THE RAID', `${e.spins} FREE SPINS. ${ops}`, e.extraction ? 'OPERATORS AND MULTIPLIER STAY. EXTRACTION CALLED IN.' : 'OPERATORS AND MULTIPLIER STAY.');
  await hold(fast() ? 1 : 2.4); await plaqueOut();
  for (const [cell, op] of e.operators) await opDrop(cell, op, false, e.operators.length > 1 ? null : 'op_drop');
}
async function onRetriggerEv(e, X) {
  stats.retriggers++; X.raidTotal += e.add; hudSpins(X.raidN, X.raidTotal);
  say('retrigger'); await stamp(`+${e.add} SPINS`, 0x9dff6a, fast() ? 0.4 : 0.8);
  popText(hudSpin);
  if (e.extraction) {   // the helicopter is called in: the medal flies from the reels to the panel and lights
    X.ext = true; say('extraction_armed');
    const tm = await texL('ext_medal'); const m = new Sprite(tm); m.anchor.set(0.5); m.position.set(B.x + B.w / 2, B.y + B.h / 2); m.scale.set((B.cell * 2.6) / tm.width); fxLayer.addChild(m);
    sfx('burst', 0.9); burstAt(m.x, m.y, 1.5); await tween(m.scale, { x: m.scale.x * 1.15, y: m.scale.y * 1.15 }, 0.3, ease.back);
    const t = label(B.cell * 0.55, 0xffd65a); t.text = 'EXTRACTION ARMED'; t.anchor.set(0.5); t.position.set(m.x, m.y + B.cell * 1.1); fxLayer.addChild(t); popText(t);
    await wait(fast() ? 0.4 : 1);
    t.destroy(); await tween(m, { x: raidHud.x + hudMedal.x, y: raidHud.y + hudMedal.y, alpha: 0.6 }, 0.45, ease.io); m.destroy();
    hudExtraction(true, true);
  }
}
async function raidOut(e, X, extNext) {
  clearNV(); if (X.raidSum !== e.win) logFault(`raid tumbles ${X.raidSum} vs raidEnd.win ${e.win}`);
  if (e.maxWin) return;   // the round ends on the MAX WIN emblem
  const c = tenthsToC(e.win), x = e.win / 10;
  await plaqueIn('total', extNext ? 'RAID WIN' : 'TOTAL WIN', money(0), `${e.spinsPlayed} SPINS  ·  MULTIPLIER x${e.mult}`);
  await countUp(plqT2, c, x >= 100 ? 3 : x >= 20 ? 2.2 : 1.4);
  if (!extNext) { sfx(x >= 20 ? 'fanfare' : 'win', 0.9); cheer('team'); }
  await hold(extNext ? 0.9 : 2);
}
async function playExtraction(ev) {
  stats.extractions++;
  const sv = sceneVideo('extraction'); await Promise.all([texL('intro_plaque_extraction'), texL('totalwin_plaque'), Promise.race([sv.ready, wait(4)])]);
  const lift = await playCut('cut_flare', [[0.3, () => sfx('spark', 1)], [0.6, () => sfx('heli', 1)], [0.95, () => sfx('thud', 0.6)]]);
  await plaqueOut(); setScene('extraction'); raidHud.visible = false; lift();
  say('extraction_start');
  await plaqueIn('ext', 'EXTRACTION', 'THE HELICOPTER LIFTS OFF.', 'THE RAID WIN IS MULTIPLIED.');
  await hold(fast() ? 0.6 : 1.2);
  await plaqueIn('total', 'RAID WIN  ' + money(tenthsToC(ev.raidWin)), 'x1', 'EXTRACTION MULTIPLIER');
  await countUp(plqT2, ev.x, Math.min(2.2, 0.5 + ev.x * 0.08), (v) => 'x' + Math.max(1, v), 1, true);
  burstAt(B.x + B.w / 2, B.y + B.h / 2, 2); rattleHard(B.cell * 0.1); sfx('thud', 1);
  await hold(0.6);
  if (ev.maxWin) return;
  await plaqueIn('total', 'TOTAL WIN', money(tenthsToC(ev.raidWin)), `RAID WIN x${ev.x}`);
  await countUp(plqT2, tenthsToC(ev.win), 1.4, money, tenthsToC(ev.raidWin));
  cheer('team');
  await hold(1.6);
}
async function backToBase() {
  await plaqueOut(); clearNV(); raidHud.visible = false;
  setScene('base'); mult = 1; multT.text = 'x1'; popText(multT);
  await wait(0.3);
}
async function playRound(book, costC, modeName) {
  const ev = book.events, X = { inRaid: false, hot: baseKey(modeName || 'BASE') === 'HOT_ZONE', spinTumbles: 0, intelSpent: false, callout: null, shadow: null, raidSum: 0 }; setPlqN(intelNeed(X));
  let creditT = 0, hadRaid = false, endEv = null;
  // stream what this round will need while its first spins play
  if (ev.some((e) => e.type === 'raidStart')) { sceneVideo('raid'); preCut('cut_door'); buildHud(); texL('intro_plaque_raid'); texL('totalwin_plaque'); texL('nv_glow'); texL('nv_frame'); texL('nv_goggles'); }
  if (ev.some((e) => e.type === 'extraction')) { sceneVideo('extraction'); preCut('cut_flare'); texL('intro_plaque_extraction'); }
  if (book.payoutMultiplier >= 2000) texL('bigwin_emblem');
  await press(costC);
  for (let i = 0; i < ev.length; i++) {
    const e = ev[i];
    if (e.type === 'spin') await onSpinEv(e, X);
    else if (e.type === 'tumble') { await onTumbleEv(e, X); if (X.inRaid) X.raidSum += e.win; else creditT += e.win; }
    else if (e.type === 'spinEnd') await onSpinEndEv(e, X);
    else if (e.type === 'raidStart') { hadRaid = true; await raidIn(e, X); }
    else if (e.type === 'retrigger') await onRetriggerEv(e, X);
    else if (e.type === 'raidEnd') { const extNext = ev.some((y) => y.type === 'extraction'); await raidOut(e, X, extNext); setPlqN(intelNeed({ hot: X.hot })); if (!extNext) creditT += e.win; X.inRaid = false; }
    else if (e.type === 'extraction') { await playExtraction(e); creditT += e.win; }
    else if (e.type === 'end') endEv = e;
  }
  // the money self-check: what the page credited == end.win == payoutMultiplier
  if (!endEv || creditT !== endEv.win || endEv.win * 10 !== book.payoutMultiplier) logFault(`book ${book.id}: page ${creditT} vs end ${endEv && endEv.win} vs payout ${book.payoutMultiplier}`);
  const paidC = tenthsToC(creditT);
  const tier = endEv && endEv.maxWin ? 'MAX WIN' : !hadRaid ? tierOf(paidC / betC()) : null;
  if (!tier && roundC !== paidC) countWin(paidC);
  if (tier) { if (tier === 'MAX WIN') stats.maxWins++; else stats.bigWins++; await plaqueOut(); await bigWin(paidC, tier); if (roundC !== paidC) countWin(paidC); }
  if (hadRaid) { if (!(endEv && endEv.maxWin)) say('total_win'); await backToBase(); }
  // paid: locally by adding the win; on Engine the server pays at end-round and its balance is the last word; a replay pays nothing
  if (RUN.replay) { /* nothing */ } else if (NET) { if (RUN.open) await endRound(); } else balanceC += paidC;
  fitVal('panel_bal', money(balanceC)); if (paidC && !RUN.replay) popText(vals.panel_bal);
  stats.rounds++; stats.wageredC += costC; stats.paidC += paidC; stats.bookC += (book.payoutMultiplier * betC()) / 100;
  const bm = (stats.byMode[modeName] ||= { rounds: 0, wageredC: 0, paidC: 0 }); bm.rounds++; bm.wageredC += costC; bm.paidC += paidC;
  if (X.spinTumbles || hadRaid) await heroSettle(1.2); else await heroSettle(auto.left > 0 ? 1.4 : 0);
}

// ---------- bonus modes: the mode books load only when a mode is chosen ----------
const MD = {
  RECON:      { cost: 2,   name: 'RECON',      l1: 'BASE-GAME WINS x2', l2: 'THE RAID ABOUT 3x AS OFTEN', card: 'buy_card_raid', sea: 0xffffff, syms: ['s_go'], persist: true },
  HOT_ZONE:   { cost: 5,   name: 'HOT ZONE',   l1: 'AN OPERATOR DROPS IN', l2: 'ON EVERY SPIN', card: 'buy_card_raid', sea: 0xff9a6a, syms: ['w_demo'], persist: true, confirm: true },
  RAID:       { cost: 100, name: 'THE RAID',   l1: '10 FREE SPINS', l2: 'OPERATORS AND MULTIPLIER STAY', card: 'buy_card_raid', confirm: true },
  LONG_RAID:  { cost: 200, name: 'LONG RAID',  l1: '15 FREE SPINS', l2: 'OPERATORS AND MULTIPLIER STAY', card: 'buy_card_raid', syms: ['w_leader'], confirm: true },
  EXTRACTION: { cost: 300, name: 'EXTRACTION', l1: 'THE RAID, 10 FREE SPINS', l2: 'EXTRACTION CALLED IN', card: 'buy_card_extraction', confirm: true },
  GO_LOUD:    { cost: 750, name: 'GO LOUD',    l1: '15 SPINS. BOTH OPERATORS IN.', l2: 'EXTRACTION CALLED IN', card: 'buy_card_extraction', syms: ['w_leader', 'w_demo'], confirm: true },
};
const BUYS = ['RAID', 'LONG_RAID', 'EXTRACTION', 'GO_LOUD'];
const baseKey = (n) => n.replace(/_GENTLE$/, '');
const costOf = (n) => (n === 'BASE' ? 1 : MD[baseKey(n)].cost);
const isBuy = (n) => BUYS.includes(baseKey(n));
const bookCache = {};
function getBooks(name) {
  return (bookCache[name] ||= loadMode(name).then((Mo) => {
    if (!Q.get('force')) return Mo;   // TESTS ONLY (?force=raid|ext|max|intel|retrigger|big): draw only from books with that event, still weighted. Never used for films.
    const f = Q.get('force'), has = (b) => f === 'big' ? b.payoutMultiplier >= 2000 && !b.events.some((e) => e.type === 'raidStart') : b.events.some((e) => (f === 'raid' ? e.type === 'raidStart' : f === 'ext' ? e.type === 'extraction' : f === 'max' ? e.type === 'end' && e.maxWin : f === 'retrigger' ? e.type === 'retrigger' : e.type === 'tumble' && e.intel));
    const books = Mo.books.filter(has); const cum = []; let s = 0n; for (const b of books) { s += BigInt(b.weight); cum.push(s); }
    console.log('FORCED test draw:', name, f, books.length, 'books'); return books.length ? { ...Mo, books, cum, total: s } : Mo;
  }));
}
let spinMode = 'BASE', gentle = false, menuOpen = false;
const TEST_BUY = isBuy(MODE) ? MODE : null;
const tagC = new Container(); tagC.visible = false; tagC.eventMode = 'none'; rattle.addChild(tagC);
let tagImg = null, tagT = null;
async function showTag() {
  if (spinMode === 'BASE') { tagC.visible = false; return; }
  if (!tagImg) {
    const t = await texL('btn_confirm'); tagImg = new Sprite(t); tagImg.anchor.set(0.5); const w = LAYOUT === 'port' ? 300 : 420; tagImg.scale.set(w / t.width);
    tagT = label(tagImg.height * 0.5, 0xffffff); tagT.anchor.set(0.5); tagC.addChild(tagImg, tagT);
    if (LAYOUT === 'port') tagC.position.set(640, 322); else tagC.position.set(LJ.panel_bet.cx, 1452);
  }
  tagT.text = spinMode === 'RECON' ? 'WINS x2' : 'HOT ZONE';
  tagT.scale.set(1); const m = tagImg.width * 0.62; if (tagT.width > m) tagT.scale.set(m / tagT.width); tagT._base = tagT.scale.x;
  tagC.visible = true; tagC.scale.set(1.3); tween(tagC.scale, { x: 1, y: 1 }, 0.3, ease.back);
}
function showBet() { fitVal('panel_bet', money(betC() * costOf(spinMode))); }
async function setSpinMode(n) {
  spinMode = n; setPlqN(intelNeed({ hot: n === 'HOT_ZONE' })); showBet(); popText(vals.panel_bet); await showTag();
  if (n !== 'BASE' && !NET) getBooks(n);   // start streaming its book now (on Engine the server deals: no books)
}
// a card: the painted buy card, its window filled with the mode's own art, the name, the rule and the price
async function makeCard(key, w) {
  const d = MD[key], name = gentle && isBuy(key) ? key + '_GENTLE' : key;
  const t = await texL(d.card), c = new Container(), sp = new Sprite(t); sp.anchor.set(0.5); sp.scale.set(w / t.width); const h = t.height * sp.scale.y; c.addChild(sp);
  const wx = -w * 0.43, wy = -h * 0.5 + h * 0.075, ww = w * 0.86, wh = h * 0.455;
  if (d.syms) {
    const win = new Container(); c.addChild(win);
    if (d.sea) { const ts = await texL('card_sea'), sea = new Sprite(ts); sea.width = ww; sea.height = wh; sea.position.set(wx, wy); sea.tint = d.sea; win.addChild(sea); }
    d.syms.forEach((s, i) => { const f = new Sprite(frames[s][0]); f.fr = frames[s]; f.anchor.set(0.5); f.sym = s; const k = (wh * (d.sea ? 0.82 : 0.6)) / f.texture.height; f.scale.set(k); f.base = k;
      const n = d.syms.length; f.position.set(wx + ww * ((i + 1) / (n + 1)) + (d.sea ? 0 : 0), wy + wh * (d.sea ? 0.5 : 0.62)); win.addChild(f); playFrames(f, 12, 400); });
    const m = new Graphics().rect(wx, wy, ww, wh).fill(0xffffff); c.addChild(m); win.mask = m;
  }
  const ty = h * 0.565, ph = h * 0.315;   // the panel under the window
  const T = (txt, px, fill, y) => { const x = label(px, fill); x.text = txt; x.anchor.set(0.5); x.y = -h / 2 + ty + ph * y; if (x.width > w * 0.78) x.scale.set((w * 0.78) / x.width); c.addChild(x); return x; };
  const tiny = S < (LAYOUT === 'port' ? 0.36 : 0.22);   // 400x225 and the like: fewer, bigger words (the full rules stay in the info pages)
  if (tiny) { T(d.name, ph * 0.3, 0xffd65a, 0.2); T(d.l1, ph * 0.2, 0xffffff, 0.53); }
  else { T(d.name, ph * 0.24, 0xffd65a, 0.17); T(d.l1, ph * 0.12, 0xffffff, 0.42); T(d.l2, ph * 0.105, 0xd8e6ff, 0.6); }
  const on = spinMode === key;
  T(on ? 'ON  ·  TAP TO TURN OFF' : money(betC() * d.cost), ph * (on ? (tiny ? 0.2 : 0.14) : (tiny ? 0.3 : 0.22)), on ? 0x9dff6a : 0xffffff, 0.86);
  if (gentle && isBuy(key)) { const g = label(h * 0.05, 0x9dff6a); g.text = 'GENTLE  ·  SMOOTHER RIDE'; g.anchor.set(0.5); g.y = wy + wh - h * 0.04; if (g.width > ww * 0.9) g.scale.set((ww * 0.9) / g.width); c.addChild(g); }
  c.key = key; c.mode = name; c.h = h; c.w = w;
  return c;
}
async function makeBtn(txt, w, grey = false) {
  const t = await texL('btn_confirm'), c = new Container(), sp = new Sprite(t); sp.anchor.set(0.5); sp.scale.set(w / t.width); if (grey) sp.tint = 0x8a8a8a; c.addChild(sp);
  const x = label(sp.height * 0.42, 0xffffff); x.text = txt; x.anchor.set(0.5); if (x.width > w * 0.6) x.scale.set((w * 0.6) / x.width); c.addChild(x);
  c.eventMode = 'static'; c.cursor = 'pointer'; c.img = sp; c.txt = x; return c;
}
function tapLook(o) { sfx('click', 0.6); o.scale.set(0.9); tween(o.scale, { x: 1, y: 1 }, 0.25, ease.back); }
const menuLayer = new Container(); menuLayer.visible = false; stage.addChild(menuLayer);
let menuCards = [], confirmC = null, picking = false;
async function openMenu() {
  if (busy || menuOpen) return; menuOpen = true; setIdleLook(false);
  menuLayer.removeChildren().forEach((o) => o.destroy({ children: true }));
  const shade = new Graphics().rect(-W, -H, W * 3, H * 3).fill({ color: 0x05070d, alpha: 0.8 }); shade.eventMode = 'static'; menuLayer.addChild(shade);
  const port = LAYOUT === 'port';
  const title = label(port ? 64 : 104, 0xffd65a); title.text = 'BONUS MODES'; title.anchor.set(0.5); title.position.set(W / 2, port ? 70 : 80); menuLayer.addChild(title);
  const full = await makeBtn('FULL', port ? 230 : 330, gentle), gen = await makeBtn('GENTLE', port ? 230 : 330, !gentle);
  full.position.set(W / 2 - (port ? 125 : 180), port ? 160 : 185); gen.position.set(W / 2 + (port ? 125 : 180), port ? 160 : 185); menuLayer.addChild(full, gen);
  full.on('pointerdown', (e) => { e.stopPropagation(); if (!gentle) return; tapLook(full); gentle = false; menuOpen = false; openMenu(); });
  gen.on('pointerdown', (e) => { e.stopPropagation(); if (gentle) return; tapLook(gen); gentle = true; menuOpen = false; openMenu(); });
  const keys = Object.keys(MD).filter((k) => !(JUR.disabledBuyFeature && BUYS.includes(k))); menuCards = [];
  const cw = port ? 310 : 500;
  for (let i = 0; i < keys.length; i++) {
    const c = await makeCard(keys[i], cw);
    if (port) c.position.set(W / 2 + (i % 2 ? 1 : -1) * (cw / 2 + 14), 250 + c.h / 2 + Math.floor(i / 2) * (c.h + 16));
    else c.position.set(W / 2 + ((i % 3) - 1) * (cw + 40), 265 + c.h / 2 + Math.floor(i / 3) * (c.h + 24));
    c.eventMode = 'static'; c.cursor = 'pointer'; c.on('pointerdown', (e) => { e.stopPropagation(); pickCard(c); });
    menuLayer.addChild(c); menuCards.push(c);
  }
  const close = await makeBtn('CLOSE', port ? 260 : 380, true);
  close.position.set(W / 2, port ? H - 52 : H - 95); menuLayer.addChild(close);
  close.on('pointerdown', (e) => { e.stopPropagation(); tapLook(close); closeMenu(); });
  menuLayer.visible = true; menuLayer.alpha = 0; tween(menuLayer, { alpha: 1 }, 0.2);
  menuCards.forEach((c, i) => { c.scale.set(0.6); c.alpha = 0; tween(c, { alpha: 1 }, 0.15, ease.out, i * 0.04); tween(c.scale, { x: 1, y: 1 }, 0.3, ease.back, i * 0.04); });
  sfx('thud', 0.5);
}
function closeMenu() { menuOpen = false; tween(menuLayer, { alpha: 0 }, 0.18).then(() => { if (!menuOpen) menuLayer.visible = false; }); setIdleLook(true); }
async function pickCard(c) {
  if (!menuOpen || confirmC || picking) return; picking = true; setTimeout(() => (picking = false), 400);   // ghost taps: one pick per tap
  tapLook(c); const d = MD[c.key];
  if (d.persist && spinMode === c.key) { await setSpinMode('BASE'); toast(d.name + ' OFF'); closeMenu(); return; }
  if (!d.confirm) { await setSpinMode(c.key); toast(d.name + ' ON'); closeMenu(); return; }
  await openConfirm(c);
}
// the CONFIRM step: the mode's own card, large, with its rule, its price and two buttons
async function openConfirm(c) {
  const d = MD[c.key], port = LAYOUT === 'port';
  confirmC = new Container(); menuLayer.addChild(confirmC);
  const shade = new Graphics().rect(-W, -H, W * 3, H * 3).fill({ color: 0x05070d, alpha: 0.75 }); shade.eventMode = 'static'; confirmC.addChild(shade);
  const big = await makeCard(c.key, port ? 470 : 680); big.position.set(W / 2, port ? 120 + big.h / 2 : 70 + big.h / 2); confirmC.addChild(big);
  const q = label(port ? 40 : 56, 0xffffff); q.text = d.persist ? `TURN ON ${d.name}? EACH SPIN COSTS ${money(betC() * d.cost)}` : `START ${d.name} FOR ${money(betC() * d.cost)}?`;
  q.anchor.set(0.5); q.position.set(W / 2, big.y + big.h / 2 + (port ? 50 : 70)); if (q.width > W * 0.92) q.scale.set((W * 0.92) / q.width); confirmC.addChild(q);
  const ok = await makeBtn('CONFIRM', port ? 330 : 460), no = await makeBtn('CANCEL', port ? 330 : 460, true);
  const by = q.y + (port ? 95 : 130);
  if (port) { ok.position.set(W / 2, by); no.position.set(W / 2, by + 120); } else { ok.position.set(W / 2 + 260, by); no.position.set(W / 2 - 260, by); }
  confirmC.addChild(ok, no); confirmC.ok = ok; confirmC.no = no;
  big.scale.set(0.7); tween(big.scale, { x: 1, y: 1 }, 0.3, ease.back); sfx('thud', 0.7);
  no.on('pointerdown', (e) => { e.stopPropagation(); tapLook(no); confirmC.destroy({ children: true }); confirmC = null; });
  ok.on('pointerdown', async (e) => {
    e.stopPropagation(); if (!confirmC) return; tapLook(ok); const name = c.mode; confirmC = null;
    if (d.persist) { await setSpinMode(c.key); toast(d.name + ' ON'); closeMenu(); return; }
    closeMenu(); spinOnce(name);
  });
}

// ---------- controls: painted buttons cut from the UI art itself, with real press states ----------
function cutButton(P, cx, cy, w, h) {
  const sp = new Sprite(new Texture({ source: tex.ui.source, frame: new Rectangle(Math.max(0, cx - w / 2), Math.max(0, cy - h / 2), w, h) }));
  sp.anchor.set(0.5); sp.position.set(cx, cy); sp.eventMode = 'static'; sp.cursor = 'pointer'; rattle.addChild(sp); sp.baseTint = 0xffffff; return sp;
}
function pressLook(sp) { sp.tint = 0x8c8c8c; sp.scale.set(1.08); tween(sp.scale, { x: 1, y: 1 }, 0.22, ease.back).then(() => (sp.tint = sp.baseTint)); sfx('click', 0.5); }
const P = LJ.panel_bet;
const btnMinus = cutButton(P, P.cx - P.w * 0.33, P.cy, P.w * 0.22, P.w * 0.22), btnPlus = cutButton(P, P.cx + P.w * 0.33, P.cy, P.w * 0.22, P.w * 0.22);
const btnTurbo = cutButton(0, LJ.btn_turbo.cx, LJ.btn_turbo.cy, LJ.btn_turbo.d, LJ.btn_turbo.d), btnAuto = cutButton(0, LJ.btn_auto.cx, LJ.btn_auto.cy, LJ.btn_auto.d, LJ.btn_auto.d);
const btnBonus = cutButton(0, LJ.btn_bonus.cx, LJ.btn_bonus.cy, LJ.btn_bonus.d, LJ.btn_bonus.d), btnSound = cutButton(0, LJ.btn_sound.cx, LJ.btn_sound.cy, LJ.btn_sound.d, LJ.btn_sound.d), btnMenu = cutButton(0, LJ.btn_menu.cx, LJ.btn_menu.cy, LJ.btn_menu.d, LJ.btn_menu.d);
rattle.addChild(tagC);
spinBtn.eventMode = 'static'; spinBtn.cursor = 'pointer';
const autoT = label(LJ.btn_auto.d * 0.3, 0xffd65a); autoT.anchor.set(0.5); autoT.position.set(LJ.btn_auto.cx + LJ.btn_auto.d * 0.36, LJ.btn_auto.cy - LJ.btn_auto.d * 0.36); rattle.addChild(autoT);
const auto = { left: 0, onDone: null };
function showAuto() { autoT.text = auto.left > 0 ? String(auto.left) : ''; btnAuto.baseTint = auto.left > 0 ? 0xffd65a : 0xffffff; btnAuto.tint = btnAuto.baseTint; }
function setIdleLook(idle) { spinBtn.tint = idle ? 0xffffff : 0xb8b8b8; for (const b of [btnMinus, btnPlus, btnBonus]) { b.tint = idle ? b.baseTint : 0x6e6e6e; } }
function toast(s) {
  const t = label(B.cell * 0.3, 0xffd65a); t.text = s; t.anchor.set(0.5); t.position.set(B.x + B.w / 2, B.y + B.h + B.cell * (LAYOUT === 'port' ? 0.35 : 0.2)); t.alpha = 0; fxLayer.addChild(t);
  tween(t, { alpha: 1 }, 0.15).then(() => wait(1.6)).then(() => tween(t, { alpha: 0 }, 0.3)).then(() => t.destroy());
}
function changeBet(d) { if (busy) return; const n = Math.max(0, Math.min(BETS.length - 1, betI + d)); if (n === betI) { rattleHard(4); return; } betI = n; showBet(); popText(vals.panel_bet); }
// every round: a local book (demo, films, checks), the server's round (Engine), a replay, or a round left open on the server (resume)
async function spinOnce(buy = null, given = null) {
  if (busy || (!given && (menuOpen || PANEL_OPEN.n || REPLAY))) return;
  const name = given ? given.mode : buy || spinMode, costC = (given ? given.betC : betC()) * costOf(name);
  if (!given && balanceC < costC - 1e-9) { toast('NOT ENOUGH BALANCE'); popText(vals.panel_bal); auto.left = 0; showAuto(); return; }
  busy = true; setIdleLook(false); const tStart = performance.now();
  try {
    let book, open = false, netBal = null;
    if (given) { book = given.book; open = !!given.open; }
    else if (NET) {
      try { const r = await rgsCall('/wallet/play', { amount: Math.round(betC() * 1e4), mode: name }); book = asBook(r.round); open = !!r.round.active; if (r.balance) netBal = r.balance.amount / 1e4; }
      catch (e) { busy = false; setIdleLook(true); auto.left = 0; showAuto(); toast(netWord(e)); popText(vals.panel_bal); return; }
    } else {
      let Mo = bookCache[name] ? await bookCache[name] : null;
      if (!Mo) { const t = label(B.cell * 0.32, 0xffd65a); t.text = 'ARMING ' + (MD[baseKey(name)] || { name }).name + '...'; t.anchor.set(0.5); t.position.set(B.x + B.w / 2, B.y + B.h / 2); fxLayer.addChild(t); Mo = await getBooks(name); t.destroy(); }
      if (Mo.cost !== costOf(name)) logFault(`${name}: book cost ${Mo.cost} vs menu ${costOf(name)}`);
      book = drawBook(Mo);
    }
    RUN.open = open; RUN.replay = !!(given && given.replay); RUN.betOverride = given ? given.betC : null;
    if (netBal != null) balanceC = netBal + costC;   // press() takes the cost off: the balance shown is then the server's
    if (given) balanceC += costC;                      // a resumed round was paid for when it was played; a replay costs nothing
    await playRound(book, costC, name);
  } catch (err) { logFault('play error: ' + (err && err.stack || err)); }
  RUN.betOverride = null; RUN.open = false;
  const left = (JUR.minimumRoundDuration || 0) - (performance.now() - tStart); if (left > 0) await new Promise((r) => setTimeout(r, left));   // real time: skip and turbo never shorten it
  const wasReplay = RUN.replay; RUN.replay = false;
  busy = false; setIdleLook(true); maybeFlip();
  if (wasReplay) { replayDone(); return; }
  if (auto.left > 0) { auto.left--; showAuto(); }
  if (auto.left > 0) { await wait(0.25); spinOnce(TEST_BUY); } else if (auto.onDone) { const f = auto.onDone; auto.onDone = null; f(); }
}
function asBook(r) { return { id: r.betID || r.id || 0, payoutMultiplier: Math.round((r.payoutMultiplier || 0) * 1e8) / 1e6, events: r.state || [] }; }
async function endRound() {
  // keep trying on the real clock until the server has the round closed: the win must land exactly once
  for (let i = 0; ; i++) {
    try { const r = await rgsCall('/wallet/end-round', {}); if (r.balance) balanceC = r.balance.amount / 1e4; return; }
    catch (e) { if (e && (e.code === 'NETWORK' || /^HTTP_5/.test(e.code))) { toast('CONNECTION LOST: TRYING AGAIN'); await new Promise((r) => setTimeout(r, Math.min(10000, 2000 + 1000 * i))); continue; } toast(netWord(e)); return; }
  }
}
function onSpin() { if (busy || menuOpen || PANEL_OPEN.n || REPLAY) return; if (auto.left > 0) { auto.left = 0; showAuto(); return; } spinOnce(TEST_BUY); }
spinBtn.on('pointerdown', (e) => { e.stopPropagation(); onSpin(); });
btnMinus.on('pointerdown', (e) => { e.stopPropagation(); if (!busy && !menuOpen) { pressLook(btnMinus); changeBet(-1); } });
btnPlus.on('pointerdown', (e) => { e.stopPropagation(); if (!busy && !menuOpen) { pressLook(btnPlus); changeBet(1); } });
btnTurbo.on('pointerdown', (e) => { e.stopPropagation(); setTurbo(!turbo); pressLook(btnTurbo); toast(turbo ? 'TURBO ON' : 'TURBO OFF'); });
btnAuto.on('pointerdown', (e) => { e.stopPropagation(); if (menuOpen || REPLAY) return; pressLook(btnAuto); if (auto.left > 0) { auto.left = 0; showAuto(); return; } if (!PANEL_OPEN.n) openAuto(); });
// autoplay asks first (Engine guideline 104, 17 Dec): a painted panel with the number of spins, START only from a choice, CANCEL closes
async function openAuto() {
  if (PANEL_OPEN.n || menuOpen) return; const port = LAYOUT === 'port', P = panel(port ? 700 : 1000, port ? 760 : 640, 'AUTOPLAY');
  const t = P.T(port ? 40 : 38); t.anchor.set(0.5); t.text = 'HOW MANY SPINS IN A ROW?\nPRESS AUTO OR SPIN AGAIN TO STOP.'; t.style.align = 'center'; t.y = P.top + 40; fitT(t, P.iw * 0.92); P.p.addChild(t);
  const NS = [10, 25, 50, 100], bw = port ? 250 : 200;
  for (let i = 0; i < NS.length; i++) {
    const n = NS[i], b = await pbtn(P, String(n), bw, false, () => { P.close(); auto.left = n; showAuto(); if (!busy) spinOnce(TEST_BUY); });
    if (port) b.position.set((i % 2 ? 1 : -1) * (bw / 2 + 20), P.top + 190 + Math.floor(i / 2) * 130); else b.position.set((i - 1.5) * (bw + 24), P.top + 210);
  }
  const cl = await pbtn(P, 'CANCEL', port ? 300 : 320, true, () => P.close()); cl.y = P.hD / 2 - 110;
}
window.__openAuto = () => openAuto();
btnBonus.on('pointerdown', (e) => { e.stopPropagation(); if (busy || menuOpen) return; pressLook(btnBonus); openMenu(); });
btnMenu.on('pointerdown', (e) => { e.stopPropagation(); if (busy || menuOpen || PANEL_OPEN.n) return; pressLook(btnMenu); openSettings(); });
let muted = false;
btnSound.on('pointerdown', (e) => { e.stopPropagation(); setMuted(!muted); pressLook(btnSound); });
app.stage.eventMode = 'static'; app.stage.hitArea = app.screen;
app.stage.on('pointerdown', () => { if (busy) skipNow = true; });   // a tap anywhere skips the cutscene, plaque or count showing
addEventListener('keydown', (e) => { if (e.code === 'Space' && !e.repeat) { e.preventDefault(); if (JUR.disabledSpacebar || PANEL_OPEN.n || REPLAY) return; if (busy) skipNow = true; else onSpin(); } });

// ---------- Stage 6 panels on the game's own painted plaque (the green siren board, as a nine-slice): notice, rules (open on the mode
// table), settings, Bet Replay. They sit in screen space, sized to the window, so they stay readable on phones and tiny screens. ----------
const modalC = new Container(); app.stage.addChild(modalC);
const PANEL_OPEN = { n: 0 }, OPENP = new Set();
const PLQ = await texL('intro_plaque_raid');
function fitT(t, w) { t.scale.set(1); if (t.width > w) t.scale.set(w / t.width); t._base = t.scale.x; return t; }
function panel(wD, hD, title, onClose) {
  const c = new Container(); modalC.addChild(c); PANEL_OPEN.n++;
  const dim = new Graphics(); dim.eventMode = 'static'; c.addChild(dim);
  const p = new Container(); c.addChild(p);
  const u = PLQ.width / 793, q = 0.5 / u, fr = new NineSliceSprite({ texture: PLQ, leftWidth: 300 * u, rightWidth: 300 * u, topHeight: 165 * u, bottomHeight: 90 * u });   // slices measured on the 793 px plaque; any file size works
  fr.width = wD / q; fr.height = hD / q; fr.scale.set(q); fr.position.set(-wD / 2, -hD / 2); p.addChild(fr);
  const P = { c, p, dim, wD, hD, closed: false, k: 1, texts: [], top: -hD / 2 + 150, bot: hD / 2 - 60, iw: wD - 110 };
  P.T = (px, fill = 0xffffff) => { const t = label(px, fill); P.texts.push(t); return t; };
  P.ti = P.T(48, 0xffd65a); P.ti.anchor.set(0.5); P.ti.y = -hD / 2 + 112; p.addChild(P.ti); P.ti.text = title; fitT(P.ti, wD * 0.62);
  P.fit = () => {
    const sw = app.screen.width, sh = app.screen.height; dim.clear().rect(0, 0, sw, sh).fill({ color: 0x05070d, alpha: 0.8 });
    P.k = Math.min(sw * 0.97 / wD, sh * 0.97 / hD); p.scale.set(P.k); p.position.set(sw / 2, sh / 2);
    for (const t of P.texts) if (!t.destroyed) t.resolution = (app.renderer.resolution || 1) * Math.max(1, P.k);
  };
  P.close = () => { if (P.closed) return; P.closed = true; OPENP.delete(P); sfx('latch', 0.6, 1.15); c.destroy({ children: true }); PANEL_OPEN.n--; onClose && onClose(); };
  OPENP.add(P); P.fit(); p.scale.set(P.k * 0.8); tween(p.scale, { x: P.k, y: P.k }, 0.22, ease.back); sfx('latch', 0.9);
  return P;
}
addEventListener('resize', () => { const go = () => { for (const P of OPENP) P.fit(); }; requestAnimationFrame(go); setTimeout(go, 250); });   // after Pixi has resized
window.__openRules = () => openRules(); window.__openSettings = () => openSettings();
window.__app = app; window.__heroFeet = () => (hero ? heroRig.getGlobalPosition() : null); window.__closeTop = () => { const P = [...OPENP].at(-1); if (P) P.close(); return !!P; }; window.__panels = () => PANEL_OPEN.n;
// a paragraph in panel units, shrunk until it fits maxH
function para(P, parent, str, x, y, w, px, fill = 0xffffff, align = 'left', maxH = 9999) {
  const t = P.T(px, fill); t.anchor.set(align === 'center' ? 0.5 : 0, 0);
  const st = (q) => { t.style.fontSize = q; t.style.align = align; t.style.wordWrap = true; t.style.wordWrapWidth = w; t.style.lineHeight = q * 1.2; t.style.stroke = { color: 0x14100a, width: q * 0.12 }; t.style.fontWeight = '700'; };
  let q = px; st(q); t.text = str; while (t.height > maxH && q > 10) { q *= 0.94; st(q); }
  t.position.set(x, y); parent.addChild(t); P.fit(); return t;
}
// a painted button (the hazard plate) inside a panel
async function pbtn(P, txt, w, grey, fn) { const b = await makeBtn(txt, w, grey); P.texts.push(b.txt); b.on('pointerdown', (e) => { e.stopPropagation(); if (P.closed) return; tapLook(b); fn(); }); P.p.addChild(b); P.fit(); return b; }
function notice(a, b = '', button = 'CONTINUE') {
  return new Promise(async (res) => {
    const port = LAYOUT === 'port', P = panel(port ? 700 : 1000, port ? 640 : 560, 'HEADS UP', () => res());
    para(P, P.p, a, 0, P.top, P.iw, port ? 46 : 44, 0xffd65a, 'center', 130);
    if (b) para(P, P.p, b, 0, P.top + 140, P.iw, port ? 36 : 34, 0xffffff, 'center', 150);
    if (button) { const go = await pbtn(P, button, port ? 360 : 380, false, () => P.close()); go.y = P.hD / 2 - 110; }
  });
}
// ---- the rules ----
const DIS = 'MALFUNCTION VOIDS ALL WINS AND PLAYS. A CONSISTENT INTERNET CONNECTION IS REQUIRED. IN THE EVENT OF A DISCONNECTION, RELOAD THE GAME TO FINISH ANY UNCOMPLETED ROUNDS. THE EXPECTED RETURN IS CALCULATED OVER MANY PLAYS. THE GAME DISPLAY IS NOT REPRESENTATIVE OF ANY PHYSICAL DEVICE AND IS FOR ILLUSTRATIVE PURPOSES ONLY. WINNINGS ARE SETTLED ACCORDING TO THE AMOUNT RECEIVED FROM THE REMOTE GAME SERVER AND NOT FROM EVENTS WITHIN THE WEB BROWSER. TM AND © 2026 ENGINE.';
const MODES6 = [['BASE', 'BASE GAME', 1, 25000], ['RECON', 'RECON', 2, 25000], ['HOT_ZONE', 'HOT ZONE', 5, 25000], ['RAID', 'THE RAID', 100, 25000], ['LONG_RAID', 'LONG RAID', 200, 25000],
  ['EXTRACTION', 'EXTRACTION', 300, 25000], ['GO_LOUD', 'GO LOUD', 750, 25000], ['RAID_GENTLE', 'THE RAID (GENTLE)', 100, 3856], ['LONG_RAID_GENTLE', 'LONG RAID (GENTLE)', 200, 5000],
  ['EXTRACTION_GENTLE', 'EXTRACTION (GENTLE)', 300, 5000], ['GO_LOUD_GENTLE', 'GO LOUD (GENTLE)', 750, 5000]];
const MNAME = Object.fromEntries(MODES6.map((m) => [m[0], m[1]]));
const fxm = (v) => (+v).toLocaleString('en-US', { maximumFractionDigits: 2 }) + 'x';
const PAYS = [['h4_leader', 'L', [75, 120, 200, 300]], ['h3_demo', 'D', [60, 100, 150, 250]], ['h2_heli', 'H', [50, 80, 120, 200]], ['h1_boat', 'B', [40, 65, 100, 150]],
  ['m4_radio', 'O', [25, 40, 55, 80]], ['m3_knife', 'K', [25, 35, 50, 75]], ['m2_goggles', 'N', [20, 30, 40, 55]], ['m1_mask', 'M', [20, 30, 40, 55]],
  ['l4_flare', 'F', [5, 8, 15, 25]], ['l3_rope', 'R', [5, 8, 15, 25]], ['l2_compass', 'C', [5, 8, 12, 20]], ['l1_tags', 'T', [5, 8, 12, 20]]];
const noBuy = () => !!JUR.disabledBuyFeature;
const RULES = [
  { ti: 'THE MODES', table: () => [['MODE', 'COST (x BET)', 'RTP', 'MAX WIN (x BET)'], ...MODES6.filter((m) => !(noBuy() && m[2] > 5)).map((m) => [m[1], fxm(m[2]), '96.50%', fxm(m[3])])],
  },
  { ti: 'SYMBOL WINS', pays: 1, foot: 'TIMES THE BASE BET PER WAY, FOR 3, 4, 5 OR 6 REELS IN A ROW FROM THE LEFT REEL. IN RECON EVERY BASE-GAME WIN PAYS x2 (RAID WINS ARE NOT DOUBLED).' },
  { ti: 'HOW IT WINS', body: 'WINS PAY FROM THE LEFT REEL ON 3 TO 6 REELS IN A ROW, ANYWHERE ON EACH REEL (WAYS): A REEL COUNTS IF IT HOLDS THE SYMBOL OR AN OPERATOR, AND THE WIN IS THE SYMBOL\'S VALUE TIMES THE NUMBER OF WAYS.\n\nEVERY WIN TUMBLES: THE WINNING SYMBOLS LEAVE, THE REST FALL AND NEW ONES DROP IN, AGAIN AND AGAIN WHILE THERE ARE WINS.\n\nEACH TUMBLE\'S WIN IS ROUNDED TO THE NEAREST 0.1x OF THE BET, AND IS NEVER LESS THAN 0.1x.' },
  { ti: 'THE OPERATORS', feats: [['w_leader', 'THE LEADER: WILD. AFTER EVERY WINNING TUMBLE HE STEPS ONE REEL LEFT, CLEARING THE SQUARE HE STEPS ONTO, AND EACH STEP ADDS +1 TO THE MULTIPLIER FOR THE REST OF THE SPIN.'],
    ['w_demo', 'DEMOLITIONS: WILD. SHE STEPS LEFT THE SAME WAY, THEN BLOWS THE 3x3 BLOCK AROUND HER: THE SYMBOLS THERE LEAVE WITHOUT PAYING.'],
    ['s_go', 'GO: 3, 4 OR 5+ ON THE FINAL BOARD START THE RAID WITH 10, 12 OR 15 SPINS; 5+ ALSO ARMS EXTRACTION. GO NEVER PAYS.']],
    foot: 'OPERATORS NEVER LAND ON THE LEFT REEL AND LEAVE THE GRID FROM IT. THE MULTIPLIER STARTS AT x1 ON EVERY PAID SPIN.' },
  { ti: 'INTEL', body: 'THE GAUGE BESIDE THE REELS COUNTS THE SPIN\'S WINNING TUMBLES. WHEN IT FILLS (AFTER THE 2ND; THE 3RD IN HOT ZONE AND IN THE RAID), ONCE PER SPIN, AN OPERATOR DROPS ONTO THE RIGHT REEL: THE OPERATOR DROP.\n\nHOT ZONE: AN OPERATOR ALSO DROPS ONTO REELS 2 TO 6 AT THE START OF EVERY SPIN.' },
  { ti: 'THE RAID', body: 'FREE SPINS INSIDE THE RIG. THE OPERATORS AND THE MULTIPLIER STAY FROM SPIN TO SPIN.\n\nON EVERY RAID SPIN 2 HIDDEN NIGHT-VISION SQUARES CARRY x2, x3, x5 OR x10 (GENTLE: x2 OR x3). A WIN THAT USES THEM IS MULTIPLIED BY THEIR SUM.\n\n3 OR MORE GO ON A RAID SPIN ADD 5 SPINS AND ARM EXTRACTION. AT MOST 100 SPINS. IN THE GENTLE RAIDS THE MULTIPLIER STOPS AT x10.' },
  { ti: 'EXTRACTION', body: 'WHEN AN ARMED RAID ENDS, THE HELICOPTER LIFTS OFF AND A MULTIPLIER COUNTS UP: x2, x3, x5, x10, x25 OR x50 (GENTLE: x2, x3 OR x4). THE RAID\'S WHOLE WIN IS MULTIPLIED BY IT, UP TO THE MAX WIN.' },
  { ti: 'BONUS MODES', body: () => ['RECON (2x THE BET PER SPIN): EVERY BASE-GAME WIN x2 (RAID WINS ARE NOT DOUBLED), AND THE RAID ABOUT 3 TIMES AS OFTEN.', 'HOT ZONE (5x PER SPIN): AN OPERATOR DROPS IN ON EVERY SPIN.',
    ...(noBuy() ? [] : ['THE RAID (100x): 10 FREE SPINS.', 'LONG RAID (200x): 15 FREE SPINS.', 'EXTRACTION (300x): THE RAID, 10 FREE SPINS, WITH EXTRACTION CALLED IN.', 'GO LOUD (750x): 15 SPINS WITH BOTH OPERATORS ON THE GRID AND EXTRACTION CALLED IN.',
      'GENTLE: THE SAME PRICES WITH A SMOOTHER RIDE AND A LOWER MAX WIN.'])].join('\n') },
  { ti: 'THE BUTTONS', btns: 1 },
  { ti: 'GOOD TO KNOW', body: () => `THE RTP (RETURN TO PLAYER) IS 96.50% IN EVERY MODE. COSTS AND WINS ARE TIMES THE BASE BET; ANY MODE OVER 2x THE BET ASKS YOU TO CONFIRM FIRST. THE MAX WIN IS 25,000x THE BASE BET (GENTLE MODES: 3,856x TO 5,000x); A ROUND STOPS AS SOON AS IT REACHES THE MAX WIN.\n\nEVERY ROUND IS DECIDED BY THE GAME SERVER BEFORE IT IS SHOWN. IF YOU LEAVE IN THE MIDDLE OF A ROUND, IT IS SHOWN AND FINISHED THE NEXT TIME YOU OPEN THE GAME.\n\nBETS FROM ${money(BETS[0])} TO ${money(BETS[BETS.length - 1])}.` },
  { ti: 'DISCLAIMER', body: DIS }];
async function openRules() {
  if (PANEL_OPEN.n || menuOpen) return; const port = LAYOUT === 'port', TINY = !port && app.screen.height < 380, wD = port ? 720 : TINY ? 900 : 1280, hD = port ? 1300 : TINY ? 506 : 720;
  // tiny landscape screens (400x225): the buttons move up onto the title row and the dense pages are spread over more pages, so the text stays readable
  const PGS = [];
  for (const R of RULES) {
    if (!TINY) { PGS.push(R); continue; }
    if (R.table) { const rows = R.table(), hd = rows[0], b = rows.slice(1); for (let i = 0; i < b.length; i += 6) PGS.push({ ti: R.ti, table: () => [hd, ...b.slice(i, i + 6)] }); }
    else if (R.pays) for (let i = 0; i < PAYS.length; i += 6) PGS.push({ ti: R.ti, pays: PAYS.slice(i, i + 6), foot: i + 6 >= PAYS.length ? R.foot : null });
    else if (R.feats) R.feats.forEach((x, i) => PGS.push({ ti: R.ti, feats: [x], foot: i === R.feats.length - 1 ? R.foot : null }));
    else if (R.btns) { PGS.push({ ti: R.ti, btns: [0, 4] }); PGS.push({ ti: R.ti, btns: [4, 99] }); }
    else for (const part of (typeof R.body === 'function' ? R.body() : R.body).split('\n\n')) PGS.push({ ti: R.ti, body: part });
  }
  const P = panel(wD, hD, 'HOW TO PLAY'); let page = 0, pc = null;
  const x0 = -P.iw / 2, f = port ? 34 : 30, navY = hD / 2 - 100, y0 = P.top, room0 = TINY ? hD / 2 - 55 - y0 : navY - (port ? 92 : 86) - y0;
  const pg = P.T(30, 0xd8e6ff); pg.anchor.set(0.5); pg.y = navY; P.p.addChild(pg);
  const nav = (d) => () => { page = (page + d + PGS.length) % PGS.length; show(); };
  const bw = port ? 190 : TINY ? 140 : 250;
  const prev = await pbtn(P, 'BACK', bw, true, nav(-1)), next = await pbtn(P, 'NEXT', bw, false, nav(1)), cl = await pbtn(P, 'CLOSE', bw, true, () => P.close());
  if (TINY) { const tY = P.ti.y; prev.position.set(-wD / 2 + 140, tY); next.position.set(wD / 2 - 290, tY); cl.position.set(wD / 2 - 135, tY); pg.visible = false; P.ti.x = -65; }
  else if (port) { prev.position.set(-wD / 2 + 150, navY); next.position.set(wD / 2 - 150, navY); cl.position.set(0, navY + 0); pg.y = navY - 62; }
  else { prev.position.set(-wD / 2 + 200, navY); next.position.set(wD / 2 - 200, navY); cl.position.set(0, navY); pg.position.set(wD / 2 - 200, navY - 58); }
  function show() {
    if (pc) pc.destroy({ children: true }); pc = new Container(); P.p.addChild(pc); const R = PGS[page];
    P.ti.text = TINY ? `${R.ti}  ${page + 1}/${PGS.length}` : R.ti; fitT(P.ti, TINY ? 300 : wD * 0.62); pg.text = `${page + 1} / ${PGS.length}`;
    let footH = 0; const y = y0;
    if (R.foot) { const ft = para(P, pc, R.foot, 0, 0, P.iw, f * 0.8, 0xd8e6ff, 'center', 100); footH = ft.height + 12; ft.y = y0 + room0 - ft.height; }
    const room = room0 - footH;
    if (R.table) {
      const rows = R.table(), cw = port ? [0.44, 0.16, 0.2, 0.2] : [0.4, 0.18, 0.2, 0.22], rh = Math.min(port ? 64 : TINY ? 48 : 52, room / rows.length);
      rows.forEach((row, i) => { let x = x0; if (i % 2 === 0 && i) pc.addChild(new Graphics().roundRect(x0 - 10, y + i * rh, P.iw + 20, rh, 8).fill({ color: 0x000000, alpha: 0.22 }));
        row.forEach((cell, j) => { const t = P.T(i ? rh * 0.66 : rh * 0.5, i ? (j === 3 ? 0xffd65a : 0xffffff) : 0xd8e6ff); t.anchor.set(j ? 0.5 : 0, 0.5); t.text = cell; t.position.set(j ? x + (cw[j] * P.iw) / 2 : x, y + i * rh + rh / 2); fitT(t, cw[j] * P.iw - 10); pc.addChild(t); x += cw[j] * P.iw; }); });
    }
    if (R.pays) {
      const PY = Array.isArray(R.pays) ? R.pays : PAYS, cols = port || TINY ? 2 : 3, rows = Math.ceil(PY.length / cols), cw = P.iw / cols, rh = room / rows, sz = Math.min(rh * 0.9, port ? 130 : 120);
      PY.forEach(([s, , v], i) => { const cx = x0 + (i % cols) * cw, cy = y + Math.floor(i / cols) * rh, sp = new Sprite(frames[s][0]); sp.anchor.set(0.5); sp.scale.set(sz / Math.max(sp.texture.width, sp.texture.height)); sp.position.set(cx + sz / 2, cy + rh / 2); pc.addChild(sp);
        const t = P.T(Math.min(rh * (TINY ? 0.3 : 0.2), port ? 30 : 28)); t.style.lineHeight = t.style.fontSize * 1.15; t.anchor.set(0, 0.5); t.text = `6: ${fxm(v[3] / 100)}   5: ${fxm(v[2] / 100)}\n4: ${fxm(v[1] / 100)}   3: ${fxm(v[0] / 100)}`; t.position.set(cx + sz + 14, cy + rh / 2); fitT(t, cw - sz - 22); pc.addChild(t); });
    }
    if (R.feats) {
      const rh = room / R.feats.length, sz = Math.min(rh * 0.86, port ? 220 : 150);
      R.feats.forEach(([s, txt], i) => { const cy = y + i * rh, sp = new Sprite(frames[s][0]); sp.anchor.set(0.5); sp.scale.set(sz / Math.max(sp.texture.width, sp.texture.height)); sp.position.set(x0 + sz / 2, cy + rh / 2); pc.addChild(sp);
        const t = para(P, pc, txt, x0 + sz + 26, 0, P.iw - sz - 26, f, 0xffffff, 'left', rh - 8); t.y = cy + (rh - t.height) / 2; });
    }
    if (R.btns) {
      const items = [[spinBtn, 'SPIN, OR THE SPACE BAR. TAP DURING A ROUND TO SKIP A CUTSCENE OR COUNT.'], [btnMinus, 'MINUS AND PLUS: CHANGE THE BET.'], [btnBonus, 'BONUS: CHOOSE A BONUS MODE' + (noBuy() ? '. TAP A CARD, THEN CONFIRM OR CANCEL.' : ' OR BUY THE RAID. FULL / GENTLE SWITCHES THE RAID CARDS; TAP A CARD, THEN CONFIRM OR CANCEL.')],
        [btnTurbo, 'TURBO: FASTER ROUNDS.'], [btnAuto, 'AUTO: CHOOSE 10, 25, 50 OR 100 SPINS IN A ROW. TAP AGAIN OR SPIN TO STOP.'], [btnSound, 'SOUND ON OR OFF.'], [btnMenu, 'MENU: SETTINGS AND THESE RULES.']]
        .filter(([b]) => !(b === btnTurbo && JUR.disabledTurbo) && !(b === btnAuto && JUR.disabledAutoplay)).slice(...(Array.isArray(R.btns) ? R.btns : [0, 99]));
      const rh = room / items.length, sz = Math.min(rh * 0.86, 90);
      items.forEach(([b, txt], i) => { const cy = y + i * rh, sp = new Sprite(b.texture); sp.anchor.set(0.5); sp.scale.set(sz / Math.max(b.texture.width, b.texture.height)); sp.position.set(x0 + sz / 2, cy + rh / 2); pc.addChild(sp);
        const t = para(P, pc, txt, x0 + sz + 24, 0, P.iw - sz - 24, f, 0xffffff, 'left', rh - 4); t.y = cy + (rh - t.height) / 2; });
    }
    if (R.body) { const str = typeof R.body === 'function' ? R.body() : R.body; para(P, pc, str, 0, y, P.iw, R.ti === 'DISCLAIMER' ? f * 0.95 : f * 1.08, 0xffffff, 'center', room); }
    P.fit();
  }
  show(); window.__rulesPage = (n) => { page = n < 0 ? PGS.length + n : n; show(); return PGS.length; };
}
// ---- settings: sound and turbo, and the rules ----
function setTurbo(on) { turbo = on; SPEED = turbo ? 2 : +(Q.get('speed') || 1); btnTurbo.baseTint = turbo ? 0xffd65a : 0xffffff; btnTurbo.tint = btnTurbo.baseTint; }
if (saved) { if (saved.muted) setMuted(true); if (saved.turbo && !JUR.disabledTurbo) setTurbo(true); }   // a rotation reload keeps sound off and turbo (guideline 107)
function setMuted(m) { muted = m; master.gain.value = muted ? 0 : MASTER_V; btnSound.baseTint = muted ? 0x6a6a6a : 0xffffff; btnSound.tint = btnSound.baseTint; }
async function openSettings() {
  if (PANEL_OPEN.n || menuOpen) return; const port = LAYOUT === 'port', P = panel(port ? 700 : 1000, port ? 840 : 720, 'SETTINGS');
  const go = await pbtn(P, 'HOW TO PLAY', port ? 460 : 520, false, () => { P.close(); openRules(); }); go.y = P.top + 80;
  const rows = [['SOUND', () => !muted, (v) => setMuted(!v)], ...(JUR.disabledTurbo ? [] : [['TURBO', () => turbo, (v) => setTurbo(v)]])];
  for (let i = 0; i < rows.length; i++) {
    const [name, get, set] = rows[i], y = P.top + 215 + i * 120, t = P.T(port ? 50 : 48); t.anchor.set(0, 0.5); t.text = name; t.position.set(-P.iw / 2 + 30, y); P.p.addChild(t);
    let b = null; const mk = async () => { if (b) b.destroy({ children: true }); b = await pbtn(P, get() ? 'ON' : 'OFF', port ? 220 : 240, !get(), () => { set(!get()); mk(); }); b.position.set(P.iw / 2 - 140, y); }; await mk();
  }
  const cl = await pbtn(P, 'CLOSE', port ? 300 : 320, true, () => P.close()); cl.y = P.hD / 2 - 110;
}
// ---- Bet Replay (Engine's layout): what was played, START REPLAY, a compact strip while it runs, the same panel again with PLAY AGAIN ----
const REP = { mode: 'BASE', betC: 100, cm: 1, pm: 0, book: null, strip: null };
if (REPLAY) { const R = REPB || {}, q0 = (Q0.get('mode') || '').toUpperCase(), r0 = (R.mode || '').toUpperCase(), k = MNAME[r0] ? r0 : MNAME[q0] ? q0 : 'BASE', a = +(Q0.get('amount') || 0);
  REP.mode = k; REP.betC = a > 0 ? a / 1e4 : 100; REP.cm = R.costMultiplier || costOf(k); REP.book = asBook(R); REP.pm = R.payoutMultiplier != null ? +R.payoutMultiplier : REP.book.payoutMultiplier / 100; }
async function replayPanel(again) {
  const port = LAYOUT === 'port', P = panel(port ? 720 : 1000, port ? 1000 : 720, 'BET REPLAY');
  const rows = [['MODE', MNAME[REP.mode] || REP.mode], ['BASE BET', money(REP.betC)], ['COST MULTIPLIER', fxm(REP.cm)], ['TOTAL BET COST', money(REP.betC * REP.cm)], ['PAYOUT MULTIPLIER', fxm(REP.pm)], ['TOTAL WIN', money(REP.betC * REP.pm)]];
  const rh = port ? 74 : 54, iw = P.iw - 20;
  rows.forEach(([a, b], i) => { const y = P.top - 20 + i * rh; if (i % 2 === 0) P.p.addChild(new Graphics().roundRect(-iw / 2 - 10, y, iw + 20, rh - 4, 8).fill({ color: 0x000000, alpha: 0.22 }));
    const ta = P.T(port ? 34 : 32, 0xd8e6ff); ta.anchor.set(0, 0.5); ta.text = a; ta.position.set(-iw / 2, y + rh / 2 - 2); fitT(ta, iw * 0.55); P.p.addChild(ta);
    const tb = P.T(port ? 38 : 36, i === 5 ? 0xffd65a : 0xffffff); tb.anchor.set(1, 0.5); tb.text = b; tb.position.set(iw / 2, y + rh / 2 - 2); fitT(tb, iw * 0.43); P.p.addChild(tb); });
  const ny = P.top - 20 + rows.length * rh + 14; para(P, P.p, 'THIS IS A REPLAY OF A PREVIOUS ROUND. NO BETS WILL BE PLACED.', 0, ny, iw, port ? 30 : 28, 0xffffff, 'center', P.hD / 2 - 170 - ny);
  const go = await pbtn(P, again ? 'PLAY AGAIN' : 'START REPLAY', port ? 480 : 520, false, () => { P.close(); runReplay(); }); go.y = P.hD / 2 - 110;
  window.__replayGo = () => { if (!P.closed) { P.close(); runReplay(); } };
}
function runReplay() {
  const port = LAYOUT === 'port', c = new Container(); stage.addChild(c); REP.strip = c;
  const a = label(port ? 40 : 60, 0xffd65a), b = label(port ? 30 : 44, 0xffffff); a.anchor.set(0, 0.5); b.anchor.set(0, 0.5); c.addChild(a, b);
  a.text = 'REPLAY: ' + (MNAME[REP.mode] || REP.mode); b.text = `${money(REP.betC)} x ${fxm(REP.cm)} = ${money(REP.betC * REP.cm)}   WIN ${fxm(REP.pm)}`; b.y = port ? 44 : 64;
  c.position.set(port ? 30 : 40, port ? 140 : 210);
  if (!isBuy(REP.mode) && REP.mode !== 'BASE') { spinMode = REP.mode; showTag(); }
  spinOnce(null, { mode: REP.mode, betC: REP.betC, book: REP.book, open: false, replay: true });
}
function replayDone() { if (REP.strip) { REP.strip.destroy({ children: true }); REP.strip = null; } setTimeout(() => replayPanel(true), 600); }
// Engine keeps a round the player left unfinished: say so, play it, then close it on the server
async function resumeOpen(r) {
  const m = MNAME[r.mode] ? r.mode : 'BASE', bc = (r.amount || 1e6) / 1e4;
  await notice('YOU LEFT A ROUND UNFINISHED', `${MNAME[m]}, BET ${money(bc)}. PRESS TO FINISH IT.`, 'FINISH IT');
  BETS.forEach((v, j) => { if (Math.abs(v - bc) < Math.abs(BETS[betI] - bc)) betI = j; }); showBet();   // the bet stays at the round's own (guideline 187)
  await spinOnce(null, { mode: m, betC: bc, book: asBook(r), open: true });
}
// jurisdiction switches and the replay: a control that may not be used is dimmed and stops taking taps (the bar is one painted picture)
function lockBtn(b, extra) { b.baseTint = 0x4a4a4a; b.tint = b.baseTint; b.eventMode = 'none'; if (extra) extra.visible = false; }
if (JUR.disabledTurbo) lockBtn(btnTurbo);
if (JUR.disabledAutoplay) lockBtn(btnAuto, autoT);
if (REPLAY) { for (const b of [btnMinus, btnPlus, btnTurbo, btnAuto, btnBonus]) lockBtn(b); lockBtn(spinBtn); fitVal('panel_bal', 'REPLAY'); fitVal('panel_bet', money(REP.betC * REP.cm)); }

// ---------- tiny screens (400x225 and the like): the painted word labels are a few pixels high there, so larger stencil labels sit over them ----------
const smallL = new Container(); smallL.eventMode = 'none'; rattle.addChild(smallL);
{
  const port = LAYOUT === 'port', items = [['BALANCE', LJ.panel_bal], ['BET', LJ.panel_bet], ['WIN', LJ.panel_win], ['TURBO', LJ.btn_turbo], ['AUTO', LJ.btn_auto], ['BONUS', LJ.btn_bonus]];
  for (const [t, Pn] of items) {
    const isBtn = !!Pn.d, px = port ? 34 : 64, x = label(px, 0xffffff); x.text = t; x.anchor.set(0.5, isBtn ? 0 : 1);
    if (port && t === 'BONUS') { x.anchor.set(0, 0.5); x.position.set(Pn.cx + Pn.d * 0.5 + 8, Pn.cy); }   // phone: beside the grenade (under it would sit on BALANCE)
    else if (isBtn) x.position.set(Pn.cx, Pn.cy + Pn.d * 0.5 - px * 0.15); else x.position.set(Pn.cx, Pn.cy - (port ? 58 : 92));
    smallL.addChild(x);
  }
}
// social mode: the bar art has no painted BET word (land_ui_soc / port_ui_soc), so a stencil PLAY sits where it was, at the painted words' size
const socBet = label(LAYOUT === 'port' ? 21 : 36, 0xeedcaa); socBet.text = 'BET'; socBet.anchor.set(0.5, 1); socBet.eventMode = 'none';
socBet.position.set(LJ.panel_bet.cx, LJ.panel_bet.cy - (LAYOUT === 'port' ? 76 : 96)); socBet.visible = false; if (SOCIAL) rattle.addChild(socBet);
function smallLabels() { smallL.visible = S < (LAYOUT === 'port' ? 0.36 : 0.22); socBet.visible = SOCIAL && !smallL.visible; }
smallLabels(); addEventListener('resize', smallLabels);

// ---------- ticker ----------
app.ticker.add((tk) => {
  const real = Math.min(tk.deltaMS / 1000, 1 / 15), dt = real * SPEED;
  stepTweens(dt); stepTimers(dt); stepAnims(dt); gauge && gauge.step(real); ambient(real); nvPulse(real); if (hero) { heroFollow(); stepCues(); }
});

// first board: the landing board of a real losing book, then ready
const M0 = await BOOKS_P; bookCache.BASE = Promise.resolve(M0);
{ let k = 99; for (const b of M0.books) for (const e of b.events) if (e.type === 'tumble' && e.intel && e.step < k) k = e.step; if (k < 99) INTEL_AT = k; console.log('Intel fills at', INTEL_AT, 'tumbles'); setPlqN(intelNeed({ hot: spinMode === 'HOT_ZONE' })); }
if (Q.get('force')) { delete bookCache.BASE; }
if (MODE === 'RECON' || MODE === 'HOT_ZONE') await setSpinMode(MODE);
else if (TEST_BUY && !NET) getBooks(TEST_BUY);
{ const losers = M0.books.filter((b) => b.payoutMultiplier === 0); await dropIn(boardToGrid(losers[Math.floor(rnd() * losers.length)].events[0].board)); }
// Stage 6 start-up: a server failure stops here with a painted notice; a replay waits on its panel; a round left open is finished first
if (NETFAIL) { await notice(REPLAY ? 'REPLAY NOT FOUND' : netWord(NETFAIL), 'RELOAD THE GAME TO TRY AGAIN.', ''); await new Promise(() => {}); }
window.__ready = true;
if (REPLAY) replayPanel(false);
else if (AUTH && AUTH.round && AUTH.round.active) resumeOpen(AUTH.round);
maybeHD();
// test hooks: screen position of a control, and the money state (used by tools/tap_test.mjs)
window.__btn = (n) => { const o = { spin: spinBtn, minus: btnMinus, plus: btnPlus, turbo: btnTurbo, auto: btnAuto, bonus: btnBonus, menu: btnMenu }[n]; const g = o.getGlobalPosition(); return { x: g.x, y: g.y }; };
window.__money = () => ({ balanceC, bet: betC(), busy, rounds: stats.rounds, auto: auto.left, menuOpen, spinMode });
// recorder / check hook: play n random rounds on auto (in the ?mode= buy mode, if one is given), then set __done
window.__go = (n = 40) => new Promise((res) => { AC.resume(); seaBed(); auto.left = n; showAuto(); auto.onDone = () => { window.__done = true; console.log('STATS ' + JSON.stringify(stats)); res(stats); }; spinOnce(TEST_BUY); });
// film hook: goes through the real menu like a player (open BONUS, pick the card, CONFIRM), then plays that round
window.__demoBuy = async (key, gent = false, base = 'BASE') => {
  AC.resume(); seaBed();
  pressLook(btnBonus); gentle = gent; await openMenu(); await wait(1.6);
  const c = menuCards.find((x) => x.key === key); await pickCard(c); await wait(MD[key].confirm ? 2.0 : 0.6);
  if (confirmC) confirmC.ok.emit('pointerdown', { stopPropagation() {} });
  await wait(0.5); while (busy) await wait(0.2);
  window.__done = true;
};
window.__pos = (what) => { const o = what === 'ok' ? confirmC && confirmC.ok : what === 'no' ? confirmC && confirmC.no : menuCards.find((x) => x.key === what); if (!o) return null; const g = o.getGlobalPosition(); return { x: g.x, y: g.y }; };
// film hook: a tour of the mode menu (FULL / GENTLE, a CONFIRM card and CANCEL, HOT ZONE confirmed and two spins, RECON on and two spins)
window.__demoTour = async () => {
  AC.resume(); seaBed(); const tapC = async (k) => { const c = menuCards.find((x) => x.key === k); await pickCard(c); };
  pressLook(btnBonus); await openMenu(); await wait(2);
  await tapC('GO_LOUD'); await wait(2.2); tapLook(confirmC.no); confirmC.destroy({ children: true }); confirmC = null; await wait(0.8);
  gentle = true; menuOpen = false; await openMenu(); await wait(1.8);
  await tapC('EXTRACTION'); await wait(2.2); tapLook(confirmC.no); confirmC.destroy({ children: true }); confirmC = null; await wait(0.6);
  gentle = false; menuOpen = false; await openMenu(); await wait(1);
  await tapC('HOT_ZONE'); await wait(2); confirmC.ok.emit('pointerdown', { stopPropagation() {} }); await wait(1);
  for (let k = 0; k < 2; k++) { await spinOnce(); await wait(0.4); }
  pressLook(btnBonus); await openMenu(); await wait(1.2); await tapC('RECON'); await wait(1);
  for (let k = 0; k < 2; k++) { await spinOnce(); await wait(0.4); }
  window.__done = true;
};
window.__demoHud = async (armed = true) => { await buildHud(); setScene('raid'); raidHud.visible = true; hudSpins(3, 15); hudExtraction(armed, false); };
// screenshot hook: open the menu (and the confirm card for `key`), without starting anything
window.__demoMenu = async (key = null) => { await openMenu(); if (key) { await wait(0.5); await pickCard(menuCards.find((x) => x.key === key)); } };
if (Q.get('check')) window.__go(+Q.get('check'));
