

import { fall, findRuns, roundPlan, COLS, ROWS, SEVEN, LOCK } from './cast.js';
import { REELS, stopTimes, MIN_SPIN } from './layer.js';
import { makeWatcher } from './watch.js';
import { makePainted } from './bird.js';
import { money, num, code, say, qs, RGS_ON, REPLAY, DEMO, setSocial, setCurrency } from './money.js';
import { makeNet, OVER, MODES } from './net.js';
import { openLoading } from './loading.js';
import { unlock, sfx, toggleMute, isMuted, hush } from './sound.js';
import { guard, check, back, HEAL, again, plainNotice } from './heal.js';
import { warm, release, unseen, slowly, look, trim, glow, started, info as fastInfo, REC as FASTREC } from './fast.js';
import { loadScene, drawScene, haveScene } from './scene.js';

const canvas = document.getElementById('c'), ctx = canvas.getContext('2d');
{ const W9 = new Map(), raw9 = ctx.measureText.bind(ctx); ctx.measureText = (t) => { const k = ctx.font + '|' + t; let q = W9.get(k); if (!q) { if (W9.size > 1500) W9.clear(); W9.set(k, q = { width: raw9(t).width }); } return q; }; if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', () => W9.clear()); }      
const N = COLS * ROWS, idx = (c, r) => r * COLS + c;
const PROFILE = ['STEADY', 'BALANCED', 'BOLD', 'BALANCED', 'STEADY'];
const ODDS = { REELS: [[39, 5397], [61, 2574], [82, 1797], [60, 2740], [40, 5064]], HOT_PLATE: [22, 2126] };      
const INK_ON_CREAM = { STEADY: '#1c4f9e', BALANCED: '#8a1a86', BOLD: '#a85a00' };
const oddsNow = () => { const o = G.hot ? ODDS.HOT_PLATE : ODDS.REELS[G.pick]; return ['BONUS 1 IN ' + o[0] + ' SPINS', '100X+ WINS 1 IN ' + num(o[1]) + ' SPINS']; };
const doesNow = () => [G.hot ? 'HOT PLATE IS ON' : 'SEVENS LAND ONLY ON REEL ' + (G.pick + 1), '3 SEVENS OR 5 WAVES OPEN THE BONUS'];      
const styleNow = (P) => (G.hot ? 'HOT PLATE' : 'REEL ' + (P + 1) + ': ' + PROFILE[P]);
const COSTX = () => (G.buy ? (G.buy === 'BUY_SCORCHING' ? 250 : 75) : G.hot ? 2 : 1), costNow = () => bet() * COSTX();
const setPick = (i) => { if (G.act) { hush(['act_' + G.act.k]); G.act = null; } G.pickT = performance.now() / 1000; G.dimOn = true; const was = G.pick; G.pick = i; G.touched = true; G.nudge = -9; G.fresh = true; if (was !== i) G.flyP = { t0: performance.now() / 1000, col: i, from: (was !== null && was !== undefined && was >= 0 && G.touchedOnce) ? was : null }; G.touchedOnce = true; try { localStorage.setItem('lr_pick', String(i)); } catch (e) {   } };
const BETS = [0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100];
const dev = (k) => (RGS_ON || !DEMO ? null : qs.get(k));      
const keep = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {   } }, kept = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
const TAPS_ON = dev('taps') !== '0';           
const TURBO0 = dev('turbo') !== null ? dev('turbo') === '1' : kept('lr_turbo') === '1';
let TWM = { bird: { cw: 543, ch: 429 } }; fetch('./art2/tower_scene.json').then((r) => r.json()).then((j) => { TWM = j; }).catch(() => {});
let HS = { horse: { fw: 724, fh: 543, ax: 330, by: 535 }, rider: { cw: 512, ch: 512, cols: 3, waist: [[247, 465], [215, 463], [216, 461], [257, 461], [235, 460], [239, 471]] } }; fetch('./art2/horse_scene.json').then((r) => r.json()).then((j) => { HS = j; }).catch(() => {});
let BIRD7 = null; fetch('./art2/bird7.json').then((r) => r.json()).then((j) => { BIRD7 = j; }).catch(() => {});
let JUG = { fw: 620, fh: 640, ax: 310, ay: 624 }; fetch('./art2/jug_bird.json').then((r) => r.json()).then((j) => { JUG = j; }).catch(() => {});
let FORCE_ACT = null, FORCE_BOOK = dev('book') ? +dev('book') : null;


const json = async (u) => { for (let k = 0; k < 2; k++) { const ab = new AbortController(), t = setTimeout(() => ab.abort(), 30000); try { const r = await fetch(u, { signal: ab.signal }); if (r.ok) return await r.json(); } catch (e) {   } finally { clearTimeout(t); } } return null; };
const GEO = await json('./art2/geo.json'), AMB = (await json('./art2/ambient.json')) || {}; if (!GEO) { plainNotice('CANNOT CONNECT', 'THE GAME COULD NOT BE LOADED. YOUR BALANCE AND ANY OPEN ROUND ARE SAFE.', 'PLEASE CHECK YOUR CONNECTION AND RELOAD.'); await new Promise(() => {}); }
const net = makeNet({ search: location.search }), START = net.start();      
const LD = await openLoading(canvas, ctx, say, unlock);      
let SETS = false; const FAILED = new Set(), IMG = {}, ready = (re, night) => Promise.all(Object.keys(IMG).filter((k) => re.test(k)).map((k) => warm(IMG[k], night ? 'night' : 'day')));        const PULSE = { t: performance.now() }, RUN = new Set(), SRC = {}, quietFor = (t0) => performance.now() - Math.max(PULSE.t, t0), LONG = 30000;      
async function bring(src, patient) {
  const ab = new AbortController(), t0 = performance.now(), iv = setInterval(() => { if (quietFor(t0) > (patient ? 3 * LONG : LONG)) ab.abort(); }, 1000);
  try { const r = await fetch(src, { signal: ab.signal }); if (!r.ok) throw new Error('HTTP ' + r.status); PULSE.t = performance.now(); if (!r.body) return new Blob([await r.arrayBuffer()], { type: 'image/webp' }); const rd = r.body.getReader(), parts = []; for (;;) { const { done, value } = await rd.read(); if (done) break; PULSE.t = performance.now(); parts.push(value); } return new Blob(parts, { type: 'image/webp' }); } finally { clearInterval(iv); }
}
const unpack = (blob, src) => new Promise((ok, no) => { const i = new Image(), u = URL.createObjectURL(blob); i.onload = () => { i.__n = src.split('/').pop(); Object.defineProperty(i, 'src', { get: () => src }); setTimeout(() => URL.revokeObjectURL(u), 10000); ok(i); }; i.onerror = () => { URL.revokeObjectURL(u); const j = new Image(); j.onload = () => ok(j); j.onerror = no; j.src = src; }; i.src = u; });      
const PACK = {}, GOES = /^(jug|h[A-Z]|tw|mw|roof|act2_)/, STAYS = /^(twBird|twHatW|mwPl)$/, DONE = new Set(), RENEW = new Set(); let PREP = 0;      
const over = (re) => { for (const k of Object.keys(IMG)) if (re.test(k) && PACK[k] && !STAYS.test(k)) DONE.add(k); }, inUse = (k) => PREP > 0 || !!G.scene || !!G.roof || (G.act && 'act2_' + G.act.k === k) || (G.actBag && 'act2_' + G.actBag[0] === k);
const tidy = () => { for (const k of [...DONE]) { const old = IMG[k]; if (!old || RENEW.has(k) || inUse(k)) continue; RENEW.add(k); unpack(PACK[k], SRC[k]).then((i) => { RENEW.delete(k); if (IMG[k] !== old || inUse(k)) return; DONE.delete(k); IMG[k] = i; release(old); old.removeAttribute('src'); }, () => { RENEW.delete(k); DONE.delete(k); }); } };
const load = (k, src) => new Promise((res) => { SRC[k] = src; RUN.add(k); const take = async (b) => { if (GOES.test(k)) PACK[k] = b; const i = await unpack(b, src); await warm(i, SETS && G.bonus ? 'night' : SETS ? undefined : 'day', true); IMG[k] = i; FAILED.delete(k); };
  (async () => { try { await take(await bring(src, false)); } catch (e) { await new Promise((r) => setTimeout(r, 400)); const t1 = performance.now(), iv = setInterval(() => { if (quietFor(t1) > LONG) { FAILED.add(k); res(); } }, 1000); try { await take(await bring(src, true)); } catch (e2) { FAILED.add(k); } finally { clearInterval(iv); } } RUN.delete(k); res(); })(); });      

const ACTS = {
  mallet: { d: [0.2, 0.28, 0.09, 0.2, 0.26, 0.26, 0.26, 0.34], s: [[3, 'land', 0.7, 0.9]], thud: 3, air: { 5: 16, 6: 12 } },
  fan: { d: [0.26, 0.18, 0.16, 0.16, 0.26, 0.26, 0.3, 0.38], s: [[5, 'pop', 1.2, 0.5], [6, 'tap', 0.7, 0.8]], air: {} },
  peel: { d: [0.24, 0.12, 0.14, 0.26, 0.2, 0.3, 0.3, 0.38], s: [[1, 'tap', 1.3, 0.6], [4, 'land', 0.75, 0.9], [6, 'tap', 0.8, 0.6]], air: { 3: 46 }, thud: 4 },
  brass: { d: [0.2, 0.2, 0.2, 0.2, 0.3, 0.22, 0.28, 0.38], s: [[2, 'tap', 1.5, 0.4], [5, 'pop', 1.3, 0.7]], air: { 5: 34 } },
  orange: { d: [0.22, 0.22, 0.12, 0.16, 0.34, 0.24, 0.26, 0.4], s: [[3, 'land', 1.1, 0.8], [5, 'land', 0.7, 0.9]], air: { 2: 10 }, thud: 5 },
  melon: { d: [0.24, 0.16, 0.22, 0.28, 0.24, 0.3, 0.2, 0.38], s: [[2, 'pop', 0.8, 0.7], [5, 'tap', 1.6, 0.5]], air: {} },
  plum: { d: [0.24, 0.2, 0.2, 0.34, 0.2, 0.22, 0.26, 0.38], s: [[1, 'pop', 1.4, 0.5], [5, 'tap', 0.7, 0.8]], air: {} },
  balloon: { d: [0.2, 0.2, 0.22, 0.32, 0.16, 0.24, 0.24, 0.36], s: [[1, 'tap', 0.7, 0.5], [2, 'tap', 0.6, 0.5], [4, 'pop', 1.4, 0.8], [7, 'land', 0.9, 0.6]], air: { 5: 90, 6: 120 }, fly: true },
};

const ACTS2 = {
  mallet: { d: [0.1, 0.07, 0.1, 0.14, 0.055, 0.05, 0.055, 0.12, 0.07, 0.07, 0.12, 0.14, 0.1, 0.16, 0.14, 0.1, 0.2, 0.34], y: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 16, 26, 4, 0, 0], thud: 7, hop: 1, wx: 44 },
  balloon: { d: [0.12, 0.12, 0.12, 0.14, 0.14, 0.16, 0.1, 0.12, 0.16, 0.1, 0.1, 0.1, 0.1, 0.12, 0.1, 0.24, 0.14, 0.34], y: [0, 0, 0, 0, 0, 0, 0, 14, 60, 96, 104, 84, 46, 0, 14, 0, 0, 0], thud: 13, x: 30, hop: 0.6 },
  peel: { d: [0.12, 0.12, 0.1, 0.1, 0.1, 0.08, 0.08, 0.07, 0.1, 0.1, 0.15, 0.06, 0.08, 0.12, 0.14, 0.16, 0.3, 0.32], y: [0, 0, 0, 0, 0, 0, 40, 18, 0, 12, 0, 0, 0, 0, 0, 0, 0, 0], thud: 8, hop: 0.6 },
  brass: { d: [0.12, 0.1, 0.14, 0.14, 0.14, 0.14, 0.12, 0.1, 0.1, 0.07, 0.09, 0.1, 0.1, 0.14, 0.13, 0.16, 0.2, 0.32], y: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  fan: { d: [0.16, 0.1, 0.1, 0.08, 0.08, 0.08, 0.1, 0.1, 0.14, 0.1, 0.12, 0.12, 0.12, 0.16, 0.14, 0.12, 0.16, 0.34], y: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  orange: { d: [0.2, 0.12, 0.1, 0.08, 0.06, 0.1, 0.1, 0.12, 0.1, 0.08, 0.12, 0.1, 0.1, 0.12, 0.1, 0.1, 0.12, 0.34], y: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], thud: 10, hop: 0.3 },
  melon: { d: [0.16, 0.12, 0.12, 0.12, 0.1, 0.12, 0.1, 0.12, 0.16, 0.1, 0.1, 0.1, 0.06, 0.16, 0.1, 0.12, 0.14, 0.34], y: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  plum: { d: [0.12, 0.12, 0.08, 0.12, 0.1, 0.1, 0.14, 0.14, 0.08, 0.1, 0.08, 0.1, 0.1, 0.1, 0.09, 0.14, 0.16, 0.34], y: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 8, 0] },
};
let A2M = null; fetch('./art2/act2.json').then((r) => r.json()).then((j) => { A2M = j; }).catch(() => {});
const ACTL = {}, wantAct = (n) => ACTL[n] || (ACTL[n] = load('act2_' + n, './art2/act2_' + n + '.webp')); function nextAct() { if (!G.actBag || !G.actBag.length) G.actBag = ACT_LIST.slice().sort(() => Math.random() - 0.5).filter((n, i, a) => !(i === 0 && a.length > 1 && n === G.actLast)); wantAct(G.actBag[0]); }
const ACT_LIST = Object.keys(ACTS), ACTG = { cw: 560, ch: 520, ax: 250, ay: 500, body: 375 };
const EXIT = { 3: ['orange_pop', 'orange', 0], 1: ['lemon_exit', 'lemon', 3], 0: ['cherry_exit', 'cherry', 2] };      

const OWN = new Set([0, 1, 2, 3, 4]);                                                           
let MENUR = null; fetch('./art2/menu4.json').then((r) => r.json()).then((j) => { MENUR = j; }).catch(() => {});
const NAMES = ['cherry', 'lemon', 'plum', 'orange', 'bar', 'seven'];        

const SECOND = [["scrN", "./art2/screen_night.webp"], ["jugBird", "./art2/jug_bird.webp"], ["jugL", "./art2/jug_left.webp"], ["jugU", "./art2/jug_up.webp"], ["jugR", "./art2/jug_right.webp"], ["jugH", "./art2/jug_hat.webp"], ["lever", "./art2/bird_lever.webp"], ["jugBg", "./art2/juggle_bg_portrait.webp"], ["jugBgW", "./art2/juggle_bg_wide.webp"], ["jugBgN", "./art2/juggle_bg_portrait_night.webp"], ["hHorse", "./art2/horse_atlas.webp"], ["hRider", "./art2/rider_atlas.webp"], ["hFarD", "./art2/horse_far_day.webp"], ["hFarN", "./art2/horse_far_night.webp"], ["hPoles", "./art2/horse_poles.webp"], ["hRoof", "./art2/horse_roof.webp"], ["hBanner", "./art2/banner_ride.webp"], ["hFloorP", "./art2/horse_floor_planks.webp"], ["hFloorR", "./art2/horse_floor_rim.webp"], ["hLeg", "./art2/ride_leg.webp"], ["twB", "./art2/tower_blocks.webp"], ["mwR", "./art2/mw_rider.webp"], ["mwP", "./art2/mw_port.webp"], ["mwW", "./art2/mw_wide.webp"], ["mwF", "./art2/mw_fire.webp"], ["mwT", "./art2/mw_title.webp"], ["mwPl", "./art2/mw_plate.webp"], ["twC", "./art2/tower_crown.webp"], ["twHat", "./art2/tower_hat.webp"], ["twSkyD", "./art2/tower_sky_day.webp"], ["twSkyN", "./art2/tower_sky_night.webp"], ["twCloud", "./art2/tower_cloud.webp"], ["twBan", "./art2/banner_tower.webp"], ["jugBgWN", "./art2/juggle_bg_wide_night.webp"], ["jugBanner", "./art2/banner_juggle.webp"], ["sgOff", "./art2/sign_off.webp"], ["sgLet", "./art2/sign_letters.webp"], ["sgFire", "./art2/sign_fire.webp"], ["flame0", "./art2/flame0.webp"], ["flame1", "./art2/flame1.webp"], ["flame2", "./art2/flame2.webp"], ["flame3", "./art2/flame3.webp"], ["bgNight", "./art2/bg_night.webp"], ["sign", "./art2/sign.webp"], ["hotSign", "./art2/sign_hot.webp"], ["sg7on0", "./art2/sign_seven_on0.webp"], ["sg7on1", "./art2/sign_seven_on1.webp"], ["sg7on2", "./art2/sign_seven_on2.webp"], ["sg7off0", "./art2/sign_seven_off0.webp"], ["sg7off1", "./art2/sign_seven_off1.webp"], ["sg7off2", "./art2/sign_seven_off2.webp"]];
SECOND.push(["sgPlain", "./art2/sign_plain.webp"], ["sgScorch", "./art2/scorching.webp"], ["roofP", "./art2/roof_port.webp"], ["roofW", "./art2/roof_wide.webp"], ["roofB", "./art2/roof_bird.webp"]);
const SOON = {}, ASKED = new Map(), ONLY = { port: /^(jugBgW|jugBgWN|mwW|bgNight|roofW)$/, wide: /^(sides|sidesN|jugBg|jugBgN|mwP|scrN|roofP)$/, night: /^(jugBg|jugBgW|hFarD|twSkyD)$/, day: /^(jugBgN|jugBgWN|hFarN|twSkyN)$/ };      
const need = (re, night = true) => { ASKED.set(String(re) + night, [re, night]); const no = [L && L.kind === 'port' ? ONLY.port : ONLY.wide, night ? ONLY.night : ONLY.day]; return Promise.race([Promise.all(SECOND.filter((x) => re.test(x[0]) && !no.some((n) => n.test(x[0]))).map((x) => (SOON[x[0]] && !(FAILED.has(x[0]) && !RUN.has(x[0])) ? SOON[x[0]] : (FAILED.delete(x[0]), SOON[x[0]] = load(x[0], x[1]))))), new Promise((r) => setTimeout(r, 6000))]); };
{ const first = [...[...NAMES, 'fx_pop', 'buttons'].map((n) => load('a_' + n, './art2/a_' + n + '.webp')), load('a_orange_pop', './art2/a_orange_pop.webp'), load('a_lemon_exit', './art2/a_lemon_exit.webp'), load('a_cherry_exit', './art2/a_cherry_exit.webp'), load('frame', './art2/frame.webp'), load('amb', './art2/ambient.webp'), load('scr', './art2/screen.webp'), load('fwheel', './art2/fair_wheel.webp'), load('fcabin', './art2/fair_cabin.webp'), load('bar', './art2/bar_wide.webp'), load('counter', './art2/counter.webp'), load('garR', './art2/gar_ribbon.webp'), load('garP', './art2/gar_pennants.webp'), load('hook', './art2/hook.webp'), load('menu', './art2/menu4.webp'), load('watchA', './art2/bird_watch.webp'), load('watchM', './art2/bird_watch_m.webp'), load('plate', './art2/name_plate.webp'), load('field', './art2/field.webp'), load('cream', './art2/cream.webp'), load('btnOval', './art2/btn_oval.webp'), load('hotset', './art2/hotset.webp'), load('velvet', './art2/velvet.webp'), load('marquee', './art2/marquee.webp'), load('bird7', './art2/bird7.webp'), load('twBird', './art2/tower_bird.webp'), load('twHatW', './art2/tower_hat_worn.webp'),  load('bulbs', './art2/bulbs.webp'), load('bg', './art2/bg_fair.webp'), (LD.logo() ? warm(LD.logo(), 'day', true).then(() => { IMG.logo = LD.logo(); }) : load('logo', './art2/logo.webp')), load('bonusEntry', './art/bonus_entry.webp')]; first.push(load('snd', './art2/snd.webp'), load('spin', './art2/spin.webp'));      
  LD.expect(first.length); const NEED1 = ['field', 'spin', 'a_buttons', 'frame', 'bar', 'scr', 'velvet', ...NAMES.map((n) => 'a_' + n)]; let iv1 = 0; await Promise.race([Promise.all(first.map((q) => q.then(LD.got))), new Promise((r) => { iv1 = setInterval(() => { if (quietFor(0) > 8000 && NEED1.every((k) => IMG[k])) r(); }, 500); })]); clearInterval(iv1); }
{ const wc = document.createElement('canvas'); wc.width = wc.height = 1; const wx = wc.getContext('2d'); await Promise.all(Object.values(IMG).map(async (im) => { try { await im.decode(); wx.drawImage(im, 0, 0, 1, 1); } catch (e) {   } })); }      
await LD.done();

const SAVED = (() => { try { return localStorage.getItem('lr_pick'); } catch (e) { return null; } })();
const G = { touched: SAVED !== null, luckyT: -9, pick: dev('pick') ? +dev('pick') : (SAVED !== null ? +SAVED : null), moment: null, dimOn: true, nightK: 0, signK: 0, fin: null, signPop: -9, lastMult: 1, tou: null, fxs: [], nudge: -9, betI: 3, wait: RGS_ON && !REPLAY, balance: RGS_ON || !DEMO ? 0 : 1000, win: 0, last: null, busy: false, bonus: false, chain: null, bulbs: 0, step: null, banner: null, fatal: null, spinning: [false, false, false, false, false], spinT: 0, taps: [], pops: [], parts: [], rounds: 0, log: [], winT: 0, capT: Infinity, turbo: TURBO0, auto: false, info: false, press: null };
const held = () => G.busy || !!G.auto || G.wait;
let J = {}, TOP = {};      
const LIVE = () => net.kind === 'live', modeNow = () => G.buy || (G.hot ? 'HOT_PLATE' : 'LUCKY_' + (G.pick + 1));
const bet = () => (G.busy && G.roundBet ? G.roundBet : BETS[G.betI]);      
const cells = Array.from({ length: N }, (_, i) => ({ v: (i * 3 + Math.floor(i / 5)) % 5, dx: 0, dy: 0, sc: 1, al: 1, glow: 0, sx: 1, sy: 1 }));
const values = () => cells.map((c) => c.v);


let DCAP = 2.5, SOFT = 6, FDT = 0.016;
let L, S = 1, OX = 0, OY = 0, DPR = 1, VW = 0, VH = 0, REGIONS = [];
const FW = GEO.frame.win, FWIN = FW[2] - FW[0];
function layout() {
  const kind = VW / VH < 0.9 ? 'port' : VH < 340 || VW < 620 ? 'mini' : 'wide';
  const frameAt = (c, top, cx) => { const kf = (c * COLS) / FWIN; return { c, kf, bx: cx - (c * COLS) / 2, by: top + FW[1] * kf, fw: GEO.frame.w * kf, fh: GEO.frame.h * kf }; };
  if (kind === 'port') { const f = frameAt(66, 106, 215); return { kind, w: 430, h: 940, cell: 63.8, cw: 68.6, bx: 43.3, by: 288.8, kf: f.kf, scr: true, logo: { x: 62, y: 8, w: 190 }, tou: { x: 346, y: 198, h: 150 }, pick: { x: 215, y: 654 }, info: { x: 36, y: 40, r: 21 }, snd: { x: 273, y: 31, r: 18 } }; }
  const f = frameAt(74, 4, 640), bw = 900, bh = bw * GEO.barart.h / GEO.barart.w;
  return { kind, w: 1280, h: 720, cell: f.c, bx: f.bx, by: f.by, kf: f.kf, logo: { x: 24, y: 10, w: 330 }, bar: { x: 640 - bw / 2, y: 720 - bh - 2, w: bw, h: bh }, tou: { x: 150, y: 700, h: 420 }, pick: { x: 1110, y: 120 }, info: { x: 1236, y: 36, r: 26 }, snd: { x: 1166, y: 36, r: 26 }, mini: kind === 'mini' };
}
const gx = (col) => L.bx + (col + 0.5) * (L.cw || L.cell);
function resize() {
  DPR = Math.min(DCAP, window.devicePixelRatio || 1); VW = canvas.clientWidth; VH = canvas.clientHeight; const cw9 = Math.round(VW * DPR), ch9 = Math.round(VH * DPR); if (canvas.width !== cw9) canvas.width = cw9; if (canvas.height !== ch9) canvas.height = ch9;      
  L = layout(); S = Math.min(VW / L.w, VH / L.h); OX = (VW - L.w * S) / 2; OY = (VH - L.h * S) / 2;
}
addEventListener('resize', () => { resize(); for (const [re, night] of ASKED.values()) need(re, night); }); resize();      
setTimeout(() => { nextAct(); wantAct('fly'); wantAct('flyin'); }, 1200);      
const NIGHTSET = /^sidesN|^sg|^flame|^hotSign|^sign|^bgNight|^scrN|^lever/; setTimeout(() => need(NIGHTSET), 900); setTimeout(() => { if (!L.scr) nightFrame(); }, 1500);

const tweens = new Set(); const sp = () => (G.turbo ? 2.2 : 1) * (G.hurry || 1);
const tween = (ms, fn = () => {}) => new Promise((res) => tweens.add({ t: 0, d: ms / 1000 / sp(), fn, res }));
const wait = (ms) => tween(ms);
const easeIn = (u) => u * u, easeOut = (u) => 1 - (1 - u) * (1 - u), bounce = (u) => { const o = 1 - u; return u < 1 ? o * o * Math.cos(u * 9) : 0; };


const FONT = (px) => `${Math.round(px)}px Lilita, sans-serif`;
function text(s, x, y, px, fill = '#fff6d8', align = 'center', stroke = '#2a1708') {
  ctx.font = FONT(px); ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  ctx.lineWidth = Math.max(2, px * 0.18); s = say(s); ctx.strokeStyle = stroke; ctx.strokeText(s, x, y); ctx.fillStyle = fill; ctx.fillText(s, x, y);
}
function rrect(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
const FRAMEBB = (await json('./art2/boxes.json')) || {};                                                                           
const frameBox = (n, k) => (IMG['a_' + n] ? FRAMEBB[n + k] || null : null);
function softReveal(rev, x0, y0, w, h, draw) {      
  if (rev >= 1) { draw(1); return; } if (rev <= 0) return;
  for (let j = 0; j < SOFT; j++) { ctx.save(); ctx.beginPath(); ctx.moveTo(x0, y0 - 20);
    for (let x = 0; x <= w + 1; x += 10) { const nz = Math.sin(x * 0.012 + 1.3) + 0.5 * Math.sin(x * 0.027 + rev * 3), y = y0 + h * (rev * 1.4 - 0.2) - j * h * 0.21 / SOFT + nz * h * 0.02; ctx.lineTo(x0 + x, y); }
    ctx.lineTo(x0 + w, y0 - 20); ctx.closePath(); ctx.clip(); draw(1 / (SOFT - j)); ctx.restore(); }
}
function drawSym(v, k, cx, cy, size, sx = 1, sy = 1, al = 1, fill = 0.9) {
  if (k > 0 && v >= 0 && v !== SEVEN && v !== LOCK && NAMES[v]) { const n = NAMES[v], b = frameBox(n, k), r = GEO[n].bb0; if (b && !GEO[n].native) { const w0 = r[2] - r[0], h0 = r[3] - r[1], w = b[2] - b[0], h = b[3] - b[1], cl = (m, m0) => (m > m0 * 1.07 ? m0 * 1.07 / m : m < m0 * 0.93 ? m0 * 0.93 / m : 1); sx *= cl(w, w0); sy *= cl(h, h0); } }                   
  const n = v === LOCK ? 'seven' : NAMES[v]; const im = n && IMG['a_' + n]; if (!im) { if (G.glowChk) console.error('WINNING CELL WITHOUT A PICTURE: no atlas for piece ' + v); return; } if (G.glowChk && k > 0 && !im.complete) console.error('WINNING CELL WITHOUT A PICTURE: atlas not decoded, piece ' + v + ' frame ' + k); const g = GEO[n], bb = g.bb0, s = size * fill / Math.max(bb[3] - bb[1], (bb[2] - bb[0]) * 0.9);   
  ctx.save(); ctx.globalAlpha *= al; ctx.translate(cx, cy + (bb[3] - bb[1]) * s / 2); ctx.scale(sx, sy);
  ctx.drawImage(im, (k % 4) * g.cw, Math.floor(k / 4) * g.ch, g.cw, g.ch, -((bb[0] + bb[2]) / 2) * s, -bb[3] * s, g.cw * s, g.ch * s); ctx.restore();
}
function drawNative(name, k, cx, cy, size, al = 1, fill = 0.9, base = 'orange') {                           
  const im = IMG['a_' + name]; if (!im) return; const g = GEO[name], bb = GEO[base].bb0, s = size * fill / Math.max(bb[3] - bb[1], (bb[2] - bb[0]) * 0.9);
  ctx.save(); ctx.globalAlpha *= al; ctx.translate(cx, cy + (bb[3] - bb[1]) * s / 2); ctx.drawImage(im, (k % 4) * g.cw, Math.floor(k / 4) * g.ch, g.cw, g.ch, -((bb[0] + bb[2]) / 2) * s, -bb[3] * s, g.cw * s, g.ch * s); ctx.restore();
}
function drawAtlas(name, k, cx, by, h, al = 1) {                                          
  const im = IMG['a_' + name]; if (!im) return; const g = GEO[name], bb = g.bb0, s = h / (bb[3] - bb[1]);
  ctx.save(); ctx.globalAlpha *= al; ctx.drawImage(im, (k % 4) * g.cw, Math.floor(k / 4) * g.ch, g.cw, g.ch, cx - ((bb[0] + bb[2]) / 2) * s, by - bb[3] * s, g.cw * s, g.ch * s); ctx.restore();
}
function drawFx(k, cx, cy, size) {                                                         
  const im = IMG.a_fx_pop; if (!im) return; const g = GEO.fx_pop, s = size / 360; ctx.drawImage(im, (k % 4) * g.cw, Math.floor(k / 4) * g.ch, g.cw, g.ch, cx - g.cw * s / 2, cy - g.ch * s / 2, g.cw * s, g.ch * s);
}
function drawBtn(k, cx, cy, r) { const im = IMG.a_buttons; if (!im) return; const g = GEO.buttons, bb = g.bbs[k]; if (!bb) return; const bw = bb[2] - bb[0], bh = bb[3] - bb[1], s = 2 * r / Math.max(bw, bh); ctx.drawImage(im, (k % 4) * g.cw + bb[0], Math.floor(k / 4) * g.ch + bb[1], bw, bh, cx - bw * s / 2, cy - bh * s / 2, bw * s, bh * s); }
const plateText = (P, nm) => (G.busy && G.winT >= G.capT ? 'MAX WIN REACHED' : G.bonus && G.step ? 'BONUS DROP ' + G.step.n + ' OF 5' : doesNow()[0]);
function drawWaveBulbs() {
  if (!G.bulbs || !L.scr || !IMG.scr || G.bonus && !G.cause) return; const k2 = L.h / IMG.scr.height, w2 = IMG.scr.width * k2, x2 = (L.w - w2) / 2, sy2 = IMG.scr.height / L.h, now = performance.now() / 1000;
  for (let q = 0; q < Math.min(5, G.bulbs); q++) { const bx2 = BULBX[q * 2] * L.w / 430; ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.95; ctx.beginPath(); ctx.arc(bx2, 275, 12, 0, 7); ctx.clip(); for (let r = 0; r < 3; r++) ctx.drawImage(IMG.scr, 0, 255 * sy2, IMG.scr.width, 40 * sy2, x2, 255, w2, 40); ctx.restore(); ctx.save(); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 0.45 + 0.2 * Math.sin(now * 6 + q); ctx.fillStyle = '#ff4a1a'; ctx.beginPath(); ctx.arc(bx2, 275, 5, 0, 7); ctx.fill(); ctx.restore(); }
}
function drawFairReact() {
  drawWaveBulbs();
  if (G.litBulb !== null && G.litBulb !== undefined && L.scr && IMG.scr && !G.bonus) { const col = G.litBulb, rx = L.bx + (col + 0.5) * (L.cw || L.cell); let bi = 0, bd = 1e9; BULBX.forEach((v, i) => { const dd = Math.abs(v * L.w / 430 - rx); if (dd < bd) { bd = dd; bi = i; } }); const k2 = L.h / IMG.scr.height, w2 = IMG.scr.width * k2, x2 = (L.w - w2) / 2, sy2 = IMG.scr.height / L.h, bx2 = BULBX[bi] * L.w / 430; ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.65 + 0.3 * Math.sin(performance.now() / 260); ctx.beginPath(); ctx.arc(bx2, 275, 12, 0, 7); ctx.clip(); for (let r = 0; r < 2; r++) ctx.drawImage(IMG.scr, 0, 255 * sy2, IMG.scr.width, 40 * sy2, x2, 255, w2, 40); ctx.restore(); }
  if (L.scr && IMG.hook && !G.fin) { const c = L.cell, hh = c * 0.5, hw = hh * IMG.hook.width / IMG.hook.height; for (let k = 0; k < COLS; k++) ctx.drawImage(IMG.hook, L.bx + (k + 0.5) * (L.cw || c) - hw / 2, L.by - c * 1.45, hw, hh); }      
  const f = G.fair; if (!f || !L.scr || !IMG.scr) return; const u = (performance.now() / 1000 - f.t0) / 0.8; if (u >= 1) { G.fair = null; return; }
  const k = L.h / IMG.scr.height, w = IMG.scr.width * k, x0 = (L.w - w) / 2, sy = IMG.scr.height / L.h;
  if (f.k === 0) { const dy = 20 * Math.sin(Math.PI * Math.min(1, u * 1.25)) * Math.exp(-u * 2.2); ctx.save(); ctx.beginPath(); ctx.rect(-2, 205, 434, 66 + dy); ctx.clip(); ctx.drawImage(IMG.scr, 0, 200 * sy, IMG.scr.width, 70 * sy, x0, 200 + dy, w, 70); ctx.restore(); }
  else if (f.k === 1) { for (let j = 0; j < 3; j++) { const bx = BULBX[(f.b0 + j * 3) % 9], t0 = 0.05 + 0.2 * j, uu = (u - t0) / 0.4; if (uu > 0 && uu < 1) { ctx.save(); ctx.fillStyle = uu < 0.8 ? 'rgba(70,22,10,0.93)' : 'rgba(255,230,140,0.9)'; ctx.beginPath(); ctx.arc(bx, 275, 8, 0, 7); ctx.fill(); ctx.restore(); } } }
  else { const c = L.cell, sx = L.bx + u * (L.cw || L.cell) * COLS * 1.15, y = L.by + ROWS * c + 30 + (sx > L.bx + (L.cw || L.cell) * COLS ? Math.pow((sx - (L.bx + (L.cw || L.cell) * COLS)) / 30, 2) * 12 : 0); ctx.save(); ctx.translate(sx, y); ctx.rotate(u * 14); drawSym(f.v, 0, 0, 0, c * 0.7, 1, 1, 1, 0.9); ctx.restore(); }
}
const lucky = () => G.pick !== null && G.pick !== undefined;
const STRIP_LEN = 40;      
const SEVENS_PER_STRIP = [5, 3, 2, 3, 5], STRIP_LENS = [42, 40, 40, 40, 42];      
function newStrips() {
  return [0, 1, 2, 3, 4].map((col) => { const ns = col === G.pick ? SEVENS_PER_STRIP[col] : 0, a = []; for (let i = 0; i < STRIP_LENS[col] - ns; i++) a.push(i % 5); for (let i = 0; i < ns; i++) a.push(5);
    for (let tries = 0; tries < 50; tries++) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } let ok = true; for (let i = 0; i < a.length; i++) if (a[i] === a[(i + 1) % a.length]) { ok = false; break; } if (ok) break; }
    return a; });
}
function drawColumn(col, t, liftY, scl) {
  const c = L.cell;
  if (G.spinning[col]) {                                                                   
    const speed = c * 12, off = ((t - G.spinT) * speed) % c, n0 = Math.floor((t - G.spinT) * speed / c);
    for (let k = -1; k < ROWS + 1; k++) { const stp = (G.strips || (G.strips = newStrips()))[col], v = stp[(((k - n0) % stp.length) + stp.length) % stp.length], y = L.by + k * c + off + c / 2 + liftY; ctx.globalAlpha = 0.16; drawSym(v, 0, gx(col), y - c * 0.30, c * scl, 1, 1, 1); ctx.globalAlpha = 0.3; drawSym(v, 0, gx(col), y - c * 0.15, c * scl, 1, 1, 1); ctx.globalAlpha = 1; drawSym(v, 0, gx(col), y, c * scl, 1, 1, 1); }   
    return;
  }
  const now = performance.now() / 1000;
  for (const gh of G.ghosts || []) if (gh.col === col && gh.strip) { const e = (G.stripE || [])[col] || 0; if (e >= 1) continue; drawSym(gh.v, 0, gx(col), L.by + (gh.row + e * ROWS) * c + c / 2 + liftY, c * scl, 1, 1, 1, 0.9); }
  for (const gh of G.ghosts || []) if (gh.col === col && !gh.strip && !OWN.has(gh.v)) { const u = Math.max(0, Math.min(1, (now - gh.t0) / gh.dur)); if (u >= 1) continue; ctx.globalAlpha = 1 - u * u; drawSym(gh.v, gh.v === 0 || gh.v === 1 ? 11 : 0, gx(col), L.by + gh.row * c + c / 2 + liftY - Math.sin(u * Math.PI) * c * 0.12, c * (1 + 0.12 * Math.sin(u * Math.PI) - 0.55 * u * u) * scl, 1, 1, 1, 0.9); ctx.globalAlpha = 1; }
  for (let pass = 0; pass < 2; pass++) for (let r = 0; r < ROWS; r++) {                  
    const cl = cells[idx(col, r)]; if (cl.al <= 0 || cl.sc <= 0 || (cl.v === LOCK) !== (pass === 1)) continue;
    const hopE = G.hop && !G.busy ? (now - G.hop.t0 - Math.abs(col - (G.act && G.act.side > 0 ? 4 : 0)) * 0.025) / 0.26 : 9, hopY = hopE > 0 && hopE < 1 ? -c * 0.11 * G.hop.k * Math.sin(Math.PI * hopE) : 0, cx = gx(col) + cl.dx * (L.cw || c), cy = L.by + r * c + c / 2 + cl.dy * c + liftY + hopY; let k = 0;
    if (cl.glow > 0 && cl.v >= 0) k = Math.min(11, Math.floor((now - (cl.wt || 0)) / ((OWN.has(cl.v) ? 0.085 : 0.06) / ((G.climb || 0) >= 6 ? 2 : 1))));
    let bn = 1; if (G.moment && col === G.moment.col) { const tm = now - G.moment.t0 - r * 0.05; if (tm >= 0 && tm < 0.45) bn = 1 + 0.12 * Math.sin(tm / 0.45 * Math.PI); }   
    const clipO = cl.v === 3 && cl.glow > 0; if (clipO) { ctx.save(); ctx.beginPath(); ctx.rect(L.bx + col * (L.cw || c), L.by + r * c, L.cw || c, c); ctx.clip(); }      
    G.glowChk = cl.glow > 0 && cl.v >= 0; ctx.globalAlpha = cl.al; drawSym(cl.v, k, cx, cy, c * cl.sc * scl * bn, cl.sx, cl.sy, 1, cl.v === SEVEN || cl.v === LOCK ? 0.92 : 0.9); ctx.globalAlpha = 1; G.glowChk = false; if (clipO) ctx.restore();
    if (cl.v === LOCK) { ctx.save(); ctx.strokeStyle = '#ffd23a'; ctx.lineWidth = Math.max(2, c * 0.05); ctx.strokeRect(L.bx + col * (L.cw || c) + 3, L.by + r * c + 3, (L.cw || c) - 6, c - 6); ctx.restore(); }
  }
}
function topSplash() {      
  const c = L.cell, now = performance.now() / 1000; for (let col = 0; col < COLS; col++) { const cl = cells[idx(col, 0)]; if (col === G.pick || G.spinning[col] || !(cl.glow > 0) || cl.v < 0 || cl.v === 3 || cl.dy || !OWN.has(cl.v)) continue; const k = Math.min(11, Math.floor((now - (cl.wt || 0)) / (0.085 / ((G.climb || 0) >= 6 ? 2 : 1)))); ctx.save(); ctx.beginPath(); ctx.rect(gx(col) - c * 1.2, L.by - c, c * 2.4, c); ctx.clip(); ctx.globalAlpha = cl.al; G.glowChk = true; drawSym(cl.v, k, gx(col) + cl.dx * (L.cw || c), L.by + c / 2, c * cl.sc, cl.sx, cl.sy, 1, 0.9); G.glowChk = false; ctx.restore(); }
}

