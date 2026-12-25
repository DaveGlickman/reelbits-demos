import { STAT as BAKE, HURRY, follow, moving, toned, tonedLater } from './bake.js';    
import { __rac } from './raccoon.js';
import { HEAL, watch, look, back, again } from './heal.js';
import { __dr } from './wall.js';



import { roundPlan, LINES4, LINES6, KEY, PADLOCK } from './round.js';
import { stopTimes } from './stops.js';
import { picture, bytes } from './get.js';
import { whole, money as moneyRaw, bare, even, mark, trimmed, qs as QS, API, RGS_ON, REPLAY, LOGIN, post, replayRound, say, setSocial, setCurrency } from './money.js';
const HOOKS = {};
 
const FROM_PLATFORM = ['rgs_url', 'sessionID', 'lang', 'currency', 'device', 'social', 'replay', 'game', 'version', 'mode', 'event', 'amount'], qs = { get: (k) => (RGS_ON && !FROM_PLATFORM.includes(k) ? null : QS.get(k)) };
const MNY = new Map(), money = (v) => { if (G.blocked) return '-'; let s = MNY.get(v); if (s === undefined) { if (MNY.size > 600) MNY.clear(); MNY.set(v, s = moneyRaw(v)); } return s; };        
const kept = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } }, keep = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {   } };

const canvas = document.getElementById('c'); let ctx = follow(canvas.getContext('2d')); const ctxMain = ctx;    
const DIALS = ['BRASS', 'SILVER', 'GOLD', 'DIAMOND'];
const KEY_IN10 = [8, 5, 3, 2];    
const ODDS = { vault: [252, 263, 277, 302], big: [3601, 2290, 1577, 1517], vaultDep: [63, 76, 94, 108], bigDep: [889, 656, 522, 531] };    
const oddsNote = (i) => { const d = G.deposit, n = whole; return `VAULT 1 IN ${n((d ? ODDS.vaultDep : ODDS.vault)[i])}   100X 1 IN ${n((d ? ODDS.bigDep : ODDS.big)[i])}`; };
const factNote = (i) => `KEY ${KEY_IN10[i]} IN 10, DIAL TO X${DIAL_TOP[i]}`;
const keyNote = (i) => `KEY: ${KEY_IN10[i]} ROUNDS IN 10`, dialUpNote = (i) => 'DIAL UP TO X' + DIAL_TOP[i];
 
const resting = () => !G.busy && performance.now() / 1000 % 8 > 5 && !(G.pickT && performance.now() / 1000 - G.pickT < 4);
const doesNote = (i) => resting() ? keyNote(i) : 'KEY IS WILD, DIAL UP TO X' + DIAL_TOP[i];
let J = {}; const TOPBET = {}, barred = (id) => (id === 'turbo' && J.disabledTurbo) || (id === 'auto' && J.disabledAutoplay) || (id === 'bonus' && J.disabledBuyFeature);    
const DIAL_TOP = [2, 3, 5, 10];   
const BETS = [0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100];
const VNEW = qs.get('vault') !== 'old', BASEV = qs.get('look') !== 'old';       

const DOORCLIP = VNEW ? Object.assign(document.createElement('video'), { src: './art/vault_door.mp4', muted: true, playsInline: true, preload: 'none' }) : null;   
const RIGON = qs.get('rig') !== '0';
const COUNTER = qs.get('bar') !== 'old';   
const FORCE_BOOK = !RGS_ON && qs.get('book') ? +qs.get('book') : null, FORCE_MODE = !RGS_ON || REPLAY ? qs.get('mode') || null : null;    
const COST = { DEPOSIT_BRASS: 1.5, DEPOSIT_SILVER: 1.5, DEPOSIT_GOLD: 1.5, DEPOSIT_DIAMOND: 1.5, CRACK_THE_VAULT: 70, GOLDEN_DIALS: 200 };
const TIERS = [[250, 't_insidejob', 'INSIDE JOB!'], [50, 't_loaded', 'LOADED!'], [10, 't_unlocked', 'UNLOCKED!']];
const priceTiers = (c) => (c > 1.5 ? [[10 * c, 't_insidejob'], [3 * c, 't_loaded'], [1.5 * c, 't_unlocked']] : c > 1 ? TIERS.map((q) => [q[0] * c, q[1]]) : TIERS);    
const calmBelow = (c) => (c > 1.5 ? 1.5 * c : c);   


const IMG = {};

const RUBY_WIN = qs.get('rubywin') === 'gemini' ? { file: 'win_ruby_gemini.webp', fps: 12 } : { file: 'win_ruby_drawn.webp', fps: 13 };
 
const STAND = /^(dial|door4|u3_spin|u3_stop|v_box_open|v_box_shut|v_box_used|counter|counter_wide|bg_(port|wide)_lamp[LR]|padlock|key|s\d|u_panel|u_plate|u_plate_on|u_plate_stop|wheel|bolt|u3_\w+)$/;
function standIn(k) { const c = document.createElement('canvas'), big = k === 'u3_spin' || k === 'u3_stop'; c.width = c.height = big ? 300 : 64; if (big) { const x = c.getContext('2d'); x.beginPath(); x.arc(150, 150, 144, 0, 7); x.fillStyle = k === 'u3_spin' ? '#0f4a2c' : '#7a1410'; x.fill(); x.lineWidth = 12; x.strokeStyle = '#c8922e'; x.stroke(); x.fillStyle = '#ffd75a'; x.font = '76px SafeBold, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(k === 'u3_spin' ? 'SPIN' : 'STOP', 150, 156, 230); } return c; }
const GONE = new Map(), load = (k, src) => picture('./art/' + src).then((i) => { if (i) GONE.delete(k); else GONE.set(k, src); if (!i) { console.warn('picture missing:', src); if (STAND.test(k)) IMG[k] = standIn(k); return; } if (/^t_|^d3_wheel/.test(k)) { const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; c.getContext('2d').drawImage(i, 0, 0); IMG[k] = c; } else IMG[k] = i; });    
const UI = ['window_short', 'window_long'];
const SWAY = { p: 0, a: 0, t: 0 }, KOUT = 0.5; let K3 = null;    
 
const PICS = { port: { first: { counter: 'counter', bgPort: 'bg_port', bg_port_nolamps: 'bg_port_nolamps', bg_port_lampL: 'bg_port_lampL', bg_port_lampR: 'bg_port_lampR' }, late: { d2p_open: 'd2p_open', d2p_leafL: 'd2p_leafL', d2p_leafR: 'd2p_leafR', ve_front_port: 've_front_port', vd_closed_port: 'vd_closed_port', vd_wheel_port: 'vd_wheel_port', bgVaultPort: 'bg_vault_port' } },
  wide: { first: { counter_wide: 'counter_wide', bgWide: 'bg_wide', bg_wide_nolamps: 'bg_wide_nolamps', bg_wide_lampL: 'bg_wide_lampL', bg_wide_lampR: 'bg_wide_lampR' }, late: { d2_open: 'd2_open', d2_leafL: 'd2_leafL', d2_leafR: 'd2_leafR', ve_front: 've_front', vd_closed: 'vd_closed', vd_wheel: 'vd_wheel', bgVaultWide: 'bg_vault_wide' } } };
const sideOf = () => (innerWidth / innerHeight < 0.9 ? 'port' : 'wide'), fetchPics = (o) => Object.entries(o).map(([k, f]) => load(k, f + '.webp')), HAVE = {}, SIDE0 = sideOf(), LATE = { ok: false, p: null, w: null };
function wins() { return (LATE.w ||= Promise.all([load('win0', RUBY_WIN.file), ...['emerald', 'pearls', 'watch', 'goldbar'].map((n, k) => load('win' + (k + 1), `win_${n}_drawn.webp`)), ...TIERS.map((t) => load(t[1], t[1] + '.webp')), load('t_bankvault', 't_bankvault.webp'), load('t_maxwin', 't_maxwin.webp')])); }
function late() { LATE.p ||= Promise.all([wins(), ...fetchPics(PICS[SIDE0].late)]).then(() => { LATE.ok = true; }); return LATE.p; }
 
Promise.all([load('key3d', 'key3d.webp'), fetch('art/key3d.json').then((r) => r.json())]).then(([, j]) => { K3 = j; if (!document.getElementById('load') && !G.busy && !G.vault && G.keyAt != null) G.pickA = { t: performance.now() / 1000, c: G.keyAt, from: null }; }).catch((e) => console.warn('no 3D key:', e.message));
await Promise.all([...fetchPics(PICS[SIDE0].first), __dr.first(), ...[0, 1, 2, 3, 4].map((k) => load('s' + k, `s${k}.webp`)), load('key', 'key.webp'), load('key_set', 'key_set.webp'), load('edge_arrow', 'edge_arrow.webp'), load('key_stone', 'key_stone.webp'), ...[0, 1, 2, 3, 4, 5].map((k) => load('vel' + k, `vel${k}.webp`)), load('v_frame', 'v_frame.webp'), load('v_bulb_on', 'v_bulb_on.webp'), load('v_bulb_off', 'v_bulb_off.webp'), load('padlock', 'padlock.webp'), load('dial', 'dial.webp'), load('box', 'box.webp'), load('door4', RIGON ? 'doorframe_nowheel.webp' : 'doorframe.webp'), load('wheel', 'door_wheel.webp'), load('bolt', 'door_bolt.webp'), load('u_panel', 'u_panel.webp'), load('pearls_gap', 'pearls_gap.webp'), load('door_strain_glow', 'door_strain_glow.webp'), load('door_crack', 'door_crack.webp'), ...[0, 1, 2, 3, 4, 5, 6, 7].map((k) => load('puff' + k, `puff${k}.webp`)), load('pearl_one', 'pearl_one.webp'), ...['watch_p0', 'watch_p1', 'watch_p2', 'hand_h', 'hand_m', 'bar0', 'bar1', 'bar2', 'glint_wedge', 'glint_streak', 'glint_spark'].map((n) => load(n, n + '.webp')), ...['ruby', 'emerald', 'pearls', 'watch', 'bars'].flatMap((n) => [load(n + '_set', n + '_set.webp'), load(n + '_stone', n + '_stone.webp')]), ...[...Array(12).keys()].map((k) => load('fx' + k, `fx_${k}.webp`)), ...(VNEW ? [] : [load('door6', 'doorframe6.webp')]), load('logo', 'logo_easy.webp'),
  load('u3_sound_on', 'u3_sound_on.webp'), load('u3_sound_off', 'u3_sound_off.webp'), ...UI.map((k) => load('u_' + k, `u_${k}.webp`)), ...['spin', 'stop', 'minus', 'plus', 'turbo', 'auto', 'info'].map((k) => load('u3_' + k, `u3_${k}.webp`)), lettering(), load('u_plate', 'u_plate.webp'), load('u_plate_stop', 'u_plate_stop.webp'), ...(VNEW ? ['box_shut', 'box_open', 'box_used', 'tag_bronze', 'tag_silver', 'tag_gold', 'tag_ruby', 'lamp_off', 'lamp_on', 'drill'].map((k) => load('v_' + k, `v_${k}.webp`)) : []), load('u_plate_on', 'u_plate_on.webp')]);
HAVE[SIDE0] = true;
 
const lacking = () => { const p = SIDE0 === 'port', A = [p ? 'counter' : 'counter_wide', 'key', 's0', 's1', 's2', 's3', 's4'].filter((k) => GONE.has(k)); if (GONE.has(p ? 'bgPort' : 'bgWide') && GONE.has(p ? 'bg_port_nolamps' : 'bg_wide_nolamps')) A.push(p ? 'bgPort' : 'bgWide'); return A; };
if (lacking().length) await Promise.all([...GONE].map(([k, src]) => load(k, src))); const NOART = lacking().length > 0;
  wins();
  load('lock_plate', 'lock_plate.webp'); load('coin_turn', 'coin_turn.webp'); load('gold_heap', 'gold_heap.webp'); load('dbit', 'dbit.webp'); for (let k = 0; k < 3; k++) load('dmark' + k, `dmark${k}.webp`); for (let k = 0; k < 43; k++) load('gd' + k, `gd${k}.webp`); for (let o = 86; o <= 138; o += 4) load('gdx' + o, `gdx${o}.webp`); load('gd_still', 'gd_still.webp'); load('gring', 'gring.webp'); for (const q of ['ajar', 'wide', 'open', 'body']) load('bd_' + q, `bd_${q}${q === 'body' ? '' : '_nw'}.webp`); for (const q of ['wheel', 'dial', 'lock', 'padlock']) load('d3_' + q, `d3_${q}.webp`); load('gd42d', 'gd42d.webp'); load('drawer', 'drawer.webp'); [0, 1, 2].forEach((k) => load('comp' + k, `comp${k}.webp`));    
const pieceImg = (v) => (v === KEY ? IMG.key : v === PADLOCK ? IMG.padlock : IMG['s' + v]);
const fitIm = (im, cx, cy, z) => { const k = z / Math.max(im.width, im.height), w = im.width * k, h = im.height * k; ctx.drawImage(im, cx - w / 2, cy - h / 2, w, h); };    
const stoneImg = (v) => (v === KEY ? IMG.key_stone || IMG.key : IMG[['ruby', 'emerald', 'pearls', 'watch', 'bars'][v] + '_stone'] || pieceImg(v));    


 
async function lettering() { const b = await bytes('./fonts/SafeBold.ttf'); if (!b) return; try { const f = new FontFace('SafeBold', await b.arrayBuffer()); await f.load(); document.fonts.add(f); } catch (e) { console.warn('lettering:', e.message); } }
const known = () => G.balance != null || !!G.replay, balWord = (w) => (G.balance == null ? '' : fitAmt(w, money(G.balance), bare(G.balance))), winWord = () => (known() ? money(G.win) : ''), betWord = (v, w) => (known() ? fitAmt(w, money(v), bare(v)) : '');    
 
function fitAmt(w, ...A) { if (!w || L.kind !== 'mini') return A[0]; ctx.save(); ctx.font = FONT(8.2 / S); const q = A.find((s) => ctx.measureText(say(s)).width <= w); ctx.restore(); return q ?? A[A.length - 1]; }
const beside = (lab, fig, full) => (fig && fig !== full && /^[\d.,]+$/.test(fig) ? lab + ' ' + mark() : lab);    
const trim0 = (s) => (/\.\d*0$/.test(s) ? s.replace(/\.?0+$/, '') : s);
const G = { dial: qs.get('dial') != null ? +qs.get('dial') : (kept('sc_reel') != null ? +kept('sc_reel') : null), deposit: false, betI: 3, balance: RGS_ON ? null : 1000,     win: 0, winT: 0, busy: false, turbo: qs.get('turbo') === '1' || (qs.get('turbo') == null && kept('sc_turbo') === '1'), auto: false, info: false,
  n: 4, spinning: [], spinT: 0, taps: [], pops: [], parts: [], mult: 1, ladder: null, lamps: 0, vault: null, banner: null, fatal: null, rounds: 0, log: [], dialSpin: 0, press: null, buy: null, menu: null, infoPage: 0, replay: null };
const bet = () => BETS[Math.max(0, Math.min(BETS.length - 1, G.betI | 0))] || BETS[0];    
const barCost = () => (FORCE_MODE && !G.busy && G.rounds > 0 && !G.replay ? 1 : COST[mode()] || 1);    
const rm0 = () => (G.replay && G.replay.mode) || (G.resume && G.resume.mode) || mode();
const mode = () => FORCE_MODE || G.buy || (G.deposit ? 'DEPOSIT_' : '') + DIALS[G.dial ?? 1];
const BUY_DIAL = { CRACK_THE_VAULT: 2, GOLDEN_DIALS: 2 };   
const dispDial = () => { const m = FORCE_MODE || G.buy; if (!m) return G.dial; const d = BUY_DIAL[m] ?? DIALS.indexOf(m.replace('DEPOSIT_', '')); return d < 0 ? G.dial : d; };
const held = () => G.busy || G.auto || G.resume;    
function pickReel(c) { if (held() || c < 0 || c > 3) return; if (G.swing) shutSwing(); const now0 = performance.now() / 1000, had = G.keyAt; if (had === c && G.dial === c) { G.keyWave = now0; sfx('padlock', 0.4, 1.4); } else { G.pickA = { t: now0, c, from: had != null && had !== c ? had : null }; const o = G.pickA.from != null ? KOUT * 1000 : 0; if (o) sfx('padlock', 0.45, 1.2); setTimeout(() => sfx('dial', 0.4, 1.5), o + 100); setTimeout(() => sfx('padlock', 0.8, 0.9), o + 780); setTimeout(() => { sfx('door', 0.45, 1.5); sfx('dial', 0.5, 1.1); }, o + 1060); [0, 1, 2, 3, 4, 5].forEach((q) => setTimeout(() => sfx('dial', 0.35, 1.2 + q * 0.08), o + 900 + q * 70)); } G.keyAt = c; if (!G.told4 && !G.vault) { G.told4 = true; G.all4 = { t: now0 + (G.pickA && !G.busy ? 1.75 + (G.pickA.from != null ? KOUT : 0) : 0.15), c }; } else if (G.all4) { G.all4.c = c; if (G.pickA && !G.busy) G.all4.t = now0 + 1.75 + (G.pickA.from != null ? KOUT : 0); }     G.dial = c; G.dialLit = 0; G.pickT = performance.now() / 1000; try { localStorage.setItem('sc_reel', c); } catch (e) {} }   
const mk = (v) => ({ v, dy: 0, sc: 1, al: 1, glow: 0, lock: 0 });
let cells = Array.from({ length: 16 }, (_, i) => mk((i * 3 + (i >> 2)) % 5));


let L, S = 1, OX = 0, OY = 0, DPR = 1, VW = 0, VH = 0, REGIONS = [];
function layout() {
  let kind = VW / VH < 0.9 ? 'port' : VH < 330 || VW < 600 ? 'mini' : 'wide'; const way = kind === 'port' ? 'port' : 'wide';
  if (!HAVE[way]) { if (HAVE[way] == null) { HAVE[way] = false; Promise.all([...fetchPics(PICS[way].first), ...fetchPics(PICS[way].late)]).then(() => { HAVE[way] = true; resize(); SOLID.clear(); }); } kind = way === 'port' ? 'wide' : 'port'; }    
  if (kind === 'port') {   
    const H = Math.max(812, Math.round(425 * VH / VW)), e = H - 812;
    const tall = Math.max(0, Math.min(1, e / 90));    
    const pc = BASEV ? 68 + 15 * tall : COUNTER ? 68 + Math.min(8, e * 0.074) : 68, pby = COUNTER ? 540 + e - 855 * pc / 162 : 182 + e * 0.85 * 0.55;
    return { kind, w: 425, h: H, cell: pc, bx: (BASEV ? 196 : 214.5) - pc * 2, by: pby, logo: e < 90 ? [228, 10 + e * 0.1, 131] : [120, 6 + e * 0.1275, 186], dialR: 31 + 3 * tall, lamps: [0, 0], info: e < 90 ? [394, 19, 15] : [398, 26 + e * 0.1275, 18], bonus: [6, e < 90 ? 6 + e * 0.1 : 4 + e * 0.1, e < 90 ? 96 : 112, 60],
      pick: { x: 10, y: 542 + e * 0.85, w: 298, h: 64, one: true }, turbo: [340, 574 + e * 0.85, 20], auto: [398, 574 + e * 0.85, 20],
      winw: [10, 616 + e * 0.85, 284, 74], spin: [360, 658 + e * 0.85, 40], bal: [10, 728 + e * 0.85, 168, 72], betw: [222, 728 + e * 0.85, 116, 72], minus: [199, 764 + e * 0.85, 21], plus: [361, 764 + e * 0.85, 21],
      F: { lab: 18, val: 28, win: 44, pick: 23, note: 16, btn: 18 }, bg: 'bgPort' };
  }
  if (kind === 'mini') return { kind, w: 400, h: 225, cell: COUNTER ? 24 : 35, bx: COUNTER ? 190 : 150, by: COUNTER ? 30 : 38, counter: [4, 161, 392], logo: [4, 4, 108], dialR: 15, lamps: [0, 0], info: [345, 138, 13], bonus: [324, 8, 74, 38],
    pick: COUNTER ? { x: 4, y: 54, w: 112, h: 19, vertical: true, gap: 3 } : { x: 4, y: 62, w: 112, h: 22, vertical: true, gap: 3 }, turbo: [345, 64, 13], auto: [345, 100, 13],
    winw: [87, 184, 53, 26], spin: [372, 174, 21], bal: [66, 186, 72, 36], betw: [158, 186, 50, 36], minus: [148, 204, 9], plus: [218, 204, 9],
    F: { lab: 8, val: 12, win: 15, pick: 10, note: 0, btn: 7 }, bg: 'bgWide' };
    const side = Math.max(0, (VW / Math.min(VW / 1024, VH / 576) - 1024) / 2), room = 46 * Math.max(0, 1 - side / 60);    
  return { kind, w: 1024, h: 576, cell: COUNTER ? (BASEV ? 70 : 66) : 80, room, bx: (COUNTER ? (BASEV ? 388 : 410) : 362) - room, by: COUNTER ? (BASEV ? 86 : 86) : 98, counter: [190 + Math.min(48, side), 429, 824], logo: [18, 10, 250], dialR: 40, lamps: [0, 0], info: [984 + Math.min(130, side), 28, 18], bonus: [16, 480, 162, 84],
    pick: COUNTER ? { x: 16, y: 137, w: BASEV ? 245 : 272, h: 56, vertical: true, gap: 2 } : { x: 16, y: 148, w: 272, h: 58, vertical: true, gap: 6 }, turbo: [884, 346, 24], auto: [990, 346, 24],
    winw: [365, 476, 111, 55], spin: [944, 452, 54], bal: [196, 480, 188, 88], betw: [432, 480, 148, 88], minus: [408, 524, 22], plus: [604, 524, 22],
    F: { lab: 21, val: 33, win: 52, pick: 26, note: 18, btn: 21 }, bg: 'bgWide' };
}
 
const SHARP = [2.5, 2], EASE = { lv: 0, a: [], g: [], touched: 0, calm: 0, ups: 0, n: 0, rate: 0, off: /noedge|film=1/.test(location.search) && !RGS_ON };
addEventListener('pointerdown', () => { EASE.touched ||= performance.now(); }, { capture: true, passive: true });
 
const PRB = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true }), flushed = () => { PRB.drawImage(canvas, 0, 0, 1, 1, 0, 0, 1, 1); PRB.getImageData(0, 0, 1, 1); };
function missing(gap, now) { if (EASE.off || !EASE.touched || document.hidden || gap > 400 || G.booting) { EASE.a.length = EASE.g.length = 0; EASE.calm = 0; return false; } if (now - EASE.touched < 500) return false; const g = EASE.g; g.push(gap); let T = g.reduce((q, v) => q + v, 0); while (T - g[0] > 3000) T -= g.shift(); if (T < 2900) return false;
  const gm = T / g.length, dev = Math.sqrt(g.reduce((q, v) => q + (v - gm) ** 2, 0) / g.length), late = g.filter((v) => v > 34.5).length / g.length; EASE.rate = 1000 / gm; return !(gm > 31 && gm < 35.5 && dev < 5) && (gm > 20 || late > 0.1); }
const setEase = (lv) => { EASE.lv = lv; EASE.a.length = EASE.g.length = 0; EASE.calm = 0; resize(); SOLID.clear(); };
function easeOff(took, miss, now) { if (took != null) { EASE.a.push(took); if (EASE.a.length > 5) EASE.a.shift(); } if (G.goldT || G.swing || G.shutT) return;
  if (EASE.lv < SHARP.length - 1) { if (miss && EASE.a.length === 5 && [...EASE.a].sort((x, y) => x - y)[2] > 14 && (window.devicePixelRatio || 1) > SHARP[EASE.lv + 1]) setEase(EASE.lv + 1); else if (!miss) EASE.a.length = 0; return; }
  if (miss) EASE.calm = 0; else EASE.calm ||= now; if (EASE.lv && !EASE.ups && EASE.calm && now - EASE.calm > 10000 && !G.busy) { EASE.ups++; setEase(EASE.lv - 1); } }
function resize() {
  DPR = Math.min(SHARP[EASE.lv], window.devicePixelRatio || 1); VW = canvas.clientWidth; VH = canvas.clientHeight; canvas.width = Math.round(VW * DPR); canvas.height = Math.round(VH * DPR);
  L = layout(); S = Math.min(VW / L.w, VH / L.h); OX = (VW - L.w * S) / 2; OY = (VH - L.h * S) / 2;
}
addEventListener('resize', () => { resize(); SOLID.clear(); }); resize();

const grid = () => { const n = G.n, s0 = L.cell * 4;
  if (G.vault && VNEW) { const V = vaultLayout(), c = V.wall[2] / n, ch = V.wall[3] / n; return { n, c, ch, x: V.wall[0], y: V.wall[1], size: V.wall[2], h: V.wall[3] }; }
  const size = s0, c = size / n; return { n, c, ch: c, x: L.bx, y: L.by, size, h: size }; };

function vaultLayout() {
  if (L.kind === 'port') { const e = L.h - 812, ry = 10 + e * 0.05, W = L.w - 12, top = ry + 78,     bot = Math.min(L.turbo[1] - L.turbo[2] - 20, L.h - L.w * 0.678 - 6 / S);        
    let ch = Math.min(W / 6 * 1.4, (bot - top) / 6), c = Math.min(W / 6, ch * 1.08); return { rail: [L.w / 2 - c * 3, ry, c * 6, 60], stack: false, wall: [L.w / 2 - c * 3, top, c * 6, ch * 6], dial: [38, ry + 30] }; }
  const mini = L.kind === 'mini', P = L.pick, top = mini ? 8 : 14, bot = COUNTER ? (mini ? 157 : 424) : mini ? 180 : 466, ch = (bot - top) / 6, c = ch * (mini ? 1.02 : 1.12), x0 = Math.max(P.x + P.w + (mini ? 8 : 38), L.w / 2 - c * 3);    
  return { rail: [P.x, mini ? (COUNTER ? 60 : 8) : 132, P.w, COUNTER ? (mini ? 96 : 290) : mini ? 168 : 330], stack: true, wall: [x0, top, c * 6, ch * 6], dial: [x0 + c * 6 + L.dialR * 1.4, top + L.dialR * 1.2] };
}


const tweens = new Set(); const sp = () => (G.turbo ? 2.2 : 1) * (G.chainK || 1);
const tween = (ms, fn = () => {}) => new Promise((res) => tweens.add({ t: 0, d: ms / 1000 / sp(), fn, res }));
const wait = (ms) => tween(ms);
const easeIn = (u) => u * u, easeOut = (u) => 1 - (1 - u) * (1 - u), backOut = (u) => 1 + 2.2 * (u - 1) ** 3 + 1.2 * (u - 1) ** 2;


const FONT = (px) => `${Math.round(px * 10) / 10}px SafeBold`;
function text(s, x, y, px, fill = '#ffd75a', align = 'center', stroke = '#2a1708', maxW = 0) {
  if (L.kind === 'mini') px = Math.max(px, 8.1 / S);    
  s = say(String(s)); ctx.font = FONT(px);
  if (maxW) { const w = ctx.measureText(s).width; if (w > maxW) { px *= maxW / w; ctx.font = FONT(px); } }
  ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  ctx.fillStyle = '#0a0703'; ctx.fillText(s, x + px * 0.05, y + px * 0.08);   
  if (stroke) { ctx.lineWidth = Math.max(1.2, px * 0.07); ctx.strokeStyle = '#0a0703'; ctx.strokeText(s, x, y); }
  ctx.fillStyle = fill; ctx.fillText(s, x, y); if (MEASURE) MEASURE[s] = Math.round(px * 0.7 * S * 10) / 10; return px;
}
const MEASURE = qs.get('measure') ? (HOOKS.__caps = {}) : null;   
const CREAM = '#fff3c4', GOLD = '#ffd75a';

function plate9(x, y, w, h, on) {
  const im = on === 'stop' ? IMG.u_plate_stop : on ? IMG.u_plate_on : IMG.u_plate; if (!im) { ctx.drawImage(IMG.u_window_short, x, y, w, h); return; }
  const c = Math.round(im.height * 0.3), d = Math.min(h * 0.3, 18), W = im.width, H = im.height;
  for (let i = 0; i < 3; i++) { const u0 = i === 0 ? 0 : i === 1 ? c : W - c, u1 = i === 0 ? c : i === 1 ? W - c : W, p0 = i === 0 ? x : i === 1 ? x + d : x + w - d, p1 = i === 0 ? x + d : i === 1 ? x + w - d : x + w;
    for (let j = 0; j < 3; j++) { const v0 = j === 0 ? 0 : j === 1 ? c : H - c, v1 = j === 0 ? c : j === 1 ? H - c : H, q0 = j === 0 ? y : j === 1 ? y + d : y + h - d, q1 = j === 0 ? y + d : j === 1 ? y + h - d : y + h; ctx.drawImage(im, u0, v0, u1 - u0, v1 - v0, p0, q0, p1 - p0 + 0.5, q1 - q0 + 0.5); } }
}
const fit = (im, x, y, w) => { if (!im) return 0; const h = w * im.height / im.width; ctx.drawImage(im, x, y, w, h); return h; };
const centre = (im, cx, cy, w) => { if (!im) return; const h = w * im.height / im.width; ctx.drawImage(im, cx - w / 2, cy - h / 2, w, h); };
const region = (x, y, w, h, fn, id, round) => REGIONS.push({ x, y, w, h, fn, id, round });
const inRegion = (r, x, y) => (r.round ? Math.hypot(x - r.x - r.w / 2, y - r.y - r.h / 2) <= r.w / 2 : x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h);
 
const small = () => L.kind === 'wide' && S < 0.76;    
const plates = () => { const [x, y, w] = L.bonus, m = 44.5 / S, h = Math.max(46, m), row = L.h - 812 < 90, dy = row ? y : y + h + 8.5 / S; return { x, w, y, h, dx: row ? x + w + 9 / S : x, dw: 112, dy, dh: h, bottom: dy + h }; };    
const askZ = (col) => { if (!G.askT || G.busy) return 0; const a = performance.now() / 1000 - G.askT - col * 0.11; return a > 0 && a < 0.42 ? 0.16 * Math.sin(Math.PI * a / 0.42) : 0; };    
const reelTouch = () => { const g = grid(), pad = 0, y0 = L.kind === 'port' ? Math.max(g.y - g.c * 0.9, plates().bottom + 8.5 / S) : g.y - g.c * 0.9; return [0, 1, 2, 3].map((k) => ({ x: g.x + k * g.c + pad, y: y0, w: g.c - pad * 2, h: g.y + g.size - y0 })); };

const DARK = new Map(), SOLID = new Map();
function tone(im, col) {   
  const key = col; let m = DARK.get(im); if (!m) DARK.set(im, (m = {})); if (m[key]) return m[key];
  const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d'); x.drawImage(im, 0, 0);
  x.globalCompositeOperation = 'source-atop'; x.fillStyle = col; x.fillRect(0, 0, c.width, c.height); return (m[key] = c);
}

function slab(im, x, y, w0, h0, d0) {    
  if (!im || d0 <= 0) return; const px = S * DPR, wq = Math.pow(2, Math.round(Math.log2(Math.max(1, w0 * px)) * 16) / 16), f = wq / Math.max(1e-6, w0 * px), w = w0 * f, h = h0 * f, d = d0 * f, key = (im.src || '') + '|' + Math.round(w * px) + '|' + Math.round(h * px) + '|' + Math.round(d * px);
  let c = SOLID.get(key);
  if (c) { SOLID.delete(key); SOLID.set(key, c); }
  else {
    const dx = d * 0.5, dy = d, pad = d * 2.2; c = document.createElement('canvas'); c.width = Math.ceil((w + dx + pad) * px); c.height = Math.ceil((h + dy + pad) * px);
    const k = c.getContext('2d'), side = tone(im, '#1a1108'), rim = tone(im, '#7a4e16');
    k.save(); k.shadowColor = 'rgba(0,0,0,0.6)'; k.shadowOffsetX = d * 0.55 * px; k.shadowOffsetY = d * 0.8 * px; k.shadowBlur = d * 0.35 * px;
    k.drawImage(side, dx * px, dy * px, w * px, h * px); k.restore();
    const n = Math.max(3, Math.ceil(d * px / 1.2));
    for (let i = n; i >= 1; i--) { const u = i / n; k.drawImage(u < 0.22 ? rim : side, dx * u * px, dy * u * px, w * px, h * px); }
    while (SOLID.size >= 120) SOLID.delete(SOLID.keys().next().value); SOLID.set(key, c);
  }
  ctx.drawImage(c, x, y, c.width / px / f, c.height / px / f);
}

function solidFit(im, x, y, w, d, sink = 0) { if (!im) return 0; const h = w * im.height / im.width; slab(im, x + d * 0.5 * sink, y + d * sink, w, h, d * (1 - sink)); ctx.drawImage(im, x + d * 0.5 * sink, y + d * sink, w, h); return h; }
function solidCentre(im, cx, cy, w, d, sink = 0) { if (!im) return; const h = w * im.height / im.width; solidFit(im, cx - w / 2, cy - h / 2, w, d, sink); }
function rrect(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }

const DOOR = { w: 1000, h: 1057, wx: 132, wy: 202, ww: 648, plate: [463, 121] };


const LAYERS = { 0: ['ruby', 0.76], 1: ['emerald', 0.58], 2: ['pearls', 0.82], 3: ['watch', 0.86], 4: ['bars', 0.84], 5: ['key', 0.86] };   
const layerOf = (v) => (LAYERS[v] && IMG[LAYERS[v][0] + '_set'] && IMG[LAYERS[v][0] + '_stone'] ? LAYERS[v] : null);
const LEAP = { 0: 0.62, 1: 0.5, 2: 0.95, 3: 0.8, 4: 0.8, 5: 0.8 };   
const leapOn = (a, v) => LEAP[v] != null && (v <= 1 || v === 4 || layerOf(v)) && a > 0.06 && a < LEAP[v];
function winPose(a, v) {
  if (a < 0 || !RIGON) return [0, 0, 1, 0];
  const ease = (u) => 1 - (1 - u) * (1 - u), settle = (b) => Math.exp(-b * 7) * Math.sin(b * 24);
  if (a < 0.08) { const u = a / 0.08; return [-0.06 * u, -0.04 * u, 1, 0]; }   
  const b = a - 0.08;
  if (v === 0) {   
    if (b < 0.2) { const e = ease(b / 0.2); return [e * Math.PI, 0.55 * e, 1 + 0.6 * e, 0]; }
    if (b < 0.4) { const u = (b - 0.2) / 0.2; return [Math.PI + u * Math.PI, 0.55 * (1 - u * u), 1.6 - 0.6 * u * u, 0]; }
    const c = b - 0.4; return [0.12 * settle(c), 0.06 * Math.abs(settle(c)), 1 + 0.06 * Math.abs(settle(c)), 0]; }
  if (v === 1) {   
    if (b < 0.18) { const e = ease(b / 0.18); return [0.5 * e, 0.35 * e, 1 + 0.3 * e, 0]; }
    if (b < 0.34) { const u = (b - 0.18) / 0.16; return [0.5 * (1 - u), 0.35 * (1 - u * u), 1.3 - 0.3 * u, 0]; }
    const c = b - 0.34; return [0.1 * settle(c), 0, 1, 0]; }
  if (v === 2) {   
    if (!layerOf(2)) { const d = Math.exp(-b * 2.6); return [0.55 * d * Math.sin(b * 13), 0.05 * d, 1, -0.45]; }
    if (b < 0.16) { const e = ease(b / 0.16); return [0.25 * e, 0.2 * e, 1 + 0.18 * e, -0.45]; }
    const c = b - 0.16, d = Math.exp(-c * 3), down = c < 0.48 ? 0 : Math.min(1, (c - 0.48) / 0.22), lift = 0.2 * (1 - down * down);
    return [0.5 * d * Math.cos(c * 12) * (1 - down) + (down >= 1 ? 0.04 * settle(c - 0.7) : 0), lift, 1 + 0.18 * lift / 0.2, -0.45]; }
  if (v === 3 && layerOf(3)) {   
    if (b < 0.14) { const e = ease(b / 0.14); return [0, 0.4 * e, 1 + 0.22 * e, 0]; }
    const c = b - 0.14, steps = Math.floor(c / 0.08), down = c < 0.44 ? 0 : Math.min(1, (c - 0.44) / 0.14), lift = 0.4 * (1 - down * down);
    return [(steps % 2 ? 0.24 : -0.24) * (1 - down) + (down >= 1 ? 0.06 * settle(c - 0.58) : 0), lift, 1 + 0.22 * lift / 0.4, 0]; }
  if (v === 3) { const steps = Math.round(b / 0.09), d = Math.exp(-b * 2.2); return [(steps % 2 ? 0.22 : -0.22) * d, b < 0.25 ? 0.22 * Math.sin(Math.PI * b / 0.25) : 0, 1 + (b < 0.25 ? 0.15 * Math.sin(Math.PI * b / 0.25) : 0), 0]; }   
  if (v === 4 && layerOf(4) && IMG.bar0) return [0, 0, 1, 0];   
  if (v === 4) {   
    if (b < 0.22) { const e = ease(b / 0.22); return [-0.08 * e, 0.45 * e, 1 + 0.25 * e, 0]; }
    if (b < 0.3) { const u = (b - 0.22) / 0.08; return [-0.08 * (1 - u), 0.45 * (1 - u * u), 1.25 - 0.25 * u, 0]; }
    const c = b - 0.3; return [0, 0.08 * Math.exp(-c * 9) * Math.abs(Math.sin(c * 20)), 1, 0]; }
  if (v === KEY) {   
    if (b < 0.12) { const e = ease(b / 0.12); return [0, 0.12 * e, 1 + 0.12 * e, 0]; }
    if (b < 0.26) { const u = (b - 0.12) / 0.14; return [Math.PI / 2 * u * u, 0.12, 1.12, 0]; }
    if (b < 0.5) { const c = b - 0.26; return [Math.PI / 2 + 0.08 * settle(c), 0.12, 1.12, 0]; }
    const u = Math.min(1, (b - 0.5) / 0.16), e = ease(u); return [Math.PI / 2 * (1 - e), 0.12 * (1 - e), 1 + 0.12 * (1 - e), 0]; }
  const d = Math.exp(-b * 6); return [0.07 * d * Math.sin(b * 22), 0.1 * d * Math.abs(Math.sin(b * 16)), 1, 0];   
}
const BARS = [[0.52, 0.33, 2], [0.71, 0.71, 1], [0.29, 0.69, 0]];   
function drawBars(cl, cx, cy, w, d) {    
  const a = performance.now() / 1000 - cl.wt, h = w * 0.84, x0 = cx - w / 2, y0 = cy - h / 2, bw = w * 0.6, ease = (u) => 1 - (1 - u) * (1 - u);
  if (cl.thudT !== cl.wt) { cl.thudT = cl.wt; cl.thuds = 0; }
  [1, 2, 0].forEach((k) => { const [fx, fy, land] = BARS[k];   
    const s0 = 0.08 + k * 0.07, l0 = 0.42 + land * 0.11; let lift = 0, rot = 0;
    if (a > s0 && a < l0) { const u = Math.min(1, (a - s0) / 0.13); lift = 0.42 * ease(u) + 0.02 * Math.sin((a - s0) * 9); rot = (k - 1) * 0.12 * ease(u); }
    else if (a >= l0 && a < l0 + 0.07) { const u = (a - l0) / 0.07; lift = 0.42 * (1 - u * u); rot = (k - 1) * 0.12 * (1 - u); }
    else if (a >= l0 + 0.07) { const c = a - l0 - 0.07; lift = -0.03 * Math.exp(-c * 14) * Math.abs(Math.sin(c * 30));
      if (!(cl.thuds & (1 << k))) { cl.thuds |= 1 << k; sfx('padlock', 0.75, 0.5 + land * 0.08); sfx('dial', 0.45, 0.4); rigKick(0.45 + land * 0.2); } }
    const bx = x0 + fx * w, by = y0 + fy * h - lift * w;
    ctx.save(); ctx.translate(bx, by); ctx.rotate(rot); solidCentre(IMG['bar' + k], 0, 0, bw * (1 + lift * 0.25), d); ctx.restore(); });
}
const WATCH = { face: [0.506, 0.529], src: 558, hs: 0.52, h: [0.907, 0.85], m: [0.063, 0.817] };   
function drawWatch(cl, cx, cy, w, d) {    
  const a = performance.now() / 1000 - cl.wt, fr = a < 0.12 ? 'watch_p0' : a < 0.18 ? 'watch_p1' : 'watch_p2', im = IMG[fr]; if (!im) return;
  solidCentre(im, cx, cy, w, d); if (fr !== 'watch_p2') return;
  const f = w / WATCH.src, h = w * im.height / im.width, fx = cx - w / 2 + WATCH.face[0] * w, fy = cy - h / 2 + WATCH.face[1] * h, p = Math.min(1, Math.max(0, (a - 0.18) / 0.46)), q = (1 - p) * (1 - p);
  for (const [nm, piv, turns] of [['hand_h', WATCH.h, 1.5], ['hand_m', WATCH.m, 6]]) { const hi = IMG[nm]; if (!hi) continue; const hw = hi.width * WATCH.hs * f, hh = hi.height * WATCH.hs * f;
    ctx.save(); ctx.translate(fx, fy); ctx.rotate(Math.PI * turns * q); ctx.drawImage(hi, -piv[0] * hw, -piv[1] * hh, hw, hh); ctx.restore(); }
}
function pieceFx(i, cl, a) {   
  if (cl.fxDone === cl.wt) return; const at = { 0: 0.28, 1: 0.26, 4: 0.38 }[cl.v]; if (at == null || a < at) return; cl.fxDone = cl.wt;
  burst(i, cl.v === 0 ? 0 : cl.v === 1 ? 1 : 4, cl.v === 4 ? 4 : 3); if (cl.v === 4) rigKick(0.9);
}
const VSIZE = { 0: 0.84, 1: 0.78, 2: 0.86, 3: 0.92, 4: 0.88, 5: 0.86 };    
const winOn = (i, t) => !!(G.winSet && G.winSet.has(i) && t - (G.lineT || 0) < 1.5);
 
const VELS = new Map();
function velTile(vv, lit, g) { const w = Math.max(8, Math.round(g.c * S * DPR)), h = Math.max(8, Math.round(g.ch * S * DPR)), key = vv.src + (lit ? 1 : 0) + w; let c = VELS.get(key); if (c) return c; if (VELS.size > 60) VELS.clear(); c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'), gp = w * 0.035, r = w * 0.05;
  x.beginPath(); x.moveTo(gp + r, gp); x.arcTo(w - gp, gp, w - gp, h - gp, r); x.arcTo(w - gp, h - gp, gp, h - gp, r); x.arcTo(gp, h - gp, gp, gp, r); x.arcTo(gp, gp, w - gp, gp, r); x.closePath(); x.clip(); if (lit) x.filter = 'brightness(1.4)'; x.drawImage(vv, 0, 0, w, h);
  if (lit) { x.filter = 'none'; x.globalCompositeOperation = 'lighter'; x.globalAlpha = 0.2; x.drawImage(vv, 0, 0, w, h); } VELS.set(key, c); return c; }
function boxVel(vv, bw, bh, c) { const w = Math.max(8, Math.round(bw * S * DPR)), h = Math.max(8, Math.round(bh * S * DPR)), key = vv.src + 'b' + w; let q = VELS.get(key); if (q) return q; q = document.createElement('canvas'); q.width = w; q.height = h; const x = q.getContext('2d'); x.beginPath(); x.roundRect ? x.roundRect(0, 0, w, h, c * 0.06 * S * DPR) : x.rect(0, 0, w, h); x.clip(); x.drawImage(vv, 0, 0, w, h); VELS.set(key, q); return q; }
function velvetCell(i, cl, cx, cy, g, t, col) {    
  const vv = IMG['vel' + (cl.v === KEY ? 5 : cl.v)], gp = g.c * 0.035, lit = winOn(i, t) || cl.lock > 0, dim = G.winSet && G.winSet.size && !G.winSet.has(i) && !(G.rods && G.rods.on.has(i)) && t - (G.lineT || 0) < 1.5 && !G.spinning.some(Boolean);
  if (vv) ctx.drawImage(velTile(vv, lit, g), cx - g.c / 2, cy - g.ch / 2, g.c, g.ch);
  const im = stoneImg(cl.v), z = g.c * (VSIZE[cl.v] || 0.85) * (cl.sc || 1), y0 = cy + cl.dy * g.c, a = cl.wt && RIGON ? t - cl.wt : -1, big = cl.hs ? 1.3 : 1;
  if (im) { ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = g.c * 0.08 * S; ctx.shadowOffsetY = g.c * 0.04 * S; if (cl.ratR) { ctx.translate(cx, y0); ctx.rotate(cl.ratR); ctx.translate(-cx, -y0); }
    if (a >= 0 && a < 1.3) (G.vlate = G.vlate || []).push(() => { ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = g.c * 0.08 * S; ctx.shadowOffsetY = g.c * 0.04 * S; velvetWin(cl, im, cx, y0, z, a, big, g); ctx.restore(); }); else fitIm(im, cx, y0, z); ctx.restore(); }    
  if (a >= 0 && a < 1.3) pieceFx(i, cl, a);
  if (lit) { ctx.save(); rrect(cx - g.c / 2 + gp, cy - g.ch / 2 + gp, g.c - gp * 2, g.ch - gp * 2, g.c * 0.05); ctx.lineWidth = Math.max(1.5 / S, g.c * 0.022); ctx.strokeStyle = '#ffe9a8'; ctx.stroke(); ctx.restore(); }
  if (dim) { ctx.save(); ctx.fillStyle = 'rgba(4,3,2,0.5)'; rrect(cx - g.c / 2 + gp, cy - g.ch / 2 + gp, g.c - gp * 2, g.ch - gp * 2, g.c * 0.05); ctx.fill(); ctx.restore(); }
}
function velvetWin(cl, im, cx, cy, z, a, big, g) {    
  const ease = (u) => 1 - (1 - u) * (1 - u), bump = (u0, u1) => (a > u0 && a < u1 ? Math.sin(Math.PI * (a - u0) / (u1 - u0)) : 0), hop = bump(0.05, 0.75) * g.c * 0.07 * big, y = cy - hop, k = z / Math.max(im.width, im.height), w = im.width * k, h = im.height * k;
  const shine = (ang, x0, y1, ww, hh, amt) => { if (amt <= 0) return; ctx.save(); ctx.shadowColor = 'transparent'; ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = amt; ctx.filter = 'brightness(1.8)'; ctx.beginPath(); const bx = x0 - ww / 2 + ww * ang; ctx.moveTo(bx - ww * 0.12, y1 - hh / 2); ctx.lineTo(bx + ww * 0.05, y1 - hh / 2); ctx.lineTo(bx + ww * 0.17 - ww * 0.12, y1 + hh / 2); ctx.lineTo(bx - ww * 0.24, y1 + hh / 2); ctx.closePath(); ctx.clip(); ctx.drawImage(im, x0 - ww / 2, y1 - hh / 2, ww, hh); ctx.restore(); };
  if (cl.v === 0) {   
    if (cl.brkT !== cl.wt) { cl.brkT = cl.wt; cl.brk = G.brkN = ((G.brkN ?? -1) + 1) % 3; }
    if (cl.brk) { const sp = bump(0.12, 0.7), clk = () => { if (cl.clk !== cl.wt && a > 0.7) { cl.clk = cl.wt; sfx('gem', 0.4, 1.3 + cl.brk * 0.15); } };
      if (sp > 0.02) { ctx.save(); ctx.shadowColor = 'transparent'; ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = sp; ctx.filter = 'brightness(2.4) saturate(0.6)'; ctx.drawImage(im, cx - w * 0.28, y - h * 0.4, w * 0.56, h * 0.8); ctx.restore(); }
      if (cl.brk === 1) for (const m of [-90, 30, 150]) {   
        const q = m * Math.PI / 180, d = sp * w * 0.13 * big, R9 = w * 2; ctx.save(); ctx.translate(cx + Math.cos(q) * d, y + Math.sin(q) * d); ctx.rotate(sp * 0.1 * (m < 0 ? 1 : -1)); ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, R9, q - Math.PI / 3, q + Math.PI / 3); ctx.closePath(); ctx.clip(); ctx.drawImage(im, -w / 2, -h / 2, w, h); ctx.restore(); }
      else for (const sg of [-1, 1]) {   
        const q = -0.42, d = sp * h * 0.15 * big * sg; ctx.save(); ctx.translate(cx + Math.cos(q) * d * 0.9 - Math.sin(q) * d * 0.5, y + Math.sin(q) * d * 0.9 + Math.cos(q) * d * 0.5); ctx.rotate(q); ctx.beginPath(); ctx.rect(-w * 2, sg < 0 ? -h * 2 : 0, w * 4, h * 2); ctx.clip(); ctx.rotate(-q); ctx.drawImage(im, -w / 2, -h / 2, w, h); ctx.restore(); }
      clk(); return; }
    const sp = bump(0.12, 0.7), gap = sp * w * 0.09 * big, tilt = sp * 0.07;
    if (sp > 0.02) { ctx.save(); ctx.shadowColor = 'transparent'; ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = sp; ctx.filter = 'brightness(2.4) saturate(0.6)'; ctx.drawImage(im, cx - w * 0.3, y - h * 0.45, w * 0.6, h * 0.9); ctx.restore(); }
    for (const sg of [-1, 1]) { ctx.save(); ctx.translate(cx + sg * gap, y + h * 0.4); ctx.rotate(sg * tilt); ctx.translate(-cx, -(y + h * 0.4)); ctx.beginPath(); ctx.rect(sg < 0 ? cx - w : cx, y - h, w, h * 2); ctx.clip(); ctx.drawImage(im, cx - w / 2, y - h / 2, w, h); ctx.restore(); }
    if (cl.clk !== cl.wt && a > 0.7) { cl.clk = cl.wt; sfx('gem', 0.4, 1.4); } return; }
  if (cl.v === 1) {   
    const u = Math.max(0, Math.min(1, (a - 0.1) / 0.6)), r = ease(u) * Math.PI * 2;
    ctx.save(); ctx.translate(cx, y); ctx.rotate(r); ctx.drawImage(im, -w / 2, -h / 2, w, h); ctx.restore(); shine(u * 1.4 - 0.2, cx, y, w, h, bump(0.15, 0.85) * 0.9); return; }
  if (cl.v === 2 && IMG.pearls_gap && IMG.pearl_one) {   
    const u = Math.max(0, Math.min(1, (a - 0.08) / 0.78)); if (u <= 0 || u >= 1) { ctx.drawImage(im, cx - w / 2, y - h / 2, w, h); return; }    
    const e = u < 0.5 ? 2 * u * u : 1 - 2 * (1 - u) * (1 - u), op = Math.sin(Math.PI * u), pd = w * 0.135, ratio = IMG.pearl_one.height / IMG.pearl_one.width;
    for (const [n, r0, r1, dir] of [[17, 0.43, 0.66, 1], [14, 0.31, 0.42, -1]]) for (let q = 0; q < n; q++) { const th = q / n * Math.PI * 2 + dir * e * Math.PI * 2 + Math.PI / 2, r = w * (r0 + (r1 - r0) * op), px = cx + Math.cos(th) * r, py = y + Math.sin(th) * r; ctx.save(); ctx.translate(px, py); ctx.rotate(dir * e * Math.PI * 2 * r / (pd / 2) * 0.25); ctx.drawImage(IMG.pearl_one, -pd / 2, -pd * ratio / 2, pd, pd * ratio); ctx.restore(); } return; }
  if (cl.v === 3 && IMG.watch_p2) { const u = Math.max(0, Math.min(1, a / 0.85)), gk = 1 + 0.38 * Math.sin(Math.PI * Math.min(1, u * 1.05)), sw = 0.24 * Math.sin(u * Math.PI * 4) * (1 - u); ctx.save(); ctx.translate(cx, y - h * 0.35); ctx.rotate(sw); ctx.scale(gk, gk); drawWatch(cl, 0, h * 0.35 / gk, z * 0.98, 0); ctx.restore(); return; }   
  if (cl.v === 4 && IMG.bar0) { drawBars(cl, cx, cy, z, 0); return; }   
  if (cl.v === KEY) {   
    const u = Math.max(0, Math.min(1, (a - 0.1) / 0.2)), back = Math.max(0, Math.min(1, (a - 0.7) / 0.2)), r = (Math.PI / 2) * (u * u) * (1 - ease(back));
    ctx.save(); ctx.translate(cx, y); ctx.rotate(r); ctx.drawImage(im, -w / 2, -h / 2, w, h); ctx.restore(); return; }
  ctx.drawImage(im, cx - w / 2, y - h / 2, w, h);
}
function door() { const k = L.cell * 4 / DOOR.ww; return { k, x: L.bx - DOOR.wx * k, y: L.by - DOOR.wy * k, w: DOOR.w * k, h: DOOR.h * k }; }



const TAG = (x) => (x >= 250 ? 'ruby' : x >= 50 ? 'gold' : x >= 10 ? 'silver' : 'bronze');
function boxImg(im, cx, cy, w, h) { if (im) ctx.drawImage(im, cx - w / 2, cy - h / 2, w, h); }   
const boxAmt = (v) => (Math.abs(v - Math.round(v)) < 1e-6 ? money(v).replace(/[.,]00(?=\D*$)/, '') : money(v));
const tagIm = (x) => IMG[x >= 50 ? 'v_tag_ruby' : 'v_tag_silver'];    
function vTag(i, cx, cy, bw, bh, xm, t) {
  if (L.kind === 'mini') { const v = xm * bet(); text(fitAmt(bw * 0.96, boxAmt(v), trimmed(v), 'X' + xm), cx, cy + bh / 2 - bh * 0.17, bh * 0.36, xm >= 50 ? '#ffb0a0' : xm >= 10 ? GOLD : CREAM, 'center', '#0a0703', bw * 0.98); return; }    
  const small = xm < 10, tg = small ? IMG.v_tag_bronze : tagIm(xm); if (!tg) return; const th = bh * TAGH, tw = bw * 0.88, ty = cy + bh / 2 - th / 2 - bh * 0.02, mt = G.vault.mult > 1 ? performance.now() / 1000 - G.vault.multT : 9, mp = mt > 0 && mt < 0.35 ? 1 + 0.3 * Math.sin(Math.PI * mt / 0.35) : 1;    
  ctx.save(); boxImg(tg, cx, ty, tw, th); if (xm >= 500) { ctx.globalAlpha = 0.35 + 0.2 * Math.sin(t * 4 + i); ctx.globalCompositeOperation = 'lighter'; boxImg(tg, cx, ty, tw, th); } ctx.restore();
  text(boxAmt(xm * bet()), cx, ty + th * 0.05, Math.max(13 / S, Math.min(th * 0.66, tw * 0.38)) * mp, '#2a1708', 'center', null, tw * 0.7);
}
const TAGH = 0.37;
const vMul = (V) => (V.mult > 1 && V.multT && performance.now() / 1000 < V.multT ? 1 : V.mult);    
function vaultBox(i, cx, cy, c, t, ch = c) { if (G.boxHit && G.boxHit.i === i) { const h = t - G.boxHit.t; if (h < 0.5) { cx += Math.sin(h * 60) * c * 0.05 * (1 - h / 0.5); cy += Math.sin(h * 47) * c * 0.025 * (1 - h / 0.5); } }       
  const V = G.vault, xb = V.boxes[i] / 10, xm = xb * vMul(V), ot = V.openT && V.openT[i], bw = c * 0.97, bh = ch * 0.95;
  if (V.capped && !V.open.has(i)) { ctx.save(); ctx.filter = 'brightness(0.75)'; ctx.translate(cx, cy); ctx.scale(0.97, 0.97); ctx.translate(-cx, -cy); boxImg(IMG.v_box_used, cx, cy, bw, bh); ctx.restore(); return; }            
  if (V.open.has(i)) {
    const age = t - ot, pop = age < 0.32 ? 1 + 0.16 * Math.sin(Math.PI * age / 0.32) : 1, earlier = V.openN[i] < V.drill;
    const ob = IMG.v_box_open, dw = Math.min(bw * 1.24, bh * 1.1 * ob.width / ob.height), dh = dw * ob.height / ob.width, ox = cx - bw / 2 - dw * 0.02;    
    const openBox = (f, k) => { ctx.save(); rrect(cx - bw / 2, cy - bh / 2, bw, bh, c * 0.06); ctx.clip(); ctx.filter = f; ctx.drawImage(ob, ox + (dw - dw * k) * 0.34, cy - dh * k / 2, dw * k, dh * k); ctx.restore(); };
    if (earlier) { ctx.save(); ctx.translate(cx, cy); ctx.scale(0.86, 0.86); ctx.translate(-cx, -cy); ctx.filter = 'brightness(0.3)'; boxImg(IMG.v_box_used, cx, cy, bw, bh); ctx.restore(); return; }       
    openBox('brightness(1.05)', pop * (L.kind === 'port' ? 1.34 : 1)); if (IMG.v_frame && L.kind !== 'port') { ctx.save(); boxImg(IMG.v_frame, cx, cy, bw * 1.04, bh * 1.04); ctx.restore(); }    
    if (age < 0.12) { ctx.save(); ctx.globalAlpha = 1 - age / 0.12; ctx.globalCompositeOperation = 'lighter'; boxImg(IMG.v_box_shut, cx, cy, bw, bh); ctx.restore(); }
    if (age < 0.34) return;       
    { const mn = L.kind === 'mini', st = fitAmt(bw * 0.96, boxAmt(xm * bet()), trimmed(xm * bet()), 'X' + xm), sa = age - 0.34, p2 = sa < 0.22 ? 1 + 0.25 * Math.sin(Math.PI * sa / 0.22) : 1; text(st, cx, cy + bh * 0.02, Math.max(17 / S, bh * 0.46) * p2, CREAM, 'center', '#0a0703', mn ? bw * 0.98 : bw - 12 / S); }
    return;
  }
  if (V.peek && V.peek[i]) { const a = t - V.peek[i]; if (a > 0) { const ob = IMG.v_box_open, dw = Math.min(bw * 1.24, bh * 1.1 * ob.width / ob.height), dh = dw * ob.height / ob.width, ox = cx - bw / 2 - dw * 0.02; ctx.save(); rrect(cx - bw / 2, cy - bh / 2, bw, bh, c * 0.06); ctx.clip(); ctx.filter = 'brightness(0.42) saturate(0.5)'; ctx.drawImage(ob, ox, cy - dh / 2, dw, dh); ctx.restore(); if (a > 0.12) { const mn = L.kind === 'mini'; text(fitAmt(bw * 0.96, boxAmt(xm * bet()), trimmed(xm * bet()), 'X' + xm), mn ? cx : ox + dw * 0.345, cy, Math.max((mn ? 8.2 : 13) / S, c * 0.26), '#a59a86', 'center', '#0a0703', mn ? bw * 0.98 : dw * 0.6); } return; } }    
  const cl = cells[i], sc = cl.sc || 1;
  if (cl.blank && !G.spinning[i]) { const sw = t - (V.shutT || 0) - 0.9 - (i % 6) * 0.07 - Math.floor(i / 6) * 0.03, lit = sw > 0 && sw < 0.35 ? Math.sin(Math.PI * sw / 0.35) : 0;    
    ctx.save(); if (lit) ctx.filter = `brightness(${1 + 0.9 * lit})`; boxImg(IMG.v_box_shut, cx, cy, bw, bh); ctx.restore(); vTag(i, cx, cy, bw, bh, xm, t); return; }
  (V.pos = V.pos || [])[i] = [cx, cy - bh * (L.kind === 'mini' ? 0.06 : TAGH / 2), Math.min(bw, bh * (1 - TAGH)) * 0.92, cl.v];   
  const lk = cl.lock > 0 ? cl.lock : 0, dimK = lk ? 0 : Math.max(0, ...cells.map((q) => q.lock || 0));    
  { const vv = IMG['vel' + (G.spinning[i] ? 4 : cl.v === KEY ? 5 : cl.v)]; ctx.save(); if (!vv) { rrect(cx - bw / 2, cy - bh / 2, bw, bh, c * 0.06); ctx.clip(); } if (lk) ctx.filter = `brightness(${1 + 0.6 * lk})`; if (vv) ctx.drawImage(boxVel(vv, bw, bh, c), cx - bw / 2, cy - bh / 2, bw, bh); else { ctx.filter = 'brightness(0.55)'; boxImg(IMG.v_box_shut, cx, cy, bw, bh); } ctx.restore(); }    
  const mn0 = L.kind === 'mini', up = mn0 ? 0.06 : TAGH / 2, pz = mn0 ? Math.min(bw, bh) * 0.85 : Math.min(bw, bh * (1 - TAGH)) * 0.92; cy -= bh * up;   
  ctx.save(); if (G.spinning[i] || cl.dy) { ctx.beginPath(); ctx.rect(cx - bw / 2 + 2, cy + bh * up - bh / 2 + 2, bw - 4, bh - 4); ctx.clip(); }
  if (G.spinning[i]) { const step = pz * 1.05, off = ((t - G.spinT) * c * 9) % step, k0 = Math.floor((t - G.spinT) * c * 9 / step);
    for (let k = -1; k <= 1; k++) { const j = k - k0, im = stoneImg(G.strips && G.strips[i % G.n] ? G.strips[i % G.n][((Math.floor(i / G.n) + j) % 40 + 40) % 40] : (((i * 3 + j) % 5) + 5) % 5); if (im) fitIm(im, cx, cy + k * step + off, pz); } }
  else if (cl.al > 0) { const im = stoneImg(cl.v), z = pz * sc; if (im) fitIm(im, cx, cy + (cl.dy || 0) * c, z);
    if (cl.glow > 0 && im) { ctx.globalAlpha = cl.glow * 0.5; ctx.globalCompositeOperation = 'lighter'; fitIm(im, cx, cy, z); } }
  ctx.restore();
  if (lk && IMG.v_frame) { const fz = Math.min(bw, bh) * 1.02; ctx.save(); ctx.globalAlpha = lk; ctx.drawImage(IMG.v_frame, cx - fz / 2, cy - fz / 2, fz, fz * IMG.v_frame.height / IMG.v_frame.width); ctx.restore(); }    
  if (dimK > 0) { ctx.save(); ctx.globalAlpha = 0.4 * dimK; ctx.fillStyle = '#000'; rrect(cx - bw / 2, cy + bh * up - bh / 2, bw, bh, c * 0.06); ctx.fill(); ctx.restore(); }   
  cy += bh * up; if (V.b3t !== t) V.b3t = t, V.big3 = new Set([...V.boxes.keys()].sort((a, b) => V.boxes[b] - V.boxes[a] || (V.open.has(b) ? 1 : 0) - (V.open.has(a) ? 1 : 0) || a - b).slice(0, 3));    
  if (G.boxHit && G.boxHit.i === i && !G.spinning[i]) { const h = t - G.boxHit.t, im = IMG['dmark' + G.boxHit.k]; if (h >= 0 && im) { const mh = bh * 0.7 * (h < 0.07 ? 1.35 - 0.35 * h / 0.07 : 1), mw = mh * im.width / im.height; ctx.save(); rrect(cx - bw / 2, cy - bh / 2, bw, bh, c * 0.06); ctx.clip(); const mx = cx + (G.boxHit.k === 1 ? bw * 0.1 : 0), my = cy - bh * 0.1; boxImg(im, mx, my, mw, mh); const hot = 0; if (hot > 0) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = hot * 0.8; boxImg(im, mx, my, mw, mh); } ctx.restore(); } }    
  { const n = [i % 6 ? i - 1 : -1, i % 6 < 5 ? i + 1 : -1, i - 6, i + 6]; let a = 0; for (const q of n) if (q >= 0 && q < 36 && V.open.has(q) && V.openN[q] === V.drill) a = Math.max(a, Math.min(1, (t - V.openT[q]) / 0.3)); if (a > 0) { ctx.save(); rrect(cx - bw / 2, cy - bh / 2, bw, bh, c * 0.06); ctx.clip(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.75 * a; const vv = IMG['vel' + (cl.v === KEY ? 5 : cl.v)], im = stoneImg(cl.v), pz2 = Math.min(bw, bh * (1 - TAGH)) * 0.92; if (vv) { ctx.drawImage(vv, cx - bw / 2, cy - bh / 2, bw, bh); ctx.drawImage(vv, cx - bw / 2, cy - bh / 2, bw, bh); } ctx.globalAlpha = 0.4 * a; if (im && !G.spinning[i]) fitIm(im, cx, cy - bh * TAGH / 2, pz2); ctx.restore(); } }
  vTag(i, cx, cy, bw, bh, xm, t);
}
const V3F = () => !!IMG.v_frame;
function goldFrame(cx, cy, c, ch) { const w = c * 1.06, h = ch * 1.06; boxImg(IMG.v_frame, cx, cy, w, h); }    

function vaultRail(t) {
  const V = G.vault, Y = vaultLayout(), [x, y, w, h] = Y.rail, F = L.F, mini = L.kind === 'mini'; plate9(x, y, w, h, true);
  const big = [...V.boxes.keys()].sort((a, b) => V.boxes[b] - V.boxes[a] || (V.open.has(b) ? 1 : 0) - (V.open.has(a) ? 1 : 0) || a - b).slice(0, 3),     left = Math.max(0, (V.drillsTotal || V.drills) - (V.drill || 0));
  const tagAt = (k, cx, cy, tw) => { const xb = V.boxes[k] / 10, got = V.open.has(k), tg = tagIm(xb * vMul(V));
    ctx.save(); if (!got && G.vault.drill) ctx.globalAlpha = 0.95; const gold = V.capped && IMG.v_tag_gold; centre(gold ? IMG.v_tag_gold : tg, cx, cy, tw);         if (got) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.5 + 0.3 * Math.sin(t * 6); centre(tg, cx, cy, tw); } ctx.restore();
    const mt = V.mult > 1 && V.multT ? performance.now() / 1000 - V.multT : 9, mm = vMul(V), mp = mt > 0 && mt < 0.35 ? 1 + 0.4 * Math.sin(Math.PI * mt / 0.35) : 1;    
    const tv = xb * (got ? V.mult : mm) * bet(); text(fitAmt(tw * 0.68, boxAmt(tv), trimmed(tv), 'X' + +(tv / bet()).toFixed(2)), cx, cy + tw * 0.02, tw * (Y.stack && !mini ? 0.29 : 0.24) * mp, mp > 1 ? GOLD : '#2a1708', 'center', mp > 1 ? '#0a0703' : null, tw * (mini ? 0.7 : 0.64));
    ctx.globalAlpha = 1; const lp = got ? IMG.v_lamp_on : IMG.v_lamp_off; if (lp) centre(lp, cx + tw * 0.56, cy - tw * 0.16, tw * 0.22); };
  const topV = V.boxes[big[0]], topN = [...V.boxes.keys()].filter((k) => V.boxes[k] === topV).length, H3 = V.mult > 1 && V.multT && performance.now() / 1000 < V.multT + 1.6 ? 'DIAL X' + V.mult + ': ALL PRIZES X' + V.mult : 'THE BIG THREE';            
  if (!Y.stack) {   
    const ht = t - (V.railT0 || (V.railT0 = t)), hd = ht < 2 ? 1 : Math.max(0, 1 - (ht - 2) / 0.3), ty = y + h * (0.5 + 0.15 * hd);    
    if (hd > 0) { ctx.save(); ctx.globalAlpha = hd; text(H3, x + w / 2, y + h * 0.235, F.lab * 0.68, CREAM, 'center', '#0a0703', w * 0.86); ctx.restore(); }
    for (let k = 0; k < 3; k++) tagAt(big[k], x + w * (0.18 + k * 0.32), ty, w * (0.17 + 0.11 * (1 - hd)));
  } else {          
    text(H3, x + w / 2, y + h * (mini ? 0.115 : 0.07), mini ? 8 : F.lab, CREAM, 'center', '#0a0703', w * 0.9);
    for (let k = 0; k < 3; k++) tagAt(big[k], x + w * 0.46, y + h * (COUNTER ? 0.3 + k * 0.25 : 0.22 + k * 0.17), w * 0.62);
    if (!COUNTER) text('DRILLS ' + left + ' LEFT', x + w / 2, y + h * 0.84, mini ? 10 : F.val * 0.8, GOLD, 'center', '#0a0703', w * 0.9);
  }
}
const sumNow = () => (G.sumLine && performance.now() / 1000 - G.sumLine.t < 0.12 ? G.sumLine.s : null);
function drawFlys(dt) {   
  if (false && G.limitStamp && G.vault && IMG.v_tag_ruby) {     const u = Math.min(1, (performance.now() / 1000 - G.limitStamp) / 0.18), [bx, by, bw, bh] = L.winw, pt = L.kind === 'port', sx = bx + bw * (pt ? 0.2 : 0.5) + HUDX(), sy = by + bh * (pt ? 0.5 : -0.05) + HUDY(), sw = (pt ? Math.min(Math.max(bw * 0.4, 80), bh * 2.2) : bw * 0.95) * (1.9 - 0.9 * u * u);
    ctx.save(); ctx.translate(sx, sy); ctx.rotate(-0.14); ctx.globalAlpha = Math.min(1, u * 3); centre(IMG.v_tag_ruby, 0, 0, sw); text('THE LIMIT', 0, sw * 0.02, sw * 0.17, '#5a0a0a', 'center', null, sw * 0.78); ctx.restore(); } else if (!G.vault) G.limitStamp = null;
  if (G.vfly && G.vfly.length) { const now = performance.now() / 1000, [bx, by, bw, bh] = L.winw, tx = bx + bw * 0.5 + HUDX(), ty = by + bh * 0.5 + HUDY(); G.vfly = G.vfly.filter((f) => now - f.t0 < 0.62 && G.vault);
    for (const f of G.vfly) { const u = (now - f.t0) / 0.62, [px, py, pz, v] = f.p, im = stoneImg(v); if (!im) continue; const hop = Math.min(1, u / 0.3), go = Math.max(0, (u - 0.3) / 0.7), e = go * go * (3 - 2 * go);
      const x = px + (tx - px) * e, y = py - pz * 0.55 * Math.sin(Math.PI * hop * 0.5) * (1 - e) + (ty - py) * e - pz * 0.6 * Math.sin(Math.PI * e), sz = pz * (1.12 - 0.62 * e), rot = f.s * (hop * 0.35 + e * Math.PI * 2);
      ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = sz * 0.18 * S; ctx.shadowOffsetX = sz * 0.05 * S; ctx.shadowOffsetY = sz * 0.1 * S; ctx.translate(x, y); ctx.rotate(rot); fitIm(im, 0, 0, sz); ctx.restore(); } }    
  if (!G.flys || !G.flys.length) return; const [bx, by, bw, bh] = L.winw, tx = bx + bw * 0.04 + HUDX(), ty = by + bh * 0.55 + HUDY();        
  for (const f of G.flys) f.t += dt; G.flys = G.flys.filter((f) => f.t < f.d + 0.6);
  for (const f of G.flys) { const u = Math.max(0, (f.t - f.d) / 0.55); if (f.plate && f.s0 && u > 0 && u < 1 && (!G.sumLine || G.sumLine.f === f)) G.sumLine = { s: f.s0, t: performance.now() / 1000, f };     if (u <= 0) { if (f.plate && f.s0) { if (!G.sumLine || G.sumLine.f === f || performance.now() / 1000 - G.sumLine.t > 0.05) G.sumLine = { s: f.s0, t: performance.now() / 1000, f }; continue; } if (f.plate && f.s0) { const two = f.t < f.d * 0.5, str = two ? f.s0 : f.s, fs = Math.max(f.size * (two ? 0.8 : 1), 13 / S); ctx.save(); ctx.font = FONT(fs); const tw = ctx.measureText(str).width; ctx.restore(); const pw = tw + fs * 1.6, ph = fs * 1.9, pop = two ? 1 : 1 + 0.25 * Math.max(0, 1 - (f.t - f.d * 0.5) / 0.18); ctx.save(); ctx.translate(f.x, f.y); ctx.scale(pop, pop); plate9(-pw / 2, -ph / 2, pw, ph, true); text(str, 0, fs * 0.05, fs, two ? CREAM : GOLD, 'center', '#0a0703', pw * 0.92); ctx.restore(); continue; } if (!f.hide && !f.quiet) text(f.s, f.x, f.y, f.size, GOLD, 'center', '#0a0703', f.w); continue; } if (u >= 1 || f.quiet) continue;    
    const e = u * u * (3 - 2 * u), x = f.x + (tx - f.x) * e, y = f.y + (ty - f.y) * e - Math.sin(Math.PI * u) * L.cell * 1.2;
    text(f.s, x, y, f.size * (1 - 0.35 * u), GOLD, 'center', '#0a0703', f.w ? f.w * (1 - 0.35 * u) : undefined); }
}
function drawBoard(t) {
  const g = grid(), pad = g.c * 0.1;
  
  const D = door();
  
  if (G.vault && VNEW) {   
    const m = g.c * 0.16; ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.7)'; ctx.shadowBlur = g.c * 0.4; ctx.shadowOffsetY = g.c * 0.12; rrect(g.x - m, g.y - m, g.size + m * 2, g.h + m * 2, m); ctx.fillStyle = '#120c05'; ctx.fill(); ctx.restore();
    ctx.save(); rrect(g.x - m, g.y - m, g.size + m * 2, g.h + m * 2, m); ctx.lineWidth = m * 0.55; ctx.strokeStyle = '#7a4e16'; ctx.stroke(); ctx.lineWidth = m * 0.22; ctx.strokeStyle = '#ffd75a'; ctx.stroke(); ctx.restore();
  } else { const dim = G.vault ? IMG.door6 : IMG.door4; slab(dim, D.x, D.y, D.w, D.h, D.w * 0.035); ctx.drawImage(dim, D.x, D.y, D.w, D.h);
    { const st = DOOR_TEST || (!G.vault && G.busy && RIGON ? ((G.lamps || 0) >= 3 ? 'burst' : (G.lamps || 0) >= 2 ? 'strain' : null) : null), k = Math.min(1, (performance.now() - (G.dsT || 0)) / 250);    
      if (st !== G.ds) { G.ds = st; G.dsT = performance.now(); }
      if (IMG.door_strain_glow) { IMG.glow0 ||= IMG.door_strain_glow; IMG.door_strain_glow = __rac.on() ? __rac.glow : IMG.glow0; } if (st && IMG.door_strain_glow) { ctx.save(); ctx.globalCompositeOperation = st === 'burst' ? 'screen' : 'lighter'; ctx.globalAlpha = k * (st === 'burst' ? 0.62 + 0.06 * Math.sin(t * 20) : 0.7 + 0.3 * Math.max(0, Math.sin(t * 6.3) * Math.sin(t * 2.9))); ctx.drawImage(IMG.door_strain_glow, D.x, D.y, D.w, D.h); if (L.kind === 'port') ctx.drawImage(IMG.door_strain_glow, D.x, D.y, D.w, D.h); ctx.restore(); }   
      if (st === 'burst' && IMG.door_crack) {    
        const fl = 0.85 + 0.15 * Math.sin(t * 7.7) * Math.sin(t * 3.1), cw = D.w * 0.028, cx0 = D.x + D.w * 0.935 - cw / 2;
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = k * fl; ctx.drawImage(IMG.door_crack, cx0, D.y + D.h * 0.06, cw, D.h * 0.86); ctx.restore();
        { const m = ctx.getTransform(), c0 = m.transformPoint(new DOMPoint(D.x + D.w * 0.935, D.y + D.h * 0.5)); FLOOD.x = c0.x; FLOOD.y = c0.y; FLOOD.R = Math.abs(m.a) * D.h * 0.75; FLOOD.k = k * fl; FLOOD.at = t; } }     }
    const wla = G.winSet && G.winSet.size ? t - (G.lineT || 0) : 9, wl = wla < 0.12 ? wla / 0.12 : wla < 1 ? 1 - (wla - 0.12) / 0.88 : 0, br = G.breath ? t - G.breath.t : 9;
    if (!G.vault && wl > 0) { ctx.save(); ctx.beginPath(); ctx.rect(D.x, D.y, D.w, D.h); ctx.rect(g.x, g.y, g.size, g.h); ctx.clip('evenodd'); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.3 * wl; ctx.drawImage(dim, D.x, D.y, D.w, D.h); ctx.restore(); }    
    if (!G.vault && br < 0.85 && IMG.door_strain_glow) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.sin(Math.PI * br / 0.85) * 0.9 * G.breath.a; ctx.drawImage(IMG.door_strain_glow, D.x, D.y, D.w, D.h); if (IMG.door_crack) ctx.drawImage(IMG.door_crack, D.x + D.w * 0.921, D.y + D.h * 0.06, D.w * 0.028, D.h * 0.86); ctx.restore(); }
    if (!G.vault && IMG.wheel && RIGON) { const RW = __rac.wheelAt(), wx = D.x + RW[0] * D.k, wy = D.y + RW[1] * D.k, ws = RW[2] * D.k, wim = __rac.on() ? __rac.wheel : wheelFace() || IMG.wheel, his = __rac.hasWheel();   
      ctx.save(); ctx.translate(wx + ws * 0.04, wy + ws * 0.06); ctx.rotate(his ? __rac.shadowAt() : RIG.wa); ctx.globalAlpha = 0.45; ctx.filter = 'brightness(0)'; ctx.drawImage(wim, -ws / 2, -ws / 2, ws, ws); ctx.restore();   
      ctx.save(); ctx.translate(wx, wy); ctx.rotate(his ? __rac.shadowAt() : RIG.wa); if (!his) ctx.drawImage(wim, -ws / 2, -ws / 2, ws, ws); if (wl > 0 && !his) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.4 * wl; ctx.drawImage(wim, -ws / 2, -ws / 2, ws, ws); } ctx.restore();
      if (IMG.bolt && RIG.bo > 0.01) { const bh = 38 * D.k, bl = 230 * D.k, hx = D.x + 932 * D.k;   
        ctx.save(); ctx.beginPath(); ctx.rect(hx, D.y, L.w, D.h); ctx.clip();
        for (const [bk, hy] of [225, 400, 630, 805].entries()) { let ex = 0; if (RIG.one && RIG.one.k === bk) { const a = performance.now() / 1000 - RIG.one.t; ex = a < 0 ? 0 : a < 0.28 ? 0.55 * (1 - (1 - a / 0.28) ** 2) : a < 0.42 ? 0.55 : a < 0.5 ? 0.55 * (1 - (a - 0.42) / 0.08) : 0; }     ex += seqEx(bk, performance.now() / 1000); const y = D.y + hy * D.k, x = hx - bl + bl * Math.min(1.25, Math.min(0.75, RIG.bo) + ex);
          ctx.globalAlpha = 0.5; ctx.filter = 'brightness(0)'; ctx.drawImage(IMG.bolt, x + bh * 0.15, y - bh / 2 + bh * 0.35, bl, bh); ctx.filter = 'none'; ctx.globalAlpha = 1;   
          ctx.drawImage(IMG.bolt, x, y - bh / 2, bl, bh); }
        ctx.restore(); } } }
  
   
  ctx.save(); ctx.beginPath(); ctx.rect(g.x - g.c * 0.8, g.y - (cells.some((c) => c.z > 0.05) ? g.c * 0.5 : 0), g.size + g.c * 1.6, g.h + (cells.some((c) => c.z > 0.05) ? g.c * 0.5 : 0)); ctx.clip();
  const drawCell = (i, late) => {
    { const c0 = cells[i]; if (!late && !BASEV && c0 && c0.wt && !G.vault && RIGON && leapOn(t - c0.wt, c0.v)) { (G.late = G.late || []).push(i);
      const LY = layerOf(c0.v); if (LY) { const gx = g.x + (i % g.n) * g.c + g.c / 2, gy = g.y + Math.floor(i / g.n) * g.ch + g.ch / 2; centre(IMG[LY[0] + '_set'], gx, gy, g.c * 0.97);
        { const a = t - c0.wt, up = c0.v === 4 ? (a > 0.1 && a < 0.7 ? 1 : 0) : Math.min(1, Math.max(0, winPose(a, c0.v)[1] * 3.5)), S = glint('glint_streak', c0.v), W = glint('glint_wedge', c0.v);    
          if (up > 0.05 && S) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = up * 0.9; const c = g.c, put = (im, x, y, w, r) => { const h = w * im.height / im.width; ctx.save(); ctx.translate(x, y); ctx.rotate(r); ctx.drawImage(im, -w / 2, -h / 2, w, h); ctx.restore(); };
            put(S, gx, gy + c * 0.36, c * 0.62, Math.PI); put(W, gx - c * 0.36, gy + c * 0.12, c * 0.34, Math.PI / 2.3); put(W, gx + c * 0.36, gy + c * 0.12, c * 0.34, -Math.PI / 2.3 + Math.PI); ctx.restore(); } } }   
      return; } }   
    const col = i % g.n, row = Math.floor(i / g.n), cl = cells[i]; if (!cl) return;
    let cx = g.x + col * g.c + g.c / 2, cy = g.y + row * g.ch + g.ch / 2;
    if (BASEV && !G.vault && !late) { ctx.fillStyle = '#0b0704'; ctx.fillRect(cx - g.c / 2, cy - g.ch / 2, g.c, g.ch); }    
    else if (!G.vault && !late) { const cp = IMG['comp' + ((i * 7 + 1) % 3)]; if (cp) ctx.drawImage(cp, cx - g.c * 0.48, cy - g.ch * 0.48, g.c * 0.96, g.ch * 0.96); }    
    cl.ratR = 0; if (cl.rat && !G.spinning[i]) { const a = t - cl.rat; if (a > 0 && a < 0.5) { const k = (1 - a / 0.5) * (cl.ratA || 1); cx += Math.sin(a * 48) * g.c * 0.09 * k; cy -= Math.abs(Math.sin(a * 19)) * g.c * 0.13 * k; cl.ratR = Math.sin(a * 41 + i) * 0.14 * k; } }    
    if (G.vault && VNEW) { const tl = G.vault.tilt && G.vault.tilt[i]; if (tl) { ctx.save(); ctx.translate(cx, cy); ctx.rotate(tl); ctx.translate(-cx, -cy); } vaultBox(i, cx, cy, g.c, t, g.ch); if (V3F() && G.vault.big3 && G.vault.big3.has(i)) goldFrame(cx, cy, g.c, g.ch); if (tl) ctx.restore(); return; }   
    else if (G.vault) {   
      const open = G.vault.open.has(i), bz = g.c * 0.96;
      ctx.globalAlpha = open ? 0.35 : 1; centre(IMG.box, cx, cy, bz); ctx.globalAlpha = 1;
      text(open ? money(G.vault.boxes[i] / 10 * G.vault.mult * bet()) : G.vault.boxes[i] / 10 + 'X', cx, cy - g.c * (open ? 0 : 0.3), g.c * (open ? 0.24 : 0.22), open ? '#fff3c4' : '#ffd75a');
      if (open) return;
    }
    if (G.spinning[i]) {   
      const step = g.ch, speed = step * 10, run = (t - G.spinT) * speed, off = run % step, k0 = Math.floor(run / step), vy = G.vault ? g.c * (VNEW ? -0.17 : 0.12) : 0;    
      ctx.save(); ctx.beginPath(); ctx.rect(cx - g.c / 2 + 1, cy - g.ch / 2, g.c - 2, g.ch); ctx.clip();   
      for (let k = -1; k <= 0; k++) { const jx = row + k - k0, v = G.strips && G.strips[col] ? G.strips[col][((jx % 40) + 40) % 40] : (((col * 7 + jx * 3 + ((jx * jx) >> 1)) % 5) + 5) % 5, im = pieceImg(v), pz = g.c * (G.vault ? (VNEW ? 0.46 : 0.56) : 0.97), py = cy + vy + k * step + off;
        if (BASEV && !G.vault) { const vv = IMG['vel' + (v === KEY ? 5 : v)], si = stoneImg(v), gp = g.c * 0.035; if (vv) { ctx.save(); rrect(cx - g.c / 2 + gp, py - step / 2 + gp, g.c - gp * 2, step - gp * 2, g.c * 0.05); ctx.clip(); ctx.drawImage(vv, cx - g.c / 2, py - step / 2, g.c, step); ctx.restore(); }    
          if (si) { const zz = g.c * (VSIZE[v] || 0.85); ctx.globalAlpha = 0.3; fitIm(si, cx, py - step * 0.12, zz); ctx.globalAlpha = 1; fitIm(si, cx, py, zz); } continue; }
        if (!im) continue; const ph = pz * im.height / im.width;
        ctx.globalAlpha = 0.5; ctx.drawImage(tone(im, '#120c05'), cx - pz / 2, py - ph * 0.5 - g.c * 0.16, pz, ph);   
        for (const [dy, al] of [[-0.24, 0.18], [-0.12, 0.32]]) { ctx.globalAlpha = al; ctx.drawImage(im, cx - pz / 2, py - ph * 0.5 + dy * step, pz, ph); }   
        ctx.globalAlpha = 1; ctx.drawImage(im, cx - pz / 2, py - ph * 0.5, pz, ph); }   
      ctx.restore(); ctx.globalAlpha = 1; return;
    }
    if (G.spinning.some(Boolean) && !G.vault) { ctx.save(); ctx.fillStyle = '#140d06'; rrect(cx - g.c * 0.47, cy - g.ch * 0.47, g.c * 0.94, g.ch * 0.94, g.c * 0.1); ctx.fill(); ctx.restore(); }   
    if (BASEV && !G.vault && !late && cl.al > 0) { velvetCell(i, cl, cx, cy, g, t, col); return; }
    if (cl.al <= 0) return; const sz = g.c * (G.vault ? (VNEW ? 0.46 : 0.56) : 0.97) * cl.sc, vy = G.vault ? g.c * (VNEW ? -0.17 : 0.12) : 0;
    if (cl.lock > 0) { ctx.save(); ctx.globalAlpha = cl.lock; rrect(cx - g.c * 0.47, cy - g.c * 0.47, g.c * 0.94, g.c * 0.94, g.c * 0.12); ctx.lineWidth = g.c * 0.07; ctx.strokeStyle = '#d89a1c'; ctx.stroke(); ctx.lineWidth = g.c * 0.025; ctx.strokeStyle = '#2a1708'; ctx.stroke(); ctx.restore(); }
    { const z = Math.max(cl.z || 0, askZ(col)), LYS = late && layerOf(cl.v), stone = !!LYS, im = stone ? IMG[LYS[0] + '_stone'] : pieceImg(cl.v), lift = Math.max(cl.glow, cl.lock) * g.c * 0.06 + z * g.c * 0.5 + (!G.vault && dispDial() === col ? g.c * 0.07 : 0), liftX = lift - z * g.c * 0.5,     d = g.c * (G.vault ? 0.06 : 0.11) + lift * 0.3, zs = sz * (1 + z * 0.15) * (!G.vault && dispDial() === col ? 1.05 : 1);   
      const WL = cl.wt && !G.vault && RIGON ? Math.max(0, winPose(t - cl.wt, cl.v)[1]) : 0;    
      ctx.save(); ctx.globalAlpha = cl.al * 0.45 * (1 - z * 0.5) / (1 + WL * 3.5); const shw = sz * (1 + z * 0.15) * (1 - Math.min(0.35, WL * 0.6)); if (im) ctx.drawImage(tone(im, '#120c05'), cx - shw / 2 + lift * 0.55 + g.c * (0.06 + WL * 0.25), cy + vy - shw * im.height / im.width / 2 + lift * 0.8 + g.c * (0.08 + WL * 0.35), shw, shw * im.height / im.width); ctx.restore();   
      const P = cl.wt && !G.vault ? winPose(t - cl.wt, cl.v) : [0, 0, 1, 0], wl = P[1] * g.c, PS = P[2] || 1, PV = (P[3] || 0) * zs;
      if (cl.wt && !G.vault && RIGON) pieceFx(i, cl, t - cl.wt);
      ctx.save(); ctx.globalAlpha = cl.al; if (G.sweepT) { const u = (t - G.sweepT) / 0.9; if (u > 0 && u < 1) { const pos = G.sweepD > 0 ? -0.25 + 1.5 * u : 1.25 - 1.5 * u, dx = (col + 0.5) / g.n - pos, b = Math.exp(-dx * dx / 0.025) * 0.55; if (b > 0.02) ctx.filter = `brightness(${1 + b})`; } }     { const px = cx - liftX * 0.5, py = cy + vy + cl.dy * g.c - lift - wl + zs * 0.5; ctx.translate(px, py - zs * 0.5 + PV); ctx.rotate(P[0] + (cl.ratR || 0)); ctx.scale(PS, PS); ctx.translate(-px, -(py - zs * 0.5 + PV)); }   
      if (stone && cl.v === 3 && IMG.watch_p2) drawWatch(cl, cx - liftX * 0.5, cy + vy + cl.dy * g.c - lift - wl, zs * LYS[1], d); else if (stone && cl.v === 4 && IMG.bar0) drawBars(cl, cx - liftX * 0.5, cy + vy + cl.dy * g.c - lift - wl, zs * LYS[1], d); else { const pa = cl.wt && !G.vault ? t - cl.wt : -1, PD = stone && cl.v === 2 && IMG.pearls_gap && IMG.pearl_one && pa >= 0;    
        if (PD && pa < 0.94) { const sw = zs * LYS[1], sh = sw * im.height / im.width, m = ctx.getTransform(), q = m.transformPoint(new DOMPoint(cx - liftX * 0.5, cy + vy + cl.dy * g.c - lift - wl + sh * 0.25)); cl.gapDev = [q.x, q.y]; cl.gapRest = [cx - liftX * 0.5, cy + vy + cl.dy * g.c - lift + sh * 0.25, sw]; }
        const fa = cl.flap ? t - cl.flap : -1, FL = !stone && cl.v === 3 && fa >= 0 && fa < 0.62 && IMG.watch_set && IMG.watch_p0;    
        if (FL) { const pz = fa < 0.06 ? 'watch_p1' : fa < 0.3 ? 'watch_p0' : fa < 0.38 ? 'watch_p1' : 'watch_p2', bx = cx - liftX * 0.5, by = cy + vy + cl.dy * g.c - lift - wl; solidCentre(IMG.watch_set, bx, by, zs, d); solidCentre(IMG[pz] || IMG.watch_p2, bx, by - (fa < 0.3 ? zs * 0.04 : 0), zs * LAYERS[3][1], d); }
        else solidCentre(PD && pa > 0.38 && pa < 0.94 ? IMG.pearls_gap : im, cx - liftX * 0.5, cy + vy + cl.dy * g.c - lift - wl, stone ? zs * LYS[1] : zs, d); }
      const W = IMG['win' + cl.v], nf = W ? Math.round(W.width / W.height) : 0, fps = cl.v === 0 ? RUBY_WIN.fps : 13, a0 = cl.wt ? t - cl.wt : -1, imp = 3 / fps, a1 = cl.hs && a0 > imp ? (a0 < imp + 0.07 ? imp : a0 - 0.07) : a0, fi = a0 >= 0 ? Math.floor(a1 * fps) : -1;   
      if (cl.v <= 4 && W && fi >= 0 && fi < nf && !stone) { const fs = zs * 1.02, fx = cx - liftX * 0.5 - fs / 2, fy = cy + vy + cl.dy * g.c - lift - wl - fs / 2;   
        ctx.drawImage(W, fi * W.height, 0, W.height, W.height, fx, fy, fs, fs); }
      ctx.restore();
      if (late && cl.v === 2 && cl.gapDev && IMG.pearl_one) { const pa = cl.wt && !G.vault ? t - cl.wt : -1, now = performance.now() / 1000, B = ctx.getTransform().inverse().transformPoint(new DOMPoint(cl.gapDev[0], cl.gapDev[1]));
        if (pa < 0.38 || pa >= 0.94) { cl.pearl = null; cl.pprev = [B.x, B.y, now]; if (pa >= 0.94) cl.gapDev = null; }
        else { if (!cl.pearl) { const pv = cl.pprev || [B.x, B.y, now - 0.016], k = 1 / Math.max(0.008, now - pv[2]); cl.pearl = { x: B.x, y: B.y, vx: (B.x - pv[0]) * k * 0.8, vy: (B.y - pv[1]) * k * 0.5 - g.c * 0.6, last: now, hits: 0 }; }
          const P = cl.pearl, dtp = Math.min(0.04, now - P.last), floor = cy + g.c * 0.36, wall = g.c * 0.4; P.last = now;
          if (pa < 0.72) { P.vy += g.c * 14 * dtp; P.x += P.vx * dtp; P.y += P.vy * dtp; if (P.y > floor) { P.y = floor; if (P.vy > g.c * 0.8) { P.vy = -P.vy * 0.42; P.vx *= 0.75; if (P.hits++ < 2) sfx('dial', 0.3 - P.hits * 0.08, 2.1 + P.hits * 0.2); } else { P.vy = 0; P.vx *= Math.pow(0.15, dtp); } } if (Math.abs(P.x - cx) > wall) { P.x = cx + Math.sign(P.x - cx) * wall; P.vx = -P.vx * 0.5; } }
          else { const R = cl.gapRest, e = Math.min(1, dtp * 9); P.x += (R[0] - P.x) * e; P.y += (Math.min(floor, R[1]) - P.y) * e; }
          const pw = cl.gapRest[2] * IMG.pearl_one.width / 260, ph = pw * IMG.pearl_one.height / IMG.pearl_one.width;
          ctx.save(); ctx.globalAlpha = 0.4; ctx.drawImage(tone(IMG.pearl_one, '#120c05'), P.x - pw / 2 + pw * 0.12, floor + ph * 0.32, pw, ph * 0.5); ctx.restore();   
          ctx.save(); ctx.translate(P.x, P.y); ctx.rotate((P.x - cx) / (pw / 2)); ctx.drawImage(IMG.pearl_one, -pw / 2, -ph / 2, pw, ph); ctx.restore(); } } }
    if (cl.glow > 0) { ctx.globalAlpha = cl.glow * (RIGON && !G.vault ? 0.15 : 0.45); ctx.globalCompositeOperation = 'lighter'; centre(pieceImg(cl.v), cx, cy + vy + cl.dy * g.c, sz); ctx.globalCompositeOperation = 'source-over'; }
    ctx.globalAlpha = 1;
  };
  G.late = []; G._drawCell = drawCell;
  if (!G.vault && !cells.some((c) => c.z > 0.05)) { ctx.beginPath(); ctx.rect(g.x - g.c * 0.06, g.y - g.ch * 0.03, g.size + g.c * 0.12, g.h + g.ch * 0.06); ctx.clip(); }    
  G.vlate = []; for (let i = 0; i < g.n * g.n; i++) drawCell(i, false);
  ctx.restore(); drawRods(t); for (const f of G.vlate) f(); G.vlate = [];
  if (!G.vault) {   
    const sh = g.c * 0.1; ctx.save(); ctx.fillStyle = 'rgba(10,8,6,0.38)';
    ctx.beginPath(); ctx.moveTo(g.x, g.y); ctx.lineTo(g.x + g.size, g.y); ctx.lineTo(g.x + g.size - sh * 0.4, g.y + sh); ctx.lineTo(g.x + sh, g.y + sh); ctx.lineTo(g.x + sh, g.y + g.size - sh * 0.4); ctx.lineTo(g.x, g.y + g.size); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(10,8,6,0.18)'; const s2 = sh * 1.8;
    ctx.beginPath(); ctx.moveTo(g.x + sh, g.y + sh); ctx.lineTo(g.x + g.size - sh, g.y + sh); ctx.lineTo(g.x + g.size - s2, g.y + s2); ctx.lineTo(g.x + s2, g.y + s2); ctx.lineTo(g.x + s2, g.y + g.size - s2); ctx.lineTo(g.x + sh, g.y + g.size - sh); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
}
function drawGold() {    
  if (!G.goldT) return; if (!G.vault) { G.goldT = null; drawGold.c = null; return; } const im = IMG.gold_heap; if (!im) return;
  const a = performance.now() / 1000 - G.goldT, port = L.kind === 'port', X0 = -OX / S, Y0 = -OY / S, W = VW / S, H = VH / S, R0 = im.height / im.width, bot = port ? counterTop()[3] + 6 : Y0 + H * 1.17, h1 = port ? Math.max(H * 0.5, W * 1.06 * R0) : W * 1.05 * R0, w1 = h1 / R0, D = 1.75;
  const rise = (q) => { const u = Math.max(0, Math.min(1, (a - q) / D)); return 1 - (1 - u) * (1 - u) * (1 - 0.0 * u) + (u > 0 && u < 1 ? Math.sin(u * 17) * 0.014 * (1 - u) : 0); };   
  const top = grid().y - 4, need = Math.max(0, bot - h1 * 0.52 - top), nb = Math.min(4, Math.ceil(need / (h1 * 0.3))), RW = [[1, 0.12, 1, 0, 1]]; for (let b = 1; b <= nb; b++) RW.unshift([0.86, 0.1 - b * 0.02, 0.86 - b * 0.11, need * b / nb, b % 2 ? -1 : 1]);    
  ctx.save(); if (port) { ctx.beginPath(); ctx.rect(X0, grid().y - L.cell * 0.12, W, H); ctx.clip(); }
  for (const [k, q, br, up, fl] of RW) { const hh = h1, ww = w1, e = rise(q), y = bot - (hh + up) * e + (1 - e) * 4; if (e <= 0) continue; ctx.save(); if (br < 1) ctx.filter = `brightness(${br})`; ctx.translate(X0 + W / 2, 0); ctx.scale(fl, 1); ctx.drawImage(im, -ww / 2, y, ww, hh); ctx.restore(); }
  ctx.restore();
  if (a < 3.4) { drawGold.n = (drawGold.n || 0) + 1; for (let q = 0; q < 26; q++) { const v = (a * (1.05 + (q % 5) * 0.09) + q * 0.137) % 1, col = (q * 0.618) % 1, depth = q % 3, land = bot - h1 * rise(0.12) * (0.55 + 0.4 * Math.abs(col - 0.5) * 2) + depth * h1 * 0.1, y = Y0 - 20 + (land - Y0 + 20) * v * v; if (a < 0.1 || (a > 2.6 && v > (3.4 - a) / 0.8)) continue; coinPic(X0 + W * (0.03 + 0.94 * col), y, L.cell * [0.3, 0.42, 0.58][depth], Math.floor(a * 18 + q * 3) % 8, 0.25); } }   
  if (IMG.glint_streak && a > 1.5) { const u = ((a - 1.5) % 2.4) / 0.8; if (u < 1) { const g = IMG.glint_streak, gw = W * 0.5; ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.sin(Math.PI * u) * 0.4; ctx.translate(X0 + W * (-0.1 + u * 1.2), bot - h1 * 0.4); ctx.rotate(-0.7); ctx.drawImage(g, -gw / 2, -gw * g.height / g.width / 2, gw, gw * g.height / g.width); ctx.restore(); } }
  if (a > 2.7 && !drawGold.c) { const nc = document.createElement('canvas'); nc.width = ctx.canvas.width; nc.height = ctx.canvas.height; nc.getContext('2d').drawImage(ctx.canvas, 0, 0); drawGold.c = nc; }    
}
function drawRail(g, cy, r) {    
  const now = performance.now() / 1000, idle = G.busy ? 0 : G.endT ? now - G.endT : 9, ch = !G.busy && !G.auto && !G.vault && (G.dial == null || idle > 1.6) && !G.pickA && !(G.pickT && now - G.pickT < 0.9), A = IMG.edge_arrow; drawRail.a = Math.max(0, Math.min(1, (drawRail.a || 0) + (ch ? 0.09 : -0.2))); if (!drawRail.a || !A) return;
  const mini = L.kind === 'mini', h = mini ? 11 : Math.max(r * 0.8, 16 / S), w = g.size * (mini ? 0.52 : 0.505), y = g.y - h * (mini ? 1 : 0.95) + (mini ? 2 : 0)    , mx = g.x + g.size / 2, gap = g.size * 0.012; ctx.save(); ctx.globalAlpha = drawRail.a;
  if (mini) { const aw = 14, ah = aw * A.height / A.width, ph = 8.5, pw = 23, yy = g.y - ph / 2 + 0.7; for (const d of [-1, 1]) { plate9(mx + d * g.size * 0.25 - pw / 2, yy - ph / 2, pw, ph, true); ctx.save(); ctx.translate(mx + d * g.size * 0.25, yy); if (d < 0) ctx.rotate(Math.PI); ctx.drawImage(A, -aw / 2, -ah / 2, aw, ah); ctx.restore(); } ctx.restore(); return; }    
  if (L.kind === 'port') { for (let c = 0; c < 4; c++) { const pw = g.c * 0.985, x = g.x + g.c * (c + 0.5) - pw / 2; plate9(x, y, pw, h, dispDial() === c); text('KEY ' + KEY_IN10[c] + ' IN 10', x + pw / 2, y + h * 0.54, h * 0.56, dispDial() === c ? GOLD : CREAM, 'center', '#0a0703', pw * 0.84); } ctx.restore(); return; }    
  for (const [d, s] of [[-1, 'MORE KEYS'], [1, 'BIGGER DIAL']]) { const x = d < 0 ? mx - gap / 2 - w : mx + gap / 2, aw = h * 1.2, ah = aw * A.height / A.width, ax = d < 0 ? x + h * 0.3 : x + w - h * 0.3 - aw; plate9(x, y, w, h, true);
    ctx.save(); ctx.translate(ax + aw / 2, y + h / 2); if (d < 0) ctx.rotate(Math.PI); ctx.drawImage(A, -aw / 2, -ah / 2, aw, ah); ctx.restore();
    text(s, d < 0 ? (ax + aw + x + w - h * 0.3) / 2 : (x + h * 0.3 + ax) / 2, y + h * 0.54, h * 0.66, CREAM, 'center', '#0a0703', w - aw - h * 1.05); }
  ctx.restore();
}
function drawDial(t) {   
  const g = grid(), r0 = L.dialR;
  if (G.vault) { const r = r0, VD = VNEW ? vaultLayout().dial : null, cx = VD ? VD[0] : L.bx - r * 0.2, cy = VD ? VD[1] : g.y - r * 1.05;   
    const used = G.vault.mult > 1 && G.vault.multT && performance.now() / 1000 > G.vault.multT + 0.35; if (VNEW || used || G.vault.mult <= 1) return;     ctx.save();   
    slab(IMG.dial, cx - r, cy - r * IMG.dial.height / IMG.dial.width, r * 2, r * 2 * IMG.dial.height / IMG.dial.width, r * 0.28);
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(G.dialSpin); centre(IMG.dial, 0, 0, r * 2); ctx.restore(); ctx.beginPath(); ctx.arc(cx, cy, r * 0.56, 0, 7); ctx.fillStyle = 'rgba(12,8,4,0.86)'; ctx.fill(); if (used) ctx.globalAlpha = 0.5; text('X' + G.mult, cx, cy + r * 0.04, r * 0.62, CREAM); ctx.restore(); return; }
  const D = door(), cy = D.y + 112 * D.k, r = g.c * 0.43, inv = dispDial() == null ? Math.floor(t * 1.6) % 6 : hintOn() && t - (RIG.stillT || -9) > 5 ? Math.floor(t * 3) % 5 : -1;
  { const lp = RIGON && G.busy && !G.vault && !still() && RIG.calmR !== G.rid ? (G.lamps || 0) : 0, dt = Math.max(0, Math.min(0.05, t - (SWAY.t || t))); SWAY.t = t; if (SWAY.a < 0.001) SWAY.p = 0; SWAY.p += dt * (4.5 + lp * 1.5); SWAY.a += ((lp ? 1 : 0) - SWAY.a) * Math.min(1, dt * 7); SWAY.q = (SWAY.q || 0) + ((lp >= 2 ? 1 : 0) - (SWAY.q || 0)) * Math.min(1, dt * 6); }        
  const order = [0, 1, 2, 3].filter((c) => c !== dispDial()).concat(dispDial() != null ? [dispDial()] : []);   
  for (const c of order) {
    const pa = G.pickA && G.pickA.c === c ? performance.now() / 1000 - G.pickA.t - (G.pickA.from != null ? KOUT : 0) : 9, sw0 = pa > 0.9 && pa < 1.4 ? (pa - 0.9) / 0.5 : -1, cx = g.x + g.c * (c + 0.5), on = dispDial() === c, lk0 = on && G.lockShut ? performance.now() / 1000 - G.lockShut : 9, k = (on ? (RIGON ? RIG.dk : 1.12) : 1) * (lk0 < 0.3 ? 1 - 0.13 * Math.sin(Math.PI * lk0 / 0.3) : 1) * (sw0 >= 0 ? 1 + 0.28 * Math.sin(Math.PI * sw0) : 1), rr = r * k;    
    if (on) slab(IMG.dial, cx - rr, cy - rr * IMG.dial.height / IMG.dial.width, rr * 2, rr * 2 * IMG.dial.height / IMG.dial.width, rr * 0.28);
    ctx.save(); { const mf = metalOf(c)[2], base = mf === 'none' ? '' : mf + ' '; ctx.filter = inv === c ? base + 'brightness(1.35)' : dispDial() != null && !on ? base + (G.spinning.some(Boolean) || G.pickA ? 'brightness(0.3) saturate(0.4)' : 'brightness(0.5) saturate(0.6)') : on && G.busy && !G.vault && !G.dialLit ? base + 'brightness(0.62) saturate(0.8)' : (base || 'none'); }   
    const lp = RIGON && G.busy && !G.vault ? (G.lamps || 0) : 0, sw = SWAY.a * (0.26 * Math.sin(SWAY.p + c * 1.3) + 0.05 * (SWAY.q || 0) * Math.sin(t * 47 + c)); if (HOOKS.__sway) HOOKS.__sway.push([c, t, sw]);    
    ctx.translate(cx, cy); IDLE.da[c] += Math.max(-0.16, Math.min(0.16, (IDLE.di[c] - IDLE.da[c]) * 0.35)); ctx.rotate((on ? G.dialSpin : 0) + sw + IDLE.da[c] + (sw0 >= 0 ? Math.PI * 4 * (1 - (1 - sw0) * (1 - sw0)) : 0)); centre(IMG.dial, 0, 0, rr * 2); ctx.restore(); if (G.lockBlink) { const lb = performance.now() / 1000 - G.lockBlink - c * 0.15; if (lb > 0 && lb < 0.24) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.75 * Math.sin(Math.PI * lb / 0.24); centre(IMG.dial, cx, cy, rr * 2); ctx.restore(); } }    
    ctx.beginPath(); ctx.arc(cx, cy, rr * 0.56, 0, 7); ctx.fillStyle = 'rgba(12,8,4,0.86)'; ctx.fill();    
    const lit = on && G.dialLit ? performance.now() / 1000 - G.dialLit : -1;    
    if (lit >= 0 && lit < 0.42) { const R = [1, 2, 3, 5, 10].filter((v) => v <= DIAL_TOP[c]), k = Math.floor(lit * 26); if (HOOKS.__dlog) HOOKS.__dlog.push(['R', 0]); ctx.save(); ctx.globalAlpha = 0.6; text('X' + R[k % R.length], cx, cy + rr * 0.04 + rr * 0.3 * (0.5 - (lit * 26 % 1)), rr * 0.5, '#cdb98a', 'center', '#0a0703', rr * 1.3); ctx.restore(); }
    else if (lit >= 0) { if (HOOKS.__dlog) HOOKS.__dlog.push(['S', G.mult]); const a = lit - 0.42, pop = a < 0.3 ? 1 + 0.4 * Math.sin(Math.PI * a / 0.3) : 1; text('X' + G.mult, cx, cy + rr * 0.04, Math.max(13 / S, rr * (G.busy && !still() ? 0.66 : 0.52) * pop), GOLD, 'center', '#0a0703', rr * 1.3); }   
    else if (!on && dispDial() != null) { const tight = L.kind === 'port' && rr * S * 0.36 < 13.5; if (tight) text('TO X' + DIAL_TOP[c], cx, cy + rr * 0.24, 13 / S, '#fff3c4', 'center', '#0a0703', rr * 1.5); else { if (L.kind !== 'mini') text('UP TO', cx, cy + rr * 0.0, Math.max(13 / S, rr * 0.24), '#fff3c4', 'center', '#0a0703', rr * 1.0); text('X' + DIAL_TOP[c], cx, cy + rr * (L.kind === 'mini' ? 0.14 : 0.36), Math.max((L.kind === 'mini' ? 8.6 : 13) / S, rr * 0.4), '#fff3c4', 'center', '#0a0703', rr * (L.kind === 'mini' ? 1.5 : 1.0)); }     }    
    else { const f = on ? 1.15 : 1, low = dispDial() != null ? (L.kind === 'port' ? 0.05 : 0.12) : 0; if (L.kind === 'port' && rr * S * 0.36 < 13.5) { text('TO X' + DIAL_TOP[c], cx, cy + rr * (low + 0.1), 13 / S * f, on ? CREAM : '#e6d3a4', 'center', '#0a0703', rr * 1.5); } else { if (L.kind !== 'mini') text('UP TO', cx, cy + rr * (low - 0.14), Math.max(13 / S, rr * 0.26 * f), on ? CREAM : '#e6d3a4', 'center', '#0a0703', rr * 1.05); text('X' + DIAL_TOP[c], cx, cy + rr * (L.kind === 'mini' ? 0.06 : 0.24 + low), Math.max((L.kind === 'mini' ? 8.6 : 13) / S, rr * 0.42 * f), on ? CREAM : '#e6d3a4', 'center', '#0a0703', rr * (L.kind === 'mini' ? 1.5 : 1.1)); } }    
  }
  { const idle = G.busy ? 0 : G.endT ? performance.now() / 1000 - G.endT : 9, la = Math.max(0, Math.min(1, (idle - 2) / 0.35));    
    if (la > 0 && !BASEV && L.kind !== 'mini' && IMG.v_bulb_on && IMG.v_bulb_off) { const ls = Math.max(8 / S, r * 0.17), KEYS = [4, 3, 2, 1], DIALN = [1, 2, 3, 4], ch = dispDial(), y1 = cy + r * 1.08;
      ctx.save(); for (let c = 0; c < 4; c++) { const x0 = g.x + g.c * (c + 0.5); ctx.globalAlpha = la * (ch == null || ch === c ? 1 : 0.5); for (const [row, n] of [[0, KEYS[c]], [1, DIALN[c]]]) for (let q = 0; q < 4; q++) { const bx = x0 + (q - 1.5) * ls * 1.1, by = y1 + row * ls * 1.15; if (q < n) { centre(IMG.v_bulb_on, bx, by, ls); ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha *= 0.55; centre(IMG.v_bulb_on, bx, by, ls * 1.15); ctx.restore(); } else { ctx.save(); ctx.filter = 'brightness(0.55)'; centre(IMG.v_bulb_off, bx, by, ls * 0.9); ctx.restore(); } } }
      ctx.globalAlpha = la; const lx = g.x + g.c * 0.5 - ls * 2.3, fs = Math.max(11 / S, ls * 0.95); text('KEYS', lx, y1, fs, CREAM, 'right', '#0a0703'); text('DIAL', lx, y1 + ls * 1.15, fs, CREAM, 'right', '#0a0703'); ctx.restore(); } }
}

const STONE_LIGHT = { 0: [255, 40, 50], 1: [40, 255, 110], 2: [200, 220, 255], 3: [255, 210, 120], 4: [255, 190, 60], 5: [255, 200, 90] };
const GLINT = {};   
function glint(name, v) { const key = name + v; if (GLINT[key]) return GLINT[key]; const im = IMG[name]; if (!im) return null;
  const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d'); x.drawImage(im, 0, 0);
  const [r, gg, b] = STONE_LIGHT[v] || STONE_LIGHT[5]; x.globalCompositeOperation = 'multiply'; x.fillStyle = `rgb(${Math.min(255, r + 70)},${Math.min(255, gg + 70)},${Math.min(255, b + 70)})`; x.fillRect(0, 0, c.width, c.height);
  return (GLINT[key] = c); }
function stoneLight(g, t) {    
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const put = (im, x, y, w, rot) => { if (!im) return; const h = w * im.height / im.width; ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.drawImage(im, -w / 2, -h / 2, w, h); ctx.restore(); };
  for (const i of G.winSet) { const cl = cells[i]; if (!cl || !cl.wt) continue; const a = t - cl.wt - 0.08; if (a < 0 || a > 0.17) continue;
    ctx.globalAlpha = a < 0.067 ? 1 : 1 - (a - 0.067) / 0.1;
    const col = i % g.n, row = Math.floor(i / g.n), x0 = g.x + col * g.c, y0 = g.y + row * g.ch, c = g.c, h = g.ch, ins = c * 0.07;
    const W = glint('glint_wedge', cl.v), S = glint('glint_streak', cl.v), K = glint('glint_spark', cl.v);
    put(S, x0 + c * 0.42, y0 + ins, c * 0.6, 0); put(W, x0 + ins, y0 + h * 0.4, c * 0.4, -Math.PI / 2.4); put(K, x0 + c - ins * 1.3, y0 + ins * 1.3, c * 0.26, 0);   
    const nb = [[0, -1, 0], [0, 1, Math.PI], [-1, 0, -Math.PI / 2], [1, 0, Math.PI / 2]];
    for (const [dx, dy, r] of nb) { const nc = col + dx, nr = row + dy; if (nc < 0 || nr < 0 || nc >= g.n || nr >= g.n || G.winSet.has(nr * g.n + nc)) continue;   
      const ex = x0 + c / 2 + dx * (c / 2 + ins), ey = y0 + h / 2 + dy * (h / 2 + ins); put(i % 2 ? S : W, ex, ey, c * 0.42, r); } }
  ctx.restore();
}
function drawReelPick(t) {   
  const g = grid();
  if (G.winSet && G.winSet.size) {    
    const a = t - (G.lineT || 0), d = a < 0.08 ? a / 0.08 : a < 0.45 ? 1 : Math.max(0, 1 - (a - 0.45) / 0.15);
    if (d > 0 && !G.vault && !BASEV) for (let i = 0; i < g.n * g.n; i++) if (!G.winSet.has(i)) { ctx.fillStyle = `rgba(6,4,2,${0.42 * d})`; ctx.fillRect(g.x + (i % g.n) * g.c + 1, g.y + Math.floor(i / g.n) * g.ch + 1, g.c - 2, g.ch - 2); }
    if (RIGON && !G.vault) stoneLight(g, t); }
  if (G.vault) return;
  if (dispDial() == null) {   
    const c = Math.floor(t * 1.6) % 6; if (c < 4) { ctx.fillStyle = 'rgba(255,236,180,0.10)'; ctx.fillRect(g.x + c * g.c, g.y, g.c, g.size); } return; }
  const K = dispDial(), pop = G.pickT ? Math.max(0, 1 - (performance.now() / 1000 - G.pickT) / 0.35) : 0;
  const x = g.x + K * g.c, w = g.c, pa0 = G.pickA ? performance.now() / 1000 - G.pickA.t - (G.pickA.from != null ? KOUT : 0) : 9, act = pa0 > -0.3 && pa0 < 1.7, spin = G.spinning.some(Boolean);
  { const dk = spin ? 0 : act ? 0.35 : 0.1; if (dk) { ctx.fillStyle = `rgba(6,4,2,${dk})`; for (let c = 0; c < 4; c++) if (c !== K) ctx.fillRect(g.x + c * g.c, g.y, g.c, g.size); } }    
  { const lift = (act ? 6 : spin ? 0 : 3) / S; if (lift > 0) { const m = ctx.getTransform(), p0 = m.transformPoint(new DOMPoint(x, g.y)), p1 = m.transformPoint(new DOMPoint(x + w, g.y + g.size)), cv = ctx.canvas, sx = Math.max(0, Math.floor(p0.x)), sy = Math.max(0, Math.floor(p0.y)), sw = Math.min(cv.width - sx, Math.ceil(p1.x - p0.x)), sh = Math.min(cv.height - sy, Math.ceil(p1.y - p0.y));
    if (sw > 0 && sh > 0) { const tc = drawReelPick.tc || (drawReelPick.tc = moving(document.createElement('canvas'))); if (tc.width !== sw || tc.height !== sh) { tc.width = sw; tc.height = sh; } const tx = tc.getContext('2d'); tx.clearRect(0, 0, sw, sh); tx.drawImage(cv, sx, sy, sw, sh, 0, 0, sw, sh); const dl = lift * m.a;
      ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = 'rgba(4,3,1,0.55)'; ctx.fillRect(sx + dl * 0.6, sy + dl * 0.9, sw, sh); ctx.drawImage(tc, sx - dl * 0.5, sy - dl); ctx.restore(); } } }    
  const e = g.c * (0.03 + pop * 0.05);
  if (BASEV) { ctx.save(); ctx.lineJoin = 'round'; const lw = Math.min(4 / S, g.c * 0.055), ee = g.c * 0.01 + pop * g.c * 0.04; ctx.strokeStyle = 'rgba(8,5,2,0.85)'; ctx.lineWidth = lw + 2 / S; ctx.strokeRect(x - ee, g.y - ee, w + ee * 2, g.size + ee * 2); ctx.strokeStyle = metalOf(K)[1]; ctx.lineWidth = lw; ctx.strokeRect(x - ee, g.y - ee, w + ee * 2, g.size + ee * 2); ctx.strokeStyle = 'rgba(255,250,235,0.85)'; ctx.lineWidth = 1 / S; ctx.strokeRect(x - ee - lw * 0.25, g.y - ee - lw * 0.25, w + ee * 2 + lw * 0.5, g.size + ee * 2 + lw * 0.5); ctx.restore(); return; }    
  ctx.save(); ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(10,7,3,0.55)'; ctx.lineWidth = g.c * 0.09; ctx.strokeRect(x - e + g.c * 0.03, g.y - e + g.c * 0.05, w + e * 2, g.size + e * 2);   
  ctx.strokeStyle = metalOf(K)[0]; ctx.lineWidth = g.c * 0.08; ctx.strokeRect(x - e, g.y - e, w + e * 2, g.size + e * 2);
  ctx.strokeStyle = metalOf(K)[1]; ctx.lineWidth = g.c * 0.035; ctx.strokeRect(x - e, g.y - e, w + e * 2, g.size + e * 2);
  { const pa = G.pickA ? performance.now() / 1000 - G.pickA.t - (G.pickA.from != null ? KOUT : 0) : 9, fl = pa > 0.9 && pa < 1.4 ? 1 - (pa - 0.9) / 0.5 : 0, i0 = g.c * 0.075;    
    ctx.strokeStyle = 'rgba(6,4,2,0.9)'; ctx.lineWidth = g.c * 0.04; ctx.strokeRect(x - e + i0, g.y - e + i0, w + e * 2 - i0 * 2, g.size + e * 2 - i0 * 2);
    ctx.strokeStyle = '#fff4d2'; ctx.lineWidth = g.c * (0.016 + 0.03 * fl); ctx.strokeRect(x - e + i0 * 1.45, g.y - e + i0 * 1.45, w + e * 2 - i0 * 2.9, g.size + e * 2 - i0 * 2.9);
    const ru = (pa - 0.9) / 0.6; if (ru > 0 && ru < 1) { const rx = x - e + i0 * 1.45, ry = g.y - e + i0 * 1.45, rw = w + e * 2 - i0 * 2.9, rh = g.size + e * 2 - i0 * 2.9, P = 2 * (rw + rh), pt = (d) => { d = ((d % P) + P) % P; const q = rw / 2; if (d < q) return [rx + rw / 2 + d, ry]; d -= q; if (d < rh) return [rx + rw, ry + d]; d -= rh; if (d < rw) return [rx + rw - d, ry + rh]; d -= rw; if (d < rh) return [rx, ry + rh - d]; d -= rh; return [rx + d, ry]; };
      ctx.strokeStyle = '#fffaf0'; ctx.lineWidth = g.c * 0.06; ctx.lineCap = 'round'; for (const sg of [1, -1]) { ctx.beginPath(); const h0 = ru * P / 2; for (let k = 0; k <= 12; k++) { const [px, py] = pt(sg * (h0 - k * P * 0.012)); k ? ctx.lineTo(px, py) : ctx.moveTo(px, py); } ctx.stroke(); } }     }
  ctx.restore();
}


const keyGeo = () => { const g = grid(), D = door(), dy = D.y + 112 * D.k, rr = g.c * 0.43; return { D, dy, rr, ps: rr * 0.95, py: dy - rr * 1.1 + rr * 1.35 * 0.22, x: (c) => g.x + g.c * (c + 0.5) }; };
 
const keyBig = (Q) => Math.max(1.55, (L.kind === 'port' ? 0.74 : 0.56) * Q.rr / 0.43 / (Q.ps / 2)), lockY = (Q, z) => { const B = keyBig(Q), w1 = Q.ps / 2 * B, y1 = Math.max(Q.py + w1 * 0.5, w1 * 3.45 + 6 / S); return Q.py + (y1 - Q.py) * Math.max(0, Math.min(1, (z - 1) / (B - 1))); };
const easeK = (u) => { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); };
function pickState() {   
  const K = G.keyAt; if (!K3 && G.pickA && performance.now() / 1000 - G.pickA.t > 2.5) G.pickA = null; if (K == null || G.vault || !K3 || !IMG.key3d || dispDial() !== K) return null; const Q = keyGeo(), [NF, NI, NT] = K3.n, IN0 = NF, TURN0 = NF + NI, REST = NF + NI + NT - 2, now = performance.now() / 1000, A = G.pickA;
  const sit = (c, k, z = 1, j = 0) => ({ c, k: Math.max(0, Math.min(K3.f.length - 1, Math.round(k))), x: Q.x(c), y: lockY(Q, z), z, j });
  if (!A) { const w = G.keyWave ? now - G.keyWave : 9; return sit(K, w < 0.5 ? REST - 2.4 * Math.abs(Math.sin(w * 19)) * (1 - w / 0.5) : REST, 1, w < 0.5 ? 0.05 * Math.sin(w * 38) * (1 - w / 0.5) : 0); }
  let a = now - A.t; const o = A.from != null ? KOUT : 0, ZB = keyBig(Q), end = (c, z) => ({ x: Q.x(c) + K3.start[0] * Q.ps / 2 * z, y: lockY(Q, z) - K3.start[1] * Q.ps / 2 * z });
  if (a < o) { const u = a / o, z = 1 + (ZB - 1) * easeK(u * 3); return u < 0.42 ? sit(A.from, REST - (REST - TURN0 + 1) * easeK(u / 0.42), z) : sit(A.from, TURN0 - 1 - (NI - 1) * easeK((u - 0.42) / 0.58), z); }   
  a -= o; if (a > 2.0) { G.pickA = null; return sit(K, REST); }
  if (a < 0.55) { const u = a / 0.55, e = easeK(u), T = end(K, ZB), F = A.from != null ? end(A.from, ZB) : { x: Q.D.x + 856 * Q.D.k, y: Q.D.y + 511 * Q.D.k }, up = 0, k = A.from != null ? NF - 1 - (NF * 0.62) * Math.sin(Math.PI * e) : (NF - 1) * u;
    return { c: K, k: Math.round(k), x: F.x + (T.x - F.x) * e, y: F.y + (T.y - F.y) * e - up, z: ZB * (1 + 0.25 * Math.sin(Math.PI * e)), fly: true, vx: T.x - F.x, u }; }
  if (a < 0.62) return sit(K, IN0, ZB);   
  if (a < 0.8) { const u = (a - 0.62) / 0.18; return sit(K, IN0 + (NI - 1) * u * u, ZB); }   
  if (a < 0.92) { const u = (a - 0.8) / 0.12; return sit(K, TURN0 - 1, ZB * (1 - 0.06 * Math.sin(Math.PI * u))); }   
  if (a < 1.12) return sit(K, TURN0 + (NT - 1) * easeK((a - 0.92) / 0.2), ZB, 0.09 * Math.sin(Math.PI * (a - 0.92) / 0.2));   
  if (!A.sparked) { A.sparked = true; for (let q = 0; q < 5; q++) { const an = -Math.PI / 2 + (q - 2) * 0.62; G.parts.push({ fx: 8, spark: true, x: Q.x(K), y: lockY(Q, ZB), vx: Math.cos(an) * 260, vy: Math.sin(an) * 260, rot: 0, vr: 0, sz: Q.rr * 0.5, t: 0, life: 0.45, floor: 1e9, hits: 0 }); } }
  return sit(K, a < 1.2 ? TURN0 + NT - 1 : REST, 1 + (ZB - 1) * (1 - easeK((a - 1.34) / 0.42)), a < 1.3 ? -0.05 * Math.sin(Math.PI * (a - 1.12) / 0.18) : 0);   
}
function drawPickKey() {
  if (G.vault) return; const Q = keyGeo(), pl = IMG.lock_plate, now = performance.now() / 1000, st = pickState();    
  const A = G.pickA, ZZ = keyBig(Q) - 1, pre = st && st.fly ? 1 + ZZ * easeK((st.u - 0.55) / 0.4) : 1, back = st && st.fly && A && A.from != null ? 1 + ZZ * (1 - easeK(st.u / 0.4)) : 1, zs = (c) => (!st ? 1 : st.fly ? (c === st.c ? pre : A && A.from === c ? back : 1) : c === st.c ? st.z : 1);
  const plate = (c) => { if (!pl) return; const x = Q.x(c), z = zs(c), p = Q.ps * z; ctx.save(); ctx.translate(x, lockY(Q, z)); if (st && !st.fly && c === st.c && st.j) ctx.rotate(st.j); ctx.save(); ctx.globalAlpha = 0.5; ctx.filter = 'brightness(0)'; ctx.drawImage(pl, -p / 2 + p * 0.06, -p / 2 + p * 0.08, p, p); ctx.restore(); ctx.drawImage(pl, -p / 2, -p / 2, p, p); ctx.restore(); };
  for (let c = 0; c < 4; c++) if (!(zs(c) > 1)) plate(c); for (let c = 0; c < 4; c++) if (zs(c) > 1) plate(c);
  if (!st) return; const f = K3.f[st.k], w = Q.ps / 2 * st.z, q = w / K3.u;
  ctx.save(); ctx.translate(st.x, st.y); if (st.j) ctx.rotate(st.j); ctx.imageSmoothingQuality = 'high'; ctx.drawImage(IMG.key3d, f[0], f[1], f[2], f[3], f[4] * w, f[5] * w, f[2] * q, f[3] * q); ctx.restore();
  if (A && IMG.fx8 && !st.fly && st.c === A.c) { const a = now - A.t - (A.from != null ? KOUT : 0) - 0.98, u = a / 0.16; if (u > 0 && u < 1) { ctx.save(); ctx.beginPath(); ctx.moveTo(st.x - w * 0.1, st.y + w * 0.02); ctx.lineTo(st.x + w * 0.1, st.y + w * 0.02); ctx.lineTo(st.x + w * 0.125, st.y + w * 0.35); ctx.lineTo(st.x - w * 0.125, st.y + w * 0.35); ctx.closePath(); ctx.clip(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.sin(Math.PI * u); for (let n = 0; n < 4; n++) ctx.drawImage(IMG.key3d, f[0], f[1], f[2], f[3], st.x + f[4] * w, st.y + f[5] * w, f[2] * q, f[3] * q); ctx.restore(); } }    
}
const lockSwing = (i, x, y, t) => { const Q = G.lockSw; if (!Q || Q.i !== i) return; const a = t - Q.t; if (a > 0.9) return; ctx.translate(x, y); ctx.rotate(Q.a * Math.exp(-a * 3) * Math.sin(a * 13)); ctx.translate(-x, -y); };   
function drawLamps() {   
  if (G.vault && VNEW) return;
  const D = door(), wd = L.kind === 'wide', r = 62 * D.k, y = D.y + (wd ? 962 : 975) * D.k, t = performance.now() / 1000;       
  for (let i = 0; i < 3; i++) { const on = G.lamps > i, cx = D.x + [185, 457, 730][i] * D.k, im = IMG.padlock; if (!im) continue;
    ctx.beginPath(); ctx.arc(cx, y, r * 1.02, 0, 7); ctx.fillStyle = '#120c05'; ctx.fill();   
    const lt = G.lampT && G.lampT[i] ? t - G.lampT[i] : 9, hop = lt < 0.35 ? Math.sin(Math.PI * lt / 0.35) : 0, w = r * (on ? (wd ? 1.8 : 2.1) + hop * (wd ? 0.3 : 0.5) : 1.8), h = w * im.height / im.width;    
    if (on) { ctx.save(); lockSwing(i, cx, y - h * 0.4, t); ctx.drawImage(im, cx - w / 2, y - h / 2 - hop * r * 0.5, w, h); ctx.restore(); } else { ctx.save(); lockSwing(i, cx, y - h * 0.4, t); ctx.filter = 'brightness(0.42) saturate(0.5)'; ctx.drawImage(im, cx - w / 2, y - h / 2, w, h); ctx.restore(); } }
  if (G.lamps === 2 && L.kind !== 'mini') { const fs = Math.max(13 / S, r * 0.52), pw = Math.min(fs * 4.6, 200 * D.k), cx = D.x + 593 * D.k, u = G.lampT && G.lampT[1] ? Math.min(1, (t - G.lampT[1]) / 0.2) : 1; plate9(cx - pw / 2, y - fs * 0.85, pw, fs * 1.7, true); text('1 MORE', cx, y + fs * 0.05, fs * (1 + 0.15 * Math.sin(Math.PI * u)), GOLD, 'center', '#0a0703', pw * 0.8); }    
  if (G.puffs && G.puffs.length) { G.puffs = G.puffs.filter((p) => t - p.t0 < p.dur); for (const p of G.puffs) { const a = (t - p.t0) / p.dur; if (a < 0) continue; const im = IMG['puff' + p.pi]; if (!im) continue;    
    const w = D.w * p.fw * (0.55 + 0.6 * Math.sqrt(a)), h = w * im.height / im.width; ctx.save(); ctx.globalAlpha = (a < 0.15 ? a / 0.15 : a > 0.45 ? Math.max(0, (1 - a) / 0.55) : 1) * (p.kind === 'dust' ? 0.85 : 0.75);
    ctx.translate(D.x + p.fx * D.w, D.y + p.fy * D.h + (p.kind === 'dust' ? a * D.w * 0.05 : -a * D.h * 0.1)); ctx.rotate(p.ang); if (p.kind === 'dust') ctx.filter = 'sepia(0.5) brightness(0.8)';
    ctx.drawImage(im, p.kind === 'dust' ? -w * 0.05 : w * 0.05, p.kind === 'dust' ? -h * 0.2 : -h / 2, w, h); ctx.restore(); } }
}
function coinPic(x, y, sz, fr, rot) {   
  const im = IMG.coin_turn; if (!im) return; const q = im.height; ctx.save(); ctx.translate(x, y); if (rot) ctx.rotate(rot); ctx.drawImage(im, fr * q, 0, q, q, -sz / 2, -sz / 2, sz, sz); ctx.restore(); }
function counterTop() {   
  if (L.kind === 'port') { const ch = L.w * 625 / 1000, y = L.h - ch; return [L.w * 0.03, L.w * 0.97, y + ch * 0.03, y + ch * 0.085]; }
  const [x, y, w] = L.counter, ch = w * 263 / 1600; return [x + w * 0.03, x + w * 0.97, y + ch * 0.03, y + ch * 0.13]; }
function pourCoin(x, y, vx, vy, big) { const z = Math.random(), P = G.pour = G.pour || []; P.push({ x, y, vx, vy, z, sz: L.cell * [0.2, 0.27, 0.35][Math.floor(Math.random() * 3)] * (0.85 + 0.3 * z) * (big || 1), ft: Math.random() * 8, fr: 14 + Math.random() * 14, tilt: (Math.random() - 0.5) * 0.9, hits: 0, t: 0 }); P.sort((a, b) => a.z - b.z); }
function drawPour(dt) {    
  const P = G.pour; if (!P) return; const [x0, xr, y0, y1] = counterTop(), x1 = L.kind === 'mini' ? Math.min(xr, L.info[0] - 27) : xr,     n = 26, bins = G.pourB = G.pourB || Array(n).fill(0), now = performance.now() / 1000, gone = G.pourEnd ? now - G.pourEnd : -1; if (gone > 0.55) { G.pour = null; G.pourB = null; G.pourEnd = 0; return; }
  for (const p of P) { p.t += dt; if (!p.rest) { p.vy += L.cell * 26 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.ft += p.fr * dt; if (p.x < x0 || p.x > x1) { p.vx *= -0.6; p.x = Math.max(x0, Math.min(x1, p.x)); }
      const b = Math.max(0, Math.min(n - 1, Math.floor((p.x - x0) / (x1 - x0) * n))), fl = y0 + (y1 - y0) * p.z - Math.min(9, bins[b]) * p.sz * 0.15 - p.sz * 0.12;
      if (p.vy > 0 && p.y >= fl) { p.y = fl; p.hits++; if (p.hits > 2) { p.rest = 1; bins[b]++; if (bins[b] > 6 && b > 0 && b < n - 1) { bins[b - 1] += 0.4; bins[b + 1] += 0.4; } p.flat = (Math.random() - 0.5) * 0.16; } else { p.vy *= p.hits === 1 ? -0.42 : -0.26; p.vx = p.vx * 0.6 + (Math.random() - 0.5) * L.cell * 1.5; p.fr *= 0.7; if (Math.random() < 0.4) sfx('gem', 0.16, 1.5 + Math.random() * 0.6); } } }
    const hop = gone >= 0 ? -Math.sin(Math.min(1, gone / 0.3) * Math.PI) * L.cell * 0.12 * (0.5 + p.z) : 0; if (gone > 0.2) ctx.globalAlpha = Math.max(0, 1 - (gone - 0.2) / 0.35);
    if (p.rest) coinPic(p.x, p.y + hop, p.sz, 3, Math.PI / 2 - 0.2 + p.flat); else coinPic(p.x, p.y, p.sz, ((Math.floor(p.ft) % 8) + 8) % 8, p.tilt); }
  ctx.globalAlpha = 1; }
function drawParts(dt) {
  for (const p of G.parts) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += (p.spark || p.roll ? 0 : 1100) * dt; p.rot += p.vr * dt;
    if (p.fx != null && !p.spark && p.y > p.floor && p.vy > 0) { p.y = p.floor; p.hits++; p.vy *= p.hits > 2 ? 0 : -0.38; p.vx *= 0.55; p.vr *= 0.5; } }   
  G.parts = G.parts.filter((p) => p.t < p.life);
  for (const p of G.parts) if (p.fx === 'coin') { ctx.save(); ctx.globalAlpha = Math.min(1, (p.life - p.t) / 0.25); if (p.face) coinPic(p.x, p.y, p.sz, 0, p.rot); else coinPic(p.x, p.y, p.sz, Math.floor(p.t * (p.fr || 18)) % 8, 0.2); ctx.restore(); } else if (p.fx != null) { const im = IMG['fx' + p.fx]; if (!im) continue; const fade = Math.min(1, (p.life - p.t) / 0.25); ctx.save(); ctx.globalAlpha = fade; ctx.translate(p.x, p.y);
    if (p.spark) { ctx.rotate(Math.atan2(p.vy, p.vx) + Math.PI / 4); ctx.drawImage(im, -p.sz / 2, -p.sz * im.height / im.width / 2, p.sz, p.sz * im.height / im.width); }   
    else { ctx.rotate(p.rot); ctx.drawImage(im, -p.sz / 2, -p.sz / 2 * im.height / im.width, p.sz, p.sz * im.height / im.width); }
    ctx.restore(); }
  for (const p of G.parts) if (p.fx == null) { ctx.globalAlpha = Math.max(0, 1 - p.t / p.life); ctx.fillStyle = p.col; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill(); } ctx.globalAlpha = 1;
  for (const p of G.pops) p.t += dt; G.pops = G.pops.filter((p) => p.t < 1.2);
  for (const p of G.pops) { ctx.globalAlpha = Math.min(1, (1.2 - p.t) * 2.5); const k = p.big ? (p.t < 0.18 ? backOut(p.t / 0.18) * 1.15 : 1.15 - Math.min(0.15, (p.t - 0.18) * 0.6)) : p.t < 0.15 ? backOut(p.t / 0.15) : 1; text(p.s, p.x, p.y - p.t * L.cell * 0.35, p.size * k, p.big ? GOLD : '#fff3c4', 'center', p.big ? '#0a0703' : undefined); } ctx.globalAlpha = 1;
}


function coin(im, cx, cy, r, press) {   
  const w = r * 2, h = w * im.height / im.width, top = cy - r * 0.93, sq = 1 - press * 0.05;   
  ctx.save(); ctx.translate(cx, top + h); ctx.scale(sq, sq); ctx.drawImage(im, -w / 2, -h + press * r * 0.08, w, h); ctx.restore();
}
 
const stopping = () => G.spinning.some(Boolean) && !J.disabledSlamstop;
function bigCoin(x, y, r, k) { if (stopping()) return coin(IMG.u3_stop, x, y, r, G.press === 'spin' ? 0.9 : 0); if (!G.busy) return coin(IMG.u3_spin, x, y, r, k); ctx.save(); ctx.filter = 'brightness(0.55) saturate(0.6)'; coin(IMG.u3_spin, x, y, r, 0.55); ctx.restore(); }
const soundTap = () => { SFX.on = !SFX.on; keep('sc_sound', SFX.on ? '1' : '0'); if (SFX.master) SFX.master.gain.setTargetAtTime(SFX.on ? 0.8 : 0, SFX.ctx.currentTime, 0.1);   };
function btn(key, cx, cy, r, fn, on, dx = 0) {
  if (barred(key)) return;
  const im = IMG['u_' + key]; ctx.save(); if (IMG['u3_' + key]) coin(IMG['u3_' + key], cx, cy, r, G.press === key ? 1 : on ? 0.5 : 0); else solidCentre(im, cx, cy, r * 2, r * 0.26, G.press === key ? 0.85 : on ? 0.45 : 0); ctx.restore();
  const hr = Math.max(Math.min(r + 4, 27 / S), 22.2 / S);   
  if (fn) region(cx - hr + dx, cy - hr, hr * 2, hr * 2, () => { G.press = key; setTimeout(() => { if (G.press === key) G.press = null; }, 140); fn(); }, key);
}
 
const dimBtn = (k, x, y, r) => { ctx.save(); ctx.filter = 'brightness(0.55) saturate(0.6)'; btn(k, x, y, r, null); ctx.restore(); };
 
const betStep = (d) => { const q = Math.max(0, Math.min(BETS.length - 1, G.betI + d)); if (q !== G.betI) { G.betI = q; G.betT = performance.now() / 1000; } }, betPop = () => { const a = performance.now() / 1000 - (G.betT || -9); return a < 0.16 ? 1 + 0.12 * Math.sin(Math.PI * a / 0.16) : 1; };
function box(b, label, value, big) {   
  const [x, y, w, h] = b, F = L.F; plate9(x, y, w, h);
  text(label, x + w / 2, y + h * 0.27, F.lab, CREAM, 'center', '#0a0703', w * 0.86);
  text(value, x + w / 2, y + h * 0.64, big ? F.win : F.val, GOLD, 'center', '#0a0703', w * 0.88);
}
const hintOn = () => { const a = !G.busy && !G.auto && G.endT ? performance.now() / 1000 - G.endT : 0; return a > 4 && (a - 4) % 8 < 3; };   
const METAL = [['#5e3f14', '#e0a94a', 'sepia(0.55) saturate(1.3) brightness(0.88)'], ['#4e5862', '#eef3f8', 'grayscale(1) brightness(1.18) contrast(1.1)'], ['#7a4e16', '#ffd75a', 'none'], ['#173f70', '#8fd6ff', 'grayscale(1) sepia(1) hue-rotate(175deg) saturate(2.6) brightness(1.05)']];    
const bakeDials = () => { for (let c = 0; c < 4; c++) { const mf = metalOf(c)[2], base = mf === 'none' ? '' : mf + ' '; for (const f of ['', 'brightness(1.35)', 'brightness(0.3) saturate(0.4)', 'brightness(0.5) saturate(0.6)', 'brightness(0.62) saturate(0.8)']) if (IMG.dial && base + f) toned(IMG.dial, base + f); } };    
const metalOf = (d) => METAL[d == null ? 2 : d] || METAL[2];
const dialName = () => { const d = dispDial(); return d == null ? 'PICK YOUR REEL' : 'REEL ' + (d + 1) + '  ' + DIALS[d]; }, dialNote = () => (dispDial() == null ? 'TAP A REEL ON THE SAFE' : keyNote(dispDial()) + ', ' + dialUpNote(dispDial()));

function marbleLight(im, x, y, w, h, f) {    
  const V = G.vault; if (!V || !VNEW || !V.open || !V.open.size) { G.mlk = 0; return; } const want = Math.min(1, V.open.size / 12); G.mlk = (G.mlk || 0) + (want - (G.mlk || 0)) * 0.08;
  ctx.save(); ctx.globalAlpha = G.mlk * 0.85; ctx.filter = 'brightness(1.75) sepia(0.35) saturate(1.5)'; ctx.drawImage(im, 0, 0, im.width, im.height * f, x, y, w, h * f); ctx.restore(); }
 
function tipPlate(y0, F, locked) { const K = dispDial(), now = performance.now() / 1000, since = now - (G.pickT || -99), sd = now - (G.depT || -99); if (G.replay || (G.vault && VNEW) || G.stepSum || G.banner || G.pickA || (K != null && since > 2.5 && sd > 2.5)) return;
  const [a, b] = K == null ? ['PICK YOUR REEL', 'TAP A REEL ON THE SAFE'] : sd < since ? [G.deposit ? 'DEPOSIT BOX ON' : 'DEPOSIT BOX OFF', G.deposit ? 'MORE PADLOCKS, BET X1.5' : 'BET AS BEFORE'] : [factNote(K), ''], z = F.pick * 0.78, nq = K == null && G.askT ? Math.max(0, 1 - (now - G.askT) / 0.6) : 0; ctx.font = FONT(z); const w = Math.max(ctx.measureText(say(a)).width, ctx.measureText(say(b)).width) + 34, h = z * (b ? 3.1 : 2.1), x = L.w * 0.5 - w / 2 + Math.sin(nq * 25) * nq * 7, y = y0 + L.w * 0.075 - h, u = K == null ? 1 : Math.min(1, Math.min(since, sd) / 0.12, (2.5 - Math.min(since, sd)) / 0.2);
  ctx.save(); ctx.globalAlpha = Math.max(0, u); plate9(x, y, w, h, true); text(a, x + w / 2, y + h * (b ? 0.32 : 0.52), z, K == null || sd < since ? CREAM : metalOf(K)[1]); if (b) text(b, x + w / 2, y + h * 0.69, z * 0.86, CREAM); ctx.restore(); if (!locked) region(x, Math.min(y, y + h / 2 - 22.3 / S), w, Math.max(h, 44.6 / S), () => { G.picker = true; }, 'reelcard'); }
function counterHud() {
  const im = IMG.counter, F = L.F, cw = L.w, ch = cw * im.height / im.width, y0 = L.h - ch, X = (v) => v / 720 * cw, Y = (v) => y0 + v / 488 * ch, locked = held();
  ctx.drawImage(im, 0, y0, cw, ch); marbleLight(im, 0, y0, cw, ch, 62 / 488); __rac.peek(ctx, L, G, y0 + 6.5);
  
   
  const wx = X(30), wy = Y(72), ww = X(660), wh = Y(152) - wy, vt = G.vault && VNEW, lit = G.win > 0 || vt;
  if (lit) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(255,190,70,0.22)'; ctx.fillRect(wx, wy, ww, wh); ctx.restore(); }
  { const capL = G.capSum || (G.capShown && G.win > 0), cr = capL ? 'MAX WIN' : vt ? 'VAULT TOTAL' : 'WIN', sum = winWord(), lp = F.lab * 1.12, gap = ww * 0.035; let vp = Math.min(F.win, wh * 0.7); ctx.font = FONT(lp); const lw = Math.max(ctx.measureText(say(cr)).width, capL ? ctx.measureText(say('REACHED')).width : 0); ctx.font = FONT(vp); let vw = ctx.measureText(sum).width; const room = ww * 0.9 - lw - gap; if (vw > room) { vp *= room / vw; vw = room; }
    const x0 = wx + ww / 2 - (lw + gap + vw) / 2; text(cr, x0 + lw / 2, wy + wh * (capL ? 0.32 : 0.55), lp, capL ? GOLD : CREAM); if (capL) text('REACHED', x0 + lw / 2, wy + wh * 0.72, lp, GOLD); G.winAt = [x0 + lw + gap + vw / 2, wy + wh * 0.56]; text(sum, G.winAt[0], G.winAt[1], vp, GOLD); }
  tipPlate(y0, F, locked);
  if (G.replay) { text('BASE BET', X(144), Y(197.4), F.lab * 0.76, CREAM, 'center', '#0a0703', X(210)); text(money(G.replay.bet), X(144), Y(224), F.val * 0.79, GOLD, 'center', '#0a0703', X(208));
    return replayBar({ dim: [['turbo', X(193), Y(338), X(44)], ['auto', X(527), Y(338), X(44)], ['minus', X(319), Y(211), X(31)], ['plus', X(672), Y(211), X(31)]], spin: [X(360), Y(346.5), X(81)], bet: [X(507.5), Y(197.4), F.lab * 0.76, Y(224), F.val * 0.79, X(190), X(188)], word: [X(360), Y(435), X(92), Y(451) - Y(419), F.btn * 0.62], small: [[X(193), 'TURBO'], [X(527), 'AUTO']], sy: Y(403.5), sz: F.btn * 0.68 }); }
  
  const sr = X(81), sx = X(360), sy = Y(346.5), sk = G.press === 'spin' ? 0.9 : G.busy ? 0.55 : 0;
  bigCoin(sx, sy, sr, sk);
  plate9(X(314), Y(419), X(92), Y(451) - Y(419), stopping() ? 'stop' : true); text(stopping() ? 'STOP' : 'SPIN', X(360), Y(435.5), F.btn * 0.76, G.busy && !stopping() ? '#a89a78' : CREAM, 'center', '#0a0703', X(68));    
  region(sx - X(76), sy - X(74), X(152), X(152), () => { G.press = 'spin'; setTimeout(() => { if (G.press === 'spin') G.press = null; }, 160); if (G.replay) return; if (!G.busy) playRound(); else stopAll(); }, 'SPIN', true);
  const br = X(44); btn('turbo', X(193), Y(338), br, () => { G.turbo = !G.turbo; keep('sc_turbo', G.turbo ? '1' : '0'); }, G.turbo); btn('auto', X(527), Y(338), br, autoTap, G.auto);
  for (const [px, on] of [[193, G.turbo], [527, G.auto]]) plate9(X(px) - X(52), Y(388), X(104), Y(418) - Y(388), !!on);    
  text(barred('turbo') ? '' : 'TURBO', X(193), Y(403.5), F.btn * 0.68, G.turbo ? GOLD : CREAM, 'center', '#0a0703'); text(autoWord(), X(527), Y(403.5), F.btn * 0.68, G.auto ? GOLD : CREAM, 'center', '#0a0703', X(84));
  
  text('BALANCE', X(144), Y(197.4), F.lab * 0.76, CREAM, 'center', '#0a0703', X(210)); text(balWord(), X(144), Y(224), F.val * 0.79, GOLD, 'center', '#0a0703', X(208));
  
  if (G.vault && VNEW) { const left = Math.max(0, (G.vault.drillsTotal || G.vault.drills || 0) - (G.vault.drill || 0)), dw = X(26), dh = Y(244) - Y(182);
    dimBtn('minus', X(319), Y(211), X(31)); dimBtn('plus', X(672), Y(211), X(31));    
    if (G.goldT) ctx.globalAlpha = 0.16;     text(left === 1 ? 'SPIN LEFT' : 'SPINS LEFT', X(507.5), Y(197.4), F.lab * 0.76, CREAM, 'center', '#0a0703', X(190)); text(left, X(507.5), Y(224), F.val * 0.79, GOLD, 'center', '#0a0703'); ctx.globalAlpha = 1; }
  else { const cost = noteBar(barCost()); if (locked) { dimBtn('minus', X(319), Y(211), X(31)); dimBtn('plus', X(672), Y(211), X(31)); } else { btn('minus', X(319), Y(211), X(31), () => betStep(-1)); btn('plus', X(672), Y(211), X(31), () => betStep(1)); }
    text(cost > 1 ? 'BET X' + cost : 'BET', X(507.5), Y(197.4), F.lab * 0.76, CREAM, 'center', '#0a0703', X(190)); text(betWord(bet() * cost), X(507.5), Y(224), F.val * 0.79 * betPop(), GOLD, 'center', '#0a0703', X(188)); }
}
function vaultBolts() { const V = G.vault; if (!V || !VNEW) return null; if (!V.bolts) { const n = Math.max(2, V.drillsTotal || V.drills || 5); V.bolts = Array.from({ length: n }, (_, k) => ({ side: k % 2 ? 1 : -1, slot: Math.floor(k / 2), of: Math.ceil(n / 2), fall: 0, vr: 0 })); }
  const want = V.drillsTotal || V.drills || 5; while (V.bolts.length < want) { const k = V.bolts.length; V.bolts.push({ side: k % 2 ? 1 : -1, slot: 0, of: 1, fall: 0, vr: 0 }); const n = V.bolts.length, of = Math.ceil(n / 2); V.bolts.forEach((b, q) => { b.slot = Math.floor(q / 2); b.of = of; }); } return V.bolts; }    
function drawVaultBolts() { if (L.kind === 'port') return;        
  const B = vaultBolts(); if (!B || !IMG.bolt) return; const g = grid(), now = performance.now() / 1000, len = g.c * 1.05, th = len * IMG.bolt.height / IMG.bolt.width, m = g.c * 0.16, rows = Math.round(g.h / g.ch);
  ctx.save(); ctx.beginPath(); ctx.rect(-1e4, -1e4, 2e4, 2e4); ctx.rect(g.x - m * 0.5, g.y - m, g.size + m, g.h + m * 2); ctx.clip('evenodd');    
  for (const b of B) { const seam = Math.max(1, Math.min(rows - 1, Math.round((b.slot + 1) * rows / (b.of + 1)))), y0 = g.y + seam * g.ch, x0 = b.side < 0 ? g.x - m * 0.5 + len * 0.05 : g.x + g.size + m * 0.5 - len * 0.05;     let x = x0, y = y0, r = b.side < 0 ? Math.PI : 0;
    if (b.fall) { const a = now - b.fall; if (a > 0) { if (a > 1.6) continue; x += b.side * a * len * 0.9; y += -a * len * 1.2 + a * a * g.h * 1.6; r += b.vr * a; } }
    ctx.save(); ctx.translate(x, y); ctx.rotate(r); ctx.save(); ctx.globalAlpha = 0.5; ctx.filter = 'brightness(0)'; ctx.drawImage(IMG.bolt, -len / 2 + th * 0.3, -th / 2 + th * 0.5, len, th); ctx.restore(); ctx.drawImage(IMG.bolt, -len / 2, -th / 2, len, th); ctx.restore(); } ctx.restore(); }
function drawSlam() {    
  const Sl = G.slam; if (!Sl || G.vault) { if (G.vault) G.slam = null; return; } const now = performance.now() / 1000, A = IMG.d2_leafL, B = IMG.d2_leafR; if (!A || !B) return;
  const g = grid(), cx = g.x + g.size / 2, cy = g.y + g.h / 2, D = Math.hypot(g.size, g.h) * 1.04, a = now - Sl.t;
  let shut; if (Sl.open) { const u = Math.min(1, (now - Sl.open) / 0.38); shut = 1 - u * u; if (u >= 1) { G.slam = null; return; } } else { const u = Math.min(1, a / 0.3); shut = u * u; }
  const kick = !Sl.open && a > 0.3 && a < 0.45 ? Math.sin((a - 0.3) / 0.15 * Math.PI) * g.c * 0.05 : 0, off = (1 - shut) * D * 0.55;
  const m = g.c * 0.05; ctx.save(); ctx.beginPath(); ctx.rect(g.x - m, g.y - m, g.size + m * 2, g.h + m * 2); ctx.clip();
  ctx.fillStyle = `rgba(0,0,0,${0.5 * shut})`; ctx.fillRect(g.x - m, g.y - m, g.size + m * 2, g.h + m * 2);
  for (const [im, sg] of [[A, -1], [B, 1]]) { const w = D / 2, x = sg < 0 ? cx - w - off - kick : cx + off + kick, y = cy - D / 2;
    ctx.save(); ctx.globalAlpha = 0.5; ctx.filter = 'brightness(0)'; ctx.drawImage(im, x + sg * g.c * 0.1, y + g.c * 0.14, w, D); ctx.restore(); ctx.drawImage(im, x, y, w, D); }
  if (IMG.vd_wheel && shut > 0.95) { const sp = Sl.open ? 0 : Math.min(1, Math.max(0, (a - 0.35) / 0.8)), ang = (1 - (1 - sp) * (1 - sp)) * Math.PI * 3; const wr = g.size * 0.36; ctx.save(); ctx.translate(cx, cy); ctx.rotate(ang); ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = g.c * 0.2; ctx.shadowOffsetY = g.c * 0.08; ctx.drawImage(IMG.vd_wheel, -wr / 2, -wr / 2, wr, wr); ctx.restore(); }
  ctx.restore(); }
function metalDial(im, x, y, w, d) {    
  const mf = d == null ? 'none' : metalOf(d)[2]; if (mf === 'none') return centre(im, x, y, w); ctx.save(); ctx.filter = mf; centre(im, x, y, w); ctx.restore(); }
function pickList(P, mini, locked, F) {
    for (let i = 0; i < 5; i++) {
      const isDep = i === 4, on = isDep ? G.deposit : dispDial() === i, big = false, x = P.x, w = P.w, h = !big ? P.h : dispDial() === i ? P.h * 1.3 : P.h * 0.92, y = P.y + i * ((big ? P.h * 0.92 : P.h) + P.gap) + (big && i > dispDial() ? P.h * 0.38 : 0), cx0 = P.h * 0.5;
      plate9(x, y, w, h, on); const tx = mini ? x + w / 2 : x + P.h * 0.95, al = mini ? 'center' : 'left';
      if (!mini) { if (isDep) centre(IMG.box || IMG.padlock, x + cx0, y + h / 2, P.h * 0.7); else metalDial(IMG.dial, x + cx0, y + h / 2, P.h * 0.7, i); }
      const say2 = false;
      if (say2) { const nm = DIALS[i], z = F.note * 1.3; ctx.save(); ctx.font = FONT(z); const tw = ctx.measureText(nm).width; ctx.restore(); text(nm, tx, y + h * 0.235, z, metalOf(i)[1], al, '#0a0703'); text('KEY IS WILD,', tx + tw + 8, y + h * 0.24, F.note * 1.08, CREAM, al, null, w - P.h * 1.05 - 18 - tw); text('DIAL UP TO X' + DIAL_TOP[i], tx, y + h * 0.485, F.note * 1.04, CREAM, al, null, w - P.h * 1.05 - 14); text(keyNote(i), tx, y + h * 0.72, F.note * 0.96, CREAM, al, null, w - P.h * 1.05 - 14); }    
      else text(isDep ? 'DEPOSIT BOX' : (mini ? DIALS[i] : 'REEL ' + (i + 1) + '  ' + DIALS[i]), tx, y + h * (mini ? 0.52 : 0.325), F.pick * (mini ? 1 : 0.93), on ? (isDep ? GOLD : metalOf(i)[1]) : CREAM, al, '#0a0703', mini ? w - 14 : w - h * (BASEV ? 1.3 : 1.05));
      if (F.note && !say2) text(isDep ? (G.deposit ? 'ON  X1.5  MORE PADLOCKS' : 'OFF  X1.5  MORE PADLOCKS') : factNote(i), tx, y + h * 0.665, F.note * 1.08, CREAM, al, null, w - h * 1.05 - 14);
      if (!locked && !small()) region(x, y, w, h, () => { if (isDep) { G.deposit = held() ? G.deposit : !G.deposit; G.depT = performance.now() / 1000; } else pickReel(i); });
    }
    const K = dispDial(); if (false && F.note && K != null) { const x = P.x, y = P.y + 5 * (P.h * 0.92 + P.gap) + P.h * 0.38, w = P.w, h = P.h, [a, b] = oddsNote(K).split('   '); plate9(x, y, w, h * 0.86, false); text(a.replace('VAULT', 'VAULT OPENS') + ' SPINS', x + w / 2, y + h * 0.275, F.note * 0.86, GOLD, 'center', null, w - 34); text(b.replace('100X', '100X WIN') + ' SPINS', x + w / 2, y + h * 0.585, F.note * 0.86, GOLD, 'center', null, w - 34); }    
    if (!locked && small()) region(P.x, P.y, P.w, 5 * (P.h * 0.92 + P.gap) + P.h * 1.24 - 5 / S, () => { G.picker = true; }, 'reellist');
}

function counterWide() {
  const im = IMG.counter_wide, F = L.F, [x0, y0, cw] = L.counter, ch = cw * im.height / im.width, X = (v) => x0 + v / 1600 * cw, Y = (v) => y0 + v / 263 * ch, locked = held(), mini = L.kind === 'mini', R = (v) => v / 1600 * cw;
  ctx.drawImage(im, x0, y0, cw, ch); marbleLight(im, x0, y0, cw, ch, 44 / 263); __rac.peek(ctx, L, G, y0 + 3);
   
  const vt = G.vault && VNEW, lz = Math.max(7, R(29)), fz = R(48), Lb = Y(116), Vb = Y(160), tw = L.kind === 'mini' ? 1.02 : 1;
  const bf = G.replay ? money(G.replay.bet) : balWord(R(184)); text(G.replay ? 'BASE BET' : beside('BALANCE', bf, known() ? money(G.balance) : ''), X(224), Lb, lz, CREAM, 'center', '#0a0703', R(178)); text(bf, X(224), Vb, fz, GOLD, 'center', '#0a0703', R(180) * tw);
  if (G.win > 0 || vt) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(255,190,70,0.2)'; ctx.beginPath(); for (const [k, [px, py]] of [[738, 92], [1000, 92], [1030, 118], [1030, 172], [1000, 198], [738, 198], [709, 172], [709, 118]].entries()) ctx[k ? 'lineTo' : 'moveTo'](X(px), Y(py)); ctx.fill(); ctx.restore(); }
  G.winAt = [X(869), Y(161)]; text(G.capSum || (G.capShown && G.win > 0) ? 'MAX WIN REACHED' : vt ? 'VAULT TOTAL' : 'WIN', X(869), Y(112), lz, G.capSum ? GOLD : CREAM, 'center', '#0a0703', R(270)); text(winWord(), X(869), Y(161), R(70), GOLD, 'center', '#0a0703', R(292));
  { const mn = L.kind === 'mini', sl0 = sumNow(), sl = sl0 && mn ? sl0.replace(/RUNS THROUGH REEL \d: /, '').replace('THIS LINE', 'LINE').replace(' x DIAL ', ' x').replace(' x RESPIN ', ' x').replace(/, \d+ WITH DIAL X\d+/, '').replace(/ {2}(DIAL|RESPIN) X/g, ' x') : sl0; if (sl && !vt && mn) { const fs = mn ? 10.5 : Math.max(13, wh * 0.36); ctx.save(); ctx.font = FONT(fs); const tw = ctx.measureText(sl).width; ctx.restore(); const pw = tw + fs * 1.8, ph = fs * 1.9, dr = door(), gg = grid(), ws = !mn && G.winSet && G.winSet.size && !G.stepSum ? [...G.winSet] : null, px = ws ? Math.max(gg.x, Math.min(gg.x + gg.size - pw, gg.x + (ws.reduce((q, i) => q + i % 4, 0) / ws.length + 0.5) * gg.c - pw / 2)) : mn ? dr.x + dr.w / 2 - pw / 2 : Math.min(dr.x + dr.w + fs * 0.8, L.w - pw - 6), py = ws ? Math.min(y0 - ph * 1.05, gg.y + (Math.max(...ws.map((i) => Math.floor(i / 4))) + 1) * gg.ch - ph * 0.42) : y0 - ph * 1.12;         plate9(px, py, pw, ph, true); text(sl, px + pw / 2, py + ph * 0.52, fs, CREAM, 'center', '#0a0703', pw - fs); } }    
  if (G.replay) return replayBar({ dim: [['turbo', X(1101), Y(141), R(38)], ['auto', X(1410), Y(141), R(38)], ['minus', X(384), Y(141), R(31)], ['plus', X(644), Y(141), R(31)]], spin: [X(1255), Y(126), R(76)], bet: [X(514), Lb, lz, Vb, fz, R(121), R(121)], word: [X(1255), Y(224), Math.max(7, ch * 0.118) * 5, Math.max(7, ch * 0.118) * 1.62, Math.max(7, ch * 0.118) * 0.86], small: [[X(1101), 'TURBO'], [X(1410), 'AUTO']], sy: Y(224), sz: Math.max(7, ch * 0.118) });
  const sr = R(76), sx = X(1255), sy = Y(126), sk = G.press === 'spin' ? 0.9 : G.busy ? 0.55 : 0;   
  bigCoin(sx, sy, sr, sk);
  const lb = Math.max(7, ch * 0.118), ly = Y(224);    
  { const sh = lb * 1.62, sw = lb * 4.6, on = !G.busy || stopping(); plate9(sx - sw / 2, ly - sh / 2, sw, sh, stopping() ? 'stop' : true); text(stopping() ? 'STOP' : 'SPIN', sx, ly + sh * 0.02, lb * 0.92, on ? CREAM : '#a89a78', 'center', '#0a0703', sw * 0.72); }    
  const sp0 = small() ? 22.2 / S : sr; region(sx - sp0, sy - sp0, sp0 * 2, sp0 * 2, () => { G.press = 'spin'; setTimeout(() => { if (G.press === 'spin') G.press = null; }, 160); if (G.replay) return; if (!G.busy) playRound(); else stopAll(); }, 'SPIN', true);
  const br = R(38), sm = small(), dq = sm ? 1 / S : 0; btn('turbo', X(1101), Y(141), br, () => { G.turbo = !G.turbo; keep('sc_turbo', G.turbo ? '1' : '0'); }, G.turbo, -dq); btn('auto', X(1410), Y(141), br, autoTap, G.auto, dq);
  if (!mini) for (const [px, on, k] of [[1101, G.turbo, 'turbo'], [1410, G.auto, 'auto']]) if (!barred(k)) plate9(X(px) - lb * 2.05, ly - lb * 0.81, lb * 4.1, lb * 1.62, !!on);
  text(barred('turbo') ? '' : 'TURBO', X(1101), ly, lb, G.turbo ? GOLD : CREAM, 'center', '#0a0703'); text(autoWord(), X(1410), ly, lb, G.auto ? GOLD : CREAM, 'center', '#0a0703', lb * (mini ? 3.9 : 4.6));
  if (vt) { const left = Math.max(0, (G.vault.drillsTotal || G.vault.drills || 0) - (G.vault.drill || 0));
    dimBtn('minus', X(384), Y(141), R(31)); dimBtn('plus', X(644), Y(141), R(31));
    if (G.goldT) ctx.globalAlpha = 0.16; text(left === 1 ? (mini ? 'SPIN' : 'SPIN LEFT') : mini ? 'SPINS' : 'SPINS LEFT', X(514), Lb, lz, CREAM, 'center', '#0a0703', R(121)); text(left, X(514), Vb, fz, GOLD, 'center', '#0a0703'); ctx.globalAlpha = 1; }
  else { const cost = noteBar(barCost()), pr = R(31), mx = X(384), bx = X(514);
    if (locked) { dimBtn('minus', mx, Y(141), pr); dimBtn('plus', X(644), Y(141), pr); } else { btn('minus', mx, Y(141), pr, () => betStep(-1), false, sm ? 12.2 / S : 0); btn('plus', X(644), Y(141), pr, () => betStep(1)); }
    const bv = bet() * cost, bs = mini && known() ? fitAmt(R(134), money(bv), trimmed(bv), bare(bv), trim0(bare(bv))) : betWord(bv); text(beside(cost > 1 ? 'BET X' + cost : 'BET', bs, money(bv)), bx, Lb, lz, CREAM, 'center', '#0a0703', R(mini ? 176 : 130)); text(bs, bx, Vb, fz * betPop(), GOLD, 'center', '#0a0703', mini ? R(136) : R(121)); }
}
function hud() {
  REGIONS = []; const mini = L.kind === 'mini', locked = held(), F = L.F; ctx.save(); ctx.translate(HUDX(), HUDY());
  const P = L.pick, CW = COUNTER && L.kind !== 'port' && IMG.counter_wide, CP = (COUNTER && L.kind === 'port' && IMG.counter) || CW;
  if (CW) { counterWide(); if (!(G.vault && VNEW)) pickList(P, mini, locked, F); } else if (CP) counterHud(); else if (G.vault && VNEW) {   } else if (P.one) {   
    const { x, y, w, h } = P; plate9(x, y, w, h, true); metalDial(IMG.dial, x + h * 0.52, y + h / 2, h * 0.74, dispDial());
    text(dialName() + (G.deposit ? ' + DEPOSIT' : ''), x + h * 1.0, y + h * 0.24, F.pick, metalOf(dispDial())[1], 'left', '#0a0703', w - h * 1.0 - 8);
    const nl = (G.deposit ? 'X1.5 COST, MORE PADLOCKS' : dialNote()).split(', ');   
    nl.forEach((s, k) => text(s, x + h * 1.0, y + h * (0.54 + k * 0.23), F.note * 0.82, CREAM, 'left', null, w - h * 1.0 - 8));
    if (!locked) region(x, y, w, h, () => { G.picker = true; }, 'reellist');
  } else pickList(P, mini, locked, F);
  const cost = CP ? 1 : noteBar(COST[mode()] || 1);
  if (!CP) { box(L.bal, 'BALANCE', balWord()); box(L.betw, cost > 1 ? 'BET X' + cost : 'BET', betWord(bet() * cost)); box(L.winw, G.vault && VNEW ? 'VAULT TOTAL' : 'WIN', winWord(), true);
  btn('minus', L.minus[0], L.minus[1], L.minus[2], locked ? null : () => { G.betI = Math.max(0, G.betI - 1); });
  btn('plus', L.plus[0], L.plus[1], L.plus[2], locked ? null : () => { G.betI = Math.min(BETS.length - 1, G.betI + 1); });
  const [sx, sy, sr] = L.spin, sk = G.press === 'spin' ? 0.9 : G.busy ? 0.55 : 0;
  coin(IMG.u3_spin, sx, sy, sr, sk);
  text(G.busy ? (G.spinning.some(Boolean) && !J.disabledSlamstop ? 'STOP' : '') : 'SPIN', sx, sy + sr * 1.42 + F.btn * 0.55, F.btn, CREAM);
  region(sx - sr, sy - sr, sr * 2, sr * 2, () => { G.press = 'spin'; setTimeout(() => { if (G.press === 'spin') G.press = null; }, 160); if (G.replay) return; if (!G.busy) playRound(); else stopAll(); }, 'SPIN', true);
  btn('turbo', L.turbo[0], L.turbo[1], L.turbo[2], () => { G.turbo = !G.turbo; keep('sc_turbo', G.turbo ? '1' : '0'); }, G.turbo); btn('auto', L.auto[0], L.auto[1], L.auto[2], autoTap, G.auto); }
  const vph = !!G.replay || (G.vault && VNEW && L.kind === 'port'); if (!vph) btn('info', L.info[0], L.info[1], L.info[2], () => { G.info = !G.info; G.infoPage = 0; }, G.info);
  const lab = (s, b, on) => text(s, b[0], b[1] + b[2] * 1.42 + F.btn * 0.55, F.btn, on ? GOLD : CREAM);
  const I = L.info, sb = L.kind === 'port' ? (L.h - 812 < 90 ? [I[0], I[1] + Math.max(58, Math.min(66, 52 / S)), I[2]]     : [I[0] - Math.max(51, 53 / S), I[1], I[2]]) : L.kind === 'mini' ? [I[0] + 34, I[1], I[2]] : VW / VH < 1.55 ? [I[0] - 64, I[1], I[2]] : [I[0], I[1] + Math.max(74, 53 / S), I[2]];    
  if (G.replay || !vph) btn(SFX.on ? 'sound_on' : 'sound_off', sb[0], sb[1], sb[2], soundTap, false); if (G.replay || !vph) lab('SOUND', sb, false);
  if (!CP) { if (!barred('turbo')) lab('TURBO', L.turbo, G.turbo); if (!barred('auto')) lab('AUTO', L.auto, G.auto); } if (!vph) lab('INFO', L.info, false);
  
  if (G.vault && VNEW) vaultRail(performance.now() / 1000);
  if (G.vault && VNEW && (L.kind === 'port' || COUNTER)) { ctx.restore(); return; }   
  if (G.replay) { ctx.restore(); return; }    
  if (L.kind === 'port') { const PL = plates(), x = PL.dx, w = PL.dw, y = PL.dy, h = PL.dh, on = G.deposit, dpx = Math.max(14, 11.6 / S); plate9(x, y, w, h, true); centre(IMG.box || IMG.padlock, x + 19, y + h / 2, 24); const tx = x + (34 + w - 6) / 2; text('DEPOSIT', tx, y + h * 0.34, dpx, on ? GOLD : CREAM, 'center', '#0a0703', w - 46); text(on ? 'ON  X1.5' : 'OFF  X1.5', tx, y + h * 0.67, dpx, on ? GOLD : CREAM, 'center', '#0a0703', w - 46);
    if (!locked) region(x, y, w, h, () => { G.deposit = held() ? G.deposit : !G.deposit; G.depT = performance.now() / 1000; sfx('padlock', 0.5, G.deposit ? 1.2 : 0.8); }, 'deposit'); }    
  if (barred('bonus')) { ctx.restore(); return; }
  const [bx0, by0, bw0] = L.bonus, bh0 = L.kind === 'port' ? plates().h : L.bonus[3]; ctx.save(); if (G.press === 'bonus') { ctx.translate(bx0 + bw0 / 2, by0 + bh0 / 2); ctx.scale(0.94, 0.94); ctx.translate(-bx0 - bw0 / 2, -by0 - bh0 / 2); }
  plate9(bx0, by0, bw0, bh0); centre(IMG.padlock, bx0 + bh0 * 0.4, by0 + bh0 * 0.5, bh0 * 0.56);
  const btx = bx0 + (bh0 * 0.72 + bw0 - 6) / 2, bpx = F.lab * 1.12;   
  text('BONUS', btx, by0 + bh0 * 0.37, bpx, GOLD, 'center', '#0a0703', bw0 - bh0 * 0.92);
  text('MODES', btx, by0 + bh0 * 0.7, bpx, CREAM, 'center', null, bw0 - bh0 * 0.92); ctx.restore();
  if (!locked && !G.replay) region(bx0, by0, bw0, bh0, () => { G.press = 'bonus'; setTimeout(() => { G.press = null; }, 140); G.auto = false; G.menu = 'list'; }, 'bonus');
  ctx.restore();
}
 
function panels() { if (G.blocked) return blockPanel(); if (G.replay) { if (!G.busy) replayPanel(); return; } if (G.info) return infoPanel(); if (G.vault && VNEW && (L.kind === 'port' || COUNTER)) { if (G.autoP) autoPanel(); return; }
  if (G.menu && !barred('bonus')) menuPanel(); else if (G.picker) pickerPanel(); else if (G.autoP) autoPanel(); }
function pickerPanel() {   
  if (small()) { const P = panel(0.94, 0.97), rows = 3, x0 = P.x + P.w * 0.075, top = P.y + P.h * 0.205, gx = 12 / S, gy = 9 / S, cw = (P.w * 0.85 - gx) / 2, rh = (P.h * 0.665 - gy * 2) / rows;
    text('CHOOSE YOUR REEL. ALL 4 REELS SPIN', L.w / 2, P.y + P.h * 0.155, 27, GOLD, 'center', '#0a0703', P.w * 0.8);
    for (let i = 0; i < 5; i++) { const isDep = i === 4, on = isDep ? G.deposit : G.dial === i, x = x0 + (i % 2) * (cw + gx), y = top + Math.floor(i / 2) * (rh + gy), tx = x + rh * 0.84, tw = cw - rh * 0.84 - 16; plate9(x, y, cw, rh, on); if (isDep) centre(IMG.box || IMG.padlock, x + rh * 0.46, y + rh / 2, rh * 0.56); else metalDial(IMG.dial, x + rh * 0.46, y + rh / 2, rh * 0.6, i);
      text(isDep ? 'DEPOSIT BOX  ' + (G.deposit ? 'ON' : 'OFF') : 'REEL ' + (i + 1) + '  ' + DIALS[i], tx, y + rh * 0.24, 27, isDep ? (on ? GOLD : CREAM) : metalOf(i)[1], 'left', '#0a0703', tw);
      if (isDep) { text('BET X1.5', tx, y + rh * 0.52, 21, CREAM, 'left', '#0a0703', tw); text('MORE PADLOCKS LAND', tx, y + rh * 0.76, 21, CREAM, 'left', '#0a0703', tw); }
      else { text(keyNote(i) + ', UP TO X' + DIAL_TOP[i], tx, y + rh * 0.51, 21, CREAM, 'left', '#0a0703', tw); text(oddsNote(i), tx, y + rh * 0.76, 21, GOLD, 'left', '#0a0703', tw); }
      region(x, y, cw, rh, () => { if (isDep) { G.deposit = held() ? G.deposit : !G.deposit; G.depT = performance.now() / 1000; } else { G.picker = false; pickReel(i); } }, 'pick' + (i + 1)); }
    const x = x0 + cw + gx, y = top + 2 * (rh + gy); plate9(x, y + rh * 0.12, cw, rh * 0.76, true); text('DONE', x + cw / 2, y + rh * 0.5, 30, CREAM, 'center', '#0a0703'); region(x, y, cw, rh, () => { G.picker = false; }, 'done'); return; }
  const port = L.kind === 'port', P = panel(port ? 0.96 : 0.7, port ? 0.7 : 0.9), F = L.F, rows = 5, top = P.y + P.h * (port ? 0.142 : 0.13), rh = (P.h * 0.72) / rows;
  text('CHOOSE YOUR DIAL', L.w / 2, P.y + P.h * (port ? 0.092 : 0.065), F.pick * 1.05, GOLD, 'center', '#0a0703', P.w * 0.9);
  for (let i = 0; i < rows; i++) {
    const isDep = i === 4, on = isDep ? G.deposit : G.dial === i, x = P.x + P.w * 0.04, w = P.w * 0.92, y = top + i * rh, h = rh * 0.86;
    plate9(x, y, w, h, on); centre(isDep ? IMG.padlock : IMG.dial, x + h * 0.55, y + h / 2, h * 0.72);
    text(isDep ? 'DEPOSIT BOX  ' + (G.deposit ? 'ON' : 'OFF') : DIALS[i], x + h * 1.1, y + h * (isDep ? 0.34 : 0.26), F.pick * 1.1, on ? GOLD : CREAM, 'left', '#0a0703', w - h * 1.2);
    text(isDep ? 'COSTS X1.5, MORE PADLOCKS LAND' : keyNote(i) + ', ' + dialUpNote(i), x + h * 1.1, y + h * (isDep ? 0.72 : 0.53), F.note * (isDep ? 1.05 : 0.92), CREAM, 'left', null, w - h * 1.3); if (!isDep) text(oddsNote(i), x + h * 1.1, y + h * 0.76, F.note * 0.92, GOLD, 'left', null, w - h * 1.3);
    region(x, y, w, h, () => { if (isDep) G.deposit = held() ? G.deposit : !G.deposit; else { pickReel(i); G.picker = false; } });
  }
  plate(L.w / 2 - P.w * 0.2, P.y + P.h * 0.87, P.w * 0.4, P.h * 0.1, 'DONE', () => { G.picker = false; }, true);
}

const MENU = [['CRACK_THE_VAULT', 'BANK VAULT', 70, ['OPENS AT ONCE', 'ON THE GOLD DIAL']], ['GOLDEN_DIALS', 'GOLDEN DIALS', 200, ['OPENS THE BANK VAULT', 'GOLD KEYS CAN LAND IN EVERY BOX']]];
function panel9(x, y, w, h) {    
  const im = IMG.u_panel, W = im.width, H = im.height, c = 140, d = Math.min(w, h) * (L.kind === 'port' ? 0.12 : 0.17), k = d / c, dr = (sx, sy, sw, sh, dx, dy, dw, dh) => ctx.drawImage(im, sx, sy, sw, sh, dx, dy, dw + 0.5, dh + 0.5);
  dr(c, c, W - 2 * c, H - 2 * c, x + d, y + d, w - 2 * d, h - 2 * d);
  const TX = [268, 189], TY = [336, 252], nx = Math.max(1, Math.round((w - 2 * d) / (TX[1] * k))), ny = Math.max(1, Math.round((h - 2 * d) / (TY[1] * k))), tw = (w - 2 * d) / nx, th = (h - 2 * d) / ny;
  for (let i = 0; i < nx; i++) { dr(TX[0], 0, TX[1], c, x + d + i * tw, y, tw, d); dr(TX[0], H - c, TX[1], c, x + d + i * tw, y + h - d, tw, d); }
  for (let j = 0; j < ny; j++) { dr(0, TY[0], c, TY[1], x, y + d + j * th, d, th); dr(W - c, TY[0], c, TY[1], x + w - d, y + d + j * th, d, th); }
  dr(0, 0, c, c, x, y, d, d); dr(W - c, 0, c, c, x + w - d, y, d, d); dr(0, H - c, c, c, x, y + h - d, d, d); dr(W - c, H - c, c, c, x + w - d, y + h - d, d, d);
}
function panel(wf, hf) {
  ctx.fillStyle = 'rgba(12,24,16,0.72)'; ctx.fillRect(0, 0, L.w, L.h); const w = L.w * wf, h = L.h * hf, x = (L.w - w) / 2, y = (L.h - h) / 2;
  if (IMG.u_panel) panel9(x, y, w, h); else { ctx.fillStyle = '#0f4a2e'; rrect(x, y, w, h, 14); ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = '#d89a1c'; ctx.stroke(); } region(0, 0, L.w, L.h, () => {}); return { x, y, w, h };
}
function plate(x, y, w, h, label, fn, gold, id = label) {   
  ctx.save(); if (G.press === id) { ctx.translate(x + w / 2, y + h / 2); ctx.scale(0.93, 0.93); ctx.translate(-x - w / 2, -y - h / 2); }
  plate9(x, y, w, h, gold); text(label, x + w / 2, y + h * 0.52, Math.min(h * 0.42, L.F.pick * 1.1), gold ? GOLD : CREAM, 'center', '#0a0703', w * 0.86); ctx.restore();
  region(x, y, w, h, () => { G.press = id; setTimeout(() => { G.press = null; }, 140); fn(); }, id);
}
 
function closeTab(P, fn) { const port = L.kind === 'port', w = P.w * (port ? 0.21 : 0.13), h = Math.max(P.h * (port ? 0 : 0.08), port ? 34 : L.F.lab * 1.9), x = P.x + P.w * (port ? 0.875 : 0.905) - w, y = P.y + (port ? P.w * 0.1 : P.h * 0.125); ctx.save(); if (G.press === 'CLOSE') ctx.translate(0, 2); plate9(x, y, w, h); text('CLOSE', x + w / 2, y + h * 0.54, Math.min(h * 0.42, L.F.pick), CREAM, 'center', '#0a0703', w * 0.76); ctx.restore(); const t = 44.6 / S, rw = Math.max(w, t), rh = Math.max(h, t); region(x + w / 2 - rw / 2, y + h / 2 - rh / 2, rw, rh, () => { G.press = 'CLOSE'; setTimeout(() => { G.press = null; }, 140); fn(); }, 'CLOSE'); }
function menuPanel() {
  const port = L.kind === 'port', mini = L.kind === 'mini', P = panel(port ? 0.96 : 0.8, port ? 0.66 : 0.86), px = L.F.lab;
  if (G.menu === 'list') {
    text('BONUS MODES', port ? P.x + P.w * 0.38 : L.w / 2, P.y + P.h * (port ? 0.112 : 0.165), px * (port ? 1.5 : 1.4));
    MENU.forEach(([key, name, cost, notes], i) => {
      const rx = P.x + P.w * (port ? 0.085 : 0.075), rw = P.w * (port ? 0.83 : 0.85), ry = P.y + P.h * (port ? 0.225 + i * 0.365 : 0.265 + i * 0.34), rh = P.h * (port ? 0.315 : 0.29), pic = i ? IMG.key : IMG.padlock, F0 = IMG.u_window_long, fw = rw * (port ? 0.3 : 0.17), fh = fw * 48 / 146;
      if (F0) ctx.drawImage(F0, 276, 3, 146, 48, rx + rw / 2 - fw / 2, ry - fh * 0.84, fw, fh); plate9(rx, ry, rw, rh);    
      const note = port ? (notes[1].length > 20 ? notes[1].replace(' LAND', '|LAND').split('|') : [notes[1]]) : [mini ? notes[1].replace('GOLD KEYS CAN LAND IN EVERY BOX', 'KEYS CAN LAND ANYWHERE') : notes[1]], cx = rx + rw * (port ? 0.64 : mini ? 0.405 : 0.4), cw = rw * (port ? 0.6 : mini ? 0.48 : 0.4), press = G.press === 'mode:' + key ? 2 : 0;
      if (port) { centre(pic, rx + rw * 0.18, ry + rh * 0.36, Math.min(rw * 0.25, rh * 0.54)); text(name, cx, ry + rh * 0.2, px * 1.35, '#ffd75a', 'center', undefined, cw); note.forEach((s, q) => text(s, cx, ry + rh * (note.length > 1 ? 0.37 + q * 0.125 : 0.42), px, '#fff3c4', 'center', null, cw)); text('X' + cost + ' BET', rx + rw * 0.18, ry + rh * 0.77, px, '#fff3c4', 'center', null, rw * 0.25);
        plate9(rx + rw * 0.35, ry + rh * 0.61 + press, rw * 0.58, rh * 0.29, true); text('BUY ' + money(bet() * cost), rx + rw * 0.64, ry + rh * 0.765 + press, px * 1.25, '#ffd75a', 'center', '#0a0703', rw * 0.49); }
      else { centre(pic, rx + rw * 0.1, ry + rh * 0.5, rh * 0.66); text(name, cx, ry + rh * 0.24, px * 1.3, '#ffd75a', 'center', undefined, cw); text(note[0], cx, ry + rh * 0.51, px, '#fff3c4', 'center', null, cw); text('X' + cost + ' BET', cx, ry + rh * 0.76, px, '#fff3c4', 'center', null, cw);
        plate9(rx + rw * 0.65, ry + rh * 0.24 + press, rw * 0.31, rh * 0.52, true); text('BUY ' + money(bet() * cost), rx + rw * 0.805, ry + rh * 0.515 + press, px * 1.25, '#ffd75a', 'center', '#0a0703', rw * 0.26); }
      region(rx, ry, rw, rh, () => { G.menu = { key, name, cost }; }, 'mode:' + key);
    });
    closeTab(P, () => { G.menu = null; });
  } else {
    const m = G.menu, total = bet() * m.cost, short = G.balance < total;
    if (!m.t) m.t = performance.now() / 1000; const ic = m.key === 'GOLDEN_DIALS' ? IMG.key : IMG.padlock, ih = P.h * (port ? 0.24 : 0.22), y0 = P.y + P.h * (port ? 0.21 : 0.255);    
    if (ic) centre(ic, L.w / 2, y0, Math.min(ih * ic.width / ic.height, P.w * 0.3));
    text(m.name, L.w / 2, P.y + P.h * 0.425, px * 1.25, CREAM, 'center', undefined, P.w * 0.8);
    text(short ? 'NOT ENOUGH BALANCE' : 'OPEN THE VAULT FOR', L.w / 2, P.y + P.h * 0.515, px, short ? '#ff9a8a' : '#fff3c4', 'center', null, P.w * 0.8);
    text(money(total) + (short ? '' : '?'), L.w / 2, P.y + P.h * 0.61, px * 2, '#ffd75a', 'center', undefined, P.w * 0.8); (port ? [`X${m.cost} YOUR BET OF ${money(bet())}`, 'RTP 96.50%   MAX WIN 25,000X'] : [`X${m.cost} YOUR BET OF ${L.kind === 'mini' ? trimmed(bet()) : money(bet())}   RTP 96.50%   MAX WIN 25,000X`]).forEach((q, k) => text(q, L.w / 2, P.y + P.h * ((port ? 0.685 : 0.695) + k * 0.042), px * (port ? 0.95 : 0.85), '#fff3c4', 'center', null, P.w * 0.76));
    const fresh = () => performance.now() / 1000 - m.t < 0.45;    
    if (!short) plate(P.x + P.w * (port ? 0.1 : 0.12), P.y + P.h * (port ? 0.77 : 0.745), P.w * (port ? 0.38 : 0.36), P.h * (port ? 0.14 : 0.12), 'YES', () => { if (G.busy || fresh()) return; G.buy = m.key; G.menu = null; playRound(); }, true);
    plate(short ? L.w / 2 - P.w * 0.19 : P.x + P.w * 0.52, P.y + P.h * (port ? 0.77 : 0.745), P.w * (port ? 0.38 : 0.36), P.h * (port ? 0.14 : 0.12), 'NO', () => { if (fresh()) return; G.menu = 'list'; });
  }
}

const autoWord = () => barred('auto') ? '' : 'AUTO' + (G.auto && G.autoN < 1000 ? ' ' + G.autoN : '');
 
const SHOWN = {}, noteBar = (cost) => { SHOWN.amount = Math.round(bet() * API); SHOWN.mode = mode(); SHOWN.cost = cost; return cost; };
const asShown = () => { const q = request(); return SHOWN.amount === q.amount && SHOWN.mode === q.mode && SHOWN.cost === (COST[q.mode] || 1); };
 
const request = () => ({ amount: Math.round(bet() * API), mode: mode() }), priceOf = (q) => q.amount * (COST[q.mode] || 1) / API;
function autoTap() { if (G.auto) { G.auto = false; return; } if (!G.replay && !G.blocked && !G.buy && !G.resume && !G.old) G.autoP = true; }
function autoOff() { G.auto = false; note('AUTO STOPPED. A ROUND NOW COSTS ' + money(priceOf(request()))); }
function autoPanel() {
  const port = L.kind === 'port', P = panel(port ? 0.96 : 0.6, port ? 0.5 : 0.8), px = L.F.lab, each = priceOf(request());
  text('AUTO PLAY', L.w / 2, P.y + P.h * (port ? 0.17 : 0.18), px * (port ? 1.6 : 1.3)); text('HOW MANY ROUNDS?', L.w / 2, P.y + P.h * 0.275, px * 0.95, CREAM, 'center', null, P.w * 0.76); text('EACH ROUND COSTS ' + money(each), L.w / 2, P.y + P.h * 0.35, px * 0.95, CREAM, 'center', null, P.w * 0.76);
  const small = L.kind === 'mini'; [10, 25, 50, 100].forEach((n, i) => { const x = P.x + P.w * (0.13 + (i % 2) * 0.38), y = P.y + P.h * (0.405 + (i >> 1) * 0.155), w = P.w * 0.36, h = P.h * 0.145, mv = each * n, most = small ? 'MAX ' + trimmed(mv) : money(mv) + ' AT MOST';
    plate(x, y, w, h, '', () => { G.autoP = false; G.autoN = n; G.autoCost = each; G.auto = true; if (!G.busy) playRound(); }, true, String(n)); text(String(n), x + w / 2, y + h * 0.33, Math.min(h * 0.4, px * (small ? 1 : 1.15)), GOLD, 'center', '#0a0703', w * 0.8); text(most, x + w / 2, y + h * 0.7, Math.min(h * 0.32, px * (small ? 0.8 : 0.85)), CREAM, 'center', '#0a0703', w * (small ? 0.9 : 0.82)); });
  plate(L.w / 2 - P.w * 0.2, P.y + P.h * 0.73, P.w * 0.4, P.h * 0.12, 'CANCEL', () => { G.autoP = false; });
}

function block(s) { G.dead = true; G.auto = false; G.blocked = s; G.note = null; G.info = false; G.menu = null; G.picker = false; G.autoP = false; }
function blockPanel() {
  const port = L.kind === 'port', P = panel(port ? 0.92 : 0.6, port ? 0.36 : 0.62), px = L.F.lab, A = G.blocked.split('|');
  A.forEach((s, i) => text(s, L.w / 2, P.y + P.h * (0.27 + i * 0.16), px * (i ? 1 : 1.35), i ? CREAM : GOLD, 'center', '#0a0703', P.w * 0.76));
  plate(L.w / 2 - P.w * 0.22, P.y + P.h * 0.64, P.w * 0.44, P.h * 0.2, 'RELOAD', () => location.reload(), true);
}
 
function replayBar(o) { const c = COST[G.replay.mode] || 1; ctx.save(); ctx.filter = 'brightness(0.55) saturate(0.6)'; coin(IMG.u3_spin, ...o.spin, 0); ctx.restore(); for (const d of o.dim) dimBtn(...d);
  const [bx, ly, lz, vy, vz, lw, vw] = o.bet; text(c > 1 ? 'COST X' + c : 'COST', bx, ly, lz, CREAM, 'center', '#0a0703', lw); text(money(G.replay.bet * c), bx, vy, vz, GOLD, 'center', '#0a0703', vw); const [wx, wy, ww, wh, wz] = o.word; plate9(wx - ww / 2, wy - wh / 2, ww, wh, true); text('REPLAY', wx, wy + wh * 0.02, wz, CREAM, 'center', '#0a0703', ww * 0.76); for (const [x, s] of o.small) text(s, x, o.sy, o.sz, '#9c8c6a', 'center', '#0a0703'); }
function replayPanel() {   
  const R = G.replay, port = L.kind === 'port', mini = L.kind === 'mini', P = panel(port ? 0.96 : 0.66, port ? 0.66 : 0.9), px = L.F.lab;
  const xi = port ? 0.115 : 0.13; text('BET REPLAY', L.w / 2, P.y + P.h * (port ? 0.115 : 0.165), px * (port ? 1.5 : 1.3));
  const cost = COST[R.mode] || 1, rows = [['MODE', R.mode === 'CRACK_THE_VAULT' ? 'BANK VAULT' : R.mode.replace(/_/g, ' ')], ['BASE BET', money(R.bet)], ['COST MULTIPLIER', 'X' + cost], ['TOTAL BET COST', money(R.bet * cost)],
    ['PAYOUT MULTIPLIER', R.x == null ? '-' : 'X' + R.x], ['TOTAL WIN', R.x == null ? '-' : money(R.x * R.bet)]];
  rows.forEach(([a, b], i) => { const y = P.y + P.h * (port ? 0.205 + i * 0.09 : 0.265 + i * 0.075), f = port ? px * 0.95 : px * 0.9; text(a, P.x + P.w * xi, y, f, '#fff3c4', 'left', null, P.w * 0.4); text(b, P.x + P.w * (1 - xi), y, f, '#ffd75a', 'right', undefined, P.w * 0.34); });
  const nt = ['THIS IS A REPLAY OF A PREVIOUS ROUND.', 'NO BETS WILL BE PLACED.']; (port ? nt : [nt.join(' ')]).forEach((q, i) => text(q, L.w / 2, P.y + P.h * ((port ? 0.745 : 0.722) + i * 0.035), px * (port ? 0.8 : 0.72), '#fff3c4', 'center', null, P.w * (port ? 0.77 : 0.74)));
  plate(L.w / 2 - P.w * (port ? 0.27 : 0.22), P.y + P.h * (port ? 0.815 : 0.765), P.w * (port ? 0.54 : 0.44), P.h * (port ? 0.11 : 0.115), R.done ? 'PLAY AGAIN' : 'START REPLAY', () => { R.done = false; playRound(); }, true);
}
const INFO = [
  ['MODES', ['MODE', 'COST', 'RTP', 'MAX WIN'], ['ANY REEL', 'X1', '96.50%', '25,000X'], ['DEPOSIT BOX', 'X1.5', '96.50%', '25,000X'], ['BANK VAULT', 'X70', '96.50%', '25,000X'], ['GOLDEN DIALS', 'X200', '96.50%', '25,000X'], 'EVERY MODE PAYS BACK 96.50% OVER TIME.', 'THE ODDS ON THE NEXT TWO PAGES ARE AVERAGES PER SPIN: HOW OFTEN THE BANK VAULT OPENS, AND HOW OFTEN A SPIN WINS 100 TIMES THE BET OR MORE. EVERY SPIN IS INDEPENDENT. EVERY REEL PAYS BACK 96.50%.', 'BONUS MODES ASK YOU TO CONFIRM FIRST.'],
  ['ODDS OF EACH REEL', ['REEL', 'KEY', 'BANK VAULT', '100X OR MORE'], ...DIALS.map((d, i) => [d, KEY_IN10[i] + ' IN 10', '1 IN ' + whole(ODDS.vault[i]), '1 IN ' + whole(ODDS.big[i])]), 'AVERAGES OVER MANY SPINS. EVERY SPIN IS INDEPENDENT. EVERY REEL PAYS BACK 96.50%.'],
  ['ODDS WITH DEPOSIT BOX', ['REEL', 'KEY', 'BANK VAULT', '100X OR MORE'], ...DIALS.map((d, i) => [d, KEY_IN10[i] + ' IN 10', '1 IN ' + whole(ODDS.vaultDep[i]), '1 IN ' + whole(ODDS.bigDep[i])]), 'AVERAGES OVER MANY SPINS. EVERY SPIN IS INDEPENDENT. EVERY REEL PAYS BACK 96.50%.'],
  ['PAYS', ['PIECE', '3 IN A ROW', '4 IN A ROW', ''], ['RUBY', 'X0.1', 'X0.2', ''], ['EMERALD', 'X0.1', 'X0.2', ''], ['PEARLS', 'X0.1', 'X0.2', ''], ['WATCH', 'X0.1', 'X0.3', ''], ['GOLD BAR', 'X0.1', 'X0.4', ''], 'PAYS ARE YOUR BET TIMES THE TABLE, YOUR REEL\'S DIAL AND THE TUMBLER.', 'GOLD KEYS STAND IN FOR ANY PIECE. A LINE OF KEYS ALONE PAYS AS GOLD BARS.', 'EACH SPIN SETS THE DIAL. BRASS: X1 OR X2. SILVER: X1, X2 OR X3. GOLD: X1, X2, X3 OR X5. DIAMOND: X1, X2, X3, X5 OR X10.', 'THE OPEN BOXES SHOW WHAT YOU WON. THEY ARE FOR SHOW AND CHANGE NOTHING.'],
  ['HOW TO PLAY', 'PICK A REEL, THEN PRESS SPIN. EACH REEL IS ITS OWN MODE.', 'EVERY REEL PAYS BACK 96.50%: THE PICK CHANGES HOW THE GAME PLAYS, NOT WHAT IT GIVES BACK.', 'GOLD KEYS LAND ONLY IN YOUR REEL AND STAND IN FOR ANY PIECE. THE BANK VAULT HAS ITS OWN PAGE.', 'YOUR REEL\'S DIAL MULTIPLIES EVERY LINE THROUGH YOUR REEL.', '10 LINES: 4 ROWS, 4 COLUMNS AND BOTH DIAGONALS. 3 OR 4 OF THE SAME PIECE IN A ROW, ANYWHERE ON A LINE, PAY.', 'A 3 THAT GROWS INTO A 4 PAYS ONLY THE DIFFERENCE.', 'PAYING LINES LOCK, THE REST RESPIN WHILE NEW LINES COME IN.', 'THE TUMBLER MULTIPLIES RESPIN LINES: X2 FROM THE 2ND RESPIN, X3 FROM THE 4TH, X4 FROM THE 6TH.', '3 PADLOCKS OPEN THE BANK VAULT.', 'THE RESULT IS SET WHEN YOU BET. TAPPING ONLY STOPS A COLUMN SOONER.', 'MAX WIN 25,000X.'],
  ['THE BANK VAULT', '36 DEPOSIT BOXES AND 5 SPINS. A PADLOCK ADDS 2 SPINS, UP TO 15 IN ALL.', 'EACH SPIN FILLS THE BOXES WITH PIECES. 3 OR MORE OF THE SAME FROM THE START OF A LINE CRACK THE BOXES UNDER THEM: ROWS AND DIAGONALS FROM THE LEFT, COLUMNS FROM THE TOP.', 'A BOX HOLDS X1, X2, X3, X5, X10, X25, X50, X100, X250 OR X500 YOUR BET. IT PAYS ONCE, TIMES THE DIAL.', 'IN THE BANK VAULT GOLD KEYS LAND ONLY IN THE FIRST COLUMN. IN GOLDEN DIALS THEY CAN LAND IN EVERY COLUMN.', 'BONUS MODES. BANK VAULT, X70 THE BET: STRAIGHT INTO THE VAULT. GOLDEN DIALS, X200 THE BET: STRAIGHT IN, AND GOLD KEYS CAN LAND IN EVERY COLUMN. BOTH USE THE GOLD DIAL: X1, X2, X3 OR X5, AND ALWAYS CRACK AT LEAST ONE BOX.'],
  ['CONTROLS', 'SPIN PLAYS ONE ROUND. PRESS IT AGAIN, TAP THE SAFE OR USE THE SPACE BAR TO STOP THE REELS SOONER.', 'TAP A REEL OR ITS NAME TO CHOOSE YOUR REEL.', 'MINUS AND PLUS CHANGE YOUR BET.', 'TURBO PLAYS FASTER. AUTO ASKS HOW MANY ROUNDS; PRESS IT AGAIN TO STOP.', 'DEPOSIT BOX: MORE PADLOCKS LAND, EACH ROUND COSTS X1.5.', 'BONUS MODES OPEN THE BANK VAULT AT ONCE, AFTER YOU CONFIRM.', 'INFO OPENS THESE PAGES. MUSIC AND ALL SOUND SWITCH ON AND OFF BELOW.'],
  ['GENERAL', 'MALFUNCTION VOIDS ALL WINS AND PLAYS.', 'A CONSISTENT INTERNET CONNECTION IS REQUIRED.', 'IN THE EVENT OF A DISCONNECTION, RELOAD THE GAME TO FINISH ANY UNCOMPLETED ROUNDS.', 'THE EXPECTED RETURN IS CALCULATED OVER MANY PLAYS.', 'THE GAME DISPLAY IS NOT REPRESENTATIVE OF ANY PHYSICAL DEVICE AND IS FOR ILLUSTRATIVE PURPOSES ONLY.', 'WINNINGS ARE SETTLED ACCORDING TO THE AMOUNT RECEIVED FROM THE REMOTE GAME SERVER AND NOT FROM EVENTS WITHIN THE WEB BROWSER.', 'TM AND © 2026 ENGINE.'],
];
 
function rules() { const no = ['disabledTurbo', 'disabledAutoplay', 'disabledBuyFeature', 'disabledSlamstop', 'disabledSpacebar'].map((k) => (J[k] ? 1 : 0)).join(''); if (rules.k === no) return rules.v; rules.k = no; const [T, A, B, S1, K] = [...no].map(Number); if (!+no) return (rules.v = INFO);
  return (rules.v = INFO.map((pg) => pg.filter((s) => !(B && (Array.isArray(s) ? /^(BANK VAULT|GOLDEN DIALS)$/.test(s[0]) : /^BONUS MODES/.test(s)))).map((s) => { if (Array.isArray(s)) return s;
    if (/^SPIN PLAYS ONE ROUND/.test(s)) return 'SPIN PLAYS ONE ROUND.' + (S1 ? '' : K ? ' PRESS IT AGAIN OR TAP THE SAFE TO STOP THE REELS SOONER.' : ' PRESS IT AGAIN, TAP THE SAFE OR USE THE SPACE BAR TO STOP THE REELS SOONER.');
    if (/^TURBO PLAYS FASTER/.test(s)) return [T ? '' : 'TURBO PLAYS FASTER.', A ? '' : 'AUTO ASKS HOW MANY ROUNDS; PRESS IT AGAIN TO STOP.'].filter(Boolean).join(' ');
    if (S1 && /^THE RESULT IS SET/.test(s)) return 'THE RESULT IS SET WHEN YOU BET.'; if (B && /^IN THE BANK VAULT GOLD KEYS/.test(s)) return 'IN THE BANK VAULT GOLD KEYS LAND ONLY IN THE FIRST COLUMN.'; return s; }).filter(Boolean))); }
 
function infoSplit(w, h) { const f = 8.1 / S, INFO = rules(), key = [w, h, S, say('BET'), rules.k].join(); if (infoSplit.k === key) return infoSplit.v; const room = h * 0.74, out = []; ctx.save(); ctx.font = FONT(f);
  const tall = (q) => { if (Array.isArray(q)) return f * 1.9; let n = 1, cur = ''; for (const wd of say(q).split(' ')) { const tr = cur ? cur + ' ' + wd : wd; if (ctx.measureText(tr).width > w * 0.96 && cur) { n++; cur = wd; } else cur = tr; } return f * (0.4 + 1.3 * n); };
  for (const pg of INFO) { const cols = Array.isArray(pg[1]) ? pg[1] : null; let cur = [pg[0]], y = f * 2.2, body = 0; if (cols) { cur.push(cols); y += f * 1.9; } for (const q of pg.slice(cols ? 2 : 1)) { const t = tall(q); if (body && y + t > room) { out.push(cur); cur = [pg[0]]; y = f * 2.2; body = 0; if (cols && Array.isArray(q)) { cur.push(cols); y += f * 1.9; } } cur.push(q); y += t; body++; } const was = out[out.length - 1]; if (body === 1 && !cols && was && was[0] === cur[0] && was.length > 3) cur.splice(1, 0, was.pop());     out.push(cur); }
  ctx.restore(); infoSplit.k = key; return (infoSplit.v = out); }
function infoPanel() {
  const PT = L.kind === 'port', MN = L.kind === 'mini', P = panel(PT || MN ? 0.96 : 0.84, MN ? 0.97 : 0.86), fr = Math.min(P.w, P.h) * (PT ? 0.085 : MN ? 0.1 : 0.12) + (PT ? 14 : 0), x = P.x + fr, y = P.y + fr * 0.8, w = P.w - 2 * fr, h = P.h - 1.6 * fr, INF = MN ? infoSplit(w, h) : rules(), page = INF[G.infoPage = Math.min(G.infoPage, INF.length - 1)].filter((s) => !PT || !String(s).startsWith('THE OPEN BOXES'));       
  const px = L.kind === 'mini' ? 8.1 / S : L.kind === 'port' ? 15 : 16, gap = L.kind === 'port' ? Math.min(0.105, px * 4.4 / (L.h * 0.86)) : 0.105;   
  const COLS = L.kind === 'port' ? (String(page[0]).startsWith('ODDS') ? [[0, 'left'], [0.31, 'center'], [0.555, 'center'], [1, 'right']] : [[0, 'left'], [0.5, 'center'], [0.7, 'center'], [1, 'right']]) : String(page[0]).startsWith('ODDS') ? [[0.08, 'left'], [0.38, 'center'], [0.62, 'center'], [0.92, 'right']] : [[0.08, 'left'], [0.56, 'center'], [0.71, 'center'], [0.9, 'right']];   
  {  
    const wrap = (str, f) => { ctx.save(); ctx.font = FONT(f); const out = []; let cur = ''; for (const wd of str.split(' ')) { const tr = cur ? cur + ' ' + wd : wd; if (ctx.measureText(tr).width > w * 0.96 && cur) { out.push(cur); cur = wd; } else cur = tr; } out.push(cur); ctx.restore(); return out; };
    const lay = (f) => { let yy = y + h * 0.06; const ops = []; page.forEach((s, i) => { if (Array.isArray(s)) { yy += f * (MN ? 0.95 : 1.2); ops.push([s, i, yy, f]); yy += f * (MN ? 0.95 : 1.4); } else if (i === 0) { yy += f * (MN ? 1.1 : 1.6); ops.push([s, i, yy, f * (MN ? 1.4 : 1.6)]); yy += f * (MN ? 1.1 : 1.3); } else { const ls = wrap(s, f); yy += f * (MN ? 0.4 : 0.55); for (const ln of ls) { yy += f * 0.6; ops.push([ln, i, yy, f]); yy += f * 0.7; } } }); return [yy, ops]; };
    let f = px, [end, ops] = lay(f); while (end > y + h * 0.8 && f > px * 0.6) { f *= 0.94; [end, ops] = lay(f); }
    if (PT && !(page.find((q) => Array.isArray(q)) || [])[3]) { COLS[1] = [0.6, 'center']; COLS[2] = [0.87, 'center']; }    
    for (const [s, i, yy, ff] of ops) Array.isArray(s) ? s.forEach((c, k) => text(c, x + w * COLS[k][0], yy, PT ? ff * 0.88 : ff, i === 1 ? '#ffd75a' : '#fff3c4', COLS[k][1], null, k === 0 ? w * 0.5 : w * (String(page[0]).startsWith('ODDS') ? 0.29 : 0.2))) : text(s, x + w / 2, yy, ff, i === 0 || (G.infoPage === 0 && i === 1) ? '#ffd75a' : '#fff3c4', 'center', i === 0 ? '#2a1708' : null, w); }
  const last = G.infoPage >= INF.length - 1; text(`${G.infoPage + 1} OF ${INF.length}   TAP FOR ${last ? 'CLOSE' : 'NEXT'}`, x + w / 2, y + h * (PT ? 0.95 : 0.895), px * 0.85, '#d7c9a4', 'center', null);
  region(0, 0, L.w, L.h, () => { if (last) { G.info = false; G.infoPage = 0; } else G.infoPage++; }); closeTab(P, () => { G.info = false; G.infoPage = 0; });
  { const bw = w * (L.kind === 'port' ? 0.38 : MN ? 0.235 : 0.2), bh = L.kind === 'port' ? 44 : px * (MN ? 2.1 : 2.4), by = y + h * 0.88 - bh / 2;   
    const tog = (bx, label, on, fn) => { plate9(bx, by, bw, bh, on); text(label + (on ? ' ON' : ' OFF'), bx + bw / 2, by + bh * 0.58, px * 0.9, on ? '#ffd75a' : '#9c8c6a', 'center', '#0a0703', bw * 0.86); region(bx, by, bw, bh, fn); };
    tog(x + w * (MN ? 0.065 : 0.04), 'MUSIC', SFX.music, () => { SFX.music = !SFX.music; keep('sc_music', SFX.music ? '1' : '0'); if (SFX.lg_music) SFX.lg_music.gain.setTargetAtTime(SFX.music ? 0.4 : 0, SFX.ctx.currentTime, 0.1); else if (SFX.music) sfxLoop('music', 0.4); });
    tog(x + w * (L.kind === 'port' ? 0.58 : MN ? 0.7 : 0.76), 'ALL SOUND', SFX.on, soundTap); }
}
const CAM = { x: 0, y: 0, z: 1, tz: 1, mx: 0, my: 0 };

const RIG = { dk: 1.12, dkv: 0, bo: 0.42, bv: 0, wa: 0, wv: 0, dial: 0, dialT: 0, dialV: 0, dy: 0, dv: 0, ds: 0, dsv: 0, };
const spring = (x, v, target, k, damp, dt) => { const a = (target - x) * k - v * damp; v += a * dt; return [x + v * dt, v]; };

const SFX = { ctx: null, buf: {}, on: qs.get('sound') !== '0' && kept('sc_sound') !== '0', log: [], names: ['dial', 'padlock', 'drill', 'gem', 'door', 'thud', 'room', 'music'], music: qs.get('music') !== '0' && kept('sc_music') !== '0' };
if (SFX.on) { SFX.log.push([Date.now() / 1000, 'room', 0.55, 1, 1]); if (SFX.music) SFX.log.push([Date.now() / 1000, 'music', 0.4, 1, 1]); }   
 
const AC_ = window.AudioContext || window.webkitAudioContext, LIVE = new Set(); let left = false; const away = () => left || document.hidden;
function sfxOpen() { try { const c = SFX.ctx = new AC_(); SFX.master = c.createGain(); SFX.master.gain.value = 0.8; SFX.master.connect(c.destination); } catch (e) { SFX.ctx = SFX.master = null; return; }
  if (SFX.asked) return; SFX.asked = true; const get = (n, tries) => fetch('./sfx/' + n + '.mp3').then((r) => r.arrayBuffer()).then((b) => SFX.ctx.decodeAudioData(b)).then((d) => { SFX.buf[n] = d; beds(); }).catch(() => { if (tries) setTimeout(() => get(n, tries - 1), 1500); });    
  for (const n of SFX.names) get(n, 2); }
function beds(at = {}) { sfxLoop('room', 0.55, at.room); if (SFX.music) sfxLoop('music', 0.4, at.music); }
function sfxShut() { const o = SFX.ctx, at = {}; for (const n of ['room', 'music']) { if (SFX['l_' + n]) at[n] = Math.max(0, o.currentTime - SFX['t_' + n]); SFX['l_' + n] = SFX['lg_' + n] = null; } for (const q of LIVE) try { q.stop(); } catch (e) {   } LIVE.clear(); SFX.ctx = SFX.master = null; try { o.close().catch(() => {}); } catch (e) {   } return at; }
function soundTouch(done, finger) { if (!SFX.on || !AC_ || document.hidden) return; left = false; if (finger && !done) return; let at;
  if (done && SFX.ctx && (SFX.bad > 1 || (finger && SFX.wasAway))) { at = sfxShut(); SFX.bad = 0; } if (done) SFX.wasAway = false;
  if (!SFX.ctx) sfxOpen(); const c = SFX.ctx; if (!c) return; if (done && SFX.bad === 1 && c.state === 'running') { c.suspend().then(() => c.resume()).catch(() => {}); c.resume().catch(() => {}); } else if (c.state !== 'running') c.resume().catch(() => {}); beds(at);
  if (done && !SFX.look) { const t0 = c.currentTime; SFX.look = setTimeout(() => { SFX.look = 0; if (c !== SFX.ctx || away() || !SFX.on) return; SFX.bad = c.state === 'running' && c.currentTime > t0 ? 0 : (SFX.bad || 0) + 1; }, 400); } }
 
function sfxAwake() { const c = SFX.ctx; if (away()) { SFX.wasAway = true; if (c && c.state === 'running') c.suspend().catch(() => {}); } else if (c && SFX.on && c.state !== 'running') c.resume().catch(() => {}); }
document.addEventListener('visibilitychange', sfxAwake); addEventListener('pagehide', () => { left = true; sfxAwake(); }); addEventListener('pageshow', () => { left = false; sfxAwake(); });
for (const k of ['pointerdown', 'pointerup', 'touchend']) addEventListener(k, (e) => { const finger = k === 'touchend' || e.pointerType === 'touch'; soundTouch(finger ? k === 'touchend' : k !== 'pointerdown', finger); }, { capture: true, passive: true });
function sfxLoop(name, vol, from = 0) {    
  if (!SFX.on || SFX['l_' + name]) return; const b = SFX.buf[name]; if (!SFX.ctx || !b) return;
  const src = SFX.ctx.createBufferSource(), g = SFX.ctx.createGain(); src.buffer = b; src.loop = true; g.gain.value = vol; src.connect(g).connect(SFX.master); from %= b.duration; src.start(0, from); SFX['t_' + name] = SFX.ctx.currentTime - from; SFX['l_' + name] = src; SFX['lg_' + name] = g;
}
function sfx(name, vol = 1, rate = 1) {
  if (!SFX.on || away()) return; SFX.log.push([Date.now() / 1000, name, vol, rate]); if (SFX.log.length > 4000) SFX.log.shift();
  const b = SFX.buf[name]; if (!SFX.ctx || !SFX.master || !b || SFX.ctx.state !== 'running') return;    
  const src = SFX.ctx.createBufferSource(), g = SFX.ctx.createGain(); src.buffer = b; src.playbackRate.value = rate; g.gain.value = vol; src.connect(g).connect(SFX.master); LIVE.add(src); src.onended = () => LIVE.delete(src); src.start(); return { src, g };
}
const IDLE = { di: [0, 0, 0, 0], da: [0, 0, 0, 0], next: 0 };    
const QUIET = () => (__rac.on() ? [2, 3] : [1, 2, 3, 7]);    
setInterval(() => { const now = performance.now(); if (G.busy || G.menu || G.info || G.picker || G.vault || !RIGON || now < IDLE.next || now / 1000 - (G.endT || 0) < 4) return; IDLE.next = now + (__rac.on() ? 9000 : 6000) + Math.random() * 3000;    
  if (!IDLE.bag || !IDLE.bag.length) { const bag = QUIET(); for (let k = bag.length - 1; k > 0; k--) { const j = Math.floor(Math.random() * (k + 1)); [bag[k], bag[j]] = [bag[j], bag[k]]; } if (bag[0] === IDLE.last) bag.push(bag.shift()); IDLE.bag = bag; }
  IDLE.last = IDLE.bag.shift(); safeAct(IDLE.last, 0.45); }, 400);
function safeAct(kind, amp) {    
  const now = performance.now() / 1000, g = grid(), v = 0.35 + 0.65 * amp;
  if (kind === 1) { RIG.seq = { t: now, amp: 1 }; for (let q = 0; q < 4; q++) setTimeout(() => sfx('padlock', 0.45 * v, 0.7 + q * 0.06), q * 110 + 60); setTimeout(() => sfx('door', 0.4 * v, 1.2), 620); }   
  else if (kind === 2) { const d = Math.random() < 0.5 ? 1 : -1; lampKick(1.5 * d * v); G.sweepT = now + 0.1; G.sweepD = d; sfx('padlock', 0.35 * v, 0.6); }   
  else if (kind === 3) { G.lockSw = { i: Math.floor(Math.random() * 3), t: now, a: 0.5 * v }; sfx('padlock', 0.45 * v, 1.2); setTimeout(() => sfx('padlock', 0.3 * v, 1.35), 260); setTimeout(() => sfx('padlock', 0.18 * v, 1.45), 520); }   
  else if (kind === 4) { sfx('thud', 0.35 * v, 0.7); }   
  else if (kind === 6) { G.breath = { t: now, a: v }; sfx('door', 0.4 * v, 0.55); setTimeout(() => sfx('thud', 0.35 * v, 0.6), 620); }   
  else if (kind === 7 && IMG.coin_turn) { const dir = Math.random() < 0.5 ? 1 : -1, fl = g.y + g.h + L.cell * 0.62; G.parts.push({ fx: 'coin', face: 1, spark: false, x: g.x + g.size * (0.5 + dir * 0.08), y: g.y + g.h + L.cell * 0.2, vx: dir * L.w * 0.9, vy: -L.cell * 2.2, rot: 0, vr: dir * 12, sz: L.cell * 0.34, t: 0, life: 2.6, floor: fl, hits: 0 }); sfx('gem', 0.4 * v, 1.9); setTimeout(() => sfx('padlock', 0.3, 2.1), 260); setTimeout(() => sfx('padlock', 0.22, 2.3), 520); }   
}
const seqEx = (k, now) => { const Q = RIG.seq; if (!Q) return 0; const a = now - Q.t - k * (Q.gap || 0.11); return a < 0 || a > 0.42 ? 0 : 0.55 * Q.amp * Math.sin(Math.PI * a / 0.42); };
function drawFlood(t) {   
  if (G.ds !== 'burst' || !FLOOD.at || t - FLOOD.at > 0.2) return; const cv = ctx.canvas;
  const oc = FLOOD.c || (FLOOD.c = moving(document.createElement('canvas'))); if (oc.width !== cv.width || oc.height !== cv.height) { oc.width = cv.width; oc.height = cv.height; } const o = oc.getContext('2d');
  o.globalCompositeOperation = 'copy'; o.drawImage(cv, 0, 0); o.globalCompositeOperation = 'destination-in'; const gr = o.createRadialGradient(FLOOD.x, FLOOD.y, 0, FLOOD.x, FLOOD.y, FLOOD.R); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(0.45, 'rgba(0,0,0,0.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); o.fillStyle = gr; o.fillRect(0, 0, oc.width, oc.height); o.globalCompositeOperation = 'source-atop'; o.fillStyle = 'rgba(255,150,30,0.28)'; o.fillRect(0, 0, oc.width, oc.height);
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.min(1, 1.4 * FLOOD.k); ctx.drawImage(oc, 0, 0); ctx.restore(); }
const FLOOD = {}, PULL = { v: 1, t: 0 };
if (qs.get('misses')) G.misses = +qs.get('misses');    
const DOOR_TEST = qs.get('door');   
const LAMP_BOX = { wide: [[291, 0, 276, 211], [1357, 0, 272, 211]], port: [[82, 0, 237, 293], [627, 0, 235, 293]] };   
const LAMPS = { s: [{ a: 0, v: 0, w: 5.2 }, { a: 0, v: 0, w: 5.9 }] };
function puff(kind, fx, fy, fw, ang, delay) { (G.puffs = G.puffs || []).push({ kind, fx, fy, fw, ang: ang || 0, pi: (kind === 'dust' ? [0, 1, 5, 6] : [2, 3, 4, 7])[Math.floor(Math.random() * 4)], t0: performance.now() / 1000 + (delay || 0), dur: kind === 'dust' ? 1.2 : 1.1 }); }   
let WP = [0.510, 0.484, 0.183];
const D2GEO = { d2: { cx: 831, cy: 475, R: 300, ro: 296, l: [531, 172], r: [835, 172] }, d2p: { cx: 470, cy: 845, R: 340, ro: 336, l: [131, 476], r: [475, 476] } };   
const DSW = { fx: 336.9, fy: 421.9, fr: 316, wr: 189.6 };    
function swingReady() { for (let k = 0; k < 8; k++) if (!IMG['dsw' + k]) return false; return !!IMG.dsw_wheel; }
function drawSwing(DG, dx, dy, k0, pose, wAng, bolts, shade) {    
  const ks = DG.ro * 1.07 / DSW.fr * k0, cx = dx + DG.cx * k0, cy = dy + DG.cy * k0, ox = cx - DSW.fx * ks, oy = cy - DSW.fy * ks, im = IMG['dsw' + Math.max(0, Math.min(7, pose))];
  if (bolts && IMG.dsw_bolt) { const b = IMG.dsw_bolt, bw = b.width * ks, bh = b.height * ks, R = DSW.fr * ks;
    for (let q = 0; q < 6; q++) { const out = bolts[q]; if (out <= 0) continue; ctx.save(); ctx.translate(cx, cy); ctx.rotate(q * Math.PI / 3); ctx.drawImage(b, R * 0.86 + out * bw * 0.75 - bw * 0.5, -bh / 2, bw, bh); ctx.restore(); } }   
  if (shade) { ctx.save(); ctx.globalAlpha *= 0.4 * shade; ctx.filter = 'brightness(0)'; ctx.drawImage(im, ox + 22 * ks, oy + 26 * ks, im.width * ks, im.height * ks); ctx.restore(); }   
  ctx.drawImage(im, ox, oy, im.width * ks, im.height * ks);
  if (pose === 0 && wAng) { const w = IMG.dsw_wheel, wr = DSW.wr * ks; ctx.save(); ctx.translate(ox + DSW.fx * ks, oy + DSW.fy * ks); ctx.rotate(wAng); ctx.drawImage(w, -wr, -wr, wr * 2, wr * 2); ctx.restore(); } }
const GD = { fx: 364.4, fy: 220.4, fr: 193.2, n: 43 };    
function gdReady() { for (let k = 0; k < GD.n; k++) if (!IMG['gd' + k]) return false; return true; }
function gdPic(o) { if (o <= 0.5 && IMG.gd_still) return [IMG.gd_still, 0.5]; const r = Math.max(0, Math.min(168, Math.round(o / 2) * 2)); if (r % 4 === 2 && IMG['gdx' + r]) return [IMG['gdx' + r], 1]; return [IMG['gd' + Math.round(r / 4)] || IMG['gd' + Math.floor(r / 4)], 1]; }    
const SHADE = new Map();
function softShade(im) {    
  let c = SHADE.get(im); if (c) return c; const k = 96 / Math.max(im.width, im.height), w = Math.max(2, Math.round(im.width * k)), h = Math.max(2, Math.round(im.height * k)), a = document.createElement('canvas'); a.width = w + 24; a.height = h + 24; const x = a.getContext('2d'); x.drawImage(im, 12, 12, w, h); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#120b06'; x.fillRect(0, 0, a.width, a.height);
  c = document.createElement('canvas'); c.width = a.width; c.height = a.height; const y = c.getContext('2d'); y.filter = 'blur(3px)'; y.drawImage(a, 0, 0); SHADE.set(im, c); return c; }
function drawGD(DG, dx, dy, k0, f, shade, nm) {    
  const [im, sc] = nm ? [IMG[nm], 1] : gdPic(f), ks = DG.ro * 1.07 / GD.fr * k0, ox = dx + DG.cx * k0 - GD.fx * ks, oy = dy + DG.cy * k0 - GD.fy * ks, iw = im.width * ks * sc, ih = im.height * ks * sc;
  if (shade) { const sh = softShade(im); ctx.save(); ctx.globalAlpha *= 0.5 * shade; const px = iw / (sh.width - 24), py = ih / (sh.height - 24); ctx.drawImage(sh, ox + 16 * ks - 12 * px, oy + 30 * ks - 12 * py, sh.width * px, sh.height * py); ctx.restore(); }       
  ctx.drawImage(im, ox, oy, iw, ih); }
const ease3 = (u) => { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); };
function shutSfx() { const tb = G.turbo ? 0.6 : 1, sl = gdReady() ? 450 * tb : 700; sfx('door', 0.5, 0.6); setTimeout(() => { sfx('thud', 1, 0.5); sfx('door', 0.9, 0.45); G.shake = performance.now() / 1000; lampKick(0.3); }, sl); if (gdReady()) [0, 1].forEach((i) => setTimeout(() => sfx('padlock', 0.6, 0.8 + i * 0.1), sl + 90 + i * 90 * tb)); }    
function swingPose(u) { const e = u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u); return Math.min(7, Math.floor(e * 7.999)); }
function hingeDust(delay) { return;     const x = L.kind === 'port' ? 0.07 : 0.035; puff('dust', x, 0.3, 0.17, 0, delay || 0); puff('dust', x, 0.64, 0.17, 0, (delay || 0) + 0.14); }   
function lampKick(v) { LAMPS.s.forEach((m, i) => { m.v = Math.max(-1.3, Math.min(1.3, m.v + v * (i ? -0.8 : 1))); }); }    
function lampsRest() { LAMPS.s.forEach((m) => { m.a = 0; m.v = 0; }); }
if (qs.get('lampkick')) setTimeout(() => { lampKick(0.75); hingeDust(0); L.kind === 'port' ? puff('steam', 0.09, 0.78, 0.24, -1.25, 0) : puff('steam', 0.98, 0.78, 0.22, -1.9, 0); }, 2600);   
function sfxCut(h, at) { SFX.log.push([Date.now() / 1000 + at, '_cut']); if (h) { try { h.g.gain.setTargetAtTime(0, SFX.ctx.currentTime + at, 0.04); } catch (e) {} } }   
function musicLevel(v) { SFX.log.push([Date.now() / 1000, '_music', v]); if (SFX.lg_music && SFX.music) SFX.lg_music.gain.setTargetAtTime(v, SFX.ctx.currentTime, 0.25); }
function rigKick(power) { RIG.bv += 2.4 * power; if (G.banner || G.swing || G.vault) RIG.dv += 90 * power; RIG.dsv -= 0.9 * power; }   
 
const SIXTH = Math.PI / 3, still = () => RIG.stillR != null && RIG.stillR === G.rid;    
function rigRest() { RIG.wa = Math.round(RIG.wa / SIXTH) * SIXTH; RIG.wv = 0; RIG.dial = RIG.dialTgt || 0; RIG.dialV = 0; RIG.dk = 1.12; RIG.dkv = 0; RIG.stillR = G.rid; RIG.stillT = performance.now() / 1000; RIG.dy = RIG.dv = 0; SWAY.a = 0; SWAY.q = 0; for (let c = 0; c < 4; c++) IDLE.da[c] = IDLE.di[c]; }
function rigStep(dt, t) {
  if (G.swing && G.swing.pics) rigRest();
  const shut = G.swing && G.swing.pics, spin = !shut && (G.spinning.some(Boolean) || (RIG.unlockT && t - RIG.unlockT < 0.75));   
  if (spin) { RIG.wv += (11 - RIG.wv) * Math.min(1, dt * 3); RIG.wa += RIG.wv * dt; RIG.wg = null; }    
  else if (RIG.wv) { RIG.wg ??= Math.ceil((RIG.wa + RIG.wv * 0.1) / SIXTH) * SIXTH; const d = RIG.wg - RIG.wa, go = Math.min(RIG.wv, d * 9) * dt; if (d < 0.004) { RIG.wa = RIG.wg; RIG.wv = 0; RIG.wg = null; } else RIG.wa += go; }    
  
  if (!shut) {
  if (spin && t > RIG.dialT && !G.spinning.some(Boolean)) { RIG.dialTgt = (RIG.dialTgt || 0) + Math.PI / 6; RIG.dialT = t + (G.turbo ? 0.05 : 0.085); RIG.dkv += 0.9; sfx('dial', 0.22, 0.92 + Math.random() * 0.16); }   
  [RIG.dk, RIG.dkv] = spring(RIG.dk, RIG.dkv, G.busy && !G.vault && G.dialLit && !still() ? 1.24 : 1.12, 120, 11, dt);   
  [RIG.dial, RIG.dialV] = spring(RIG.dial, RIG.dialV, RIG.dialTgt || 0, 700, 16, dt); }
  
  { const tgt = RIG.unlockT && t - RIG.unlockT > 0.15 ? 0 : !G.vault && G.busy && (G.lamps || 0) >= 2 ? 0.62 : 0.42; [RIG.bo, RIG.bv] = spring(RIG.bo, RIG.bv, tgt, 260, 13, dt); }
  
  [RIG.dy, RIG.dv] = spring(RIG.dy, RIG.dv, 0, 520, 15, dt); [RIG.ds, RIG.dsv] = spring(RIG.ds, RIG.dsv, 0, 420, 12, dt);
  if (!G.vault && G.busy && (G.lamps || 0) >= 2 && !spin && !still()) { if (!RIG.heaveT || t - RIG.heaveT > 1.3) { RIG.heaveT = t; RIG.bv += 1.6; sfx('padlock', 0.35, 0.6); } }        
}
const HUDX = () => Math.max(-4, Math.min(4, CAM.x * 0.7)), HUDY = () => Math.max(-4, Math.min(4, CAM.y * 0.7));    
 
{ const c = ctx; c.depth = 0; const P = Object.getPrototypeOf(c); c.save = function () { this.depth++; return P.save.call(this); }; c.restore = function () { if (this.depth > 0) this.depth--; return P.restore.call(this); }; }
const unwind = (c, d) => { ctx = c; while (c.depth > d) c.restore(); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.filter = 'none'; };
const part = (fn) => { const c = ctx, d = c.depth || 0; try { return fn(); } catch (e) { unwind(c, d); slip(e); } };
for (const o of [__rac, __dr]) for (const [k, q] of Object.entries(Object.getOwnPropertyDescriptors(o))) if (typeof q.value === 'function' && q.writable && !/^(on|port|state|log|phoneAct|hasWheel|wheelAt|shadowAt|wheelDeg)$/.test(k)) { const f = q.value; o[k] = (...a) => part(() => { const r = f.apply(o, a); return r && r.catch ? r.catch(slip) : r; }); }
let barDone = false;
function draw(t, dt) {
  while (ctx.depth > 0) ctx.restore(); barDone = false;
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0); ctx.clearRect(0, 0, VW, VH); ctx.fillStyle = '#0f3a26'; ctx.fillRect(0, 0, VW, VH);
  const C = CAM; if (G.shake) { const a = performance.now() / 1000 - G.shake; if (a < 0.3) { C.x = Math.sin(a * 70) * 6 * (1 - a / 0.3); } else { G.shake = 0; C.x = 0; } } else C.x = 0;
  const VT = G.vault && G.vault.drillsTotal ? G.vault.drill / G.vault.drillsTotal : 0, LASTD = VT >= 1 && G.spinning.some(Boolean);
  C.y = 0; C.z = 1;    
  const vbg = G.vault && VNEW && IMG[L.bg === 'bgPort' ? 'bgVaultPort' : 'bgVaultWide'], lk = L.bg === 'bgPort' ? 'port' : 'wide', swing = !vbg && IMG['bg_' + lk + '_nolamps'] && IMG['bg_' + lk + '_lampR'];
  const bg = vbg || (swing ? IMG['bg_' + lk + '_nolamps'] : IMG[L.bg]); if (bg) { const k = Math.max(VW / bg.width, VH / bg.height) * 1.08 * (1 + (C.z - 1) * 0.4), ox = Math.min(0, (VW - bg.width * k) / 2 + (vbg ? 0 : (L.room || 0) * 0.65 * S) ), oy = (VH - bg.height * k) / 2; ctx.drawImage(bg, ox, oy, bg.width * k, bg.height * k); COL.at = !vbg && lk === 'wide' ? [k, ox, oy] : null; if (!vbg && L.bg !== 'bgPort') __dr.draw(ctx, ox, oy, k); { const fa = G.flare && !G.vault ? performance.now() / 1000 - G.flare : 9; if (fa < 1) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = (fa < 0.08 ? fa / 0.08 : 1 - (fa - 0.08) / 0.92) * 0.55; ctx.drawImage(bg, ox, oy, bg.width * k, bg.height * k); ctx.restore(); } } if (vbg && G.vault && G.vault.boxes) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.75; ctx.drawImage(bg, ox, oy, bg.width * k, bg.height * k); ctx.restore(); ctx.save(); ctx.globalAlpha = 0.02;     ctx.fillStyle = '#050302'; ctx.fillRect(0, 0, VW, VH); ctx.restore(); }    
    if (swing) { const now = performance.now() / 1000, ldt = Math.min(0.05, now - (LAMPS.t || now)); LAMPS.t = now;    
      LAMPS.s.forEach((m, i) => { m.v += (-m.w * m.w * m.a - 0.55 * m.v) * ldt; m.a += m.v * ldt; if (HOOKS.__sc) { const dg = Math.abs(m.a) * 57.3; HOOKS.__sc.lampMax = Math.max(HOOKS.__sc.lampMax || 0, dg); } const im = IMG['bg_' + lk + (i ? '_lampR' : '_lampL')], B = LAMP_BOX[lk][i], ang = m.a + 0.012 * Math.sin(now * (0.8 + i * 0.13) + i * 2);
        ctx.save(); ctx.translate(ox + (B[0] + B[2] / 2) * k, oy + B[1] * k); ctx.rotate(ang); ctx.drawImage(im, -B[2] / 2 * k, 0, B[2] * k, B[3] * k); if (i && lk === 'wide' && __dr.glow > 0.02) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.45 * __dr.glow; ctx.drawImage(im, -B[2] / 2 * k, 0, B[2] * k, B[3] * k); } ctx.restore(); }); } }
  if (G.vault && !VNEW) { ctx.fillStyle = 'rgba(255,190,40,0.16)'; ctx.fillRect(0, 0, VW, VH); }
  { const vt = G.vault && G.vault.drillsTotal && !G.banner ? G.vault.drill / G.vault.drillsTotal : 0, two = !G.vault && G.busy && (G.lamps || 0) >= 2, fl = (two && (Math.sin(t * 23.1) * Math.sin(t * 7.7) > 0.55 || Math.sin(t * 3.1) > 0.97)) || (G.flickT && t - G.flickT < 0.5 && Math.sin((t - G.flickT) * 40) > 0) ? 0.22 : 0, hush = G.hush ? 0.3 : 0;    
    const k = Math.max(0.35, (G.vault ? 1 : 0.78) - (G.vault ? 0.1 : 0.22) * vt - fl - hush); ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = `rgb(${Math.round(255 * k)},${Math.round(255 * k * 0.97)},${Math.round(255 * k * 0.93)})`; ctx.fillRect(0, 0, VW, VH); ctx.restore();
    { const oa = G.outT ? performance.now() / 1000 - G.outT : -1; if (oa > 0.9) G.outT = 0; else if (oa > 0) { const o = oa < 0.06 ? oa / 0.06 : oa < 0.5 ? 1 : oa < 0.56 ? 0.45 : oa < 0.64 ? 0.9 : Math.max(0, 1 - (oa - 0.64) / 0.24); ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = `rgba(4,3,1,${0.52 * o})`; ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height); ctx.restore(); } }    
    if (G.lampsOut) { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = `rgba(4,3,1,${0.17 * G.lampsOut})`; ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height); ctx.restore(); }    
    if (G.flood) { const a = t - G.flood; if (a < 3) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(255,176,60,${0.55 * (a < 0.25 ? a / 0.25 : Math.max(0, 1 - (a - 0.25) / 2.75)) * (0.85 + 0.15 * Math.sin(a * 9))})`; ctx.fillRect(0, 0, VW, VH); ctx.restore(); } else G.flood = 0; } }   
  __dr.top(ctx); part(() => drawFlood(t));
  ctx.save(); ctx.translate(OX, OY); ctx.scale(S, S);
  { const g0 = grid(), fx = g0.x + g0.size / 2, fy = g0.y + g0.size / 2; ctx.save(); { const now = performance.now() / 1000, tgt = (L.kind === 'port' && G.ds === 'burst' || G.swing) && !G.vault ? 0.86 : 1; const B = G.swing, cu = B && B.shut != null ? ((now - B.t0) / (G.turbo ? 0.6 : 1) - (B.pre || 0) - B.shut) / 0.36 : -1; if (cu >= 0) { B.pv ??= PULL.v; const u = Math.min(1, cu); PULL.v = B.pv + (1 - B.pv) * u * u * (3 - 2 * u); } else PULL.v += (tgt - PULL.v) * Math.min(1, (now - (PULL.t || now)) * 3.5); if (tgt === 1 && PULL.v > 0.999) PULL.v = 1; PULL.t = now; }        
    const PX = PULL.v < 1 && L.kind === 'port' ? (L.w / 2 - (door().x + door().w / 2)) * (1 - PULL.v) / 0.14 : 0;   
    ctx.translate(fx + CAM.x * 0.25 + PX, fy + CAM.y * 0.25 + (G.vault ? 0 : RIG.dy * 0.35)); ctx.scale(CAM.z * PULL.v, CAM.z * PULL.v); ctx.translate(-fx, -fy);   
    const swg = part(() => drawBoardDoor(t)); if (!swg) for (const f of [() => drawBoard(t), drawVaultBolts, () => drawReelPick(t), drawSlam, () => drawDial(t), () => drawRail(grid(), 0, grid().c * 0.43), drawPickKey]) part(f); part(colTake); __rac.draw(ctx, L, door(), G, fx, fy, PULL.v); part(colPut); if (G.dip) { const a = t - G.dip; if (a < 0.45) { ctx.save(); ctx.fillStyle = `rgba(6,4,2,${0.42 * Math.sin(Math.PI * Math.min(1, a / 0.45))})`; ctx.fillRect(-2000, -2000, 6000, 6000); ctx.restore(); } else G.dip = 0; }     if (G.late && G.late.length && G._drawCell) for (const i of G.late) G._drawCell(i, true); if (!swg) drawLamps(); drawParts(dt); ctx.restore(); }
  if (IMG.logo && !(G.vault && VNEW && L.kind === 'port')) { const [x, y, w] = L.logo; ctx.save(); if (G.goldT) ctx.globalAlpha = Math.max(0, 1 - (performance.now() / 1000 - G.goldT) / 0.5); ctx.translate(CAM.x * 0.5, CAM.y * 0.5); if (ctx.globalAlpha > 0) solidFit(IMG.logo, x, y, w, w * 0.028); ctx.restore(); }
  const g = grid();
  if (dispDial() == null && !G.busy && !G.vault && L.kind !== 'port') {       
    const mini = L.kind === 'mini', pw = mini ? 120 : 250, ph = mini ? 22 : 46, nud = G.askT ? Math.max(0, 1 - (performance.now() / 1000 - G.askT) / 0.5) : 0;
    const px0 = g.x + g.size / 2 - pw / 2 + Math.sin(nud * 25) * nud * 8, py0 = g.y + g.size / 2 - ph / 2;   
    plate9(px0, py0, pw, ph, true); text('PICK YOUR REEL', px0 + pw / 2, py0 + ph * 0.56, L.F.val * 0.8, GOLD, 'center', '#0a0703', pw * 0.9);
  }
  if (!G.stepSum || !G.ladder || G.vault) G.ladderS = G.ladder;    
  if (G.ladderS && (G.vault || G.ladderS > 1)) {     
    const mini = L.kind === 'mini';
    if (G.vault) { const pw = mini ? 76 : 150, ph = mini ? 22 : 44, px0 = g.x + g.size - pw + (mini ? 6 : 10), py0 = g.y - ph * 0.55;
      if (!VNEW) { plate9(px0, py0, pw, ph, false); text(String(G.ladder), px0 + pw / 2, py0 + ph * 0.56, L.F.lab, CREAM, 'center', null, pw * 0.9); } }
    else {   
      const D = door(), x0 = Math.max(D.x + 786 * D.k, g.x + g.size + 4), x1 = Math.min(D.x + 990 * D.k, L.w - 3), pw = x1 - x0, ph = Math.max(pw * 1.02, 13 / S * 4.3), py0 = g.y + g.c * 0.08;
      plate9(x0, py0, pw, ph, true); const slim = pw * S < 64, fs = Math.max(13 / S, Math.min(L.F.lab * 0.8, pw * 0.17));    
      if (slim) text('WINS', x0 + pw / 2, py0 + ph * 0.36, fs, CREAM, 'center', '#0a0703', pw * 0.72); else { text('RESPIN', x0 + pw / 2, py0 + ph * 0.26, fs, CREAM, 'center', '#0a0703', pw * 0.74); text('WINS', x0 + pw / 2, py0 + ph * 0.26 + fs * 1.05, fs, CREAM, 'center', '#0a0703', pw * 0.74); }
      text('X' + G.ladderS, x0 + pw / 2, py0 + ph * (slim ? 0.66 : 0.72), Math.min(L.F.val, pw * 0.36, ph * 0.28), GOLD, 'center', '#0a0703', pw * 0.7); }
  }
  part(drawGold); hud(); barDone = true; part(() => drawPour(dt)); part(() => drawFlys(dt));
  if (G.tally) {   
    const T = G.tally, a = performance.now() / 1000 - T.t0, port = L.kind === 'port', w = L.w * (port ? 0.88 : 0.44) * (T.big || L.kind === 'mini' ? 1 : 0.76), h = w * 0.56, x = (L.w - w) / 2, y = L.h * 0.4 - h / 2;    
    ctx.save(); ctx.fillStyle = `rgba(6,4,2,${T.big ? 0.6 : 0.42})`; ctx.fillRect(-OX / S, -OY / S, VW / S, VH / S);
    if (!T.big && L.kind !== 'mini') {    
      const pw = Math.min(L.w * 0.62, 300), ph = pw * 0.36, px = L.w / 2 - pw / 2, py = L.h * 0.45, u = Math.min(1, a / 0.2); ctx.globalAlpha = u; __rac.over(ctx, L.w / 2, py + 4, pw * 0.56, G, G.win / bet() < (G.cost || 1) ? 'sigh' : 'smile'); plate9(px, py, pw, ph, true); text('VAULT TOTAL', L.w / 2, py + ph * 0.3, Math.max(13 / S, ph * 0.17), CREAM, 'center', '#0a0703', pw * 0.7); text(boxAmt(G.win), L.w / 2, py + ph * 0.64, ph * 0.36, GOLD, 'center', '#0a0703', pw * 0.8);
    } else if (IMG.drawer) {    
      const im = IMG.drawer, dh0 = w * 1.12 * im.height / im.width, su = Math.min(1, a / 0.32), zk = (0.6 + 0.4 * su * su * (3 - 2 * su)) * (su >= 1 && a < 0.44 ? 1 + 0.025 * Math.sin((a - 0.32) / 0.12 * Math.PI) : 1), dw0 = w * 1.12;
      ctx.save(); ctx.translate(L.w / 2, L.h * 0.42); ctx.scale(zk, zk); ctx.translate(-L.w / 2, -L.h * 0.42); if (su < 1) ctx.filter = `brightness(${0.4 + 0.6 * su})`; const dx = (L.w - dw0) / 2, dy = L.h * 0.42 - dh0 / 2; if (T.big && L.kind !== 'mini' && su >= 1) __rac.over(ctx, L.w / 2, dy + dh0 * 0.13, dw0 * 0.46, G, G.win / bet() / (G.cost || 1) >= 5 ? 'cheeks' : 'laugh');    
      const dw = dw0, dh = dh0, mt = L.kind === 'mini' ? 7 : 13 / S; ctx.save(); ctx.globalAlpha = 0.5; ctx.filter = 'brightness(0)'; ctx.drawImage(im, dx + dw * 0.02, dy + dh * 0.05, dw, dh); ctx.restore(); ctx.drawImage(im, dx, dy, dw, dh); ctx.filter = 'none';
      text('THE HAUL', dx + dw * 0.497, dy + dh * 0.655, Math.max(mt, dh * 0.066), '#2a1606', 'center', null, dw * 0.34);
      T.lines.forEach(([lab, val], k) => { const last = k === T.lines.length - 1, pop = last && a > 0.32 && a < 0.6 ? 1 + (T.big ? 0.25 : 0.1) * Math.sin(Math.PI * (a - 0.32) / 0.28) : 1;
        if (last) { text(lab, dx + dw * 0.497, dy + dh * 0.352, Math.max(mt, dh * 0.05), CREAM, 'center', '#0a0703', dw * 0.5); text(val, dx + dw * 0.497, dy + dh * 0.446, Math.max(mt, dh * 0.115) * pop, GOLD, 'center', '#0a0703', dw * 0.54); return; }
        const ly = dy + dh * (0.232 + k * 0.062); text(lab, dx + dw * 0.22, ly, Math.max(mt, dh * 0.046), CREAM, 'left', '#0a0703', dw * 0.3); text(val, dx + dw * 0.78, ly, Math.max(mt, dh * 0.05), GOLD, 'right', '#0a0703', dw * 0.25); }); ctx.restore();    
    } else {
    const pk = a < 0.18 ? 1 + 0.12 * Math.sin(Math.PI * a / 0.18) : 1; ctx.translate(L.w / 2, y + h / 2); ctx.scale(pk, pk); ctx.translate(-L.w / 2, -(y + h / 2)); plate9(x, y, w, h, true);    
    text('VAULT CLOSED', L.w / 2, y + h * 0.2, h * 0.14, CREAM, 'center', '#0a0703', w * 0.8);
    T.lines.forEach(([lab, val], k) => { const u = a - 0.35 - k * 0.38; if (u <= 0) return; const pop = u < 0.25 ? 1 + 0.3 * Math.sin(Math.PI * u / 0.25) : 1, ly = y + h * (0.42 + k * 0.19), last = k === T.lines.length - 1;
      text(lab, x + w * 0.1, ly, h * 0.1, CREAM, 'left', '#0a0703', w * 0.45); text(val, x + w * 0.9, ly, h * (last ? 0.14 : 0.11) * pop, GOLD, 'right', '#0a0703', w * 0.4); });
    }
    ctx.restore(); }
  { const D2K = L.kind === 'port' ? (IMG.d2p_open ? 'd2p' : null) : (IMG.d2_open ? 'd2' : null), DG = D2K && D2GEO[D2K];
  if (G.shutT && DG) {    
    const a = performance.now() / 1000 - G.shutT, cw = ctx.canvas.width, chh = ctx.canvas.height, F = IMG[D2K + '_open'];
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); if (G.shutEnd) ctx.globalAlpha = 0;    
    const FM = L.kind === 'port' ? 136 : 168, u7 = (a - 0.05 * (G.turbo ? 0.6 : 1)) / (0.4 * (G.turbo ? 0.6 : 1)), k0 = Math.max(cw / F.width, chh / F.height) * 1.05, dx0 = cw / 2 - DG.cx * k0, sl0 = a - 0.45 * (G.turbo ? 0.6 : 1), slam = gdReady() && sl0 >= 0 && sl0 < 0.12 ? Math.sin(sl0 / 0.12 * Math.PI) * 4 : 0,     dx = (FM === 136 && gdReady() ? dx0 * ease3(u7) : dx0) + slam, dy = chh / 2 - DG.cy * k0; ctx.drawImage(F, dx, dy, F.width * k0, F.height * k0); if (G.goldT && drawGold.c) { ctx.save(); ctx.beginPath(); ctx.arc(dx + DG.cx * k0, dy + DG.cy * k0, DG.ro * k0 * 0.93, 0, 7); ctx.clip(); ctx.drawImage(drawGold.c, 0, 0); ctx.restore(); }    
    if (gdReady()) { const tb = G.turbo ? 0.6 : 1, c0 = 0.05 * tb, c1 = 0.45 * tb, u = (a - c0) / (c1 - c0), b = (a - c1) / (0.15 * tb), f = u < 1 ? FM - (FM - 72) * Math.max(0, u) ** 2 : b < 1 ? 72 - 24 * Math.max(0, b) : 48 * (1 - ease3((b - 1) / 1.6));    
      drawGD(DG, dx, dy, k0, f, 1); ctx.restore(); }
    else if (swingReady()) { const tb = G.turbo ? 0.6 : 1, c0 = 0.12 * tb, c1 = 0.62 * tb, u = (a - c0) / (c1 - c0), pose = swingPose(1 - u), kick = u >= 1 && a - c1 < 0.12 ? Math.sin((a - c1) / 0.12 * Math.PI) * 4 : 0;    
      const bolts = [0, 1, 2, 3, 4, 5].map((q) => Math.max(0, Math.min(1, (a - c1 - 0.06 - q * 0.035 * tb) / 0.06)));
      drawSwing(DG, dx + kick, dy, k0, pose, u >= 1 ? -Math.min(1, Math.max(0, (a - c1 - 0.25) / 0.3)) * Math.PI * 0.6 : 0, bolts, 1); ctx.restore(); }
    else {
    const su = Math.max(0, Math.min(1, (a - 0.2) / 0.5)), off = DG.R * 1.18 * (1 - su * su), kick = su >= 1 ? Math.max(0, 1 - (a - 0.7) / 0.15) * 3 : 0;
      ctx.save(); ctx.beginPath(); ctx.arc(dx + DG.cx * k0, dy + DG.cy * k0, DG.R * k0, 0, Math.PI * 2); ctx.clip();    
    for (const [nm, pos, sg] of [['_leafL', DG.l, -1], ['_leafR', DG.r, 1]]) { const lf = IMG[D2K + nm]; if (!lf) continue; const x = dx + (pos[0] + sg * (off + kick)) * k0, y = dy + pos[1] * k0;
      ctx.save(); ctx.globalAlpha *= 0.45; ctx.filter = 'brightness(0)'; ctx.drawImage(lf, x + sg * 10 * k0, y + 14 * k0, lf.width * k0, lf.height * k0); ctx.restore(); ctx.drawImage(lf, x, y, lf.width * k0, lf.height * k0); } ctx.restore();
    ctx.restore(); } }
  else if (G.shutT && IMG.vd_closed) {   
    const a = performance.now() / 1000 - G.shutT, cw = ctx.canvas.width, chh = ctx.canvas.height, port = L.kind === 'port' && IMG.vd_closed_port, f0 = port ? IMG.vd_closed_port : IMG.vd_closed, cxr = port ? WP[0] : 0.5, cyr = port ? WP[1] : 0.497;
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (G.shutEnd) ctx.globalAlpha = Math.max(0, 1 - (performance.now() / 1000 - G.shutEnd) / 0.4);
    if (a >= 0.15) { const k0 = Math.max(cw / f0.width, chh / f0.height) * (1.07 - 0.05 * Math.min(1, a)); ctx.drawImage(f0, cw / 2 - cxr * f0.width * k0, chh / 2 - cyr * f0.height * k0, f0.width * k0, f0.height * k0);
      const wi = port && IMG.vd_wheel_port ? IMG.vd_wheel_port : IMG.vd_wheel, wr = (port ? WP[2] : 178 / 1672) * f0.width * k0, wu = Math.max(0, Math.min(1, (a - 0.3) / 0.7)); if (wi) { ctx.translate(cw / 2, chh / 2); ctx.rotate(-(wu * wu * (3 - 2 * wu)) * Math.PI * 2); ctx.drawImage(wi, -wr, -wr, wr * 2, wr * 2); ctx.setTransform(1, 0, 0, 1, 0, 0); } }
    const fl = a < 0.15 ? a / 0.15 : Math.max(0, 1 - (a - 0.15) / 0.3); if (fl > 0) { ctx.fillStyle = `rgba(255,238,190,${fl})`; ctx.fillRect(0, 0, cw, chh); }
    ctx.restore(); }
  }
  if (G.shutEnd && performance.now() / 1000 - G.shutEnd > 0.4) { G.shutT = null; G.shutEnd = null; }
  if (G.push && (IMG.ve_front || IMG.ve_front_port)) {   
    const P = G.push, now = performance.now() / 1000, pt = now - P.t0, u = Math.max(0, Math.min(1, (pt - (P.pre || 0)) / P.d)), a = P.out ? 0 : 1, e = u * u * (3 - 2 * u), ez = Math.pow(u, 1.6), cw = ctx.canvas.width, chh = ctx.canvas.height;
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = a; const ib = IMG[L.kind === 'port' ? 'bgVaultPort' : 'bgVaultWide'];
    if (ib) { const si = Math.max(cw / ib.width, chh / ib.height) * (1.14 - 0.14 * e); ctx.drawImage(ib, cw / 2 - ib.width * si / 2, chh / 2 - ib.height * si / 2, ib.width * si, ib.height * si); }
    const D2K = L.kind === 'port' ? (IMG.d2p_open ? 'd2p' : null) : (IMG.d2_open ? 'd2' : null), DG = D2K && D2GEO[D2K];
    if (DG && P.pre && pt < P.pre) {    
      const F = IMG[D2K + '_open'], q = pt / P.pre, k0 = Math.max(cw / F.width, chh / F.height) * (1.03 + 0.04 * q), FM = L.kind === 'port' ? 136 : 168, dx0 = cw / 2 - DG.cx * k0, kn = (q - 0.86) * P.pre, jolt = gdReady() ? (q > 0.3 && q < 0.45 ? Math.sin(pt * 70) * 1.2 : 0) + (kn > 0 && kn < 0.14 ? -Math.sin(kn / 0.14 * Math.PI) * 5 : 0) : 0,     dx = (FM === 136 && gdReady() ? dx0 * (1 - ease3((q - 0.5) / 0.34)) : dx0) + jolt, dy = chh / 2 - DG.cy * k0;
      ctx.drawImage(F, dx, dy, F.width * k0, F.height * k0);
      if (gdReady()) {    
        const sq = (q - 0.52) / 0.34, f = q < 0.3 ? 48 * ease3(q / 0.3) : q < 0.45 ? 48 + 24 * (q - 0.3) / 0.15  : q < 0.52 ? 72 : 72 + (FM - 72) * ease3(sq), lit = Math.max(0, Math.min(1, sq * 1.3));    
        { const sp = Math.min(0.06, 0.15 * P.pre / 6); for (let i = 0; i < 6; i++) { const ag = (q - 0.3) * P.pre - i * sp; if (ag <= 0 || ag > 0.5 || !IMG.puff0) continue; const an = -0.75 + i * 0.3, R = DG.ro * k0 * 1.02, px = dx + DG.cx * k0 + Math.cos(an) * R, py = dy + DG.cy * k0 + Math.sin(an) * R, sz = DG.ro * k0 * (0.1 + 0.25 * ag); ctx.save(); ctx.globalAlpha = 0.55 * (1 - ag / 0.5); ctx.drawImage(IMG['puff' + (i % 2)] || IMG.puff0, px - sz / 2 + ag * 30, py - sz / 2 - ag * 18, sz, sz); ctx.restore(); } }   
        if (lit > 0) { const gx = dx + DG.cx * k0, gy = dy + DG.cy * k0, R = DG.ro * k0, fy = gy + R * 0.9; ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(255,128,36,${0.16 * lit})`; ctx.beginPath(); ctx.arc(gx, gy, R, 0, 7); ctx.fill(); ctx.fillStyle = `rgba(255,112,26,${0.14 * lit})`; ctx.beginPath(); ctx.moveTo(gx - R * 0.7 * lit, fy); ctx.lineTo(gx + R * 0.8, fy); ctx.lineTo(gx + R * (0.8 + 1.6 * lit), chh); ctx.lineTo(gx - R * (0.4 + 1.2 * lit), chh); ctx.closePath(); ctx.fill(); ctx.restore(); }    
        if (f >= 168 && IMG.gring && IMG.gd42d) { drawGD(DG, dx, dy, k0, 168, 0, 'gring'); drawGD(DG, dx, dy, k0, 168, 1, 'gd42d'); } else drawGD(DG, dx, dy, k0, f, 1);    
      } else if (swingReady()) {    
        const bolts = [0, 1, 2, 3, 4, 5].map((i) => 1 - Math.max(0, Math.min(1, (q - 0.02 - i * 0.03) / 0.05))), wq = Math.max(0, Math.min(1, (q - 0.2) / 0.3)), sq = (q - 0.52) / 0.36, pose = swingPose(sq);
        const jolt = bolts.some((b, i) => b > 0 && b < 1) ? Math.sin(pt * 70) * 1.2 : 0, lit = Math.max(0, Math.min(1, sq * 1.3));
        if (lit > 0) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(255,190,90,${0.16 * lit})`; ctx.beginPath(); ctx.arc(dx + DG.cx * k0, dy + DG.cy * k0, DG.ro * k0, 0, 7); ctx.fill(); ctx.fillStyle = `rgba(255,180,80,${0.1 * lit})`; ctx.fillRect(0, dy + (DG.cy + DG.ro * 0.8) * k0, cw, chh); ctx.restore(); }   
        drawSwing(DG, dx + jolt, dy, k0, pose, pose === 0 ? (wq * wq * (3 - 2 * wq)) * Math.PI * 2.5 : 0, bolts, 1);
      } else {
      const su = Math.max(0, (q - 0.32) / 0.68), off = DG.R * 1.18 * su * su * (3 - 2 * su), jit = q < 0.32 ? Math.sin(pt * 90) * 1.5 * (q / 0.32) : 0;
      ctx.save(); ctx.beginPath(); ctx.arc(dx + DG.cx * k0, dy + DG.cy * k0, DG.R * k0, 0, Math.PI * 2); ctx.clip();    
      for (const [nm, pos, sg] of [['_leafL', DG.l, -1], ['_leafR', DG.r, 1]]) { const lf = IMG[D2K + nm]; if (!lf) continue; const x = dx + (pos[0] + sg * off + jit) * k0, y = dy + pos[1] * k0;
        ctx.save(); ctx.globalAlpha = 0.45; ctx.filter = 'brightness(0)'; ctx.drawImage(lf, x + sg * 10 * k0, y + 14 * k0, lf.width * k0, lf.height * k0); ctx.restore();   
        ctx.drawImage(lf, x, y, lf.width * k0, lf.height * k0); } ctx.restore(); }
    } else if (P.pre && pt < P.pre) {   
      const port = L.kind === 'port', shut = true,     f0 = shut ? (port && IMG.vd_closed_port ? IMG.vd_closed_port : IMG.vd_closed) : (port && IMG.vd_ajar_port ? IMG.vd_ajar_port : IMG.vd_ajar), cxr = port && IMG.vd_closed_port ? WP[0] : 0.5, cyr = port && IMG.vd_closed_port ? WP[1] : 0.497;
      const k0 = Math.max(cw / f0.width, chh / f0.height) * (1.02 + 0.05 * pt / P.pre), dx = cw / 2 - cxr * f0.width * k0, dy = chh / 2 - cyr * f0.height * k0; ctx.drawImage(f0, dx, dy, f0.width * k0, f0.height * k0);
      if (shut && IMG.vd_wheel && !(port && IMG.vd_closed_port && !WP[2])) { const wu = Math.min(1, pt / (P.pre * 0.85)), ang = (wu * wu * (3 - 2 * wu)) * Math.PI * 2.5, wr = (port && IMG.vd_closed_port ? WP[2] : 178 / 1672) * f0.width * k0; ctx.save(); ctx.translate(cw / 2, chh / 2); ctx.rotate(ang); ctx.drawImage(port && IMG.vd_closed_port && IMG.vd_wheel_port ? IMG.vd_wheel_port : IMG.vd_wheel, -wr, -wr, wr * 2, wr * 2); ctx.restore(); }
      const fl = (pt - (P.pre - 0.15)) / 0.15; if (fl > 0) { ctx.fillStyle = `rgba(255,238,190,${Math.min(1, fl)})`; ctx.fillRect(0, 0, cw, chh); }   
    } else {
    const PO = L.kind === 'port' && IMG.ve_front_port, f = DG ? IMG[D2K + '_open'] : PO ? IMG.ve_front_port : IMG.ve_front, OP = DG ? [DG.cx / f.width, DG.cy / f.height, DG.ro / f.width] : PO ? [0.518, 0.513, 0.314] : [0.498, 0.515, 0.17], k = Math.max(cw / f.width, chh / f.height) * ((DG ? 1.07 : 1) + (DG && gdReady() ? (L.kind === 'port' ? 1.25 : 3.4) : PO ? 1.6 : 2.7) * ez)    , ox = OP[0] * f.width, oy = OP[1] * f.height, po = DG && L.kind === 'port' && gdReady(), bx1 = cw / 2 - ox * k, bx0 = po ? bx1 * ease3(u / 0.5) : bx1;       
    if (OP[2] * f.width * k < Math.hypot(cw, chh)) ctx.drawImage(f, bx0, chh / 2 - oy * k, f.width * k, f.height * k);
      if (DG && gdReady() && po && u < 0.4) drawGD(DG, bx0, chh / 2 - oy * k, k, 136 + 32 * ease3(u / 0.38), 1); else if (DG && gdReady() && OP[2] * f.width * k < Math.hypot(cw, chh) * 1.4) { if (IMG.gring && IMG.gd42d) { drawGD(DG, bx0, chh / 2 - oy * k, k, 168, 0, 'gring'); drawGD(DG, bx0, chh / 2 - oy * k, k, 168, 1 - ease3((u - 0.72) / 0.28), 'gd42d'); } else drawGD(DG, bx0, chh / 2 - oy * k, k, 168, 1); } else if (DG && swingReady() && OP[2] * f.width * k < Math.hypot(cw, chh) * 1.4) drawSwing(DG, bx0, chh / 2 - oy * k, k, 7, 0, null, 1);
      if (!DG && P.pre && pt - P.pre < 0.3) { ctx.fillStyle = `rgba(255,238,190,${Math.max(0, 1 - (pt - P.pre) / 0.3)})`; ctx.fillRect(0, 0, cw, chh); } }   
    ctx.restore(); }
  if (G.door && DOORCLIP) {   
    const v = DOORCLIP, a = G.door.out ? Math.max(0, 1 - (performance.now() / 1000 - G.door.out) / 0.4) : Math.min(1, (performance.now() / 1000 - G.door.t0) / 0.25);
    if (v.videoWidth) { ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = '#000'; ctx.fillRect(-OX / S, -OY / S, VW / S, VH / S); const vb = IMG.bgVaultWide; if (vb && L.kind !== 'port') ctx.drawImage(vb, -OX / S, -OY / S, VW / S, VH / S);
      const k = L.kind === 'port' ? Math.max(VW / v.videoWidth, VH / v.videoHeight) / S : (VH / v.videoHeight) / S, w = v.videoWidth * k, h = v.videoHeight * k;
      ctx.drawImage(v, (VW / S - w) / 2 - OX / S, (VH / S - h) / 2 - OY / S, w, h); ctx.restore(); } }
  { const t = performance.now() / 1000;
  }
  part(drawBit); part(drawNumFly); part(drawStepSum);
  if (G.banner) { const b = G.banner, BX = !__rac.on() || G.vault || G.goldT ? L.w / 2 : L.w * 0.46; ctx.globalAlpha = Math.min(1, b.a); const side = L.kind !== 'port' && !G.vault && L.pick, bcx = side ? grid().x + grid().size / 2 : BX, wside = side ? (bcx - (L.pick.x + L.pick.w) - 8) * 2 : Infinity;     const low = G.swing && !G.vault && b.im !== 't_maxwin', bcy = L.kind === 'wide' && b.im === 't_maxwin' && G.vault ? L.h * 0.43 : L.kind === 'port' ? L.h * (low ? (__rac.phoneAct() || b.up ? (b.up = 0.212) : 0.505) : 0.42) : L.h * (low ? 0.285 : 0.38), rr0 = (b.small ? 0.7 : (IMG[b.im] ? IMG[b.im].height / IMG[b.im].width / 2 : 0.21) + 0.05), wcap = L.kind !== 'port' && L.counter ? (L.counter[1] - 6 - (L.kind === 'mini' ? 14 : 32) * (b.im === 't_maxwin' ? 1.75 : 1) * 1.1 - bcy) / rr0 / 0.85 : Infinity, w = Math.min(L.w * (L.kind === 'port' ? 0.92 : 0.62), wcap, wside) * (b.small ? 0.4 : (b.sc || 1) * (low && L.kind !== 'port' ? 0.86 : 1)) * (0.85 + 0.15 * backOut(Math.min(1, b.k)));     if (b.im === 't_maxwin' && G.vault && L.kind !== 'mini') __rac.rise(ctx, bcx, bcy - w * IMG[b.im].height / IMG[b.im].width * 0.5 + w * (L.kind === 'port' ? 0.17 : 0.13), w * (L.kind === 'port' ? 0.52 : 0.38), G, coinPic); centre(IMG[b.im], bcx, bcy, w); const sy = bcy + w * (b.small ? 0.7 : (IMG[b.im] ? IMG[b.im].height / IMG[b.im].width / 2 : 0.21) + (low && L.kind !== 'port' ? -0.04 : 0.05)), fs0 = (L.kind === 'mini' ? 14 : 32) * (b.im === 't_maxwin' ? (L.kind === 'port' ? 1.8 : 1.75) : 1); if (b.count) { const u = Math.max(0, Math.min(1, (performance.now() / 1000 - b.count.t0) / b.count.d)); if (u > 0 && !b.stamped) { b.stamped = true; b.k = 0.35; } b.s = b.sFin || b.s; }    
    if (b.glints && IMG.glint_spark) { const a = performance.now() / 1000 - b.glints, GP = [[0.2, 0.22], [0.33, 0.3], [0.47, 0.27], [0.63, 0.29], [0.8, 0.28]], ih = IMG[b.im] ? w * IMG[b.im].height / IMG[b.im].width : w * 0.5; ctx.save(); ctx.globalCompositeOperation = 'lighter'; GP.forEach(([gx, gy], q) => { const u = (a - q * 0.22) % 1.3; if (a < q * 0.22 || u > 0.4) return; const s2 = Math.sin(Math.PI * u / 0.4); ctx.globalAlpha = s2; const gs = w * 0.11 * (0.6 + 0.6 * s2); ctx.translate(bcx - w / 2 + gx * w, bcy - ih / 2 + gy * ih); ctx.rotate(u * 2); ctx.drawImage(IMG.glint_spark, -gs / 2, -gs / 2, gs, gs); ctx.setTransform(ctx.getTransform()); ctx.rotate(-u * 2); ctx.translate(-(bcx - w / 2 + gx * w), -(bcy - ih / 2 + gy * ih)); }); ctx.restore(); ctx.globalAlpha = Math.min(1, b.a); }   
    if (b.s) { ctx.save(); ctx.font = FONT(fs0); const tw0 = ctx.measureText(b.sFin || b.s).width; ctx.restore(); const VR = G.vault && L.kind !== 'port' ? vaultLayout() : null, room = VR && VR.stack ? (bcx - VR.rail[0] - VR.rail[2] - 8) * 2 : Infinity;     const pw = Math.min(tw0 + fs0 * 2.2, L.w * 0.96, room), ph = fs0 * (b.im === 't_maxwin' ? 1.62 : 2); b.fit = pw - fs0 * 1.4; plate9(bcx - pw / 2, sy - ph * 0.55, pw, ph, true); }    
    if (b.s) text(b.s, bcx, sy, fs0, '#fff3c4', 'center', undefined, b.fit || 0); ctx.globalAlpha = 1; }
  if (G.all4) { const q4 = G.all4, a = performance.now() / 1000 - q4.t; if (a > 6 || G.busy || G.vault || G.replay) G.all4 = null;    
    else if (a > 0 && !modal()) { const g = grid(), f = L.kind === 'port' ? 1 : L.kind === 'mini' ? 0.46 : 0.98, pw = Math.min(g.size * 1.02, 330 * f), ph = 150 * f, cx = g.x + g.size / 2, cy = g.y + g.size * 0.5, k = a < 0.18 ? 0.8 + 0.2 * backOut(a / 0.18) : 1; ctx.save(); ctx.globalAlpha = Math.min(1, a / 0.12, (6 - a) / 0.3); ctx.translate(cx, cy); ctx.scale(k, k); plate9(-pw / 2, -ph / 2, pw, ph, true);
      text('ALL 4 REELS SPIN', 0, -ph * 0.27, 29 * f, GOLD, 'center', '#0a0703', pw * (L.kind === 'mini' ? 0.8 : 0.88)); text('REEL ' + (q4.c + 1) + ' IS YOUR REEL:', 0, -ph * 0.03, 19 * f, CREAM, 'center', '#0a0703', pw * 0.88); text(keyNote(q4.c), 0, ph * 0.14, 19 * f, CREAM, 'center', '#0a0703', pw * 0.88); text(dialUpNote(q4.c) + (L.kind === 'mini' ? '' : ' ON ANY LINE THROUGH IT'), 0, ph * 0.31, 19 * f, CREAM, 'center', '#0a0703', pw * 0.88); ctx.restore(); } }
  panels();
  if (G.note) { const a = performance.now() / 1000 - G.note.t; if (a > 5 && G.note.once) G.note = null; else { const port = L.kind === 'port', q = L.kind === 'mini' ? 11 : port ? 17 : 22, mw = L.w * (port ? 0.86 : 0.6); ctx.save(); ctx.font = FONT(q); const nl = G.note.s.split('|'), pw = Math.min(mw, Math.max(...nl.map((s) => ctx.measureText(say(s)).width)) + q * 3.4), ph = q * (1.6 + 1.4 * nl.length); ctx.globalAlpha = Math.min(1, a / 0.2, G.note.once ? (5 - a) / 0.4 : 1); plate9(L.w / 2 - pw / 2, L.h * 0.42 - ph / 2, pw, ph, true); nl.forEach((s, k) => text(s, L.w / 2, L.h * 0.42 + (k - (nl.length - 1) / 2) * q * 1.4, q, '#fff3c4', 'center', undefined, pw - q * 2.4)); ctx.restore(); } }    
  if (G.fatal) { ctx.fillStyle = 'rgba(0,0,0,0.8)'; ctx.fillRect(0, 0, L.w, L.h); text(G.fatal.slice(0, 60), L.w / 2, L.h / 2, L.kind === 'mini' ? 9 : 16, '#ff9a8a'); }
  ctx.restore();
}
let last = performance.now();
 
 
const COL = { at: null, c: null, p: [[1755, 235], [1788, 346], [1770, 346], [1768, 352], [1768, 374], [1774, 378], [1774, 800], [1765, 806], [1764, 822], [1770, 828], [1770, 838], [1752, 848], [1751, 862], [1758, 870], [1735, 900], [1920, 900], [1920, 235]] };
function colTake() { COL.on = false; if (!COL.at || !__rac.on()) return; const [k, ox] = COL.at, x = Math.floor((ox + 1735 * k) * DPR), y = Math.max(0, Math.floor((COL.at[2] + 235 * k) * DPR)), w = canvas.width - x, h = Math.min(canvas.height, Math.ceil((COL.at[2] + 900 * k) * DPR)) - y; if (w < 4 || h < 4 || ctx.canvas !== canvas) return; const c = COL.c || (COL.c = moving(document.createElement('canvas'))); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } const q = c.getContext('2d'); q.globalCompositeOperation = 'copy'; q.drawImage(canvas, x, y, w, h, 0, 0, w, h); COL.on = [x, y]; }
function colPut() { if (!COL.on) return; const [k, ox, oy] = COL.at; ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.beginPath(); COL.p.forEach(([x, y], i) => ctx[i ? 'lineTo' : 'moveTo']((ox + x * k) * DPR, (oy + y * k) * DPR)); ctx.clip(); ctx.drawImage(COL.c, ...COL.on); ctx.restore(); }
const WARM = []; let warmAt = 0; const warmDoor = () => { if (!bdReady()) return; WARM.length = 0; for (const q of BDP) { const c = BDC[(q.im || 'shut') + BDLOCK()]; if (c) WARM.push(c.c, c.sh); } WARM.push(...Object.values(D3T).filter((q) => q && q.width), IMG.d3_wheel, IMG.d3_lock, IMG.d3_padlock, IMG.coin_turn); };
function frame(now) {
  const gap = now - last, dt = Math.min(0.1, gap / 1000); last = now; const t = now / 1000; if (!G.busy && warmAt !== (G.endT || 1) && t - (G.endT || 0) > 0.3 && G.doorPics) { warmAt = G.endT || 1; warmDoor(); }
  for (const tw of [...tweens]) { tw.t += dt; const u = Math.min(1, tw.t / tw.d); try { tw.fn(u); } catch (e) { slip(e); } if (u >= 1) { tweens.delete(tw); tw.res(); } }
  if (RIGON) { if (dt > 0.05) { rigStep(dt / 2, t - dt / 2); rigStep(dt / 2, t); } else rigStep(dt, t); G.dialSpin = RIG.dial; } else if (G.spinning.some(Boolean)) G.dialSpin += dt * 6;
  if (G.banner) { G.banner.k += dt * 3; }
  const miss = missing(gap, now), probe = miss && EASE.lv < SHARP.length - 1 && ++EASE.n % 17 === 0; if (probe) flushed(); const w0 = performance.now(); if (WARM.length && !G.busy) { const im = WARM.shift(); if (im && im.width) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(im, 0, 0, im.width / 4, im.height / 4); } }
  try { draw(t, dt); } catch (e) { unwind(ctx = ctxMain, 0); slip(e); if (!barDone) part(() => { ctx.setTransform(DPR, 0, 0, DPR, 0, 0); ctx.save(); ctx.translate(OX, OY); ctx.scale(S, S); hud(); ctx.restore(); }); }   if (probe) flushed(); easeOff(probe ? performance.now() - w0 : null, miss, now);
  if (eyes < 0) { if (LATE.ok && !document.getElementById('load')) { eyes = t + 2; watch(canvas, Object.values(IMG), () => (RGS_ON ? { bet: bet(), cur: G.cur, turbo: G.turbo, deposit: G.deposit } : { balance: G.balance, betI: G.betI, turbo: G.turbo, dial: G.dial, deposit: G.deposit }), () => { G.dead = true; G.auto = false; return RGS_ON ? 'YOUR ROUND IS SAVED' : ''; }); } } else if (t > eyes) { eyes = t + 2; if (!G.busy) look(); }
}
 
let eyes = -1, slips = 0; const slip = (e) => { if (slips++ < 5) console.warn('picture skipped:', e && e.message); }, loop = (now) => { requestAnimationFrame(loop); try { frame(now); } catch (e) { slip(e); } };
{ const b = RGS_ON ? null : back(); if (b) { G.balance = b.balance; G.betI = b.betI; G.turbo = b.turbo; G.dial = b.dial; G.keyAt = b.dial ?? G.keyAt; G.deposit = b.deposit; } }
requestAnimationFrame(loop);


function modal() { return G.info || G.menu || G.replay || G.picker || G.autoP || G.blocked; }    
const pt = (e) => { const r = canvas.getBoundingClientRect(); return [((e.clientX - r.left) - OX) / S, ((e.clientY - r.top) - OY) / S]; };
function stopAll() { if (J.disabledSlamstop) return; G.taps.push({ all: true, t: performance.now() / 1000 - G.spinT }); }
canvas.addEventListener('pointerdown', (e) => {
  if (G.door && DOORCLIP) { DOORCLIP.currentTime = DOORCLIP.duration || 99; return; }   
  let [x, y] = pt(e); const ox = modal() ? 0 : HUDX(), oy = modal() ? 0 : HUDY(); for (const r of [...REGIONS].reverse()) if (inRegion(r, x - ox, y - oy)) { if (held() && !modal() && /^(minus|plus|bonus|deposit|reelcard|reellist)$/.test(r.id)) return; r.fn(); return; }
  const g = grid();   
  { const fx = g.x + g.size / 2, fy = g.y + g.size / 2; x = (x - fx - CAM.x * 0.25 - (PULL.v < 1 && L.kind === 'port' ? (L.w / 2 - (door().x + door().w / 2)) * (1 - PULL.v) / 0.14 : 0)) / (CAM.z * PULL.v) + fx; y = (y - fy - CAM.y * 0.25) / (CAM.z * PULL.v) + fy; }   
  if (!held() && !G.vault && small()) { if (x >= g.x && x < g.x + g.size && y >= g.y - g.c * 0.9 && y <= g.y + g.size) { G.picker = true; return; } } else if (!held() && !G.vault) { const k = reelTouch().findIndex((r) => inRegion(r, x, y)); if (k >= 0) { pickReel(k); return; } }
  if (G.busy && !J.disabledSlamstop && G.spinning.some(Boolean)) {
    const tt = performance.now() / 1000 - G.spinT;
    if (x >= g.x && x < g.x + g.size && y >= g.y - L.dialR * 2 && y <= g.y + g.h) G.taps.push({ col: Math.floor((x - g.x) / g.c), t: tt });
    else { const next = [...Array(g.n).keys()].find((c) => colSpinning(c)); if (next !== undefined) G.taps.push({ col: next, t: tt }); }
  }
});
addEventListener('keydown', (e) => { if (e.code === 'Space') { e.preventDefault(); if (!e.repeat && !away() && !document.getElementById('load')) soundTouch(true, false); if (e.repeat || modal() || J.disabledSpacebar || document.getElementById('load')) return; if (!G.busy) playRound(); else stopAll(); } });
const colSpinning = (c) => { const n = G.n; for (let r = 0; r < n; r++) if (G.spinning[r * n + c]) return true; return false; };


const LIBS = {};
async function getLib(m) { if (RGS_ON) return { cost: COST[m] || 1 };   if (!LIBS[m]) { const lib = await (await fetch(`./math/${m}.json`)).json(); let cum = 0; lib.cum = lib.books.map((b) => (cum += Number(b.weight))); lib.total = cum; LIBS[m] = lib; } return LIBS[m]; }
const pickBook = (lib) => { if (FORCE_BOOK) return lib.books.find((b) => b.id === FORCE_BOOK) || lib.books[0]; const r = Math.random() * lib.total; let lo = 0, hi = lib.cum.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (lib.cum[m] <= r) lo = m + 1; else hi = m; } return lib.books[lo]; };


const COLORS = ['#e0242a', '#1fae5a', '#f6ecd0', '#ffd23a', '#ffc62a', '#ffd23a', '#8a8f96'];

const FX_SET = { 4: [0, 1, 2, 3, 8, 9], 6: [4, 5, 6, 7, 8, 9], 8: [4, 5, 8, 9, 8, 9], 0: [10, 10, 0, 8], 1: [11, 11, 1, 8] };
function burst(i, v, k = 9) {
  const g = grid(), cx = g.x + (i % g.n) * g.c + g.c / 2, cy = g.y + Math.floor(i / g.n) * g.ch + g.ch / 2;
  if (RIGON && IMG.fx0) { const set = FX_SET[v] || [0, 1, 4, 5, 8, 9], floor = g.y + g.h + g.c * 0.08;
    for (let q = 0; q < k + 3; q++) { const f = set[(q * 7 + i) % set.length], spark = f === 8 || f === 9, a = -Math.PI / 2 + (Math.random() - 0.5) * 2.4, sp = (spark ? 260 : 120) + Math.random() * 180;
      G.parts.push({ fx: f, spark, x: cx, y: cy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, rot: Math.random() * 6.28, vr: (Math.random() - 0.5) * 18, sz: g.c * (spark ? 0.3 : 0.12 + Math.random() * 0.12), t: 0, life: spark ? 0.35 + Math.random() * 0.2 : 1.1 + Math.random() * 0.5, floor, hits: 0 }); }
    return; }
  for (let q = 0; q < k; q++) { const a = Math.random() * 6.28, s = 60 + Math.random() * 140; G.parts.push({ x: cx, y: cy, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 100, r: g.c * (0.04 + Math.random() * 0.05), t: 0, life: 0.5 + Math.random() * 0.35, col: COLORS[v] || '#ffd23a' }); }
}

function reelLast(times, n, taps) {
  const K = dispDial(); if (K == null || G.vault || n !== 4) return times;
  const tapped = new Set(taps.filter((q) => !q.all).map((q) => q.col)), all = taps.some((q) => q.all);    
  const sorted = [...times].sort((a, b) => a - b), order = [...Array(n).keys()].filter((c) => c !== K).concat(K), out = times.slice();
  if (!all) order.forEach((c, k) => { if (!tapped.has(c) && c !== K) out[c] = sorted[k]; });
  if (!tapped.has(K) || all) out[K] = Math.max(...out.filter((_, c) => c !== K)) + 0.25;
  return out;
}

function newStrips(n) { const kd = dispDial(), kr = kd == null ? 0 : [0.218, 0.148, 0.101, 0.076][kd] * 0.9, pr = (G.deposit ? 0.02 : 0.012) * 0.9; G.strips = Array.from({ length: n }, (_, c) => Array.from({ length: 40 }, () => { const r = Math.random(); return n === 4 && c === kd && r < kr ? KEY : r > 1 - pr ? PADLOCK : Math.floor(Math.random() * 5); })); G.stripN = (G.stripN || 0) + 1; }
 
function rollOn() { if (G.vault || cells.length !== 16) return; G.pre = true; G.n = 4; G.taps = []; G.ladder = null; G.lamps = 0; G.win = 0; cells.forEach((c) => { c.lock = 0; c.glow = 0; c.wt = 0; }); G.spinT = performance.now() / 1000; newStrips(4); G.spinning = Array(16).fill(true); }
function rollOff() { if (!G.pre) return; G.pre = false; G.spinning = G.spinning.map(() => false); }
 
function respinAt(loose, k) { const n = Math.max(1, (G.chain || 1)), t = loose <= 2 ? 0.74 : n <= 2 ? 0.46 + 0.04 * k : 0.19; return G.turbo ? t * 0.6 : t; }
const clk = (s) => { (G.clk = G.clk || []).push([s, Math.round(performance.now())]); };    
async function spinCells(which, values, tapsOk = true) {
  if (G.slam && !G.slam.open) { G.slam.open = performance.now() / 1000; sfx('door', 0.7, 0.8); sfx('padlock', 0.5, 0.9); }    
  const n = G.n, pre = G.pre && n === 4 && which.length === 16; if (!pre) { rollOff(); G.taps = []; G.spinT = performance.now() / 1000; newStrips(n); } G.pre = false;
   
  const got = pre ? performance.now() / 1000 - G.spinT : 0, late = (ts) => { if (got < 0.3) return ts; const lo = Math.min(...ts); return ts.map((x) => Math.max(x, got + 0.2 + (x - lo) * 0.6)); };    
  G.spinning = Array.from({ length: n * n }, (_, i) => which.includes(i));
  const colsUsed = [...new Set(which.map((i) => i % n))].sort((a, b) => a - b), done = new Set(), ps = [];
  await new Promise((res) => {
    const tick = () => {    
      const now = performance.now() / 1000 - G.spinT, times = late(reelLast(stopTimes(n, tapsOk ? G.taps : [], G.turbo), n, tapsOk ? G.taps : []));
      colsUsed.forEach((c, k) => {
        const at = (!tapsOk && !G.vault ? respinAt(which.length, k) : tapsOk ? times[c] : times[k]) / (G.vault ? Math.max(0.8, G.chainK || 1) : 1);   
        if (!done.has(c) && now >= at) {
          done.add(c); const idxs = which.filter((i) => i % n === c);
          rigKick(0.35); sfx('thud', 0.85, 0.94 + c * 0.04); sfx('dial', 0.3, 0.55 + c * 0.04); for (const i of idxs) { G.spinning[i] = false; cells[i].blank = false; cells[i].v = values[which.indexOf(i)]; cells[i].al = 1; cells[i].sc = 1; cells[i].dy = 0; cells[i].z = 1; if (cells[i].v === PADLOCK) clank(i); if (cells[i].v === KEY && !G.vault) G.keyT = performance.now() / 1000; }
          ps.push(tween(260, (u) => { const z = u < 0.62 ? 1 - easeIn(u / 0.62) : Math.abs(Math.sin((u - 0.62) / 0.38 * Math.PI)) * 0.12 * (1 - u); for (const i of idxs) { cells[i].z = z; cells[i].sc = u > 0.62 && u < 0.75 ? 1.06 - (u - 0.62) * 0.4 : 1; } }));
        }
      });
      if (done.size === colsUsed.length && G.zero) { G.zero = false; const r0 = G.rid, near = values.includes(KEY); setTimeout(() => { if (G.rid === r0) __rac.lose(near, r0); }, 200); }    
      if (done.size === colsUsed.length) res(); else setTimeout(tick, 16);
    }; tick();
  });
  await Promise.all(ps); cells.forEach((c) => { c.dy = 0; c.z = 0; c.sc = 1; });
}
function clank(i) {   
  rigKick(1); sfx('padlock', 0.8, 1 + (G.lamps || 0) * 0.06);
  if (!G.vault) { G.lamps = Math.min(3, G.lamps + 1); (G.lampT = G.lampT || [])[G.lamps - 1] = performance.now() / 1000; } burst(i, 6, 6);
  tween(320, (u) => { cells[i].sc = 1 + 0.3 * Math.sin(Math.PI * u) * (1 - u); });
}
const moneyOf = (tenths) => (tenths / 10) * bet();
const lineSum = (x, ladder) => { const K = dispDial(), thr = !G.vault && K != null && LINES4[x.line] && LINES4[x.line].some((c) => c % 4 === K) ? (G.mult || 1) : 1, fac = thr * (ladder || 1);    
  const thru = thruDial(x); return sumWords(thru ? thr : 1, ladder) + money(moneyOf(x.pay)); };
function sumWords(d, r) { const q = [d > 1 ? 'DIAL X' + d : '', (r || 1) > 1 ? 'RESPIN X' + r : ''].filter(Boolean).join('  '); return q ? q + ' = ' : ''; }    
const thruDial = (x) => { const K = dispDial(); return !G.vault && K != null && LINES4[x.line] && LINES4[x.line].some((c) => c % 4 === K); };
async function litDial(lines) {    
  if (G.vault || !(G.mult >= 1)) return; const x = lines.find(thruDial); if (!x) return; const g = grid(), K = dispDial(), tb = G.turbo ? 0.55 : 1, first = !G.dialLit;
  const now = () => performance.now() / 1000; if (first) { G.dialLit = now(); RIG.dialTgt = (RIG.dialTgt || 0) + Math.PI * 4; RIG.dkv += 5; for (let q = 0; q < 4; q++) setTimeout(() => sfx('dial', 0.45, 1 + q * 0.08), q * 100); setTimeout(() => { sfx('padlock', 0.6, 1.5); rigKick(0.25); }, 420); await new Promise((r) => setTimeout(r, (G.mult > 1 ? 540 : 470) * tb)); } if (G.mult === 1) return;    
  const on = LINES4[x.line].find((c) => c % 4 === K);     G.numFly = { t: now(), d: 0.3 * tb, s: 'X' + G.mult, x0: g.x + g.c * (K + 0.5), y0: g.y - g.c * 0.42, x1: g.x + (on % 4 + 0.5) * g.c, y1: g.y + (Math.floor(on / 4) + 0.5) * g.ch }; sfx('gem', 0.4, 1.5); await new Promise((r) => setTimeout(r, 300 * tb)); }
function drawBit() {    
  const B = G.bitFly, im = IMG.dbit; if (!B || !im) return; const a = performance.now() / 1000 - B.t; if (a < 0) return; if (a > 1.1) { G.bitFly = null; return; }
  const g = grid(), z = g.c * (0.75 + 0.75 * Math.min(1, a / 0.7)), x = B.x + B.vx * a, y = B.y - g.c * 3.4 * a + g.c * 11 * a * a, ht = z * im.height / im.width; ctx.save(); ctx.globalAlpha = 0.45; ctx.filter = 'brightness(0)'; ctx.translate(x + z * 0.1, y + z * 0.16); ctx.rotate(B.r + B.vr * a); ctx.drawImage(im, -z / 2, -ht / 2, z, ht); ctx.restore(); ctx.save(); ctx.translate(x, y); ctx.rotate(B.r + B.vr * a); ctx.drawImage(im, -z / 2, -ht / 2, z, ht); ctx.restore(); }
function drawNumFly() { const f = G.numFly; if (!f) return; const a = performance.now() / 1000 - f.t, u = Math.min(1, a / f.d), e = u * u * (3 - 2 * u), z = L.cell * (0.42 + 0.22 * Math.sin(Math.PI * Math.min(1, u))); if (a > f.d + 0.5) { G.numFly = null; return; } ctx.save(); ctx.globalAlpha = Math.max(0, Math.min(1, (f.d + 0.5 - a) / 0.18, (u - 0.2) / 0.2)); text(f.s, f.x0 + (f.x1 - f.x0) * e, f.y0 + (f.y1 - f.y0) * e, z * (a > f.d && a < f.d + 0.16 ? 1.25 : 1), GOLD, 'center', '#0a0703'); ctx.restore(); }
 
async function stepTogether(lines, pay, ladder) {
  G.stepSum = null; G.ladderS = G.ladder;
  const g = grid(), start = G.winT, cap = G.capT == null ? Infinity : G.capT, to = Math.min(cap, start + pay), now = performance.now() / 1000, n = Math.min(5, G.chain - 1), all = lines.every(thruDial) && G.mult > 1, q0 = G.turbo ? 0.5 : 1, sleep = (ms) => new Promise((r) => setTimeout(r, ms * q0)); G.lineT = now; G.winSet = new Set();
  for (const x of lines) x.cells.forEach((i, k) => { const c = cells[i]; c.glow = 1; c.lock = 1; if (!G.winSet.has(i)) { c.wt = now + (RIGON ? k * 0.05 + (n ? 0 : lines.indexOf(x) * 0.14) : 0); c.hs = n >= 2 && RIGON; } G.winSet.add(i); });
  sfx('gem', Math.min(1, 0.55 + n * 0.12), 1 - n * 0.06); lampKick(0.25 + 0.2 * n); rigKick(0.4 + 0.35 * n); if (n >= 2) { if (to >= 100) G.shake = now; RIG.seq = { t: now, amp: 0.7 + 0.25 * n, gap: 0.05 }; sfx('thud', 0.4 + 0.12 * n, 0.8 - n * 0.05); for (let k = 0; k < Math.min(4, n + 1); k++) setTimeout(() => sfx('padlock', 0.5, 0.7 + k * 0.07), k * 60); }
  const xs = [...G.winSet].map((i) => g.x + (i % 4 + 0.5) * g.c), ys = [...G.winSet].map((i) => g.y + (Math.floor(i / 4) + 0.5) * g.ch), s0 = lines.length === 1 ? lineSum(lines[0], ladder) : sumWords(lines.some(thruDial) ? G.mult : 1, ladder) + money(moneyOf(pay));
  G.stepSum = { t: now, d: Math.max(0.75, 1.0 * q0), n, s: money(moneyOf(to - start)), x: lines.length === 1 ? (Math.min(...xs) + Math.max(...xs)) / 2 : g.x + g.size / 2, y: lines.length === 1 ? (Math.min(...ys) + Math.max(...ys)) / 2 : g.y + g.h / 2, z: g.c * (0.42 + 0.07 * n), note: s0 }; const rid0 = G.rid;
  await sleep(110); if (G.rid === rid0) { G.winT = to; G.win = Math.max(G.win, moneyOf(to)); } await sleep(n ? 490 : 740);    
  if (to >= cap && !G.capShown) { G.capHit = G.capShown = true; G.stepSum = null; capNote(start, pay, cap); await sleep(1300); await maxWinMoment(); }
  tween(180, (u) => { for (const c of cells) c.glow = Math.max(0, c.glow - u); }); G.winSet = null; G.rods = null; G.chainK = 1; }
function drawStepSum() {    
  const now = performance.now() / 1000, f = G.stepSum, a = f ? now - f.t : 0; if (f && a > f.d + 0.25) { G.stepSum = null; return; } if (L.kind === 'mini') { if (f && a > 0.1) G.sumLine = { s: f.note, t: now }; return; }
  let note = '', amt = '', z = L.F.val * 0.95, fu = 0, pop = 1; const cp = G.capSum;
  if (cp && !cp.hide) { note = cp.note; amt = cp.amt; z *= 1.1; pop = now - cp.t < 0.25 ? 1 + 0.25 * Math.sin(Math.PI * (now - cp.t) / 0.25) : 1; }
  else if (f) { if (a < 0.1) return; note = f.note; amt = f.s; z = L.F.val * (1.05 + 0.07 * f.n); fu = Math.max(0, Math.min(1, (a - f.d) / 0.25)); pop = a < 0.3 ? 1 + 0.12 * Math.sin(Math.PI * (a - 0.1) / 0.2) : 1; }
  else { const sl = !(G.vault && VNEW) && sumNow(); if (!sl) return; note = sl; amt = sl.replace(/^.* = |^THIS LINE /, ''); }
  if (!cp || cp.hide) note = note.includes(' = ') ? note.replace(/ = [^=]*$/, '').replace('THIS LINE ', '') : '';
  const g = grid(), y0 = L.kind === 'port' ? L.h - L.w * IMG.counter.height / IMG.counter.width : L.counter[1]; if (L.kind !== 'port' && !G.vault) { const room = y0 + 6 - (g.y + g.h + 3); z = Math.min(z, room / 2.3); } const nz = Math.max(13 / S, z * 0.52);     ctx.save(); ctx.font = FONT(z); let w = ctx.measureText(amt).width + z * 1.6; if (note) { ctx.font = FONT(nz); w = Math.max(w, ctx.measureText(note).width + nz * 2.6); } ctx.restore(); w = Math.min(Math.max(w, z * 4), L.w * 0.94);
  const h = z * 1.7 + (note ? nz * 1.15 : 0), cx = Math.max(w / 2 + 6, Math.min(L.w - w / 2 - 6, g.x + g.size / 2)), cy = L.kind === 'port' ? Math.min(y0 + L.w * 0.09 - h / 2, y0 + 4) : G.vault ? y0 + 8 - h / 2 : g.y + g.h + h / 2 + 3, W = G.winAt || [cx, cy], e = 0, sc = pop;    
  ctx.save(); ctx.globalAlpha = Math.min(1, (1 - fu) / 0.3); ctx.translate(cx + (W[0] - cx) * e, cy + (W[1] - cy) * e); ctx.scale(sc, sc); plate9(-w / 2, -h / 2, w, h, true); if (note) text(note, 0, -h / 2 + nz * 1.25, nz, CREAM, 'center', '#0a0703', w - nz * 1.8); text(amt, 0, note ? h / 2 - z * 0.78 : z * 0.05, z, GOLD, 'center', '#0a0703', w - z * 1.1); ctx.restore(); }
 
function rodPic() { if (rodPic.c) return rodPic.c; const im = IMG.bolt; if (!im) return null; const H = im.height, b0 = im.width * 0.03, b1 = im.width * 0.83, bw = b1 - b0, c = document.createElement('canvas'); c.width = Math.round(bw * 6 + im.width - b1); c.height = H; const x = c.getContext('2d'); x.drawImage(im, b1, 0, im.width - b1, H, c.width - (im.width - b1), 0, im.width - b1, H);
  for (let k = 0; k < 6; k++) { const r = c.width - (im.width - b1) - k * bw; x.save(); if (k % 2) { x.translate(r - bw, 0); x.scale(-1, 1); x.drawImage(im, b0, 0, bw, H, -bw, 0, bw + 1, H); } else x.drawImage(im, b0, 0, bw, H, r - bw, 0, bw + 1, H); x.restore(); } return (rodPic.c = c); }
const rodEnds = (x) => { const Q = LINES4[x.line], K = dispDial(), at = x.cells.map((c) => Q.indexOf(c)), k = thruDial(x) ? Q.findIndex((c) => c % 4 === K) : at[0]; return [Q, Math.min(...at, k), Math.max(...at, k), k, at]; };
function drawRods(t) { const D = G.rods, im = D && !G.vault && !G.spinning.some(Boolean) && t - D.t < 6 ? rodPic() : null; if (!im) return; const g = grid(), th = g.c * 0.17, pt = (c) => [g.x + (c % 4 + 0.5) * g.c, g.y + (Math.floor(c / 4) + 0.5) * g.ch], u = Math.min(1, (t - D.t) / 0.22), e = 1 - (1 - u) * (1 - u), paid = new Set(D.L.flatMap((x) => x.cells));
  for (const x of D.L) { const [Q, i0, i1] = rodEnds(x), A = pt(Q[i0]), B = pt(Q[i1]), len0 = Math.hypot(B[0] - A[0], B[1] - A[1]), an = Math.atan2(B[1] - A[1], B[0] - A[0]), out = g.c * 0.42, l0 = paid.has(Q[i0]) ? out : g.c * 0.12, l1 = paid.has(Q[i1]) ? out : g.c * 0.12, len = (len0 + l0 + l1) * e, sw = Math.min(im.width, len / th * im.height);
    ctx.save(); ctx.beginPath(); ctx.rect(g.x, g.y, g.size, g.h); ctx.clip(); ctx.translate(A[0], A[1]); ctx.rotate(an); ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = g.c * 0.06 * S; ctx.shadowOffsetY = g.c * 0.04 * S; ctx.drawImage(im, im.width - sw, 0, sw, im.height, -l0, -th / 2, sw * th / im.height, th); ctx.restore(); }
  for (const c of paid) { const cl = cells[c], a = cl && cl.wt ? t - cl.wt : -1; if (!cl || (a >= 0 && a < 1.3)) continue; const sm = stoneImg(cl.v), [px, py] = pt(c); if (sm) fitIm(sm, px, py + cl.dy * g.c, g.c * (VSIZE[cl.v] || 0.85) * (cl.sc || 1)); } }
async function showLines(lines, pay, ladder) {
  G.chain = (G.chain || 0) + 1; G.chainK = G.vault || pay >= (G.bigStep || 0) ? 1 : Math.min(1.6, 1 + 0.12 * (G.chain - 1));    
  if (!G.vault) { G.rods = { t: performance.now() / 1000, L: lines, on: new Set(lines.map((x) => { const [Q, , , k] = rodEnds(x); return Q[k]; })) }; await litDial(lines); } if (!G.vault && !G.small) return stepTogether(lines, pay, ladder);
  const g = grid(); let rubyEnd = 0;   
  const start = G.winT, cap = G.capT == null ? Infinity : G.capT, sumP = lines.reduce((a, x) => a + (x.pay || 0), 0) || 1, per = G.capT != null && pay < sumP ? 1 : pay / sumP; let got = 0;        
  if (G.vault && VNEW) {    
    const now0 = performance.now() / 1000; G.lineT = now0; const order = [];
    for (const x of lines) { const cs = x.cracked !== undefined ? x.cells.slice(0, x.len) : x.cells; cs.forEach((i) => { cells[i].glow = 1; cells[i].lock = 1; }); for (const i of (x.cracked || [])) if (!order.includes(i)) order.push(i); }
    sfx('gem', 0.7, 0.9); let run = start, k = 0; const tot = order.reduce((a, i) => a + G.vault.boxes[i] * G.vault.mult, 0), capping = cap !== Infinity && start + tot >= cap; if (capping) musicLevel(0.9);    
    for (const i of order) {
      if (run >= cap) break;
      const full = G.vault.boxes[i] * G.vault.mult, v = Math.min(full, cap - run), was = run; run += v; k++; if (run >= cap && cap !== Infinity) { const r9 = G.rid; setTimeout(() => { if (G.rid === r9) { capNote(was, full, cap); G.win = moneyOf(cap); } }, 340); }
      G.vault.open.add(i); G.vault.openT[i] = performance.now() / 1000; if (G.vault.pos && G.vault.pos[i] && !capping) (G.vfly = G.vfly || []).push({ p: G.vault.pos[i], t0: G.vault.openT[i], s: i % 2 ? 1 : -1 });     G.vault.openN[i] = G.vault.drill; burst(i, 4, 7); cells[i].sc = 1.18; tween(220, (u) => { cells[i].sc = 1 + 0.18 * (1 - u); });
      G.winT = run; if (!(capping && run >= cap)) { const at = run, rid0 = G.rid; setTimeout(() => { if (G.rid === rid0) G.win = Math.max(G.win, moneyOf(at)); }, 340); }     if (!G.hush) sfx('gem', 0.45 + Math.min(0.4, k * 0.03), Math.min(1.8, 0.95 + k * 0.035)); if (v >= 200 && run / 10 >= calmBelow(G.cost || 1)) { lampKick(0.35); G.shake = performance.now() / 1000; }    
      if (capping) { const f = Math.min(1, (run - start) / Math.max(1, cap - start)), fc = run / cap; lampKick(0.25 + 0.6 * f); if (k % 3 === 0 && !G.hush) { G.shake = performance.now() / 1000; rigKick(0.3 + f); }    
        if (fc >= 0.4) { burst(i, 5, 14); burst(i, 4, 10); }
        const out = fc < 0.4 ? 0 : Math.min(4, 1 + Math.floor((fc - 0.4) / 0.14)); if (out > (G.lampsOut || 0)) { G.lampsOut = out; G.lampsOutT = performance.now() / 1000; sfx('padlock', 0.7, 0.45); }
        if (fc >= 0.96 && !G.hush) { G.hush = true; musicLevel(0); } }
      if (capping && run >= cap) { await new Promise((r) => setTimeout(r, 480)); G.goldT = performance.now() / 1000; G.hush = false; { const from = G.win, to = moneyOf(cap), rid1 = G.rid, z0 = performance.now(), up = () => { if (G.rid !== rid1) return; const u = Math.min(1, (performance.now() - z0) / 450); G.win = Math.max(G.win, Math.min(to, even(from + (to - from) * u * (2 - u)))); if (u < 1) requestAnimationFrame(up); else G.win = to; }; up(); } sfx('door', 1, 0.4); sfx('thud', 1, 0.4); [0, 1, 2, 3, 4, 5].forEach((q) => setTimeout(() => sfx('gem', 0.6 + q * 0.06, 0.6 + q * 0.08), q * 150)); G.shake = G.goldT; rigKick(1.6); await new Promise((r) => setTimeout(r, 1900)); G.lampsOut = 0; break; }    
      await wait(capping ? Math.max(110, 900 * Math.pow(0.84, k)) : Math.max(55, 300 * Math.pow(0.86, k)));
    }
    const capNow = cap !== Infinity && run >= cap; if (!capNow) await new Promise((r) => setTimeout(r, 400)); await wait(60);
    G.winT = capNow ? cap : Math.min(cap, start + pay); G.win = moneyOf(G.winT);
    if ((G.capHit || capNow) && !G.capShown) { G.capHit = true; G.capShown = true; await maxWinMoment(); }
    await tween(200, (u) => { for (const c of cells) c.glow = Math.max(0, c.glow - u); }); G.winSet = null; G.rods = null; G.chainK = 1; return; }
  const rowMode = G.vault && VNEW && lines.length > 8, rows = {};    
  if (G.small && !G.vault) {    
    const now = performance.now() / 1000; G.lineT = now; sfx('gem', 0.35, 1.2 + Math.random() * 0.1); let k = 0;
    for (const x of lines) { const cs = x.cells, xs = cs.map((i) => g.x + (i % g.n) * g.c + g.c / 2), ys = cs.map((i) => g.y + Math.floor(i / g.n) * g.ch + g.ch / 2); cs.forEach((i) => { cells[i].glow = 1; cells[i].lock = 1; cells[i].wt = now; cells[i].hs = false; (G.winSet = G.winSet || new Set()).add(i); });    
      const gap = G.turbo ? 0.34 : 0.62, d = (G.turbo ? 0.25 : 0.4) + k * gap, before = start + lines.slice(0, k).reduce((a, q) => a + q.pay, 0), after = before + x.pay, rid0 = G.rid; k++;
      (G.flys = G.flys || []).push({ x: 0, y: 0, s: money(moneyOf(x.pay)), s0: lineSum(x, ladder), quiet: true, plate: true, t: 0, d, size: g.c * 0.3 });
      setTimeout(() => { if (G.rid === rid0) G.win = Math.max(G.win, moneyOf(Math.min(after, start + pay))); }, (d + 0.05) * 1000); }    
    const to = start + pay; await new Promise((r) => setTimeout(r, ((G.turbo ? 0.25 : 0.4) + (k - 1) * (G.turbo ? 0.34 : 0.62) + (G.turbo ? 0.2 : 0.45)) * 1000));
    G.winT = to; G.win = moneyOf(to); await tween(120, (u) => { for (const c of cells) c.glow = Math.max(0, c.glow - u); }); G.winSet = null; G.rods = null; G.chainK = 1; return;
  }
  for (const x of lines) {
    if (start + got >= cap) break;
    const cs = x.cracked !== undefined ? x.cells.slice(0, x.len) : x.cells;
    const now = performance.now() / 1000, bigL = x.pay >= 50; G.lineT = now; sfx('gem', bigL ? 0.9 : 0.6, bigL ? 0.85 : 1 + Math.min(0.3, lines.indexOf(x) * 0.06)); cs.forEach((i, k) => { cells[i].glow = 1; cells[i].lock = 1; cells[i].wt = now + (RIGON ? k * 0.09 : 0); cells[i].hs = bigL && RIGON; });     if (bigL) setTimeout(() => { rigKick(1.2); if (!G.vault) cs.slice(0, 3).forEach((i) => burst(i, cells[i].v === 0 ? 0 : cells[i].v === 1 ? 1 : 4, 3)); }, 250); (G.winSet = G.winSet || new Set()); cs.forEach((i) => G.winSet.add(i));
    const rubyLine = !G.vault && cs.map((i) => IMG['win' + cells[i].v]).find(Boolean);   
    const xs = cs.map((i) => g.x + (i % g.n) * g.c + g.c / 2), ys = cs.map((i) => g.y + Math.floor(i / g.n) * g.ch + g.ch / 2);
    if (COUNTER && !(G.vault && VNEW)) { const K = dispDial(), thr = !G.vault && K != null && LINES4[x.line] && LINES4[x.line].some((c) => c % 4 === K) ? (G.mult || 1) : 1, fac = thr * (ladder || 1), base = x.pay / fac, s0 = lineSum(x, ladder), fac0 = fac;        
      (G.flys = G.flys || []).push({ x: (Math.min(...xs) + Math.max(...xs)) / 2, y: (Math.min(...ys) + Math.max(...ys)) / 2, s: money(moneyOf(x.pay)), s0, quiet: true, plate: true, t: 0, d: (x._fd = Math.max(fac0 > 1 ? (G.turbo ? 0.7 : 1.0) : (G.turbo ? 0.35 : 0.5), ...G.flys.filter((q) => q.plate).map((q) => q.d - q.t + 0.62))), size: g.c * 0.34 }); }    
    for (const q of G.pops) if (q.big) q.t = Math.max(q.t, 0.95);   
    if (!(G.vault && VNEW) && !COUNTER) G.pops.push({ x: (Math.min(...xs) + Math.max(...xs)) / 2, y: (Math.min(...ys) + Math.max(...ys)) / 2, s: money(moneyOf(x.pay)), t: 0, size: g.c * (G.vault ? 0.42 : 0.5), big: true });
    if (x.cracked) for (const i of x.cracked) { G.vault.open.add(i); burst(i, 4, 7);
      if (VNEW) { G.vault.openT[i] = performance.now() / 1000; G.vault.openN[i] = G.vault.drill; const cx = g.x + (i % g.n) * g.c + g.c / 2, cy = g.y + Math.floor(i / g.n) * g.ch + g.ch / 2;
        if (rowMode) { const r = Math.floor(i / g.n), R = rows[r] || (rows[r] = { v: 0, y: cy }); R.v += G.vault.boxes[i] / 10 * G.vault.mult * bet(); } else (G.flys = G.flys || []).push({ x: cx, y: cy, s: money(G.vault.boxes[i] / 10 * G.vault.mult * bet()), t: 0, d: 0.12 + x.cracked.indexOf(i) * 0.26, size: g.c * 0.3, w: g.c * 0.9, hide: true }); } }    
    { const add = Math.min(Math.round((x.pay || 0) * per), cap - start - got); got += add; const from = G.winT, to = start + got; G.winT = to; const rid0 = G.rid, go = () => { if (G.rid !== rid0) return; const f0 = Math.max(from, G.win / bet() * 10); tween(G.vault ? 420 : 300, (u) => { if (G.rid !== rid0) return; G.win = Math.max(G.win, moneyOf(Math.round(f0 + (to - f0) * (1 - (1 - u) * (1 - u))))); }); };     if (rowMode) {} else if (G.vault && VNEW && x.cracked && x.cracked.length) setTimeout(go, (0.12 + (x.cracked.length - 1) * 0.26 + 0.55) * 1000); else if (COUNTER && x._fd != null && !G.vault) { const ms = (x._fd + 0.1) * 1000; G.flyEnd = Math.max(G.flyEnd || 0, performance.now() + ms); setTimeout(go, G.flys.filter((q) => q.plate).length <= 1 ? 120 : Math.max(120, (x._fd - 0.55) * 1000)); }     else go();         if (to >= cap) { G.capHit = true; } }
    if (G.vault || !RIGON) tween(360, (u) => { for (const i of cs) cells[i].sc = 1 + 0.18 * Math.sin(Math.PI * u); }); if (rubyLine) rubyEnd = Math.max(rubyEnd, performance.now() + rubyLine.width / rubyLine.height / 13 * 1000); await wait(lines.length > 1 ? 640 : 200);    
  }
  if (rowMode) { let rowRun = 0, room = cap === Infinity ? Infinity : moneyOf(cap) - moneyOf(start), k = 0;    
    for (const r of Object.keys(rows).map(Number).sort((a, b) => a - b)) { const v = Math.min(rows[r].v, room); if (v <= 1e-9) break; room -= v; (G.flys = G.flys || []).push({ x: g.x + g.size / 2, y: rows[r].y, s: boxAmt(v), t: 0, d: 0.1 + k * 0.22, size: g.c * 0.42, w: g.size * 0.8 }); { rowRun += v; const tgt = rowRun; setTimeout(() => { G.win = Math.max(G.win, moneyOf(start) + tgt); sfx('gem', 0.4, 1.2 + k * 0.03); }, (0.1 + k * 0.22 + 0.55) * 1000); } k++; }
    await wait((0.1 + k * 0.22 + 0.6) * 1000); }
  await wait(Math.max(260, rubyEnd - performance.now() + 60, (G.flyEnd || 0) - performance.now() + 40)); G.flyEnd = 0; G.winT = Math.min(cap, G.capHit ? cap : start + pay); G.win = moneyOf(G.winT);
  if (G.capHit && !G.capShown) { G.capShown = true; await maxWinMoment(); }
  await tween(200, (u) => { for (const c of cells) c.glow = Math.max(0, c.glow - u); }); G.winSet = null; G.rods = null; G.chainK = 1;
}
 
function capNote(was, add, cap) { G.capSum = { t: performance.now() / 1000, note: was + add > cap ? boxAmt(moneyOf(was)) + ' + ' + boxAmt(moneyOf(add)) + ' STOPS AT' : 'MAX WIN REACHED', amt: boxAmt(moneyOf(cap)) }; }
async function maxWinMoment() {    
  const g = grid(), now = performance.now() / 1000; G.flood = now; G.shake = now; rigKick(1.6); lampKick(0.9); sfx('door', 0.8, 0.8); sfx('gem', 1, 0.6); setTimeout(() => sfx('gem', 0.9, 0.8), 200); setTimeout(() => sfx('gem', 0.8, 1), 420);
  if (G.vault) { G.vault.capped = true; G.limitStamp = performance.now() / 1000; setTimeout(() => { sfx('thud', 1, 0.7); sfx('padlock', 0.8, 0.6); G.shake = performance.now() / 1000; }, 160); } G.flys = [];       
  const open = G.vault ? [...G.vault.open] : [...Array(cells.length).keys()]; open.forEach((i, k) => setTimeout(() => burst(i, 5, 9), 40 * (k % 12)));
  const fin = boxAmt(G.win), to = G.win, n0 = performance.now() / 1000;    
  if (G.capSum) G.capSum.hide = true;    
  G.banner = { im: IMG.t_maxwin ? 't_maxwin' : 't_insidejob', s: fin, sFin: fin,     a: 1, k: 0, panel: true, glints: n0 + 0.35, count: { to, t0: n0 + 0.3, d: 0.9 } };
  const pw = L.w * (L.kind === 'port' ? 0.92 : 0.62), ox = L.w / 2, oy = L.h * 0.42 - pw * 0.08;
  for (let q = 0; q < 30; q++) setTimeout(() => { if (!G.banner) return; for (let k = 0; k < 3; k++) { const f = ['coin', 'coin', 'coin', 0, 'coin', 1, 3][Math.floor(Math.random() * 7)], a = -Math.PI / 2 + (Math.random() - 0.5) * 2.2, sp = 260 + Math.random() * 260;
    G.parts.push({ fx: f, spark: false, x: ox + (Math.random() - 0.5) * pw * 0.12, y: oy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, rot: Math.random() * 6.28, vr: (Math.random() - 0.5) * 14, sz: pw * (0.035 + Math.random() * 0.03), t: 0, life: 1.9, floor: counterTop()[2] + Math.random() * 6, hits: 0 }); } if (q % 4 === 0) sfx('gem', 0.25, 0.9 + Math.random() * 0.5); }, 60 * q);
  setTimeout(() => { if (!G.banner) return; sfx('door', 0.6, 1.1); sfx('gem', 1, 1.2); lampKick(0.6); rigKick(0.6); G.shake = performance.now() / 1000; }, 300);   
  await wait(3000); G.banner = null; G.capSum = null; await wait(120);    
  if (G.vault && (IMG.vd_closed || IMG.d2_open || IMG.d2p_open)) { G.shutT = performance.now() / 1000; shutSfx(); }    
  await wait(G.turbo ? 260 : 400);
}



const BDP = [{ o: 0 }, { o: 0.3, im: 'bd_ajar', xs: 986, xe: 1009, dl: 103, xl: 227, xr: 862, tl: 306, bl: 938.9, tr: 283.4, br: 955.2 }, { o: 0.56, im: 'bd_wide', xs: 966, xe: 1022, dl: 103, xl: 218, xr: 832, tl: 303.4, bl: 941.5, tr: 227.6, br: 990.5 }, { o: 1, im: 'bd_open', xs: 713, xe: 802, dl: 266, xl: 349, xr: 609, tl: 342.3, bl: 899.2, tr: 234.5, br: 980 }];
for (const q of BDP) { if (!q.im) { Object.assign(q, { xs: 872, xe: 926, dl: 2, xl: 132, xr: 780, tl: 272, bl: 920, tr: 272, br: 920, s: 1 }); } else q.s = 661 / (q.bl - q.tl);
  q.X = 2 + (q.xl - q.dl) * q.s; q.W = (q.xr - q.xl) * q.s; q.H = (q.bl - q.tl) * q.s; q.fs = (q.xs - q.xl) / (q.xr - q.xl); q.sd = (q.xe - q.xs) * q.s; q.r = (q.br - q.tr) / (q.bl - q.tl); q.m = ((q.tr + q.br) / 2 - (q.tl + q.bl) / 2) * q.s; }   
const bdReady = () => ['ajar', 'wide', 'open', 'body'].every((q) => IMG['bd_' + q]) && ['wheel', 'dial', 'lock', 'padlock'].every((q) => IMG['d3_' + q]) && IMG.door4;
 
function wheelFace() {    
  if (!IMG.d3_wheel) return null; if (!D3T.face) { const [cell, , , half] = D3.wheel, w = Math.round(cell * 1.034 * 1.03 / half), c = D3T.face = document.createElement('canvas'); c.width = c.height = w; c.getContext('2d').drawImage(IMG.d3_wheel, 0, 0, cell, cell, (w - cell) / 2, (w - cell) / 2, cell, cell); } return D3T.face; }
const d3Tone = (c, on) => { const mf = metalOf(c)[2]; return (mf === 'none' ? '' : mf + ' ') + (c === 3 ? on ? 'brightness(0.8)' : 'brightness(0.62)' : on ? '' : 'brightness(0.78) saturate(0.85)') || 'none'; }, d3Sheet = (k, f) => { const im = IMG['d3_' + k]; if (!f || f === 'none') return im; if (D3T[k + f]) return D3T[k + f]; const c = document.createElement('canvas'); const z = 0.625; c.width = im.width * z; c.height = im.height * z; const x = c.getContext('2d'); x.filter = f; x.drawImage(im, 0, 0, c.width, c.height); return D3T[k + f] = c; }, LOCKED = 'brightness(0.66) saturate(0.6)';
{ const later = async (k, f) => { if (!f || f === 'none' || D3T[k + f]) return; const c = await tonedLater(IMG['d3_' + k], f, 0.625); D3T[k + f] ||= c; }; const jobs = []; for (let c = 0; c < 4; c++) for (const on of [0, 1]) jobs.push(() => later('dial', d3Tone(c, on))); jobs.push(() => later('padlock', LOCKED)); for (const q of BDP) jobs.push(() => bdPose(q)); const next = () => { if (!jobs.length) { G.doorPics = true; return; } if (G.busy || !bdReady() || document.getElementById('load')) return setTimeout(next, 400); Promise.resolve(jobs.shift()()).then(() => setTimeout(next, 60)); }; setTimeout(next, 900); }
const WHEEL3 = () => { const q = __rac.wheelAt(); return { x: q[0], y: q[1], d: q[2], wa: __rac.on() ? 0 : undefined }; };
const D3 = { wheel: [320, 8, 32, 1.475], dial: [224, 5, 20, 1.375], lock: [128, 5, 20, 1.375], padlock: [200, 5, 20, 1.375] }, D3T = {}, D3MAX = 62;    
const BDC = {};
function bdPose(q) {    
  const key = (q.im || 'shut') + BDLOCK(); if (BDC[key]) return BDC[key]; const P = 70, mk2 = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const im = q.im && IMG[q.im], c = mk2(im ? im.width : 1000, im ? im.height : 1127), x = c.getContext('2d');
    const lay = (x, src, u0, v0) => { for (let k = 0; k < src.width; k += 2) { const f = (k + u0 - 132) / 648, px = q.xl + f * (q.xr - q.xl), w = 2 / 648 * (q.xr - q.xl), h0 = (q.bl - q.tl) + ((q.br - q.tr) - (q.bl - q.tl)) * f, yc = (q.tl + q.bl) / 2 + ((q.tr + q.br) / 2 - (q.tl + q.bl) / 2) * f, kv = h0 / 648; x.drawImage(src, k, 0, 2, src.height, px, yc + (v0 - 526) * kv, w + 0.7, src.height * kv); } };
    const sk = mk2(1000, 220), kx = sk.getContext('2d'); kx.fillStyle = '#120c05'; for (const u of [185, 457, 730]) { kx.beginPath(); kx.arc(u, 110, 63, 0, 7); kx.fill(); }
    if (im) x.drawImage(im, 0, 0); else { const hole = mk2(1000, 1127), hx = hole.getContext('2d'); hx.drawImage(IMG.door4, 0, P, 1000, 1057); hx.clearRect(132, 202 + P, 648, 648); x.drawImage(hole, 0, 0); }
    if (!im) lay(x, sk, 0, BDLOCK() - 110);
    const f = mk2(c.width, c.height), fx = f.getContext('2d'); fx.drawImage(c, 0, 0); fx.fillStyle = '#000'; const bl = mk2(648, 648), bx = bl.getContext('2d'); bx.fillRect(0, 0, 648, 648); lay(fx, bl, 132, 202);
    const sh = mk2(c.width >> 1, c.height >> 1), sx = sh.getContext('2d'); sx.filter = 'blur(9px) brightness(0)'; sx.drawImage(f, 0, 0, sh.width, sh.height); sx.filter = 'none'; sx.globalCompositeOperation = 'source-in'; sx.fillStyle = '#120b06'; sx.fillRect(0, 0, sh.width, sh.height); return (BDC[key] = { c, sh });
}
function bdBuild(t) {
  const D = door(), P = 70, mk2 = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }, bd = mk2(648, 648), ex = mk2(1000, 1127), ky = mk2(1000, 1127), plate = IMG.lock_plate, keep = ctx, i = 1 / D.k;
  try { ctx = bd.getContext('2d'); ctx.setTransform(i, 0, 0, i, -D.x * i - 132, -D.y * i - 202); drawBoard(t); drawReelPick(t); ctx = ex.getContext('2d'); ctx.setTransform(i, 0, 0, i, -D.x * i, -D.y * i + P); drawDial(t); ctx = ky.getContext('2d'); ctx.setTransform(i, 0, 0, i, -D.x * i, -D.y * i + P); IMG.lock_plate = null; drawPickKey(); } finally { ctx = keep; IMG.lock_plate = plate; }
  const out = BDP.map(bdPose);
  const body = (k, u, v, r, o = {}) => { const [cell] = D3[k], sh = D3T['sh' + k] ||= (() => { const c = mk2(cell, cell), x = c.getContext('2d'); x.filter = `brightness(0) blur(${Math.round(cell * 0.016)}px)`; x.drawImage(IMG['d3_' + k], 0, 0, cell, cell, 0, 0, cell, cell); return c; })(); return { k, u, v, r, z: 0, im: d3Sheet(k, o.f), sh, ...o }; };
  const parts = [], r0 = 69.7;
  for (let c = 0; c < 4; c++) { const u = 132 + 162 * (c + 0.5), on = dispDial() === c, rr = r0 * (on ? RIGON ? RIG.dk : 1.12 : 1), fw = Math.ceil(rr * 1.7), face = mk2(fw, fw), x = face.getContext('2d');
    x.beginPath(); x.arc(fw / 2, fw / 2, rr * 0.845, 0, 7); x.clip(); x.drawImage(ex, fw / 2 - u, fw / 2 - 112 - P);
    parts.push(body('dial', u, 112, rr, { f: d3Tone(c, on), face, fz: rr * 0.485 }), body('lock', u, 112 - r0 * 0.803, r0 * 0.475, { z: rr * 0.5, noSh: 1 })); }
  { const kz = r0 * 0.7; parts.push({ flat: ky, z: kz }); }    
  for (let k = 0; k < 3; k++) { const on = (G.lamps || 0) > k; parts.push(body('padlock', [185, 457, 730][k], BDLOCK(), on ? 58.7 : 54.2, { du: [-45, -81, 15][k], f: on ? 'none' : LOCKED, dv: k === 2 && L.kind !== 'port' ? -12 : 0 })); }
  { const w = WHEEL3(); parts.push(body('wheel', w.x, w.y, w.d / 2 / 1.065, { wheel: 1 })); }
  const wall = mk2(24, 648); wall.getContext('2d').drawImage(IMG.door4, 108 / 1000 * IMG.door4.width, 202 / 1057 * IMG.door4.height, 24 / 1000 * IMG.door4.width, 648 / 1057 * IMG.door4.height, 0, 0, 24, 648);
  out.bd = bd; out.wall = wall; out.parts = parts; return out;
}
const BDLOCK = () => (L.kind === 'wide' ? 962 : 975);
function drawBoardDoor(t) {   
  const B = G.swing; if (!B) return false; const a = (performance.now() / 1000 - B.t0) / (G.turbo ? 0.6 : 1) - (B.pre || 0); if (a >= (B.shut != null ? B.shut + 0.38 : 1e9)) { G.swing = null; G.ds = null; RIG.unlockT = 0; return false; }
  if (a < -(B.pre || 0)) return false; if (!B.pics) { rigRest(); B.pics = bdBuild(t); B.pull = __rac.on() && __rac.R.st === 'ten' ? 0.25 : 0; } G.ds = 'burst';
  const D = door(), cl = B.shut != null ? B.shut : 1e9, T0 = B.T0 || 0.85, up = Math.max(0, Math.min(1, a / T0)), pu = a < 0 ? 1 + a / B.pre : 0, free = pu > 0 && pu < 1 ? B.pull ? -B.pull - (SIXTH * 2 - B.pull) * pu * pu * (3 - 2 * pu) : pu * pu * (3 - 2 * pu) * SIXTH * 2 : 0,    
     o = (Math.max(0, a < cl ? (up < 0.35 ? 0.35 * Math.pow(up / 0.35, 2.2) : 1 - 0.65 * Math.pow((1 - up) / 0.65, 2.2)) + (a > T0 ? -Math.abs(Math.sin((a - T0) * 7)) * 0.04 * Math.exp(-(a - T0) * 3) : 0) : 1 - Math.pow((a - cl) / 0.38, 2))) * (B.max || 1);
  ctx.save(); ctx.translate(D.x, D.y); ctx.scale(D.k, D.k);
  const im = IMG.bd_body, kx = 926 / 957, ky = 944 / 955, bx = 5 - 148 * kx, by = 68 - 155 * ky; ctx.drawImage(im, bx, by, im.width * kx, im.height * ky); { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.28 * Math.min(1, o * 1.4) * (0.85 + 0.15 * Math.sin(t * 8)); ctx.drawImage(im, bx, by, im.width * kx, im.height * ky); ctx.restore(); }   
  let hi = BDP.findIndex((q) => q.o >= o); if (hi < 1) hi = o >= 1 ? BDP.length - 1 : 1; const A = BDP[hi - 1], C = BDP[hi], u = Math.max(0, Math.min(1.1, (o - A.o) / (C.o - A.o))), L2 = (k) => A[k] + (C[k] - A[k]) * u, near = u < 0.5 ? hi - 1 : hi, Q = BDP[near], pic = B.pics[near];
  const X = L2('X'), W = L2('W'), H = L2('H'), lens = L.kind === 'port' ? 0.6 : 0.46, r = 1 + (L2('r') - 1) * lens, m = L2('m') * lens;    
  const FS = L2('fs'), SD = L2('sd'), mx = (x) => (x <= Q.xr ? X + (x - Q.xl) / (Q.xr - Q.xl) * W : x <= Q.xs ? X + W * (1 + (FS - 1) * (x - Q.xr) / (Q.xs - Q.xr)) : X + W * FS + (x - Q.xs) / (Q.xe - Q.xs) * SD);    
  const pass = (src, half, dx, dy, ctx) => { const cw = src.width, st = 3; for (let k = 0; k < cw; k += st) { const f = (k * half - Q.xl) / (Q.xr - Q.xl), kv = H * (1 + (r - 1) * f) / ((Q.bl - Q.tl) * (1 + (Q.r - 1) * f)), yq = (Q.tl + Q.bl) / 2 + ((Q.tr + Q.br) / 2 - (Q.tl + Q.bl) / 2) * f; ctx.drawImage(src, k, 0, Math.min(st, cw - k), src.height, mx(k * half) + dx, 526 + m * f - yq * kv + dy, mx((k + st) * half) - mx(k * half) + 0.8, src.height * half * kv); } };
  { const T = B.tmp || (B.tmp = moving(document.createElement('canvas'))); if (!T.width || T.width !== 500) { T.width = 500; T.height = 600; } const x = T.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, 500, 600); x.setTransform(0.5, 0, 0, 0.5, 0, 30); pass(pic.sh, 2, 40, 16, x); ctx.save(); ctx.beginPath(); ctx.rect(8, 71, 920, 938); ctx.clip(); ctx.globalAlpha = 0.5 * Math.min(1, o * 3); ctx.drawImage(T, 0, -60, 1000, 1200); ctx.restore(); }   
  const at = (u, v) => { const f = (u - 132) / 648, kv = H * (1 + (r - 1) * f) / 648; return [X + f * W, 526 + m * f + (v - 526) * kv, W / 648, (m + (v - 526) * H * (r - 1) / 648) / 648, kv]; }, sn = Math.sqrt(Math.max(0, 1 - Math.min(1, W / H) ** 2)), deep = 34;
  for (let k = 0; k < 648; k += 3) { const [x, y, , , kv] = at(132 + k, 202); ctx.drawImage(B.pics.bd, k, 0, 3, 648, x + deep * sn * kv, y, 3 / 648 * W + 0.8, 648 * kv); }    
  { const [x, y, , , kv] = at(132, 202), wd = deep * sn * kv; if (wd > 0.5) { ctx.save(); ctx.filter = 'brightness(0.6)'; ctx.drawImage(B.pics.wall, x - 1, y, wd + 1.5, 648 * kv); ctx.filter = 'none'; const gr = ctx.createLinearGradient(x + wd, 0, x + wd + 46 * W / 648, 0); gr.addColorStop(0, 'rgba(8,4,2,0.75)'); gr.addColorStop(1, 'rgba(8,4,2,0)'); ctx.fillStyle = gr; ctx.fillRect(x + wd, y, 46 * W / 648, 648 * kv); ctx.restore(); } }    
  { const p0 = at(132, 202), p1 = at(780, 202), p2 = at(780, 850), p3 = at(132, 850); ctx.fillStyle = `rgba(8,4,2,${0.17 * Math.min(1, o)})`; ctx.beginPath(); ctx.moveTo(p0[0], p0[1]); ctx.lineTo(p1[0], p1[1]); ctx.lineTo(p2[0], p2[1]); ctx.lineTo(p3[0], p3[1]); ctx.fill(); }    
  pass(pic.c, 1, 0, 0, ctx); if (near > 0 && !B.nt) B.nt = performance.now(); if (!near) B.nt = 0; const bl = near ? Math.min(1, (performance.now() - B.nt) / 110) : 1;
  if (bl < 1) { pic.dk ||= (() => { const c = document.createElement('canvas'); c.width = pic.c.width; c.height = pic.c.height; const x = c.getContext('2d'); x.filter = 'brightness(0.3) saturate(0.4)'; x.drawImage(pic.c, 0, 0); return c; })(); ctx.save(); ctx.beginPath(); ctx.rect(X + W * FS, -400, 4000, 3000); ctx.clip(); ctx.globalAlpha = 1 - bl; pass(pic.dk, 1, 0, 0, ctx); ctx.restore(); }    
  const deg = Math.acos(Math.min(1, W / 648)) * 180 / Math.PI, w0 = WHEEL3().wa ?? RIG.wa ?? 0, rest = __rac.on() ? -0.05 : 0;
  const onDoor = (im, u, v, z, w, h, du, dv, rot) => { const [x, y, a1, b1, kv] = at(u + du, v + dv); ctx.save(); ctx.transform(a1, b1, 0, kv, x - z * sn * kv, y); if (rot) ctx.rotate(rot); ctx.drawImage(im, -w / 2, -h / 2, w, h); ctx.restore(); };
  for (const p of B.pics.parts) { if (p.du) { p.u0 ??= p.u; p.v0 ??= p.v; const e = Math.min(1, Math.max(0, o - 0.3) / 0.7); p.u = p.u0 + p.du * e; p.v = p.v0 + (p.dv || 0) * e; }    
    if (p.flat) { const st = 4; for (let k = 0; k < 1000; k += st) { const [x, y, a1, , kv] = at(k, -70); ctx.drawImage(p.flat, k, 0, st, 330, x - p.z * sn * kv, y, st * a1 + 0.7, 330 * kv); } continue; }
    const [cell, cols, n, half] = D3[p.k], q = Math.max(0, Math.min(n - 1, Math.round(deg / D3MAX * (n - 1)))), [x, y, , , kv] = at(p.u, p.v), sz = 2 * half * p.r * kv, side = Math.min(1, o * 1.6);
    if (!p.noSh) { ctx.save(); ctx.globalAlpha = p.wheel ? 0.42 : 0.5; const s2 = 2 * half * p.r; onDoor(p.sh, p.u, p.v, 0, s2, s2, p.r * (0.08 - (p.wheel ? 0.78 : 0.2) * side), p.r * (0.12 + (p.wheel ? 0.12 : 0) * side), p.wheel ? w0 + free + o * 2.2 : 0); ctx.restore(); }    
    ctx.save(); ctx.translate(x - p.z * sn * kv, y); if (p.wheel) ctx.rotate(rest + free); const ce = p.im.width / cols; ctx.drawImage(p.im, (q % cols) * ce, Math.floor(q / cols) * ce, ce, ce, -sz / 2, -sz / 2, sz, sz); ctx.restore();
    if (p.face) onDoor(p.face, p.u, p.v, p.fz, p.face.width, p.face.height, 0, 0, 0); }
  ctx.restore(); return true;
}
function loseAct() {    
  const wide = L.kind !== 'port' && !G.turbo, all = wide ? __rac.on() ? [0, 2] : [0, 2, 3] : [2, 3], pool = all.filter((k) => k !== G.lossAct), k = G.lossAct = pool[Math.floor(Math.random() * pool.length)], now = performance.now() / 1000;
  if ((G.lamps || 0) === 2) {    
    RIG.one = { k: 1, t: now + 0.3 }; for (let q = 0; q < 3; q++) setTimeout(() => sfx('dial', 0.4, 0.85 + q * 0.05), q * 100); setTimeout(() => sfx('padlock', 0.6, 0.7), 330); setTimeout(() => { sfx('thud', 0.6, 0.75); }, 700); return; }
  if (k === 0) __dr.lose();
  else if (k === 2) { G.outT = now + 0.1; setTimeout(() => sfx('padlock', 0.6, 0.45), 100); setTimeout(() => { sfx('gem', 0.2, 0.5); lampKick(0.5); }, 760); }
  else { G.lockSw = { i: Math.floor(Math.random() * 3), t: now, a: 0.7 }; sfx('padlock', 0.6, 1.1); setTimeout(() => sfx('padlock', 0.35, 1.3), 260); setTimeout(() => { sfx('thud', 0.5, 0.7); }, 420); RIG.one = { k: 1 + Math.floor(Math.random() * 2), t: now + 0.2 }; } }
const beforeSwing = async () => { const left = 330 - (performance.now() - (RIG.calmT || 0)); await __rac.letGo(); if (left > 0 && RIG.calmR === G.rid) await new Promise((r) => setTimeout(r, left)); };        
async function bigScene(pour) {    
  const now = performance.now() / 1000, g = grid(); RIG.seq = { t: now, amp: 1.25, gap: 0.05 }; RIG.calmR = G.rid; RIG.calmT = performance.now(); G.flare = now; lampKick(0.7); for (let q = 0; q < 4; q++) setTimeout(() => sfx('padlock', 0.75, 0.6 + q * 0.07), q * 50); sfx('thud', 0.8, 0.7);
  if (!bdReady()) return wait(900);
  if (!pour) {    
    await beforeSwing(); const now1 = performance.now() / 1000, tq = G.turbo ? 0.6 : 1, r9 = G.rid; G.swing = { t0: now1 + 0.12, max: 0.46, T0: 0.36, shut: 0.86 }; G.flare = now1 + 0.12; if (L.kind !== 'mini') G.stepSum = { t: now1 + 0.25, d: 1.45 * tq, n: 5, s: winWord(), note: 'YOU WIN = ' };     sfx('door', 0.8, 0.85); for (const q of [0, 1]) setTimeout(() => { if (G.rid !== r9) return; const D = door(); pourCoin(D.x + D.w * (0.8 + q * 0.06), D.y + D.h * (0.5 + q * 0.12), L.cell * (0.4 - q * 1.3), -L.cell * (2.6 + q)); sfx('gem', 0.45, 1.3 + q * 0.2); }, (380 + q * 130) * tq); setTimeout(() => { if (G.rid !== r9) return; sfx('thud', 0.9, 0.6); lampKick(0.5); }, 1260 * tq);
    await new Promise((r) => setTimeout(r, 1900 * tq)); return; }
  const q0 = G.turbo ? 0.6 : 1, sleep = (ms) => new Promise((r) => setTimeout(r, ms * q0));
  setTimeout(() => { RIG.unlockT = performance.now() / 1000; }, 260 * q0); await sleep(560); await beforeSwing(); const pre = G.turbo ? 0 : 0.42, late = (f, ms = 0) => setTimeout(f, pre * 1000 + ms); G.swing = { t0: performance.now() / 1000, max: 0.92, pre, T0: G.turbo ? 0.85 : 1 }; G.flare = G.swing.t0 + pre; if (pre) for (let q = 0; q < 4; q++) setTimeout(() => sfx('dial', 0.5, 0.8 + q * 0.07), q * 95); late(() => { rigKick(1.2); sfx('padlock', 0.8, 0.6); sfx('door', 1, 0.6); sfx('gem', 0.9, 0.7); });    
  for (let q = 0; q < 54; q++) setTimeout(() => { if (G.vault || !G.swing) return; const D = door(); pourCoin(D.x + D.w * (0.74 + Math.random() * 0.2), D.y + D.h * (0.45 + Math.random() * 0.4), L.cell * (Math.random() * 4.8 - 2.2), -L.cell * (0.5 + Math.random() * 4.5)); if (q % 5 === 0) sfx('gem', 0.26, 1.4 + Math.random() * 0.5); }, (pre * 1000 + 430 + q * 26) * q0);    
  await sleep(pre ? 1950 : 1150); }
 
async function shutSwing() { const B = G.swing; if (!B) return; if (B.shut == null) { B.shut = (performance.now() / 1000 - B.t0) / (G.turbo ? 0.6 : 1) - (B.pre || 0); setTimeout(() => { sfx('thud', 1, 0.5); sfx('door', 0.6, 0.8); lampKick(0.5); }, 330); } await new Promise((r) => setTimeout(r, 400)); if (G.swing === B) { G.swing = null; G.ds = null; RIG.unlockT = 0; } }
const STOPS = [[/^(ERR_IS|ERR_ATE|HTTP_401)$/, 'SESSION ENDED|PLEASE CLOSE THE GAME|AND OPEN IT AGAIN'], [/^ERR_LOC$/, 'NOT AVAILABLE|THIS GAME CANNOT BE PLAYED|WHERE YOU ARE'], [/^ERR_MAINTENANCE$/, 'BACK SOON|THE GAME IS BEING SERVICED|PLEASE TRY AGAIN LATER']], stopFor = (e) => { const c = String((e && e.code) || ''), q = STOPS.find(([re]) => re.test(c)); return q ? q[1] : null; };    
const note = (s, once = true) => { G.note = { s, once, t: performance.now() / 1000 }; };
 
async function serverState(A) { A = A || await post('/wallet/authenticate'); G.balance = A.balance.amount / API; const r = A.round; if (!(r && r.active && Array.isArray(r.state))) return null;
  return { events: r.state, mode: r.mode, amount: r.amount / API }; }
function playOpen(o, first, reload) {     G.old = true; G.auto = false; G.autoP = false; G.buy = null; G.first = first ? 'YOUR EARLIER ROUND COMES FIRST.|NOTHING ELSE WAS PLAYED' : null;    
  const keep = { dial: G.dial, deposit: G.deposit, bet: bet() }; let i = BETS.findIndex((v) => Math.abs(v - o.amount) < 1e-9); if (i < 0 && o.amount > 0) { BETS.push(o.amount); BETS.sort((x, y) => x - y); i = BETS.indexOf(o.amount); }
  if (i >= 0) G.betI = i; const d = DIALS.indexOf(String(o.mode).replace('DEPOSIT_', '')); if (d >= 0) { G.dial = G.keyAt = d; G.deposit = /^DEPOSIT_/.test(o.mode); } else if (COST[o.mode]) G.buy = o.mode;
  if (reload) { keep.bet = bet(); if (d >= 0) { keep.dial = G.dial; keep.deposit = G.deposit; } }    
  G.menu = null; G.info = false; G.picker = false; G.openR = { ...o, keep }; G.resume = false; return playRound(); }
async function playRound() {
  if (G.busy || G.dead || G.booting || G.resume) return; if (G.note && G.note.once) G.note = null; if (G.openR && G.first) note(G.first); G.pickA = null;    
  if (G.dial == null && !FORCE_MODE && !G.buy) { G.askT = performance.now() / 1000; G.auto = false; for (let k = 0; k < 4; k++) setTimeout(() => { IDLE.di[k] += Math.PI / 6; sfx('dial', 0.45, 1 + k * 0.08); }, k * 110); return; }   
  if (!G.replay && !G.openR && !G.unsure && G.balance < bet() * (COST[mode()] || 1) - 1e-9) { G.auto = false; G.buy = null; note('NOT ENOUGH BALANCE'); return; }    
  if (!G.replay && !G.openR && !G.unsure && TOPBET[mode()] && bet() > TOPBET[mode()] + 1e-9) { const top = TOPBET[mode()]; G.auto = false; G.buy = null; note('THE HIGHEST BET HERE IS ' + money(top)); return; }    
  if (G.auto && !G.openR && !G.replay) { G.autoCost ??= priceOf(request()); if (Math.abs(priceOf(request()) - G.autoCost) > 1e-9) return autoOff(); G.autoN = (G.autoN || 1) - 1; }    
  const born = performance.now(); G.busy = true; G.fatal = null; G.dialLit = 0; if (G.swing) await shutSwing();     const old = !!G.openR;
  try {
    if (!LATE.ok && !RGS_ON && mode() !== 'CRACK_THE_VAULT') rollOn();
    const m = mode(), lib = await getLib(m), open = G.openR; let book;
    if (open) { G.openR = null; book = { id: 'open', events: open.events }; }
    else if (RGS_ON && G.replay) book = { id: 'replay', events: G.replay.events };
    else if (RGS_ON) { if (m !== 'CRACK_THE_VAULT') rollOn();
      if (G.unsure) { const o = await serverState(); G.unsure = false; if (o) { G.busy = false; return playOpen(o, true); } if (G.balance < bet() * (COST[m] || 1) - 1e-9) { rollOff(); G.auto = false; G.buy = null; G.busy = false; note('NOT ENOUGH BALANCE'); return; } }    
      try { sessionStorage.setItem('sc_open_deposit', G.deposit ? '1' : '0'); } catch (e) {} const q = request(); if (G.auto && Math.abs(priceOf(q) - G.autoCost) > 1e-9) { rollOff(); G.busy = false; return autoOff(); } for (let k = 0; k < 60 && !asShown(); k++) await new Promise((r) => setTimeout(r, 17)); if (!asShown() || request().mode !== m) { rollOff(); G.auto = false; G.buy = null; G.busy = false; note('NOTHING WAS PLAYED. PLEASE TRY AGAIN'); return; } const d = await post('/wallet/play', q); G.balance = d.balance.amount / API; G.paid = true; book = { id: 'server', events: d.round.state };
    } else book = pickBook(lib);
    if (!LATE.ok) { if (m !== 'CRACK_THE_VAULT') rollOn(); const need = book.events.some((e) => e.type === 'vault') ? late() : book.events.some((e) => e.type === 'lines' && e.lines.length) ? wins() : null; if (need) await Promise.race([need, new Promise((r) => setTimeout(r, 8000))]); }    
    const ev = book.events, plan = roundPlan(ev);
    if (!ev.some((e) => e.type === 'board')) rollOff();
    if (!plan.ok) throw new Error('BAD ROUND ' + plan.errors[0]);
    if (!G.replay && !RGS_ON) G.balance -= bet() * lib.cost; G.capSum = null; G.stepSum = null; G.rods = null; G.rid = (G.rid || 0) + 1; __dr.spin(); G.win = 0; G.winT = 0; G.lamps = 0; RIG.unlockT = 0; G.ladder = null; G.vault = null; G.n = 4; G.last = { id: book.id, mode: m };
    if (!cells.length || cells.length !== 16) cells = Array.from({ length: 16 }, () => mk(0));
    cells.forEach((c) => { c.lock = 0; c.glow = 0; c.wt = 0; });
    G.clk = []; clk('press'); G.chain = 0; G.chainK = 1; G.bigStep = Math.max(0, ...ev.filter((e) => e.type === 'lines').map((e) => e.pay || 0)); const end = ev.find((e) => e.type === 'end'); G.cost = lib.cost || 1; G.small = !end.maxWin && end.win / 10 < calmBelow(G.cost) && !ev.some((e) => e.type === 'vault'); let capT = end.maxWin ? end.win : Infinity; G.capT = end.maxWin ? end.win : null; G.capHit = false; G.capShown = false; G.his = null; G.zero = end.win === 0 && !ev.some((e) => e.type === 'vault');
    for (const e of ev) { clk(e.type);
      if (G.winT >= capT && e.type !== 'end') break; G.ev = e;    
      if (e.type === 'dial') { G.mult = e.mult; G.dialLit = 0; }    
      else if (e.type === 'board') { await spinCells([...Array(16).keys()], e.cells); G.zero = false; await wait(80); }
      else if (e.type === 'lines') { if (e.lines.length && !G.vault) { const ls = e.lines, x = (G.winT + Math.min(e.pay, capT - G.winT)) / 10, r = G.rid; setTimeout(() => { if (G.rid === r) __dr.win(ls, x); }, 300); } if (e.lines.length) { if (!G.vault) G.his = { k: (G.hisN = (G.hisN || 0) + 1), t: performance.now() / 1000, x: (G.winT + Math.min(e.pay, capT - G.winT)) / 10 / G.cost, more: ev.slice(ev.indexOf(e)).some((q) => q.type === 'respin' || q.type === 'vault') }; await showLines(e.lines, Math.min(e.pay, capT - G.winT), e.ladder); } }
      else if (e.type === 'respin') { const nx = ev.slice(ev.indexOf(e)).find((q) => q.type === 'lines'); G.ladder = nx ? nx.ladder : null;     cells.forEach((c, i) => { c.lock = e.locks.includes(i) ? 1 : 0; }); await spinCells(e.cells, e.fills, false); }
      else if (e.type === 'padlocks') { if (!G.vault && Math.min(3, e.count) > (G.lamps || 0)) hingeDust(0.15); G.lamps = Math.min(3, e.count); if (e.open && RIGON) { musicLevel(0); G.hush = performance.now() / 1000; await wait(520); G.hush = 0; } await wait(e.open ? 200 : 120); }    
      else if (e.type === 'vault') { G.ladder = null;    
        RIG.unlockT = performance.now() / 1000; rigKick(1.4); lampKick(0.55); sfx('door', 0.95); G.banner = IMG.t_bankvault ? { im: 't_bankvault', s: rm0() === 'CRACK_THE_VAULT' ? '36 DEPOSIT BOXES' : rm0() === 'GOLDEN_DIALS' ? 'GOLDEN DIALS' : '3 PADLOCKS OPEN THE BANK VAULT', a: 1, k: 0, sc: 0.72 } : { im: 'padlock', s: 'THE BANK VAULT IS OPEN', a: 1, k: 0, small: true }; await wait(1300); G.banner = null;       
        if (IMG.ve_front || IMG.ve_front_port) {        
          const d = G.turbo ? 1.4 : (G.seenDoor ? 1.8 : 2.4), pre = gdReady() || swingReady() ? (G.turbo ? 1.3 : 2.3) : IMG.vd_closed ? (G.turbo ? 0.7 : 1.25) : 0; G.seenDoor = true; G.push = { t0: performance.now() / 1000, d, pre, out: 0 };
          if (gdReady()) { sfx('dial', 0.5, 0.6); const sp = Math.min(0.06, 0.15 * pre / 6); for (let i = 0; i < 6; i++) setTimeout(() => sfx('padlock', 0.75, 0.7 + i * 0.05), (0.3 * pre + i * sp) * 1000); setTimeout(() => { sfx('door', 0.8, 0.55); lampKick(0.25); }, 0.52 * pre * 1000); setTimeout(() => { sfx('thud', 0.7, 0.8); G.shake = performance.now() / 1000; }, 0.86 * pre * 1000); }        
          else if (swingReady()) { for (let i = 0; i < 6; i++) setTimeout(() => sfx('padlock', 0.35, 0.7 + i * 0.05), (0.02 + i * 0.03 + 0.04) * pre * 1000); setTimeout(() => sfx('dial', 0.5, 0.6), 0.2 * pre * 1000); setTimeout(() => { sfx('door', 0.8, 0.55); lampKick(0.25); }, 0.52 * pre * 1000); setTimeout(() => { sfx('thud', 0.6, 0.8); G.shake = performance.now() / 1000; }, 0.88 * pre * 1000); }        
          else if (pre) { for (let k = 0; k < 6; k++) setTimeout(() => sfx('padlock', 0.5, 0.9 + k * 0.08), k * pre * 50); setTimeout(() => { sfx('door', 0.9, 0.5); G.shake = performance.now() / 1000; lampKick(0.6); }, pre * 330); setTimeout(() => { sfx('thud', 0.8, 0.55); sfx('gem', 0.6, 0.6); G.shake = performance.now() / 1000; }, pre * 1000); }     else sfx('door', 0.6, 0.62);
          setTimeout(() => sfx('thud', 0.5, 0.6), (pre + d * 0.6) * 1000); await new Promise((r) => setTimeout(r, (pre + d) * 1000));
        } else if (DOORCLIP && DOORCLIP.readyState >= 2) {   
          DOORCLIP.currentTime = G.seenDoor ? 0.4 : 0; DOORCLIP.playbackRate = G.turbo ? 1.6 : 1; G.seenDoor = true; G.door = { t0: performance.now() / 1000, out: 0 };
          try { await DOORCLIP.play(); } catch (e) {}
          await new Promise((res) => { const chk = () => (DOORCLIP.ended || DOORCLIP.currentTime > DOORCLIP.duration - 0.15 ? res() : setTimeout(chk, 40)); chk(); setTimeout(res, 9000); });
        }
        G.vault = { boxes: e.boxes, mult: e.mult, multT: performance.now() / 1000 + 9, open: new Set(), keysEverywhere: e.keysEverywhere, drills: e.drills, openT: {}, openN: {}, drill: 0 }; G.n = 6; G.mult = e.mult;
        cells = Array.from({ length: 36 }, () => Object.assign(mk(0), { blank: true })); G.vault.shutT = performance.now() / 1000; G.ladder = 'DRILLS ' + e.drills;
        if (G.push) { G.push.out = performance.now() / 1000; await new Promise((r) => setTimeout(r, 380)); G.push = null; } else if (G.door) { G.door.out = performance.now() / 1000; await wait(450); G.door = null; } else await wait(500);
        G.vault.shutT = performance.now() / 1000 - 0.6; sfx('padlock', 0.3, 0.8); if (e.mult > 1) { G.vault.multT = performance.now() / 1000 + 0.75; setTimeout(() => { sfx('dial', 0.9, 1.2); sfx('gem', 0.5, 1.3); rigKick(0.3); }, 750); await new Promise((r) => setTimeout(r, 1500)); } else await wait(1250);    
      } else if (e.type === 'drill') {
        const miss = !e.lines.length, last = e.n === e.drills;    
        const dh = sfx('drill', 0.5 + 0.4 * e.n / e.drills, 0.88 + 0.3 * e.n / e.drills); G.ladder = `DRILL ${e.n} OF ${e.drills}`; G.vault.drill = e.n; G.vault.drillsTotal = e.drills; cells.forEach((c) => { c.lock = 0; });
        let beat = null; if (last) { musicLevel(0.06); beat = setInterval(() => sfx('thud', 0.5, 0.45), 760); }
        G.vault.missRun = miss ? (G.vault.missRun || 0) + 1 : 0; G.chainK = last ? 1.3 : miss ? (G.vault.missRun > 1 ? 10 : 8) : 1.6;         if (miss && !last) sfxCut(dh, 0.45);    
        await spinCells([...Array(36).keys()], e.board); G.chainK = 1; if (beat) clearInterval(beat);
        if (e.lines.length) await showLines(e.lines, Math.min(e.pay, capT - G.winT), 0);
        else if (VNEW) {   
          const g = grid(), shut = [...Array(36).keys()].filter((k) => !G.vault.open.has(k)); 
          if (shut.length) { const bi = shut[(e.n * 13 + 5) % shut.length], bx = (g.x + (bi % g.n + 0.5) * g.c) / L.w, by = (g.y + (Math.floor(bi / g.n) + 0.5) * g.ch) / L.h; G.boxHit = { i: bi, t: performance.now() / 1000, k: 1 }; burst(bi, 14, 4); setTimeout(() => sfx('gem', 0.5, 0.6), 190);     G.bitFly = { t: performance.now() / 1000 + 0.19, x: g.x + (bi % g.n + 0.5) * g.c, y: g.y + (Math.floor(bi / g.n) + 0.4) * g.ch, vx: (bi % g.n < g.n / 2 ? 1 : -1) * g.c * 1.1, vr: 9 + Math.random() * 4, r: 0 }; puff('dust', bx, by + 0.02, 0.12, 0, 0.1); puff('dust', bx, by + 0.06, 0.1, 0, 0.3); sfx('thud', 0.5, 1.6); setTimeout(() => sfx('padlock', 0.5, 0.6), 130); }    
          { const B = vaultBolts(), nb = B && B.find((b) => !b.fall); if (nb) { nb.fall = performance.now() / 1000 + 0.15; nb.vr = (nb.side < 0 ? -1 : 1) * (6 + Math.random() * 5); setTimeout(() => { sfx('door', 0.7, 1.3); sfx('padlock', 0.6, 0.5); }, 150); } }         G.shake = performance.now() / 1000; G.dip = G.shake; lampKick(0.3); sfx('dial', 0.9, 0.35); sfx('padlock', 0.5, 1.9); await new Promise((r) => setTimeout(r, (last ? 900 : 560) * (G.turbo ? 0.6 : 1)));
        }
        if (e.extra) { G.pops.push({ x: L.w / 2, y: grid().y + grid().size / 2, s: `+${e.extra} SPINS`, t: 0, size: 30 }); await wait(500); }
        await wait(miss && !last ? (G.vault.missRun > 1 ? 0 : 40) : 250);
      } else if (e.type === 'vaultEnd') { musicLevel(0.4);
        if (G.vault) { const B = vaultBolts(); if (B) { let q = 0; for (const b of B) if (!b.fall) { b.fall = performance.now() / 1000 + q * 0.12; b.vr = (b.side < 0 ? -1 : 1) * (5 + Math.random() * 6); setTimeout(() => sfx('padlock', 0.5, 0.6 + Math.random() * 0.3), q * 120); q++; } if (q) { setTimeout(() => sfx('door', 0.8, 0.5), q * 120); await wait(Math.min(900, 300 + q * 120)); } } }    
        if (!G.capShown && G.vault) {    
          { const V0 = G.vault, b3 = [...V0.boxes.keys()].sort((a, b) => V0.boxes[b] - V0.boxes[a] || (V0.open.has(b) ? 1 : 0) - (V0.open.has(a) ? 1 : 0) || a - b).slice(0, 3).filter((k) => !V0.open.has(k)); if (b3.length) { V0.peek = {}; const n0 = performance.now() / 1000; b3.forEach((k, q) => { V0.peek[k] = n0 + q * 0.22; setTimeout(() => sfx('padlock', 0.45, 0.7 + q * 0.06), q * 220); }); await new Promise((r) => setTimeout(r, (b3.length * 220 + 1000) * (G.turbo ? 0.6 : 1))); } }
          const V = G.vault, opened = V.open.size, best = Math.max(0, ...[...V.open].map((k) => V.boxes[k] / 10 * V.mult * bet()));
          G.tally = { big: G.win / bet() >= calmBelow(G.cost || 1), t0: performance.now() / 1000, lines: [['BOXES OPENED', opened + ' OF ' + V.boxes.length], ['BEST BOX', L.kind === 'mini' ? trimmed(best) : boxAmt(best)], ['VAULT TOTAL', boxAmt(G.win)]] }; { const lo = G.tally.big ? 1 : 0.3; __rac.pHide(); sfx('door', 0.5 * lo, 1.3); setTimeout(() => { sfx('thud', 0.7 * lo, 1.1); sfx('padlock', 0.4 * lo, 0.8); }, 320); }    
          await wait(G.turbo ? 1400 : G.tally.big ? 2600 : 2100);
          { const c0 = lib.cost || 1, x = G.win / bet(), tr = (c0 > 1.5 ? x >= calmBelow(c0) : x > c0) ? priceTiers(c0).find((q) => x >= q[0]) : null; if (tr) { G.tally = null; G.signed = G.rid; lampKick(0.75); sfx('gem', 1, 0.7); setTimeout(() => sfx('gem', 0.8, 0.9), 180); G.banner = { im: tr[1], s: winWord(), a: 1, k: 0 }; await wait(x / (G.cost || 1) >= 10 ? 2600 : 1500); G.banner = null; } }    
          if (IMG.vd_closed || IMG.d2_open || IMG.d2p_open) { G.shutT = performance.now() / 1000; shutSfx(); await wait(G.turbo ? 560 : 850); }   
          G.tally = null; } else if (G.capShown && G.vault && (IMG.vd_closed || IMG.d2_open || IMG.d2p_open)) { if (!G.shutT) { G.shutT = performance.now() / 1000; shutSfx(); await wait(G.turbo ? 560 : 850); } }     else await wait(700); }
    }
    if (!G.vault) G.ladder = null;
    const expect = moneyOf(end.win);
    if (Math.abs(G.win - expect) > 1e-6 * Math.max(1, expect)) throw new Error(`SHOWN ${G.win} IS NOT THE BOOK ${expect}`);
    const x = end.win / 10, c0 = lib.cost || 1, tier = (c0 > 1.5 ? x >= calmBelow(c0) : x > c0) ? priceTiers(c0).find((q) => x >= q[0]) : null; HOOKS.__sc && (HOOKS.__sc.lastTier = { x, cost: c0, tier: tier ? tier[0] : 0, im: tier ? tier[1] : null, max: !!end.maxWin });    
    const xb = x / (G.cost || 1); __rac.result(x, xb, !G.vault && x === 0 && cells.some((q) => q.v === KEY));     if (!G.vault && RIGON && xb >= 5 && !G.capShown) await bigScene(xb >= 10);
    clk('sign'); if (tier && !G.capShown && G.signed !== G.rid) { lampKick(0.75); sfx('gem', 1, 0.7); setTimeout(() => sfx('gem', 0.8, 0.9), 180); G.banner = { im: tier[1], s: winWord(), a: 1, k: 0 }; await wait(xb >= 10 ? 2600 : 1500); G.banner = null; }
    if (G.pour) G.pourEnd = performance.now() / 1000; if (G.swing && G.swing.shut == null) { const B = G.swing; setTimeout(() => { if (G.swing === B && B.shut == null && !G.busy) shutSwing(); }, 4500); }        
    if (!G.vault && RIGON && x / (G.cost || 1) < 5) { if (x === 0) { G.misses = (G.misses || 0) + 1; loseAct(); } else {
      if (!G.actBag || !G.actBag.length) { const bag = [1, 2, 3, 7]; for (let k = bag.length - 1; k > 0; k--) { const j = Math.floor(Math.random() * (k + 1)); [bag[k], bag[j]] = [bag[j], bag[k]]; } if (bag[0] === G.lastAct) bag.push(bag.shift()); G.actBag = bag; }
      G.lastAct = G.actBag.shift(); G.actN = (G.actN || 0) + 1; safeAct(G.lastAct, 1); } }    
    if (G.replay) { G.replay.x = x; G.replay.done = true; } else if (!RGS_ON) G.balance += G.win; else if (end.win > 0 || open) {    
      let ok = false; for (let k = 0; k < 2 && !ok; k++) { try { const d = await post('/wallet/end-round'); G.balance = d.balance.amount / API; ok = true; } catch (e) { await wait(1000); try { const A = await post('/wallet/authenticate'); G.balance = A.balance.amount / API; ok = !(A.round && A.round.active); } catch (e2) {   } } }    
      if (!ok) { block('CONNECTION LOST|YOUR ROUND IS SAVED|RELOAD TO FINISH IT'); } }
    G.paid = false; if (open) { G.old = false; G.openBad = 0; if (G.first) { note('YOUR EARLIER ROUND IS FINISHED.|NOTHING ELSE WAS PLAYED'); G.first = null; } G.dial = open.keep.dial; if (G.dial != null) G.keyAt = G.dial; G.deposit = open.keep.deposit; const bi = BETS.findIndex((v) => Math.abs(v - open.keep.bet) < 1e-9); if (bi >= 0) G.betI = bi; }
    clk('end'); { const T = G.clk[0][1]; G.log.push({ id: book.id, mode: m, win: x, clk: G.clk.map(([a, b]) => a + ' ' + ((b - T) / 1000).toFixed(2)).join(', ') }); if (G.log.length > 60) G.log.forEach((q, k) => { if (k < G.log.length - 60) delete q.clk; }); } G.rounds++;   if (!G.shutT) await wait(G.swing ? 200 : 500);
    if (G.buy) { G.buy = null; G.auto = false; } musicLevel(0.4); lampsRest(); if (G.shutT) G.shutEnd = performance.now() / 1000; if (G.vault) {     if (xb >= 5) __rac.home(xb); G.vault = null; G.dialLit = 0; G.lamps = 0; G.ds = null; G.n = 4; cells = Array.from({ length: 16 }, (_, i) => mk((i * 3 + (i >> 2)) % 5)); G.ladder = null; }
  } catch (err) { rollOff(); if (old && (G.openBad = (G.openBad || 0) + 1) > 1) { console.error(err); return block('SOMETHING WENT WRONG|PLEASE RELOAD THE GAME'); }    
    if (RGS_ON && !G.replay && !G.paid) { let o = null, told = true; G.auto = false; const mute = err.code === 'NETWORK' || /^HTTP_5/.test(err.code || ''); if (mute) G.unsure = true; try { o = await serverState(); } catch (e2) { told = false; if (old || err.status >= 500) G.unsure = true;   }
      G.busy = false; G.buy = null; G.auto = false;   if (o) return playOpen(o); if (old) { G.old = false; G.first = null; if (told) G.openBad = 0; } if (stopFor(err)) return block(stopFor(err)); note(err.code === 'ERR_IPB' ? 'NOT ENOUGH BALANCE' : err.code === 'ERR_GLE' ? 'YOUR PLAY LIMIT IS REACHED. NOTHING WAS TAKEN' : mute || (!told && err.status >= 500) ? 'CONNECTION PROBLEM. NO ANSWER TO THAT SPIN' : 'THAT SPIN DID NOT WORK. PLEASE TRY AGAIN'); return; }
    if (!RGS_ON && /fetch|load|JSON/i.test(String(err.message))) { G.auto = false; G.busy = false; G.buy = null; note('CONNECTION PROBLEM. PLEASE TRY AGAIN'); return; }    
    if (RGS_ON) { block('SOMETHING WENT WRONG|PLEASE RELOAD THE GAME'); console.error(err); } else { G.fatal = String(err.message || err); console.error(err); } }
  if (J.minimumRoundDuration > 0 && !G.replay) { const left = born + J.minimumRoundDuration - performance.now(); if (left > 0) await new Promise((q) => setTimeout(q, left)); }
  G.busy = false; G.endT = performance.now() / 1000; if (G.buy) { G.buy = null; G.auto = false; }
  if (+qs.get('auto') > 0 && G.rounds < +qs.get('auto') && !G.fatal) setTimeout(playRound, 200);
  else if (G.auto) { if (G.fatal || !(G.autoN > 0)) G.auto = false; else if (G.balance < bet() * (COST[mode()] || 1) - 1e-9) { G.auto = false; note('NOT ENOUGH BALANCE'); } else { const next = () => { if (!G.auto || G.busy) return; if (modal()) return setTimeout(next, 200); playRound(); }; setTimeout(next, 450); } }    
}
if (NOART) block('PICTURES DID NOT ARRIVE|PLEASE RELOAD THE GAME');
if (RGS_ON) { G.booting = true; (async () => { try {
  if (REPLAY) { setSocial(qs.get('social') === 'true'); const j = await replayRound(), a = +qs.get('amount') / API || 1; BETS.splice(0, BETS.length, a); G.betI = 0; G.balance = 0; const d = DIALS.indexOf(mode().replace('DEPOSIT_', '')); if (d >= 0) G.dial = G.keyAt = d; G.deposit = /^DEPOSIT_/.test(mode()); G.replay = { mode: mode(), bet: a, x: null, done: false, events: j.state }; }
  else { let q1 = await LOGIN.p; if ((q1.e && q1.e.code === 'NETWORK') || performance.now() - LOGIN.t > 15000) { const mute = !!q1.e, again = () => post('/wallet/authenticate').then((A) => ({ A }), (e) => ({ e })); q1 = await again(); if (!mute && q1.e && q1.e.code === 'NETWORK') q1 = await again(); }         if (q1.e) throw q1.e; const A = q1.A, cf = A.config; J = cf.jurisdiction || {}; setSocial(J.socialCasino); if (J.disabledTurbo) G.turbo = false; for (const q of cf.gameModes || []) if (q.maxBet > 0) TOPBET[q.mode] = q.maxBet / API; (MNY.clear(), setCurrency)(A.balance.currency); G.cur = A.balance.currency;
    let lv = cf.betLevels.filter((v) => (cf.minBet == null || v >= cf.minBet) && (cf.maxBet == null || v <= cf.maxBet)); if (!lv.length) lv = cf.betLevels; BETS.splice(0, BETS.length, ...lv.map((v) => v / API)); G.betI = Math.max(0, lv.indexOf(cf.defaultBetLevel)); { const h = back(), i = h && h.cur === G.cur ? BETS.findIndex((v) => Math.abs(v - h.bet) < 1e-9) : -1; if (i >= 0) { G.betI = i; G.deposit = !!h.deposit; if (!J.disabledTurbo) G.turbo = !!h.turbo; } }    
    const o = await serverState(A); if (o) { try { if (sessionStorage.getItem('sc_open_deposit') === '1' && !(FORCE_MODE)) G.deposit = true; sessionStorage.removeItem('sc_open_deposit'); } catch (e) {}     G.resume = true; const asked = performance.now(), go = () => (document.getElementById('load') ? setTimeout(go, 100) : setTimeout(async () => { let q = o; if (performance.now() - asked > 5000) { try { q = await serverState(); } catch (e) { q = o; } } if (!G.resume || G.busy || G.dead) return; if (q) return playOpen(q, false, true); G.resume = false; }, 500)); setTimeout(go, 300);         } }
  G.booting = false; } catch (e) { console.error(e); block(stopFor(e) || (REPLAY && e.code !== 'NETWORK' ? 'REPLAY NOT FOUND|PLEASE RELOAD THE GAME' : 'CANNOT CONNECT|PLEASE RELOAD THE GAME')); } })(); }
if (!RGS_ON && qs.get('replay') === '1') {   
  const b = +qs.get('bet') || 1, i = BETS.findIndex((v) => v >= b); G.betI = i < 0 ? BETS.length - 1 : i; G.replay = { mode: mode(), bet: BETS[G.betI], x: null, done: false };
}
if (G.dial != null && G.keyAt == null) G.keyAt = G.dial;    
G.keyOut = () => cells.some((q) => q && q.v === KEY);

__dr.set({ sfx, stone: stoneImg, puff: (k) => IMG['puff' + k], glint: () => IMG.glint_spark, turbo: () => G.turbo, rid: () => G.rid, mini: () => L.kind === 'mini', tab: () => L.kind === 'wide' && VW / VH < 1.55 });
 
 
const settled = (then) => { let n = 0, made = -1, last = performance.now(); const t0 = last; HURRY.on = true; const f = () => { const w = performance.now(), gap = w - last; last = w; n = gap < 50 && BAKE.made === made ? n + 1 : 0; made = BAKE.made; if (n >= 10 || w - t0 > 6000 || document.hidden) { HURRY.on = false; then(); } else requestAnimationFrame(f); }; if (document.hidden) f(); else requestAnimationFrame(f); };
(function lift() { if (G.booting && !G.dead) return setTimeout(lift, 50); bakeDials(); settled(() => requestAnimationFrame(() => { const l = document.getElementById('load'); if (l) { late(); l.style.pointerEvents = 'none'; l.style.opacity = 0; setTimeout(() => l.remove(), 300); } })); })();