const HOTSET = { hot: [0, 0, 360, 112], cold: [366, 0, 360, 112], off: [0, 118, 300, 133], on: [306, 118, 300, 133], puff: [612, 118, 120, 116], puff2: [0, 257, 150, 198] };
const hotPic = (n, x, y, w, al = 1) => { const im = IMG.hotset, q = HOTSET[n]; if (!im) return; const h = w * q[3] / q[2]; ctx.save(); ctx.globalAlpha *= al; ctx.drawImage(im, q[0], q[1], q[2], q[3], x - w / 2, y - h / 2, w, h); ctx.restore(); };
function hotStep(dt) {
  const on = !!G.hot && !REPLAY && !G.stop, now = performance.now() / 1000; if (on !== G.hotWas) { if (G.hotWas !== undefined) { G.hotT = now; if (!G.busy) { if (on) { sfx('max_fire', 1.5, 0.35); sfx('lock', 0.7, 0.8); } else sfx('lock', 0.5, 0.7); } } G.hotWas = on; } G.hotK = Math.max(0, Math.min(1, (G.hotK || 0) + (on ? dt / 0.45 : -dt / 0.35)));
}
const flameAt = (x, y, h, q, al = 1) => { const n = performance.now() / 1000, im = IMG['flame' + ((Math.floor(n * 9 + q * 1.7)) % 4)]; if (!im || h < 1) return; const w = h * im.width / im.height; ctx.save(); ctx.globalAlpha *= al; ctx.translate(x, y); ctx.scale(q % 2 ? 1 : -1, 1 + 0.09 * Math.sin(n * 13 + q * 2.1)); ctx.drawImage(im, -w / 2, -h, w, h); ctx.restore(); };
const hotBase = () => { const c = L.cell, w = (L.cw || c) * (L.kind === 'port' ? 1.5 : 1.95); return { x: gx(2), w, h: w * 112 / 360, y: L.by + c * ROWS + c * (L.kind === 'port' ? -0.12 : 0.02) }; };
function hotBehind() {      
  const k = G.hotK || 0; if (k <= 0) return; const c = L.cell, B = hotBase(), age = performance.now() / 1000 - (G.hotT === undefined ? -9 : G.hotT), pop = !G.hot ? 1 : age < 0.13 ? 0.3 + 1.6 * age / 0.13 : 1 + 0.9 * Math.exp(-(age - 0.13) * 7), e = G.hot ? Math.min(1, k * 5) : k * k * (3 - 2 * k);        for (const [dx, h, q] of [[-0.72, 0.95, 0], [0.72, 1.02, 1], [-0.56, 1.42, 2], [0.56, 1.32, 3]]) flameAt(B.x + dx * (L.cw || c), B.y + B.h * 0.3, c * h * e * pop, q);
}
function hotFront() {      
  const k = G.hotK || 0, now = performance.now() / 1000, B = hotBase(), c = L.cell, off = G.hot ? 9 : now - (G.hotT === undefined ? -9 : G.hotT);
  if (k > 0) { hotPic('cold', B.x, B.y + B.h / 2, B.w, Math.min(1, k * 4)); hotPic('hot', B.x, B.y + B.h / 2, B.w, k * (0.9 + 0.1 * Math.sin(now * 5))); for (let q = 0; q < 5; q++) flameAt(B.x + (q - 2) * B.w * 0.17, B.y + B.h * 0.24, c * (0.2 + 0.06 * ((q * 2) % 3)) * k, q + 4); }
  if (off < 0.5) for (const s of [-1, 1]) { const u = off / 0.5, im = IMG.hotset, q = HOTSET.puff2, x = B.x + s * (L.cw || c) * 0.66, h = c * (0.45 + 0.7 * u), w = h * q[2] / q[3] * 0.45; if (im) { ctx.save(); ctx.globalAlpha = 0.7 * Math.min(1, (1 - u) * 2.2); ctx.translate(x + s * c * 0.06 * u, B.y + B.h * 0.2 - c * 0.35 * u); ctx.scale(s, 1); ctx.drawImage(im, q[0], q[1], q[2], q[3], -w * 0.25, -h, w, h); ctx.restore(); } }       
  for (const z of G.siz || []) { const u = (now - z.t0) / 0.75; if (u < 0 || u >= 1) continue; const x = gx(z.c), y = L.by + (z.r + 0.97) * c, a = Math.min(1, u / 0.12, (1 - u) / 0.35); for (const s of [-1, 1]) flameAt(x + s * c * 0.33, y, c * 0.5 * a, s + 5); } if (G.siz) G.siz = G.siz.filter((z) => now - z.t0 < 0.8);
}
function drawBoard(t) {                                                                    
  const c = L.cell, bw = c * COLS, bh = c * ROWS, P = lucky() ? G.pick : -1;
  const cw = L.cw || c; const bw2 = cw * COLS; ctx.save(); if (!L.scr) { ctx.fillStyle = G.bonus ? '#3b1d52' : '#22183a'; ctx.fillRect(L.bx, L.by, bw2, bh);
  ctx.strokeStyle = '#463668'; ctx.lineWidth = Math.max(1, c * 0.02); ctx.beginPath(); for (let i = 1; i < COLS; i++) { ctx.moveTo(L.bx + i * cw, L.by); ctx.lineTo(L.bx + i * cw, L.by + bh); } for (let i = 1; i < ROWS; i++) { ctx.moveTo(L.bx, L.by + i * c); ctx.lineTo(L.bx + bw2, L.by + i * c); } ctx.stroke(); }
  ctx.beginPath(); ctx.rect(L.bx, L.by, bw2, bh); ctx.clip();
  for (let col = 0; col < COLS; col++) if (col !== P) drawColumn(col, t, 0, 1);
  if (P >= 0 && G.dimOn && (!G.busy || G.spinning.some(Boolean))) { ctx.fillStyle = 'rgba(8,4,22,' + (G.busy ? 0.30 : 0.42) + ')'; for (let col = 0; col < COLS; col++) if (col !== P) ctx.fillRect(L.bx + col * cw, L.by, cw, bh); }
  ctx.restore();
}
function drawLucky(t) {                                                                    
  const c = L.cell, cw = L.cw || c, bh = c * ROWS, P = G.pick, px = L.bx + P * cw, now = performance.now() / 1000, pulse = Math.max(0, 1 - (now - G.luckyT) * 2.5);
  const lift = 0, EDGE = c * 0.12, top = L.by - EDGE, w = cw * 1.16, x = px - cw * 0.08;
  ctx.save(); ctx.save(); ctx.beginPath(); ctx.rect(x - c, L.by, w + c * 3, bh + c); ctx.clip(); ctx.fillStyle = 'rgba(6,2,16,0.6)'; rrect(x + c * 0.09, top + c * 0.14, w, bh + EDGE - c * 0.05, c * 0.1); ctx.fill(); ctx.restore();          
  { const hh = bh + EDGE + c * 0.09, V = IMG.velvet; if (V) { const sc = V.width, sh = V.height, cs = 150, cd = Math.min(w * 0.34, 30);      
      const xs = [0, cs, sc - cs, sc], ys = [0, cs, sh - cs, sh], xd = [x, x + cd, x + w - cd, x + w], yd = [top, top + cd, top + hh - cd, top + hh];
      for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) ctx.drawImage(V, xs[i], ys[j], xs[i + 1] - xs[i], ys[j + 1] - ys[j], xd[i], yd[j], xd[i + 1] - xd[i], yd[j + 1] - yd[j]);
      if (G.hotK > 0 && P === 2) { const y9 = L.by + bh, g9 = ctx.createLinearGradient(0, y9, 0, y9 - c * 3.6); g9.addColorStop(0, 'rgba(255,92,12,0.62)'); g9.addColorStop(0.45, 'rgba(226,50,20,0.3)'); g9.addColorStop(1, 'rgba(190,30,30,0)'); ctx.save(); ctx.globalAlpha = G.hotK * (0.9 + 0.1 * Math.sin(now * 4.3)); ctx.fillStyle = g9; ctx.fillRect(x + cd * 0.5, y9 - c * 3.6, w - cd, c * 3.6 + EDGE * 0.4); ctx.restore(); }
      if (pulse > 0) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.25 * pulse; ctx.fillStyle = '#b48cff'; ctx.fillRect(x + cd, top + cd, w - cd * 2, hh - cd * 2); ctx.restore(); } }
    else { ctx.fillStyle = '#ffd25a'; rrect(x, top, w, hh, c * 0.1); ctx.fill(); ctx.fillStyle = pulse > 0 ? '#6a4cb0' : '#3d2a6e'; rrect(x + c * 0.05, top + c * 0.05, w - c * 0.1, bh + EDGE, c * 0.07); ctx.fill(); } }
  ctx.save(); ctx.beginPath(); ctx.rect(x + c * 0.05, top + c * 0.02, w - c * 0.1, bh + EDGE + c * 0.04); ctx.clip(); ctx.translate(0, -lift); ctx.translate(px + cw / 2, L.by + bh / 2); ctx.translate(-(px + cw / 2), -(L.by + bh / 2));
  drawColumn(P, t, 0, 1); ctx.restore();
  { const now = performance.now() / 1000; for (const gh of G.ghosts || []) if (!gh.strip && EXIT[gh.v]) { const k = EXIT[gh.v][2] + Math.floor((now - gh.t0) / 0.07); if (k <= 11) drawNative(EXIT[gh.v][0], k, gx(gh.col), L.by + gh.row * c + c / 2, c, 1, 0.9, EXIT[gh.v][1]); } }      
  ctx.restore();
  const fs = G.flySeven; {
    if (L.scr && IMG.scr && fs && fs.atTo === P && fs.since < 0.45) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; BULBX.forEach((bxx) => { const d = Math.abs(bxx * L.w / 430 - (px + cw / 2)) / (L.w * 0.5), on = fs.since * 5 - d * 1.2; if (on > 0) { ctx.globalAlpha = Math.min(1, on) * 0.9; { const k2 = L.h / IMG.scr.height, w2 = IMG.scr.width * k2, x2 = (L.w - w2) / 2, sy2 = IMG.scr.height / L.h, bx2 = bxx * L.w / 430; ctx.save(); ctx.beginPath(); ctx.arc(bx2, 275, 11, 0, 7); ctx.clip(); for (let r = 0; r < 2; r++) ctx.drawImage(IMG.scr, 0, 255 * sy2, IMG.scr.width, 40 * sy2, x2, 255, w2, 40); ctx.restore(); } } }); ctx.restore(); } }        
}

function drawGarland(t, dt) {
  const now = performance.now() / 1000, free = !G.busy && !G.scene && !G.bonus && !G.fin && !G.auto && !G.hot; if (!free) G.garT = now; const want = free && now - (G.garT || -9) > 0.35 ? 1 : 0; G.garK = Math.max(0, Math.min(1, (G.garK === undefined ? 1 : G.garK) + (want ? 1 : -1) * (dt || 0.016) / (want ? 0.45 : 0.28))); if (G.garK <= 0 || !IMG.garR || !IMG.garP) return;
  if (want !== G.garW) { if (G.garW !== undefined) sfx('garland', want ? 0.9 : 1.15, 0.28); G.garW = want; }
  const ez = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }, clothK = ez(G.garK / 0.5), penK = ez((G.garK - 0.35) / 0.65), cw = L.cw || L.cell, mini = L.kind === 'mini', rw = L.scr ? 430 : L.cell * COLS + 172, rh = rw * IMG.garR.height / IMG.garR.width, cx = L.bx + cw * 2.5, ry = L.scr ? 193 : 8, P = lucky() ? G.pick : -1, pw0 = IMG.garP.width / 5, sag = [0, 0.018, 0.026, 0.018, 0], fast = now - (G.nudge || -9) < 1.2; G.penA = (G.penA || 0) + (dt || 0) * (fast ? 7 : 3.2);
  if (penK > 0) for (let q = 0; q < COLS; q++) { const near = q === P ? 1 - Math.pow(1 - Math.min(1, Math.max(0, now - G.luckyT) / 0.3), 3) : 0, w = cw * (mini ? 0.74 : 0.6) * (1 + 0.42 * near), h = w * IMG.garP.height / pw0, x = gx(q), y0 = ry + rh * 0.78 + sag[q] * rw * 0.5, wave = P < 0 ? Math.max(0, Math.sin(G.penA - q * 0.75)) : 0, rot = Math.sin(t * 1.5 + q * 1.3) * 0.025 + (P < 0 ? wave * 0.1 * Math.sin(t * 9) : 0);
    ctx.save(); ctx.beginPath(); ctx.rect(-600, ry + rh * 0.62 + sag[q] * rw * 0.5, L.w + 1200, 600); ctx.clip(); ctx.translate(x, y0 - (1 - penK) * h * 1.05); ctx.rotate(rot); const sc = 1 + 0.06 * wave; ctx.scale(sc, sc); ctx.drawImage(IMG.garP, q * pw0, 0, pw0, IMG.garP.height, -w / 2, 0, w, h);
    if (q === P) text(String(q + 1), 0, h * 0.55 + w * 0.36, w * 0.5, '#fff6d8'); else text(String(q + 1), 0, h * 0.54, w * 0.56, '#fff6d8');
    ctx.restore(); }
  ctx.save(); ctx.translate(cx, ry); ctx.save(); ctx.globalAlpha = Math.min(1, clothK * 4); ctx.scale(0.86 + 0.14 * clothK, 0.12 + 0.88 * clothK); ctx.drawImage(IMG.garR, -rw / 2, 0, rw, rh);
  if (!mini && P >= 0 && clothK > 0.4) { ctx.globalAlpha = Math.min(1, (clothK - 0.4) * 3); glow(ctx, [0, 'rgba(58,8,62,0.72)', 0.6, 'rgba(58,8,62,0.5)', 1, 'rgba(58,8,62,0)'], 0, rh * 0.755, rw * 0.2, rh * 0.3); inkFit(PROFILE[P], 0, rh * (L.scr ? 0.69 : 0.755), rh * (L.scr ? 0.33 : 0.36), rw * 0.5, 'center', '#ffffff'); } else if (!mini && clothK > 0.4) { ctx.globalAlpha = Math.min(1, (clothK - 0.4) * 3); const px = rh * 0.205; for (const [fx, b, dy] of [[-0.235, 'BONUSES', 0], [0, 'BIG WINS', 0.065], [0.235, 'BONUSES', 0]]) { text('MORE', rw * fx, rh * (0.555 + dy), px, '#fff6d8'); text(b, rw * fx, rh * (0.765 + dy), px, '#fff6d8'); } }
  ctx.restore(); ctx.restore();
}
let FNIGHT = null;
function nightFrame() { if (FNIGHT || !IMG.frame) return FNIGHT; const o = document.createElement('canvas'); o.width = IMG.frame.width; o.height = IMG.frame.height; const x = o.getContext('2d'); x.drawImage(IMG.frame, 0, 0); x.globalCompositeOperation = 'multiply'; x.fillStyle = '#c08f72'; x.fillRect(0, 0, o.width, o.height); x.globalCompositeOperation = 'lighter'; { const lamp = (px, py, r) => { const g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, 'rgba(255,176,84,0.34)'); g.addColorStop(1, 'rgba(255,150,60,0)'); x.fillStyle = g; x.fillRect(px - r, py - r, r * 2, r * 2); }; for (let q = 0; q < 10; q++) lamp(236 + q * 103, 280, 150); for (const px of [154, 1243]) for (const py of [545, 628, 794, 877, 1040, 1119]) lamp(px, py, 130); } x.globalCompositeOperation = 'destination-in'; x.drawImage(IMG.frame, 0, 0); return (FNIGHT = o); }
const must = () => ['field', 'spin', 'a_buttons', ...NAMES.map((n) => 'a_' + n), ...(L.kind === 'port' ? ['scr'] : ['frame', 'bar'])].filter((k) => !IMG[k]), lacking = () => must().length > 0; setInterval(() => { if (G.stop && G.stop.pic) for (const k of must()) if (!RUN.has(k) && SRC[k]) load(k, SRC[k]); }, 8000);      
function drawFrame(t = 0) {
  if (!IMG.frame) return;
  const fk = L.kf, fx = L.bx - FW[0] * fk, fy = L.by - FW[1] * fk, fw = GEO.frame.w * fk, fh = GEO.frame.h * fk; ctx.drawImage(IMG.frame, fx, fy, fw, fh);
  if (G.nightK > 0.01) { ctx.globalAlpha = G.nightK; ctx.drawImage(nightFrame(), fx, fy, fw, fh); ctx.globalAlpha = 1; drawBulbs(t); }
}
function drawBulbs(t) {
  const c = L.cell, bw = (L.cw || c) * COLS, bh = c * ROWS, bb = IMG.bulbs; if (!bb) return; const hw = bb.width / 2, r = c * 0.13, h = r * 2 * bb.height / hw, ph = Math.floor(t * 9);
  const pts = [], fk = L.kf, FX = (v) => L.bx + (v - FW[0]) * fk, FY = (v) => L.by + (v - FW[1]) * fk;      
  for (let q = 0; q < 3; q++) for (const z of [0.335, 0.665]) for (const x of [154, 1243]) pts.push([FX(x), FY([462, 711, 960][q] + z * [249, 249, 239][q])]);
  for (let q = 0; q < 10; q++) pts.push([FX(236 + q * 103), FY(290)]);
  ctx.globalAlpha = G.nightK; pts.forEach((p, i) => { const on = ((i + ph) % 2) === 0; ctx.drawImage(bb, on ? hw : 0, 0, hw, bb.height, p[0] - r, p[1] - h / 2, r * 2, h); }); ctx.globalAlpha = 1;
}
let SGN = null; fetch('./art2/sign_parts.json').then((r) => r.json()).then((j) => { SGN = j; }).catch(() => {});
const HSW = () => (L.scr ? 0.86 : 0.58);      
let BARC = null;
const curtain = () => { const sc = G.scene; if (!sc || (sc.kind !== 'juggle' && sc.kind !== 'horse')) return 0; const u = performance.now() / 1000 - sc.t0, D = sc.dur || (sc.kind === 'horse' ? 10.4 : 9.4), e = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }; return u < 0.55 ? e(u / 0.55) : u > D - 0.55 ? 1 - e((u - (D - 0.55)) / 0.55) : 1; };      
const under = () => (L.bar ? L.h + 40 - (L.bar.y - 8) : 40);
function valance(g, y, h) {      
  const n = Math.max(6, Math.round(g.bw / 58)), w = g.bw / n, d = Math.min(24, h * 0.6), path = (o) => { ctx.beginPath(); ctx.moveTo(g.bx0, y + o); ctx.lineTo(g.bx0 + g.bw, y + o); ctx.lineTo(g.bx0 + g.bw, y + h - d + o); for (let q = n - 1; q >= 0; q--) ctx.quadraticCurveTo(g.bx0 + (q + 0.5) * w, y + h + d + o, g.bx0 + q * w, y + h - d + o); ctx.closePath(); };
  ctx.save(); ctx.fillStyle = 'rgba(20,4,16,0.10)'; for (const o of [4, 8, 12, 16]) { path(o); ctx.fill(); } path(0); ctx.clip(); const sh = g.bi.height * 0.035; ctx.drawImage(g.bi, 0, g.bi.height - sh, g.bi.width, sh, g.bx0, y, g.bw, h); ctx.restore(); ctx.save(); path(0); ctx.strokeStyle = '#7a1010'; ctx.lineWidth = 3; ctx.stroke(); ctx.restore();
}      
let BARG = null;
function grabBar() {      
  const B = L.bar, p = S * DPR, x0 = Math.floor((OX + B.x * S) * DPR), y0 = Math.floor((OY + B.y * S) * DPR), w0 = Math.ceil(B.w * p) + 1, h0 = Math.ceil(B.h * p) + 1; if (!BARC || BARC.width < w0 || BARC.height < h0) { BARC = document.createElement('canvas'); BARC.width = w0; BARC.height = h0; } const o = BARC.getContext('2d');
  o.setTransform(1, 0, 0, 1, 0, 0); o.globalCompositeOperation = 'source-over'; o.clearRect(0, 0, BARC.width, BARC.height); o.drawImage(canvas, x0, y0, w0, h0, 0, 0, w0, h0); if (G.scene && G.scene.night) { if (!BARG || BARG.h !== h0) { BARG = { h: h0, g: o.createLinearGradient(0, 0, 0, h0) }; BARG.g.addColorStop(0, 'rgba(70,30,140,0.26)'); BARG.g.addColorStop(1, 'rgba(24,8,70,0.12)'); } o.fillStyle = BARG.g; o.fillRect(0, 0, w0, h0); } o.globalCompositeOperation = 'destination-in'; o.drawImage(IMG.bar, (OX + B.x * S) * DPR - x0, (OY + B.y * S) * DPR - y0, B.w * p, B.h * p); BARC.x0 = x0; BARC.y0 = y0; BARC.w0 = w0; BARC.h0 = h0; return BARC;
}
const scorch = () => (G.menu && G.menu.view === 'confirm' ? G.menu.item : G.buy) === 'BUY_SCORCHING';
function drawHotSign(u, bn, w, h) {      
  if (!SGN || !IMG.sgOff || !IMG.sgFire || !IMG.sg7on0 || !IMG.sg7off2 || !IMG.sg7on1 || !IMG.sgLet) { ctx.drawImage(IMG.hotSign, -w / 2, -h * 0.5, w, h); return; }
  const wait7 = G.cause && G.cause.cells.length, cu = wait7 ? bn - G.cause.t0 : 9, got = wait7 ? Math.min(3, G.cause.cells.filter((c2, q2) => cu > 1.0 + 0.14 * q2).length) : 3, k = w / SGN.w;
  ctx.save(); ctx.translate(-w / 2, -h * 0.5); ctx.scale(k, k); const sco = scorch() && IMG.sgPlain && IMG.sgScorch; ctx.drawImage(sco ? IMG.sgPlain : IMG.sgOff, 0, 0, SGN.w, SGN.h);
  if (got > 0) { const since = wait7 ? cu - 1.0 - 0.14 * (got - 1) : 9, amt = 0.4 + 0.2 * (got - 1) + 0.2 * Math.min(1, Math.max(0, since) / 0.25), st = Math.floor(u * 11); ctx.save(); ctx.beginPath(); ctx.roundRect(78, 222, 752, 330, 34); ctx.clip();
    for (const [f, sy, fl] of [[(st + 4) % 8, 1.2, -1], [st % 8, 1, 1]]) { const fh = SGN.fh * sy * amt; ctx.save(); ctx.translate(454, 553); ctx.scale(fl * 1.0, 1); ctx.drawImage(IMG.sgFire, 0, f * SGN.fh, SGN.fw, SGN.fh, -SGN.fw / 2, -fh, SGN.fw, fh); ctx.restore(); } ctx.restore(); }
  ctx.save(); if (sco) { ctx.translate(454, 302); ctx.scale(0.72, 0.72); ctx.translate(-256, -347); }
  for (const q of [0, 2, 1]) { const pop = q < got && wait7 ? Math.max(0, 1 - (cu - 1.0 - 0.14 * q) / 0.3) : 0, cx7 = [140, 256, 356][q]; ctx.save(); if (pop > 0) { ctx.translate(cx7, 340); ctx.scale(1 + 0.12 * pop, 1 + 0.12 * pop); ctx.translate(-cx7, -340); } ctx.drawImage(IMG[(q < got ? 'sg7on' : 'sg7off') + q], 70, 200); ctx.restore(); }      
  ctx.restore(); if (sco) { const lw = 610, lh = lw * IMG.sgScorch.height / IMG.sgScorch.width; ctx.drawImage(IMG.sgScorch, 454 - lw / 2, 548 - lh, lw, lh); } else ctx.drawImage(IMG.sgLet, 0, 0, SGN.w, SGN.h);
  const run = Math.floor(u * 9), n = SGN.bulbs.length; SGN.bulbs.forEach(([x, y], q) => { const on = got < 3 ? q < Math.round(n * got / 3) : (q + run) % 3 !== 0; if (!on) return; ctx.save(); ctx.beginPath(); ctx.arc(x, y, SGN.r, 0, 7); ctx.clip(); ctx.drawImage(IMG.hotSign, x - SGN.r, y - SGN.r, SGN.r * 2, SGN.r * 2, x - SGN.r, y - SGN.r, SGN.r * 2, SGN.r * 2); ctx.restore(); });
  ctx.restore();
}
const BASE_LADDER = [1, 2, 3, 5, 8], BONUS_LADDER = [1, 1, 2, 2, 3, 4, 5, 6, 8, 10, 12, 15, 20, 25, 30, 40, 50, 60, 75, 100];      
function drawMult(fx, fy, fw, fh, sevens, lad, n, total, pop) {      
  const cx = fx + fw / 2, last = lad.length, base = lad === BASE_LADDER, X9 = (v) => 'x' + num(v), col = total >= 100 ? '#ff9a3a' : '#ffd25a', wd = (t, px) => { ctx.font = FONT(px); return ctx.measureText(say(t)).width; };
  const f8 = L.kind === 'mini' ? 0.21 : 0.19, pair = (a, b, y, pa, pb, ca, cb, pp) => { const wa = wd(a, pa), wb = wd(b, pb), g = fw * 0.045, f = Math.min(1, fw * 0.94 / (wa + wb + g)), x0 = cx - (wa + wb + g) * f / 2; ink(a, x0, y, pa * f, 'left', ca); ctx.save(); ctx.translate(x0 + (wa + g + wb / 2) * f, y); ctx.scale(pp, pp); ink(b, 0, 0, pb * f, 'center', cb); ctx.restore(); };
  const now9 = lad[Math.max(0, n - 1)]; let ch = n; while (ch < last && lad[ch] === now9) ch++; const top = ch >= last, away = ch - n + 1; G.bulbLocal = [cx, fy + fh * 0.78];
  pair('NOW', X9(total), fy + fh * 0.35, fh * f8, fh * 0.6, '#ffffff', col, pop);
  if (base && n >= 5) inkFit('BONUS!', cx, fy + fh * 0.8, fh * 0.3, fw * 0.9, 'center', '#ff9a3a'); else if (top) inkFit('TOP STEP', cx, fy + fh * 0.8, fh * 0.24, fw * 0.9, 'center', '#ffe9b0'); else pair(away > 1 ? 'IN ' + away + ' WAVES' : 'NEXT', X9(sevens * lad[ch]), fy + fh * 0.8, fh * f8, fh * 0.32, '#b9a6d8', '#ffffff', 1);
}
function drawSign(t) { if (G.scene && (G.scene.kind === 'tower' || G.scene.kind === 'maxwin')) { const q = G.scene, u = performance.now() / 1000 - q.t0, k = Math.max(Math.min(1, u / 0.4), 0) * (1 - Math.max(0, Math.min(1, (u - (q.kind === 'maxwin' ? MW_D : TW_D) + 0.45) / 0.4))), y = k * k * 240; if (k >= 1 || q.skip) return; ctx.save(); ctx.translate(0, -y); drawBtn(11, L.info.x, L.info.y, L.info.r); G.scene = null; try { drawSign(t); } finally { G.scene = q; } ctx.restore(); return; } if (G.scene) return;
  const k = Math.max(0, Math.min(1, (G.signK - 0.45) / 0.55)); if (k < 0.02 || !IMG.sign) return; const wide = L.kind !== 'port', lg = L.logo, w = wide ? lg.w * 0.95 : 196, h = w * IMG.sign.height / IMG.sign.width, cx = lg.x + lg.w / 2, top = wide ? -h * 0.1 : -14;
  const sin = performance.now() / 1000, since = sin - G.signPop, kick = since < 1.2 ? Math.exp(-since * 3.2) * 0.07 * Math.sin(since * 14) : 0, rot = 0.012 * Math.sin(t * 1.7) + kick, pop = since < 0.4 ? 1 + (G.fast ? 0.07 : 0.2) * Math.sin(Math.min(1, since / 0.4) * Math.PI) : 1;
  ctx.save(); ctx.globalAlpha = 1; ctx.translate(cx, top); ctx.rotate(rot); ctx.translate(0, k < 1 ? -(1 - k) * h * 0.8 : 0); ctx.drawImage(IMG.sign, -w / 2, 0, w, h);
  const fx = -w / 2 + w * 0.1077, fy = h * 0.3616, fw = w * 0.789, fh = h * 0.509; let c = G.chain; const big = G.fin; if (c && G.step && c.st !== G.step.n) c = null;      
  const sm = G.stepMult || 1, mult = c ? c.mult : G.step ? (G.step.landed ? sm : G.step.prev) : G.lastMult; if (G.step && !G.step.landed && mult !== G.step.prev && !G.step.warned) { G.step.warned = 1; console.error('WIN animation SIGN GIVES AWAY THE SEVEN: shows x' + mult + ' before the seven landed (was x' + G.step.prev + ')'); } if (c) G.lastMult = c.mult;
  const wv = G.step && c ? c.mult / sm : 1; if (G.step && c && Math.abs(wv - Math.round(wv)) > 1e-6 && !G.signWarn) { G.signWarn = 1; console.error('WIN animation SIGN MISMATCH: sevens x' + sm + ' wave x' + wv + ' total x' + c.mult); }
  const small = G.step && c && c.mult !== sm ? 'STEP ' + G.step.n + '/5  SEVENS x' + sm + '  WAVE x' + Math.round(wv) : G.step ? 'STEP ' + G.step.n + '/5' : c ? 'WAVE ' + c.n + (c.sevens ? ': SEVENS PAY' : ': FRUIT PAYS') : G.bonus ? (scorch() ? 'SCORCHING' : 'HOT SEVENS') : '';
  ctx.beginPath(); ctx.rect(fx, fy, fw, fh); ctx.clip();
  if (G.bonus || G.wasBonus) {      
    const seven = sm, ladder = c ? Math.round(wv) : (G.waveShown || 1); if (c) G.waveShown = ladder;
    if (G.sevenMax && seven < G.sevenMax && !G.sevenWarn) { G.sevenWarn = 1; console.error('WIN animation SEVENS BOX FELL from x' + G.sevenMax + ' to x' + seven); } if (seven > (G.sevenMax || 0)) G.sevenMax = seven;
    const flash = G.boxFlash && performance.now() / 1000 - G.boxFlash < 0.5 ? 1 + 0.18 * Math.sin((performance.now() / 1000 - G.boxFlash) / 0.5 * Math.PI) : 1;
    if (c && Math.round(wv) !== BONUS_LADDER[Math.min(G.waveNo, 20) - 1] && !G.ladWarn) { G.ladWarn = 1; console.error('WIN animation LADDER: wave ' + G.waveNo + ' shows x' + wv); }
    drawMult(fx, fy, fw, fh, seven, BONUS_LADDER, G.waveNo || 0, seven * ladder, (since < 0.4 ? pop : 1) * flash);
    ctx.restore(); return;
  }
  if (c && G.bulbLocal) G.bulbAt = [cx + G.bulbLocal[0], top + G.bulbLocal[1]];
  if (c) drawMult(fx, fy, fw, fh, 1, BASE_LADDER, c.n, mult, pop); else { ctx.save(); ctx.translate(0, fy + fh * 0.5); ctx.scale(pop, pop); ink('x' + mult, 0, 0, fh * 0.52, 'center', '#ffffff'); ctx.restore(); }
  ctx.restore();
}
const winRaw = () => { if (G.winHold !== undefined && G.winHold !== null) return G.winHold; const r = G.winRamp, n = performance.now() / 1000; if (r && n - r.t0 < (r.dur || 0.6)) { if (n < r.t0) return r.from; const k = (n - r.t0) / (r.dur || 0.6); const st = bet() * 0.1; return Math.min(r.to, Math.max(r.from, Math.round((r.from + (r.to - r.from) * (1 - Math.pow(1 - k, 2))) / st) * st)); } return G.win; };                                                         
const bounceOut = (x) => (x < 1 / 2.75 ? 7.5625 * x * x : x < 2 / 2.75 ? 7.5625 * (x -= 1.5 / 2.75) * x + 0.75 : x < 2.5 / 2.75 ? 7.5625 * (x -= 2.25 / 2.75) * x + 0.9375 : 7.5625 * (x -= 2.625 / 2.75) * x + 0.984375);
const winShown = () => { const v = winRaw(); if (v > (G.winMax || 0)) G.winMax = v; else if (v < (G.winMax || 0) - 0.005 && !G.winWarned) { G.winWarned = true; console.error('WIN window would drop from ' + G.winMax + ' to ' + v + ' ' + JSON.stringify({ r: G.winRamp, w: G.win, t: G.winT, rid: G.rid, hold: G.winHold, sc: !!G.scene, busy: G.busy })); } return G.winMax || 0; };   
const JLANES = [[-1, 0, 0.7], [1, 3, 0.95], [-1, 1, 1.2], [1, 2, 1.45]];      
function jugGeo() {      
  const port = L.kind === 'port', RH = L.bar ? L.bar.y - 8 : 672, night = !!(G.scene && G.scene.night), bi = (port ? (night ? IMG.jugBgN : IMG.jugBg) : (night ? IMG.jugBgWN : IMG.jugBgW)) || IMG.jugBgN || IMG.jugBgWN || IMG.jugBg || IMG.jugBgW; if (!bi) return null;
  const full = Math.max(L.w, VW / S) + 4, cov = Math.max(full / bi.width, RH / bi.height), bw = bi.width * cov, bh = bi.height * cov, bx0 = (L.w - bw) / 2, by0 = port ? 0 : RH - bh, ctr = by0 + bh * (port ? 0.775 : 0.9);
  const sk = (port ? 0.48 : 0.65) * RH / 480, catchY = ctr - 250 * sk, xs = [-255, -155, 155, 255].map((v) => v * sk), top = Math.max(RH * 0.1, by0 + bh * 0.05);
  return { RH, bi, bw, bh, bx0, by0, ctr, sk, catchY, xs, apY: top + 45 * sk, fs: 90 * sk, cx: L.w / 2 };
}
const JHAT = [4.7, 4.95, 5.2, 5.45], JHT = 1.15;      
function jugFlights() {      
  const fl = []; JLANES.forEach(([side, lane, t0], q) => { let ts = t0; for (; ts + 1 <= JHAT[q] + 0.01; ts++) fl.push({ q, lane, side, ts, te: ts + 1 }); fl.push({ q, lane, side, ts, te: ts + JHT, hat: true }); }); return fl;
}
function jugFruit(u, g) {
  const out = [], H = g.catchY - g.apY;
  for (const f of jugFlights()) if (u >= f.ts && u < f.te) { const p = (u - f.ts) / (f.te - f.ts), tx = g.cx + g.xs[f.lane]; if (f.hat) { const hx = g.cx + 23 * g.sk, hy = g.ctr - 178 * g.sk; out.push({ q: f.q, x: tx + (hx - tx) * p, y: g.catchY + (hy - g.catchY) * p - 4 * H * 1.06 * p * (1 - p), rot: u * 3 + f.q, lane: f.lane }); } else out.push({ q: f.q, x: tx, y: g.catchY - 4 * H * p * (1 - p), rot: u * 3 + f.q, lane: f.lane }); }
  return out;
}
function jugEvents(g) { const e = jugFlights().map((f) => ({ t: f.te, kind: 'catch', side: f.side, hat: !!f.hat })).sort((a, b2) => a.t - b2.t); e[e.length - 1].kind = 'beak'; return e; }
function horseEvents(D) { const ev = [], P = 0.85, u0 = 0.9; for (let k = 0; u0 + P / 2 + k * P < D - 2.6; k++) ev.push({ t: u0 + P / 2 + k * P, kind: 'peak' }); ev[ev.length - 1].kind = 'last'; return ev; }
function prizePlate(cx, y, w, v, amount) { const im = IMG.mwPl; if (!im || v <= 0 || !(amount > 0)) return; const h = w * im.height / im.width, k = bounceOut(Math.min(1, v / 0.4)); ctx.save(); ctx.translate(cx, y + h / 2); ctx.scale(k, k); ctx.drawImage(im, -w / 2, -h / 2, w, h); const tx = '+' + money(amount); let px = h * 0.64; ctx.font = FONT(px); const m = ctx.measureText(tx).width; if (m > w * 0.82) px *= w * 0.82 / m; text(tx, 0, h * 0.02, px, '#ffe27a'); ctx.restore(); }      
function swingBanner(bi, cx, y, bw, v) { const bh = bw * bi.height / bi.width, k = bounceOut(Math.max(0, Math.min(1, v / 0.5))); ctx.save(); ctx.translate(cx, y - bh - (1 - k) * (y + bh * 2)); ctx.rotate(0.07 * Math.sin(v * 7) * Math.exp(-v * 2.2)); ctx.drawImage(bi, -bw / 2, bh, bw, bh); ctx.restore(); }      
function drawHorse(t) {      
  const sc = G.scene, port = L.kind === 'port', RH = L.bar ? L.bar.y - 8 : 672, night = !!sc.night; if (!IMG.hHorse || !IMG.hRider || !(IMG.hFarD || IMG.hFarN) || !IMG.hRoof || !IMG.hFloorP || !IMG.hFloorR) { G.scene = null; return; }
  const now = performance.now() / 1000, u = now - sc.t0, D = sc.dur || 10.4; if (u > D || sc.skip) { G.winHold = null; G.win = sc.to; G.scene = null; return; }
  const dropE = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }, cur = u < 0.55 ? dropE(u / 0.55) : u > D - 0.55 ? 1 - dropE((u - (D - 0.55)) / 0.55) : 1, yoff = -(RH + under() + OY / S + 2) * (1 - cur);
  const evs = sc.evs || (sc.evs = horseEvents(D)), step = Math.max(bet() / 10, fine((sc.amount || 0) / evs.length)); sc.nextEv = sc.nextEv || 0;
  if (!sc.startedWin) { sc.startedWin = true; sc.accum = 0; sc.from = sc.from || 0; sc.to = sc.to === undefined ? sc.amount : sc.to; G.winHold = sc.from; if (!sc.real) { G.win = sc.from; G.winMax = sc.from; } G.winRamp = null; }
  while (sc.nextEv < evs.length && u >= evs[sc.nextEv].t) { const e = evs[sc.nextEv++], add = e.kind === 'last' ? Math.max(0, (sc.amount || 0) - sc.accum) : step; sc.accum += add; G.winHold = fine(sc.from + sc.accum); sfx('coin', 1, 0.5); sc.peakT = now; }
  const P = 0.85, u0 = 0.9, last = evs[evs.length - 1].t, moving = u >= u0 && u < last + P / 2, ph = moving ? (((u - u0) / P) % 1 + 1) % 1 : 0;      
  const bobAt = (p) => 0.5 - 0.5 * Math.cos(2 * Math.PI * p), easeIn = Math.min(1, Math.max(0, (u - u0) / 0.4)), A = RH * (port ? 0.1 : 0.08) * easeIn;
  const H = HS.horse, hs = Math.min(L.w * 0.92 / 600, RH * 0.8 / (H.fh + 120)), hx = L.w * 0.5 + (port ? -0.02 : 0) * L.w, floorY = RH * 0.88, hbase = floorY + 14 * hs, hy = hbase - A * bobAt(ph);
  const warmD = night ? 0.92 : 1;
  ctx.save(); ctx.beginPath(); ctx.rect(-600, 0, L.w + 1200, RH + 0.5); ctx.clip(); ctx.translate(0, yoff); if (port) { const g9 = jugGeo(); if (g9) valance(g9, RH - 6, 40); }
  
  { const fi = (night ? IMG.hFarN : IMG.hFarD) || IMG.hFarN || IMG.hFarD, mg = Math.max(0, (VW / S - L.w) / 2) + 3, fs = Math.max((floorY + 6) / (fi.height * 0.96), (L.w + 2 * mg) * 1.3 / fi.width), fw = fi.width * fs, fh = fi.height * fs, ox = -mg - (fw - L.w - 2 * mg) * Math.min(1, u / D); ctx.drawImage(fi, ox, floorY - fh + fh * 0.04, fw, fh); }
  
  { const pi = IMG.hPoles, sy = (floorY - RH * 0.04) / pi.height, pw = pi.width * sy * 0.55, off = ((u * 190 * 1.0) % pw + pw) % pw; ctx.save(); if (night) ctx.dim = 0.9; for (let x = -off - pw; x < L.w + pw; x += pw) ctx.drawImage(pi, x, RH * 0.02, pw, floorY - RH * 0.02); ctx.restore(); }
  
  { const fp = IMG.hFloorP, fy = RH * 0.78; ctx.save(); if (night) ctx.dim = 0.9; { const mg = Math.max(0, (VW / S - L.w) / 2) + 4; ctx.drawImage(fp, -mg, fy, L.w + 2 * mg, floorY - fy + 2); } ctx.restore(); }
  const poleSlice = (px, topY, botY, sx0, sy0, sc2) => { ctx.save(); ctx.dim = warmD; const sl = 102, st = sl * sc2; for (let y = botY; y > topY - st; y -= st) ctx.drawImage(IMG.hHorse, H.fw + H.ax - 15, H.fh + 381, 32, sl, px - 15 * sc2, y - st - 0.5, 32 * sc2, st + 1); ctx.restore(); };
  const horse = (px, base, sc2, p, shade) => { const fr = Math.min(3, Math.floor(p * 4)), sx0 = (fr % 2) * H.fw, sy0 = Math.floor(fr / 2) * H.fh, y = base; ctx.save(); ctx.translate(px - H.ax * sc2, y - H.by * sc2); ctx.scale(sc2, sc2);
    
    const topY = 0; ctx.restore(); return { fr, sx0, sy0 }; };
  const drawHorsePiece = (px, base, sc2, fr, shade, clipY) => { const sx0 = (fr % 2) * H.fw, sy0 = Math.floor(fr / 2) * H.fh; ctx.save(); ctx.translate(px - H.ax * sc2, base - H.by * sc2); ctx.scale(sc2, sc2); ctx.dim = shade ? 0.8 : warmD; if (clipY !== undefined) { ctx.beginPath(); [[0, 543], [0, 300], [150, 283], [178, 262], [200, 250], [225, 243], [262, 247], [290, 252], [314, 248], [340, 242], [369, 230], [383, 222], [400, 214], [724, 214], [724, 543]].forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]))); ctx.closePath(); ctx.clip(); } ctx.drawImage(IMG.hHorse, sx0, sy0, H.fw, H.fh, 0, 0, H.fw, H.fh); ctx.restore(); };
  
  for (const side of [-1, 1]) { const bs = hs * 0.64, bx = hx + side * H.fw * hs * 0.5, p2 = (ph + 0.5) % 1, by2 = floorY - RH * 0.012 + 14 * bs - A * 0.8 * bobAt(p2), fr2 = moving ? Math.min(3, Math.floor(p2 * 4)) : 0, sy0 = Math.floor(fr2 / 2) * H.fh, sx0 = (fr2 % 2) * H.fw;
    ctx.save(); ctx.dim = 0.8; poleSlice(bx, -10, by2 - 14 * bs + 10, sx0, sy0, bs); ctx.restore(); drawHorsePiece(bx, by2, bs, fr2, true); poleSlice(bx, by2 - 95 * bs, floorY + 4, sx0, sy0, bs); }
  
  const fr = moving ? Math.min(3, Math.floor(ph * 4)) : 0, sx0 = (fr % 2) * H.fw, sy0 = Math.floor(fr / 2) * H.fh; poleSlice(hx, -10, hy - H.by * hs + 62 * hs, sx0, sy0, hs);
  drawHorsePiece(hx, hy, hs, fr, false);
  poleSlice(hx, hy - 95 * hs, floorY + 6, sx0, sy0, hs);
  { const R = HS.rider, wv = [2, 3, 2, 1], pk = sc.peakT ? now - sc.peakT : 9; let pose = 0; if (u > 1.0 && u < D - 2.0) pose = pk < 0.22 ? 4 : wv[Math.floor((u - 1.0) * 4.5) % 4]; if (u >= D - 2.0) pose = 4; if (u < 1.0) pose = 0;
    const rs = hs * 0.6, give = moving ? 2 * Math.sin(2 * Math.PI * (ph - 0.18)) : 0, wx = hx + (292 - H.ax) * hs, wy = hy - (H.by - 262) * hs + give;   ctx.save(); ctx.translate(wx, wy); ctx.scale(rs, rs); if (night) ctx.dim = 0.92; const cx0 = (pose % R.cols) * R.cw, cy0 = Math.floor(pose / R.cols) * R.ch, w = R.waist[pose]; ctx.drawImage(IMG.hRider, cx0, cy0, R.cw, R.ch, -w[0], -w[1] + 6, R.cw, R.ch); ctx.restore(); }
  drawHorsePiece(hx, hy, hs, fr, false, 214);
  if (IMG.hLeg) { const li = IMG.hLeg, lw = li.width / 2, ls = hs * 118 / li.height, kick = sc.peakT && now - sc.peakT < 0.25 ? 1 : 0, sw = moving ? 0.1 * Math.sin(2 * Math.PI * (ph - 0.25)) : 0;      
    ctx.save(); ctx.translate(hx + (290 - H.ax) * hs, hy - (H.by - 232) * hs + (moving ? 1.5 * Math.sin(2 * Math.PI * (ph - 0.18)) : 0)); ctx.rotate(sw); ctx.scale(ls, ls); if (night) ctx.dim = 0.92; ctx.drawImage(li, kick * lw, 0, lw, li.height, -lw * 0.38, 0, lw, li.height); ctx.restore(); }
  
  { const ri = IMG.hFloorR, rh2 = RH - floorY, tw = ri.width * rh2 / ri.height, off = ((u * 190) % tw + tw) % tw; ctx.save();  for (let x = -off - tw; x < L.w + tw; x += tw) ctx.drawImage(ri, x, floorY - 2, tw + 1, rh2 + 2); ctx.restore(); }
  
  if (night) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 6; i++) glow(ctx, [0, 'rgba(255,190,110,0.07)', 1, 'rgba(255,190,110,0)'], L.w * (0.08 + i * 0.168), RH * 0.17, RH * 0.5); ctx.restore(); }      
  { const mg = Math.max(0, (VW / S - L.w) / 2) + 4, ri = IMG.hRoof, rw = ri.width, rh = ri.height / 3, rph = Math.floor(u * 9) % 3, w2 = L.w + 2 * mg, h2 = Math.min(RH * 0.22, w2 * rh / rw * 1.5); ctx.drawImage(ri, 0, rph * rh + 3, rw, rh - 6, -mg, -h2 * 0.12, w2, h2); }
  if (u > D - 2.3 && IMG.hBanner) { const bi = IMG.hBanner, bw = Math.min(L.w * 0.86, RH * (port ? 1.1 : 0.62)); const bcx = port ? L.w / 2 : L.w * 0.22, by9 = RH * (port ? 0.125 : 0.24); swingBanner(bi, bcx, by9, bw, u - (D - 2.3)); prizePlate(port ? L.w / 2 : bcx, port ? RH * 0.86 : by9 + bw * bi.height / bi.width + 4, port ? 210 : 250, u - (D - 1.95), sc.amount); }
  if (sc.real && !J.disabledSlamstop && (u <= 0.5 || u >= D - 0.4)) REGIONS.unshift({ x: 0, y: 0, w: L.w, h: L.bar ? L.bar.y - 8 : 672, fn: () => { sc.skip = true; }, key: 'skip' });
  if (sc.real && !J.disabledSlamstop && u > 0.5 && u < D - 0.4) { const bx = (L.kind === 'port' ? L.w - 104 : 1036), by = 10;  REGIONS.push({ x: -9e3, y: -9e3, w: 0, h: 0, fn: () => { sc.skip = true; }, key: 'skip' }); }
  ctx.restore();
  G.floorG = jugGeo() || G.floorG; G.floorK = cur;
}

const TW_B = [1.15, 1.85, 2.5, 3.1, 3.65], TW_CROWN = 3.85, TW_LAND = 4.65, TW_BACK = 4.8, TW_HOME = 6.85, TW_D = 7.7;
const TW_MOON = [412, 32];
const TW_HEAD = [[302, 88], [302, 92], [314, 22], [268, 78], [277, 110], [252, 14]];      
function towerSnap(sc) {      
  const RH = L.bar ? L.bar.y - 8 : 672, w = canvas.width, h = Math.round((OY + RH * S) * DPR), px = (v) => (OY + v * S) * DPR, mk = () => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.drawImage(canvas, 0, 0, w, h, 0, 0, w, h); return [c, x]; };
  const fx = L.scr ? 0 : L.bx - FW[0] * L.kf, fw = L.scr ? L.w : GEO.frame.w * L.kf, top = L.scr ? 196 : 0, X = (v) => (OX + v * S) * DPR;
  const [B, b] = mk(); if (L.scr) { b.globalCompositeOperation = 'destination-in'; b.fillStyle = '#000'; b.beginPath(); [[8, 195], [422, 195], [423, 213], [431, 232], [431, 266], [424, 271], [418.6, 272], [418.6, 700], [11.4, 700], [11.4, 272], [6, 271], [-1, 266], [-1, 232], [7, 213]].forEach((q, k) => (k ? b.lineTo(X(q[0]), px(q[1])) : b.moveTo(X(q[0]), px(q[1])))); b.closePath(); b.fill(); }      
  else { const m = document.createElement('canvas'); m.width = w; m.height = h; const x = m.getContext('2d'); x.drawImage(IMG.frame, X(fx), px(L.by - FW[1] * L.kf), fw * S * DPR, GEO.frame.h * L.kf * S * DPR); x.fillRect(X(L.bx - 2), px(L.by - 2), (L.cell * COLS + 4) * S * DPR, (L.cell * ROWS + 4) * S * DPR); b.globalCompositeOperation = 'destination-in'; b.drawImage(m, 0, 0); }
  const [A, a] = mk(), fd = px(L.scr ? 95 : 130), g = a.createLinearGradient(0, 0, 0, fd); a.globalCompositeOperation = 'destination-out'; g.addColorStop(0, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)'); a.fillStyle = g; a.fillRect(0, 0, w, fd); a.globalCompositeOperation = 'source-over'; if (!L.scr) a.drawImage(B, 0, 0);
  let GR = null; if (L.bar) { GR = document.createElement('canvas'); GR.width = canvas.width; GR.height = canvas.height - h; GR.getContext('2d').drawImage(canvas, 0, h, GR.width, GR.height, 0, 0, GR.width, GR.height); } let GS = null; const soft = (cv) => { const x = cv.getContext('2d'), e = cv.width * 0.09; x.globalCompositeOperation = 'destination-out'; for (const [x0, x1] of [[0, e], [cv.width, cv.width - e]]) { const q = x.createLinearGradient(x0, 0, x1, 0); q.addColorStop(0, '#000'); q.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = q; x.fillRect(Math.min(x0, x1), 0, e, cv.height); } x.globalCompositeOperation = 'source-over'; };      
  if (GR) { GS = document.createElement('canvas'); GS.width = GR.width; GS.height = GR.height; GS.getContext('2d').drawImage(GR, 0, 0); soft(GS); soft(A); }
  sc.snap = { A, B, F: mk()[0], RH, GR, GS };
}
function velvetRect(x, y, w, h, cd) { const V = IMG.velvet; if (!V || w < 4 || h < 4) return; const cs = 150, sw = V.width, sh = V.height, d = Math.min(cd, w / 2.1, h / 2.1), xs = [0, cs, sw - cs, sw], ys = [0, cs, sh - cs, sh], xd = [x, x + d, x + w - d, x + w], yd = [y, y + d, y + h - d, y + h]; for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) ctx.drawImage(V, xs[i], ys[j], xs[i + 1] - xs[i], ys[j + 1] - ys[j], xd[i], yd[j], xd[i + 1] - xd[i], yd[j + 1] - yd[j]); }
function drawTower(t, mwU) {      
  const sc = G.scene, mw = mwU !== undefined, now = performance.now() / 1000, u = mw ? mwU : now - sc.t0, night = !!sc.night; if (!IMG.twB || !IMG.twBird || !(IMG.twSkyD || IMG.twSkyN)) { G.winHold = null; if (sc.to !== undefined) G.win = sc.to; G.scene = null; return; }
  if (u > TW_D || sc.skip) { G.winHold = null; G.win = sc.to; G.scene = null; return; }
  G.floorG = null; { const key = canvas.width + 'x' + canvas.height; if (!sc.snap || sc.snapW !== key) { towerSnap(sc); sc.snapW = key; } }      
  const RH = sc.snap.RH, cl = (x) => Math.max(0, Math.min(1, x)), ez = (x) => { x = cl(x); return x * x * (3 - 2 * x); }, port = L.kind === 'port', cw = L.cw || L.cell, VWl = VW / S;
  
  const step = Math.max(bet() / 10, fine((sc.amount || 0) / 5)); sc.nextEv = sc.nextEv || 0;
  if (!mw && !sc.startedWin) { sc.startedWin = true; sc.accum = 0; sc.from = sc.from || 0; sc.to = sc.to === undefined ? sc.amount : sc.to; G.winHold = sc.from; if (!sc.real) { G.win = sc.from; G.winMax = sc.from; } G.winRamp = null; }
  if (mw) while (sc.nextEv < 5 && u >= TW_B[sc.nextEv]) sc.nextEv++;
  while (!mw && sc.nextEv < 5 && u >= TW_B[sc.nextEv]) { const k = sc.nextEv++, left = Math.max(0, (sc.amount || 0) - sc.accum), add = k === 4 ? left : Math.min(left, step); sc.accum += add; G.winHold = fine(sc.from + sc.accum); sfx('land', 0.9 + k * 0.05, 0.7); sfx('coin', 1 + k * 0.08, 0.45); }
  if (!sc.sC && u >= TW_CROWN + 0.3) { sc.sC = 1; sfx('lock', 1, 0.6); } if (!sc.sL && u >= TW_LAND) { sc.sL = 1; sfx('bonus', 1, 0.5); }
  
  const BW = cw * 2.35, bk = IMG.twB.width / 5, BH = BW * IMG.twB.height / bk * 0.965, cx = gx(G.pick === null ? 2 : G.pick), yT = L.by - L.cell * 0.72, home = ez((u - TW_HOME) / 0.7), CW = BW * 1.16, CH = CW * IMG.twC.height / IMG.twC.width, topAll = yT - 5 * BH, sink = home * (5 * BH + CH + 20);
  let grown = 0; for (const b of TW_B) grown += ez((u - (b - 0.34)) / 0.5);
  const thud = TW_B.reduce((m, b) => (u >= b ? Math.max(m, Math.exp(-(u - b) * 11)) : m), 0), landQ = u >= TW_LAND ? Math.exp(-(u - TW_LAND) * 6) * Math.cos((u - TW_LAND) * 24) : 0;
  
  const zC = 1 + (port ? 0.42 : 0.12) * ez((u - 0.5) / 0.9), clampX = (x, z) => { const hf = VWl / 2 / z, a = -OX / S + hf, b = L.w + OX / S - hf; return a > b ? L.w / 2 : Math.max(a, Math.min(b, x)); };
  const k0 = ez((u - 0.45) / 0.9), upK = ez((u - TW_CROWN + 0.1) / 0.7), birdH = BW * 1.2, yLand = topAll - CH * 0.7 - birdH * 1.56 + RH / 2 / zC, yClimb0 = yT - grown * BH + RH / zC * 0.22, yClimb = yClimb0 + (yLand - yClimb0) * upK, cy1 = RH / 2 + (yClimb - RH / 2) * k0, cxA = clampX(L.w / 2 + (cx - L.w / 2) * k0, zC), vis = VWl / zC, frac = Math.max(0.395, Math.min(0.605, (cx - cxA) / vis + 0.5)), cx1 = cxA + (cx - (frac - 0.5) * vis - cxA) * ez((grown - 2) / 2);      
  const topW = topAll - CH * 0.72 - birdH - BW * (port ? 0.62 : 0.5), room = port ? 158 : 0, zF = port ? (RH - room) / (yT - topW) : RH / (topAll + 3.12 * BH - topW), free = cx > L.w / 2 + 1 ? -1 : 1, back = ez((u - TW_BACK) / 0.9), cxF = port ? L.w / 2 + (cx - L.w / 2) * 0.55 : cx + free * VWl / zF * 0.13;
  const mix = (a, b, k) => a + (b - a) * k, zl = Math.exp(mix(Math.log(zC), Math.log(zF), back)), z = Math.exp(mix(Math.log(zl), 0, home)), camY0 = mix(cy1 - RH / 2 / zC, topW, back) + RH / 2 / zl, camY = mix(camY0, RH / 2, home), camX = mix(mix(cx1, cxF, back), L.w / 2, home);
  const shx = thud * 3 * Math.sin(u * 95), shy = thud * 5 * Math.cos(u * 83);
  const RB = port ? RH : L.h + OY / S + 1; ctx.save(); ctx.beginPath(); ctx.rect(-600, OY ? -OY / S : 0, L.w + 1200, RB + (OY ? OY / S : 0) + 0.5); ctx.clip();
  
  { const im = (night ? IMG.twSkyN : IMG.twSkyD) || IMG.twSkyN || IMG.twSkyD, iw = Math.max(VWl * 1.14, RB * 1.3 * im.width / im.height), ih = iw * im.height / im.width, alt = mix(mix(cl(grown / 5.4) * k0, port ? 0.12 : 0.42, back), 0, home), x = L.w / 2 - iw / 2 - (camX - L.w / 2) * 0.08, y = RB - ih + (ih - RB) * alt + shy * 0.3; ctx.drawImage(im, x, y, iw, ih);
    const gl = thud * (night ? 0.5 : 0.16); if (gl > 0.02) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = gl; ctx.drawImage(im, 0, im.height * 0.76, im.width, im.height * 0.24, x, y + ih * 0.76, iw, ih * 0.24); ctx.restore(); } }      
  ctx.translate(L.w / 2 + shx, RH / 2 + shy); ctx.scale(z, z); ctx.translate(-camX, -camY);
  
  { const n = sc.snap, dx = -OX / S, dy = -OY / S, dw = VWl, dh = n.A.height / DPR / S, only = u < TW_BACK - 0.2 ? 0 : 1 - ez((u - TW_HOME - 0.35) / 0.3); if (only > 0) ctx.drawImage(n.B, dx, dy, dw, dh); if (only < 1) { ctx.globalAlpha = 1 - only; ctx.drawImage(n.A, dx, dy, dw, dh); ctx.globalAlpha = 1; }
    const plain = Math.max(1 - ez(u / 0.5), ez((u - TW_D + 0.45) / 0.35)); if (n.GS && only < 1) { ctx.globalAlpha = 1 - only; ctx.drawImage(n.GS, dx, RH - 0.5, dw, n.GR.height / DPR / S + 0.5); ctx.globalAlpha = 1; } if (plain > 0) { ctx.globalAlpha = plain; ctx.drawImage(n.F, dx, dy, dw, dh); if (n.GR) ctx.drawImage(n.GR, dx, RH - 0.5, dw, n.GR.height / DPR / S + 0.5); ctx.globalAlpha = 1; }
    if (night && L.scr && IMG.twCloud) { const im = IMG.twCloud, w = 150, h = w * im.height / im.width, inn = ez((u - 0.05) / 0.75), out = ez((u - TW_HOME - 0.3) / 0.5); ctx.globalAlpha = Math.min(1, inn * 3) * (1 - out) * (1 - only); for (const [ox, oy, k] of [[0, 0, 1], [-14, 26, 0.92], [12, -22, 0.9]]) ctx.drawImage(im, TW_MOON[0] - w / 2 + ox + (1 - inn) * 130 + out * 120, TW_MOON[1] - h / 2 + oy, w * k, h * k); ctx.globalAlpha = 1; }      
    
    const op = Math.min(1, Math.max(0, (u - 0.72) / 0.28)) * (1 - ez((u - TW_HOME - 0.45) / 0.3)), ay0 = L.scr ? 197 : L.by - L.cell * 1.82, ay1 = L.scr ? 272 : L.by - L.cell * 0.64; if (op > 9) { const hw = BW * 0.5, sw = Math.sin(u * 20) * Math.exp(-Math.max(0, u - 1) * 4) * 0.12; for (const q of [-1, 1]) { const x0 = q < 0 ? cx - hw : cx, sX = (OX + x0 * S) * DPR, sY = (OY + ay0 * S) * DPR; ctx.save(); ctx.globalAlpha = Math.max(0, 1 - Math.max(0, op - 0.45) / 0.4); ctx.translate(cx + q * hw, ay1); ctx.rotate(q * op * (1.02 + sw)); ctx.scale(1, 1 - 0.5 * op); ctx.translate(-(cx + q * hw), -ay1); const p = S * DPR, a0 = Math.max(0, sX), a1 = Math.min(n.A.width, sX + hw * p); if (a1 - a0 > 4) { ctx.drawImage(n.B, a0, sY, a1 - a0, (ay1 - ay0) * p, x0 + (a0 - sX) / p, ay0, (a1 - a0) / p, ay1 - ay0); ctx.globalAlpha *= 0.3 * op; ctx.fillStyle = '#2a0610'; ctx.fillRect(x0 + (a0 - sX) / p + 4, ay0 + 10, (a1 - a0) / p - 8, ay1 - ay0 - 16); } ctx.restore(); } } }
  
  const sw0 = ez((u - 0.1) / 0.8), swell = sw0 * (1 - ez((u - TW_HOME - 0.4) / 0.3)), wob = Math.sin(u * 17) * Math.exp(-Math.max(0, u - 0.6) * 3) * 5 * sw0, w0 = cw * 1.16, wN = w0 + (BW * 0.98 - w0) * swell + wob; if (swell > 0.01) velvetRect(cx - wN / 2 - thud * 4, yT - 6 * swell, wN + thud * 8, L.by + L.cell * (0.1 + 0.75 * swell) - yT + 6 * swell, 26);
  
  ctx.save(); ctx.beginPath(); ctx.rect(-2000, -6000, 5000, 6000 + yT); ctx.clip(); if (night) ctx.dim = 0.95;
  for (let k = 4; k >= 0; k--) { const a = TW_B[k] - 0.3; if (u < a) continue; const e = cl((u - a) / 0.3), rise = e < 0.72 ? 1.1 * (1 - Math.pow(1 - e / 0.72, 2.4)) : 1.1 - 0.1 * Math.pow((e - 0.72) / 0.28, 2), yb = yT - k * BH + sink, q = k < 4 && u >= TW_B[k + 1] ? Math.exp(-(u - TW_B[k + 1]) * 9) : 0, q0 = u >= TW_B[k] ? Math.exp(-(u - TW_B[k]) * 9) : 0, bul = 9 * Math.max(q, q0);
    ctx.save(); ctx.beginPath(); ctx.rect(-2000, -6000, 5000, 6000 + yb + BH * 0.045); ctx.clip();      
    const y = yb - BH * rise; if (rise > 1) velvetRect(cx - BW * 0.42, y + BH * 0.8, BW * 0.84, BH * 0.3, 12);
    if (bul > 0.4) velvetRect(cx - BW * 0.43 - bul, y + BH * 0.1, BW * 0.86 + bul * 2, BH * 0.86, 14);      
    ctx.drawImage(IMG.twB, k * bk, 0, bk, IMG.twB.height, cx - BW / 2, y, BW, BH / 0.965); ctx.restore(); }
  
  const cu = u - TW_CROWN; let crownY = topAll - CH * 0.96 + sink; if (cu > 0) { const f = cl(cu / 0.32), bo = cu > 0.32 ? Math.abs(Math.sin((cu - 0.32) * 13)) * Math.exp(-(cu - 0.32) * 8) * 16 : 0; crownY += -(1 - f * f) * RH * 0.9 - bo + 6 * landQ; ctx.drawImage(IMG.twC, cx - CW / 2, crownY, CW, CH); }
  ctx.restore();
  const PS = L.tou.h * 0.64 / 400; if (u < 0.75) { const M = TWM.bird, e = u * u / 0.56, pose = u < 0.1 ? 5 : [0, 1, 2, 1][Math.floor(u * 11) % 4], c0 = (pose % 3) * M.cw, r0 = Math.floor(pose / 3) * M.ch, hd = TW_HEAD[pose], wh = IMG.twHatW, hh = 190 * wh.height / wh.width; ctx.save(); ctx.translate(L.tou.x + e * 60, L.tou.y - e * (L.tou.y + 160)); ctx.scale(PS, PS); if (night) nightBlit(IMG.twBird, c0, r0, M.cw, M.ch, -M.cw / 2, -M.ch + 6, M.cw, M.ch, 1, 0.1); else ctx.drawImage(IMG.twBird, c0, r0, M.cw, M.ch, -M.cw / 2, -M.ch + 6, M.cw, M.ch); ctx.translate(-M.cw / 2 + hd[0], -M.ch + 6 + hd[1] + 16); ctx.rotate(-0.13); ctx.drawImage(wh, -95, -hh * 0.8, 190, hh); ctx.restore(); }      
  
  if (u > TW_CROWN + 0.05) { const M = TWM.bird, side = cx > L.w / 2 ? -1 : 1, bs0 = birdH / 400, feetY = crownY + CH * 0.3, lu = u - TW_LAND, ap = cl((u - TW_CROWN - 0.05) / (TW_LAND - TW_CROWN - 0.05)); let bx, by, pose, sc1 = bs0, sqx = 1, flip = side > 0 ? -1 : 1, hatOn = 1;
    if (lu < 0) { const e = 1 - Math.pow(1 - ap, 1.7); bx = cx + side * (1 - e) * BW * 2.1; by = feetY - Math.sin(Math.PI * (0.18 + 0.82 * e)) * BW * (port && side < 0 ? 0.36 : 0.62) - (1 - e) * 20; pose = lu > -0.2 ? 3 : [0, 1, 2, 1][Math.floor(ap * 8.6) % 4]; }
    else { bx = cx; by = feetY; pose = lu < 0.17 ? 4 : 5; sqx = 1 + 0.07 * Math.exp(-lu * 7) * Math.cos(lu * 22); by += pose === 5 ? Math.sin(lu * 7) * 0.8 : 0; flip = lu < 0.17 ? flip : (side > 0 ? 1 : -1) * (port ? 1 : 1); if (lu >= 0.17) flip = cx < L.w * 0.4 ? 1 : cx > L.w * 0.6 ? -1 : 1; }
    if (u > TW_HOME) { const h2 = ez((u - TW_HOME) / 0.75), P = L.tou, fy0 = topAll - CH * 0.66 + sink * 0.85; bx = mix(cx, P.x, h2) + (port ? free : P.x > cx ? 1 : -1) * Math.sin(Math.PI * Math.pow(h2, 0.75)) * BW * (P.x > cx + 60 ? 0.35 : 1.15); by = mix(fy0, P.y, h2) - Math.sin(Math.PI * h2) * 40; pose = h2 > 0.93 ? 5 : [1, 2, 1, 0][Math.floor((u - TW_HOME) * 11) % 4]; sc1 = mix(bs0, PS, h2); flip = P.x > cx ? 1 : -1; }
    const c0 = (pose % 3) * M.cw, r0 = Math.floor(pose / 3) * M.ch; ctx.save(); ctx.translate(bx, by); ctx.scale(flip * sc1 * sqx, sc1 * (2 - sqx)); const ox = -M.cw / 2, oy = -M.ch + 6;
    if (night) nightBlit(IMG.twBird, c0, r0, M.cw, M.ch, ox, oy, M.cw, M.ch, 1, 0.1); else ctx.drawImage(IMG.twBird, c0, r0, M.cw, M.ch, ox, oy, M.cw, M.ch);
    const hat = lu > 0.1 && lu < 1.15 && u < TW_HOME, HW = 190, hd = TW_HEAD[pose]; if (!hat) { const wh = IMG.twHatW, hh = HW * wh.height / wh.width; ctx.save(); ctx.translate(ox + hd[0], oy + hd[1] + 16); ctx.rotate(-0.13); ctx.drawImage(wh, -HW / 2, -hh * 0.8, HW, hh); ctx.restore(); }
    ctx.restore();
    if (hat) { const k = (lu - 0.1) / 1.05, hx = bx + flip * (ox + TW_HEAD[5][0]) * bs0, hy = by + (oy + TW_HEAD[5][1]) * bs0 - 34 * bs0 - Math.pow(Math.sin(Math.PI * k), 0.4) * BW * 0.34, w = 205 * bs0, im = IMG.twHat; ctx.save(); ctx.translate(hx + free * Math.pow(Math.sin(Math.PI * k), 1.6) * BW * 0.72, hy); ctx.rotate(free * (0.12 * (1 - k) + Math.PI * 2 * k * k * (3 - 2 * k))); if (night) ctx.dim = 0.92; ctx.drawImage(im, -w / 2, -w * im.height / im.width / 2, w, w * im.height / im.width); ctx.restore(); } }
  ctx.restore();
  
  if (u > TW_BACK + 0.85 && u < TW_HOME + 0.25 && IMG.twBan) { const bi = IMG.twBan, k = ez((u - TW_BACK - 0.85) / 0.35) * (1 - ez((u - TW_HOME) / 0.25)), bw = port ? Math.min((room - 52) * bi.width / bi.height, L.w * 0.86) : VWl * 0.43, bh = bw * bi.height / bi.width, mx = port ? L.w / 2 : L.w / 2 + free * VWl * 0.155, y0 = port ? RH - bh - 50 : RH * 0.44 - bh / 2; const k2 = k * (1 + 0.16 * Math.sin(Math.PI * Math.min(1, k * 1.0)) * (u < TW_HOME ? 1 : 0)); ctx.save(); ctx.translate(mx, y0 + bh / 2); ctx.rotate((1 - k) * -0.12); ctx.scale(k2, k2); ctx.drawImage(bi, -bw / 2, -bh / 2, bw, bh); ctx.restore(); if (!mw) prizePlate(mx, y0 + bh - (port ? 6 : 2), port ? 190 : 260, u < TW_HOME ? u - TW_BACK - 1.15 : 0, sc.amount); }
  if (mw) return;
  if (sc.real && !J.disabledSlamstop && (u <= 0.4 || u >= TW_HOME)) REGIONS.unshift({ x: 0, y: 0, w: L.w, h: RH, fn: () => { sc.skip = true; }, key: 'skip' });
  if (sc.real && !J.disabledSlamstop && u > 0.4 && u < TW_HOME) { const bx = cx > L.w * 0.6 ? 12 : (L.kind === 'port' ? L.w - 104 : 1036), by = 10;  REGIONS.push({ x: -9e3, y: -9e3, w: 0, h: 0, fn: () => { sc.skip = true; }, key: 'skip' }); }
}

let MWM = null; fetch('./art2/mw_scene.json').then((r) => r.json()).then((j) => { MWM = j; }).catch(() => {});
const MW_D = 9.4, MW_UP = 2.25, MW_IN = 4.7, MW_T = [0.2, 0.55, 0.9, 1.25, 1.6, 1.95, 2.35, 2.65, 2.95, 3.25, 3.55, 3.85, 4.15, 4.45, 4.75, 5.05];
function drawFire(x, y, size, v, tint) { const im = IMG.mwF; if (!im || v < 0 || v >= 1.25) return; const T = [0.1, 0.17, 0.25, 0.42, 0.62, 0.84, 1.06, 1.25]; let k = 0; while (k < 7 && v > T[k]) k++; const cw = im.width / 4, ch = im.height / 6; ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = v > 1 ? (1.25 - v) * 4 : 1; ctx.drawImage(im, k % 4 * cw, (tint * 2 + (k >> 2)) * ch, cw, ch, x - size / 2, y - size / 2 * ch / cw, size, size * ch / cw); ctx.restore(); }
function restBoard() { G.roof = null; cells.forEach((cl, i) => { cl.v = (i * 3 + Math.floor(i / 5)) % 5; cl.al = 1; cl.sc = 1; cl.glow = 0; cl.dx = cl.dy = 0; cl.sx = cl.sy = 1; }); G.golds = []; G.ghosts = []; G.pops = []; G.fxs = []; G.skyFw = []; G.bigSum = null; G.rain = null; G.step = null; G.chain = null; G.bonus = false; G.nightK = 0; G.nightRev = 1; G.signK = 0; G.climb = 0; }
function curtainDown(y0, y, clipY) {      
  const V = IMG.velvet, x0 = -OX / S - 2, w = VW / S + 4, n = Math.max(5, Math.round(w / 74)), sw = w / n, path = () => { ctx.beginPath(); ctx.moveTo(x0, y0 - 40); ctx.lineTo(x0 + w, y0 - 40); ctx.lineTo(x0 + w, y); for (let q = n - 1; q >= 0; q--) ctx.quadraticCurveTo(x0 + (q + 0.5) * sw, y + 46, x0 + q * sw, y); ctx.closePath(); }; if (!V) return;
  ctx.save(); ctx.beginPath(); ctx.rect(x0, y0, w, clipY - y0); ctx.clip(); ctx.save(); path(); ctx.clip(); const vh = clipY - y0 + 60; ctx.drawImage(V, 150, 150, V.width - 300, V.height - 300, x0, y + 30 - vh, w, vh); ctx.restore(); path(); ctx.strokeStyle = '#5a2c06'; ctx.lineWidth = 8; ctx.stroke(); ctx.strokeStyle = '#f0bd45'; ctx.lineWidth = 5; ctx.stroke(); ctx.restore();
}
function drawMaxWin(t) {      
  const sc = G.scene; drawMoon(t); if (!sc || G.scene !== sc) return; const u = performance.now() / 1000 - sc.t0, up = Math.max(0, Math.min(1, (u - MW_UP) / 0.32)), RH = L.bar ? L.bar.y - 8 : 672, port = L.kind === 'port', YT = OY ? -OY / S : 0, RB = port ? RH : L.h + OY / S + 1, H = RB - YT; let h9 = Math.max(0, Math.min(1, (u - MW_D + 0.5) / 0.5)); h9 = h9 * h9 * (3 - 2 * h9);
  if (up > 0 && up < 1) { ctx.save(); ctx.fillStyle = `rgba(255,240,196,${1 - Math.abs(2 * up - 1)})`; ctx.fillRect(-600, YT, L.w + 1200, H); ctx.restore(); }
  { const D9 = MW_D - 0.45, z = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }, c9 = u < D9 ? z((u - D9 + 0.42) / 0.36) : 1 - z((u - D9 - 0.04) / 0.4); if (c9 > 0.001) curtainDown(YT, YT + (H + 26) * c9 - 26, RB); }
}
function drawMoon(t) {
  const sc = G.scene, now = performance.now() / 1000, u = now - sc.t0; if (!MWM || !IMG.mwR || !(IMG.mwP || IMG.mwW) || !IMG.mwT || !IMG.mwPl || !IMG.twB) { G.winHold = null; if (sc.to !== undefined) G.win = sc.to; G.scene = null; return; }
  if (u > MW_D || sc.skip) { G.winHold = null; G.win = sc.to; G.scene = null; return; }
  const port = L.kind === 'port', RH = L.bar ? L.bar.y - 8 : 672, cl = (x) => Math.max(0, Math.min(1, x)), ez = (x) => { x = cl(x); return x * x * (3 - 2 * x); }, mg = Math.max(0, (VW / S - L.w) / 2) + 3, X0 = -mg, FWd = L.w + 2 * mg, YT = OY ? -OY / S : 0;
  if (!sc.startedWin) { sc.startedWin = true; sc.accum = 0; sc.n = 0; sc.fw = []; sc.from = sc.from || 0; sc.to = sc.to === undefined ? sc.amount : sc.to; G.winHold = sc.from; if (!sc.real) { G.win = sc.from; G.winMax = sc.from; } G.winRamp = null; sfx('max_rise', 1, 0.95); }
  if (!sc.sB && u >= MW_UP) { sc.sB = 1; sfx('max_burst', 1, 1); sfx('max_ride', 1, 0.8); } if (!sc.sT && u >= MW_IN + 0.15) { sc.sT = 1; sfx('max_title', 1, 0.8); }
  while (sc.n < MW_T.length && u >= MW_T[sc.n]) { const k = ++sc.n, part = k === MW_T.length ? sc.amount : Math.min(sc.amount, fine(sc.amount * k / MW_T.length)); G.winHold = fine(sc.from + part); sfx('coin', 0.9 + k * 0.05, 0.25); if (u > MW_UP) { sc.fw.push({ t0: now, k }); sfx('max_fire', 0.85 + 0.12 * (k % 4), 0.4); } if (k === MW_T.length) sfx('max_theme', 1, 1); }
  while (u > MW_IN + 0.6 && u < MW_D - 1 && (!sc.fw.length || now - sc.fw[sc.fw.length - 1].t0 > 0.38)) { sc.fw.push({ t0: now, k: (sc.fwN = (sc.fwN || 20) + 1) }); sfx('max_fire', 0.85 + 0.1 * (sc.fwN % 4), 0.22); }
  if (sc.real && !sc.clean && u > MW_UP + 0.5) { sc.clean = true; restBoard(); } if (sc.clean) G.nightK = u < MW_D - 0.45 ? 1 : 0;      
  const up = cl((u - MW_UP) / 0.32), home = 0, RB = port ? RH : L.h + OY / S + 1, H = RB - YT;
  if (up < 0.5) { ctx.save(); ctx.beginPath(); ctx.rect(-600, YT, L.w + 1200, H + 0.5); ctx.clip(); drawTower(t, Math.min(3.8, u * 1.72)); ctx.restore(); if (G.scene !== sc) return; }
  if (up >= 0.5 && u < MW_D - 0.45) { ctx.save(); ctx.beginPath(); ctx.rect(-600, YT, L.w + 1200, H + 0.5); ctx.clip(); ctx.translate(0, -home * (H + 20)); ctx.globalAlpha = 1;
    const pt9 = port ? !!IMG.mwP : !IMG.mwW, m = pt9 ? MWM.port : MWM.wide, im = pt9 ? IMG.mwP : IMG.mwW, fairV = port ? 0.765 : 0.86, k = Math.max(FWd * (port ? 1.06 : 1.02) / m.w, H / (m.h * (port ? 0.96 : 0.9))), drift = Math.sin(u * 0.5) * FWd * 0.012, bx = X0 + (FWd - m.w * k) / 2 + drift, by = YT + (port ? 0 : Math.min(0, H - m.h * k * 0.885)), MX = bx + m.mx * k, MY = by + m.my * k, MR = m.mr * k; ctx.drawImage(im, bx, by, m.w * k, m.h * k); ctx.globalAlpha = 1;
    const F = MWM.rider, ph = u - MW_UP, q = cl((u - MW_UP - 0.15) / (MW_IN - MW_UP - 0.15)), held = u >= MW_IN;      
    const HX = port ? L.w * 0.53 : L.w * 0.745, HY = port ? RH * 0.66 : RH * 0.985, HS2 = port ? RH * 0.62 / F.ch : RH * 0.93 / F.ch;
    const tx0 = port ? (G.pick < 2 ? L.w * 0.4 : G.pick > 2 ? L.w * 0.6 : L.w * 0.5) : Math.min(L.w * 0.62, gx(G.pick)), P = [[tx0, RH * (port ? 0.5 : 0.62), port ? 0.5 : 0.42], [port ? L.w * 0.2 : L.w * 0.44, RH * 0.72, 0.52], [MX - MR * 0.9, MY + MR * 0.35, 0.34], [MX + MR * 0.2, MY + MR * 0.2, 0.26], [MX + MR * 1.25, MY + MR * 0.9, 0.36], [HX + (port ? 30 : 50), HY + RH * 0.1, 0.92], [HX, HY, 1]], sp7 = (z) => { const n = P.length - 1, f = Math.min(n - 1e-6, z * n), i = Math.floor(f), w = f - i, g = (j) => P[Math.max(0, Math.min(n, j))], cr = (d) => { const a = g(i - 1)[d], b = g(i)[d], c = g(i + 1)[d], e = g(i + 2)[d]; return 0.5 * (2 * b + (c - a) * w + (2 * a - 5 * b + 4 * c - e) * w * w + (3 * b - a - 3 * c + e) * w * w * w); }; return [cr(0), cr(1), cr(2)]; };
    const qe = q < 1 ? 1 - Math.pow(1 - q, 1.25) : 1, [rx, ry, rs] = sp7(qe), behind = qe > 0.36 && qe < 0.66, bob = held ? Math.sin((u - MW_IN) * 3.1) * RH * 0.012 : 0, tilt = held ? Math.sin((u - MW_IN) * 2.3) * 0.035 : Math.max(-0.5, Math.min(0.5, (sp7(Math.min(1, qe + 0.02))[0] - rx) * 0.006)), sc7 = HS2 * rs, X = rx, Y = ry + bob;
    if (u < MW_UP + 1.3) { drawFire(tx0, RH * (port ? 0.42 : 0.4), port ? L.w * 1.5 : RH * 1.7, (u - MW_UP) * 1.25 + 0.16, 0); }      
    for (const f of sc.fw) { const v = now - f.t0, h1 = (a) => { const z = Math.sin(f.k * 78.233 + a * 37.7) * 43758.5453; return z - Math.floor(z); }, side = f.k % 2 ? 1 : 0; const fx = port ? X0 + FWd * (side ? 0.84 + 0.1 * h1(1) : 0.06 + 0.12 * h1(1)) : X0 + FWd * (side ? 0.56 + 0.42 * h1(1) : 0.03 + 0.42 * h1(1)); drawFire(fx, YT + H * (0.08 + 0.42 * h1(2)), (port ? L.w * 0.5 : RH * 0.62) * (0.7 + 0.5 * h1(3)), v, f.k % 3); }
    sc.fw = sc.fw.filter((f) => now - f.t0 < 1.3);
    const sx = bx + m.w * k * (port ? 0.27 : 0.27), sy = by + m.h * k * fairV - (port ? 26 : 30), ex = X - F.ax * sc7 * 0.52, ey = Y - F.ch * sc7 * 0.4, cX = Math.min(sx, ex) - (port ? L.w * 0.22 : L.w * 0.02), cY = (sy + ey) / 2 + (ey < sy ? RH * 0.06 : 0), bz = (z) => [(1 - z) * (1 - z) * sx + 2 * z * (1 - z) * cX + z * z * ex, (1 - z) * (1 - z) * sy + 2 * z * (1 - z) * cY + z * z * ey];
    if (q > 0.04) { const im2 = IMG.mwF, cwF = im2.width / 4, chF = im2.height / 6, NS = 26, sizeAt = (z) => (port ? 0.24 : 0.3) + 0.76 * z; ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < NS; i++) { const z = ((i / NS + u * 0.42) % 1), [x, y] = bz(z), s2 = L.cell * 2.7 * sizeAt(z) * (0.55 + 0.45 * rs); ctx.save(); ctx.translate(x, y); ctx.rotate(i * 2.1 + u * 0.7); ctx.globalAlpha = 0.85 * Math.min(1, z * 8, (1 - z) * 6); const fr = [2, 6, 1][i % 3]; ctx.drawImage(im2, fr % 4 * cwF, (fr >> 2) * chF, cwF, chF, -s2 / 2, -s2 / 3, s2, s2 * 2 / 3); ctx.restore(); } ctx.restore();
      for (let i = 0; i < 13; i++) { const z = Math.pow((i / 13 + u * 0.3) % 1, 0.8), [x, y] = bz(z), s2 = L.cell * (port ? 0.9 : 1.0) * sizeAt(z) * (0.45 + 0.55 * rs); if (z > 0.93) continue; ctx.save(); ctx.translate(x + Math.sin(i * 5) * s2 * 0.3, y + Math.cos(i * 3 + u * 2.4) * s2 * 0.12); ctx.rotate(Math.sin(u * 2 + i * 1.7) * 0.6); drawSym([0, 1, 2, 3][i % 4], 0, 0, 0, s2, 1, 1, 1, 0.92); ctx.restore(); } }
    const pose = !held ? (behind ? 0 : [0, 1, 2, 1][Math.floor(u * 6.5) % 4]) : [0, 1, 2, 1, 3, 3, 3, 1, 2, 1, 0, 0][Math.floor((u - MW_IN) * 5.2) % 12]; ctx.save(); ctx.translate(X, Y); ctx.rotate(tilt); ctx.scale(sc7, sc7); ctx.drawImage(IMG.mwR, pose * F.cw, 0, F.cw, F.ch, -F.ax, -F.ay, F.cw, F.ch); ctx.restore();
    if (behind) { ctx.save(); ctx.beginPath(); ctx.arc(MX, MY, MR * 0.985, 0, 7); ctx.clip(); ctx.drawImage(im, bx, by, m.w * k, m.h * k); ctx.restore(); }      
    { const tk = (u - MW_IN - 0.15) / 0.5, pw = port ? L.w * 0.76 : L.w * 0.36, phh = pw * IMG.mwPl.height / IMG.mwPl.width, tw = port ? L.w * 0.9 : L.w * 0.41, th = tw * IMG.mwT.height / IMG.mwT.width, cx = port ? L.w / 2 : L.w * 0.275, py = port ? RH - phh - 38 : RH * 0.54, ty = py - th * 0.86;
      if (tk > 0) { const b = bounceOut(cl(tk)); ctx.save(); ctx.translate(cx, ty + th / 2 - (1 - b) * (ty + th * 2)); ctx.rotate(0.05 * Math.sin((u - MW_IN) * 7) * Math.exp(-(u - MW_IN) * 1.6)); ctx.drawImage(IMG.mwT, -tw / 2, -th / 2, tw, th); ctx.restore(); }
      const pk = ez((u - MW_UP - (port ? 0.1 : 0.4)) / (port ? 0.3 : 0.4)), full = u >= MW_T[MW_T.length - 1] ? 1 + 0.12 * Math.exp(-(u - MW_T[MW_T.length - 1]) * 5) * Math.cos((u - MW_T[MW_T.length - 1]) * 18) : 1; if (pk > 0) { ctx.save(); ctx.translate(cx, py + phh / 2); ctx.scale(pk * full, pk * full); ctx.drawImage(IMG.mwPl, -pw / 2, -phh / 2, pw, phh); const tx = G.hudWin || money(winShown()); let px = phh * 0.62; ctx.font = FONT(px); const w9 = ctx.measureText(tx).width; if (w9 > pw * 0.84) px *= pw * 0.84 / w9; text(tx, 0, phh * 0.02, px, '#ffe27a'); if (tk > 0.5) text('TOP PRIZE ' + '25,000x', 0, phh * 0.5 + (port ? 17 : 24), port ? 23 : 30, '#ffe27a'); ctx.restore(); } }
    ctx.restore(); }
  if (sc.real && !J.disabledSlamstop) { if (u <= 0.4 || u >= MW_D - 0.5) REGIONS.unshift({ x: 0, y: 0, w: L.w, h: RH, fn: () => { sc.skip = true; }, key: 'skip' }); else { const bx = !port || gx(G.pick) > L.w * 0.6 ? 12 : (L.kind === 'port' ? L.w - 104 : 1036), by = 10;  REGIONS.push({ x: -9e3, y: -9e3, w: 0, h: 0, fn: () => { sc.skip = true; }, key: 'skip' }); } }
}
const noSkip = () => !!J.disabledSlamstop;      
function drawJuggle(t) {      
  const sc = G.scene; if (sc && sc.kind === 'horse') return drawHorse(t); if (sc && sc.kind === 'tower') return drawTower(t); if (sc && sc.kind === 'maxwin') return drawMaxWin(t); if (!sc || !IMG.jugBird) return; const g = jugGeo(); if (!g) { G.scene = null; return; }
  const now = performance.now() / 1000, u = now - sc.t0, D = sc.dur || 9.4; if (u > D || sc.skip) { G.winHold = null; G.win = sc.to; G.scene = null; return; }
  const dropE = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }, cur = u < 0.55 ? dropE(u / 0.55) : u > D - 0.55 ? 1 - dropE((u - (D - 0.55)) / 0.55) : 1, yoff = -(g.RH + under() + OY / S + 2) * (1 - cur);
  const evs = sc.evs || (sc.evs = jugEvents(g)), step = Math.max(bet() / 10, fine((sc.amount || 0) / (evs.length + 1))); sc.nextEv = sc.nextEv || 0;
  if (!sc.startedWin) { sc.startedWin = true; sc.accum = 0; sc.from = sc.from || 0; sc.to = sc.to === undefined ? sc.amount : sc.to; G.winHold = sc.from; if (!sc.real) { G.win = sc.from; G.winMax = sc.from; } G.winRamp = null; }
  while (sc.nextEv < evs.length && u >= evs[sc.nextEv].t) { const e = evs[sc.nextEv++], add = e.kind === 'beak' ? Math.max(0, (sc.amount || 0) - sc.accum) : step; sc.accum += add; G.winHold = fine(sc.from + sc.accum); if (e.hat) sfx('hat_catch', [1, 1.12, 1.25, 1.4][(sc.hatS = (sc.hatS || 0) + 1) - 1] || 1, 0.8); sfx('coin', 1, e.hat ? 0.2 : 0.5); if (e.kind === 'beak') { sc.beakT = now; sfx('pop', 1, 0.9); } }
  ctx.save(); ctx.beginPath(); ctx.rect(-600, 0, L.w + 1200, g.RH + 0.5); ctx.clip(); ctx.translate(0, yoff);
  if (L.kind === 'port') { valance(g, g.RH - 6, 40); ctx.save(); ctx.beginPath(); ctx.rect(-600, -600, L.w + 1200, 600 + g.RH + 0.5); ctx.clip(); ctx.drawImage(g.bi, g.bx0, g.by0, g.bw, g.bh); ctx.restore(); } else ctx.drawImage(g.bi, g.bx0, g.by0, g.bw, g.bh); if (g.bx0 > 0) { ctx.fillStyle = '#6aa8e0'; }
  const J = JUG, sk = g.sk, fr = jugFruit(u, g), fruits = fr.filter((p) => !p.held), all = fr;
  const near = (side) => evs.find((e) => !e.hat && e.side === side && e.t > u - 0.16 && e.t < u + 0.1), nL = near(-1), nR = near(1); let frame = 2;
  const nrst = [nL, nR].filter(Boolean).sort((a, b2) => Math.abs(a.t - u) - Math.abs(b2.t - u))[0];
  const bk0 = sc.beakT ? now - sc.beakT : -1;
  if (u < 0.7) frame = 4; else if (nrst) { const d = u - nrst.t; frame = d < -0.01 ? (nrst.side < 0 ? 1 : 3) : d < 0.07 ? 4 : 0; } else { const hi = all.reduce((a, b2) => (!a || b2.y < a.y ? b2 : a), null); frame = hi && hi.y < g.catchY - (g.catchY - g.apY) * 0.6 ? 5 : 2; }
  const hatN = evs.filter((e) => e.hat && u >= e.t).length, hatT = Math.max(0, ...evs.filter((e) => e.hat && u >= e.t).map((e) => e.t)), hatPose = u < JHAT[3] + 0.18 || !IMG.jugH ? -1 : hatN < 2 ? 0 : hatN < 4 ? 1 : u > 7.15 && u < 8.05 ? 3 : 2;      
  const hi = all.reduce((a, b2) => (!a || b2.y < a.y ? b2 : a), null), look = hi ? Math.max(-1, Math.min(1, (hi.x - g.cx) / (260 * sk))) : 0, chew = hatPose >= 0 && hatT && u - hatT < 0.2 ? 1 - 0.045 * Math.sin(Math.PI * (u - hatT) / 0.2) : 1;
  const eyes = u > 0.7 && hatPose < 0 && hi; { const w = !eyes ? 'n' : hi.x < g.cx - 34 * sk ? 'l' : hi.x > g.cx + 34 * sk ? 'r' : 'u'; if (w !== sc.eye && (!sc.eyeT || now - sc.eyeT > 0.2 || w === 'n')) { sc.eye = w; sc.eyeT = now; } }      
  const jugIm = hatPose >= 0 ? IMG.jugH : { l: IMG.jugL, u: IMG.jugU, r: IMG.jugR }[sc.eye] || IMG.jugBird, jcols = hatPose >= 0 ? 4 : 3; if (hatPose >= 0) frame = hatPose;
  const sq = 1 + 0.02 * Math.sin(u * Math.PI * 2 * 2) * (u > 0.7 ? 1 : 0.2);      
  ctx.save(); ctx.translate(g.cx, g.ctr); ctx.rotate(look * 0.025); ctx.scale(sk * (2 - sq * chew), sk * sq * chew); if (sc.night) ctx.dim = 0.9; if (frame >= 0) ctx.drawImage(jugIm, (frame % jcols) * J.fw, Math.floor(frame / jcols) * J.fh, J.fw, J.fh, -J.ax, -J.ay, J.fw, J.fh); else if (IMG.bird7 && BIRD7) { const ci = BIRD7.order.indexOf('i_wink'); ctx.scale(0.96, 0.96); ctx.drawImage(IMG.bird7, (ci % BIRD7.cols) * BIRD7.fw, Math.floor(ci / BIRD7.cols) * BIRD7.fh, BIRD7.fw, BIRD7.fh, -BIRD7.ax, -BIRD7.ay, BIRD7.fw, BIRD7.fh); } ctx.restore();
  for (const p of all) { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); drawSym(p.q, 0, 0, 0, g.fs, 1, 1, 1, 0.92); ctx.restore(); }
  if (u > 6.9 && IMG.jugBanner) { const bi = IMG.jugBanner, hatTop = g.ctr - 500 * sk, ra = bi.height / bi.width, bw = Math.max(120, Math.min(L.w * 0.92, g.RH * 1.2, (hatTop - 10) / ra)); const wide9 = L.kind !== 'port', bw9 = wide9 ? 400 : bw, cx9 = wide9 ? L.w * 0.2 : g.cx, y9 = wide9 ? g.RH * 0.24 : Math.max(4, hatTop - bw * ra - 4); swingBanner(bi, cx9, y9, bw9, u - 6.9); prizePlate(cx9, wide9 ? y9 + bw9 * ra + 4 : g.RH - 74, wide9 ? 250 : 210, u - 7.25, sc.amount); }
  if (sc.real && !noSkip() && (u <= 0.5 || u >= D - 0.4)) REGIONS.unshift({ x: 0, y: 0, w: L.w, h: L.bar ? L.bar.y - 8 : 672, fn: () => { sc.skip = true; }, key: 'skip' });
  if (sc.real && !noSkip() && u > 0.5 && u < D - 0.4) { const bx = (L.kind === 'port' ? L.w - 104 : 1036), by = 10;  REGIONS.push({ x: -9e3, y: -9e3, w: 0, h: 0, fn: () => { sc.skip = true; }, key: 'skip' }); }
  G.jugDbg = { pos: fruits.map((p) => [p.x, p.y]), fs: g.fs };
  ctx.restore();
  G.floorG = g; G.floorK = cur;
}
const flySign = (x, y, h, dir, t) => { if (G.calm && IMG.act2_fly && A2M) drawTired(x, y, h * (WAT ? 1.27 : 0.86), dir, t); else if (G.nightK > 0.03) drawToucanLit(x, y, h); else RIG.draw(ctx, x, y, h); };
function drawFinish(t) {
  const f = G.fin; if (!f || f.home || !IMG.sign) return; const now = G.fnow || performance.now() / 1000, u = now - f.t0 - (f.base ? 0.5 : 0); if (u < 0) return;   
  const bw = (L.cw || L.cell) * COLS, w = f.base || L.scr ? bw * 0.8 : bw * 1.0, h = w * IMG.sign.height / IMG.sign.width, cx = f.base ? L.bx + bw * 0.64 : L.scr ? L.bx + bw * 0.4 : L.bx + bw / 2, cy = L.by + L.cell * ROWS * 0.45;
  const inK = Math.min(1, u / 0.6), outK = u > f.dur - 0.5 ? Math.min(1, (u - (f.dur - 0.5)) / 0.5) : 0, cnt = 1, v = f.to, stamp = Math.max(0, u);      
  
  const ob = (x) => { const c1 = 1.9, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); }, e = ob(inK), sx = cx + L.w * 0.75, sy = -h * 1.2, wx = L.w / 2, wy = L.kind === 'port' ? 718 : L.h * 0.86;
  let px = sx + (cx - sx) * e, py = sy + (cy - sy) * e - Math.sin(Math.min(1, inK) * Math.PI) * L.cell * 1.2, rot = (1 - e) * 0.9 + 0.02 * Math.sin(t * 2) * inK, scl = 0.35 + 0.65 * Math.min(1.12, e);
  if (outK > 0) { const o = outK * outK; px = cx + (wx - cx) * o; py = cy + (wy - cy) * o; scl = 1 - 0.75 * o; rot = -0.25 * o; }
  f.carry = true; const tp = L.tou; let rideH = tp.h * 1.1;
  const flap = (x) => { if (!RIG) return; if (x < 0.02) RIG.pose(0); else RIG.pose(0.5 + 0.5 * Math.sin(t * 17)); };               
  if (inK < 1) flap(1); else if (!f.landed) { f.landed = true; if (RIG) RIG.pose(0); if (!G.calm) toucan('cheer'); } else if (outK === 0 && u > 0.85 + 0.9 && !f.cheered) { f.cheered = true; }
  ctx.save(); ctx.translate(px, py); ctx.rotate(rot); ctx.scale(scl, scl); ctx.drawImage(IMG.sign, -w / 2, -h * 0.5, w, h);
  if (RIG && outK === 0) { const fy0 = -h * 0.5 + 12, hh = rideH; const bxs = w / 2 + hh * 0.16, bys = h * 0.5 - 4, bhs = hh * 0.92; if (inK < 1) flySign(bxs, bys, bhs, -1, t); else if (G.nightK > 0.03) drawToucanLit(bxs, bys, bhs); else RIG.draw(ctx, bxs, bys, bhs); }      
  const fy = -h * 0.5 + h * 0.3616, fh = h * 0.509; if (f.base || !(G.winBefore > 0)) ink(f.base ? 'BIG WIN' : G.winT >= G.capT ? 'MAX WIN' : 'BONUS TOTAL', 0, fy + fh * 0.18, L.kind === 'mini' ? 27 : fh * 0.17, 'center', '#ffd25a'); G.finShown = fine(v); { const txt = money(f.base ? winShown() : G.finShown); let px = fh * 0.46; ctx.font = FONT(px); const mw = ctx.measureText(txt).width, lim = w * 0.6; if (mw > lim) px *= lim / mw; const three = !f.base && G.winBefore > 0; if (three) {      
      const L3 = [['FIRST SPIN', money(G.winBefore), '#ffd25a', 0.17, 0, 16], ['BONUS', money(Math.max(0, winShown() - G.winBefore)), '#ffffff', 0.46, 0, 16], [G.winT >= G.capT ? 'MAX WIN' : '', money(winShown()), '#ffd25a', 0.8, 0, 52]];
      for (const [lb, am, col, yy, at, spx] of L3) { if (stamp < at) continue; const st = stamp - at, k2 = 1.0 + 0.5 * Math.pow(Math.max(0, 1 - st / 0.2), 2), pxl = (spx / S) * k2; ctx.font = FONT(pxl); const t3 = lb ? lb + '  ' + am : am, tw3 = ctx.measureText(t3).width, sc3 = tw3 > w * 0.76 ? w * 0.76 / tw3 : 1; ink(t3, 0, fy + fh * yy, pxl * sc3, 'center', col); } }
    else if (stamp >= 0) ink(txt, 0, fy + fh * 0.62, px * (1.1 + 0.55 * Math.pow(Math.max(0, 1 - stamp / 0.22), 2)), 'center', '#ffffff'); }       
  if (outK > 0) { ctx.restore(); ctx.save(); const e = outK * outK * (3 - 2 * outK), sx0 = cx, sy0 = cy - h * 0.5 + 12, tx = tp.x, ty = tp.y, xx = sx0 + (tx - sx0) * e, yy = sy0 + (ty - sy0) * e - Math.sin(Math.PI * e) * L.cell * 1.3, hh2 = rideH + (tp.h - rideH) * e; flap(e < 0.96 ? 1 : 0); if (RIG) { if (outK < 1) flySign(xx, yy, hh2, L.kind === 'port' ? 1 : -1, t); else if (G.nightK > 0.03) drawToucanLit(xx, yy, hh2); else RIG.draw(ctx, xx, yy, hh2); } if (outK === 1) { f.home = true; f.carry = false; } } ctx.restore();
}
function drawFxs(dt) {
  const c = L.cell, now = performance.now() / 1000; G.fxs = (G.fxs || []).filter((f) => now - f.t0 < 0.62);
  
  for (const f of G.fxs) { if (now < f.t0) continue; const k = 1 + Math.floor((now - f.t0) / 0.052); drawFx(Math.min(11, k), gx(f.col), L.by + f.row * c + c / 2, c * (f.big ? 3.2 : 1.9)); }
  const floor = L.by + L.cell * ROWS - L.cell * 0.04; G.drops = G.drops || [];
  for (const p of G.drops) { p.t += dt; p.vy += L.cell * 22 * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.y > floor && p.vy > 0 && p.b < 3) { p.y = floor; p.vy *= -0.42; p.vx *= 0.7; p.b++; } if (p.x < L.bx + p.r) { p.x = L.bx + p.r; p.vx = Math.abs(p.vx) * 0.5; } if (p.x > L.bx + (L.cw || L.cell) * COLS - p.r) { p.x = L.bx + (L.cw || L.cell) * COLS - p.r; p.vx = -Math.abs(p.vx) * 0.5; } }
  G.drops = G.drops.filter((p) => p.t < p.life);
  for (const p of G.drops) { ctx.globalAlpha = Math.min(1, (p.life - p.t) * 3); const sq = Math.min(1.5, 1 + Math.abs(p.vy) / (L.cell * 14)); ctx.fillStyle = p.col; ctx.strokeStyle = 'rgba(30,10,20,0.55)'; ctx.lineWidth = Math.max(1, p.r * 0.25); ctx.beginPath(); ctx.ellipse(p.x, p.y, p.r / Math.sqrt(sq), p.r * sq, 0, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.beginPath(); ctx.arc(p.x - p.r * 0.3, p.y - p.r * 0.35, p.r * 0.25, 0, 7); ctx.fill(); } ctx.globalAlpha = 1;
  if (G.fly && G.fly.length) { const sc = signCenter(); for (const f of G.fly) { f.t += dt; if (f.t < 0) continue; const u = Math.min(1, f.t / 0.75), e = u * u * (3 - 2 * u), x = f.x + (sc.x - f.x) * e, y = f.y + (sc.y - f.y) * e - Math.sin(u * Math.PI) * L.cell * 0.9;
      if (u >= 1 && !f.hit) { f.hit = true; G.signPop = performance.now() / 1000; sfx('lock', 0.5, 1.4); } if (u < 1) { ctx.globalAlpha = 1; text('+2', x, y, L.cell * 0.5 * (1 + 0.3 * Math.sin(u * Math.PI)), '#ffe27a'); } } G.fly = G.fly.filter((f) => f.t < 0.8); }
  if (G.golds && G.golds.length) { const nn = performance.now() / 1000; ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (const g of G.golds) { const u = (nn - g.t0) / 1.2; if (u > 1) continue; const a = (u < 0.15 ? u / 0.15 : 1 - (u - 0.15) / 0.85) * (0.55 + 0.15 * Math.sin(nn * 22)); const xg = gx(g.i % COLS), yg = L.by + (Math.floor(g.i / COLS) + 0.5) * L.cell, rg = (L.cw || L.cell) * 0.56, ga = ctx.globalAlpha; ctx.globalAlpha = Math.max(0, a); glow(ctx, [0, 'rgba(255,190,60,0.62)', 0.55, 'rgba(255,170,40,0.34)', 1, 'rgba(255,150,30,0)'], xg, yg, rg); ctx.globalAlpha = ga; }        ctx.restore(); }
  if (G.shower) { ctx.save(); ctx.beginPath(); ctx.rect(-600, -50, L.w + 1200, L.by + L.cell * ROWS + 52); ctx.clip();  const nn = performance.now() / 1000, u = nn - G.shower.t0; if (u > G.shower.dur) G.shower = null; else if (u > 0) { for (let q = 0; q < 90; q++) { const r1 = (Math.sin(q * 91.7) * 43758.5) % 1, r2 = (Math.sin(q * 12.9 + 3) * 24634.6) % 1, r3 = (Math.sin(q * 78.2 + 1) * 15731.7) % 1, st = Math.abs(r1) * (G.shower.dur - 1.6), uu = u - st; if (uu < 0) continue; const sz = L.cell * (0.42 + 0.3 * Math.abs(r3)), x = ((Math.abs(r2) * 1.1 - 0.05) * L.w), y = -sz + uu * L.h * (0.62 + 0.3 * Math.abs(r1)), v = q % 7 === 0 ? 5 : q % 5; if (y > L.h + sz) continue; ctx.save(); ctx.translate(x, y); ctx.rotate(uu * (2 + 3 * Math.abs(r3)) * (q % 2 ? 1 : -1)); drawSym(v, 0, 0, 0, sz, 1, 1, 1, 0.9); ctx.restore(); } }  ctx.restore(); }
  if (G.rain) { const nn = performance.now() / 1000, u = nn - G.rain.t0; if (u > 1.9) G.rain = null; else { const bwR = (L.cw || L.cell) * COLS, yEnd = L.by + L.cell * ROWS + L.cell * 0.2, h1 = (q, k) => { const v = Math.sin((q + 1) * 127.1 + k * 311.7 + Math.floor(G.rain.t0 * 10) % 97) * 43758.5453; return v - Math.floor(v); }; ctx.save(); ctx.beginPath(); ctx.rect(-600, L.scr ? 196 : 0, L.w + 1200, yEnd - (L.scr ? 196 : 0)); ctx.clip(); for (let q = 0; q < 24; q++) { const st = h1(q, 1) * 0.95, v = u - st; if (v <= 0) continue; const sz = L.cell * [0.38, 0.56, 0.78][Math.floor(h1(q, 2) * 3)], y = L.by - L.cell + v * L.cell * (4.6 + 2.8 * h1(q, 3)) + v * v * L.cell * 1.6; if (y > yEnd + sz) continue; ctx.save(); ctx.translate(L.bx + (0.03 + 0.94 * h1(q, 4)) * bwR + Math.sin(v * 3 + q) * L.cell * 0.12, y); ctx.rotate((h1(q, 5) - 0.5) * 9 * v + h1(q, 6) * 6); drawSym(G.rain.v, 0, 0, 0, sz, 1, 1, 1, 0.9); ctx.restore(); } ctx.restore(); } }      
  if (G.bigSum) { const nn = performance.now() / 1000, u = (nn - G.bigSum.t0) * (G.hurry > 1.5 ? 1.7 : 1); if (u > 1.7) G.bigSum = null; else { const s = G.bigSum.s, n = s.length, px = L.cell * 1.25 * Math.min(1, ((L.cw || L.cell) * COLS * 0.92) / (n * L.cell * 0.78)); ctx.font = FONT(px); const tw = ctx.measureText(s).width, x0 = L.bx + ((L.cw || L.cell) * COLS) / 2 - tw / 2, cy = L.by + L.cell * ROWS * 0.46; let xx = x0; for (let q = 0; q < n; q++) { const w = ctx.measureText(s[q]).width, uu = (u - q * 0.06) / 0.28; if (uu > 0) { const e = Math.min(1, uu), drop = (1 - e) * (1 - e) * L.cell * 2.2, sc = 1 + (e < 1 ? 0.6 * (1 - e) : 0), al = u > 1.4 ? 1 - (u - 1.4) / 0.3 : 1; ctx.globalAlpha = al; ctx.save(); ctx.translate(xx + w / 2, cy - drop); ctx.scale(sc, sc); text(s[q], 0, 0, px, '#ffe27a'); ctx.restore(); } xx += w; } ctx.globalAlpha = 1; } }
  for (const p of G.pops) { p.t += dt; } G.pops = G.pops.filter((p) => p.t < (p.pre ? 1.6 : 1.1));
  for (const p of G.pops) {
    if (p.pre === 'PULSE' && !p.pulsed) { p.pulsed = 1; G.signPop = performance.now() / 1000; p.pre = null; }
    const end = p.pre ? 1.6 : 1.1, s = p.pre && p.t < 0.6 ? p.pre : p.s, yy = p.y - Math.min(p.t, 1.1) * L.cell * 0.5, pk = p.pre && p.t >= 0.6 && p.t < 0.75 ? 1 + 0.25 * Math.sin((p.t - 0.6) / 0.15 * Math.PI) : 1, px = p.size * pk;
    ctx.globalAlpha = Math.min(1, (end - p.t) * 2);
    { ctx.font = FONT(px); const w = ctx.measureText(s).width + px * 0.7, h = px * 1.3; ctx.fillStyle = 'rgba(22,10,4,0.86)'; ctx.beginPath(); ctx.roundRect(p.x - w / 2, yy - h / 2, w, h, h * 0.3); ctx.fill(); ctx.strokeStyle = '#d9a53a'; ctx.lineWidth = 2; ctx.stroke(); }
    text(s, p.x, yy, px, '#ffe27a');
  } ctx.globalAlpha = 1;
}

function toucanPose(t) {
  const now = performance.now() / 1000, a = G.tou;
  if (a) { const u = now - a.t0; if (a.kind === 'hop' && u < 0.7) return [4, 5, 6, 6, 0][Math.min(4, Math.floor(u / 0.14))]; if (a.kind === 'cheer' && u < 1.4) return [7, 8, 7, 9, 7, 8, 9, 7, 8, 9][Math.floor(u / 0.14) % 10]; if (a.kind === 'amazed' && u < 2.2) return u < 1.4 ? 10 : 7; }
  const m = t % 7; if (m > 5.6 && m < 5.72) return 1; if (m > 3.0 && m < 3.9) return 2; if (m > 3.9 && m < 4.6) return 3; return 0;
}
let WAT = null, WATM = null; fetch('./art2/bird_watch.json').then((r) => r.json()).then((j) => { WATM = j; }).catch(() => {});
function watchStep(dt) {      
  if (WAT && WAT.bad > 5) { WAT = false; RIG.watch(null, false); } if (WAT === null && WATM && IMG.watchA && IMG.watchM) WAT = makeWatcher(IMG.watchA, IMG.watchM, WATM) || false; if (!WAT) return; if (!WAT.told) { WAT.told = 1; release(IMG.bird7); } if (!G.act && WAT.flying()) WAT.land(); const o = L.tou, wide = L.kind !== 'port', cw = L.cw || L.cell, hy = o.y - o.h * 0.62, sg = wide ? 1 : -1, gone = G.act || G.scene || G.roof;
  try { WAT.step(Math.min(0.1, dt || 0), { spin: G.spinning.some(Boolean) && !gone ? G.spinning : null, turbo: !!G.turbo, busy: G.busy, still: RIG.pulling(), act: RIG.playing(), amp: wide ? 1 : 1.3, last: lucky() ? G.pick : 2, at: (c) => { const dx = (L.bx + (c + 0.5) * cw - o.x) * sg, dy = L.by + L.cell * 2.5 - hy; return [Math.max(-0.5, Math.min(1, dx / (wide ? 450 : 250))), Math.max(-1, Math.min(1, dy / (wide ? 420 : 330)))]; } }); } catch (e) { if ((WAT.bad = (WAT.bad || 0) + 1) < 3) console.error('watcher: ' + (e && e.message)); if (WAT.bad > 5) { WAT = false; RIG.watch(null, false); return; } } RIG.watch(WAT, !wide); if (WAT.snapped() && Math.random() < 0.4) sfx('tap', 1.5, 0.22);       
}
let RIG = null; const toucan = (kind, cb) => { if (G.calm && (kind === 'amazed' || kind === 'cheer')) { console.error('CELEBRATION IN A ROUND BELOW ITS PRICE: toucan ' + kind); kind = 'tip'; } if ((kind === 'amazed' || kind === 'cheer') && !celebrateOK()) { console.error('CELEBRATION WITHOUT A WIN: toucan ' + kind); return; } if (RIG) { const sn = G.step ? G.step.n : 0, ok = (G.win >= bet() * 5 || !!G.bonus || !!G.fin) && !G.calm && !(G.bonus && !G.fin && G.hatStep === sn); RIG.setHat(ok); if (ok && G.bonus && (kind === 'amazed' || kind === 'cheer')) G.hatStep = sn; } if (WAT) { const p9 = priceOf(); WAT.level(G.win >= p9 * 10 - 1e-9 ? 2 : G.win >= p9 * 5 - 1e-9 ? 1 : 0); } if (RIG) RIG.trigger(kind === 'glance' || kind === 'amazed' || kind === 'cheer' || kind === 'hop' || kind === 'pull' || kind === 'sad' || kind === 'shrug' || kind === 'cover' || kind === 'sink' || kind === 'tip' ? kind : 'hop', cb); else if (cb) cb(); };
let TOC = null;

let CAMZ = 1;
let RIMC = null;
function nightBlit(src, sx, sy, sw, sh, dx, dy, dw, dh, k, dk) {      
  ctx.save();
  ctx.globalAlpha = 1; ctx.dim = k > 0.5 ? 0.9 : 1; ctx.drawImage(src, sx, sy, sw, sh, dx, dy, dw, dh); ctx.restore();
}
let RIMS = null;
function drawToucanLit(x, y, h) {                                                            
  ctx.save(); ctx.dim = G.nightK > 0.5 ? 0.9 : 1; RIG.draw(ctx, x, y, h); ctx.restore(); if (!G.rimSide) return;
  
  const H0 = Math.max(h, 1), q = DPR * S * 0.6, bw = Math.ceil(H0 * 3.6), bh2 = Math.ceil(H0 * 3.4), ox = bw / 2, oy = bh2 * 0.82, W1 = Math.ceil(bw * q), H1 = Math.ceil(bh2 * q); if (!TOC) { TOC = document.createElement('canvas'); RIMS = document.createElement('canvas'); } for (const c of [TOC, RIMS]) if (c.width < W1 || c.height < H1) { c.width = Math.max(c.width, W1); c.height = Math.max(c.height, H1); }
  const o = TOC.getContext('2d'), r = RIMS.getContext('2d'); o.setTransform(1, 0, 0, 1, 0, 0); o.clearRect(0, 0, W1, H1); o.setTransform(q, 0, 0, q, 0, 0); RIG.draw(o, ox, oy, h); r.setTransform(1, 0, 0, 1, 0, 0); r.globalCompositeOperation = 'source-over'; r.clearRect(0, 0, W1, H1); r.drawImage(TOC, 0, 0, W1, H1, 0, 0, W1, H1); r.globalCompositeOperation = 'source-in'; r.fillStyle = '#ffb24a'; r.fillRect(0, 0, W1, H1); r.globalCompositeOperation = 'destination-out'; r.drawImage(TOC, 0, 0, W1, H1, -5 * q, 3 * q, W1, H1);
  ctx.save(); ctx.globalAlpha = 0.9; ctx.drawImage(RIMS, 0, 0, W1, H1, x - ox, y - oy, W1 / q, H1 / q); ctx.restore();
}
function drawFlyer(x, y, h, u, dir) {      
  const M = TWM.bird, pose = u > 0.955 ? 3 : [0, 1, 2, 1][Math.floor(u * 1.7 * 11) % 4], sc = h * 0.72 / 400, c0 = (pose % 3) * M.cw, r0 = Math.floor(pose / 3) * M.ch, hd = TW_HEAD[pose], wh = IMG.twHatW, hh = wh ? 190 * wh.height / wh.width : 0, night = G.nightK > 0.4;
  ctx.save(); ctx.translate(x, y); ctx.scale(sc * dir, sc); if (night) nightBlit(IMG.twBird, c0, r0, M.cw, M.ch, -M.cw / 2, -M.ch + 6, M.cw, M.ch, 1, 0.1); else ctx.drawImage(IMG.twBird, c0, r0, M.cw, M.ch, -M.cw / 2, -M.ch + 6, M.cw, M.ch); ctx.translate(-M.cw / 2 + hd[0], -M.ch + 6 + hd[1] + 16); ctx.rotate(-0.13); ctx.drawImage(wh, -95, -hh * 0.8, 190, hh); ctx.restore();
}
function startAct() {
  if (G.turbo || G.auto || G.scene || G.bonus || panelOpen()) return false; if (!FORCE_ACT) { if (G.actIn === undefined) G.actIn = 1 + Math.floor(Math.random() * 3); if (--G.actIn > 0) return false; } nextAct(); const k = FORCE_ACT || G.actBag[0]; wantAct(k); if (ACTS2[k] ? !(IMG['act2_' + k] && A2M) : !IMG['act_' + k]) return false; G.actLast = k; if (PACK['act2_' + k]) DONE.add('act2_' + k); if (!FORCE_ACT) { G.actBag.shift(); G.actIn = 3 + Math.floor(Math.random() * 3); } nextAct();
  G.act = { k, off: WAT && RIG && !RIG.pulling() ? WAT.takeoff() : 0, t0: performance.now() / 1000, side: G.pick < 2 ? 1 : G.pick > 2 ? -1 : (G.lossN % 2 ? 1 : -1), end: null }; G.act.t0 += G.act.off; return true;
}
function endAct() { if (G.act && G.act.end === null) { const k9 = G.act.k; setTimeout(() => { if (G.actBag[0] !== k9 && (!G.act || G.act.k !== k9)) release(IMG['act2_' + k9]); }, 4000); G.act.end = performance.now() / 1000; hush(['act_' + G.act.k]); sfx('wing_up', 1, 0.4); } }
function drawTired(x, y, h, dir, now) {      
  const down = G.act && G.act.end === null, im = down ? IMG.act2_flyin : IMG.act2_fly, F6 = A2M && (down ? A2M.flyin : A2M.fly); if (!im || !F6) { drawFlyer(x, y, h, 0.2 + ((now * 0.55) % 0.7), dir); return; } const [sx, sy, w, hh, ax, ay] = F6[Math.floor(now * 13) % 6], k = h * 0.72 / 382; ctx.save(); ctx.translate(x, y); ctx.scale(dir * k, k); ctx.drawImage(im, sx, sy, w, hh, -ax, -ay, w, hh); ctx.restore();
}
const ACT_IN = 0.46, ACT_OUT = 0.46;      
const drawStand = (x, y, h) => { if (G.nightK > 0.03 || G.rimSide) drawToucanLit(x, y, h); else RIG.draw(ctx, x, y, h); };
function drawAct() {
  const a = G.act; if (!a) return; if (G.scene || G.bonus) { G.act = null; return; } const A2 = ACTS2[a.k], im2 = IMG['act2_' + a.k], two = !!(A2 && im2 && A2M && A2M[a.k]), A = ACTS[a.k], D = two ? A2.d : A.d, im = IMG['act_' + a.k], now = performance.now() / 1000, u = now - a.t0, T = D.reduce((x, y) => x + y, 0), M = ACTG, port = L.kind === 'port', sc = port ? 0.7 : 0.74, X = (port ? (a.side > 0 ? 318 : 112) : (a.side > 0 ? L.bx + L.cell * COLS + 70 : L.bx - 70)) - a.side * ((two && (port ? A2.x : A2.wx)) || 0), Y = port ? 640 : L.bar.y + 12, P = L.tou, ph = P.h * 0.86, ez = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  if (!a.heard && u >= ACT_IN - 0.3) { a.heard = 1; if (a.end === null) sfx('act_' + a.k, 1, 0.6); }
  if (a.end === null && u >= ACT_IN + T) { a.end = a.t0 + ACT_IN + T; sfx('wing_up', 1, 0.4); }
  if (a.end !== null && a.off && a.end < a.t0) { G.act = null; if (WAT) WAT.land(); drawStand(P.x, P.y, P.h); return; }
  if (u < 0 && a.off) { drawStand(P.x, P.y, P.h); const b = WAT ? WAT.bow() : [320, 624], sg = port ? -1 : 1, q = 0.8 * P.h / BIRD7.restH, f9 = P.h * 1.27 * 0.72 / 382; a.dx = (b[0] - 320) * q * sg - 78 * f9 * sg; a.dy = (b[1] - 624) * q + 150 * f9; return; }
  const ph9 = WAT ? P.h * 1.27 : ph, fly = (k) => { const x = P.x + (X - P.x) * k + (a.dx || 0) * (1 - k), y = P.y + (Y - P.y) * k + (a.dy || 0) * (1 - k) - Math.sin(Math.PI * k) * (port ? 46 : 160), h = ph9 + (sc * M.body / 0.72 * 1.02 - ph9) * k; drawTired(x, y, h, a.end === null ? (X < P.x ? -1 : 1) : (now - a.end) / ACT_OUT < 0.26 || !WAT ? (X < P.x ? 1 : -1) : port ? -1 : 1, a.end === null ? u + 2.02 / 13 : (14.98 - Math.max(0, ACT_OUT - (now - a.end)) * 13) / 13); };      
  if (a.end !== null) { const v = (now - a.end) / ACT_OUT, k0 = u < ACT_IN + 0.02 && a.from === undefined ? 1 : 1; if (v >= 1) { G.act = null; if (WAT) { WAT.land(); drawStand(P.x, P.y, P.h); } return; } fly(k0 - ez(v)); return; }
  if (u < ACT_IN) { fly(ez(u / ACT_IN)); return; }
  let v = u - ACT_IN, st = 0; const last9 = D.length - 1; while (st < last9 && v >= D[st]) { v -= D[st]; st++; }
  const p = Math.min(1, v / D[st]), shake = (n) => { if (!a.shook && st >= n) { a.shook = 1; G.shake = { t0: now, amp: 5 }; if (A2 && A2.hop) G.hop = { t0: now, k: A2.hop }; } };
  if (two) { shake(A2.thud); const [sx, sy, w, h, ax, ay] = A2M[a.k][st], y0 = A2.y[st], y1 = A2.y[Math.min(last9, st + 1)], lift = y0 + (y1 - y0) * p, sq = st === A2.thud ? 1 - 0.09 * Math.exp(-v * 18) : 1 + 0.018 * Math.exp(-v * 20); ctx.save(); ctx.translate(X, Y - lift * sc); ctx.scale(sc * -a.side * (2 - sq), sc * sq); ctx.drawImage(im2, sx, sy, w, h, -ax, -ay, w, h); ctx.restore(); return; }
  if (A.thud) shake(A.thud); const lift = A.air[st] ? A.air[st] * Math.sin(Math.PI * p) : 0, sq = 1 + 0.035 * Math.exp(-v * 16) * Math.cos(v * 40);
  ctx.save(); ctx.translate(X, Y - lift * sc); ctx.scale(sc * -a.side * (2 - sq), sc * sq); ctx.drawImage(im, st % 4 * M.cw, (st >> 2) * M.ch, M.cw, M.ch, -M.ax, -M.ay, M.cw, M.ch); ctx.restore();
}
function drawToucan(t, dt, late) {
  if (G.act && G.act.off && performance.now() / 1000 < G.act.t0 && RIG && !late) { RIG.update(Math.min(0.05, dt || 0.016)); watchStep(dt); }
  if (G.act || G.roof) return;      
  if (G.scene) return;      
  if (!RIG && IMG.bird7 && BIRD7) RIG = makePainted(IMG.bird7, BIRD7);  if (!RIG) return; RIG.lever(IMG.lever, L.kind !== 'port'); const o = L.tou;
  if (lucky()) { const tx = L.bx + (G.pick + 0.5) * L.cell, ty = L.by + L.cell * 2; RIG.look((tx - o.x) / 200, (ty - (o.y - o.h * 0.8)) / 400); } else RIG.look(-0.4, 0.5);
  const want = 0; G.bigK = (G.bigK || 0) + Math.sign(want - (G.bigK || 0)) * Math.min(Math.abs(want - (G.bigK || 0)), (dt || 0.016) * (want ? 2.4 : 1.2)); const bk = G.bigK;   
    const m = want ? bounceOut(bk) : bk * bk * (3 - 2 * bk), bw = (L.cw || L.cell) * COLS; let bx = o.x + (L.bx + bw * 0.02 - o.x) * m, by = o.y + (L.by + L.cell * ROWS + 22 - o.y) * m - (want ? 0 : 0), bh = o.h * (1 + 0.42 * m), flyU = -1;
    G.flySeven = null;
    if (G.flyP && !G.flyP.done && (G.scene || G.bonus || G.cause)) { G.flyP.done = true; RIG.pose(0); }
    if (G.flyP && !G.flyP.done) {      
      const F = G.flyP, dN = F.from !== null ? 0.6 : 0.47, n9 = performance.now() / 1000; if (G.busy && !F.rush) F.rush = { t: n9, u: Math.min(1, (n9 - F.t0) / 1.7) }; const r9 = F.rush, v9 = r9 ? n9 - r9.t : 0, u = !r9 ? (n9 - F.t0) / 1.7 : r9.u < dN ? (v9 < 0.24 ? r9.u + (dN - r9.u) * v9 / 0.24 : dN + (1.001 - dN) * (v9 - 0.24) / 0.4) : r9.u + (1.001 - r9.u) * v9 / 0.4;
      if (u >= 0 && u < 1) {
        flyU = u; const c = L.cell, cwid = L.cw || c, fh = bh * (L.kind === 'port' ? 0.95 : 0.5), A = F.from, B = F.col, KB = crownAt(B), side = (to, from) => (to >= from ? 1 : -1), dA = A !== null ? side(gx(A), bx) : 1, dB = side(gx(B), A !== null ? gx(A) : bx), hx = (col, dr) => Math.max(fh * 0.3, Math.min(L.w - fh * 0.3, gx(col) - dr * fh * 0.3)), hy = KB.y - KB.h / 2 - c * 0.5 + fh * 0.5;
        const wp = A !== null ? [[0, bx, by], [0.2, hx(A, dA), hy], [0.24, hx(A, dA), hy], [0.5, hx(B, dB), hy], [0.66, hx(B, dB), hy], [1, bx, by]] : [[0, bx, by], [0.37, hx(B, dB), hy], [0.6, hx(B, dB), hy], [1, bx, by]];
        let i = 0; while (i < wp.length - 2 && u > wp[i + 1][0]) i++; const q = Math.max(0, Math.min(1, (u - wp[i][0]) / (wp[i + 1][0] - wp[i][0]))), e = q * q * (3 - 2 * q);
        const px = wp[i][1] + (wp[i + 1][1] - wp[i][1]) * e, py = wp[i][2] + (wp[i + 1][2] - wp[i][2]) * e, moving = wp[i][1] !== wp[i + 1][1] || wp[i][2] !== wp[i + 1][2];
        { const dxf = px - (F.px === undefined ? px : F.px); if (Math.abs(dxf) > 0.4) F.dir = dxf < 0 ? -1 : 1; } F.tilt = (px - (F.px === undefined ? px : F.px)) * 0.012; F.px = px; bx = px; by = py + Math.sin(u * 40) * 2; bh *= (L.kind === 'port' ? 0.95 : 0.5); G.flyTilt = Math.max(-0.3, Math.min(0.3, F.tilt * 6));
        const dU = A !== null ? 0.58 : 0.45, grabU = A !== null ? 0.22 : 0; F.dA = A; RIG.pose(0.5 + 0.5 * Math.sin(performance.now() / 1000 * Math.PI * 10));
        if (u >= dU + 0.04 && !F.tipped) { F.tipped = true; if (!G.busy) toucan('tip'); } G.flySeven = { carry: u >= grabU && u < dU, atFrom: A !== null && u < grabU ? A : null, atTo: u >= dU ? B : null, since: u - dU, beakX: bx + (F.dir || -1) * bh * 0.3, beakY: by - bh * 0.5, tU: u, A, B, up: A !== null ? (u - grabU) / 0.07 : 1, down: (u - (dU - 0.08)) / 0.06 };
      } else if (u >= 1) { G.flyP.done = true; RIG.pose(0); }
    }
    G.flyAt = flyU >= 0 ? { u: flyU, x: bx, y: by, h: bh } : null;
    if (!late) { RIG.update(Math.min(0.05, dt || 0.016)); watchStep(dt); } if (G.fin && G.fin.carry) return;                  
    if (flyU >= 0 && !late) { G.bigDraw = true; return; }
    if (flyU >= 0 && IMG.twBird) { drawFlyer(bx, by, bh, flyU, G.flyP.dir || -1); } else {
    if (flyU >= 0) { ctx.save(); ctx.translate(bx, by); ctx.rotate(G.flyTilt || 0); ctx.translate(-bx, -by); }
    if (G.nightK > 0.03 || G.rimSide) drawToucanLit(bx, by, bh); else RIG.draw(ctx, bx, by, bh);
    if (flyU >= 0) ctx.restore(); }
    if (G.flySeven && G.flySeven.carry) { const f = G.flySeven, c = L.cell, sm = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }, sw = Math.sin(f.tU * 22) * 0.1, len = c * 0.45, KB = crownAt(f.B), KA = f.A !== null ? crownAt(f.A) : KB, a9 = sm(f.up), b9 = sm(f.down); ctx.save(); const mixTo = (h9, kA, kB) => { const v = kA + (h9 - kA) * a9; return v + (kB - v) * b9; }, ex = mixTo(f.beakX + Math.sin(sw) * len, KA.x, KB.x), ey = mixTo(f.beakY + Math.cos(sw) * len, KA.y - KA.h / 2, KB.y - KB.h / 2);        ctx.lineCap = 'round'; ctx.strokeStyle = '#2a1a0a'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(f.beakX, f.beakY); ctx.lineTo(ex, ey); ctx.stroke(); ctx.strokeStyle = '#d9d2c2'; ctx.lineWidth = 3; ctx.setLineDash([4, 2]); ctx.stroke(); ctx.setLineDash([]); ctx.translate(ex, ey); ctx.rotate(sw * a9 * (1 - b9)); crownPic(0, KB.h / 2, KB.w); ctx.restore(); G.crownNow = [ex, ey + KB.h / 2]; }
    if (false && G.flyAt && G.flyAt.u > 0.2 && G.flyAt.u < 0.85) { const f = G.flyAt, c = L.cell, a = Math.min(1, (f.u - 0.2) / 0.1, (0.85 - f.u) / 0.1), tx = L.bx + (G.flyP.col + 0.5) * (L.cw || c); ctx.save(); ctx.globalAlpha = a; drawSym(5, 0, tx + (f.u > 0.45 ? 0 : (f.x - tx) * (0.45 - f.u) / 0.25 * 0.3), L.by - c * 0.12 + Math.sin(f.u * 12) * 2, c * 0.8, 1, 1, 1, 0.95); ctx.restore(); }
}
const region = (x, y, w, h, fn, key) => REGIONS.push({ x, y, w, h, fn, key });
function ink(s, x, y, px, align = 'center', col = '#fff1c8') { ctx.font = FONT(px); ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.fillStyle = col; ctx.fillText(say(s), x, y); }
function wrap(s, maxW, px) { ctx.font = FONT(px); const out = []; let line = ''; for (const w of s.split(' ')) { const tr = line ? line + ' ' + w : w; if (ctx.measureText(tr).width > maxW && line) { out.push(line); line = w; } else line = tr; } if (line) out.push(line); return out; }
const BARP = { bal: [135, 193, 376, 350], bet: [450, 197, 736, 337], win: [812, 149, 1436, 361] };      
const press = (key) => { G.press = key; setTimeout(() => { if (G.press === key) G.press = null; }, 150); };
function drawBulbPic(x, y, r, on) {      
  const im = IMG.bulbs; if (!im) return; const hw = im.width / 2, R = 72; ctx.save(); ctx.fillStyle = '#2a0f0a'; ctx.beginPath(); ctx.arc(x, y, r * 1.08, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(x, y, r * 0.94, 0, 7); ctx.clip(); ctx.drawImage(im, (on ? hw : 0) + 79 - R, 79 - R, R * 2, R * 2, x - r, y - r, r * 2, r * 2); if (!on) { ctx.fillStyle = 'rgba(44,18,14,0.78)'; ctx.fillRect(x - r, y - r, r * 2, r * 2); } ctx.restore();
}
const inkFit = (s, x, y, px, room, align, col) => { if (!s) return; ctx.font = FONT(px); const w = ctx.measureText(say(s)).width; ink(s, x, y, px * Math.min(1, room / w), align, col); };      
function spinBtn(cx, cy, r, spinning) {      
  const im = IMG.spin; if (!im) return; const C = im.width / 2, word = spinning && !J.disabledSlamstop ? 'STOP' : skipNow() ? 'SKIP' : 'SPIN', dead = held() && word === 'SPIN', hit = G.press === 'spin', dim = dead || !G.busy && !lucky(), dy = hit ? r / 15 : 0, px0 = r * 0.6;
  ctx.drawImage(im, hit ? C : 0, 0, C, C, cx - r, cy - r + dy, 2 * r, 2 * r); if (dead && !hit) { ctx.fillStyle = 'rgba(26,8,14,0.42)'; ctx.beginPath(); ctx.arc(cx, cy, r * 0.985, 0, 7); ctx.fill(); } if (hit || dim) { ctx.fillStyle = hit ? 'rgba(40,0,0,0.25)' : 'rgba(34,10,14,0.38)'; ctx.beginPath(); ctx.arc(cx, cy + dy, r * (hit ? 0.98 : 0.72), 0, 7); ctx.fill(); }
  ctx.font = FONT(px0); const w = ctx.measureText(say(word)).width; text(word, cx, cy + dy + r * 0.03, px0 * Math.min(1, r * 1.27 / w), dim ? '#f0c8b4' : '#ffffff', 'center', '#5c0808');
}
const skipNow = () => (G.busy && G.skipFn && performance.now() / 1000 - G.skipT > 0.4 ? G.skipFn : null);      
const nine = (im, cs, x, y, w, h, cd) => { if (!im) return; const sw = im.width, sh = im.height, d = Math.min(cd, w / 2.05, h / 2.05), xs = [0, cs, sw - cs, sw], ys = [0, cs, sh - cs, sh], xd = [x, x + d, x + w - d, x + w], yd = [y, y + d, y + h - d, y + h]; for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) ctx.drawImage(im, xs[i], ys[j], xs[i + 1] - xs[i], ys[j + 1] - ys[j], xd[i], yd[j], xd[i + 1] - xd[i], yd[j + 1] - yd[j]); };
const tickOf = (k, v, T9) => { const n = performance.now() / 1000, a = G.tick9 || (G.tick9 = {}); if (a[k] !== v) { if (a[k] !== undefined) a[k + 't'] = n; a[k] = v; } return Math.max(0, 1 - (n - (a[k + 't'] || -9)) / T9); };
function field9(x, y, w, h, d, lab, val, lp, vp, col, key) {      
  nine(IMG.field, 46, x, y, w, h, d); const e = d * 0.52, cx = x + w / 2, lit = key === 'win' && winShown() <= 0 ? (tickOf(key, val, 0.7), 0) : tickOf(key, val, key === 'win' ? 0.7 : 0.25); if (lit > 0 && key !== 'bal') { ctx.save(); ctx.beginPath(); ctx.rect(x + e, y + e, w - 2 * e, h - 2 * e); ctx.clip(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.5 * lit; glow(ctx, [0, 'rgba(255,200,80,0.9)', 1, 'rgba(255,160,40,0)'], cx, y + h * 0.62, w * 0.55, h * 0.8); ctx.restore(); }
  if (key === 'bal' && L.kind === 'mini' && val && !/[^\d.,KM]/.test(brief(val, w - 1.25 * d))) lab += ' ' + code(); const inH = h - 2 * e, gap = inH * 0.1, cap = 0.72, tot = (lp + vp) * cap + gap, y0 = y + h / 2 - tot / 2; const room9 = w - (L.kind === 'mini' ? 1.25 : L.kind === 'wide' ? 1.6 : 1.32) * d; inkFit(lab, cx, y0 + lp * cap / 2, lp, L.kind === 'mini' ? room9 : w - 2 * d, 'center', '#ffd25a'); ctx.save(); ctx.translate(cx, y0 + lp * cap + gap + vp * cap / 2); const pp = key === 'win' ? 1 + 0.1 * Math.sin(Math.PI * Math.min(1, (1 - lit) * 2.2)) * (lit > 0 ? 1 : 0) : 1 + 0.07 * (key === 'bet' ? lit : 0); ctx.scale(pp, pp); inkFit(brief(val, room9), 0, 0, vp, room9, 'center', col); ctx.restore();
}
function btn9(k, x, y, r, key, off, on) { const dn = G.press === key; if (on) glow(ctx, [0, 'rgba(150,235,255,0.95)', 0.62, 'rgba(60,170,255,0.5)', 1, 'rgba(60,170,255,0)'], x, y, r * 1.62); if (!off) glow(ctx, [0, 'rgba(24,4,8,0.8)', 0.78, 'rgba(24,4,8,0.5)', 1, 'rgba(24,4,8,0)'], x, y + r * (dn ? 0.08 : 0.2), r * 1.15); ctx.globalAlpha = off ? 0.55 : 1; drawBtn(k, x, y + (dn ? r * 0.1 : 0), r * (dn ? 0.96 : 1)); ctx.globalAlpha = 1; }
const brief = (v, room) => {      
  if (L.kind !== 'mini' || !v) return v; ctx.font = FONT(26); const fits = (t) => ctx.measureText(say(t)).width <= room, bare = (t) => t.replace(/[^\d.,]/g, ''), trim = v.replace(/(\.\d\d(?:\d*[1-9])?)0+(?=\D*$)/, '$1'), whole = trim.replace(/\.00(?=\D*$)/, ''), n = +bare(whole).replace(/,/g, ''), big = n >= 1e6 && n % 1e4 === 0 ? n / 1e6 + 'M' : n >= 1e4 && n % 100 === 0 ? n / 1e3 + 'K' : null;
  return [v, trim, whole, bare(trim), bare(whole), big].find((t) => t && fits(t)) || bare(trim);
};
const name9 = (t, x, y, w, h, px) => { if (IMG.plate) ctx.drawImage(IMG.plate, x - w / 2, y - h / 2, w, h); inkFit(t, x, y + h * 0.03, px, w * (L.kind === 'mini' ? 0.75 : 0.7), 'center', '#4a1408'); };
function hud() {
  G.hudWin = G.wait ? '' : money(winShown());      
  REGIONS = []; const c = L.cell, bw = c * COLS, locked = G.busy, port = L.kind === 'port', mini = L.kind === 'mini';
  
  const P = lucky() ? G.pick : -1, nm = P >= 0 ? PROFILE[P] : '';
  const head = P < 0 ? 'PICK YOUR REEL' : styleNow(P), sub = P < 0 ? 'TAP ONE OF THE FIVE REELS' : oddsNow().join('. '), hint = P >= 0 && !locked ? 'TAP ANOTHER REEL TO CHANGE' : '';
  if (false) { const px = L.bx + c * 2.5, py = L.by + c * ROWS + 106 * L.kf; ctx.font = FONT(c * 0.34); const tt = P < 0 ? 'PICK YOUR REEL' : plateText(P, nm); ink(tt, px, py, Math.min(c * 0.34, c * 0.34 * (c * 2.6) / ctx.measureText(tt).width), 'center', '#3a1a05'); }
  if (port) {   }
  else if (mini) { const s5 = P < 0 ? 'PICK YOUR REEL' : plateText(P, nm); if (!G.scene) { const x5 = L.bx + (L.cw || c) * COLS + 74, w5 = L.w * 0.945 - x5, h5 = P >= 0 && !G.busy ? 118 : 92, y5 = 96; velvetRect(x5, y5, w5, h5, 16); const pr = P >= 0 && !G.busy ? [G.hot ? 'HOT PLATE IS ON' : 'SEVENS: REEL ' + (P + 1) + ' ONLY', oddsNow()[0], oddsNow()[1].replace('WINS ', '').replace(' SPINS', '')] : (() => { ctx.font = FONT(30); const o = []; let cur = ''; for (const wd of say(s5).split(' ')) { const n5 = cur ? cur + ' ' + wd : wd; if (cur && ctx.measureText(n5).width > w5 - 40) { o.push(cur); cur = wd; } else cur = n5; } o.push(cur); return o; })(); pr.forEach((l5, q) => inkFit(l5, x5 + w5 / 2, y5 + h5 / 2 + (q - (pr.length - 1) / 2) * 32, pr.length > 2 ? 27 : 30, w5 - 36, 'center', q > 0 ? '#fff1c8' : '#ffd25a')); } }
  else if (G.scene) {   }
  else { const k = L.pick, M = IMG.marquee;      
    if (M) { const mw = Math.min(372, L.w - 16), mh = mw * M.height / M.width, bx0 = L.w - mw - 8, top = Math.max(60, k.y - 56), fcy = top + mh * 0.54, fcx = bx0 + mw / 2, tw = mw * 0.74, inB = G.bonus && G.step;
      ctx.drawImage(M, bx0, top, mw, mh);
      if (inB) ink(G.winT >= G.capT ? 'MAX WIN' : 'BONUS DROP', fcx, fcy - 14, 25, 'center', '#7a1010'), ink(G.winT >= G.capT ? 'REACHED' : G.step.n + ' OF 5', fcx, fcy + 15, 27, 'center', '#7a1010');
      else if (P < 0) { inkFit(head, fcx, top + mh * 0.47, 20, tw, 'center', '#7a1010'); ['SEVENS LAND ONLY', 'ON YOUR REEL'].forEach((s2, i) => inkFit(s2, fcx, top + mh * 0.63 + i * 20, 19, tw, 'center', '#7a1010')); }
      else { const od = oddsNow(); [...doesNow(), (G.hot ? 'HOT PLATE' : nm) + ': ' + od[0], od[1]].forEach((s2, i) => inkFit(s2, fcx, top + mh * 0.44 + i * 18.6 + (i > 1 ? 1.5 : 0), i ? 17.5 : 18, tw, 'center', i < 2 ? '#7a1010' : '#3a1a05')); } }
    else { text(head, k.x, k.y, 31); } }
  if (!locked && !G.auto && !G.hot && !REPLAY && !G.stop) for (let i = 0; i < REELS; i++) region(L.bx + i * (L.cw || c), L.by - c * 1.3, (L.cw || c), c * ROWS + c * 1.3, () => { setPick(i); });
  
  const spinning = G.busy && G.spinning.some(Boolean), pulse = spinning ? 1 + 0.05 * Math.sin(performance.now() / 110) : 1;
  const doSpin = () => { press('spin'); if (G.busy) { if (J.disabledSlamstop) return; const sk = skipNow(); if (sk && !spinning) { sk(); return; } if (G.spinning.some(Boolean) && TAPS_ON) for (let r = 0; r < COLS; r++) if (G.spinning[r]) G.taps.push({ reel: r, t: performance.now() / 1000 - G.spinT }); return; } if (!lucky()) { G.nudge = performance.now() / 1000; return; } playRound(); };
  const minus = () => { press('minus'); if (held()) return; G.note = null; G.betI = Math.max(0, G.betI - 1); press('minus'); }, plus = () => { if (held()) return; G.betI = Math.min(BETS.length - 1, G.betI + 1); press('plus'); };
  const plate = (x, y, w, h) => { ctx.fillStyle = '#22183a'; rrect(x, y, w, h, h * 0.2); ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#e8dfc8'; ctx.stroke(); };
  const turboF = () => { G.turbo = !G.turbo; keep('lr_turbo', G.turbo ? '1' : '0'); press('turbo'); }, autoF = () => { press('auto'); if (G.wait || lent()) return; if (G.auto) { G.auto = false; return; } if (!lucky()) { G.nudge = performance.now() / 1000; return; } G.note = null; G.autoP = { n: 25 }; };
  const infoF = () => { G.info = !G.info; };
  if (port) {
    const pb = L.scr;                                                                          
    if (!pb) { ctx.drawImage(IMG.counter, 0, 641, 430, 430 * 1622 / 2434); }
    const small = Math.max(13.4, 10.45 / S), off = held(), bv = 10.2 / S > 14 ? 19 : 21.5, wt = G.wait ? '' : money(winShown());
    nine(IMG.field, 46, 22, 694, 386, 44, 13); { const lit = tickOf('win', wt, 0.7) * (winShown() > 0 ? 1 : 0); if (lit > 0) { ctx.save(); ctx.beginPath(); ctx.rect(29, 701, 372, 30); ctx.clip(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.5 * lit; glow(ctx, [0, 'rgba(255,200,80,0.9)', 1, 'rgba(255,160,40,0)'], 215, 718, 200, 36); ctx.restore(); }
      ctx.font = FONT(small * 1.12); const lw = ctx.measureText('WIN').width + 14; ctx.font = FONT(31); const ww = ctx.measureText(wt).width, f9 = ww > 0 ? Math.min(1, (352 - lw) / ww) : 1, x0 = 215 - (lw + ww * f9) / 2, pp = 1 + 0.1 * Math.sin(Math.PI * Math.min(1, (1 - lit) * 2.2)) * (lit > 0 ? 1 : 0); ink('WIN', x0, 717, small * 1.12, 'left', '#ffd25a'); ctx.save(); ctx.translate(x0 + lw + ww * f9 / 2, 716.5); ctx.scale(pp, pp); ink(wt, 0, 0, 31 * f9, 'center', '#ffffff'); ctx.restore(); }      
    field9(21, 746, 152, 47, 12, balL(), balV(), small, bv, '#ffffff', 'bal'); nine(IMG.cream, 60, 181, 744, 227, 51, 17); field9(234, 747.5, 120, 44, 11, G.hot && !REPLAY ? 'BET x2' : 'BET', betV(), small, bv, '#ffffff', 'bet');
    if (!REPLAY) { btn9(G.press === 'minus' ? 4 : 3, 206, 769, 19, 'minus', off); region(205 - 31, 729, 62, 62, minus, 'minus'); btn9(G.press === 'plus' ? 6 : 5, 382, 769, 19, 'plus', off); region(383 - 31, 729, 62, 62, plus, 'plus'); }
    if (!REPLAY && !J.disabledTurbo) { btn9(G.turbo ? 8 : 7, 86, 834, 28, 'turbo', false, G.turbo); region(86 - 40, 803, 80, 106, turboF, 'turbo'); name9('TURBO', 86, 888, 92, 28.5, 18); }
    if (!REPLAY && !J.disabledAutoplay) { btn9(G.auto ? 10 : 9, 344, 834, 28, 'auto', lent(), !!G.auto); region(344 - 40, 803, 80, 106, autoF, 'auto'); name9(G.auto ? 'AUTO ' + G.auto : 'AUTO', 344, 888, 92, 28.5, 18); }
    if (!REPLAY) { const br = !G.busy && lucky() ? 1 + 0.012 * Math.sin(performance.now() / 420) : 1; spinBtn(215, 853, 57 * br * (1 + (pulse - 1) * 0.3), spinning); region(215 - 57, 806, 114, 107, doSpin, 'spin'); }
    if (P >= 0) inkFit(plateText(P, nm).replace('LAND ', ''), 214, 648, 16, 156, 'center', '#3a1a05'); else inkFit('PICK YOUR REEL', 214, 648, 16, 156, 'center', '#3a1a05');
  } else {
    const B = L.bar, k = B.w / 2220; if (G.scene && (G.scene.kind === 'juggle' || G.scene.kind === 'horse') && G.floorG && L.bar) { G.floorK = curtain(); const g2 = G.floorG; valance(g2, g2.RH - (g2.RH + under() + OY / S + 2) * (1 - G.floorK) - 8, under() + 8); } ctx.drawImage(IMG.bar, B.x, B.y, B.w, B.h); const X = (v) => B.x + v * k, Y = (v) => B.y + v * k, off = held();
    const F9 = (x0, x1, lab, val, lp, vp, col, key) => field9(X(x0), Y(106), (x1 - x0) * k, 292 * k, (mini ? 34 : 38) * k, lab, val, lp * k, vp * k, col, key), lp = mini ? 88 : 48, vp = mini ? 112 : 82;      
    F9(94, mini ? 494 : 518, balL(), balV(), lp, vp, '#ffffff', 'bal'); F9(mini ? 660 : 668, mini ? 908 : 904, G.hot && !REPLAY ? 'BET x2' : 'BET', betV(), lp, vp, '#ffffff', 'bet'); F9(mini ? 1074 : 1056, mini ? 1436 : 1510, 'WIN', G.wait ? '' : money(winShown()), lp * 1.05, mini ? 146 : 128, '#ffffff', 'win');
    const mr = mini ? 68 : 56, m0 = mini ? 577 : 593, p0 = mini ? 991 : 979, tr = (m) => Math.max(22, mr * k, 0) * 0 + 78 * k; if (!REPLAY) { btn9(G.press === 'minus' ? 4 : 3, X(m0), Y(252), mr * k, 'minus', off); region(X(m0) - tr(), Y(252) - 60, 2 * tr(), 120, minus, 'minus'); btn9(G.press === 'plus' ? 6 : 5, X(p0), Y(252), mr * k, 'plus', off); region(X(p0) - tr(), Y(252) - 60, 2 * tr(), 120, plus, 'plus'); }
    const pt9 = mini ? 262 : 156, pa9 = mini ? 216 : 156, xt = mini ? 1580 : 1628, xa = mini ? 2098 : 2074, ph = mini ? 66 : 54, py = mini ? 320 : 322, by = mini ? 184 : 190, r9 = 68; if (!REPLAY && !J.disabledTurbo) { btn9(G.turbo ? 8 : 7, X(xt), Y(by), r9 * k, 'turbo', false, G.turbo); name9('TURBO', X(xt), Y(py), pt9 * k, ph * k, mini ? 26 : 40 * k); region(X(xt) - 92 * k, Y(by) - 48, 184 * k, 110, turboF, 'turbo'); }
    if (!REPLAY && !J.disabledAutoplay) { btn9(G.auto ? 10 : 9, X(xa), Y(by), r9 * k, 'auto', lent(), !!G.auto); name9(G.auto ? (mini ? '' : 'AUTO ') + G.auto : 'AUTO', X(xa), Y(py), pa9 * k, ph * k, mini ? 26 : 40 * k); region(X(xa) - 92 * k, Y(by) - 48, 184 * k, 110, autoF, 'auto'); }
    if (!REPLAY) { const sr = (mini ? 126 : 128) * k, br = !G.busy && lucky() ? 1 + 0.012 * Math.sin(performance.now() / 420) : 1; spinBtn(X(1851), Y(252), sr * br * (1 + (pulse - 1) * 0.3), spinning); region(X(1851) - 118 * k, Y(252) - sr - 4, 236 * k, sr * 2 + 8, doSpin, 'spin'); }
  }
  const inf = L.info, noI = G.scene && (G.scene.kind === 'tower' || G.scene.kind === 'maxwin'); if (!noI && !REPLAY) drawBtn(11, inf.x, inf.y, inf.r); if (!port && !noI && !REPLAY) { const p9 = mini ? 26 : 17, y9 = inf.y + inf.r + (mini ? 17 : 12); ctx.font = FONT(p9); ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(30,12,8,0.85)'; ctx.lineJoin = 'round'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.strokeText('INFO', inf.x, y9); ink('INFO', inf.x, y9, p9, 'center', '#fff6d8'); } if (!noI && !G.scene && !G.roof && !REPLAY && !G.stop) { const t9 = port ? 31 : inf.r + 8; region(inf.x - t9, inf.y - t9, t9 * 2, t9 * 2, infoF, 'info'); }
  if (!G.scene && !G.roof) drawSound();
  { const o = menuOpener(); if (!REPLAY && !J.disabledBuyFeature && !G.info && !G.autoP && !G.menu && !(!port && (noI || curtain() > 0.02))) { const im = IMG.btnOval; ctx.save(); if (im) ctx.drawImage(im, o.x, o.y, o.w, o.h); if (held()) { ctx.fillStyle = 'rgba(28,14,14,0.72)'; rrect(o.x + o.h * 0.08, o.y + o.h * 0.08, o.w - o.h * 0.16, o.h * 0.84, o.h * 0.42); ctx.fill(); } ink('BONUS', o.x + o.w / 2, o.y + o.h * 0.46, o.h * 0.5, 'center', held() ? '#8a7060' : '#fff1c8'); ctx.restore(); if (!held()) region(o.x - 4, port ? 620 : o.y - 6, o.w + 8, port ? 62 : o.h + 12, () => { G.auto = false; G.menu = { view: 'list' }; }, 'bonus'); } }
  if (G.cause) { const u = performance.now() / 1000 - G.cause.t0, sev = G.cause.cells.length > 0; if (u > (sev ? 1.6 : 2.2)) G.cause = null; else {      
      const c = L.cell, cw = L.cw || c;
      if (sev) {
        const dk = Math.min(1, u / 0.25) * (u > 0.85 ? Math.max(0, 1 - (u - 0.85) / 0.25) : 1); ctx.fillStyle = `rgba(6,3,12,${0.3 * dk})`; ctx.fillRect(L.bx, L.by, cw * COLS, c * ROWS);      
        const bw = L.w * HSW(), bh = IMG.hotSign ? bw * IMG.hotSign.height / IMG.hotSign.width : 0, bcy = (L.scr ? L.h * 0.3 : bh * 0.58) - bh * 0.1 - bh * 0.05;
        G.cause.cells.forEach((ci, q) => { const col = ci % COLS, row = Math.floor(ci / COLS), uu = u - q * 0.08; if (uu < 0) return; const cx2 = L.bx + (col + 0.5) * cw, cy2 = L.by + (row + 0.5) * c, fl = Math.min(1, Math.max(0, (uu - 0.85) / 0.35)), jump = Math.abs(Math.sin(Math.min(uu, 0.8) / 0.8 * Math.PI * 2)) * c * 0.4 * (1 - Math.min(uu, 0.8) / 1.3), tx = L.w / 2 + bw * (-0.36 + 0.115 * q * 1.0 + 0.0), ty = bcy, e = fl * fl * (3 - 2 * fl), sc = (1 + 0.2 * Math.min(1, uu / 0.25)) * (1 - 0.45 * e), px2 = cx2 + (tx - cx2) * e, py2 = cy2 - jump + (ty - (cy2 - jump)) * e, al = fl >= 1 ? 0 : 1;
          const burn = uu < 0.9 ? Math.min(1, uu / 0.1) * (1 - Math.max(0, (uu - 0.75) / 0.15)) : 0, f0 = IMG['flame' + (q % 4)], f1 = IMG['flame' + ((q + 2) % 4)];
          if (burn > 0 && f0) { for (const sd of [-1, 1]) { const im = sd < 0 ? f0 : f1, fh = c * 1.9 * (1 + 0.1 * Math.sin(uu * 20 + q + sd)), fw = fh * im.width / im.height; ctx.save(); ctx.globalAlpha = burn; ctx.drawImage(im, cx2 + sd * c * 0.36 - fw / 2, cy2 - jump + c * 0.45 - fh, fw, fh); ctx.restore(); } }      
          if (al && fl <= 0) { ctx.save(); ctx.translate(px2, py2); ctx.scale(sc, sc); drawSym(5, 0, 0, 0, c * 0.9, 1, 1, 1, 0.9); ctx.restore(); } G.flyDraw = G.flyDraw || []; if (al && fl > 0) G.flyDraw.push([px2, py2, sc, c]); });
      } else if (IMG.scr) { const k2 = L.h / IMG.scr.height, w2 = IMG.scr.width * k2, x2 = (L.w - w2) / 2, sy2 = IMG.scr.height / L.h; for (let q = 0; q < 5; q++) { const f = 0.5 + 0.5 * Math.sin(u * 22 - q * 1.3); if (f < 0.55) continue; ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.9 * f * (u > 0.7 ? Math.max(0, 1 - (u - 0.7) / 0.3) : 1); ctx.beginPath(); ctx.arc(BULBX[q * 2] * L.w / 430, 275, 17, 0, 7); ctx.clip(); ctx.drawImage(IMG.scr, 0, 255 * sy2, IMG.scr.width, 40 * sy2, x2, 255, w2, 40); ctx.restore(); } } } }
}
function panels() {      
  if (G.info) infoPanel();
  if (G.menu) menuUI();
  if (G.autoP) autoPanel();
  if (REPLAY && G.rep) replayPanel(); if (G.stop) stopPanel();
}
function drawSound() { const port = L.kind === 'port'; const q = L.snd, im = IMG.snd; if (im) ctx.drawImage(im, isMuted() ? 200 : 0, 0, 200, 200, q.x - q.r * 1.02, q.y - q.r * 1.02, q.r * 2.04, q.r * 2.04); { const t9 = port ? 31 : q.r + 6; region(q.x - t9, q.y - t9, t9 * 2, t9 * 2, () => { toggleMute(); }, 'sound'); }  }      
function menuOpener() { const inf = L.info; return L.kind === 'port' ? { x: 14, y: 631, w: 90, h: 39 } : L.kind === 'mini' ? { x: 1110 - 66, y: 248, w: 132, h: 53 } : { x: 1110 - 52, y: 254, w: 104, h: 44 }; }
function confirmPage(M, fy) {      
  const sc = M.item === 'BUY_SCORCHING', x = sc ? 250 : 75, cost = bet() * x, low = G.balance + 1e-9 < cost, pt = L.kind === 'port', mini = L.kind === 'mini', now = performance.now() / 1000, u = mini ? 1.5 : 1, v = pt ? 1 : u * 1.22, w = pt ? 398 : 880 * (mini ? 1.4 : 1), sw = pt ? 290 : 380 * (mini ? 1.25 : 1), sh = sw * 631 / 900, h = pt ? sh + 262 : 330 * u, bh = 62 * (pt ? 1 : u * 0.95), bw = Math.min(bh * 2.62, pt ? 168 : 1e3);
  const rowY = Math.max(h - bh / 2 - 22 + 10, Math.min(L.h - bh / 2 - 30, fy + (pt ? 86 : 76))), y = rowY + bh / 2 + 22 - h, x0 = (L.w - w) / 2, cx = pt ? L.w / 2 : x0 + w - (w - sw - 40) / 2 - 24, room = pt ? w - 56 : w - sw - 90, tw = Math.min(bw, room / 2 - 8);
  ctx.fillStyle = 'rgba(14,8,30,0.86)'; ctx.fillRect(-600, -600, L.w + 1200, L.h + 1200); velvetRect(x0, y, w, h, 26); ctx.save(); ctx.translate(pt ? cx : x0 + sw / 2 + 30, pt ? y + sh / 2 + 8 : y + h / 2 - sh * 0.04); if (IMG.hotSign) drawHotSign(now, now, sw, sh); else inkFit(sc ? 'SCORCHING' : 'HOT SEVENS', 0, 0, sw * 0.17, sw * 0.94, 'center', '#ffd25a'); ctx.restore();
  const ln = low ? [['NOT ENOUGH BALANCE', 28, '#ffd25a'], ['THIS COSTS ' + money(cost) + '.', 24, '#ffffff'], ['YOU HAVE ' + money(G.balance) + '.', 24, '#ffffff'], ['NOTHING WAS TAKEN.', 18, '#fff1c8']] : [['PLAY ONE ROUND', 26, '#fff1c8'], ['FOR ' + money(cost) + '?', 40, '#ffd25a'], [x + 'x YOUR BET. ' + (sc ? 'THREE SEVENS' : 'ONE SEVEN') + ' LOCKED TO START.', 17, '#fff1c8'], ['PLAYS ON REEL 3.' + (lucky() && G.pick !== 2 ? ' THEN BACK TO YOUR REEL ' + (G.pick + 1) + '.' : ''), 17, '#fff1c8']];
  let ty = pt ? y + sh + 32 : y + 44 * u; for (const [t, p, c] of ln) { inkFit(t, cx, ty, p * v, room, 'center', c); ty += (p * 0.5 + (p > 30 ? 25 : 24)) * v; }
  const back = () => { M.view = 'list'; }; if (low) ovalBtn('BACK', cx, rowY, tw, tw / 2.62, back, 'no'); else { ovalBtn('YES', cx - tw / 2 - 8, rowY, tw, tw / 2.62, () => { G.menu = null; if (!G.busy && !lucky()) setPick(2); playRound(null, M.item); }, 'yes'); ovalBtn('NO', cx + tw / 2 + 8, rowY, tw, tw / 2.62, back, 'no'); }
  region(x0, y, w, h, () => {}, 'board'); region(0, 0, L.w, L.h, back, 'outside');
}
function menuUI() {      
  REGIONS = []; const M = G.menu, R = MENUR, im = IMG.menu; if (G.busy) { G.menu = null; return; } if (!R || !im) { if (!M.asked) { M.asked = true; onceMore(); } else if (!RUN.has('menu') && !G.menuAsk && !(MENUR && IMG.menu)) { G.menu = null; G.note = { lines: [['CONNECTION PROBLEM', 1], ['THE LIST COULD NOT BE LOADED.'], ['PLEASE TRY AGAIN.']] }; return; } dimAll(); const B9 = plateBox(120); velvetRect(B9.x, B9.y, B9.w, B9.h, 26); inkFit('ONE MOMENT', L.w / 2, B9.y + B9.h / 2, 34 * B9.u, B9.w - 60, 'center', '#ffd25a'); region(0, 0, L.w, L.h, () => { G.menu = null; }, 'outside'); return; }        const pt = L.kind === 'port', k = Math.min(L.w * 0.985 / R.size[0], L.h * 0.985 / R.size[1]), ox = (L.w - R.size[0] * k) / 2, oy = (L.h - R.size[1] * k) / 2, X = (v) => ox + v * k, Y = (v) => oy + v * k, mid = (q) => (q[1] + q[3]) / 2;
  if (M.view === 'confirm') { confirmPage(M, Y(mid(R.cards[M.item === 'BUY_SCORCHING' ? 1 : 0]))); return; }
  ctx.fillStyle = 'rgba(14,8,30,0.78)'; ctx.fillRect(-600, -600, L.w + 1200, L.h + 1200); ctx.drawImage(im, ox, oy, R.size[0] * k, R.size[1] * k); const close = () => { G.menu = null; }, T = (t, x, y, px, room, col, al = 'left') => inkFit(t, X(x), Y(y), px * k, room * k, al, col);
  T('BONUS', R.title[0], R.title[1], 92, 560, '#a31515', 'center');
  const mini = L.kind === 'mini', cards = [['HOT SEVENS', money(bet() * 75), 'ONE SEVEN LOCKED', 'BUY', () => { M.view = 'confirm'; M.item = 'BUY_HOT_SEVENS'; }, 'buy_BUY_HOT_SEVENS', 1], ['SCORCHING', money(bet() * 250), 'THREE SEVENS LOCKED', 'BUY', () => { M.view = 'confirm'; M.item = 'BUY_SCORCHING'; }, 'buy_BUY_SCORCHING', 3]];
  cards.forEach(([nm, pr, fact, bt, fn, key, sv], q) => { const c = R.cards[q], y = c[1], h = c[3] - c[1], x = c[0] + 26, sz = 122 * k, ix = c[0] + 428;
    if (mini) { const w9 = sv ? 372 : 350; T(nm, x - 6, y + h * (sv ? 0.3 : 0.2), 58, w9, '#b3200f'); T(brief(pr, w9 * k), x - 6, y + h * (sv ? 0.68 : 0.52), 62, w9, '#2c1a0a'); if (!sv) T('EACH SPIN', x - 6, y + h * 0.83, 57, w9, '#7a1c0c'); } else { T(nm, x, y + h * 0.24, 56, 350, '#b3200f'); T(pr, x, y + h * 0.55, 62, 340, '#2c1a0a'); T(fact, x, y + h * 0.84, 34, 395, '#7a1c0c'); }       
    if (sv === 1) drawSym(LOCK, 0, X(ix), Y(y + h * 0.4), sz, 1, 1, 1, 0.95); else if (sv === 3) for (const g of [-1, 1, 0]) drawSym(LOCK, 0, X(ix + g * 36), Y(y + h * (g ? 0.4 : 0.38)), sz * (g ? 0.66 : 0.84), 1, 1, 1, 0.95); else if (IMG.hotplate && !mini) { const hh = 128 * k, hw = hh * IMG.hotplate.width / IMG.hotplate.height; ctx.drawImage(IMG.hotplate, X(ix) - hw / 2, Y(y + h * 0.4) - hh / 2, hw, hh); }
    const wd9 = mini && !sv, bw = (wd9 ? 318 : 218) * k, bh = (wd9 ? 122 : mini ? 108 : 100) * k; ovalBtn(bt, X(c[2] - 24) - bw / 2, Y(y + h * 0.5), bw, bh, () => { press(key); fn(); }, key, false, bw); });
  { const c = R.switch, x = c[0], y = c[1], w = c[2] - c[0], h = c[3] - c[1], im = IMG.hotset, q = HOTSET[G.hot ? 'on' : 'off'], sw = (mini ? 210 : 232) * k, sh = sw * q[3] / q[2], sx = X(c[2]) - sw, sy = Y(y + h * (mini ? 0.42 : 0.4)) - sh / 2; if (mini) { T('HOT PLATE', x, y + h * 0.17, 60, 500, '#ffd25a'); T('2x THE BET', x, y + h * 0.5, 57, 500, '#ffffff'); T('BONUS 1 IN 22', x, y + h * 0.83, 57, 500, '#ffffff'); } else { T('HOT PLATE', x, y + h * 0.14, 58, 470, '#ffd25a'); T('2x THE BET: ' + money(bet() * 2) + ' A SPIN', x, y + h * 0.42, 38, 490, '#ffffff'); T('BONUS 1 IN 22 SPINS', x, y + h * 0.65, 38, 490, '#ffffff'); T('ORDINARY SPINS. ON UNTIL TURNED OFF OR RELOADED.', x, y + h * 0.9, 28, w, '#fff1c8'); }
    if (im) ctx.drawImage(im, q[0], q[1], q[2], q[3], sx, sy, sw, sh); else ovalBtn(G.hot ? 'ON' : 'OFF', sx + sw / 2, sy + sh / 2, sw, sh, () => {}, 'hot0'); T(G.hot ? 'ON' : 'OFF', c[2] - (sw / k) / 2, y + h * (mini ? 0.86 : 0.67), mini ? 57 : 38, 200, G.hot ? '#ffd25a' : '#ffffff', 'center');
    region(X(x), Y(y), w * k, h * k, () => { press('hot'); G.hot = !G.hot; if (G.hot && G.pick !== 2) setPick(2); close(); }, 'hot'); }
  T(mini ? 'RTP 96.50%   MAX 25,000x' : 'RTP 96.50%     MAX WIN 25,000x', (R.strip[0] + R.strip[2]) / 2, mid(R.strip) + 2, mini ? 57 : 42, 720, '#ffd25a', 'center'); T('BACK', (R.back[0] + R.back[2]) / 2, mid(R.back) + 2, 60, 300, '#3a2410', 'center'); const bh9 = Math.max((R.back[3] - R.back[1]) * k, pt ? 62 : 0); region(X(R.back[0]), Y(mid(R.back)) - bh9 / 2, (R.back[2] - R.back[0]) * k, bh9, close, 'back');
  region(ox, oy, R.size[0] * k, R.size[1] * k, () => {}, 'board'); region(0, 0, L.w, L.h, close, 'outside');
}

const ovalBtn = (label, cx, cy, w, h, fn, key, dark, tw) => { const im = IMG.btnOval; if (im) ctx.drawImage(im, cx - w / 2, cy - h / 2, w, h); if (dark) { ctx.fillStyle = 'rgba(28,14,14,0.62)'; rrect(cx - w * 0.46, cy - h * 0.42, w * 0.92, h * 0.84, h * 0.42); ctx.fill(); } inkFit(label, cx, cy - h * 0.03, Math.max(h * 0.46, L.kind === 'mini' ? 26 : 0), w * (L.kind === 'mini' ? 0.8 : 0.78), 'center', '#fff1c8'); { const m9 = L.kind === 'port' ? 62 : 0, rw = tw || Math.max(m9, w), rh = Math.max(m9, h + 8); region(cx - rw / 2, cy - rh / 2, rw, rh, fn, key); } };
function panelBox() { const pt = L.kind === 'port', x = L.w * (pt ? 0.075 : 0.13), y = L.h * (pt ? 0.06 : 0.05); return { x, y, w: L.w - 2 * x, h: L.h - 2 * y, foot: pt ? 74 : L.kind === 'mini' ? 128 : 88 }; }
function chapters() {
  const lines = ['HOW TO PLAY', 'MODE | COST | RTP | MAX WIN', 'LUCKY REEL SPIN | 1x | 96.50% | 25,000x', 'HOT PLATE | 2x | 96.50% | 25,000x', 'HOT SEVENS | 75x | 96.50% | 25,000x', 'SCORCHING | 250x | 96.50% | 25,000x', 'Tap a reel to pick your lucky reel, then SPIN.', 'Runs of 3 or more of the same piece pay: fruit, BAR and, in the base game, sevens. In the bonus, sevens lock and pay nothing.', 'Lines run across and down. A piece where two lines cross counts in both.', 'Pieces that paid break, new ones fall, and each new wave pays at the next step on the sign.', 'Sevens land only on your lucky reel. 3 sevens or 5 chain waves open HOT SEVENS.', 'WAVE STEPS: ' + BASE_LADDER.map((v) => 'x' + v).join(', ') + '. LATER WAVES STAY AT x' + BASE_LADDER[BASE_LADDER.length - 1] + '.', 'EVERY SEVEN THAT LOCKS ADDS 2.', 'THE WAVE KEEPS CLIMBING THROUGH ALL FIVE BONUS DROPS.', 'Maximum win 25,000x. A round ends when it reaches it.', 'Three styles on five reels: STEADY (1 and 5), BALANCED (2 and 4), BOLD (3).', 'Every reel returns 96.50%.'];
  const PL = ['PAY TABLE', 'ONE TABLE FOR EVERY MODE AND EVERY ROUND.', 'IN A ROW | 3 | 4 | 5+', 'PAYS (x BET) | 0.1 | 0.4 | 1.5', 'TIMES THE MULTIPLIER ON THE SIGN.', 'All pieces pay the same: cherry, lemon, plum, orange, BAR and, in the base game, seven.', 'EXAMPLE: THREE IN A ROW WITH THE SIGN AT x9 PAYS 0.9x THE BET.', 'NO OTHER SCALE, NO ROUNDING.'];
  const row = (a, b, o) => a + ' | ' + b + ' | 1 IN ' + o[0] + ' | 1 IN ' + num(o[1]), OD = ['REEL ODDS', 'REEL | STYLE | BONUS | 100X OR MORE', ...ODDS.REELS.map((o, q) => row('REEL ' + (q + 1), PROFILE[q], o)), row('HOT PLATE', 'REEL 3', ODDS.HOT_PLATE), 'Averages over very many spins. Every spin is independent. Every reel returns 96.50%.', '100X OR MORE means a win of 100 times your bet and above. With HOT PLATE it also counts your bet, not the 2x price.', 'Both figures count the whole round, all waves and the bonus included.'];
  const MD = ['THE MODES', 'LUCKY REEL SPIN costs 1x the bet: one round on the reel you picked.', 'HOT PLATE costs 2x the bet for each round. It plays on reel 3 only, and the bonus comes more often. It stays on until you turn it off or reload the game.', 'HOT SEVENS costs 75x the bet: one round on reel 3 that opens the bonus at once, with one seven locked to start.', 'SCORCHING costs 250x the bet: the same bonus, with three sevens locked to start.', 'THE BONUS has five drops. Sevens lock and stay to the end. Each one adds 2 to the multiplier, and the wave steps go on climbing from drop to drop.', 'Wave steps in the bonus: ' + BONUS_LADDER.map((v) => 'x' + v).join(', ') + '. Later waves stay at x' + BONUS_LADDER[BONUS_LADDER.length - 1] + '. They are multiplied by the sevens.', 'A bonus opened by 3 sevens starts with them locked. A bonus opened by five waves usually starts with no sevens locked.', 'The bonus cannot open again while it runs.', 'HOT SEVENS and SCORCHING ask you to confirm before they start.'];
  const CT = ['THE CONTROLS', 'REELS: tap one to make it your lucky reel.', 'SPIN plays one round. The space bar does the same.', 'STOP, or a tap on a spinning reel, stops it sooner. Only the timing changes, never the result.', 'MINUS and PLUS lower and raise the bet.', 'TURBO makes the rounds faster.', 'AUTO plays 10, 25, 50 or 100 rounds after you press START. Press AUTO again to stop. It also stops when the balance is too low.', 'BONUS opens the list with HOT SEVENS, SCORCHING and HOT PLATE.', 'The big button says SKIP while a show can be skipped. The win stays the same.', 'The loudspeaker turns all sound off and on. The M key does the same.', 'The i button opens these rules.'];
  const GK = ['GOOD TO KNOW', 'Malfunction voids all wins and plays.', 'A consistent internet connection is required.', 'In the event of a disconnection, reload the game to finish any uncompleted rounds.', 'The expected return is calculated over many plays.', 'The game display is not representative of any physical device and is for illustrative purposes only.', 'Winnings are settled according to the amount received from the Remote Game Server and not from events within the web browser.', 'TM and \u00a9 2026 Engine.'];      
  return [{ l: lines }, { l: PL, big: 1.2 }, { l: OD, odds: true }, { l: MD }, { l: CT }, { l: GK }];
}
const infoWrap = (t, px, W) => { ctx.font = FONT(px); const out = []; let cur = ''; for (const wd of say(t).split(' ')) { const n = cur ? cur + ' ' + wd : wd; if (ctx.measureText(n).width > W && cur) { out.push(cur); cur = wd; } else cur = n; } out.push(cur); return out; };
const infoTall = (bl, px, W) => { let tot = px * 2.1; for (const b of bl) tot += b.t ? infoWrap(b.t, px, W).length * px * 1.17 + px * 0.42 : b.rows.length * px * 1.5; return tot; };
function infoPages() {
  const B = panelBox(), key = L.kind + say('BET'); if (G.pagesOf && G.pagesOf.key === key) return G.pagesOf.list; const W = B.w * 0.88, H = B.h - B.foot - B.h * 0.035, list = [], [top, least] = L.kind === 'port' ? [19, 15] : L.kind === 'mini' ? [38, 32] : [28, 22];
  for (const c of chapters()) {
    const blocks = []; for (const s of c.l.slice(1)) { const q = s.split('|').map((v) => v.trim()), p = blocks[blocks.length - 1]; if (q.length > 1) { if (p && p.rows) p.rows.push(q); else blocks.push({ rows: [q] }); } else blocks.push({ t: s }); }      
    const parts = [[]]; for (const b of blocks) { const cur = parts[parts.length - 1]; if (cur.length && infoTall([...cur, b], least, W) > H) parts.push([b]); else cur.push(b); }
    parts.forEach((bl, i) => { let px = top * (c.big || 1); while (px > least * 0.8 && infoTall(bl, px, W) > H) px *= 0.97; list.push({ title: c.l[0], of: parts.length > 1 ? (i + 1) + '/' + parts.length : '', bl, px, odds: c.odds }); });
  }
  G.pagesOf = { key, list }; return list;
}
function infoPanel() {
  REGIONS = []; const B = panelBox(), { x, y, w, h } = B, pages = infoPages(), at = Math.max(0, Math.min(pages.length - 1, (G.info === true ? 1 : G.info) - 1)), P = pages[at], W = w * 0.88, x0 = x + (w - W) / 2, px = P.px;
  ctx.fillStyle = 'rgba(20,10,40,0.7)'; ctx.fillRect(-600, -600, L.w + 1200, L.h + 1200); velvetRect(x - 16, y - 16, w + 32, h + 32, 26); ctx.fillStyle = '#fbefc9'; rrect(x + 4, y + 4, w - 8, h - 8, 12); ctx.fill();
  let yy = y + h * 0.035 + (h - B.foot - h * 0.035 - infoTall(P.bl, px, W)) / 2 + px * 0.9; ink(P.title + (P.of ? '  ' + P.of : ''), x + w / 2, yy, px * 1.6, 'center', '#7a1010'); yy += px * 1.7;
  for (const b of P.bl) {
    if (b.t) { yy += px * 0.21; for (const l of infoWrap(b.t, px, W)) { ink(l, x + w / 2, yy, px, 'center', '#3a2410'); yy += px * 1.17; } yy += px * 0.21; continue; }
    const n = b.rows[0].length, f = P.odds ? 0.25 : n === 4 ? 0.37 : 0.4, cw = W * (1 - f) / (n - 1); let pT = px; for (const r of b.rows) r.forEach((v, k) => { ctx.font = FONT(px); pT = Math.min(pT, px * ((k ? cw : W * f) - 8) / ctx.measureText(say(v)).width); });      
    b.rows.forEach((r, i) => { if (!i) { ctx.fillStyle = '#7a1010'; ctx.fillRect(x0 - 4, yy - px * 0.72, W + 8, px * 1.44); } r.forEach((v, k) => ink(v, k ? x0 + W * f + cw * (k - 0.5) : x0 + 4, yy, pT, k ? 'center' : 'left', i ? '#7a1010' : '#ffe9b0')); yy += px * 1.5; });
  }
  const fy = y + h - B.foot / 2 - 4, bh = B.foot * 0.72, bw = bh * 2.62, next = () => { G.info = at + 1 < pages.length ? at + 2 : false; }, back = () => { G.info = Math.max(1, at); };
  ovalBtn('CLOSE', x + bw / 2 + 14, fy, bw, bh, () => { G.info = false; }, 'close', true); ink((at + 1) + ' / ' + pages.length, x + w / 2, fy, bh * 0.4, 'center', '#7a4a1c'); if (at + 1 < pages.length) ovalBtn('NEXT', x + w - bw / 2 - 14, fy, bw, bh, next, 'next'); else ovalBtn('BACK', x + w - bw / 2 - 14, fy, bw, bh, back, 'prev', true);
  region(0, 0, L.w, L.h, next, 'page');      
}

function autoPanel() {
  if (lent()) { G.autoP = null; return; }
  REGIONS = []; const M = G.autoP, pt = L.kind === 'port', mini = L.kind === 'mini', w = pt ? 386 : mini ? 900 : 620, h = pt ? 330 : mini ? 600 : 410, x = (L.w - w) / 2, y = (L.h - h) / 2 - (pt ? 30 : 0), u = h / 330, one = M.price = order().price, cx = L.w / 2, cr = w - 56;
  ctx.fillStyle = 'rgba(20,10,40,0.7)'; ctx.fillRect(-600, -600, L.w + 1200, L.h + 1200); velvetRect(x, y, w, h, 26);
  ink('AUTO', cx, y + 42 * u, 32 * u, 'center', '#ffd25a');
  [10, 25, 50, 100].forEach((n, i) => { const cw = cr / 4, ch = Math.min(cw * 0.42, 50 * u); ovalBtn(String(n), cx - cr / 2 + cw * (i + 0.5), y + 98 * u, ch * 2.3, ch, () => { M.n = n; }, 'auto' + n, M.n !== n, cw - 12); });
  inkFit(M.n + ' ROUNDS, ' + money(one) + ' EACH', cx, y + 152 * u, 22 * u, cr, 'center', '#fff1c8'); inkFit(money(one * M.n) + ' AT MOST', cx, y + 184 * u, 24 * u, cr, 'center', '#ffd25a'); inkFit('PRESS AUTO TO STOP AT ANY TIME.', cx, y + 214 * u, 15 * u, cr, 'center', '#fff1c8');
  const bh = 56 * u, bw = Math.min(bh * 2.62, cr / 2 - 6); ovalBtn('START', cx - bw / 2 - 8, y + 272 * u, bw, bh, () => { G.autoP = null; if (lent()) return; G.autoPrice = M.price; G.auto = M.n + (G.busy ? 1 : 0); autoNext(); }, 'autostart'); ovalBtn('CANCEL', cx + bw / 2 + 8, y + 272 * u, bw, bh, () => { G.autoP = null; }, 'autocancel', true);      
  region(x, y, w, h, () => {}, 'autoplate'); region(0, 0, L.w, L.h, () => { G.autoP = null; }, 'autooutside');
}
function ambSprite(n, cx, cy, w, rot = 0, al = 1) { const im = IMG.amb, g = AMB[n]; if (!im || !g) return; const h = w * g.h / g.w; ctx.save(); ctx.globalAlpha = al; ctx.translate(cx, cy); if (rot) ctx.rotate(rot); ctx.drawImage(im, g.ax, g.ay, g.w, g.h, -w / 2, -h / 2, w, h); ctx.restore(); }
const BULBX = [38, 174, 256, 339, 425, 512, 594, 678, 813].map((v) => v * 0.5092 - 1.9);
function drawFair(t) {                                                                      
  const a = 1, cx = 77, cy = 141.5, R = 60, W = IMG.fwheel, C = IMG.fcabin; if (!W || !C) return;
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, L.w, 197); ctx.clip(); ctx.globalAlpha = a;
  G.wheelV = (G.wheelV || 0) + (((G.climb || 0) >= 5 ? 1.5 : 0) - (G.wheelV || 0)) * (1 - Math.pow(0.97, FDT * 60)); G.wheelA = (G.wheelA || 0) + G.wheelV * FDT; const ang = t * 0.16 + G.wheelA; const nk9 = G.nightK > 0.98 ? 1 : G.nightK < 0.02 ? 0 : G.nightK, wheel9 = () => { ctx.save(); ctx.translate(cx, cy); ctx.rotate(ang); ctx.drawImage(W, -R, -R * W.height / W.width, R * 2, R * 2 * W.height / W.width); ctx.restore();   const cwid = 15, chh = cwid * C.height / C.width; for (let i = 0; i < 12; i++) { const th = ang + i * Math.PI / 6, x = cx + Math.sin(th) * R * 0.95, y = cy - Math.cos(th) * R * 0.95; ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(t * 1.3 + i) * 0.05); ctx.drawImage(C, -cwid / 2, -2, cwid, chh); ctx.restore(); } }; if (nk9 < 1) wheel9(); if (nk9 > 0) { ctx.save(); ctx.globalAlpha *= nk9; ctx.dim = 0.5; wheel9(); ctx.restore(); }
  ctx.restore();
  { const ph2 = Math.floor(t * 8); ctx.save(); ctx.beginPath(); ctx.rect(0, 0, L.w, 197); ctx.clip(); ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 36; i++) { const th = ang * 0 + i * Math.PI / 18, on = (i + ph2) % 3 === 0; ctx.globalAlpha = (0.12 + G.nightK * (on ? 0.9 : 0.25)) * (on ? 1 : 0.8); ctx.fillStyle = '#ffd98a'; ctx.beginPath(); ctx.arc(cx + Math.sin(th) * R * 0.99, cy - Math.cos(th) * R * 0.99, on ? 2.6 : 1.6, 0, 7); ctx.fill(); } ctx.restore(); }
  if (G.moment && G.moment.col >= 0) { const tm = performance.now() / 1000 - G.moment.t0; if (tm < 0.7) { const u = tm / 0.7, x = gx(G.moment.col); ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.9 * (1 - u) * (0.6 + 0.4 * Math.sin(u * 30)); glow(ctx, [0, '#fff0b0', 0.4, 'rgba(255,200,70,0.6)', 1, 'rgba(255,170,40,0)'], x, 275, 26); ctx.restore(); } }   
  const ph = Math.floor(t * 6); ctx.save(); ctx.globalCompositeOperation = 'lighter'; BULBX.forEach((x, i) => { const on = (i + ph) % 3 === 0; ctx.globalAlpha = (on ? 0.85 : 0.18) * (1 - G.nightK * 0.3); ctx.fillStyle = '#ffd98a'; ctx.beginPath(); ctx.arc(x, 275, on ? 7 : 4, 0, 7); ctx.fill(); }); ctx.restore();
}
function drawAmbient(t) {
  if (L.scr) drawFair(t);                                                                   
  const a = 1 - G.nightK * 0.85, W = L.w, band = L.kind === 'port' ? 92 : L.h * 0.22;
  const cl = (n, y, w, sp, off) => { const span = W + w * 2, x = ((t * sp + off) % span) - w; ambSprite(n, x, y, w, 0, 0.96 * a); };
  if (!L.scr) { cl('cloud2', band * 0.5, 120, 3.2, 40); cl('cloud1', band * 0.26, 90, 5.5, 210); cl('cloud1', band * 0.78, 70, 4.2, 330); }
  { const lim = L.scr ? 290 : W + 60, span = lim + 70, x = ((t * 8 + 90) % span) - 40, y = band * 0.5 + Math.sin(t * 0.8) * 5, f = L.scr ? Math.max(0, Math.min(1, (x + 40) / 40, (lim - x) / 40)) : 1; if (f > 0) ambSprite('balloon', x, y, 40, Math.sin(t * 0.6) * 0.06, a * f); }   
  if (!L.scr) ambSprite('kite', W * 0.075, band * 0.55 + Math.sin(t * 1.1) * 5, 30, Math.sin(t * 1.3) * 0.16 - 0.1, a);
  const cyc = 14, u = (t % cyc) / cyc; if (u < 0.4) { const p = u / 0.4, x = -30 + p * (W + 60), y = band * 0.34 + Math.sin(p * 9) * 6 - p * 8, f = Math.floor(t * 12) % 8; ambSprite('sw' + f, x, y, 34, Math.sin(p * 9) * 0.05, a); }
}
function finUpdate() {                                                                     
  G.fnow = performance.now() / 1000; const f = G.fin; if (!f) return; const u = G.fnow - f.t0 - (f.base ? 0.5 : 0); if (u < 0) return;
  const cnt = f.base ? Math.min(1, Math.max(0, (u - 0.6) / 1.9)) : 1, v = f.to * (1 - Math.pow(1 - cnt, 3)); G.finShown = fine(v);
}
function tagSpot(x, y, words, size) {      
  const c = L.cell, bw = (L.cw || c) * COLS; ctx.font = FONT(size); const w = Math.max(...words.map((t) => ctx.measureText(say(t)).width)) + size * 0.7, h = size * 1.3, x9 = Math.max(L.bx + w / 2 + 2, Math.min(L.bx + bw - w / 2 - 2, x)), y0 = L.by + h * 0.6, y1 = L.by + c * ROWS - h * 0.55, live = G.pops.filter((q) => q.t < 1.5), yAt = (q) => q.y - Math.min(q.t, 1.1) * c * 0.5, free = (v) => !live.some((q) => Math.abs(q.x - x9) < (w + (q.w || c * 2)) / 2 + 3 && v < q.y + (q.h || h) / 2 + h / 2 + 3 && v > yAt(q) - (q.h || h) / 2 - h / 2 - c * 0.5);
  for (let k = 0; k < 16; k++) { const v = y + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * h * 0.6; if (v >= y0 && v <= y1 && free(v)) return { x: x9, y: v, w, h }; } return null;
}
function drawCause() {      
  const now = performance.now() / 1000, c = L.cell, bw = (L.cw || c) * COLS, cx = L.bx + bw / 2;
  if (G.cause && !G.buy) { const u = now - G.cause.t0, a = Math.min(1, u / 0.15), px = L.kind === 'mini' ? 36 : L.kind === 'port' ? 24 : 28, h = px * 2.0, y = L.by + c * 4.45; ctx.save(); ctx.globalAlpha = a; velvetRect(cx - bw * 0.49, y - h / 2, bw * 0.98, h, 20); inkFit((G.cause.cells.length ? '3 SEVENS' : '5 WAVES') + ' OPEN THE BONUS', cx, y, px, bw * 0.84, 'center', '#ffd25a'); ctx.restore(); }
  if (G.spark && G.bulbAt) { const u = Math.min(1, (now - G.spark.t0) / 0.6), [x0, y0] = G.bulbAt, x1 = L.w / 2, y1 = L.scr ? L.h * 0.3 : L.h * 0.2, mx = (x0 + x1) / 2 + (x1 - x0) * 0.1, my = Math.min(y0, y1) + Math.abs(y1 - y0) * 0.9 + c * 0.6; ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (let q = 0; q < 16; q++) { const v = Math.max(0, u - q * 0.022), z = v * v * (3 - 2 * v), x = (1 - z) * (1 - z) * x0 + 2 * z * (1 - z) * mx + z * z * x1, y = (1 - z) * (1 - z) * y0 + 2 * z * (1 - z) * my + z * z * y1, r = c * (q ? 0.34 : 0.62) * (1 - q / 18); glow(ctx, [0, q ? 'rgba(255,214,110,0.8)' : '#fffbe6', 0.35, 'rgba(255,176,60,0.6)', 1, 'rgba(255,140,30,0)'], x, y, r); } ctx.restore(); }
}
const crownPic = (x, y, w) => { const im = IMG.garR; if (!im) return; const h = w * 97 / 168; ctx.drawImage(im, 466, 0, 168, 97, x - w / 2, y - h / 2, w, h); };      

const crownAt = (q) => { const c = L.cell, w = c * 0.8, h = w * 97 / 168; return { x: gx(q), y: L.by - h / 2, w, h }; };
function drawCrown() {
  const fs = G.flySeven, q = fs ? (fs.carry ? null : fs.atFrom !== null && fs.atFrom !== undefined ? fs.atFrom : fs.atTo) : G.pick; if (q === null || q === undefined) return;
  const K = crownAt(q), set = fs && fs.atTo === q ? -2.5 * Math.exp(-fs.since * 30) : 0; crownPic(K.x, K.y + set, K.w);
}
function drawFirstPick() {      
  const now = performance.now() / 1000, u = now - (G.pickT || -9); if (REPLAY || G.stop || G.busy || G.note || G.scene || G.fin || panelOpen() || !lucky() || u > 2.5) return; const c = L.cell, bw = (L.cw || c) * COLS, mini = L.kind === 'mini', px = mini ? 38 : L.kind === 'port' ? 26 : 28, w = mini ? 440 : Math.min(L.w - 24, bw), h = px * 4.4, cx = L.bx + bw / 2, cy = L.by + c * 3.4, o = oddsNow();
  ctx.save(); ctx.globalAlpha = Math.min(1, u / 0.15, (2.5 - u) / 0.25); velvetRect(cx - w / 2, cy - h / 2, w, h, 22); inkFit(G.hot ? 'HOT PLATE: REEL 3' : 'REEL ' + (G.pick + 1) + ': ' + PROFILE[G.pick], cx, cy - px * 1.05, px * 1.1, w - 50, 'center', '#ffd25a'); inkFit(o[0], cx, cy + px * 0.1, px * 0.92, w - 50, 'center', '#ffffff'); inkFit(o[1], cx, cy + px * 1.12, px * 0.74, w - 50, 'center', '#fff1c8'); ctx.restore();
}
function drawNote() {      
  const n = G.note; if (!n || panelOpen() || G.stop) return; const c = L.cell, bw = (L.cw || c) * COLS, w = Math.min(L.w - 24, bw * 1.02), cx = L.bx + bw / 2, px0 = L.kind === 'mini' ? 34 : L.kind === 'port' ? 19 : 22, room = w - 64; let px = px0; const ls = []; ctx.font = FONT(px);
  for (const [t9, big] of n.lines) { ctx.font = FONT(big ? px * 1.25 : px); let cur = ''; for (const wd of say(t9).split(' ')) { const q = cur ? cur + ' ' + wd : wd; if (cur && ctx.measureText(q).width > room) { ls.push([cur, big]); cur = wd; } else cur = q; } ls.push([cur, big]); }
  const h = ls.length * px * 1.45 + 70, y = L.by + c * ROWS / 2 - h / 2; ctx.fillStyle = 'rgba(8,4,20,0.45)'; ctx.fillRect(L.bx, L.by, bw, c * ROWS); velvetRect(cx - w / 2, y, w, h, 24); ls.forEach(([l, big], q) => ink(l, cx, y + 35 + (q + 0.5) * px * 1.45, big ? px * 1.25 : px, 'center', big ? '#ffd25a' : '#fff1c8')); REGIONS.unshift({ x: L.bx, y: L.by, w: bw, h: c * ROWS, key: 'note', fn: putAway });
}
const putAway = () => { const n = G.note; if (!n) return; if (n.tap) n.tap(); G.note = null; G.fatal = null; };
const balL = () => (REPLAY ? (L.kind === 'mini' ? 'TOTAL' : 'TOTAL BET COST') : 'BALANCE'), balV = () => (REPLAY ? (RP ? money(RP.amount * RP.costMultiplier) : '') : G.stop || G.wait ? '' : money(G.balance)), betV = () => (G.stop || G.wait || (REPLAY && !RP) ? '' : REPLAY ? money(RP.amount) : money(bet() * (G.hot ? 2 : 1)));
const STOPS = [[/^(ERR_IS|ERR_ATE|HTTP_401)$/, 'SESSION ENDED', 'Your session has ended. Please close the game and open it again.'], [/^NO_SESSION$/, 'CANNOT CONNECT', 'No session was given. Please open the game again from the casino.'], [/^ERR_LOC$/, 'NOT AVAILABLE', 'This game is not available where you are.'], [/^ERR_MAINTENANCE$/, 'BACK SOON', 'The game is being serviced. Please try again later.'], [/^NO_REPLAY$/, 'REPLAY NOT FOUND', 'This round could not be loaded. Please check the link or try again.'], [/./, 'CANNOT CONNECT', 'The game cannot reach the server. Please check your connection and reload.']];
const stopWith = (why) => { const h = STOPS.find((q) => q[0].test(why || 'X')); G.stop = { t: h[1], s: h[2] }; G.auto = false; G.note = null; G.info = false; G.menu = null; G.autoP = null; };
function plateBox(h0) { const pt = L.kind === 'port', mini = L.kind === 'mini', w = pt ? 392 : mini ? 940 : 640, h = h0 * (pt ? 1 : mini ? 1.6 : 1.18); return { x: (L.w - w) / 2, y: (L.h - h) / 2 - (pt ? 30 : 0), w, h, u: h / h0 }; }
function dimAll() { REGIONS = []; ctx.fillStyle = 'rgba(20,10,40,0.7)'; ctx.fillRect(-600, -600, L.w + 1200, L.h + 1200); }
function stopPanel() {      
  dimAll(); const B = plateBox(230), { x, y, w, h, u } = B; velvetRect(x, y, w, h, 26); inkFit(G.stop.t, L.w / 2, y + 62 * u, 34 * u, w - 60, 'center', '#ffd25a'); const ls = infoWrap(G.stop.s.toUpperCase(), 17 * u, w - 70); ls.forEach((l, i) => ink(l, L.w / 2, y + (122 + (i - (ls.length - 1) / 2) * 24 + 12) * u, 17 * u, 'center', '#fff1c8')); region(0, 0, L.w, L.h, () => {}, 'stop'); REGIONS.pop(); REGIONS.push({ x: 0, y: 0, w: L.w, h: L.h, fn: () => {}, key: 'stop' });
}
const MODENAME = (m) => (m === 'HOT_PLATE' ? 'HOT PLATE' : m === 'BUY_HOT_SEVENS' ? 'HOT SEVENS' : m === 'BUY_SCORCHING' ? 'SCORCHING' : 'LUCKY REEL ' + m.slice(-1));
let RP = null;
function replayPanel() {      
  dimAll(); const B = plateBox(430), { x, y, w, h, u } = B, cx = L.w / 2; velvetRect(x, y, w, h, 26); ink('BET REPLAY', cx, y + 44 * u, 30 * u, 'center', '#ffd25a');
  const rows = [['MODE', MODENAME(RP.round.mode)], ['BASE BET', RP.amountGiven ? money(RP.amount) : money(RP.amount)], ['COST MULTIPLIER', num(RP.costMultiplier) + 'x'], ['TOTAL BET COST', money(RP.amount * RP.costMultiplier)], ['PAYOUT MULTIPLIER', num(RP.round.x) + 'x'], ['TOTAL WIN', money(RP.amount * RP.round.x)]];
  rows.forEach(([a, b], i) => { const yy = y + (92 + i * 34) * u; inkFit(a, x + 34 * u, yy, 17 * u, w * 0.5, 'left', '#ffd25a'); inkFit(b, x + w - 34 * u, yy, 20 * u, w * 0.38, 'right', '#fff1c8'); });
  const p13 = (L.kind === 'mini' ? 16.4 : 13) * u; infoWrap('THIS IS A REPLAY OF A PREVIOUS ROUND. NO BETS WILL BE PLACED.', p13, w - 60).forEach((l, i) => ink(l, cx, y + (308 + i * 17) * u, p13, 'center', '#fff1c8'));
  ovalBtn(G.rep === 'end' ? 'PLAY AGAIN' : 'START REPLAY', cx, y + 378 * u, 190 * u, 62 * u, () => { unlock(); G.rep = null; playRound(RP.round); }, 'startReplay'); region(0, 0, L.w, L.h, () => {}, 'rep'); drawSound(); REGIONS.unshift(REGIONS.pop());
}
const NOTES = {
  price: () => ({ lines: [['AUTO STOPPED', 1], ['THE PRICE OF A ROUND HAS CHANGED.']] }),
  first: (b9) => ({ lines: [['YOUR LAST ROUND WAS FINISHED FIRST.', 1], [b9 ? 'NO SECOND BONUS WAS BOUGHT.' : 'NOTHING WAS BOUGHT.']] }),
  limit: () => ({ lines: [['LIMIT REACHED', 1], ['YOUR OWN PLAY LIMIT IS REACHED.'], ['NOTHING WAS TAKEN.']] }),
  asking: () => ({ lines: [['CONNECTION PROBLEM', 1], ['WE COULD NOT CHECK YOUR LAST BET.'], ['THE NEXT SPIN ASKS THE SERVER FIRST.']] }),
  open: () => ({ lines: [['ROUND NOT FINISHED YET', 1], ['YOUR WIN IS SAFE.'], ['THE NEXT SPIN FINISHES IT.']] }),
  nobuy: () => ({ lines: [['NO BONUS STARTED', 1], ['NOTHING WAS TAKEN.'], ['TAP HERE, THEN TRY AGAIN.']] }),
  high: (t) => ({ lines: [['BET TOO HIGH', 1], ['THIS MODE ALLOWS ' + money(t) + ' AT MOST.'], ['LOWER THE BET AND GO ON.']] }),
  failed: () => ({ lines: [['NO ROUND CAME', 1], [RGS_ON ? 'NO BET WAS TAKEN.' : 'YOUR BET WAS NOT TAKEN.'], ['TAP HERE, THEN SPIN AGAIN.']] }),
  low: () => (!RGS_ON && G.balance + 1e-9 < BETS[0] ? { lines: [['PLAY BALANCE USED UP', 1], ['TAP HERE FOR A NEW ONE.']], tap: () => { G.balance = 1000; } } : { lines: [['NOT ENOUGH BALANCE', 1], ['LOWER YOUR BET AND GO ON.']] }),
};
function draw(t, dt) {
  if (Math.abs(DPR - Math.min(DCAP, window.devicePixelRatio || 1)) > 0.001) resize();      
  if (RIG) RIG.quiet(G.busy || !!G.auto);      
  { const q = G.scene; if (q && q.startedWin && (q.skip || performance.now() / 1000 - q.t0 > (q.kind === 'maxwin' ? MW_D : q.kind === 'tower' ? TW_D : q.dur || (q.kind === 'horse' ? 10.4 : 9.4)))) { if (q.skip && q.kind === 'maxwin') { hush(['max_rise', 'max_burst', 'max_ride', 'max_fire', 'max_title', 'max_theme'], 0.15); sfx('max_end', 1, 0.9); } G.winHold = null; G.win = q.to; G.scene = null; } }      
  if (!G.stop && !G.busy && lacking()) { stopWith('PICTURES'); G.stop.pic = true; } else if (G.stop && G.stop.pic && !lacking()) G.stop = null;        if (G.act && panelOpen()) endAct();
  finUpdate();
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0); ctx.clearRect(0, 0, VW, VH); ctx.fillStyle = '#7ab8e8'; ctx.fillRect(0, 0, VW, VH);
  if (G.nightRev === undefined) G.nightRev = 1; if (!G.revHold) G.nightRev = Math.min(1, G.nightRev + dt / 1.7);
  G.nightK += ((G.bonus && !G.nightWait ? 1 : 0) - G.nightK) * Math.min(1, dt * 2.4); if (G.bonus) G.wasBonus = true; else if (G.signK < 0.02) G.wasBonus = false; G.signK += (((G.chain || G.bonus) && !(G.fin && !G.fin.base) && !G.bonusOver ? 1 : 0) - G.signK) * Math.min(1, dt * 5);
  for (const [bg, al] of [[IMG.bg, 1], [IMG.bgNight, G.nightK]]) if (bg && al > 0.004 && !(L.scr && IMG.scr)) { const k = Math.max(VW / bg.width, VH / bg.height) * 1.04, sw = 0, sy = 0;        ctx.save(); const dr = (m) => { ctx.globalAlpha = al * m; ctx.drawImage(bg, (VW - bg.width * k) / 2 + sw, (VH - bg.height * k) / 2 + sy, bg.width * k, bg.height * k); }; dr(1); ctx.globalAlpha = 1; ctx.restore(); }
  const sh = G.shake ? Math.max(0, Math.min(1, 1 - (performance.now() / 1000 - G.shake.t0) / 0.45)) : 0, shx = sh * G.shake?.amp * Math.sin(t * 90) || 0, shy = sh * (G.shake?.amp || 0) * Math.cos(t * 77) || 0;
  G.camK = (G.camK || 0) + (((G.climb || 0) >= 4 && !G.scene && !G.fin && !G.roof ? (G.climb >= 7 ? 1 : 0.55) : 0) - (G.camK || 0)) * Math.min(1, dt * 3); ctx.save(); ctx.translate(OX + shx, OY + shy); ctx.scale(S, S); CAMZ = G.camK > 0.002 ? 1 + 0.075 * G.camK : 1;
  if (L.scr && IMG.scr) { const k = L.h / IMG.scr.height, w = IMG.scr.width * k; const wideScr = (im) => { const x = (L.w - w) / 2; if (OY > 0.5) ctx.drawImage(im, x, -OY / S - 1, w, L.h + 2 * OY / S + 2); const ex = (VW / S - w) / 2 + 1; if (ex <= 1) ctx.drawImage(im, x, 0, w, L.h); else { const e = 90, q = e * im.width / w, r = im.width - q; ctx.drawImage(im, 0, 0, q, im.height, x - ex, 0, e + ex + 0.5, L.h); ctx.drawImage(im, r, 0, q, im.height, x + w - e - 0.5, 0, e + ex + 0.5, L.h); ctx.drawImage(im, q, 0, r - q, im.height, x + e, 0, w - 2 * e, L.h); } }; wideScr(IMG.scr); if (G.nightK > 0.01 && IMG.scrN) { ctx.save(); softReveal(G.nightRev, -600, 0, L.w + 1200, L.h, (m) => { ctx.globalAlpha = G.nightK * m; wideScr(IMG.scrN); }); ctx.globalAlpha = 1; ctx.restore(); } }
  drawFairReact();
  drawAmbient(t);
  if ((G.climb || 0) >= 8 && covered() && !G.scene && IMG.amb) { const u8 = performance.now() / 1000; for (let q = 0; q < Math.min(14, (G.climb - 7) * 3); q++) { const h1 = (a) => { const z = Math.sin(q * 53.1 + a * 17.9) * 43758.5453; return z - Math.floor(z); }, v = (u8 * (0.1 + 0.07 * h1(1)) + h1(2)) % 1, yy = (L.scr ? 215 : L.h * 0.8) * (1 - v) - 20; if (L.scr) { ctx.save(); ctx.beginPath(); ctx.rect(-600, -60, L.w + 1200, 256); ctx.clip(); } ambSprite('balloon', L.scr ? L.w * (0.05 + 0.9 * h1(3)) : (q % 2 ? L.w * (0.72 + 0.24 * h1(3)) : L.w * (0.05 + 0.24 * h1(3))), yy, (L.scr ? 24 : 44) * (0.7 + 0.6 * h1(4)), Math.sin(u8 * 1.3 + q) * 0.1, 1); if (L.scr) ctx.restore(); } }      
  if (G.skyFw && G.skyFw.length && !G.scene) { const nw = performance.now() / 1000; for (const f of G.skyFw) { const h1 = (a) => { const z = Math.sin(f.k * 91.7 + a * 41.3) * 43758.5453; return z - Math.floor(z); }; if (L.scr) { ctx.save(); ctx.beginPath(); ctx.rect(-600, -60, L.w + 1200, 256); ctx.clip(); drawFire(210 + 120 * h1(1), 40 + 90 * h1(2), 150 + 70 * h1(3), nw - f.t0, f.k % 3); ctx.restore(); } else drawFire(f.k % 2 ? L.w * (0.7 + 0.12 * h1(1)) : L.w * (0.18 + 0.12 * h1(1)), L.h * (0.14 + 0.22 * h1(2)), 210 + 90 * h1(3), nw - f.t0, f.k % 3); } G.skyFw = G.skyFw.filter((f) => nw - f.t0 < 1.3); }      
  if (IMG.logo && !(G.scene && (G.scene.kind === 'tower' || G.scene.kind === 'maxwin'))) { const lg = L.logo, h = lg.w * IMG.logo.height / IMG.logo.width; const q9 = Math.min(1, G.signK / 0.45); if (q9 < 1) ctx.drawImage(IMG.logo, lg.x, lg.y - (h + lg.y + 30 + OY / S) * q9 * q9, lg.w, h); }
  drawBoard(t); if (!L.scr) drawFrame(t); topSplash(); drawToucan(t, dt); hotStep(dt); hotBehind(); if (lucky()) drawLucky(t); hotFront(); if (!(G.scene && (G.scene.kind === 'tower' || G.scene.kind === 'maxwin'))) { drawGarland(t, dt); } if (lucky()) drawCrown(); drawFxs(dt); if (G.dark > 0.005) { ctx.fillStyle = `rgba(8,5,16,${G.dark * 0.97})`; if (L.scr) { const yk = L.by + L.cell * 5.9; ctx.beginPath(); ctx.rect(-600, -600, L.w + 1200, L.h + 1200); [[9, yk], [421, yk], [421, 670], [425, 690], [417, 696], [417, 922], [12, 922], [12, 696], [4, 690], [9, 670]].forEach(([x, y], q) => (q ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.fill('evenodd'); } else ctx.fillRect(-600, -600, L.w + 1200, L.h + 1200); }   
  if (G.roof) roofSnap(); else if (CAMZ > 1.001) { const yb = L.bar ? L.h + OY / S : 632,        x0 = 0, y0 = Math.max(0, OY * DPR), w0 = canvas.width, h0 = (OY + yb * S) * DPR - y0, sw = w0 / CAMZ, shh = h0 / CAMZ, fx = (OX + (L.bx + (L.cw || L.cell) * 2.5) * S) * DPR, sx0 = Math.max(0, Math.min(w0 - sw, fx - sw / 2)); ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(canvas, sx0, y0 + (h0 - shh), sw, shh, x0, y0, w0, h0); ctx.restore(); }      
  hud();
  const front = L.bar && IMG.bar && ((G.scene && (G.scene.kind === 'tower' || G.scene.kind === 'maxwin')) || G.roof) && IMG.bar ? grabBar() : null; drawJuggle(t); if (G.roof) drawRoof(t); if (front) { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(front, 0, 0, front.w0, front.h0, front.x0, front.y0, front.w0, front.h0); ctx.restore(); }
  drawAct();
  if (G.awnFlash && !G.scene) { const fu = performance.now() / 1000 - G.awnFlash; if (fu >= 0.7) G.awnFlash = 0; else if (fu >= 0) {      
    const a = Math.sin(Math.PI * fu / 0.7), pts = []; let y = 275, r = 30; if (L.scr) BULBX.forEach((v) => pts.push(v * L.w / 430)); else { const c = L.cell, bw = (L.cw || c) * COLS; y = L.by - c * 0.22; r = c * 0.24; for (let x = L.bx; x < L.bx + bw + c * 0.1; x += c * 0.5) pts.push(x); const bb = IMG.bulbs; if (bb) { const hw = bb.width / 2, br = c * 0.13, bh = br * 2 * bb.height / hw; ctx.save(); ctx.globalAlpha = Math.min(1, a * 2); pts.forEach((x) => ctx.drawImage(bb, hw, 0, hw, bb.height, x - br, y - bh / 2, br * 2, bh)); ctx.restore(); } }
    let yT = L.by - 3; if (CAMZ > 1.001 && !G.roof) { const yb = L.bar ? L.h + OY / S : 632, xc = L.bx + (L.cw || L.cell) * 2.5; y = yb - (yb - y) * CAMZ; yT = yb - (yb - yT) * CAMZ; for (let q = 0; q < pts.length; q++) pts[q] = xc + (pts[q] - xc) * CAMZ; }
    ctx.save(); ctx.beginPath(); ctx.rect(-600, -600, L.w + 1200, yT + 600); ctx.clip(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a; pts.forEach((x) => { glow(ctx, [0, '#fff3c4', 0.3, 'rgba(255,205,90,0.75)', 1, 'rgba(255,170,40,0)'], x, y, r); }); ctx.restore(); } }
  if ((G.scene || G.roof) && !panelOpen()) drawSound(); drawSign(t); drawFinish(t);
  if (G.banner && IMG.hotSign) { const b = G.banner, bn = performance.now() / 1000, u = bn - b.t0, inK = Math.min(1, u / 0.75), outK = b.out ? Math.min(1, (bn - b.out) / 0.55) : 0, w = L.w * HSW(), h = w * IMG.hotSign.height / IMG.hotSign.width, cy = L.scr ? L.h * 0.3 : h * 0.58, yy = cy - (1 - bounceOut(inK)) * (cy + h) - outK * outK * (cy + h); ctx.save(); ctx.translate(L.w / 2, yy - h * 0.1); ctx.rotate(0.035 * Math.sin(u * 2.6) * (1 - outK) * Math.min(1, u)); drawHotSign(u, bn, w, h);
    ctx.restore(); }
  if (RIG && RIG.pulling() && !G.scene && G.banner && !G.banner.out) { ctx.save(); if (L.bar) { ctx.beginPath(); ctx.rect(-600, -600, L.w + 1200, L.h + 1200); ctx.rect(L.bar.x + 4, L.bar.y + 4, L.bar.w - 8, L.bar.h + 600); ctx.clip('evenodd'); } if (CAMZ > 1.001 && !G.roof) { const yb = L.bar ? L.h + OY / S : 632, w0 = canvas.width, sw = w0 / CAMZ, sx0 = Math.max(0, Math.min(w0 - sw, (OX + (L.bx + (L.cw || L.cell) * 2.5) * S) * DPR - sw / 2)); ctx.setTransform(new DOMMatrix([CAMZ, 0, 0, CAMZ, -sx0 * CAMZ, (OY + yb * S) * DPR * (1 - CAMZ)]).multiply(ctx.getTransform())); } drawToucan(t, 0, true); ctx.restore(); }      
  if (G.flyDraw) { for (const [fx, fy, fsc, fc] of G.flyDraw) { ctx.save(); ctx.translate(fx, fy); ctx.scale(fsc, fsc); drawSym(5, 0, 0, 0, fc * 0.9, 1, 1, 1, 0.9); ctx.restore(); } G.flyDraw = null; }      
  if (G.flash > 0.005) { ctx.fillStyle = `rgba(255,236,190,${G.flash * 0.75})`; ctx.fillRect(-600, -600, L.w + 1200, L.by + L.cell * 5.5 + 600); G.flash *= Math.pow(0.86, FDT * 60); }
  drawCause(); drawFirstPick(); if (G.bigDraw) { G.bigDraw = false; drawToucan(t, 0, true); } drawNote(); panels();
  ctx.restore();
}
let last = performance.now();


const SAVE = { n: 0, sum: 0, on: false, g: [], t: 0 }; addEventListener('pointerdown', () => { SAVE.on = true; }, { once: true });
function saver(ms, gap) {
  if (!SAVE.on || document.hidden || DCAP <= 2 || gap > 0.25) { SAVE.g.length = SAVE.n = SAVE.sum = SAVE.t = 0; return; } const down = (why) => { SAVE.why = why; DCAP = DCAP > 2.25 ? 2.25 : 2; SOFT = 2; SAVE.g.length = SAVE.n = SAVE.sum = SAVE.t = 0; };
  SAVE.sum += Math.min(60, ms); if (++SAVE.n >= 60) { const mean = SAVE.sum / SAVE.n; SAVE.n = SAVE.sum = 0; SAVE.last = +mean.toFixed(1); if (mean > 12) return down('own drawing ' + SAVE.last); }
  SAVE.g.push(gap); SAVE.t += gap; if (SAVE.t < 3) return; const g = SAVE.g, mean = SAVE.t / g.length, odd = g.filter((x) => Math.abs(x - mean) > 0.006).length / g.length; if (mean > 0.04) return down('gaps ' + Math.round(mean * 1000)); if (mean > 0.022 && odd > 0.3) return down('uneven ' + Math.round(mean * 1000)); SAVE.g.length = 0; SAVE.t = 0;
}
function frame(now) {
  requestAnimationFrame(frame); try { picture(now); } catch (e) { G.drawErr = (G.drawErr || 0) + 1; if (G.drawErr < 4) console.error('one picture failed: ' + (e && e.message || e)); try { canvas.width = canvas.width; ctx.__d = []; ctx.dim = 1; } catch (e2) {   } }
}
function picture(now) {
  const gap = (now - last) / 1000, dt = Math.max(0, Math.min(0.1, gap)); FDT = dt; last = now; const t = now / 1000;
  for (const tw of [...tweens]) { tw.t += dt; const u = Math.min(1, tw.t / tw.d); let end9 = u >= 1; try { tw.fn(u); } catch (e) { end9 = true; if ((G.drawErr = (G.drawErr || 0) + 1) < 4) console.error('one movement failed: ' + (e && e.message || e)); } if (end9) { tweens.delete(tw); tw.res(); } }
  const d0 = performance.now(); draw(t, dt); saver(performance.now() - d0, gap); trim(); { const q = REGIONS.find((r) => r.key === 'skip'); if (q && !G.skipFn) G.skipT = performance.now() / 1000; G.skipFn = q ? q.fn : null; } LD.over();
}
requestAnimationFrame(frame);

const pt = (e) => { const r = canvas.getBoundingClientRect(); return [((e.clientX - r.left) - OX) / S, ((e.clientY - r.top) - OY) / S]; };
canvas.addEventListener('pointerdown', (e) => {
  unlock(); const [x, y] = pt(e); for (const r of REGIONS) if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) { sfx('tap'); r.fn(); return; }
  
  if (!panelOpen() && !J.disabledSlamstop && G.busy && G.spinning.some(Boolean) && x >= L.bx && x < L.bx + (L.cw || L.cell) * COLS && y >= L.by - 10 && y <= L.by + L.cell * ROWS + 10) G.taps.push({ reel: Math.floor((x - L.bx) / (L.cw || L.cell)), t: (performance.now() / 1000 - G.spinT) });
});
addEventListener('keydown', (e) => {
  unlock(); if (e.code === 'KeyM' && !e.repeat) toggleMute();
  if (e.code === 'Escape') { if (G.note && !panelOpen() && !G.stop) putAway(); G.info = false; G.menu = null; G.autoP = null; }
  if (e.code === 'Space') { e.preventDefault(); if (G.note && !e.repeat && !panelOpen() && !G.stop && !J.disabledSpacebar) { putAway(); return; } if (e.repeat || G.busy || G.auto || G.note || panelOpen() || REPLAY || G.stop || J.disabledSpacebar) return; if (!lucky()) { G.nudge = performance.now() / 1000; return; } press('spin'); playRound(); }      
});


const LIBS = {};
async function getLib(mode) { if (!LIBS[mode]) { const ab = new AbortController(), tm = setTimeout(() => ab.abort(), 12000); let lib; try { const r = await fetch(`./math/${mode}.json`, { signal: ab.signal }); if (!r.ok) throw new Error('HTTP ' + r.status); lib = await r.json(); } finally { clearTimeout(tm); } let cum = 0; lib.cum = lib.books.map((b) => (cum += Number(b.weight))); lib.total = cum; LIBS[mode] = lib; } return LIBS[mode]; }
const pickBook = (lib) => { if (FORCE_BOOK) { const fb = lib.books.find((b) => b.id === FORCE_BOOK); if (!fb) console.error('NO SUCH ROUND IN THE SAMPLE: ' + FORCE_BOOK); return fb || lib.books[0]; } const r = Math.random() * lib.total; let lo = 0, hi = lib.cum.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (lib.cum[m] < r) lo = m + 1; else hi = m; } return lib.books[lo]; };


const priceOf = () => bet() * COSTX(), covered = () => G.win >= priceOf() - 1e-9;
const celebrateOK = () => performance.now() / 1000 < (G.payUntil || 0) || !!G.bonusDue || !!G.bonus;   
const COLORS = ['#e0242a', '#ffd23a', '#5b2a86', '#ff8a1c', '#f3e5b0', '#e0242a'];
const JUICE = ['#e0242a', '#ffd23a', '#7a2fb0', '#ff8a1c', '#cfd6e6', '#ffd23a'];
function burst(i, v) {
  if (!celebrateOK()) { console.error('CELEBRATION WITHOUT A WIN: burst ' + (new Error().stack || '').split('\n').slice(2, 4).join(' <- ').replace(/https?:\/\/[^ )]*\//g, '') + ' rid=' + G.rid + ' bonus=' + G.bonus + ' due=' + G.bonusDue); return; }                                                                   
  const c = L.cell, col = i % COLS, row = Math.floor(i / COLS), cx = gx(col), cy = L.by + row * c + c / 2; G.drops = G.drops || [];
  for (let k = 0; k < 9; k++) { const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.6, sp = c * (3 + Math.random() * 5); G.drops.push({ x: cx + (Math.random() - 0.5) * c * 0.4, y: cy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: c * (0.045 + Math.random() * 0.05), col: JUICE[v] || '#ffd23a', t: 0, life: 1.1 + Math.random() * 0.6, b: 0 }); }
}
const sizzle = (c, r) => { if (G.hot && c === G.pick) (G.siz = G.siz || []).push({ c, r, t0: performance.now() / 1000 + 0.1 }); };      
function slam(c, r) {                                                                    
  sizzle(c, r); const cl = cells[idx(c, r)], now = performance.now() / 1000;
  if (!celebrateOK()) { cl.sc = 1.25; tween(300, (u) => { cl.sc = 1.25 - 0.25 * u; }); setTimeout(() => sfx('lock', 0.4, 1.3), 120); return; }      
  cl.sc = 2.2; tween(260, (u) => { cl.sc = 1 + 1.2 * (1 - u) * (1 - u); }).then(() => tween(200, (u) => { cl.sc = 1 + 0.12 * Math.sin(u * Math.PI * 3) * (1 - u); })).then(() => { cl.sc = 1; });
  G.shake = { t0: now + 0.16, amp: L.cell * 0.09 }; G.fxs.push({ col: c, row: r, t0: now + 0.2, big: 1 }); G.sevensDue = true; setTimeout(() => sfx('lock', 0.75, 1), 200); burst(idx(c, r), SEVEN);
}
const onceMore = () => { for (const k of [...FAILED]) if (SRC[k] && !SOON[k] && !IMG[k] && !RUN.has(k)) load(k, SRC[k]); if (!MENUR && !G.menuAsk) { G.menuAsk = true; json('./art2/menu4.json').then((j) => { MENUR = j; G.menuAsk = false; }); } };
const lossTold = () => { G.lossN = (G.lossN || 0) + 1; G.lossSaid = true; const acted = startAct(); if (!acted) toucan(['cover', 'sink', 'shrug'][G.lossN % 3]); G.fair = { k: (G.lossN + (G.fairOff || (G.fairOff = Math.floor(Math.random() * 3)))) % 3, t0: performance.now() / 1000, b0: Math.floor(Math.random() * 3), v: Math.floor(Math.random() * 5) }; };
async function spinReels(land, loss, wavesNext) {      
  G.sevensDue = false; G.lossSaid = false; sfx('spin'); G.taps = []; G.spinT = performance.now() / 1000; G.spinning = [true, true, true, true, true]; G.strips = newStrips();
  const stop = (c) => { G.spinning[c] = false; G.dimOn = false; if (c === G.pick) { G.luckyT = performance.now() / 1000; G.moment = { col: c, t0: G.luckyT }; sfx('lock', 1, 0.7); if (G.bonusSevens) G.bonusDue = true; } sfx('stop', 0.95 + c * 0.03); for (let r = 0; r < ROWS; r++) { const cl = cells[idx(c, r)]; cl.v = land[idx(c, r)]; cl.al = 1; cl.sc = 1; cl.dy = -0.45; cl.dx = 0; } for (let r = 0; r < ROWS; r++) if (c === G.pick && land[idx(c, r)] === SEVEN) slam(c, r); return tween(300, (u) => { const s = Math.sin(Math.PI * Math.min(1, u * 1.4)) * (1 - u); for (let r = 0; r < ROWS; r++) { const cl = cells[idx(c, r)]; cl.dy = -0.45 * (1 - easeOut(u)) + 0.08 * Math.sin(u * 9) * (1 - u); cl.sy = 1 - 0.14 * s; cl.sx = 1 + 0.09 * s; } }).then(() => { for (let r = 0; r < ROWS; r++) { cells[idx(c, r)].sx = 1; cells[idx(c, r)].sy = 1; } }); };
  const done = [false, false, false, false, false]; const ps = [];
  await new Promise((res) => {
    const tick = () => {
      if (!done[G.pick] && celebrateOK()) console.error('CELEBRATION GATE OPEN BEFORE THE LUCKY REEL STOPPED'); const now = performance.now() / 1000 - G.spinT / 1; const times = stopTimes(G.taps.map((k) => ({ reel: k.reel, t: k.t })), G.turbo, TAPS_ON); if (!G.taps.some((k) => k.reel === G.pick && TAPS_ON)) { const o = Math.max(...times.filter((_, i) => i !== G.pick)); times[G.pick] = Math.max(times[G.pick], o + 0.25); }   
      for (let c = 0; c < REELS; c++) if (!done[c] && now >= times[c]) { done[c] = true; ps.push(stop(c)); }
      if (done.every(Boolean)) res(); else setTimeout(tick, 16);
    }; tick();
  });
  if (loss) setTimeout(() => { if (G.busy && !G.fatal) lossTold(); }, 200); else if (G.sevensDue && !wavesNext) setTimeout(() => { if (G.busy) toucan('glance'); }, 200);
  await Promise.all(ps); cells.forEach((c) => { c.dy = 0; });
}
const fine = (v) => { const u = bet() / 10; return Math.round(Math.round(v / u) * u * 1e8) / 1e8; };      
const moneyOf = (tenths) => (tenths / 10) * bet();
function sceneLevel(win) {      
  const base = G.buy ? G.priceNow : bet(), m = G.buy ? [1.5, 3, 10] : G.hot ? [32, 60, 100] : [16, 25, 100]; let lv = 0; m.forEach((x, i) => { if (win >= base * x - 1e-9) lv = i + 1; }); return lv;
}
function sceneLevelValue(lv) { const base = G.buy ? G.priceNow : bet(), m = G.buy ? [1.5, 3, 10] : G.hot ? [32, 60, 100] : [16, 25, 100]; return base * m[lv - 1]; }
const stageSet = (k, night) => { const re = SHOW[k], no = [L.kind === 'port' ? ONLY.port : ONLY.wide, night ? ONLY.night : ONLY.day]; return SECOND.every((x) => !re.test(x[0]) || no.some((n) => n.test(x[0])) || IMG[x[0]]) && !!IMG.twBird && !!IMG.twHatW && (k !== 'maxwin' || !!MWM); }, SHOW = { juggle: /^jug|^mwPl/, horse: /^h[A-Z]|^mwPl/, tower: /^tw|^mwPl/, maxwin: /^tw|^mw/ };
async function playScene(sp) { PREP++; let ready9 = false; const set9 = () => { if (!ready9) { ready9 = true; PREP--; } }; try { return await playScene1(sp, set9); } finally { set9(); over(SHOW[sp.kind]); } }
async function playScene1(sp, set9) { const ngt = G.nightK > 0.5 || !!G.bonus, re9 = sp.kind === 'juggle' ? /^jug|^mwPl/ : sp.kind === 'horse' ? /^h[A-Z]|^mwPl/ : sp.kind === 'tower' ? /^tw|^mwPl/ : /^tw|^mw/; for (const k of Object.keys(IMG)) if (/^(act2_|jug|h[A-Z]|mw|tw)/.test(k) && !re9.test(k) && !/^(twBird|twHatW|mwPl)$/.test(k)) release(IMG[k]); if (L.kind === 'port') { if (!G.roof) for (const k of Object.keys(IMG)) if (/^roof/.test(k)) release(IMG[k]); release(ngt ? IMG.scr : IMG.scrN); } await need(re9, ngt); await Promise.race([ready(re9, ngt), new Promise((r) => setTimeout(r, 6000))]); if (!stageSet(sp.kind, ngt)) { G.winHold = null; G.winRamp = null; G.win = sp.to; G.bigSum = { s: money(fine(sp.to - sp.from)), t0: performance.now() / 1000 }; G.awnFlash = performance.now() / 1000; sfx('coin', 1, 0.6); await wait(1500); return; }        if (sp.kind === 'juggle') need(/^h[A-Z]/, ngt); else if (sp.kind === 'horse') need(/^tw/, ngt); return new Promise((res) => { if (sp.kind === 'tower' || sp.kind === 'maxwin') G.pops = []; G.scene = { kind: sp.kind, t0: performance.now() / 1000, amount: fine(sp.to - sp.from), from: sp.from, to: sp.to, real: true, dur: sp.kind === 'maxwin' ? MW_D : sp.kind === 'tower' ? TW_D : sp.kind === 'horse' ? 10.4 : 9.4, night: G.nightK > 0.5 || !!G.bonus }; set9(); unseen(ngt ? /^(screen\.|bird7|roof)/ : /^(screen_night|bird7|roof)/); const q9 = G.scene, iv = setInterval(() => { if (G.scene === q9 && performance.now() / 1000 - q9.t0 > q9.dur + 1.2) { G.scene = null; G.win = sp.to; }        if (!G.scene) { G.winHold = null; clearInterval(iv); unseen(null); setTimeout(() => { if (!G.scene) for (const k of Object.keys(IMG)) if (re9.test(k) && !/^(twBird|twHatW|mwPl|hotSign|hook)$/.test(k)) release(IMG[k]); }, 900); res(); } }, 50); }); }

const linesOf = (w) => { const many = w.runs.filter((q) => q.pay >= 50).length >= 4, bigs = w.runs.filter((q) => q.pay >= (many ? 50 : 200)), rest = w.runs.filter((q) => !bigs.includes(q)); return bigs.length >= 3 ? [{ cells: [...new Set(bigs.flatMap((q) => q.cells))], pay: bigs.reduce((a, q) => a + q.pay, 0) }, ...rest] : [...bigs, ...rest]; };
const raw = (ms, fn) => tween(ms * sp(), fn);      
const roofIn = async () => { if (G.roof || G.roofSkip) return; await need(/^roof/); if (!IMG.roofB || !ROOFM || !(IMG.roofP || IMG.roofW)) return; G.bigSum = null; G.pops = []; G.roof = { t0: performance.now() / 1000, out: 0, n: 0, hop: 0, z: CAMZ }; await raw(350); };
const roofOut = async () => { if (!G.roof) return; const stay = 1.9 - (performance.now() / 1000 - G.roof.t0); if (stay > 0) { const t9 = performance.now(), d9 = stay * 1000; while (!G.roofSkip && performance.now() - t9 < d9) await raw(40); } if (!G.roof) return; if (!G.roof.out)        G.roof.out = performance.now() / 1000; const left9 = 0.4 - (performance.now() / 1000 - G.roof.out); if (left9 > 0) await raw(left9 * 1000); G.roof = null; over(/^roof/); };
function standsAlone(w, tenths) {      
  if (tenths + w.pay >= G.capT) return true; if (G.calm || G.capT !== Infinity) return false; let t = tenths; for (const r of linesOf(w)) { const a = moneyOf(t); t += Math.round(r.pay); const b = moneyOf(t), lv = sceneLevel(b); if (lv > (G.scLvl || 0) && b - a >= 0.25 * sceneLevelValue(lv) - 1e-9 && (lv > 1 || b - a >= 10 * bet() - 1e-9)) return true; } return false;
}
async function runChain(waves, mult, last) {
  G.roofSkip = false; if (waves.length >= 7) need(/^roof/); if (waves.length >= 12) need(/^tw|^mw/);
  for (let i = 0; i < waves.length && G.winT < G.capT;) {
    const w = waves[i]; G.lastWave = last && i === waves.length - 1;
    if (w.n < 4 || standsAlone(w, G.winT)) { await roofOut(); G.fast = false; await runWave(w, mult); i++; G.lastWave = false; continue; }
    const end = w.n < 19 ? w.n + 2 - ((w.n - 4) % 3) : w.n + 5 - ((w.n - 19) % 6), g = []; let t = G.winT; while (i < waves.length && waves[i].n <= end && !standsAlone(waves[i], t)) { t += waves[i].pay; g.push(waves[i++]); }
    G.lastWave = last && i === waves.length; if (end >= 9) await roofIn(); await runGroup(g, w.n < 19 ? (G.turbo ? 0.5 : 0.8) / 3 : 0.156); if (G.roof && !G.roofSkip && !G.turbo && w.n < 31) await raw(480); G.lastWave = false;
  }
  G.fast = false; await roofOut(); G.roofSkip = false;
}
async function runGroup(g, per) {      
  G.fast = true;  G.hurry = 1; const n0 = performance.now() / 1000; G.winRamp = null; G.winHold = null; G.bigSum = null; if (G.roof) { G.roof.n++; G.roof.hop = n0; } let told9 = false; G.skyFw = (G.skyFw || []).filter((f) => n0 - f.t0 < 1.4); if (g[0].n >= 6 && covered()) G.skyFw.push({ t0: n0, k: g[0].n * 3 }, { t0: n0 + per * 1.4, k: g[0].n * 3 + 1 });
  for (const w of g) {
    const now = performance.now() / 1000, d = G.roofSkip ? 0.03 : per; G.payUntil = now + 4; G.waveNo = (G.waveNo || 0) + 1; G.chain = { n: w.n, mult: w.mult, st: G.step ? G.step.n : 0, sevens: w.runs.every((r) => r.piece === SEVEN) }; G.signPop = now; G.climb = w.n; G.climbT = now;
    if (!G.roofSkip) { const D9 = [0, 2, 4, 7, 9], q9 = Math.min(14, w.n - 2); sfx('note', 0.5 * Math.pow(2, (D9[q9 % 5] + 12 * Math.floor(q9 / 5)) / 12), 0.4); sfx('pop', Math.min(1.7, 0.95 + 0.04 * w.n), 0.5); }
    G.winT += w.pay; G.win = moneyOf(G.winT); G.winVis = G.win; G.winMax = Math.max(G.winMax || 0, G.win); if (!told9) { told9 = true; toucan(!covered() ? 'glance' : 'cheer'); } 
    const set = new Set(w.runs.flatMap((r) => r.cells)), before = values(); G.golds = []; G.ghosts = []; G.pops = []; G.fxs = []; let b = 0; for (const i of set) { if (b++ % 9 === 0 && covered()) burst(i, cells[i].v); } G.ghosts = (G.ghosts || []).filter((q) => now - q.t0 < q.dur); for (const i of set) if (EXIT[cells[i].v]) G.ghosts.push({ v: cells[i].v, col: i % COLS, row: Math.floor(i / COLS), t0: now - 0.15, dur: 0.15 + d });      
    const f = fall(before.slice(), [...set], w.fills); if (f.bad) throw new Error(f.bad); const move = new Array(N).fill(0);
    for (let col = 0; col < COLS; col++) { let wr = ROWS - 1, k = 0; for (let r = ROWS - 1; r >= -1; r--) { const wall = r < 0 || before[idx(col, r)] === LOCK; if (wall) { for (; wr > r; wr--) { move[idx(col, wr)] = wr + 1 + k; k++; } wr = r - 1; continue; } if (!set.has(idx(col, r))) { move[idx(col, wr)] = wr - r; wr--; } } }
    for (let i = 0; i < N; i++) { cells[i].v = f.b[i]; cells[i].sc = 1; cells[i].al = 1; cells[i].glow = 0; cells[i].sx = cells[i].sy = 1; cells[i].dy = -move[i]; }
    await raw(d * 1000, (u) => { const q = Math.min(1, u / 0.8), e = q * q; for (let i = 0; i < N; i++) if (move[i]) cells[i].dy = -move[i] * (1 - e); }); for (let i = 0; i < N; i++) cells[i].dy = 0;
  }
}

let ROOFM = null; fetch('./art2/roof.json').then((r) => r.json()).then((j) => { ROOFM = j.m; ROOFM.hat = j.hat; }).catch(() => {});
const RAIL = { port: { w: 1024, h: 1536, ref: 1212, r: 21, line: [[0, 1172], [64, 1180], [128, 1190], [256, 1203], [384, 1210], [512, 1212], [640, 1210], [768, 1203], [896, 1188], [960, 1175], [1024, 1168]], bulbs: [[118, 1171], [225, 1184], [334, 1193], [447, 1195], [579, 1195], [691, 1193], [800, 1183], [903, 1171]] }, wide: { w: 1536, h: 1024, ref: 874, r: 25, line: [[0, 836], [64, 842], [192, 853], [384, 867], [576, 873], [768, 874], [960, 873], [1152, 866], [1344, 855], [1472, 842], [1536, 836]], bulbs: [[146, 835], [323, 848], [515, 856], [698, 859], [869, 859], [1030, 855], [1200, 846], [1377, 832]] } };
let RSN = null, RMK = null;
function roofSnap() {
  const w = Math.round(canvas.width * 0.8), h = Math.round(canvas.height * 0.8), Z = 0.8, port = L.kind === 'port'; if (!RSN || RSN.width !== w || RSN.height !== h) { RSN = document.createElement('canvas'); RSN.width = w; RSN.height = h; RMK = null; }
  const key = w + 'x' + h + ':' + G.pick, X = (v) => (OX + v * S) * DPR * Z, Y = (v) => (OY + v * S) * DPR * Z;
  if (!port && (!RMK || RMK.key !== key)) { RMK = document.createElement('canvas'); RMK.width = w; RMK.height = h; RMK.key = key; const m = RMK.getContext('2d'); m.fillStyle = '#000';
    { const c = L.cell, fk = L.kf; m.drawImage(IMG.frame, X(L.bx - FW[0] * fk), Y(L.by - FW[1] * fk), GEO.frame.w * fk * S * DPR * Z, GEO.frame.h * fk * S * DPR * Z); m.fillRect(X(L.bx - 2), Y(L.by - 2), (c * COLS + 4) * S * DPR * Z, (c * ROWS + 4) * S * DPR * Z); } }
  const o = RSN.getContext('2d'); o.globalCompositeOperation = 'source-over'; o.clearRect(0, 0, w, h); if (port) { o.save(); o.beginPath(); [[8, 195], [422, 195], [423, 213], [431, 232], [431, 266], [424, 271], [418.6, 272], [418.6, 672], [11.4, 672], [11.4, 272], [6, 271], [-1, 266], [-1, 232], [7, 213]].forEach((q, k) => (k ? o.lineTo(X(q[0]), Y(q[1])) : o.moveTo(X(q[0]), Y(q[1])))); o.closePath(); o.clip(); o.drawImage(canvas, 0, 0, w, h); o.restore(); return; } o.drawImage(canvas, 0, 0, w, h); o.globalCompositeOperation = 'destination-in'; o.drawImage(RMK, 0, 0); o.globalCompositeOperation = 'source-over';
}
function drawRoof(t) {
  const R = G.roof, now = performance.now() / 1000, port = L.kind === 'port', ez = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }, k0 = R.out ? 1 - ez((now - R.out) / 0.4) : ez((now - R.t0) / 0.35), pt = port ? !!IMG.roofP : !IMG.roofW, im = pt ? IMG.roofP : IMG.roofW, g = pt ? RAIL.port : RAIL.wide, YT = -OY / S, W = VW / S;
  
  const k = Math.max(0, k0 * 2 - 1); if (k0 < 0.5) { const b9 = port ? 672 : L.h + OY / S + 1; ctx.fillStyle = `rgba(14,7,34,${k0 * 2})`; ctx.fillRect(-OX / S - 1, YT - 1, W + 2, b9 - YT + 1); return; }
  const yRail = port ? 578 : L.bar.y - 4, s = Math.max(W / g.w, (yRail - YT) / g.ref), x0 = L.w / 2 - g.w * s / 2, y0 = yRail - g.ref * s, bottom = L.h + OY / S + 1, P = (q) => [x0 + q[0] * s, y0 + q[1] * s], railAt = (x) => { const v = (x - x0) / s, l = g.line; let i = 0; while (i < l.length - 2 && l[i + 1][0] < v) i++; const f = (v - l[i][0]) / (l[i + 1][0] - l[i][0]); return y0 + (l[i][1] + (l[i + 1][1] - l[i][1]) * f) * s; };
  const paint = () => { ctx.drawImage(im, x0, y0, g.w * s, g.h * s); const yb = y0 + g.h * s; if (yb < bottom) ctx.drawImage(im, 0, g.h - 90, g.w, 90, x0, yb - 90 * s, g.w * s, bottom - yb + 90 * s); };
  ctx.save(); ctx.beginPath(); ctx.rect(-OX / S - 1, YT - 1, W + 2, bottom - YT + 1); if (port) [[4, 669], [426, 669], [426, 690], [425, 916], [410, 918], [410, 930], [20, 930], [20, 918], [5, 916], [4, 690]].forEach(([x, y], q) => (q ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.clip('evenodd'); ctx.globalAlpha = 1; paint(); ctx.globalAlpha = 1;
  for (const f of G.skyFw || []) { const h1 = (a) => { const z = Math.sin(f.k * 91.7 + a * 41.3) * 43758.5453; return z - Math.floor(z); }; ctx.save(); ctx.globalAlpha = 1; if (port) drawFire(120 + 220 * h1(1), 130 + 60 * h1(2), 190 + 70 * h1(3), now - f.t0, f.k % 3); else drawFire(L.w * (0.42 + 0.5 * h1(1)), 60 + 70 * h1(2), 230 + 90 * h1(3), now - f.t0, f.k % 3); ctx.restore(); }
  
  const cxL = port ? 215 : L.bx + L.cell * 2.5, fb = port ? 672 : L.by - FW[1] * L.kf + GEO.frame.h * L.kf, ft = port ? 195 : L.by - FW[1] * L.kf, cxT = port ? L.w * 0.37 : L.w * 0.47, sink = port ? 8 : 6, bT = railAt(cxT) + sink, qT = port ? 0.62 : Math.min(0.8, (bT - 78) / (fb - ft)), q = (R.z || 1) + (qT - (R.z || 1)) * k, cx = cxL + (cxT - cxL) * k, by = fb + (bT - fb) * k, bump = 1 + 0.012 * Math.exp(-Math.max(0, now - R.hop) * 9);
  if (k > 0.3) { const sw = 210 * (port ? 1 : 1.5) * qT; ctx.save(); ctx.globalAlpha = (k - 0.3) * 0.75; glow(ctx, [0, 'rgba(8,4,16,0.95)', 0.7, 'rgba(8,4,16,0.55)', 1, 'rgba(8,4,16,0)'], cx, by - 16, sw * 1.35, sw * 0.27); ctx.restore(); }      
  ctx.save(); ctx.translate(cx, by); ctx.scale(q * bump, q * bump); ctx.translate(-cxL, -fb); ctx.drawImage(RSN, -OX / S, -OY / S, canvas.width / DPR / S, canvas.height / DPR / S); ctx.restore();
  
  ctx.save(); ctx.globalAlpha = 1; ctx.beginPath(); g.line.forEach((v, i) => { const [x, y] = P(v); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }); ctx.lineTo(x0 + g.w * s, bottom + 40); ctx.lineTo(x0, bottom + 40); ctx.closePath(); for (const b of g.bulbs) { const [x, y] = P(b); ctx.moveTo(x + g.r * s, y); ctx.arc(x, y, g.r * s, 0, 7); } ctx.clip(); paint(); ctx.restore();
  
  { const fine = !(G.priceNow > 0) || G.win >= G.priceNow, xb = G.win / bet(), stage = xb >= 20000 ? 3 : xb >= 10000 ? 2 : xb >= 5000 ? 1 : 0, bx = port ? L.w * 0.805 : L.w * 0.862, z = (port ? 272 : 318) / 383, y0b = railAt(bx) + 7 + (1 - k) * 330; if (stage !== R.stage) { R.stage = stage; R.st = now; }
    const e = now - (R.st || now); let pose, up = 0, hat = null, sq = 1;
    if (stage === 0) { const seq = [0, 1, 3, 2, 1, 3, 2]; pose = R.n < 1 ? 0 : seq[1 + (R.n - 1) % 6]; if (pose === 2 && !fine) pose = 1; up = Math.sin(Math.PI * Math.min(1, Math.max(0, (now - R.hop) / 0.22))) * (port ? 7 : 9); sq = 1 + 0.012 * Math.sin(t * 2.4); }
    else if (stage === 1) { pose = 4 + Math.floor(e / 0.85) % 2; up = Math.abs(Math.sin(e * 7.4)) * 5; sq = 1 + 0.10 * Math.exp(-e * 9) * Math.cos(e * 24); }
    else if (stage === 2) { const c9 = e / 0.62, h = c9 % 1, air = h < 0.2 ? 0 : (h - 0.2) / 0.8; pose = air <= 0 ? 4 : Math.floor(c9) % 2 ? 7 : 6; up = Math.sin(Math.PI * air) * (port ? 46 : 56); sq = air <= 0 ? 0.9 : 1.02; }
    else { const c9 = (e % 1.7) / 1.7; if (c9 < 0.24) { pose = 8; up = Math.abs(Math.sin(c9 * 26)) * 6; } else if (c9 < 0.86) { const f = (c9 - 0.24) / 0.62; pose = 9; up = Math.abs(Math.sin(f * 9.4)) * 9; hat = f; } else { pose = 8; sq = 0.96; } }
    const put = (q, x, y, rot, s1) => { const M = ROOFM[q]; ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(-z, z * s1); ctx.drawImage(IMG.roofB, M[0], M[1], M[2], M[3], -M[4], -M[5], M[2], M[3]); ctx.restore(); }; put(pose, bx, y0b - up, 0, sq);
    if (hat !== null) put(10, bx - (ROOFM.hat[0] + 26 * Math.sin(Math.PI * hat)) * z, y0b + ROOFM.hat[1] * z - Math.sin(Math.PI * hat) * (port ? 96 : 120), -Math.PI * 2 * hat, 1); }      
  
  { const px0 = port ? 46 : 58, sx = port ? L.w * 0.5 : cxT, sy = port ? bT - (fb - ft) * qT - 30 : Math.max(38, bT - (fb - ft) * qT - 30), room = port ? L.w * 0.84 : L.w * 0.34, tx = G.hudWin || money(winShown()); ctx.font = FONT(px0); const w = ctx.measureText(say(tx)).width, pop = 1 + 0.10 * Math.exp(-Math.max(0, now - (G.signPop || 0)) * 12); ctx.save(); ctx.globalAlpha = 1; ctx.translate(sx, sy); ctx.scale(pop, pop); text(tx, 0, 0, px0 * Math.min(1, room / w), '#ffe27a', 'center', '#3a1008'); ctx.restore(); }
  if (k < 1) { ctx.fillStyle = `rgba(14,7,34,${1 - k})`; ctx.fillRect(-OX / S - 1, YT - 1, W + 2, bottom - YT + 1); }
  ctx.restore();
  if (!R.out && k > 0.9 && !G.roofSkip && !J.disabledSlamstop) { const bw = (L.kind === 'port' ? L.w - 104 : 1036), by9 = 10;  REGIONS.push({ x: -9e3, y: -9e3, w: 0, h: 0, fn: () => { G.roofSkip = true; if (G.roof) G.roof.out = performance.now() / 1000; }, key: 'skip' }); }
}

function waveTime(w) {
  const ls = linesOf(w), one = w.runs.length > 1 ? 240 : 170, vs = new Set(w.runs.map((r) => r.piece)); let ms = 0; for (const r of ls) ms += one + (r.pay / 10 >= 20 ? 750 : 0);
  ms += (w.pay / 10 < 1 ? 480 : 450) + Math.max(40, ...[...vs].map((v) => (EXIT[v] ? ((12 - EXIT[v][2]) * 0.07 + 0.1) * 900 : 9))) + 180 + 70 * Math.min(5, 1 + Math.round(w.runs.reduce((a, r) => a + r.cells.length, 0) / 5)) + 160; return ms / 1000;
}
async function runWave(w, mult, keep) {
  if (w.pay > 0) G.payUntil = performance.now() / 1000 + 4;
  G.winVis = G.win;                                                                   
  if (G.step) G.waveNo = (G.waveNo || 0) + 1; G.chain = { n: w.n, mult: w.mult, st: G.step ? G.step.n : 0, sevens: w.runs.every((r) => r.piece === SEVEN) }; G.signPop = performance.now() / 1000; sfx('lock', 1, 0.35); if (w.n >= 2) { const D9 = [0, 2, 4, 7, 9], q9 = Math.min(11, w.n - 2); sfx('note', 0.5 * Math.pow(2, (D9[q9 % 5] + 12 * Math.floor(q9 / 5)) / 12), 0.4); }      
  const set = new Set(w.runs.flatMap((r) => r.cells)); const c = L.cell; let maxTier = 0; if (keep) { G.keepSevens = true; }
  const lines = linesOf(w);      
  G.hurry = w.n >= 12 ? 3 : w.n >= 6 ? 2.4 : G.step && w.n >= 2 && w.n <= 3 ? Math.max(1, waveTime(w) / (w.n === 2 ? 1.95 : 1.55)) : 1; G.climb = w.n >= 4 ? w.n : 0; if (w.n >= 4) G.climbT = performance.now() / 1000; if (w.n >= 6 && covered()) { G.awnFlash = performance.now() / 1000; G.skyFw = (G.skyFw || []).filter((f) => performance.now() / 1000 - f.t0 < 1.4); for (let q = 0; q < Math.min(3, 1 + Math.floor((w.n - 6) / 4)); q++) G.skyFw.push({ t0: performance.now() / 1000 + q * 0.16, k: w.n * 3 + q }); }      
  let said9 = false; const pays9 = moneyOf(G.winT + w.pay) >= priceOf() - 1e-9, tell9 = () => { if (said9 || G.signNext || (pays9 && !covered())) return; said9 = true; toucan(!covered() ? 'glance' : G.win >= priceOf() * 10 && w.n === 3 ? 'amazed' : G.win < priceOf() * 3 && w.n < 3 ? 'hop' : 'cheer'); };      
  let tenths = G.winT; const clipped = G.winT + w.pay > G.capT;                                           
  for (const r of (clipped ? [{ cells: w.runs.flatMap((q) => q.cells), pay: G.capT - G.winT }] : lines)) {      
    const wFrom = G.win; tenths += Math.round(r.pay); const wTo = moneyOf(tenths);      
    if (tenths >= G.capT) { for (const i of r.cells) { cells[i].glow = 1; cells[i].wt = performance.now() / 1000; } G.golds = []; for (const i of r.cells) G.golds.push({ i, t0: performance.now() / 1000 }); sfx('bonus', 0.7, 1); await tween(620); G.scLvl = 3; G.winRamp = null; G.winHold = wFrom; G.win = wTo; G.mwDone = true; await playScene({ kind: 'maxwin', from: wFrom, to: wTo }); continue; }
    { const lv = sceneLevel(wTo); if (lv > (G.scLvl || 0) && !G.calm && G.capT === Infinity) {   if (wTo - wFrom >= 0.25 * sceneLevelValue(lv) - 1e-9 && (lv > 1 || wTo - wFrom >= 10 * bet() - 1e-9)) {      
      for (const i of r.cells) { cells[i].glow = 1; cells[i].wt = performance.now() / 1000; } G.golds = (G.golds || []).filter((g) => performance.now() / 1000 - g.t0 < 1.4); for (const i of r.cells) G.golds.push({ i, t0: performance.now() / 1000 }); sfx('bonus', 0.8, 1); await wait(420);
      G.scLvl = lv; G.winRamp = null; G.winHold = wFrom; G.win = wTo; said9 = true; await playScene({ kind: lv === 1 ? 'juggle' : lv === 2 ? 'horse' : 'tower', from: wFrom, to: wTo }); continue; }
      if ((G.awnSeen || 0) < lv) { G.awnSeen = lv; G.awnFlash = performance.now() / 1000; sfx('coin', 1, 0.4); } } }
    const landWin = (dur) => { G.win = wTo; tell9(); G.winRamp = dur ? { from: wFrom, to: wTo, t0: performance.now() / 1000, dur } : null; };
    if (!(r.pay > 0)) console.error('WIN animation requested on a zero-pay run'); for (const i of r.cells) { cells[i].glow = 1; cells[i].wt = performance.now() / 1000; }
    const tier = wTo < priceOf() - 1e-9 ? 0 : r.pay / 10 >= 20 ? 2 : r.pay / 10 >= 5 ? 1 : 0;                       
    maxTier = Math.max(maxTier, tier); if (tier >= 1) { tween(520, (u) => { const sn = Math.sin(Math.PI * u); for (const i of r.cells) { cells[i].sc = Math.max(cells[i].sc || 1, 1 + 0.12 * sn); cells[i].dy = -0.12 * sn; } }).then(() => { for (const i of r.cells) cells[i].dy = 0; }); }
    if (tier >= 1) { G.golds = (G.golds || []).filter((g) => performance.now() / 1000 - g.t0 < 1.4); for (const i of r.cells) G.golds.push({ i, t0: performance.now() / 1000 }); sfx('bonus', 0.8, 1.2); }
    if (tier === 2) { G.hold = performance.now() / 1000 + 1.0; G.bigSum = { s: money(moneyOf(r.pay)), t0: performance.now() / 1000, v: cells[r.cells[0]].v }; G.rain = { v: cells[r.cells[0]].v, t0: performance.now() / 1000 }; G.shake = { t0: performance.now() / 1000, amp: L.cell * 0.05 }; tween(700, (u) => { for (const i of r.cells) cells[i].sc = 1 + 0.1 * Math.sin(Math.PI * Math.min(1, u * 1.2)); }); landWin(0.6); await wait(300); await wait(G.step ? 450 : 800); } else landWin(0);
    const xs = r.cells.map((i) => gx(i % COLS)), ys = r.cells.map((i) => L.by + Math.floor(i / COLS) * c + c / 2);
    { const px = (Math.min(...xs) + Math.max(...xs)) / 2; let py = (Math.min(...ys) + Math.max(...ys)) / 2, tries = 0; const sz = L.kind === 'mini' ? 27 : c * 0.34;       
      while (tries < 8 && G.pops.some((q) => q.t < 1.2 && Math.abs(q.y - q.t * c * 0.5 - py) < sz * 1.35 && Math.abs(q.x - px) < c * 2.3)) { tries++; py += (tries % 2 ? 1 : -1) * Math.ceil(tries / 2) * sz * 1.4; }
      py -= c * 0.42;      
      if (tier === 1) py = Math.max(py, L.by + sz); py = Math.max(L.by + sz * 0.6, Math.min(L.by + c * ROWS - sz * 0.6, py)); G.boxFlash = performance.now() / 1000; if (tier < 2 && G.bigSum && performance.now() / 1000 - G.bigSum.t0 < 1.9) { const by = L.by + c * ROWS * 0.46, d = py - by; if (d > -c * 0.85 && d < c * 1.35) { const own = (Math.min(...ys) + Math.max(...ys)) / 2; py = own < by ? by - c * 0.9 : by + c * 1.4; while (G.pops.some((q) => q.t < 1.0 && Math.abs(q.y - q.t * c * 0.5 - py) < sz * 1.05 && Math.abs(q.x - px) < c * 1.5) && py < L.by + c * ROWS - sz) py += sz * 1.1; } }      
      if (tier < 2) { const pre = !clipped && w.mult > 1 ? (Number.isInteger(r.pay / w.mult) ? money(moneyOf(r.pay / w.mult)) + ' x' + w.mult : 'PULSE') : null, size = sz * (tier === 1 ? 1.5 : 1), s9 = money(moneyOf(r.pay)); let at = tagSpot(px, py, pre && pre !== 'PULSE' ? [s9, pre] : [s9], size); for (let k = 0; !at && k < 12; k++) { await wait(60); at = tagSpot(px, py, pre && pre !== 'PULSE' ? [s9, pre] : [s9], size); }
        if (!at) { G.pops = []; at = tagSpot(px, py, [s9], size) || { x: px, y: py }; } G.pops.push({ ...at, s: s9, t: 0, size, pre }); } }
    tween(380, (u) => { for (const i of r.cells) cells[i].sc = 1 + 0.07 * Math.sin(Math.PI * u); }); await wait(w.runs.length > 1 ? 240 : 170);
  }
  if (G.mwDone) { G.winT = G.capT; restBoard(); return; }
  G.winT += clipped ? G.capT - G.winT : w.pay; if (Math.abs(moneyOf(G.winT) - G.win) > 1e-6 * Math.max(1, G.win)) throw new Error('WAVE ' + moneyOf(G.winT) + ' != LINES ' + G.win);
  await wait(w.pay / 10 < 1 ? 480 : G.step ? 450 : 800);
  { for (const i of set) if (!OWN.has(cells[i].v)) G.fxs.push({ col: i % COLS, row: Math.floor(i / COLS), t0: performance.now() / 1000 }); sfx('pop', Math.min(1.6, 0.9 + 0.05 * w.n)); if (w.n > 1 && covered()) sfx('coin', 1, 0.5); } for (const i of set) { if (!OWN.has(cells[i].v)) burst(i, cells[i].v); }          
  if (keep) { for (const i of set) { cells[i].glow = 0; cells[i].sc = 1; cells[i].al = 1; } G.golds = (G.golds || []).filter((g) => !set.has(g.i)); return; }      
  G.ghosts = (G.ghosts || []).filter((g) => performance.now() / 1000 - g.t0 < g.dur); for (const i of set) G.ghosts.push({ v: cells[i].v, col: i % COLS, row: Math.floor(i / COLS), t0: performance.now() / 1000, dur: EXIT[cells[i].v] ? (12 - EXIT[cells[i].v][2]) * 0.07 + 0.1 : OWN.has(cells[i].v) ? 0.01 : 0.24 }); 
  G.golds = (G.golds || []).filter((g) => !set.has(g.i));      
  for (const i of set) { cells[i].al = 0; cells[i].glow = 0; } await wait(Math.max(40, ...[...set].map((i) => (G.ghosts.find((g) => g.col === i % COLS && g.row === Math.floor(i / COLS)) || { dur: 0 }).dur * 900)));
  
  const before = values(), f = fall(before.slice(), [...set], w.fills); if (f.bad) throw new Error(f.bad);
  const move = new Array(N).fill(0);
  for (let col = 0; col < COLS; col++) { let wr = ROWS - 1, k = 0; for (let r = ROWS - 1; r >= -1; r--) { const wall = r < 0 || before[idx(col, r)] === LOCK; if (wall) { for (; wr > r; wr--) { move[idx(col, wr)] = wr + 1 + k; k++; } wr = r - 1; continue; } if (!set.has(idx(col, r))) { move[idx(col, wr)] = wr - r; wr--; } } }
  for (let i = 0; i < N; i++) { cells[i].v = f.b[i]; cells[i].sc = 1; cells[i].al = 1; cells[i].glow = 0; cells[i].dy = -move[i]; }
  const mx = Math.max(1, ...move); setTimeout(() => sfx('land', 1, 0.5), 140 + 55 * mx); await tween(180 + 70 * mx, (u) => { for (let i = 0; i < N; i++) if (move[i]) { const q = Math.min(1, u * Math.sqrt(mx / move[i]) * 1.0); cells[i].dy = -move[i] * (1 - easeIn(q)) * 1 + (q >= 1 ? 0.06 * Math.sin((u) * 20) * (1 - u) : 0); } });
  cells.forEach((cl) => { cl.dy = 0; });
  tween(220, (u) => { const s = Math.sin(Math.PI * u) * (1 - u * 0.4); for (let i = 0; i < N; i++) if (move[i]) { cells[i].sy = 1 - 0.16 * s; cells[i].sx = 1 + 0.1 * s; } else { cells[i].sy = 1; cells[i].sx = 1; } }).then(() => cells.forEach((cl) => { cl.sx = 1; cl.sy = 1; })); await wait(160);
}
async function dropBoard(boardVals, lockedSet) {                                         
  G.ghosts = []; G.stripE = new Array(COLS).fill(0); for (let i = 0; i < N; i++) if (!lockedSet.has(i) && cells[i].v >= 0) G.ghosts.push({ v: cells[i].v, col: i % COLS, row: Math.floor(i / COLS), strip: true });
  for (let i = 0; i < N; i++) if (!lockedSet.has(i)) { cells[i].v = boardVals[i]; cells[i].al = 1; cells[i].sc = 1; cells[i].dy = -ROWS; }
  await tween(620, (u) => { for (let col = 0; col < COLS; col++) { const p = Math.max(0, Math.min(1, (u * 620 - col * 45) / 440)), e = 1 - Math.pow(1 - p, 3) + (p >= 1 ? 0.035 * Math.sin((u * 620 - col * 45 - 440) / 30) * Math.max(0, 1 - (u * 620 - col * 45 - 440) / 160) : 0); G.stripE[col] = p >= 1 ? 1 : e; for (let r = 0; r < ROWS; r++) { const i = idx(col, r); if (!lockedSet.has(i)) cells[i].dy = -ROWS * (1 - e); } } });
  for (let col = 0; col < COLS; col++) for (let r = 0; r < ROWS; r++) { const i = idx(col, r); if (!lockedSet.has(i)) cells[i].dy = 0; }
  G.ghosts = []; G.stripE = null;
}
function flyPlus(ks) { G.fly = G.fly || []; let d = 0; for (const k of ks) { G.fly.push({ x: gx(k % COLS), y: L.by + (Math.floor(k / COLS) + 0.5) * L.cell, t: -d, hit: false }); d += 0.12; } }
function signCenter() { const wide = L.kind !== 'port', lg = L.logo, w = wide ? lg.w * 0.95 : 150, h = IMG.sign ? w * IMG.sign.height / IMG.sign.width : 70; return { x: lg.x + lg.w / 2, y: (wide ? -h * 0.1 : -14) + h * 0.55 }; }
const panelOpen = () => !!(G.info || G.menu || G.autoP);
const order = () => { const mode = modeNow(), b = bet(); return { mode, bet: b, price: b * MODES[mode].cost }; };      
const lent = () => G.busy && !!G.lent;      
function autoNext() { if (!G.auto || G.busy) return; if (panelOpen()) { setTimeout(autoNext, 300); return; } playRound(); }      
let bornAt = 0;
async function askServer() {      
  const o9 = order(), r = await net.play(o9.mode, o9.bet); if (r.kind === 'round') return r;
  if (r.kind === 'open') { G.auto = false; G.lent = true; G.autoP = null; return r; }      
  const b9 = !!G.buy; G.auto = false; G.buy = null; if (r.balance !== null && r.balance !== undefined) G.balance = r.balance; if (r.kind === 'busy') { if (b9) G.note = NOTES.nobuy(); return null; }
  if (r.kind === 'low' || r.why === 'ERR_IPB') G.note = NOTES.low(); else if (OVER.has(r.why)) stopWith(r.why); else if (r.why === 'ERR_GLE') G.note = NOTES.limit(); else if (r.why === 'UNSETTLED') G.note = NOTES.open(); else G.note = r.sure ? NOTES.failed() : NOTES.asking(); return null;
}
const takeMode = (R) => { G.buy = /^BUY/.test(R.mode) ? R.mode : null; G.hot = R.mode === 'HOT_PLATE'; G.pick = R.pick; const i = BETS.findIndex((v) => Math.abs(v - R.bet) < 1e-9); if (i >= 0) G.betI = i; G.roundBet = R.bet; };
async function playRound(given = null, item = null) {      
  if (item) G.note = null; if (!G.busy) G.buy = item; const no = () => { if (!G.busy) G.buy = null; if (item && !G.note && !G.stop) G.note = NOTES.nobuy(); };      
  if (G.stop || G.wait || (REPLAY && !given)) return no(); if (!given && TOP[modeNow()] && bet() > TOP[modeNow()] + 1e-9) { G.note = NOTES.high(TOP[modeNow()]); G.auto = false; return no(); }
  if (G.busy || (!given && !lucky())) return no(); if (G.auto && !given) { const p9 = order().price; if (G.autoPrice === undefined) G.autoPrice = p9; if (Math.abs(p9 - G.autoPrice) > 1e-9) { G.auto = false; G.note = NOTES.price(); return no(); } } G.note = null; if (!given && !LIVE() && G.balance + 1e-9 < costNow()) { G.note = NOTES.low(); G.auto = false; return no(); }
  endAct(); onceMore(); G.roundBet = BETS[G.betI]; G.busy = true; G.lent = !!given || !!G.buy; if (G.lent) G.autoP = null; G.fatal = null; bornAt = performance.now(); let R = given, own = null; const wanted = G.pick, bet9 = G.betI, buy9 = !!G.buy;
  if (LIVE() && !given) { G.asked = true; own = await askServer(); if (!own) { G.busy = false; if (G.pick !== wanted) G.pick = wanted; return; } R = own.round; } const hot0 = own ? !!G.hot : null; if (R) { const back = own ? wanted : R.pick; takeMode(R); if (own) { G.betI = bet9; G.balance = own.balance; } R.back = back; }
  const before = G.bal0 = G.balance, keepPick = R ? (hot0 ? 2 : R.back) : G.pick;
  try {
     if (G.buy) G.pick = 2; const mode = modeNow(), book = R ? { id: 0, events: R.events } : pickBook(await getLib(mode)), ev = book.events; const plan = roundPlan(ev);
    if (!plan.ok) throw new Error('BAD ROUND ' + plan.errors[0]);
    G.waveNo = 0; G.waveShown = 1; G.mwDone = false; G.signNext = false; if (!ev.some((e) => e.type === 'wave' || e.type === 'bonus') && !G.turbo && !G.auto && G.actBag && !(G.actIn > 1)) { warm(IMG['act2_' + G.actBag[0]]); warm(IMG.act2_fly); warm(IMG.act2_flyin); } if (ev.some((e) => e.type === 'bonus')) { for (const k of Object.keys(IMG)) if (/^act2_/.test(k)) release(IMG[k]); ready(/^sg|^sign|^hotSign|^scrN|^bgNight|^fwheel|^fcabin|^lever/, true); } G.climb = 0; G.wheelA = G.wheelA || 0; G.hurry = 1; G.scLvl = 0; G.awnSeen = 0; G.scenePend = null; G.winHold = null; { const en = ev.find((e) => e.type === 'end'); const pr = (G.buy || G.hot) ? costNow() : 0; G.calm = pr > 0 && en && moneyOf(en.win) < pr; G.lowP = !!G.buy && en && moneyOf(en.win) < pr * 1.5; G.priceNow = pr; G.holdBig = !ev.some((e) => e.type === 'bonus') && en && moneyOf(en.win) >= bet() * 10; G.winVis = 0; } G.nightWait = false; G.dark = 0; G.rid = (G.rid || 0) + 1; G.payUntil = 0; G.bonusDue = false; G.bonusSevens = ev.some((e) => e.type === 'bonus') && (ev.find((e) => e.type === 'board') || {}).sevens >= 3; if (!R) G.balance -= costNow(); G.win = 0; G.winMax = 0; G.winRamp = null; G.winWarned = false; G.winT = 0; G.capT = (ev.find((e) => e.type === 'end') || {}).maxWin ? ev.find((e) => e.type === 'end').win : Infinity; G.bonus = false; G.chain = null; G.step = null; G.bulbs = 0; G.last = { id: book.id, mode };
    G.fresh = false; G.litBulb = null; const bd0 = ev.find((e) => e.type === 'board'); if (bd0) { await spinReels(bd0.cells, !ev.some((e) => e.type === 'wave' || e.type === 'bonus'), ev.some((e) => e.type === 'wave')); if (!ev.some((e) => e.type === 'bonus') && bd0.cells.some((v, i) => v === SEVEN && i % COLS === G.pick)) G.litBulb = G.pick; } else { cells.forEach((cl, k) => { if (cl.v === LOCK) cl.v = (k * 3 + 1) % 5; cl.sc = 1; }); sfx('bonus', 0.8, 1); await wait(700); }      
    let i = ev.findIndex((e) => e.type === 'board') + 1;
    while (ev[i] && ev[i].type === 'wave' && G.winT < G.capT) { const wv = ev[i], bnk = ev.find((e) => e.type === 'bonus'), keep = !!(G.bonusSevens && bnk && !(ev[i + 1] && ev[i + 1].type === 'wave') && wv.runs.every((r) => r.cells.every((k) => cells[k].v === SEVEN && (bnk.locks || []).includes(k)))); G.signNext = !bnk && !(ev[i + 1] && ev[i + 1].type === 'wave') && !G.calm && moneyOf(G.winT + wv.pay) >= bet() * (G.hot ? 20 : 10); await runWave(wv, 1, keep); G.signNext = false; G.bulbs = Math.min(5, ev[i].n); if (ev[i].n >= 5 && ev.some((e) => e.type === 'bonus')) { sfx('coin', 1.8, 1); sfx('lock', 1.6, 0.8); } else if (G.bulbs <= 5) sfx('lock', 0.8 + 0.1 * G.bulbs, 0.4); i++; }
    if (!(ev.some((e) => e.type === 'bonus') && !G.bonusSevens && !G.buy)) G.chain = null; await wait(300);
    if (!ev.some((e) => e.type === 'bonus') && G.win >= bet() * (G.hot ? 20 : 10) && !G.calm) {                    
      G.payUntil = performance.now() / 1000 + 6; G.winBefore = 0; G.finShown = 0; G.fin = { t0: performance.now() / 1000, dur: 3.25, to: G.win, base: true }; sfx('bonus', 1, 0.8);
      { const rid = G.rid; for (let q = 0; q < 7; q++) setTimeout(() => { if (G.rid !== rid || !celebrateOK()) return; burst(Math.floor(Math.random() * 25), q % 5); G.shake = { t0: performance.now() / 1000, amp: 2 }; }, 400 + q * 300); }
      await wait(3800); G.fin = null; G.holdBig = false;
    }
    if (ev.some((e) => e.type === 'bonus')) {
      await need(NIGHTSET); need(/^jug/);
      const bn = ev.find((e) => e.type === 'bonus'); G.cause = { s: G.bonusSevens ? '3 SEVENS!' : '5 WAVES!', t0: performance.now() / 1000, cells: G.bonusSevens ? (bn.locks || []) : [] }; if (!G.bonusSevens) G.bulbs = 5; if (G.bonusSevens) { await wait(400); G.banner = { s: 'HOT SEVENS', t0: performance.now() / 1000 }; await wait(1200); } else if (G.buy) await wait(1000); else {      
        G.bonusBulb = 1; G.signPop = performance.now() / 1000; sfx('lock', 1.5, 0.9); await wait(750); G.spark = { t0: performance.now() / 1000 }; sfx('coin', 1.7, 1); await wait(620); G.spark = null; sfx('bonus', 1.1, 0.8); G.banner = { s: 'HOT SEVENS', t0: performance.now() / 1000 }; await wait(500); G.chain = null; G.bonusBulb = 0; await wait(500); }
      G.winBefore = G.win; G.lastMult = 1; G.stepMult = 1; G.waveShown = 1; G.sevenMax = 0; G.sevenWarn = 0; G.nightWait = false; G.revHold = true; G.nightRev = 0; G.bonusOver = false; G.bonus = true; G.banner = G.banner || { s: 'HOT SEVENS', t0: performance.now() / 1000 }; sfx('bonus'); tween(900, (u) => { G.dark = 0.55 * u; });      
      const locks = new Set(bn.locks || []);
      await wait(1700); toucan('pull');      
      await wait(260); sfx('tap', 0.8, 0.6); await wait(500); sfx('land', 0.8, 0.8); sfx('bonus', 1, 0.9); G.nightRev = 0; G.revHold = false; tween(500, (u) => { G.dark = 0.55 * (1 - u); }); G.banner.out = performance.now() / 1000;      
      await wait(740);
      await wait(250);
      for (const k of locks) { cells[k].v = LOCK; cells[k].sc = 1.7; sfx('lock', 1, 1); G.shake = { t0: performance.now() / 1000, amp: L.cell * 0.04 }; flyPlus([k]); tween(240, (u) => { cells[k].sc = 1.7 - 0.7 * u; }); await wait(300); G.stepMult = G.lastMult = (G.stepMult || 1) + 2; G.signPop = performance.now() / 1000; }   
      await wait(350); G.banner = null;
      const lastStepEv = ev.filter((x) => x.type === 'step').slice(-1)[0];
      for (const e of ev.filter((x) => x.type === 'step')) {
        if (G.winT >= G.capT) break; if (e === lastStepEv && L.kind === 'port') slowly(IMG.scr);      
        G.hurry = 1; G.step = { n: e.n, mult: e.mult, prev: G.lastMult || G.stepMult || 1, landed: false }; const lockedBefore = new Set(cells.map((cl, k) => (cl.v === LOCK ? k : -1)).filter((k) => k >= 0));
        await dropBoard(e.board, lockedBefore);
        if (e.newLocks.length) sfx('lock'); flyPlus(e.newLocks); for (const k of e.newLocks) { cells[k].v = LOCK; cells[k].sc = 1.3; } if (e.newLocks.length) await tween(320, (u) => { for (const k of e.newLocks) cells[k].sc = 1.3 - 0.3 * u; });
        G.stepMult = e.mult; G.step.landed = true; if (e.newLocks.length) await wait(200);
        await runChain(e.waves, e.mult, e === lastStepEv); await wait(60);
      }
      G.hurry = 1; G.step = null; G.chain = null;
      if (G.mwDone) { G.bonusOver = true; G.payUntil = Math.max(G.payUntil || 0, performance.now() / 1000 + 1); toucan('cheer'); await wait(900); } else {      
      const total = G.win - (G.winBefore || 0); if (!covered()) G.calm = G.lowP = true; if (L.kind === 'port') slowly(IMG.scr); G.finShown = 0; G.bonusOver = true; G.fin = { t0: performance.now() / 1000, dur: G.calm ? 2.6 : 3.4, to: total }; if (total >= (G.buy ? G.priceNow * 10 : bet() * (G.hot ? 50 : 25))) G.shower = { t0: performance.now() / 1000 + 0.15, dur: 3.6 }; sfx('bonus', G.calm ? 0.5 : 1, 0.8);
      if (!G.lowP) { const rid = G.rid; for (let q = 0; q < 8; q++) { setTimeout(() => { if (G.rid !== rid || !celebrateOK()) return; burst(Math.floor(Math.random() * 25), 5); G.shake = { t0: performance.now() / 1000, amp: 2 }; }, 500 + q * 280); } }
      await wait(3400); G.fin = null; }
    }
    const end = ev.find((e) => e.type === 'end'); const expect = moneyOf(end.win);
    if (Math.abs(G.win - expect) > 1e-6 * Math.max(1, expect)) throw new Error(`SHOWN ${G.win} != BOOK ${expect}`);
    if (G.win === 0 && !G.lossSaid) lossTold();
    if (!R) G.balance += G.win; G.log.push({ id: book.id, mode, win: end.win / 10 }); if (G.log.length > 200) G.log.shift(); if (G.buy) { G.buy = null; if (keepPick !== G.pick) { restBoard(); G.dimOn = false; cells.forEach((cl) => { cl.dy = -ROWS - 0.3; }); await tween(420, (u) => { cells.forEach((cl, i) => { cl.dy = -(ROWS + 0.3) * (1 - Math.min(1, u * 1.25 - 0.05 * (i % COLS))) ** 2; }); }); cells.forEach((cl) => { cl.dy = 0; }); sfx('land', 1, 0.5); await wait(160); setPick(keepPick); } } G.climb = 0; G.rounds++; await wait(G.act ? 250 : 700); G.bonus = false; G.bulbs = 0; G.nightRev = 1; G.revHold = false; G.bonusDue = false; G.payUntil = 0;
  } catch (err) {      
    G.fatal = String(err.message || err); console.warn('round failed: ' + G.fatal); if (!/abort|fetch|HTTP|JSON/i.test(G.fatal)) console.error(err);
    G.balance = before; G.auto = false; G.buy = null; G.scene = null; G.roof = null; G.winHold = null; G.winRamp = null; G.fin = null; G.banner = null; G.win = 0; G.winMax = 0; G.mwDone = false; G.spinning = G.spinning.map(() => false); restBoard(); if (keepPick !== G.pick) { G.pick = keepPick; } G.note = NOTES.failed(); }
  if (R && LIVE()) { const s = await net.settle(R); if (s.balance !== null) G.balance = s.balance; if (!s.ok) { G.auto = false; if (OVER.has(s.why)) stopWith(s.why); else G.note = NOTES.open(); } else if (G.fatal && G.note) G.note = { lines: [['ROUND FINISHED', 1], ['YOUR BALANCE IS UP TO DATE.']] }; }      
  if (J.minimumRoundDuration > 0 && !REPLAY) { const left = bornAt + J.minimumRoundDuration - performance.now(); if (left > 0) await new Promise((q) => setTimeout(q, left)); }
  if (own && own.kind === 'open') { if (!hot0 && G.pick !== keepPick) setPick(keepPick); if (buy9 && !own.arrived && !G.note && !G.stop) G.note = NOTES.first(/^BUY/.test(R.mode)); }
  if (hot0 !== null) { G.hot = hot0; if (hot0) G.pick = 2; } G.busy = false; if (REPLAY) { G.hot = RP.round.mode === 'HOT_PLATE'; G.rep = 'end'; return; }
  if (G.auto) G.auto = Math.max(0, G.auto - 1) || false;      
  if (+dev('auto') > 0 && G.rounds < +dev('auto') && !G.fatal) setTimeout(playRound, 300);
  else if (G.auto && !G.fatal) setTimeout(autoNext, 500);
}
SETS = true; started(); setInterval(() => { if (!G.busy && !G.scene && !document.hidden) look(1); tidy(); check(); }, 1500); guard(canvas, () => (G.wait ? {} : { bet: BETS[G.betI], cur: money(0), bal: G.busy ? G.bal0 : G.balance }), () => { G.auto = false; G.autoP = null; G.menu = null; }); 

{ const a = await START, was = back(); G.wait = a.kind === 'fatal';
  if (a.kind === 'demo') { if (!DEMO) stopWith('NO_SERVER'); else if (was) { G.balance = was.bal; const i = BETS.indexOf(was.bet); if (i >= 0) G.betI = i; } }
  else if (a.kind === 'fatal') stopWith(a.why);
  else { setCurrency(a.currency); if (a.social) setSocial(true); G.pagesOf = null;
    if (a.kind === 'replay') { RP = a; BETS.splice(0, BETS.length, a.amount); G.betI = 0; takeMode(a.round); G.buy = null; G.touched = true; G.rep = 'start'; }
    else { J = a.jurisdiction || {}; TOP = a.top || {}; BETS.splice(0, BETS.length, ...a.levels); G.betI = a.level; G.balance = a.balance; if (J.disabledTurbo) G.turbo = false; if (was && !a.open && was.cur === money(0)) { const i = BETS.findIndex((v) => Math.abs(v - was.bet) < 1e-9); if (i >= 0) G.betI = i; } if (a.open) setTimeout(() => { if (G.asked || G.busy || !net.open) return; net.play(a.open.mode, a.open.bet).then((r) => { if (r.kind === 'open') { G.balance = r.balance; playRound(r.round); } }); }, 900); } }
}

