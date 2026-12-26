

import { COLS, ROWS, N, LOCK, BOLT, LADDER, LADDER_BONUS, roundPlan } from './cast.js';
import { qs, API, RGS_ON, REPLAY, DEV, NO_SESSION, curCode, post, replayRound, money, say, social, setSocial, setCurrency } from './money.js';
const HOOKS = {};

const canvas = document.getElementById('c'), ctx = canvas.getContext('2d'), CTX = ctx;
{ const di = ctx.drawImage.bind(ctx); ctx.drawImage = function (im, ...r) { if (HOOKS.__plantWeak && HOOKS.__sceneImgs && HOOKS.__sceneImgs.has(im)) ctx.globalAlpha = 0.8; if (ctx.globalAlpha < 0.999 && !HOOKS.__lightPass && HOOKS.__sceneImgs && HOOKS.__sceneImgs.has(im)) { HOOKS.__weak = (HOOKS.__weak || 0) + 1; (HOOKS.__weakLog = HOOKS.__weakLog || []).push(String(+ctx.globalAlpha.toFixed(2))); } return di(im, ...r); }; }   
const COST = { BASE_REEL1: 1, BASE_REEL2: 1, BASE_REEL3: 1, BASE_REEL4: 1, BASE_REEL5: 1, STORM_REEL1: 2.5, STORM_REEL2: 2.5, STORM_REEL3: 2.5, STORM_REEL4: 2.5, STORM_REEL5: 2.5, STORM: 2.5, TEMPLE_BUY: 60, TEMPLE_MAX: 200 };
const PICKS = [{ piece: 5, mode: 'BASE_BOLT', need: 9, name: 'BOLT' }, { piece: 4, mode: 'BASE_TRIDENT', need: 8, name: 'TRIDENT' }, { piece: 2, mode: 'BASE_WREATH', need: 7, name: 'WREATH' }];
const TALLY_ORDER = [5, 4, 2, 3, 1, 0];

const FONT = '"ThunderInk",sans-serif';
try { const f = new FontFace('ThunderInk', 'url(./fonts/ThunderInk.ttf)'); let late = false; await Promise.race([f.load().then(() => { document.fonts.add(f); if (late) resize(); }), new Promise((q) => setTimeout(() => { late = true; q(); }, 12000))]); } catch (e) { console.error('font failed', e); }


const img = {};

const ANIM = { 1: 'lyre', 2: 'wreath', 3: 'helmet', 4: 'trident', 5: 'bolt', 0: 'column' };
const ANIM_FPS = 15, ANIM_SCALE = 1.3;

const animTier = (pay) => (pay >= 80 ? 2 : pay >= 20 ? 1 : 0);
const animSeq = (tier) => tier === 0 ? [[0, 70], [1, 70], [2, 70], [3, 70], [10, 70], [11, 70]] : tier === 1 ? [...Array(12).keys()].map((k) => [k, 1000 / ANIM_FPS]) : [...Array(12).keys()].map((k) => [k, k === 8 ? 380 : 92]);
const animDur = (tier) => animSeq(tier).reduce((t, f) => t + f[1], 0);
const animFrame = (age, tier) => { let t = age * 1000; for (const [k, d] of animSeq(tier)) { if (t < d) return k; t -= d; } return animSeq(tier).slice(-1)[0][0]; };
const ANIMC = Object.fromEntries(['helmet:1.3', 'bolt:1.15', 'trident:1.15', 'wreath:1.22', 'lyre:1.25', 'column:1.18'].map((e) => { const [k, v] = e.split(':'); return [k, { cw: 448, ch: 518, scale: +v }]; }));   
const CLOUDS = [0, 1, 2, 3, 4, 5];
const PAINTED_ANIM = new Set(['bolt', 'helmet']);   
const hasAnim = (v) => !!img['an_' + ANIM[v]] && PAINTED_ANIM.has(ANIM[v]);
const SKY = { strike: null, next: 3, t0: -9, x: 0.5, flip: false };   

const RETIRED = {"bar_slab.png":[200,50],"bg_bonus.jpg":[128,192],"anim_strike.webp":[120,160],"bg_wide_bonus.jpg":[209,118],"bar_big.png":[79,80],"bg_wide_base.jpg":[209,118],"btn_round.png":[48,49],"bg_open.jpg":[128,192],"bg_base.jpg":[128,192],"t_bg2_open.jpg":[128,192],"t_bg2.jpg":[128,192],"sky_clean.jpg":[128,192],"god_laugh.webp":[128,192],"god_open.webp":[128,192],"god_roar.webp":[128,192],"god_impressed.webp":[128,192],"god_angry.webp":[128,192],"god_amused.webp":[128,192],"god_closed.webp":[128,192],"cloud_0.webp":[57,27],"cloud_1.webp":[57,43],"cloud_2.webp":[36,24],"cloud_3.webp":[43,41],"cloud_4.webp":[72,27],"cloud_5.webp":[35,22],"bar_ringA.png":[39,40],"bar_ringB.png":[39,40],"bar_wide.png":[68,32],"bar_stone.png":[31,32],"t_arm_up.webp":[58,86],"t_arm_mid.webp":[58,86],"t_arm_thrown.webp":[58,86],"t_fingers.webp":[58,86]};
const TW_LIST = ['shut_ahh', 'ahh_choo', 'choo_mop', 'mop_mid', 'mid_shut', 'shut_hic', 'shut_halfwet', 'halfwet_wet', 'wet_wetup', 'shut_yawn', 'shut_curl', 'curl_hic', 'shut_sheepish', 'grit_fizz', 'fizz_brow', 'roar_grit'];
const LOADS = { all: 0, done: 0, t0: performance.now(), el: document.getElementById('load') }, loadStep = () => { LOADS.done++; const b = LOADS.el && LOADS.el.querySelector('b'); if (b) b.style.setProperty('--p', (3 + 94 * LOADS.done / Math.max(1, LOADS.all)).toFixed(1) + '%'); };
function loadOver() {    
  const el = LOADS.el; if (!el) return; LOADS.el = null; const b = el.querySelector('b'); if (b) b.style.setProperty('--p', '100%'); if (HOOKS.__noload || LOADS.skip) { el.remove(); return; }
  const at = Math.max(120, 1450 - (performance.now() - LOADS.t0)), T = [], step = (ms, f) => T.push(setTimeout(f, at + ms)); el.addEventListener('pointerdown', () => { T.forEach(clearTimeout); el.remove(); });
  step(0, () => el.classList.add('w1')); step(360, () => el.classList.remove('w1')); step(500, () => el.classList.add('shut')); step(820, () => el.classList.add('gone')); step(1150, () => el.remove()); }    
if (LOADS.el) LOADS.el.addEventListener('pointerdown', () => { LOADS.skip = true; });
 
const LATE = /^(god_tw_|mo_|max_|tp_|brk_|pt_|an_|lyre_|pl_(bronze|silver|gold)$|god_(mop|mid|choo|hic|wet|halfwet|wetup|yawn|curl|fizz|sheepish|laugh)$|(bird|coins|chunks|raincloud|board_sky_lit|t_bg2o)$)/, REST = { q: [], done: false, wait: false, p: null };
const load = (k, src) => (LATE.test(k) ? (REST.q.push([k, src]), Promise.resolve()) : (LOADS.all++, load0(k, src).then(loadStep)));
function loadRest() { const next = async () => { while (REST.q.length) { const [k, src] = REST.q.shift(); await load0(k, src); } }; REST.p = Promise.all([1, 2, 3, 4, 5, 6].map(next)).then(() => { REST.pics = true; return new Promise((go) => { REST.go = go; setTimeout(go, 6000); }); }).then(() => { REST.done = true; if (!muted) fetchSounds(); }); }    
const load0 = (k, src) => new Promise((res) => { const rt = RETIRED[src.split('/').pop()]; if (rt) { const c = document.createElement('canvas'); c.width = rt[0]; c.height = rt[1]; img[k] = c; res(); return; } const i = new Image(); i.onload = () => { img[k] = i; res(); }; i.onerror = () => res(); setTimeout(res, 20000);     i.src = src; });
await Promise.all([...Array(7).keys()].map((i) => load('s' + i, `./art/s${i}.webp`)).concat([load('sky', './art/sky_clean.jpg'), load('god_wide', './art/god_wide.jpg'), load('sky_tall', './art/sky_tall.webp'), load('choice_beam', './art/choice_beam.webp'), load('cloud_lilac', './art/cloud_lilac.webp'), ...['roof', 'roofl', 'col', 'coll', 'step', 'stepl'].map((k) => load('tp_' + k, `./art/tp_${k}.webp`)), load('bank_wide', './art/bank_wide.webp'), load('bank_tall', './art/bank_tall.webp'), load('bird', './art/bird.webp'), load('raincloud', './art/raincloud.webp'), ...TW_LIST.flatMap((p) => [1, 2].map((n) => load('god_tw_' + p + '_' + n, `./art/tw_${p}_${n}.webp`))), ...['wide_dark', 'wide_lit', 'tall_dark', 'tall_lit', 'wide_strain', 'tall_strain'].map((n) => load('max_' + n, `./art/max_${n}.webp`)), ...['mop', 'mid', 'choo', 'hic', 'wet', 'halfwet', 'wetup', 'yawn', 'curl', 'fizz', 'sheepish'].map((n) => load('god_' + n, `./art/god_${n}.webp`)), load('sky_calm', './art/sky_calm.jpg'), load('mo_rest', './art/mo_rest.webp'), load('mo_grin', './art/mo_grin.webp'), load('mo_roar', './art/mo_roar.png'), load('mo_laugh', './art/mo_laugh.png'), load('mo_smile', './art/mo_smile.png'), load('mo_smileg', './art/mo_smileg.png'), ...['shut', 'brow', 'grit', 'grin', 'roar', 'laugh', 'impressed', 'squint', 'ahh'].map((n) => load('gf_' + n, `./art/godf_${n}.webp`)), load('bar_land_frame', './art/bar_land_frame.webp'), load('god_wide_mask', './art/god_wide_mask.jpg'), ...['column', 'helmet', 'trident', 'lyre', 'bolt'].map((n) => load('brk_' + n, `./art/brk_${n}.webp`)), load('coins', './art/coins.webp'), load('board_sky', './art/board_sky.jpg'), load('board_sky_lit', './art/board_sky_lit.jpg'), load('t_bg2', './art/t_bg2.jpg'), load('t_bg2o', './art/t_bg2_open.jpg'), load('bar_buttons', './art/bar_buttons.webp'), load('bar_ring', './art/bar_ring.webp'), load('bar_field', './art/bar_field.webp'), load('cloud_far', './art/cloud_far.jpg'), load('cloud_near', './art/cloud_near.jpg'), load('god_laugh', './art/god_laugh.webp'), load('plate_bronze', './art/plate_bronze.webp'), ...[0, 1, 2, 3, 4].map((i) => load('bolt' + i, `./art/bolt${i}.webp`)), ...['cap', 'up', 'lo', 'base', 'dust0', 'dust1', 'dust2', 'ring', 'leaf0', 'leaf1', 'leaf2', 'leaf3', 'leaf4', 'leaf5', 'leaf6', 'leaf7', 'leaf8', 'leaf9', 'berry0', 'berry1', 'thead', 'tshaft', 'splash', 'drop'].map((n) => load('pt_' + n, `./art/pt_${n}.webp`)), ...['closed', 'open', 'angry', 'amused', 'roar', 'impressed'].map((n) => load('god_' + n, `./art/god_${n}.webp`)), load('lyre_body', './art/lyre_body.webp'), load('lyre_strings', './art/lyre_strings.webp'), load('chunks', './art/chunks.webp'), load('bg', './art/bg_base.jpg'), load('bgb', './art/bg_bonus.jpg'), load('ic_turbo', './art/ic_turbo.webp'), load('ic_turbo_on', './art/ic_turbo_on.webp'), load('ic_auto', './art/ic_auto.webp'), load('ic_auto_on', './art/ic_auto_on.webp'),    load('t_arm_up', './art/t_arm_up.webp'), load('t_arm_mid', './art/t_arm_mid.webp'), load('t_arm_thrown', './art/t_arm_thrown.webp'), load('t_fingers', './art/t_fingers.webp'), load('t_bolt', './art/t_bolt.webp'),    load('bgw', './art/bg_wide_base.jpg'), load('bgwb', './art/bg_wide_bonus.jpg'), load('logo', './art/logo.webp'), load('bgo', './art/bg_open.jpg'), load('btn_round', './art/btn_round.png')].concat(['slab', 'wide', 'mid', 'ringA', 'ringB', 'stone', 'big'].map((n) => load('bar_' + n, `./art/bar_${n}.png`))).concat(CLOUDS.map((n) => load('cl' + n, `./art/cloud_${n}.webp`))).concat(['entry', 'bronze', 'silver', 'gold'].map((n) => load('pl_' + n, `./art/pl_${n}.webp`))).concat(['strike', 'lockbreak'].map((n) => load('an_' + n, `./art/anim_${n}.webp`))).concat(Object.values(ANIM).filter((n) => PAINTED_ANIM.has(n)).map((n) => load('an_' + n, `./art/anim_${n}.webp`)))));
const BM = {"wide": {"w": 545, "h": 258, "face": [34, 33, 477, 183]}, "mid": {"w": 401, "h": 251, "face": [44, 40, 319, 169]}, "ringA": {"w": 311, "h": 316, "face": [42, 44, 227, 230]}, "ringB": {"w": 312, "h": 318, "face": [42, 44, 229, 230]}, "stone": {"w": 251, "h": 258, "face": [50, 52, 151, 151]}, "big": {"w": 633, "h": 640, "face": [75, 73, 480, 491]}}; loadRest();


const BETS = [0.1, 0.2, 0.4, 0.6, 0.8, 1, 2, 4, 6, 8, 10, 20, 50, 100];
const G = { jur: {}, modeMax: {}, betI: 5, balance: 1000, win: 0, busy: false, turbo: false, auto: 0, pick: 0, special: DEV && COST[qs.get('mode')] > 1 ? qs.get('mode') : null,
  chain: 0, mult: 0, fav: -1, need: 9, favNeed: 8, pops: [], parts: [], flash: 0, shake: 0, bolts: [], callout: null, locks: -1, strike: 0, bonus: false, toast: null, fatal: false, shownTenths: 0, check: null, t: 0 };
const bet = () => BETS[G.betI];
const winTxt = () => (G.down ? '-' : money(winDisp()));
const balTxt = () => (G.down ? '-' : money(G.balance)), betTxt = () => (G.down ? '-' : money(bet()) + (G.special === 'STORM' ? ' X2.5' : ''));   
const autoSum = (n, b, c) => ({ each: Math.round(b * c * 1e8) / 1e8, all: Math.round(b * c * n * 1e8) / 1e8 });   
const order = () => ({ amount: Math.round(bet() * API), mode: modeNow() });   
const dropBuy = () => { if (G.once) G.special = null; G.once = false; };
const barPrice = () => { G.shown = G.down ? null : { amount: Math.round(bet() * API), mode: (G.special === 'STORM' ? 'STORM_REEL' : 'BASE_REEL') + ((G.reel >= 0 ? G.reel : 2) + 1) }; };   
const samePrice = (a, b) => !!a && !!b && a.amount === b.amount && a.mode === b.mode;
const modeNow = () => { const r = (G.reel >= 0 ? G.reel : 2) + 1; return G.special === 'STORM' ? 'STORM_REEL' + r : G.special || 'BASE_REEL' + r; };
const cells = Array.from({ length: N }, (_, i) => ({ v: (i * 7 + Math.floor(i / COLS) * 3) % 6, dy: 0, sx: 1, sy: 1, a: 1, rot: 0, hot: 0, win: false, ph: Math.random() * 6.28 }));
const values = () => cells.map((c) => c.v);


let W = 0, H = 0, DPR = 1, Lo = {}, LoN = {}, LoT = null;
 
function templeLayout(N) {
  if (!N.portrait) return null; const bot = N.land ? N.sky : H - N.barH - 2, Tw = N.land && !N.mini ? Math.min(stage().w * 0.56, bot * 1.13) : N.land ? Math.min(W * 0.5, bot * 1.06) : W, k = Tw / 820, vy = N.land ? 0.84 : H >= 760 ? 1.12 : 1.04, roof = 218 * k * vy, st = N.mini ? 5 : N.land ? 27 : 26;
  const top0 = N.land ? (N.mini ? 1 : -roof * 0.285) : Math.max(70, H * 0.108), cell = Math.min(N.land && !N.mini ? (W / H < 1.5 ? (Tw * 0.98 - 2 * 118 * k) / COLS * 1.02 : 999) : N.land ? (Tw * 0.98 - 2 * 118 * k) / COLS * 1.02 : W * 0.172, (bot - st - top0 - roof - 3) / ROWS), y0 = bot - st - 3 - cell * ROWS - roof, cw = Math.max(140 * k, N.land ? 0 : 60), side = (Tw - cell * COLS) / 2, off = N.land ? -22 * k : Math.max(0, Math.min(cw * 0.44, cw * 0.82 - side + 3));
  const X = !N.land || N.mini ? 0 : Math.max(16, stage().x + stage().w * 0.36 - Tw / 2); return { ...N, ...(N.land && !N.mini ? { cx: X + Tw / 2, sw: Tw * 0.86 } : {}), xw: 1, X, cell, bx: X + side, by: y0 + roof + 2, sky: N.land ? N.sky : y0 + roof + 2, T: { Tw, k, rx: N.land ? 6 : -Tw * 0.05, rw: N.land ? Tw - 8 : Tw * 1.1, tuck: N.mini ? 3 : 5, y0, roof, yb: y0 + roof, bot, st, cw, off, vy } };
}
function applyLo() { const t = G.tk || 0; Lo = !LoT || t <= 0 ? LoN : t >= 1 ? LoT : { ...LoN, T: LoT.T, cell: LoN.cell + (LoT.cell - LoN.cell) * t, xw: (LoN.xw || 1) + ((LoT.xw || 1) - (LoN.xw || 1)) * t, bx: LoN.bx + (LoT.bx - LoN.bx) * t, by: LoN.by + (LoT.by - LoN.by) * t, sky: LoN.sky + (LoT.sky - LoN.sky) * t }; }
 
const PF = { lv: 0, n: 0, from: 0, gaps: [], draw: [], took: [], touched: false }, PFDPR = [2.5, 2, 2, 2]; for (const e of ['pointerdown', 'keydown']) window.addEventListener(e, () => { PF.touched = true; }, { capture: true, passive: true });
const meanOf = (a) => a.reduce((p, v) => p + v, 0) / Math.max(1, a.length);
const PRB = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true }), flushed = () => { PRB.drawImage(canvas, 0, 0, 1, 1, 0, 0, 1, 1); PRB.getImageData(0, 0, 1, 1); };    
function perfTick(ms) { G.pic = (G.pic || 0) + 1; PF.gaps.push(ms); if (PF.gaps.length > 120) PF.gaps.shift(); if (PF.draw.length > 120) PF.draw.shift(); PF.probe = false;
  if (HOOKS.__fixq || !REST.done || !PF.touched || document.hidden || ms > 250) { PF.n = 0; return; } if (G.busy) G.quietT = G.t; if (!PF.from) PF.from = G.pic + 90; if (G.pic < PF.from) return;
   
  if (G.pic % 15 === 0) { const g = PF.gaps.slice(-60), even = g.filter((v) => v > 28 && v < 39).length >= g.length * 0.84; PF.miss = !even && (meanOf(g) > 20 || g.filter((v) => v > 34).length > g.length * 0.1); PF.fast = meanOf(g) < 18.5; if (!PF.miss) PF.took = []; }
  PF.probe = !!PF.miss && G.pic % 17 === 0;    
  if (PF.miss && PF.took.length >= 5) { const mid = PF.took.slice().sort((a, b) => a - b)[2]; PF.done = mid; PF.took = []; if (mid > 14 && PF.lv < 3) { PF.lv++; PF.up = G.t; PF.miss = false; PF.from = G.pic + 60; if (PFDPR[PF.lv] < DPR) resize(); } }
  else if (PF.lv && !PF.back && PF.fast && !G.busy && !G.menu && G.t - PF.up > 10 && G.t - (G.quietT || 0) > 10) { PF.back = true; PF.lv--; PF.from = G.pic + 60; if (PFDPR[PF.lv] > DPR) resize(); } }    
const stage = () => { const w = Math.min(W, H * 1.95); return { x: (W - w) / 2, w }; };
function resize() {
  for (const v of BAKE.values()) if (v.c) v.c.width = v.c.height = 0; BAKE.clear(); DPR = Math.min(PFDPR[PF.lv], window.devicePixelRatio || 1); W = canvas.clientWidth; H = canvas.clientHeight;
  canvas.width = Math.round(W * DPR); canvas.height = Math.round(H * DPR);
  const portrait = W / H < 0.9, mini = H < 340, land = !portrait;
  const barH = portrait ? H * 0.2 : mini ? 58 : Math.max(60, H * 0.14);
  const lab = 34;   
  if (portrait) {
    
    const bH0 = Math.round((W - 8) / 2.0950) + 6, chipH = Math.max(34, H * 0.052), top = H * 0.185 + chipH + 20, c0 = Math.min(W * 0.97 / COLS, (H - bH0 - top - 6) / ROWS), bH = bH0 + (Math.round(Math.max(0, Math.min(20, H - bH0 - top - 6 - c0 * 0.955 * ROWS)))), cell = Math.min(W * 0.97 / COLS, (H - bH - top - 6) / ROWS), bw = cell * COLS;
    Lo = { portrait, mini, sky: 0, sw: W, cx: W / 2, barH: bH, cell, bx: (W - bw) / 2, by: top + Math.max(0, (H - bH - top - 6 - cell * ROWS) / 2), chipH, logo: { x: W * 0.2, y: 4, h: Math.max(38, H * 0.06) } }; Lo.sky = Lo.by;
  } else if (land) {
     
    const bH2 = Math.round(Math.max(mini ? 56 : 66, H * (mini ? 0.19 : 0.163))), band = mini ? 23 : Math.max(34, H * 0.074), chipH = Math.max(mini ? 20 : 24, Math.min(44, H * (mini ? 0.05 : 0.056))), by = band + chipH + (mini ? 8 : 7), cell = Math.min((H - bH2 + (mini ? -4 : -9) - by) / ROWS, W * 0.36 / COLS), bw = cell * COLS, bx = Math.max(6, W * (mini ? 0.14 : 0.132)), lh = Math.max(24, Math.min(H * 0.17, bx * 0.5));
    Lo = { portrait: true, land: true, mini, barH: bH2, cell, bx, by, chipH, band, sky: H - bH2, sw: bw + 2 * bx, cx: bx + bw / 2, logo: { x: Math.max(40, bx * 0.5), y: 3, h: lh } };
  } else {
    const cell = (H - barH - lab) / ROWS, bw = cell * COLS, bx = W / 2 - bw / 2, lw = Math.max(80, bx - 12), lh = Math.min(H * 0.3, lw * 0.5);
    Lo = { portrait, mini, barH, cell, bx, by: 4, logo: { x: lw / 2 + 6, y: 2, h: lh }, tally: { x: 6, y: lh + 6, w: lw, h: H - barH - lh - 10, cols: 3, rows: 2 }, side: { x: bx + bw + 12, w: W - bx - bw - 18 } };
  }
  if (mini) { const by = 28, cell = (H - Lo.barH - 5 - by) / ROWS, xw = Math.max(1, W * 0.345 / COLS / cell), bx = W * 0.212, bw = cell * COLS * xw; Lo = { ...Lo, big: true, chipH: 19, cell, xw, bx, by, sw: bw + 2 * bx, cx: bx + bw / 2, logo: { x: W * 0.106, y: 4, h: 33 } }; }
  if (land && !mini) {   const st = stage(), bH2 = Math.round(Math.max(58, H * 0.13)), chipH = Math.max(22, Math.min(46, H * 0.05)), by0 = 9 + chipH + 6, room = (H - bH2 - 8 - by0) / ROWS, cell = Math.min(room, st.w * 0.1), by = by0 + (room - cell) * ROWS * 0.5;
    { const xw = Math.max(1, Math.min(1.16, st.w * 0.362 / COLS / cell)), bx = st.x + st.w * 0.212, bw = cell * COLS * xw, lh = st.w * 0.079; Lo = { ...Lo, big: true, barH: bH2, sky: H - bH2, chipH, cell, xw, bx, by, sw: bw + 2 * bx, cx: bx + bw / 2, logo: { x: st.x + st.w * 0.104, y: by + 6, h: lh } }; } }
  LoN = Lo; LoT = templeLayout(LoN); applyLo();
}
const reelW = () => Lo.cell * (Lo.xw || 1), reelX = (i) => Lo.bx + i * reelW();    
const cellXY = (i) => [reelX((i % COLS) + 0.5), Lo.by + Math.floor(i / COLS) * Lo.cell + Lo.cell / 2];


const tweens = new Set();
const FAST = (DEV && +qs.get('fast')) || +HOOKS.__fast || 0;   
const speed = () => FAST || (G.skip ? 5 : G.turbo ? 2.2 : 1);   
const tween = (ms, fn = () => {}) => new Promise((res) => tweens.add({ t: 0, d: ms / 1000, fn, res }));
const wait = (ms) => tween(ms);
const waitReal = (ms) => tween(FAST ? ms : ms * speed());   
const easeIn = (u) => u * u, easeOut = (u) => 1 - (1 - u) * (1 - u);
const spring = (u) => 1 - Math.exp(-5 * u) * Math.cos(u * 14);


function sparks(x, y, n, col, speedK = 1) {
  return;    
  for (let k = 0; k < n; k++) { const a = Math.random() * 6.28, v = (60 + Math.random() * 160) * speedK; G.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 70, life: 0, max: 0.45 + Math.random() * 0.35, s: 2 + Math.random() * 4, rot: Math.random() * 6, col }); }
}
function bolt(x0, y0, x1, y1, dur = 0.28) {
  const pts = [[x0, y0]], n = 8; for (let k = 1; k < n; k++) { const u = k / n; pts.push([x0 + (x1 - x0) * u + (Math.random() - 0.5) * Lo.cell * 0.9, y0 + (y1 - y0) * u]); } pts.push([x1, y1]);
  G.bolts.push({ pts, t: 0, d: Math.max(dur, 0.55), x0, y0, x1, y1 }); (G.lights = G.lights || []).push({ x: x1, y: y1, t0: G.t });
}
const shake = (a) => { G.shake = Math.max(G.shake, a); };



const landFx = (t) => { const k = Math.exp(-5.5 * t), w = t * 10, sy = 1 - 0.24 * k * Math.cos(w); return { sy, sx: 1 + 0.12 * k * Math.cos(w), dy: -0.07 * k * Math.abs(Math.sin(w)) + (1 - sy) * 0.45 }; };   
async function dropCells(idx, vals, stagger = 45, from = 0) {
  idx.forEach((i) => { const c = cells[i]; c.v = vals[i]; c.a = 1; c.sx = c.sy = 1; c.win = false; c.dy = -(Math.floor(i / COLS) + 2 + (from || 0) + (i % COLS) * 0.25); });
  const FALL = Lo.portrait ? 340 : 480, LAND = Lo.portrait ? 220 : 320, total = FALL + stagger * COLS + LAND;
  const start = idx.map((i) => ({ i, d0: (i % COLS) * stagger, h: -cells[i].dy }));
  await tween(total, (u) => {
    const ms = u * total;
    for (const s of start) {
      const c = cells[s.i], q = Math.max(0, Math.min(1, (ms - s.d0) / FALL));
      if (q < 1) { c.dy = -s.h * (1 - easeIn(q)); continue; }
      if (!s.landed) { s.landed = true; s.tl = ms; const [x, y] = cellXY(s.i); void 0; }
      const f = landFx(Math.min(1, (ms - s.tl) / LAND)); c.sy = f.sy; c.sx = f.sx; c.dy = f.dy;
    }
  });
  start.forEach((s) => { const c = cells[s.i]; c.dy = 0; c.sx = c.sy = 1; });
}

let sndOn = false, muted = false;
const STORE = 'thunderstrike';   
function remember() { try { localStorage.setItem(STORE, JSON.stringify({ s: muted ? 0 : 1, t: G.turbo ? 1 : 0, b: bet(), r: G.reel, k: G.knows ? 1 : 0, c: curCode() })); } catch (e) {   } }
function recall(betToo = true) { let m = null; try { m = JSON.parse(localStorage.getItem(STORE) || 'null'); } catch (e) {   } if (!m || typeof m !== 'object') return; muted = m.s === 0; G.knows = m.k === 1; G.turbo = m.t === 1; if (Number.isInteger(m.r) && m.r >= 0 && m.r < COLS) G.reel = m.r; if (betToo && m.c === curCode()) { const i = BETS.findIndex((v) => Math.abs(v - m.b) < 1e-9); if (i >= 0) G.betI = i; } }
 
const CHOIR = { shatter: 3, land: 8, strike: 5, click: 2, step: 2, fork: 2, win1: 2, win2: 1, win3: 1, trigger: 2, roll: 1, breath: 1, sneeze: 1, yawn: 1, snore: 1, hiccup: 1, drizzle: 1, fizzle: 1, boing: 1, chirp: 1, peck: 1, rain: 1 };
const AU = { ac: null, raw: {}, buf: {}, on: new Map(), late: [], dec: {}, bad: 0, touches: 0, asked: false }, AC_ = window.AudioContext || window.webkitAudioContext;
function fetchSounds() { if (AU.asked || !AC_) return; AU.asked = true; const names = Object.keys(CHOIR), next = async () => { while (names.length) { const n = names.shift(); for (let k = 0; k < 3 && !AU.raw[n]; k++) try { const q = await fetch('audio/' + n + '.mp3'); if (q.ok) AU.raw[n] = await q.arrayBuffer(); } catch (e) { await new Promise((z) => setTimeout(z, 1500)); } decode(n); } }; for (let k = 0; k < 4; k++) next(); }
function decode(n) { const raw = AU.raw[n], c = AU.ac; if (!c || !raw || AU.buf[n] || AU.dec[n] === c) return; AU.dec[n] = c; try { const p = c.decodeAudioData(raw.slice(0), (b) => { AU.buf[n] = b; AU.raw[n] = null; if (n === 'rain') try { rain(); } catch (e) {   } }, () => {}); if (p && p.catch) p.catch(() => {}); } catch (e) {   } }
const sounds = () => !!AU.ac && AU.ac.state === 'running' && sndOn && !muted && !away;
function openSound() { if (!AC_) return; try { const c = AU.ac = new AC_(); c.addEventListener('statechange', () => { if (c !== AU.ac || c.state !== 'running') return; try { rain(); } catch (e) {   } const now = performance.now(); for (const q of AU.late.splice(0)) if (now - q[3] < 500) voice(q[0], q[1], q[2]); }); for (const n of Object.keys(CHOIR)) decode(n); } catch (e) { AU.ac = null; } }
function silence() { for (const L of AU.on.values()) for (const s of L.splice(0)) { try { s.stop(); } catch (e) {   } } actA = null; }
function voice(n, v, rate, loop) { const b = AU.buf[n]; if (!b) return null; if (!sounds()) { if (sndOn && !muted && !away && !loop && AU.late.length < 6) AU.late.push([n, v, rate, performance.now()]); return null; }
  const c = AU.ac, L = AU.on.get(n) || AU.on.set(n, []).get(n), s = c.createBufferSource(), g = c.createGain(); while (L.length >= CHOIR[n]) try { L.shift().stop(); } catch (e) {   }
  s.buffer = b; s.playbackRate.value = rate; s.loop = !!loop; g.gain.value = Math.min(1, 0.55 * v); s.connect(g); g.connect(c.destination); s.onended = () => { const i = L.indexOf(s); if (i >= 0) L.splice(i, 1); g.disconnect(); }; s.start(); L.push(s); s.g = g; return s; }
function rain(v) { if (!sounds()) return; let s = (AU.on.get('rain') || [])[0]; if (!s) s = voice('rain', 0.35, 1, true); if (s && v > 0) { const q = s.g.gain, now = AU.ac.currentTime; q.cancelScheduledValues(now); q.setTargetAtTime(0.55 * v, now, 0.08); q.setTargetAtTime(0.55 * 0.35, now + 1.5, 0.3); } }    
 
function soundTouch(done, finger) { if (!sndOn || muted || !AC_) return; away = document.hidden; if (away) return; fetchSounds(); if (finger && !done) return; if (done) AU.touches++;
  if (done && AU.ac && (AU.bad > 1 || (finger && AU.wasAway))) { const o = AU.ac; AU.ac = null; silence(); try { o.close().catch(() => {}); } catch (e) {   } AU.bad = 0; } if (done) AU.wasAway = false;
  if (!AU.ac) openSound(); const c = AU.ac; if (!c) return; if (done && AU.bad === 1 && c.state === 'running') { silence(); c.suspend().then(() => c.resume()).then(() => rain()).catch(() => {}); c.resume().catch(() => {}); } else if (c.state !== 'running') c.resume().then(() => rain()).catch(() => {}); else rain();
  if (done && !AU.look) { const t0 = c.currentTime; AU.look = setTimeout(() => { AU.look = 0; if (c !== AU.ac || away || muted) return; AU.bad = c.state === 'running' && c.currentTime > t0 ? 0 : AU.bad + 1; }, 400); } }
function offNow() { silence(); AU.late.length = 0; if (AU.ac) AU.ac.suspend().catch(() => {}); }
function soundSwitch() { muted = !muted; if (muted) offNow(); else { sndOn = true; soundTouch(false); sfx('click'); } if (!REPLAY) remember(); }
const note_ = (L, x) => { if (L.push(x) > 3000) L.splice(0, 1500); };    
function sfx(n, v = 1, rate = 1) { try { note_(HOOKS.__sfxlog = HOOKS.__sfxlog || [], [G.t, n, v]); if (!sndOn || muted || away) return; if (n === 'rain') return rain(v); voice(n, v, rate); } catch (e) {} }
 
const ACTSND = { chirp: ['click', 1.7], peck: ['click', 1.4], breath: null, sneeze: ['shatter', 0.7], hiccup: ['fork', 1.5], drizzle: null, fizzle: ['fork', 0.6], yawn: null, boing: ['click', 1.9], snore: null }, HAVE = new Set(Object.keys(ACTSND));
let actA = null, away = document.hidden;
 
function awayNow(yes) { if (yes === away) return; away = yes; AU.late.length = 0; const c = AU.ac; if (yes) { silence(); AU.wasAway = true; if (c) c.suspend().catch(() => {}); } else if (c && sndOn && !muted) c.resume().then(() => rain()).catch(() => {}); }
document.addEventListener('visibilitychange', () => awayNow(document.hidden)); addEventListener('pagehide', () => awayNow(true)); addEventListener('pageshow', () => awayNow(document.hidden));
function actSfx(n, v = 1, rate = 1) { if (HAVE.has(n)) { note_(HOOKS.__sfxlog = HOOKS.__sfxlog || [], [G.t, n, v]); if (!sndOn || muted || away) return; try { actA = voice(n, v, rate); } catch (e) {} } else if (ACTSND[n]) sfx(ACTSND[n][0], v * 0.7, ACTSND[n][1] * rate); }
function endAct() { birdOff(); G.act = null; if (actA) { try { actA.stop(); } catch (e) {} actA = null; } }   
for (const k of ['pointerdown', 'pointerup', 'touchend', 'keydown']) addEventListener(k, (e) => { sndOn = true; const finger = k === 'touchend' || e.pointerType === 'touch'; try { soundTouch(finger ? k === 'touchend' : k !== 'pointerdown', finger); } catch (x) {   } }, { capture: true, passive: true });
async function blowAway() {
  sfx('shatter', 0.7);
  const fx = cells.map((c, i) => ({ vy: 1 + Math.random() * 1.6, r: (Math.random() - 0.5) * 5, d: Math.abs((i % COLS) - G.reel) * 0.1 + Math.random() * 0.05 }));
  cells.forEach((c, i) => { const [x, y] = cellXY(i); void 0; });
  await tween(G.turbo || G.skip ? 120 : 300, (u) => cells.forEach((c, i) => { const f = fx[i], t = Math.max(0, (u - f.d) / (1 - f.d)); c.dy = t * t * f.vy * 2.6; c.rot = t * f.r; c.a = 1 - t; c.sx = c.sy = 1 + 0.25 * t; }));
  cells.forEach((c) => { c.dy = 0; c.rot = 0; c.sx = c.sy = 1; c.a = 0; c.stone = false; });
}



G.ghost = [];
function ghostsAdd(i, v, type, delay, dur, extra) { G.ghost.push({ i, v, type, t0: G.t + delay, dur, ...extra }); }

 
const BRK_RECTS = {"column": [[0, 0, 146, 160], [148, 0, 143, 160], [293, 0, 140, 142], [0, 162, 139, 137], [141, 162, 140, 120], [283, 162, 140, 108], [0, 301, 141, 89], [143, 301, 137, 65], [282, 301, 137, 99], [0, 402, 113, 82], [115, 402, 78, 59], [195, 402, 62, 50]], "helmet": [[0, 0, 203, 128], [205, 0, 132, 120], [339, 0, 95, 101], [0, 130, 168, 112], [170, 130, 140, 150], [312, 130, 175, 97], [0, 282, 90, 123], [92, 282, 133, 150], [227, 282, 166, 92], [395, 282, 116, 104], [0, 434, 100, 86], [102, 434, 59, 66]], "trident": [[0, 0, 97, 191], [99, 0, 113, 204], [214, 0, 101, 184], [0, 206, 223, 119], [225, 206, 141, 106], [368, 206, 95, 169], [0, 377, 96, 130], [98, 377, 103, 98], [203, 377, 145, 137], [350, 377, 119, 113], [0, 516, 91, 89]], "lyre": [[0, 0, 99, 206], [101, 0, 96, 210], [199, 0, 168, 55], [0, 212, 178, 123], [180, 212, 172, 111], [0, 337, 164, 68], [166, 337, 71, 185], [239, 337, 77, 174], [318, 337, 87, 158], [407, 337, 99, 91], [0, 524, 73, 62]], "bolt": [[0, 0, 128, 132], [130, 0, 118, 130], [250, 0, 105, 135], [357, 0, 106, 99], [0, 137, 104, 87], [106, 137, 95, 95], [203, 137, 100, 88], [305, 137, 107, 75], [414, 137, 81, 82], [0, 234, 75, 67], [77, 234, 64, 64], [143, 234, 61, 52]]};
const BRK_PIECE = { 0: 'column', 1: 'lyre', 3: 'helmet', 4: 'trident', 5: 'bolt' };
 
const BRK = {
  column: { all: [[105,100,.02,-.5,-.2,-3,9],[295,100,.02,.5,-.2,3,9],[200,215,.10,0,0,.6,16],[200,250,.16,.1,0,-.8,16],[200,285,.22,-.1,0,.7,16],[200,320,.28,.1,0,-.6,16],[200,350,.32,0,0,.5,16],[200,372,.36,0,0,-.4,16],[120,340,.42,-.8,-.9,5,14],[285,330,.44,.8,-1,-5,14],[160,300,.46,-.4,-1.1,4,14],[240,290,.48,.5,-1.2,-4,14]], sub: [0,1,2,4,6,8,9] },
  helmet: { all: [[190,70,0,-.8,-2.2,-5,6],[90,190,0,-1,-1.6,4,6],[60,255,0,-.6,-1.2,-6,6],[235,150,.05,0,0,.3,12],[150,300,.05,-1.4,-.3,-3.5,9],[220,225,.30,0,0,.8,12],[320,280,.15,.3,0,2,12],[290,330,.05,1.4,-.3,3.5,9],[205,128,.12,0,0,-1.2,12],[250,340,.2,.6,-1,3,12],[170,360,.2,-.6,-1,-3,12],[330,370,.22,.4,-1.1,4,12]], sub: [0,1,3,4,5,7,9] },
  trident: { all: [[100,100,.05,-.5,-3,-2,5],[200,80,.05,0,-3.4,.5,5],[330,100,.05,.5,-3,2,5],[200,190,.05,0,-1.5,-2,8],[205,262,0,0,-.8,3,6],[205,330,.08,.3,0,4,10],[205,360,.1,-.3,0,-5,10],[205,350,.12,.2,0,5,10],[150,170,.1,-.8,-1.2,3,9],[260,170,.1,.8,-1.2,-3,9],[205,210,.12,0,-1.5,4,9]], sub: [0,1,2,3,5,6,8] },
  lyre: { all: [[75,140,.12,-1.3,-.4,-4,9],[330,140,.12,1.3,-.4,4,9],[200,72,.12,0,-1,3,9],[170,255,.2,-.5,0,-2,12],[230,255,.2,.5,0,2,12],[200,365,.25,0,0,1,12],[150,160,0,-1.6,-1.8,-9,5],[205,160,.04,0,-2,9,5],[255,160,.08,1.6,-1.8,-8,5],[200,330,.22,.4,-1,3,12],[130,330,.22,-.4,-1,-3,12]], sub: [0,1,2,3,4,6,7,8] },
  bolt: { all: [[255,65,0,1.9,-1.4,3,0],[170,150,0,-2.2,-.6,-3,0],[230,210,0,2.4,.6,3,0],[150,290,0,-1.8,1.4,-3,0],[115,345,0,-.6,2.3,4,0]], map: [3,6,7,9,11], sub: [0,1,2,3,4] }
};
const BRK_CHIPS = { column: [8, 9, 10, 11], helmet: [9, 10, 11], trident: [8, 9, 10], lyre: [9, 10], bolt: [] };
function spawnBreak(i, v, many) {
  if (v === 2) {    
    const P = partsOf(2); if (!P) return false; (G.wbrk = G.wbrk || []);
    P.forEach((pt, j) => { const dx = pt.px - 384, dy = pt.py - 340, L = Math.hypot(dx, dy) || 1, sp = j === 0 ? 0.15 : 0.9 + ((j * 37) % 10) / 10 * 1.1, many2 = many && j % 2 === 1 && j > 0; if (many2) return; G.wbrk.push({ i, pt, t0: G.t, dl: j === 0 ? 0.05 : (j % 4) * 0.012, vx: dx / L * sp, vy: dy / L * sp - (j === 0 ? 0.2 : 0.9), w: (j % 2 ? 1 : -1) * (3 + (j * 13) % 6), g: j === 0 ? 10 : 8 }); });
    return true; }
  const nm = BRK_PIECE[v], B = BRK[nm]; if (!nm || !B || !img['brk_' + nm]) return false; const list = many ? B.sub : B.all.map((_, k) => k);
  list.forEach((k) => { const [gx, gy, dl, vx, vy, w, g] = B.all[k]; const chip = BRK_CHIPS[nm].includes(k); (G.brk = G.brk || []).push({ i, nm, k: B.map ? B.map[k] : k, x0: (gx - 200) / 400, y0: (gy - 200) / 400, dl: chip ? Math.max(dl, 0.1) : dl, vx, vy, w, g, t0: G.t, bolt: nm === 'bolt', chip }); });
  return true;
}
function drawParts() {
  const sz = Lo.cell * (Lo.big ? 0.95 : Lo.portrait ? 0.91 : 0.94);
  if (G.wbrk && G.wbrk.length) { for (const q of G.wbrk) { const a = Math.max(0, G.t - q.t0 - q.dl), [cx, cy] = cellXY(q.i); ctx.save(); ctx.translate(cx, cy); drawPart(q.pt, q.vx * a * sz, (q.vy * a + 0.5 * q.g * a * a) * sz, q.w * a, sz, 1); ctx.restore(); } G.wbrk = G.wbrk.filter((q) => G.t - q.t0 - q.dl < 0.95); }
  if (!G.brk || !G.brk.length) return;
  for (const p of G.brk) { const a = G.t - p.t0 - p.dl, im = img['brk_' + p.nm], r = BRK_RECTS[p.nm][p.k]; if (!im || !r || a > 0.95) continue; const [cx, cy] = cellXY(p.i), aa = Math.max(0, a), ex = p.x0 + p.vx * aa, ey = p.y0 + p.vy * aa + 0.5 * p.g * aa * aa, dw = r[2] / 0.32 / 768 * sz, dh = r[3] / 0.32 / 768 * sz;
    if (p.chip && a < 0) continue;    
    if (p.bolt && a > 0.5) continue;
    ctx.save(); ctx.translate(cx + ex * sz, cy + ey * sz); ctx.rotate(p.w * aa); ctx.drawImage(p.bolt ? toned(im, a < 0.1 ? 'white' : a < 0.26 ? 'warm' : a < 0.4 ? 'amber' : 'ember') : im, r[0], r[1], r[2], r[3], -dw / 2, -dh / 2, dw, dh); ctx.restore(); }
  G.brk = G.brk.filter((p) => G.t - p.t0 - p.dl < 0.95);
}
function drawGhosts() {
  if (G.strip) { const sz = Lo.cell * 1.0; G.strip.forEach((v, i) => { const im = img['s' + v]; if (!im) return; const [x, y] = cellXY(i), o = stripOff(i % COLS, G.stripMs, G.stripDur); ctx.drawImage(im, x - sz / 2, y + o * Lo.cell - sz / 2, sz, sz); }); }
  for (const g of G.ghost) {
    const age = G.t - g.t0, im = img['s' + g.v]; if (!im || age > g.dur) continue; const [x, y] = cellXY(g.i), sz = Lo.cell * (Lo.portrait ? 1.0 : 0.94); ctx.save();
    if (g.type === 'out') { const u = Math.max(0, age) / g.dur; ctx.translate(x, y + easeIn(u) * (ROWS + 1.5) * Lo.cell); ctx.rotate(g.r * easeIn(u)); ctx.globalAlpha = 1 - 0.5 * u; }
    else { const u = Math.max(0, age) / g.dur; ctx.translate(x + Math.sin(age * 90) * 2 * (1 - u), y + easeIn(u) * Lo.cell * 0.35); ctx.rotate(0.06 * u * g.r); ctx.globalAlpha = Math.max(0, 1 - Math.pow(u, 1.6)); const k = 1 - 0.06 * u; ctx.scale(k, k); }
    ctx.drawImage(im, -sz / 2, -sz / 2, sz, sz); ctx.restore();
  }
  drawParts(); G.ghost = G.ghost.filter((g) => G.t - g.t0 < g.dur);
}


function colT(col) { if (G.reel < 0 || G.bonus) return col * 45; return col === G.reel ? 45 * (COLS - 1) + 250 : (col > G.reel ? col - 1 : col) * 45; }   
function stripOff(col, ms, dur) { const u = Math.max(0, Math.min(1, (ms - colT(col)) / dur)); return u < 1 ? ROWS * (u * u * (3 - 2 * u)) : ROWS; }
async function stripIn(vals) {
  const fast = G.turbo || G.skip, dur = fast ? 240 : 480, total = dur + colT(G.reel >= 0 && !G.bonus ? G.reel : COLS - 1) + 160; cells.forEach((c, i) => { c.v = vals[i]; c.a = 1; c.sx = c.sy = 1; c.win = false; c.dy = -ROWS; });
  G.ghost = G.ghost.filter((g) => g.type !== 'out'); G.stripOld = G.stripOld || [];
  const old = G.oldStrip || []; G.oldStrip = []; const t0 = G.t;
  await tween(total, (u) => { const ms = u * total; G.stripMs = ms; G.stripDur = dur; G.strip = old;
    cells.forEach((c, i) => { const col = i % COLS, o = stripOff(col, ms, dur); c.dy = o - ROWS; if (o >= ROWS) { const k = Math.min(1, (ms - colT(col) - dur) / 160), b = Math.sin(k * 3.14); c.sy = 1 - 0.07 * b; c.sx = 1 + 0.04 * b; } }); });
  G.strip = null; cells.forEach((c) => { c.dy = 0; c.sx = c.sy = 1; });
}



const ramp = (x, y, t) => Math.max(0, Math.min(1, (t - x) / (y - x)));
function PP(im, cx, cy, f, rot, al, sc) { if (!im) return; const w = im.width * f * (sc || 1), h = im.height * f * (sc || 1); ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot || 0); ctx.globalAlpha *= al == null ? 1 : al; ctx.drawImage(im, -w / 2, -h / 2, w, h); ctx.restore(); }
function arc(a, t0, t1) { const u = ramp(t0, t1, a); return u > 0 && u < 1 ? Math.sin(u * Math.PI) : 0; }

const PARTS = {};
function srcData(v) { const src = img['s' + v], cv = document.createElement('canvas'); cv.width = cv.height = 768; const x = cv.getContext('2d'); x.drawImage(src, 0, 0, 768, 768); return x.getImageData(0, 0, 768, 768); }

function mkPart(d, ids, id, ext) {
  const p = d.data; let x0 = 768, x1 = 0, y0 = 768, y1 = 0; for (let y = 0; y < 768; y++) for (let X = 0; X < 768; X++) if (ids[y * 768 + X] === id) { if (X < x0) x0 = X; if (X > x1) x1 = X; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 < x0) return null; const w = x1 - x0 + 1, h = y1 - y0 + 1, cv = document.createElement('canvas'); cv.width = w; cv.height = h; const x = cv.getContext('2d'), o = x.createImageData(w, h);
  for (let y = 0; y < h; y++) for (let X = 0; X < w; X++) { const k = ((y + y0) * 768 + X + x0) * 4, q = (y * w + X) * 4; if (ids[(y + y0) * 768 + X + x0] === id) { o.data[q] = p[k]; o.data[q + 1] = p[k + 1]; o.data[q + 2] = p[k + 2]; o.data[q + 3] = p[k + 3]; } }
  x.putImageData(o, 0, 0); const part = { cv, ox: x0, oy: y0, px: x0 + w / 2, py: y0 + h / 2 };
  if (ext) { const n = ext.n, e = document.createElement('canvas'); e.width = w; e.height = h + n * 2; const ex = e.getContext('2d'), eo = ex.createImageData(w, h + n * 2);
    for (let X = 0; X < w; X++) { const row = ext.dir === 'down' ? ext.cut - 1 : ext.cut, k = (row * 768 + X + x0) * 4; if (ids[row * 768 + X + x0] !== id || p[k + 3] < 200) continue;
      for (let t = 1; t <= n; t++) { const sh = 1 - 0.4 * t / n; const yb = ext.dir === 'down' ? (row + t) - y0 : (row - t) - y0 + n; const q = (yb * w + X) * 4; if (yb < 0 || yb >= h + n * 2) continue; eo.data[q] = p[k] * sh; eo.data[q + 1] = p[k + 1] * sh; eo.data[q + 2] = p[k + 2] * sh; eo.data[q + 3] = t > n - 2 ? 120 : 255; } }
    ex.putImageData(eo, 0, 0); part.ext = { cv: e, n, dir: ext.dir }; }
  return part;
}
function partsOf(v) {
  if (PARTS[v]) return PARTS[v]; if (!img['s' + v]) return null; const d = srcData(v), p = d.data, ids = new Uint8Array(768 * 768);
  if (v === 0) {   
    for (let y = 0; y < 768; y++) for (let X = 0; X < 768; X++) { if (p[(y * 768 + X) * 4 + 3] === 0) continue; ids[y * 768 + X] = y >= 384 ? 1 : y >= 128 ? 2 : 3; }
    PARTS[v] = [mkPart(d, ids, 1, { dir: 'up', cut: 384, n: 18 }), mkPart(d, ids, 2, { dir: 'down', cut: 384, n: 18 }), mkPart(d, ids, 3, { dir: 'down', cut: 128, n: 14 })];
  } else if (v === 2) {   
    const bow = (r, g, b, y) => r > 140 && g < 100 && b < 110 && y > 400, lum = (k) => 0.3 * p[k] + 0.59 * p[k + 1] + 0.11 * p[k + 2], lab = new Int16Array(768 * 768); let n = 0; const sizes = [0], stack = new Int32Array(768 * 768);
    for (let y = 0; y < 768; y++) for (let X = 0; X < 768; X++) { const i0 = y * 768 + X, k = i0 * 4; if (lab[i0] || p[k + 3] < 200 || bow(p[k], p[k + 1], p[k + 2], y) || lum(k) <= 45) continue; n++; let sp = 0, cnt = 0; stack[sp++] = i0; lab[i0] = n;
      while (sp) { const c = stack[--sp]; cnt++; const cy = (c / 768) | 0, cx = c % 768; for (const nb of [c - 1, c + 1, c - 768, c + 768]) { if (nb < 0 || nb >= 768 * 768) continue; const nx = nb % 768; if (Math.abs(nx - cx) > 1 || lab[nb]) continue; const kk = nb * 4; if (p[kk + 3] < 200 || bow(p[kk], p[kk + 1], p[kk + 2], (nb / 768) | 0) || lum(kk) <= 45) continue; lab[nb] = n; stack[sp++] = nb; } } sizes.push(cnt); }
    const keep = []; sizes.forEach((c, i) => { if (i && c > 600) keep.push(i); }); const idOf = new Map(keep.map((l, j) => [l, j + 2]));
    let q = []; for (let i0 = 0; i0 < 768 * 768; i0++) { const l = lab[i0]; if (l && idOf.has(l)) { ids[i0] = idOf.get(l); q.push(i0); } }
    for (let step = 0; step < 7; step++) { const nq = []; for (const c of q) { const cx = c % 768; for (const nb of [c - 1, c + 1, c - 768, c + 768]) { if (nb < 0 || nb >= 768 * 768 || ids[nb] || Math.abs(nb % 768 - cx) > 1) continue; const kk = nb * 4; if (p[kk + 3] < 60 || bow(p[kk], p[kk + 1], p[kk + 2], (nb / 768) | 0)) continue; ids[nb] = ids[c]; nq.push(nb); } } q = nq; }
    for (let i0 = 0; i0 < 768 * 768; i0++) if (!ids[i0] && p[i0 * 4 + 3] > 0) ids[i0] = 1;
    PARTS[v] = [mkPart(d, ids, 1), ...keep.map((l, j) => mkPart(d, ids, j + 2)).filter(Boolean)];
  } else { for (let i0 = 0; i0 < 768 * 768; i0++) if (p[i0 * 4 + 3] > 0) ids[i0] = 1; PARTS[v] = [mkPart(d, ids, 1)]; }
  return PARTS[v];
}
function drawPart(pt, dx, dy, rot, sz, al, lift) { const k = sz / 768; ctx.save(); ctx.translate(dx + (pt.px - 384) * k, dy + (pt.py - 384) * k); ctx.rotate(rot); ctx.globalAlpha *= al == null ? 1 : al;
  if (pt.ext && (lift || 0) > 0.01) { const e = pt.ext, ga = ctx.globalAlpha; ctx.globalAlpha = ga * Math.min(1, lift * 12); ctx.drawImage(e.cv, -pt.cv.width * k / 2, (-pt.cv.height / 2 - (e.dir === 'up' ? e.n : 0)) * k, pt.cv.width * k, e.cv.height * k); ctx.globalAlpha = ga; }
  ctx.drawImage(pt.cv, -pt.cv.width * k / 2, -pt.cv.height * k / 2, pt.cv.width * k, pt.cv.height * k); ctx.restore(); }
function drawPieceWin(v, a, sz, c) {
  const P = partsOf(v); if (!P) return;
  if (v === 0) {   
    const j = arc(a, 0.1, 0.55), bnc = a > 0.55 ? Math.exp(-(a - 0.55) * 14) * Math.sin((a - 0.55) * 40) * 0.05 * sz : 0, t = 0.05 * Math.sin(a * 24) * j;
    drawPart(P[0], 0, -j * 0.4 * sz + bnc, t, sz, 1, 0); drawPart(P[1], 0, -j * 0.44 * sz + bnc, t, sz, 1, 0); drawPart(P[2], 0, -j * 0.48 * sz + bnc, t, sz, 1, 0);
    if (img.chunks) for (let k = 0; k < 6; k++) { const q = a - (k < 3 ? 0.14 : 0.55); if (q <= 0 || q > 0.35) continue; const sd = k % 2 ? 1 : -1, z = (0.045 + 0.012 * (k % 3)) * sz; ctx.save(); ctx.globalAlpha *= Math.min(1, (0.35 - q) * 8); ctx.translate(sd * (0.2 + q * (0.7 + 0.3 * (k % 3))) * sz, (0.42 - q * (1.1 + 0.25 * k % 0.5) + 3.4 * q * q) * sz); ctx.rotate(sd * q * 12 + k); ctx.drawImage(tinted(img.chunks, k, PCOL[0]), -z, -z, z * 2, z * 2); ctx.restore(); }    
  } else if (v === 2) {   
    const out = a < 0.1 ? 0 : a < 0.42 ? easeOut(ramp(0.1, 0.42, a)) : a < 0.5 ? 1 : Math.max(0, 1 - easeIn(ramp(0.5, 0.88, a)));
    drawPart(P[0], 0, -arc(a, 0.1, 0.6) * 0.08 * sz, 0, sz);
    for (let i = 1; i < P.length; i++) { const dx = P[i].px - 384, dy = P[i].py - 340, L = Math.hypot(dx, dy) || 1, d = out * 0.07 * sz * (1 + (i % 3) * 0.5), q = a < 0.1 ? Math.sin(a * 90 + i) * 0.012 * sz : 0; drawPart(P[i], dx / L * d + q, dy / L * d - arc(a, 0.1, 0.6) * 0.08 * sz, out * (i % 2 ? 0.3 : -0.3) * (0.6 + 0.4 * Math.sin(a * 40 + i)), sz); }
    for (let k = 0; k < 2; k++) { const sp = arc(a, 0.1 + k * 0.1, 0.7), th = k * 3.14 + 0.6; if (sp > 0) PP(img['pt_berry' + k], Math.cos(th) * 0.5 * sz * out, Math.sin(th) * 0.5 * sz * out, 0.07 * sz / img['pt_berry' + k].width, 0, sp); }
  } else {   
    const up = a < 0.12 ? -Math.sin(a / 0.12 * 1.57) * 0.05 * sz : a < 0.34 ? -0.05 * sz + easeOut(ramp(0.12, 0.34, a)) * 1.55 * sz : a < 0.56 ? 1.5 * sz : (1 - easeIn(ramp(0.56, 0.86, a))) * 1.5 * sz, shake = a > 0.34 && a < 0.56 ? Math.sin(a * 120) * 0.01 * sz : 0;
    const spo = ramp(0.12, 0.3, a) * (1 - ramp(0.6, 0.95, a)) + 0.6 * arc(a, 0.82, 1), sc = 0.35 + 0.9 * ramp(0.12, 0.4, a);
    PP(img.pt_splash, 0, 0.36 * sz, 0.62 * sz / img.pt_splash.width, 0, Math.min(1, spo), sc);
    drawPart(P[0], shake, -up, 0.06 * Math.sin(a * 25) * arc(a, 0.2, 0.7), sz);
    for (let k = 0; k < 6; k++) { const u = ramp(0.14 + k * 0.02, 0.62, a); if (u > 0 && u < 1) { const vx = (k - 2.5) * 0.14 * sz, py = 0.3 * sz - (Math.sin(u * 3.14) * (0.35 + (k % 3) * 0.1)) * sz + u * u * 0.1 * sz; PP(img.pt_drop, vx * u * 2.2, py, 0.1 * sz / img.pt_drop.width, vx * u * 0.5, 1 - u * 0.5); } }
  }
}

function drawLyreWaves() {
  for (let i = 0; i < N; i++) { const c = cells[i]; if (!c.win || c.v !== 1 || c.wnext === undefined) continue; const a = G.t - (c.wt || 0) - (c.wk || 0) - 0.14, p = a / 0.32; if (p < 0 || p > 1) continue;
    const [x0, y0] = cellXY(i), nx = c.wnext >= 0 ? cellXY(c.wnext) : [x0, y0 - Lo.cell * 1.1], [x1, y1] = nx, ang = Math.atan2(y1 - y0, x1 - x0), px = x0 + (x1 - x0) * easeOut(p), py = y0 + (y1 - y0) * easeOut(p);
    ctx.save(); ctx.translate(px, py); ctx.rotate(ang); ctx.lineCap = 'round'; for (let k = 0; k < 1; k++) { const r = Lo.cell * 0.42, al = 1 - p * p; ctx.globalAlpha = al; ctx.lineWidth = Lo.cell * 0.16; ctx.strokeStyle = '#3a2204'; ctx.beginPath(); ctx.arc(-r * 0.3 + p * Lo.cell * 0.1 * k, 0, r, -0.9, 0.9); ctx.stroke(); ctx.lineWidth = Lo.cell * 0.1; ctx.strokeStyle = '#ffd34a'; ctx.stroke(); } ctx.restore(); }
}

let stoneIm = null;
function stoneImage() {
  if (!stoneIm) { stoneIm = new Image(); stoneIm.src = './art/stone.webp'; }
  return stoneIm.complete && stoneIm.naturalWidth ? stoneIm : null;
}
stoneImage();
async function revealStones() {
  
  const hits = (G.hits || []).filter((h) => cells[h.cell]); G.hits = []; const fast = G.turbo || G.skip, pts = eyePts();
  await wait(fast ? 80 : 190);   
  godKick(1.1); const eC = fast ? 0.07 : 0.2, eL = fast ? 0.06 : 0.13, eX = reelX(G.reel + 0.5), eY = Lo.by - Lo.chipH * 0.5; if (pts) G.eyeFx = { t0: G.t, c: eC, l: eL, tx: eX, ty: Lo.land ? eY : Lo.by + Lo.cell * 2.5, pow: KPOW[G.reel] || 1, kind: Math.max(0, G.reel) }; await tween((eC + (pts ? eL : 0)) * 1000, (u) => { G.eye = 0.55 + 0.45 * u; });   
  const T = fast ? 40 : 90; shake(9); G.sl = 1; sfx('strike', 1.8); sfx('fork');
  { const cx = reelX(G.reel + 0.5), ty = Lo.by - Lo.chipH * 0.5;     for (const h of hits) { const [x, y] = cellXY(h.cell); bolt(cx, Lo.land ? ty : Lo.by + Lo.cell * 0.4, x, y, 0.2); } }
  await wait(T * 1.5);   
  for (const h of hits) {
    const c = cells[h.cell], [x, y] = cellXY(h.cell); c.stone = false; c.hot = 1; c.sx = c.sy = 0.7; c.dy = 0; c.up = 1; chunks(x, y); sparks(x, y, 10, '#ffe45c', 1.3);
    tween(fast ? 140 : 320, (u) => { c.sx = c.sy = 0.7 + 0.65 * Math.sin(Math.min(1, u * 1.6) * 1.57) - 0.35 * Math.max(0, u - 0.5) * 2 * 0.5; c.dy = -0.3 * Math.sin(u * 3.14); c.hot = 1 - u; if (u >= 1) { c.sx = c.sy = 1; c.dy = 0; } });
  }
  G.opened = true; sfx('shatter', 1, 1.1); G.lit = 1; G.litCells = hits.map((h) => h.cell); G.reelHit = 1; if (Lo.portrait) hits.forEach((h) => { const [lx, ly] = cellXY(h.cell); (G.lights = G.lights || []).push({ x: lx, y: ly, t0: G.t }); });
  await wait(fast ? 150 : 340); tween(fast ? 100 : 380, (u) => { G.eye = 1 - 0.45 * u; }).then(() => { G.eye = 0.55; }); GOD.hold = null;
}

function bonusScale() { const m = G.special; return m === 'TEMPLE_MAX' ? 33 : m === 'TEMPLE_BUY' ? 9 : [8, 9, 14, 14, 15][Math.max(0, G.reel)] || 14; }
function nearMiss() { if (!Lo.portrait) return; const n = counts(), need = (p) => (p === G.fav ? (G.favNeed || 8) : (G.need || 9)); let best = -1; for (let p = 0; p < 6; p++) if (n[p] === need(p) - 1 && n[p] >= 6 && (best < 0 || n[p] > n[best])) best = p; if (best >= 0) G.note = { s: `${n[best]} ${PNAME[best]}  ·  ${need(best)} NEEDED`, t: G.t }; }
const PNAME = ['COLUMNS', 'LYRES', 'WREATHS', 'HELMETS', 'TRIDENTS', 'BOLTS'];
const PCOL = ['#efe6cf', '#2d5fd0', '#3f8a35', '#c4372c', '#3f9a94', '#ffd23a', '#c43a2c'], TINT = {};
function tinted(im, ch, col) { const k = ch + col; if (TINT[k]) return TINT[k]; const cw = im.width / 4, h = im.height / 2, c = document.createElement('canvas'); c.width = cw; c.height = h; const g = c.getContext('2d'); g.drawImage(im, (ch % 4) * cw, Math.floor(ch / 4) % 2 * h, cw, h, 0, 0, cw, h); if (col !== PCOL[0]) { g.globalCompositeOperation = 'source-atop'; g.globalAlpha = 0.85; g.fillStyle = col; g.fillRect(0, 0, cw, h); } return (TINT[k] = c); }
function chunks(x, y, v = 0) {   
  return;
  const n = 4; for (let k = 0; k < n; k++) { const a = Math.random() * 6.28, sp = 2 + Math.random() * 4.5; (G.chunk = G.chunk || []).push({ x, y, vx: Math.cos(a) * sp * Lo.cell * 0.5, vy: (Math.sin(a) * sp - 3) * Lo.cell * 0.5, g: Lo.cell * 9, t: 0, life: 0.9 + Math.random() * 0.4, ch: k % 6, col: PCOL[v] || PCOL[0], r: Math.random() * 6, vr: (Math.random() - 0.5) * 14, s: Lo.cell * (0.12 + Math.random() * 0.16) }); }
}
async function landBoard(vals) {
  if (Lo.portrait && G.struck) { G.struck = false; G.lightAll = true; const all = cells.map((_, i) => i).sort((a, b) => ((a % COLS === G.reel) - (b % COLS === G.reel)) || a - b); for (const h of G.hits || []) if (cells[h.cell]) cells[h.cell].stone = true;
    await stripIn(vals); G.lightAll = true; await revealStones(); return; }
  
  const all = cells.map((_, i) => i);
  await tween(220, (u) => cells.forEach((c) => { c.a = 1 - u; c.sx = c.sy = 1 - 0.3 * u; }));
  G.flash = 1; shake(10); const [cx, cy] = cellXY(14); bolt(cx + Lo.cell, -20, cx, cy); bolt(cx - Lo.cell * 2, -20, cx - Lo.cell * 0.5, cy, 0.22);
  await wait(160);
  await dropCells(all, vals, 45);
}
async function runWave(w) {
  const waveT0 = Date.now(); try { await runWave0(w); } finally { if (!G.turbo && !G.skip && !G.capHit && w.counts && w.counts.length) { const tgt = w.n === 1 ? 2200 : 1800, left = tgt - (Date.now() - waveT0); if (left > 0) await wait(left); } }
}
async function runWave0(w) {
  G.maxChain = Math.max(G.maxChain || 0, w.n);
  if (w.n > 1 && G.callout && G.callout.lk && !G.callout.pre) G.callout.d = Math.min(G.callout.d, G.callout.t + 0.25);   
  if (G.capHit && w.n > 1) return;
  sfx(w.n > 1 ? 'step' : 'land', 0.7, Math.min(1.5, 0.95 + 0.07 * w.n));
  G.chain = w.n; G.mult = w.mult; G.waveT = G.t;
  if (Lo.portrait && w.mult > 1 && !(G.turbo || G.skip)) await wait(430);   
  const gone = new Set(), paidFor = winDisp() >= bet() * (G.priceM || 1) - 1e-9; let tierMax = 0, lyreMs = 0; G.dim = true; if (Lo.portrait && w.n >= 2) { godFace(w.n >= 5 && !paidFor ? 'impressed' : w.n >= 7 ? 'laugh' : ({ 2: 'angry', 3: 'angry', 4: 'impressed', 5: 'amused', 6: 'amused' })[w.n], 1.4); if (w.n >= 7 && !(GOD.leanT > 0) && paidFor) { GOD.leanT = 1; GOD.leanStart = GOD.t; } }   
  for (const r of w.counts) {
    const tier = animTier(r.pay); tierMax = Math.max(tierMax, tier); r.cells.forEach((i) => { cells[i].win = true; cells[i].wt = G.t; cells[i].wtier = tier; gone.add(i); });
    if (r.piece === 1 || r.piece === 0 || r.piece === 2 || r.piece === 4) { const so = r.cells.slice().sort((a, b) => a - b), st = Math.min(0.09, 0.8 / so.length); so.forEach((i, k) => { cells[i].wk = k * st; cells[i].wnext = r.piece === 1 ? (so[k + 1] === undefined ? -1 : so[k + 1]) : undefined; }); lyreMs = Math.max(lyreMs, (r.piece === 1 ? 1000 : 1150) + so.length * st * 1000); }
    const xs = r.cells.map((i) => cellXY(i)[0]), ys = r.cells.map((i) => cellXY(i)[1]);
    if (G.megaNow && w.n === 1 && r.piece === BOLT) { G.held = { n: G.megaNow.locks == null ? G.thrLk : G.thrLk, t: G.t, amt: G.capHit ? null : r.pay / 10 * bet() }; if (G.callout && G.callout.lk) { G.callout.go = true; G.callout.d = Math.max(G.callout.d, G.callout.t + 1.9); } if (!G.capHit) { G.winLead = (G.winLead || 0) + r.pay / 10 * bet(); godFace(G.win + G.winLead >= bet() * (G.priceM || 1) - 1e-9 ? 'laugh' : 'impressed', 2); } await wait(G.turbo || G.skip ? 500 : G.capHit ? 700 : 1900); continue; }   
    (G.leadQ = G.leadQ || []).push([G.t + 0.45 / speed(), r.pay / 10 * bet()]);   
    G.pops.push({ x: xs.reduce((a, b) => a + b, 0) / xs.length, y: ys.reduce((a, b) => a + b, 0) / ys.length, s: money(r.pay / 10 * bet()), px: `${(r.pay / w.mult / 10).toFixed(1)}X`, sx: `${w.mult > 1 ? 'X' + w.mult + ' ' : ''}= ${money(r.pay / 10 * bet())}`, n: r.cells.length, nm: PNAME[r.piece], t: 0, size: Lo.cell * (Lo.portrait ? 0.68 : 0.5), piece: r.piece });
    const slow = Lo.portrait && !(G.turbo || G.skip); await wait(slow && r !== w.counts[w.counts.length - 1] ? Math.max(1250, [0, 1, 2, 4].includes(r.piece) ? (r.piece === 1 ? 1000 : 1150) + r.cells.length * Math.min(0.09, 0.8 / r.cells.length) * 1000 : animDur(tier)) : w.counts.length > 1 ? 260 : 120);   
  }
  if (!G.capHit) await wait(Math.max(Lo.portrait ? 380 : 520, animDur(tierMax) - (Lo.portrait ? 260 : 120), w.n > 1 ? Math.max(0, lyreMs - 500) : lyreMs, Lo.portrait && !(G.turbo || G.skip) ? (w.n > 1 ? 750 : 1200) : 0));   
  G.win = Math.min(G.win + w.pay / 10 * bet(), 25000 * bet()); G.winLead = 0; G.leadQ = []; G.shownTenths += w.pay;
  const idx = [...gone];
  idx.forEach((i) => { const [x, y] = cellXY(i); sparks(x, y, 7, '#ffe45c'); cells[i].hot = 1; });
  const calmW = (G.priceM || 1) > 1 && (G.win < bet() * G.priceM - 1e-9 || (G.plan && G.plan.paid / 10 < G.priceM));     if (!calmW && w.pay >= 100) HOOKS.__celebX = HOOKS.__celebX || 'wave chord'; sfx(calmW ? 'win1' : w.pay >= 400 ? 'win3' : w.pay >= 100 ? 'win2' : 'win1', 0.8, Math.min(1.6, 0.94 + 0.09 * w.n + Math.random() * 0.06)); if (w.pay >= 400 && !calmW) sfx('roll'); shake(5 + Math.min(10, w.n * 1.5)); if (w.n > 1) G.flash = 0.28; godKick(Math.min(1.4, 0.3 + w.pay / 120)); G.lit = Math.min(1, 0.55 + w.pay / 200); G.litCells = idx.slice();
  if (Lo.portrait) { const many = idx.length > 4; idx.forEach((i, n) => { if (spawnBreak(i, cells[i].v, many)) return; ghostsAdd(i, cells[i].v, 'pop', 0, 0.42, { r: i % 2 ? 1 : -1 }); }); idx.forEach((i) => { cells[i].win = false; cells[i].hot = 0; }); }
  else await tween(300, (u) => idx.forEach((i) => { const c = cells[i], g = u < 0.3 ? 1 + 0.35 * easeOut(u / 0.3) : 1.35 * (1 - easeIn((u - 0.3) / 0.7)); c.sx = c.sy = Math.max(0, g); c.rot = (u * 0.4) * (i % 2 ? 1 : -1); c.win = false; c.hot = 1 - u; }));
  idx.forEach((i) => { cells[i].a = 0; cells[i].sx = cells[i].sy = 1; cells[i].rot = 0; cells[i].hot = 0; }); G.dim = false; if (Lo.portrait) await wait(G.turbo || G.skip ? 120 : 330);
  if (G.capHit) { G.shownTenths += 1e9; return; }   
  
  const moves = [];
  for (let col = 0; col < COLS; col++) {
    const keep = []; for (let row = ROWS - 1; row >= 0; row--) if (!gone.has(row * COLS + col)) keep.push({ v: cells[row * COLS + col].v, from: row });
    for (let row = ROWS - 1, k = 0; row >= 0; row--, k++) {
      const c = cells[row * COLS + col], src = k < keep.length ? keep[k] : { v: w.fills[col][k - keep.length], from: -1 - (k - keep.length) };
      const h = row - src.from; c.v = src.v; c.a = 1; c.dy = -h; c.sx = c.sy = 1; if (h) moves.push({ c, h, col, i: row * COLS + col });
    }
  }
  const max = Math.max(1, ...moves.map((m) => m.h)), FALL2 = 180 + 70 * max, LAND2 = 300;
  await tween(FALL2 + LAND2, (u) => { const ms = u * (FALL2 + LAND2); moves.forEach((m) => { const d = Math.min(1, ms / FALL2 / Math.sqrt(m.h / max)); if (d < 1) { m.c.dy = -m.h * (1 - easeIn(d)); return; } if (m.tl === undefined) m.tl = ms; const f = landFx(Math.min(1, (ms - m.tl) / LAND2)); m.c.sy = f.sy; m.c.sx = f.sx; m.c.dy = f.dy; }); });
  moves.forEach((m) => { m.c.dy = 0; });
  cells.forEach((c) => { c.sx = c.sy = 1; });
  await wait(140);
}
function quietPiece(i) {    
  const n = counts().slice(0, 5), ok = [0, 1, 2, 3, 4].filter((p) => n[p] < 7 && p !== (cells[i - 1] || {}).v && p !== (cells[i - COLS] || {}).v), L = ok.length ? ok : [n.indexOf(Math.min(...n))]; return L[Math.floor(Math.random() * L.length)];
}
async function bonusClose(amt, x, PM) {    
  const grin = PM > 2.5 ? x >= PM : x >= 10 * PM; G.closed = true; await wait(G.turbo || G.skip ? 420 : 900); G.endPl = { t0: G.t, d: 2.6, amt, grin }; sfx('land', 0.7, 0.8); G.note = null; G.callout = null; if (grin) { godFace('amused', 3); godKick(0.8); } else { godFace('closed', 0.45); G.nodT = G.t + 0.35; }
  await waitReal(320); sfx(grin ? 'win3' : 'win1', 0.8, 1); G.sumT = G.t; if (grin) { shake(5); for (let i = 0; i < 3; i++) sparks(reelX(COLS * (0.2 + 0.3 * i)), Lo.by + Lo.cell * ROWS * 0.36, 9, '#ffe45c'); } else godFace('brow', 3.2);
  await waitReal(G.turbo || G.skip ? 1300 : 2200); G.endPl = null; }
async function burnLocks() {    
  const L = cells.map((c, i) => (c.v === LOCK ? i : -1)).filter((i) => i >= 0); if (!L.length) return; L.forEach((i) => { cells[i].lb = { t0: G.t, from: 0, to: 6 }; }); await wait(300); for (const i of L) { cells[i].v = quietPiece(i); cells[i].lb = null; cells[i].hot = 1; } await tween(260, (u) => L.forEach((i) => { cells[i].hot = 1 - u; }));
}
async function playStrike(ev) {
  if (G.capHit) return;
  G.megaNow = ev.mega ? { locks: ev.locks } : null; G.thrLk = null; G.strike = ev.n; G.chain = 0; G.note = null;
  GOD.leanT = 0;    
  const K = !ev.mega && cells.reduce((n, c) => n + (c.v === LOCK), 0) < 4 ? 0.6 : 1;    
  const empty = !ev.waves.length; if (empty && Lo.portrait && G.bonus) G.emptyN = (G.emptyN || 0) + 1; G.throwN = ev.n; G.callout = { s: `THROW ${ev.n} OF 6`, t: 0, d: empty ? 0.7 : 1.1 };
  await wait((empty ? 240 : 520) * K);
  const tp = Lo.portrait && G.bonus && img.t_bg2; let first = null;
  for (const h of ev.hits) {
    const [x, y] = cellXY(h.cell);
    if (tp && !first) { first = [x, y]; const lb = empty && ev.hits.find((q) => cells[q.cell].v === LOCK && q.piece !== LOCK), [ax, ay] = lb ? cellXY(lb.cell) : first;     const kind = empty ? (ev.n % 2 ? 'flick' : 'overarm') : (ev.n % 2 ? 'overarm' : 'slam'), P = PROF[kind]; G.arm = { t0: G.t, sp: (G.turbo ? 1.6 : 1) / K, tx: ax, ty: ay, kind }; await wait(P.tw * 1000 / G.arm.sp); sfx('strike', empty ? 0.6 : 0.9, kind === 'slam' ? 0.9 : 1.1); await wait(P.hold * 1000 / G.arm.sp); G.flash = 0.7; (G.lights = G.lights || []).push({ x, y, t0: G.t }); shake(kind === 'slam' ? 11 : 6); if (empty) G.miss = G.t; }
    else if (tp && empty) (G.lights = G.lights || []).push({ x, y, t0: G.t });   
    else if (tp) { const P = PROF.flick; G.arm = { t0: G.t, sp: (G.turbo ? 1.6 : 1) * 1.5 / K, tx: x, ty: y, kind: 'flick' }; await wait((P.tw + P.hold) * 1000 / G.arm.sp); sfx('strike', 0.5, 1.3); G.flash = 0.4; (G.lights = G.lights || []).push({ x, y, t0: G.t }); }
    else { G.flash = 0.6; bolt(x + Lo.cell * 0.3, -20, x, y, 0.2); shake(6); await wait(G.turbo ? 120 : 230); }
    const c = cells[h.cell];
    if (c.v === LOCK && img.an_lockbreak) { const to = h.piece === BOLT ? 11 : 6; c.lb = { t0: G.t, from: 0, to }; const lw = wait((to + 1) / 16 * 1000 * (G.turbo ? 0.5 : 1)); if (empty) lw.then(() => { c.lb = null; }); else { await lw; c.lb = null; } }
    c.v = h.piece; c.sx = c.sy = 1.4; sparks(x, y, 9, '#ffe45c');
    const pt = tween(150, (u) => { c.sx = c.sy = 1.4 - 0.4 * easeOut(u); if (u >= 1) c.sx = c.sy = 1; }); if (!empty) { await pt; await wait(60 * K); }
  }
  { const lost = (ev.board || []).filter((v, i) => v === LOCK && cells[i].v !== LOCK).length,     hold = cells.reduce((n, c) => n + (c.v === LOCK), 0); if (lost && ev.mega && ev.prize) { G.brokeMsg = { t: G.t, s: `${lost} LOCK${lost > 1 ? 'S' : ''} BROKE.`, n: hold, v: (ev.prize / 10).toLocaleString('en-US') + 'X' }; G.brokeT = 0; await wait(G.turbo || G.skip ? 350 : 1000); } }
  if (ev.forks.length) {
    const locks = cells.map((c, i) => (c.v === LOCK ? i : -1)).filter((i) => i >= 0), bytes = new Set(ev.forks);
    if (ev.mega && ev.prize) {    
      G.held = { n: 0, of: locks.length, t: 1e9, amt: null };
      for (let q = 0; q < locks.length; q++) { const c = cells[locks[q]], [x, y] = cellXY(locks[q]); G.held.n = q + 1; sfx('land', 0.55, 1 + 0.07 * q); sparks(x, y, 8, '#ffe45c'); (G.lights = G.lights || []).push({ x, y, t0: G.t }); tween(230, (u) => { c.sx = c.sy = 1 + 0.32 * Math.sin(Math.min(1, u) * Math.PI); if (u >= 1) c.sx = c.sy = 1; }); await wait(125); }
      await wait(260);
    }
    for (const l of locks) { const [x, y] = cellXY(l); for (const f of ev.forks) { const fc = f % COLS, fr = (f / COLS) | 0, lc = l % COLS, lr = (l / COLS) | 0; if (Math.abs(fc - lc) + Math.abs(fr - lr) === 1) { const [x2, y2] = cellXY(f); bolt(x, y, x2, y2, 0.3); } } }
    const lockNow = locks.length + (HOOKS.__plant ? 1 : 0); G.thrLk = lockNow; G.lkT = G.t; G.prizeT = G.t; sfx('land', 0.5, 1.6); { const bd = (ev.board || []).slice(); (ev.hits || []).forEach((h) => { bd[h.cell] = h.piece; }); const exp = bd.filter((v) => v === LOCK).length; G.strikeLog = G.strikeLog || []; if (ev.prize) { const pays = G.lvPay || [], ix = pays.indexOf(ev.prize), LVs = G.lv || []; G.strikeLog.push(ix >= 0 && lockNow === exp && exp >= LVs[ix] && (ix === 2 || exp < LVs[ix + 1])); } else G.strikeLog.push(lockNow === exp || !ev.mega); }
    if (ev.mega && ev.prize) { const pays = G.lvPay || [20000, 60000, 250000], lv = Math.max(0, pays.indexOf(ev.prize)); G.ladder = G.ladder || {}; G.ladder[lv] = true; if (G.plan && G.plan.maxWin && ev.prize / 10 * bet() + G.win >= 25000 * bet() - 1e-6) { if (G.winFreeze == null) G.winFreeze = G.win; G.capHit = true; } G.capLocks = lockNow; G.held = { n: lockNow, t: 1e9, amt: null }; }
    if (ev.mega) { G.callout = { s: 'FULL STORM', t: 0, d: 0.5 + 0.1 * lockNow + 1.9, big: true, pl: 'gold', lk: lockNow, amt: G.capHit ? null : (ev.prize || 0) / 10 * bet() }; ev.forks.forEach((f) => { const [x, y] = cellXY(f); bolt(x + (Math.random() - 0.5) * 40, -20, x, y, 0.5); }); shake(16); }
    G.flash = 0.8; shake(8); await wait(G.turbo ? 160 : 340);
    ev.forks.forEach((f) => { cells[f].v = BOLT; cells[f].sx = cells[f].sy = 1.35; cells[f].lb = { t0: G.t, from: 8, to: 11 }; const [x, y] = cellXY(f); sparks(x, y, 5, '#ffe45c'); });
    await tween(260, (u) => ev.forks.forEach((f) => { cells[f].sx = cells[f].sy = 1.35 - 0.35 * easeOut(u); })); ev.forks.forEach((f) => { cells[f].lb = null; });
  }
  G.locks = cells.reduce((n, c) => n + (c.v === LOCK), 0); G.landed = ev.n;
  for (const w of ev.waves) await runWave(w);
  G.thrLk = null; G.chain = 0; G.locks = cells.reduce((n, c) => n + (c.v === LOCK), 0);
  await wait((empty ? 260 : 300) * K);
}

const libs = {};
async function demoBook(mode) {
  if (!libs[mode]) { const j = await (await fetch(`./math/${mode}.json`)).json(); j.tw = BigInt(j.totalWeight); libs[mode] = j; }
  const Lb = libs[mode], force = (HOOKS.__force && HOOKS.__force.length) ? 'id:' + HOOKS.__force.shift() : qs.get('force');
  if (force) {
    const has = (b, t) => b.events.some((e) => e.type === t);
    const pick = force.startsWith('id:') ? (Lb.books.find((b) => String(b.id) === force.slice(3)) || (() => { throw Object.assign(new Error('forced book ' + force + ' is not in the ' + mode + ' demo set'), { code: 'ERR_FORCE' }); })()) : force === 'bonus' ? Lb.books.find((b) => has(b, 'bonus')) : force === 'big' ? Lb.books.find((b) => b.payoutMultiplier >= 1000) : force === 'top' ? Lb.books.reduce((a, b) => (b.payoutMultiplier > a.payoutMultiplier ? b : a)) : force === 'zero' ? Lb.books.find((b) => b.payoutMultiplier === 0) : null;
    if (pick) return pick;
    throw Object.assign(new Error('forced round ' + force + ' is not in the ' + mode + ' demo set'), { code: 'ERR_FORCE' });
  }
  const r = BigInt(Math.floor(Math.random() * 2 ** 52)) * Lb.tw / (2n ** 52n); let acc = 0n;
  for (const b of Lb.books) { acc += BigInt(b.weight); if (acc > r) return b; } return Lb.books[Lb.books.length - 1];
}
 
function templePlate() { return `KEEP ${G.lv[0]} LOCKS|= ${(G.lvPay[0] / 10).toLocaleString('en-US')}X`; }
const toast = (s, d = 2.4) => { G.toast = { s, d, t: 0 }; };
const REFUSED = { ERR_IPB: 'BALANCE TOO LOW', ERR_GLE: 'YOUR GAMBLING LIMIT IS REACHED', ERR_LOC: 'NOT AVAILABLE IN YOUR REGION', ERR_MAINTENANCE: 'THE GAME SERVER IS BEING SERVICED' }, EXPIRED = new Set(['ERR_VAL', 'ERR_IS', 'ERR_ATE']);   

async function serverState() { const A = await post('/wallet/authenticate'); G.balance = A.balance.amount / API; const r = A.round; if (!(r && r.active && Array.isArray(r.state))) return null;
  const m = COST[r.mode] && /REEL\d|TEMPLE/.test(r.mode) ? r.mode : (r.state.find((e) => e.type === 'round') || {}).mode; if (!COST[m]) return null; return { events: r.state, mult: r.payoutMultiplier, mode: m, amount: r.amount / API }; }
async function playOpen(o, lost, stay) {   
  const snd = /^TEMPLE/.test(o.mode) ? 'SECOND ' : '', own = [bet(), G.reel, G.special === 'STORM' ? 'STORM' : null], lent = o.amount > 0 && !BETS.some((v) => Math.abs(v - o.amount) < 1e-9); G.auto = 0; G.menu = null; G.once = false;
  if (o.amount > 0) { let i = BETS.findIndex((v) => Math.abs(v - o.amount) < 1e-9); if (i < 0) { BETS.push(o.amount); BETS.sort((a, b) => a - b); i = BETS.indexOf(o.amount); } G.betI = i; }
  const mm = /^(BASE|STORM)_REEL(\d)$/.exec(o.mode); if (mm) { G.reel = +mm[2] - 1; G.special = mm[1] === 'STORM' ? 'STORM' : null; } else { G.special = o.mode; G.once = true; } await playRound(o);
  if (stay) remember(); else { if (lent) BETS.splice(BETS.indexOf(o.amount), 1); G.betI = Math.max(0, BETS.indexOf(own[0])); G.reel = own[1]; G.special = own[2]; G.once = false; remember(); }
  G.openEnd = performance.now();
  if (lost && !G.down) toast('YOUR LAST ROUND WAS FINISHED FIRST.|' + (social ? `NO ${snd}BONUS WAS STARTED.` : snd ? 'NO SECOND BONUS WAS BOUGHT.' : 'NOTHING WAS BOUGHT.'), 5); }   
function fairMult(m, events) {    
  let own = null; try { const p = roundPlan(events); if (p.ok) own = p.paid / 10; } catch (e) {   } const v = m == null || m === '' ? NaN : Number(m), near = (x) => Math.abs(x - own) < 0.01;
  if (own == null) return { mult: Number.isFinite(v) ? v : 0, ok: false }; if (!Number.isFinite(v) || near(v) || (own > 0 && [10, 100, 1000].some((s) => near(v / s)))) return { mult: own, ok: true }; return { mult: v, ok: false }; }
function cutShow(sum) {    
  for (const k of ['big', 'cover', 'callout', 'held', 'winFreeze', 'cam', 'thrLk', 'signWin', 'jump', 'endPl', 'note']) G[k] = null; for (const k of ['bonus', 'keepBonus', 'closing', 'closed', 'capHit', 'lightAll', 'dim']) G[k] = false; G.coins = []; G.pops = []; G.leadQ = []; G.winLead = 0; G.chain = 0; G.locks = -1; G.bdrop = 1; GOD.leanT = 0; GOD.s.lean = 0; templeAway();
  cells.forEach((c, i) => { if (!(c.v >= 0 && c.v < LOCK) || !c.a) c.v = quietPiece(i); c.a = 1; c.sx = c.sy = 1; c.dy = 0; c.win = false; c.hot = 0; }); G.win = Math.min(sum, 25000 * bet()); if (G.win > 0) G.note = { s: `TOTAL WIN|${money(G.win)}`, t: G.t, d: 1.7 }; }
async function playRound(open) { endAct();
  if (G.busy || G.fatal || G.down || (REPLAY && !G.replay)) return;
  const rq = order(), buys = !open && !G.replay && G.once; if (!open && G.auto > 0 && !samePrice(rq, G.autoFor)) { G.auto = 0; return toast('AUTO STOPPED.|THE PRICE OF A ROUND HAS CHANGED.', 5); }   
  if (RGS_ON && !open && !G.replay && !samePrice(rq, buys ? G.deal : G.shown)) { G.auto = 0; dropBuy(); return toast('NOTHING WAS SENT.|CHECK THE BET, THEN STRIKE AGAIN.', 5); }   
  if (!REST.done) { if (REST.wait) return; REST.wait = true; toast('ONE MOMENT', 30); await REST.p; REST.wait = false; G.toast = null; return playRound(open); }   
  const mode = open ? open.mode : G.replay ? G.replay.mode : rq.mode, cost = bet() * COST[mode]; G.priceM = COST[mode]; G.betOf = bet(); HOOKS.__celebX = null;
  if (!open && !G.replay && !G.unsure && cost > G.balance + 1e-9) { G.auto = 0; if (G.once) { G.special = null; G.once = false; } return toast('BALANCE TOO LOW'); }
  if (!open && !G.replay && G.modeMax[mode] && bet() * API > G.modeMax[mode] + 0.5) { G.auto = 0; if (G.once) { G.special = null; G.once = false; } return toast('BET TOO HIGH FOR THIS MODE', 4); }
  const began = performance.now(); if (!G.knows && !G.replay) { G.knows = true; remember(); } templeAway(); G.note = null; G.pops = []; G.signWin = null; G.maxChain = 0; G.introDone = false; G.opened = false; G.lightAll = false; G.skip = false; G.busy = true; G.win = 0; G.pops = []; G.chain = 0; G.locks = -1; G.strike = 0; G.bonus = false; G.callout = null;
  let events, mult;
  try {
    if (open) { events = open.events; mult = open.mult; }
    else if (G.replay) { events = G.replay.state; mult = G.replay.payoutMultiplier; }
    else if (RGS_ON) { if (G.unsure) { const o = await serverState(); G.unsure = false; if (o) { G.busy = false; return playOpen(o, buys); } if (cost > G.balance + 1e-9) throw { code: 'ERR_IPB' }; }   
      const d = await post('/wallet/play', rq); G.balance = d.balance.amount / API; events = d.round.state; mult = d.round.payoutMultiplier; }
    else { const b = await demoBook(mode); G.balance -= cost; events = b.events; mult = b.payoutMultiplier / 100; }
  } catch (e) { G.auto = 0; if (G.once) { G.special = null; G.once = false; }    
    if (e.code === 'ERR_FORCE') console.error(e.message); let o = null; if (e.code === 'NETWORK') G.unsure = true; if (RGS_ON) { try { o = await serverState(); } catch (e2) {   } } G.busy = false; if (o) return playOpen(o, buys && !(o.mode === rq.mode && Math.round(o.amount * API) === rq.amount));     if (EXPIRED.has(e.code)) { G.down = true; G.menu = { p: 'down', why: 'session' }; return; } return REFUSED[e.code] ? toast(REFUSED[e.code], 4) : toast('CONNECTION PROBLEM'); }
  G.coins = []; G.coinRate = 0; G.coinUntil = 0; G.ladder = {}; G.landed = 0; G.held = null; G.closed = false; G.closing = false; G.endPl = null; G.brokeT = 0; G.lkPrev = null; G.capHit = false; G.laughSeen = false; G.strikeLog = []; const said = mult, fair = fairMult(mult, events); mult = fair.mult; try { const plan = roundPlan(events); G.plan = plan; G.shownTenths = 0; G.check = null; if (!fair.ok) throw new Error('strike check: the round does not add up: ' + (plan.errors[0] || `book ${plan.paid / 10}, server ${said}`));
  for (const ev of events) {
    if (ev.type === 'round') { G.hits = ev.strikeHits || []; G.fav = ev.fav; if (ev.need) { G.need = ev.need; G.favNeed = ev.favNeed; } }
    else if (ev.type === 'board') { if (!G.introDone && Lo.portrait) { G.introDone = true; await godStrikes(); } await landBoard(ev.cells); }
    else if (ev.type === 'wave') await runWave(ev);
    else if (ev.type === 'locks') { G.chain = 0; G.locks = ev.count; if (ev.bonus) { godFace('roar', 2.4); G.callout = { s: 'STORM TEMPLE', t: 0, d: 1.6, big: true, pl: 'entry' }; shake(10); G.flash = 1; await wait(1500); } }
    else if (ev.type === 'bonus') { G.lv = [ev.storm1, ev.storm2, ev.mega]; G.lvPay = [ev.stormPays[0], ev.stormPays[1], ev.megaPay]; sfx('trigger', 0.8); godFace('roar', 2); G.note = null; G.emptyN = 0; G.brokeMsg = null; G.tp = null; G.bonus = true; await bonusIntro(); G.callout = null; G.note = { s: templePlate(), t: G.t, d: 3, tap: true };  if (ev.bought) await landBoard(ev.start); for (let q = 0; q < (ev.bought ? 28 : 44) && !(G.note && G.note.tapped); q++) await wait(50); if (G.note && G.note.tapped) G.note = null;     }
    else if (ev.type === 'strike') await playStrike(ev);
    else if (ev.type === 'bonusEnd') { const ee = events.find((e) => e.type === 'end'); const PM = G.priceM || 1; if (Lo.portrait && ee && ee.win / 10 >= (PM <= 1 ? 100 : PM === 2.5 ? 250 : 3 * PM)) { G.keepBonus = true; godFace('angry', 1.2); G.locks = -1; G.bdrop = 1; G.cam = null; await wait(120); } else { G.closing = true; await burnLocks(); await bonusClose(ee ? ee.win / 10 * bet() : G.win, ee ? ee.win / 10 : 0, PM); G.cover = { t0: G.t }; await waitReal(COVER.shut * 1000 + 40); templeAway(); G.closing = false; G.bonus = false; G.locks = -1; G.bdrop = 1; G.cam = null; await wait(300); } }
    else if (ev.type === 'end') { G.chain = 0; G.locks = -1; if (ev.win > 0 && !G.closed && (G.priceM || 1) <= 2.5 && ev.win / 10 < 10 * (G.priceM || 1) && (G.maxChain || 0) >= 2) G.note = { s: `TOTAL WIN|${money(ev.win / 10 * bet())}`, t: G.t, d: 1.7 }; if (ev.win === 0) G.lossAct = true; if (Lo.portrait && ev.win > 0 && (G.maxChain || 0) >= 5 && ev.win / 10 < 10 && ev.win / 10 >= (G.priceM || 1)) { HOOKS.__celebX = 'end moment'; sfx('strike', 0.9, 0.6); shake(9); G.flash = Math.max(G.flash, 0.5); godFace('amused', 2.2); godKick(2.4); sfx('win3', 0.9, 1); await wait(G.turbo ? 300 : 900); }   if (ev.win === 0 && Lo.portrait && GOD.idle) GOD.idle.next = GOD.t + 4; if (ev.win > 0 && ev.win / 10 >= (G.priceM || 1)) { godFace(ev.win >= 1000 ? 'roar' : ev.win >= 100 ? 'amused' : 'brow', ev.win >= 100 ? 2.4 : 1.6); } else { GOD.hold = null; GOD.slow = true; GOD.blinkClosed = GOD.t + 0.9; GOD.nextBlink2 = GOD.t + 4; if (ev.win === 0) { if ((G.priceM || 1) <= 2.5) startAct(); else G.lossAt = G.t; } } G.check = { price: G.priceM || 1, strikeOk: (G.strikeLog || []).every(Boolean), ladderOk: Object.keys(G.ladder || {}).length === events.filter((e) => e.type === 'strike' && e.mega && e.prize).length, shown: G.shownTenths, paid: ev.win, rgs: mult, ok: plan.ok && (ev.maxWin ? G.shownTenths >= ev.win : G.shownTenths === ev.win) && Math.abs(ev.win / 10 - mult) < 1e-9 }; if (!G.check.ok) console.error('strike check failed', G.check); }
    if (ev.type === 'end') { if (ev.maxWin) G.win = ev.win / 10 * bet(); const m = ev.win / 10 / 1;   
      const P = HOOKS.__plantCeleb ? 1 : G.priceM || 1, LV = P <= 1 ? [10, 100, 1000] : P === 2.5 ? [25, 250, 2500] : [1.5 * P, 3 * P, 10 * P], lvl = ev.maxWin ? 3 : m >= LV[2] ? 3 : m >= LV[1] ? 2 : m >= LV[0] ? 1 : 0;    
      const tier = ev.maxWin ? ['MAX WIN', 6.8, 22, 'gold'] : lvl >= 3 ? ['FULL STORM', 6.8, 22, 'gold'] : lvl >= 2 ? ['MEGA STRIKE', 4.9, 16, 'silver'] : lvl >= 1 ? ['BIG STRIKE', 4.1, 10, 'bronze'] : null;
      if (tier && !(G.closed && lvl < 2)) { if (Lo.portrait && lvl >= 2) { G.cover = { t0: G.t }; await waitReal(COVER.shut * 1000 + 40); GOD.leanT = 1; GOD.leanStart = GOD.t; } else if (Lo.portrait) { godFace('roar', 1.6); godKick(1.6); G.jump = { t0: G.t }; sparks(W * 0.5, Lo.by, 14, '#ffe45c'); } const spd = G.turbo ? 0.45 : 1; if (Lo.portrait && lvl >= 2) { G.big = { mini: lvl < 3, sp: lvl < 3 && (G.turbo || G.skip) ? 1.6 : 1, t0: G.t, d: tier[1] * spd, from: G.winFreeze != null ? G.winFreeze : G.win, to: ev.win / 10 * bet(), name: tier[0] }; if (ev.maxWin) G.flash = Math.max(G.flash, 1.3); else actSfx('breath', 1.2); } G.coinRate = (lvl >= 3 ? 20 : lvl >= 2 ? 16 : 12) / spd; G.coinUntil = G.t + tier[1] * spd * (lvl >= 3 ? 0.92 : 0.75); G.coinDelay = G.t + (lvl >= 3 ? 0.5 : 1.3); if (G.big) await waitReal(G.turbo ? 200 : 450); G.callout = { s: tier[0], t: 0, d: G.big || (Lo.portrait && lvl >= 2) ? tier[1] - 0.8 : tier[1], pre: ev.maxWin && G.capLocks ? `${G.capLocks} LOCKS` : null, big: true, pl: Lo.portrait ? null : tier[3], amt: ev.win / 10 * bet() }; shake(tier[2]); G.flash = Math.max(G.flash, 0.8); if (G.big || (Lo.portrait && lvl >= 2)) { const T = lvl >= 3 ? tier[1] * 1000 : G.skip ? 3000 : G.turbo ? 3300 : tier[1] * 1000;     await waitReal(T - 1300); if (G.callout) G.callout.d = G.callout.t + 0.4; await waitReal(800); G.cover = { t0: G.t }; await waitReal(COVER.shut * 1000 + 40); GOD.leanT = 0; GOD.s.lean = 0; G.big = null; if (G.keepBonus) { G.keepBonus = false; G.bonus = false; G.bdrop = 1; } templeAway(); cells.forEach((c, i) => { if (c.v === LOCK) c.v = quietPiece(i); if (!c.a) { c.v = quietPiece(i); c.a = 1; c.sx = c.sy = 1; c.dy = 0; c.win = false; c.hot = 0; } }); G.coins = []; G.emb = []; G.callout = null; G.pops = []; godFace('amused', 3.2); await waitReal(400); G.cover = null; } else { await wait(G.turbo ? tier[1] * 450 : tier[1] * 1000); } GOD.leanT = 0; G.cap = Infinity; G.big = null; if (G.check) G.check.laughOk = !(Lo.portrait && lvl >= 2) || !!G.laughSeen;
        if (m >= 20000 && G.win > 0) await wait(G.turbo || G.skip ? 600 : 2500); } }   
  } } catch (e) { console.error('the round could not be shown, it is settled without its show', e); cutShow((+mult || 0) * bet()); }
  if (RGS_ON && !G.replay && (mult > 0 || open)) {   

    let ok = false; for (let k = 0; k < 2 && !ok; k++) { try { const d = await post('/wallet/end-round'); G.balance = d.balance.amount / API; ok = true; } catch (e) { await wait(1000); } }
    if (!ok) { G.busy = false; G.auto = 0; dropBuy(); G.down = true; G.menu = { p: 'down', why: 'round' }; return; }
  } else if (!RGS_ON && !G.replay) G.balance += G.win;
  { const left = RGS_ON && !G.replay ? (+G.jur.minimumRoundDuration || 0) - (performance.now() - began) : 0; if (left > 0) await new Promise((r) => setTimeout(r, left)); }   
  G.busy = false; G.eye = 0; G.skip = false; G.lightAll = false; if (!G.big) GOD.leanT = 0; if (G.once) { G.special = null; G.once = false; }
  if (G.replay) { G.menu = { p: 'replay', done: true }; return; }
  if (G.auto > 0 && --G.auto > 0) { await wait(350); if (G.auto > 0) playRound(); }
}


let hits = [];
function press(id) {
  if (id === 'sound' || id === 'm_sound') return soundSwitch();
  if (REST.wait) return;   
  sfx('click');
  if (G.menu) { if (id.startsWith('m_')) menuPress(id); return; }
  if (REPLAY || G.asking) return;   
  if (id === 'menu') { if (!G.busy) { G.auto = 0; G.menu = { p: 'modes' }; } return; }   
  if (id === 'buy') { if (!G.busy && !(G.auto > 0) && !G.jur.disabledBuyFeature) G.menu = { p: 'buy', t0: G.t }; return; }
  if (id === 'strike') { if (!G.busy) { if (performance.now() - (G.openEnd || -999) < 400) return; if (Lo.portrait && G.reel < 0) return toast('PICK A REEL'); G.auto = 0; playRound(); } else if (!G.replay && !G.jur.disabledSlamstop) G.skip = true; return; }
  if (id === 'turbo') { if (G.jur.disabledTurbo) return; G.turbo = !G.turbo; remember(); return; }
  if (id === 'auto') { if (G.jur.disabledAutoplay) return; if (G.auto > 0) G.auto = 0; else if (!G.busy) { if (Lo.portrait && G.reel < 0) return toast('PICK A REEL'); G.menu = { p: 'auto', n: 10 }; } return; }   
  if (G.busy || G.auto > 0) return;   
  if (id === 'minus') { G.betI = Math.max(0, G.betI - 1); remember(); }
  else if (id === 'plus') { G.betI = Math.min(BETS.length - 1, G.betI + 1); remember(); }
  else if (id.startsWith('reel')) { G.reel = +id.slice(4); G.picked = true; remember(); if (Lo.portrait && !G.bonus) { G.pickFx = { reel: G.reel, t0: G.t, txt: PICKLINE[G.reel] }; } }
  else if (id.startsWith('pick')) { G.pick = +id.slice(4); G.special = null; }
}
canvas.addEventListener('pointerdown', (e) => {
  if (G.note && G.note.tap && G.t - G.note.t > 0.25) G.note.tapped = true;
  const r = canvas.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
  for (const h of hits) if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h && (!h.r || Math.hypot(x - h.x - h.w / 2, y - h.y - h.h / 2) <= h.r)) { if (h.id === 'm_ok' && G.menu && G.t - (G.menu.t0 || 0) < 0.35) break;     press_.id = h.id; press(h.id); break; }
});
window.addEventListener('pointerup', () => { press_.id = null; });
window.addEventListener('keydown', (e) => {
  if (document.getElementById('load')) { if (e.code === 'Space') e.preventDefault(); return; }    
  if (e.code === 'KeyM' && !e.repeat) return soundSwitch();
  if (G.menu) { if (e.code === 'Space') e.preventDefault(); if (e.code === 'Escape' && G.menu.p !== 'down' && G.menu.p !== 'replay') G.menu = null; return; }
  if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); if (!REPLAY && !e.repeat && !G.jur.disabledSpacebar) press('strike'); }
  else if (e.key >= '1' && e.key <= '5') press('reel' + (+e.key - 1));
  else if (e.key === 'ArrowLeft') press('minus'); else if (e.key === 'ArrowRight') press('plus');
});


 
let FT = 1; const ease60 = (k) => 1 - Math.pow(1 - k, FT), BAKE = new Map(), GLOW = {}, STRIP = {}, TONE = new Map();
const newC = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };
function baked(key, w, h, paint, wait = 0) {    
  let b = BAKE.get(key); if (!b) { if (BAKE.size > 420) for (const [k, v] of BAKE) if (G.pic - v.used > 240 && !v.keep) { BAKE.delete(k); if (v.c) v.c.width = v.c.height = 0; } b = { n: 0, c: null, used: 0, keep: !!G.warming }; BAKE.set(key, b); } b.used = G.pic; if (b.c) return b.c; if (b.n++ < wait) return null;
  const c = newC(w * DPR, h * DPR), g = c.getContext('2d'); g.scale(DPR, DPR); g.imageSmoothingQuality = 'high'; paint(g); return (b.c = c);
}
function glow(col) { if (GLOW[col]) return GLOW[col]; const c = newC(128, 128), g = c.getContext('2d'), q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, `rgba(${col},1)`); q.addColorStop(1, `rgba(${col},0)`); g.fillStyle = q; g.fillRect(0, 0, 128, 128); return (GLOW[col] = c); }
function glowAt(x, y, r, col, al, r2 = r) { if (al <= 0.004) return; const a = ctx.globalAlpha; ctx.globalAlpha = a * Math.min(1, al); ctx.drawImage(glow(col), x - r, y - r2, r * 2, r2 * 2); ctx.globalAlpha = a; }
function strip(key, stops) { if (STRIP[key]) return STRIP[key]; const c = newC(4, 256), g = c.getContext('2d'), q = g.createLinearGradient(0, 0, 0, 256); stops.forEach(([a, b]) => q.addColorStop(a, b)); g.fillStyle = q; g.fillRect(0, 0, 4, 256); return (STRIP[key] = c); }
const CF = typeof CTX.filter === 'string';    
const TONES = { dim: 'brightness(0.74) saturate(0.95) hue-rotate(6deg)', cold: 'brightness(1.5) saturate(0.4)', white: 'brightness(2.2) saturate(0.3)', warm: 'brightness(1.3) saturate(1.1)', amber: 'hue-rotate(-12deg) saturate(1.4)', ember: 'brightness(0.7) hue-rotate(-22deg) saturate(1.6)', gold: 'brightness(1.5) saturate(1.2)' };
function toned(im, tone) { if (!CF) return im; let M = TONE.get(im); if (!M) TONE.set(im, M = {}); if (M[tone]) return M[tone]; const c = newC(im.width, im.height), g = c.getContext('2d'); g.filter = TONES[tone]; g.drawImage(im, 0, 0); return (M[tone] = c); }
function piece(im, id, kind, L0) {    
  const L = L0 || (LoT && (G.tk || 0) >= 0.5 ? LoT : LoN), z = Math.round(L.cell * (L.big ? 0.95 : L.portrait ? 0.91 : 0.94)), pad = kind === 'sh' ? Math.ceil(z * 0.3) : 2, all = z + pad * 2;
  return [baked(`p${id}${kind}${z}`, all, all, (g) => { if (kind === 'sh') { g.shadowColor = 'rgba(3,4,24,0.6)'; g.shadowBlur = z * 0.145 * DPR; g.shadowOffsetX = -z * 0.064 * DPR; g.shadowOffsetY = z * 0.097 * DPR; } if (CF && TONES[kind]) g.filter = TONES[kind]; g.drawImage(im, pad, pad, z, z); }), all / z];
}
function txt(s, x, y, size, fill = '#fff', align = 'center', stroke = '#0a1038') {
  if (typeof s === 'string') s = say(s); if (HOOKS.__drawn) HOOKS.__drawn.add(s);   
  if (HOOKS.__box) boxOf(s, x, y, size, align); const z = Math.round(size * 4) / 4; if (typeof s === 'string' && s && typeof fill === 'string') {    
    const key = `t${s}|${z}|${fill}|${stroke}`, o = BAKE.get(key); let w = o && o.w; if (!w) { ctx.font = `${z}px ${FONT}`; w = Math.ceil(ctx.measureText(s).width + z * 0.4 + 4); } const h = Math.ceil(z * 1.7), c = baked(key, w, h, (g) => { g.font = `${z}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = Math.max(2, z * 0.16); g.strokeStyle = stroke; g.strokeText(s, w / 2, h / 2); g.fillStyle = fill; g.fillText(s, w / 2, h / 2); }, 3); BAKE.get(key).w = w;
    if (c) { const in_ = z * 0.2 + 2, X = align === 'center' ? x - w / 2 : align === 'right' ? x - w + in_ : x - in_, sn = (v) => Math.round(v * DPR) / DPR; ctx.font = `${size}px ${FONT}`; ctx.drawImage(c, sn(X), sn(y - h / 2), c.width / DPR, c.height / DPR); return; } }
  ctx.font = `${size}px ${FONT}`; ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  ctx.lineWidth = Math.max(2, size * 0.16); ctx.strokeStyle = stroke;
  ctx.strokeText(s, x, y); ctx.fillStyle = fill; ctx.fillText(s, x, y);
}


const GOD = { built: false, L: {}, s: { tilt: 0, tiltV: 0, jaw: 0, jawV: 0, lid: 0, lidV: 0, brow: 0, browV: 0, look: 0, lookV: 0, beard: 0, beardV: 0, hair: 0, hairV: 0, jolt: 0, joltV: 0, flare: 0, lean: 0, leanV: 0 }, nextBlink: 3, blinkT: 0, t: 0, face: "closed", nextBlink2: 3, blinkClosed: 0, hold: null };
function mkLayer(src, cx, cy, rx, ry, core = 0.5) {
  const w = Math.ceil(rx * 2), h = Math.ceil(ry * 2), c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
  x.drawImage(src, cx - rx, cy - ry, w, h, 0, 0, w, h); x.globalCompositeOperation = 'destination-in'; x.save(); x.translate(rx, ry); x.scale(rx, ry);
  const g = x.createRadialGradient(0, 0, core, 0, 0, 1); g.addColorStop(0, '#fff'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(-1, -1, 2, 2); x.restore(); return { c, cx, cy, rx, ry };
}
function buildGod() {
  if (GOD.built || !img.bg || !img.bgo) return; const o = img.bgo, b = img.bg;
  GOD.L = { eyeL: mkLayer(o, 432, 131, 62, 36, 0.55), eyeR: mkLayer(o, 606, 131, 62, 36, 0.55), browL: mkLayer(o, 432, 92, 90, 30, 0.4), browR: mkLayer(o, 606, 92, 90, 30, 0.4),
    stache: mkLayer(b, 515, 226, 200, 52, 0.45), beard: mkLayer(b, 515, 345, 165, 110, 0.4), hairL: mkLayer(b, 295, 150, 95, 170, 0.35), hairR: mkLayer(b, 735, 150, 95, 170, 0.35) }; GOD.built = true;
}
const spr = (s, k, target, K, Dm, dt) => { s[k + 'V'] += (target - s[k]) * K * dt; s[k + 'V'] *= Math.exp(-Dm * dt); s[k] += s[k + 'V'] * dt; };
function godKick(p) { const s = GOD.s; s.browV -= 40 * p; s.beardV += (Math.random() < 0.5 ? -1 : 1) * 70 * p; s.hairV += (Math.random() < 0.5 ? -1 : 1) * 60 * p; s.joltV += 90 * p; s.tiltV += (Math.random() < 0.5 ? -1 : 1) * 0.35 * p; s.jawV += 12 * p; s.flare = Math.max(s.flare, p); }
function godUpdate(dt) {
  const s = GOD.s; GOD.t += dt; dt = Math.min(dt, 0.033);
  let lid = G.eye > 0.01 ? G.eye : 0;
  if (lid > 0.3) { GOD.nextBlink -= dt; if (GOD.nextBlink < 0) { GOD.blinkT = 0.14; GOD.nextBlink = 2 + Math.random() * 3.5; } } if (GOD.blinkT > 0) { GOD.blinkT -= dt; lid = 0.04; }
  spr(s, 'lid', lid, 380, 20, dt);
  
  let jawT = 0, tiltT = 0, browT = 0, lookO = null; const I = GOD.idle = GOD.idle || { next: 6, act: null };
  if (Lo.portrait && !G.busy && !G.bonus && !G.big && GOD.t > I.next && !I.act) { const L = (G.lossAct ? ['dust', 'drum', 'shrug'] : ['glance', 'bob', 'puff', 'stir', 'grumble']).filter((x) => x !== I.last), k = HOOKS.__act || L[Math.floor(Math.random() * L.length)]; I.last = k; G.lossAct = false; I.act = { k, t0: GOD.t, side: Math.random() < 0.5 ? -1 : 1 }; if (k === 'drum') { const c = cells[Math.floor(Math.random() * cells.length)]; G.stir = { c, t0: GOD.t + 0.5 }; } if (k === 'stir') { const c = cells[Math.floor(Math.random() * cells.length)]; G.stir = { c, t0: GOD.t }; } if (k === 'puff') GOD.puff = { t0: GOD.t + 0.35, side: I.act.side }; }
  if (I.act) { const a = I.act, u = GOD.t - a.t0; if (a.k === 'dust') { jawT = u > 0.3 && u < 1.3 ? 0.9 : 0; browT = u < 1.3 ? -3 : 0; if (u > 0.5 && u < 1.4 && Math.random() < 0.5) sparks(Lo.bx + Math.random() * Lo.cell * COLS * (Lo.xw || 1), Lo.by + Math.random() * Lo.cell * 2, 7, '#e8e2ff', 1.6); if (u > 0.3 && !a.s) { a.s = 1; sfx('rain', 0.5, 1.4); } } else if (a.k === 'drum') { tiltT = u < 1.6 ? 0.4 * Math.sin(u * 14) : 0; browT = u < 1.6 ? -4 : 0; if (u > 0.5 && !a.s) { a.s = 1; shake(3); sfx('land', 0.5, 0.7); } } else if (a.k === 'shrug') { tiltT = u < 1.2 ? a.side * 0.35 * Math.sin(Math.min(1, u / 1.2) * Math.PI) : 0; browT = u < 1.4 ? 4 : 0; if (u > 0.9 && !a.s) { a.s = 1; shake(4); sfx('rain', 0.7, 0.5); } } else if (a.k === 'glance') { lookO = a.side * (u < 1.8 ? 6 : 0); browT = u > 0.3 && u < 1.8 ? -4 : 0; } else if (a.k === 'grumble') { jawT = u > 0.1 && u < 1.2 ? 0.5 + 0.3 * Math.sin(u * 30) : 0; browT = u < 1.4 ? -5 : 0; tiltT = u < 1.4 ? 0.05 * Math.sin(u * 40) : 0; if (u < 0.05 && !a.s) { a.s = 1; shake(5); sfx('rain', 0.6, 0.6); GOD.bolt = { t0: GOD.t + 0.05, d: 0.4, side: a.side, i: Math.floor(Math.random() * 5) }; } } else if (a.k === 'bob') { tiltT = u < 2 ? 0.3 * Math.sin(u * 9) * Math.min(1, u * 2) : 0; browT = u < 2 ? -2 : 0; } else { jawT = u > 0.15 && u < 0.9 ? 0.9 : 0; browT = u < 0.9 ? -2 : 0; } if (u > (a.k === 'bob' ? 2.2 : 2)) { I.act = null; I.next = GOD.t + 5 + Math.random() * 4; } }
  if (G.busy || G.bonus) I.next = Math.max(I.next, GOD.t + 4);
  const PF = G.pickFx && G.t - G.pickFx.t0 < 1.7 ? G.pickFx : null, side = PF ? ((PF.reel + 0.5) / COLS - 0.5) * 2 : 0; if (PF) { const pa = G.t - PF.t0; if (pa < 1.5) { lookO = side * 6.5; tiltT = side * 0.09; browT = -4; } }
  const look = lookO != null ? lookO : G.reel >= 0 ? ((G.reel + 0.5) / COLS - 0.5) * 2 : 0.6 * Math.sin(GOD.t * 0.4);
  spr(s, 'look', look, 120, 11, dt); spr(s, 'brow', -lid * 3.5 + browT, 200, 10, dt); const wvS = (G.storm || 0) * 5; const stB = (G.storm || 0) > 0.6 ? 2.2 : 0; spr(s, 'beard', stB * 0.6 + (0.8 + wvS * 1.6) * Math.sin(CK.beard), 60, 3.5, dt); spr(s, 'hair', stB + (0.7 + wvS * 1.4) * Math.sin(CK.hair2 + 1), 50, 3.2, dt); spr(s, 'jolt', 0, 260, 12, dt); spr(s, 'tilt', tiltT, 90, 6, dt); spr(s, 'jaw', jawT, 160, 9, dt); spr(s, 'lean', GOD.leanT || 0, 70, 9, dt); s.flare *= Math.exp(-3 * dt);
}

const GW = 16, GH = 12, GY = 520;   
function godDisp(x, y) {
  
  const s = GOD.s, g = (cx, cy, rx, ry) => Math.exp(-(((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2));
  const q = Math.hypot((x - 515) / 215, (y - 175) / 175), F = q <= 1 ? 1 : Math.max(0, 1 - (q - 1) / 0.55), Fs = F * F * (3 - 2 * F);
  const ang = s.look * 0.03 + s.tilt, rx = x - 515, ry = y - 520, c = Math.cos(ang), sn = Math.sin(ang);
  const rdx = rx * c - ry * sn - rx + s.look * 8, rdy = rx * sn + ry * c - ry + s.jolt * 1.4;
  const beard = g(515, 345, 190, 140), hl = g(250, 200, 140, 250), hr = g(780, 200, 140, 250);
  let sx = beard * s.beard * 6 + (hl + hr) * s.hair * 10, sy = beard * Math.abs(s.beard) * 4 + (hl + hr) * Math.abs(s.hair) * 3 + g(515, 300, 170, 70) * s.jaw * 10 + (y > 250 ? 0.01 * Math.sin(GOD.t * 1.4) * (y - 250) * 0.3 : 0);
  const dx = Fs * rdx + (1 - Fs) * (sx + rdx * 0.35), dy = Fs * rdy + (1 - Fs) * (sy + rdy * 0.35);
  const f = Math.max(0, Math.min(1, (GY - y) / 140)), f2 = f * f * (3 - 2 * f), edge = Math.max(0, Math.min(1, x / 90, (1024 - x) / 90));
  return [dx * f2 * edge, dy * f2];
}
function drawGod(k, ox, oy, im) {
  buildGod(); if (!GOD.built) return; const s = GOD.s, L = GOD.L, lid = Math.max(0, Math.min(1, s.lid)), sw = im.width / 1024;
  const P = []; for (let r = 0; r <= GH; r++) for (let c = 0; c <= GW; c++) { const x = c / GW * 1024, y = r / GH * GY, [dx, dy] = godDisp(x, y); P.push([x + dx, y + dy, x, y]); }
  
  const draw = (a, b, c) => { const [x0, y0, u0, v0] = a, [x1, y1, u1, v1] = b, [x2, y2, u2, v2] = c, d = (u1 - u0) * (v2 - v0) - (u2 - u0) * (v1 - v0); if (!d) return;
    const A = ((x1 - x0) * (v2 - v0) - (x2 - x0) * (v1 - v0)) / d, C = ((x2 - x0) * (u1 - u0) - (x1 - x0) * (u2 - u0)) / d, B = ((y1 - y0) * (v2 - v0) - (y2 - y0) * (v1 - v0)) / d, D = ((y2 - y0) * (u1 - u0) - (y1 - y0) * (u2 - u0)) / d;
    const E = x0 - A * u0 - C * v0, F = y0 - B * u0 - D * v0, cx = (x0 + x1 + x2) / 3, cy = (y0 + y1 + y2) / 3, o = (px, py) => [ox + (px + (px - cx) * 0.03) * k, oy + (py + (py - cy) * 0.03) * k];
    ctx.save(); ctx.beginPath(); let q = o(x0, y0); ctx.moveTo(q[0], q[1]); q = o(x1, y1); ctx.lineTo(q[0], q[1]); q = o(x2, y2); ctx.lineTo(q[0], q[1]); ctx.closePath(); ctx.clip();
    ctx.transform(A * k, B * k, C * k, D * k, ox + E * k, oy + F * k); ctx.scale(1 / sw, 1 / sw); ctx.drawImage(im, 0, 0); ctx.restore(); };
  for (let r = 0; r < GH; r++) for (let c = 0; c < GW; c++) { const i = r * (GW + 1) + c, a = P[i], b = P[i + 1], d = P[i + GW + 1], e = P[i + GW + 2]; draw(a, b, d); draw(b, e, d); }
  if (lid > 0.02) { const ex = s.look * 6, clip = Math.min(1, lid * 1.25), at = (l) => { const [dx, dy] = godDisp(l.cx, l.cy); ctx.save(); ctx.translate(ox + (l.cx + dx + ex) * k, oy + (l.cy + dy) * k); ctx.beginPath(); ctx.rect(-l.rx * k, -clip * l.ry * 0.62 * k, l.rx * 2 * k, clip * l.ry * 1.24 * k); ctx.clip(); ctx.drawImage(l.c, -l.rx * k, -l.ry * k, l.rx * 2 * k, l.ry * 2 * k); ctx.restore(); }; at(L.eyeL); at(L.eyeR); }
  if (s.flare > 0.03 && lid > 0.2) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (const ex of [432, 606]) { const [dx, dy] = godDisp(ex, 131), x = ox + (ex + dx + s.look * 6) * k, y = oy + (131 + dy) * k, R = 52 * k * (0.8 + s.flare), g = ctx.createRadialGradient(x, y, 0, x, y, R); g.addColorStop(0, `rgba(255,255,255,${0.8 * s.flare})`); g.addColorStop(1, 'rgba(120,150,255,0)'); ctx.fillStyle = g; ctx.fillRect(x - R, y - R, 2 * R, 2 * R); } ctx.restore(); }
}


function godFace(n, hold) { note_(HOOKS.__faceLog = HOOKS.__faceLog || [], [+G.t.toFixed(1), n, hold || 0]); if (GOD.face !== n) { GOD.face = n; godKick(0.35); } if (hold) GOD.hold = { face: n, until: GOD.t + hold }; }
function godPick() {
  if (GOD.hold && GOD.t < GOD.hold.until) return GOD.hold.face;
  if (GOD.blinkClosed > GOD.t) return 'closed';
  return G.reel >= 0 ? 'open' : 'closed';
}
function drawGod2() {
  const f = GOD.blinkClosed > GOD.t ? 'closed' : godPick(); if (f !== GOD.face) godFace(f);
  if (GOD.face === 'open' && GOD.t > GOD.nextBlink2 && !(GOD.hold && GOD.t < GOD.hold.until)) { GOD.blinkClosed = GOD.t + (GOD.slow ? 0.45 : 0.12); GOD.nextBlink2 = GOD.t + 2.5 + Math.random() * 3; GOD.slow = false; }
  const im = img['god_' + GOD.face]; if (!im) return; const P = godPlace(), s = GOD.s, breath = 1 + 0.006 * Math.sin(GOD.t * 1.3), mx = W / 2, my = P.oy + 645 * P.ks;
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, Lo.by); ctx.clip();
  ctx.translate(mx, my + s.jolt * 0.6); ctx.rotate(s.tilt * 0.06 + s.look * 0.006); ctx.scale(breath * (1 + 0.004 * s.flare), breath); ctx.translate(-mx, -my);
  ctx.drawImage(im, P.ox, P.oy, 1024 * P.ks, 1536 * P.ks);
  if (Math.abs(G.rim || 0) > 0.02) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.abs(G.rim) * 0.3; ctx.drawImage(im, P.ox + Math.sign(G.rim) * 5, P.oy, 1024 * P.ks, 1536 * P.ks); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
  if (s.flare > 0.03 && GOD.face !== 'closed') { ctx.globalCompositeOperation = 'lighter'; for (const [x, y] of [[385, 425], [660, 420]]) { const px = P.ox + x * P.ks, py = P.oy + y * P.ks, R = 60 * P.ks * (0.8 + s.flare), g = ctx.createRadialGradient(px, py, 0, px, py, R); g.addColorStop(0, `rgba(255,255,255,${0.8 * Math.min(1, s.flare)})`); g.addColorStop(1, 'rgba(120,150,255,0)'); ctx.fillStyle = g; ctx.fillRect(px - R, py - R, 2 * R, 2 * R); } }
  ctx.restore();
}



G.coins = [];
function metalText(str, x, y, size, k = 1) { if (typeof str === 'string') str = say(str); if (HOOKS.__drawn) HOOKS.__drawn.add(str);    
  ctx.save(); ctx.font = `${size}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  ctx.lineWidth = Math.max(5, size * 0.24); ctx.strokeStyle = '#2a1204'; ctx.strokeText(str, x, y + size * 0.05); ctx.lineWidth = Math.max(3, size * 0.1); ctx.strokeStyle = '#a15d14'; ctx.strokeText(str, x, y);
  const g = ctx.createLinearGradient(0, y - size * 0.5, 0, y + size * 0.5); g.addColorStop(0, '#fffbe0'); g.addColorStop(0.42, '#ffe27a'); g.addColorStop(0.5, '#ffc040'); g.addColorStop(0.78, '#f0a020'); g.addColorStop(1, '#c8780c');
  ctx.globalAlpha = k; ctx.fillStyle = g; ctx.fillText(str, x, y); ctx.globalAlpha = 0.55 * k; ctx.fillStyle = '#fffbe0'; ctx.save(); ctx.beginPath(); ctx.rect(x - size * 20, y - size * 0.5, size * 40, size * 0.09); ctx.clip(); ctx.fillText(str, x, y - size * 0.02); ctx.restore(); ctx.restore();
}

const MAXS = { rise: 0.75, first: 1.05, step: 0.42, gate: 3.75, wide: [0.272, 0.36, 0.435, 0.572, 0.643, 0.726], tall: [0.172, 0.302, 0.408, 0.592, 0.708, 0.824], cw: { wide: 0.082, tall: 0.128 }, top: { wide: 0.135, tall: 0.128 }, foot: { wide: 0.33, tall: 0.28 } };
function maxPic(which) {    
  const n = (Lo.land ? 'wide_' : 'tall_') + which, M = G.maxC = G.maxC || {}; if (M[n]) return M[n]; const im = img['max_' + n]; if (!im) return null; const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0); if (Lo.land) { g.globalCompositeOperation = 'destination-out'; for (const [y0, y1] of [[0, im.height * 0.16]]) for (const sd of [0, 1]) { const q = g.createLinearGradient(0, y0, 0, y1); q.addColorStop(0, 'rgba(0,0,0,1)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(sd ? im.width * 0.78 : 0, 0, im.width * 0.22, y1); } const q2 = g.createLinearGradient(0, 0, 0, im.height * 0.01); q2.addColorStop(0, 'rgba(0,0,0,1)'); q2.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q2; g.fillRect(im.width * 0.22, 0, im.width * 0.56, im.height * 0.01); return (M[n] = c); }    
  g.globalCompositeOperation = 'destination-out'; const e = im.width * 0.014, t = im.height * 0.03, f = im.height * 0.16; for (const [x0, y0, x1, y1] of [[0, 0, e, 0], [im.width, 0, im.width - e, 0], [0, 0, 0, t], [0, im.height, 0, im.height - f]]) { const q = g.createLinearGradient(x0, y0, x1, y1); q.addColorStop(0, 'rgba(0,0,0,1)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(Math.min(x0, x1), Math.min(y0, y1), Math.abs(x1 - x0) || im.width, Math.abs(y1 - y0) || im.height); } return (M[n] = c);
}
function columnLight(i) {    
  const k = Lo.land ? 'wide' : 'tall', id = 'col' + k + i, M = G.maxC; if (M[id]) return M[id]; const im = maxPic('dark'), w = Math.ceil(im.width * MAXS.cw[k]), y0 = Math.floor(im.height * MAXS.top[k]), h = Math.ceil(im.height * (MAXS.foot[k] - MAXS.top[k])), x0 = Math.round(im.width * MAXS[k][i] - w / 2), c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.drawImage(im, x0, y0, w, h, 0, 0, w, h); g.globalCompositeOperation = 'multiply'; g.fillStyle = '#ffcf4a'; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'color-dodge'; g.fillStyle = '#6a4210'; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'lighter'; const gl = g.createLinearGradient(0, 0, w, 0); gl.addColorStop(0.1, 'rgba(255,170,40,0)'); gl.addColorStop(0.5, 'rgba(255,214,110,0.42)'); gl.addColorStop(0.9, 'rgba(255,170,40,0)'); g.fillStyle = gl; g.fillRect(0, 0, w, h);    
  { const s = document.createElement('canvas'); s.width = w; s.height = h; const sg = s.getContext('2d', { willReadFrequently: true }); sg.drawImage(im, x0, y0, w, h, 0, 0, w, h); const S = sg.getImageData(0, 0, w, h), D = g.getImageData(0, 0, w, h); for (let q = 0; q < S.data.length; q += 4) { const lu = 0.3 * S.data[q] + 0.59 * S.data[q + 1] + 0.11 * S.data[q + 2], a = Math.min(1, Math.max(0, (lu - 62) / 40)); D.data[q + 3] = Math.round(D.data[q + 3] * a); } g.putImageData(D, 0, 0); }    
  g.globalCompositeOperation = 'destination-in'; const q = g.createLinearGradient(0, 0, w, 0); q.addColorStop(0, 'rgba(0,0,0,0)'); q.addColorStop(0.16, 'rgba(0,0,0,1)'); q.addColorStop(0.84, 'rgba(0,0,0,1)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, w, h); const v = g.createLinearGradient(0, 0, 0, h); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(0.08, 'rgba(0,0,0,1)'); v.addColorStop(0.95, 'rgba(0,0,0,1)'); v.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = v; g.fillRect(0, 0, w, h); return (M[id] = { c, x0, y0 });
}
function maxFlood(B, dt, t, ox, oy, pw, ph) {    
  const im = img.coins; if (!im) return; const L = !!Lo.land, asp = ph / pw, M = B.mc = B.mc || [], gate = L ? [0.502, 0.285, 0.04] : [0.5, 0.25, 0.055], hair = L ? [0.503, 0.6, 0.165, 0.215] : [0.5, 0.485, 0.225, 0.115], sh = L ? [[0.2, 0.335, 0.622], [0.675, 0.81, 0.622]] : [[0.07, 0.25, 0.53], [0.76, 0.93, 0.53]], d0 = L ? 0.024 : 0.04;
  const rate = (t < 1.1 ? 230 : 150) * (0.65 + 0.35 * Math.sin(t * 7.3) * Math.sin(t * 3.1 + 1)); B.ma = Math.min(12, (B.ma || 0) + rate * dt); const cap = 330;
  while (B.ma >= 1) { B.ma -= 1; if (M.length >= cap) break; const u = Math.random() * 2 - 1, r = Math.random(); M.push({ x: gate[0] + u * gate[2], y: gate[1] + 0.03 * Math.random(), vx: (u * 0.16 + (Math.random() - 0.5) * 0.52) * (0.5 + Math.random()), vy: -0.12 - 0.42 * Math.random() * Math.random(), d: d0 * (r < 0.12 ? 1.7 + 0.5 * Math.random() : 0.65 + 0.6 * Math.random()), ph: Math.random() * 12, w: 8 + 9 * Math.random(), rest: 0, a: 0 }); }
  const n = [0, 0]; for (const c of M) if (c.rest > 0) n[c.side]++;
  for (const c of M) { c.a = Math.min(1, c.a + dt * 9); if (c.rest > 0) { c.rest -= dt; if (c.rest <= 0) { c.vx = (c.side ? 1 : -1) * (Math.random() < 0.6 ? 1 : -1) * (0.05 + 0.1 * Math.random()); c.vy = -0.12; c.free = true; } continue; }
    c.vy += 1.5 * dt; const y0 = c.y; c.x += c.vx * dt; c.y += c.vy * dt; c.ph += c.w * dt;
    if (!c.free) { const hx = (c.x - hair[0]) / hair[2], hy = (c.y - hair[1]) / hair[3]; if (c.vy > 0 && hy < 0 && hx * hx + hy * hy < 1) { c.y = hair[1] - hair[3] * Math.sqrt(Math.max(0, 1 - hx * hx)); c.vx += Math.sign(hx || c.vx) * (0.9 + 1.2 * Math.random()) * dt + hx * 1.6 * dt; c.vy = Math.min(c.vy, 0.05 + Math.abs(hx) * 0.45); if (Math.random() < dt * 5) c.vy = -0.16; }
      for (let q = 0; q < 2; q++) { const [a, b, y] = sh[q]; if (c.vy > 0 && c.x > a && c.x < b) { const m = (c.x - a) / (b - a) * 2 - 1, top = y + 0.035 * m * m - Math.min(0.06, n[q] * 0.0011) * (1 - m * m) * Math.random(); if (y0 <= top && c.y >= top) { c.y = top; c.side = q; c.rest = 0.5 + 1.5 * Math.random(); } } } } }
  B.mf = (B.mf || 0) - dt; if (t > 0.35 && B.mf <= 0) { B.mf = 0.16 + 0.2 * Math.random(); const sd = Math.random() < 0.5 ? -1 : 1; (B.fc = B.fc || []).push({ x: W * (sd < 0 ? -0.01 + 0.1 * Math.random() : 0.91 + 0.1 * Math.random()), y: -80, vy: H * (0.5 + 0.3 * Math.random()), d: Math.min(W, H) * (0.17 + 0.09 * Math.random()), ph: Math.random() * 12 }); }
  B.mc = M.filter((c) => c.y < 1.02); for (const big of [0, 1]) for (const c of B.mc) { const bg = c.d > d0 * 1.5 ? 1 : 0; if (bg !== big) continue; const f = Math.floor(c.ph) % 12, d = c.d * pw; ctx.globalAlpha = c.a; ctx.drawImage(im, (f % 4) * 200, Math.floor(f / 4) * 200, 200, 200, ox + c.x * pw - d / 2, oy + c.y * ph - d / 2, d, d); } ctx.globalAlpha = 1;
  for (const c of B.fc || []) { c.vy += H * 0.7 * dt; c.y += c.vy * dt; c.ph += 7 * dt; const f = Math.floor(c.ph) % 12; ctx.drawImage(im, (f % 4) * 200, Math.floor(f / 4) * 200, 200, 200, c.x - c.d / 2, c.y - c.d / 2, c.d, c.d); } if (B.fc) B.fc = B.fc.filter((c) => c.y < H + 100);    
}
function drawMaxScene(B, age, bot, dt) {
  const D = maxPic('dark'), L = maxPic('lit'); if (!D || !L) return false; const k = Lo.land ? 'wide' : 'tall', full = Lo.land ? bot + 8 : H, open = age >= MAXS.gate, ez = (u) => 1 - Math.pow(1 - Math.min(1, Math.max(0, u)), 3);
  const head = Lo.land ? 0 : Math.max(34, bot * 0.085), s = Lo.land ? Math.max(W / D.width, bot / (D.height * 0.84)) : Math.min(W / D.width, (bot - head) / (D.height * 0.86)), pw = D.width * s, ph = D.height * s, ox = (W - pw) / 2, up = ez(age / MAXS.rise), breathe = Math.sin(G.t * 2.2) * 2, oy = (Lo.land ? 0 : Math.max(head, (bot - ph) * 0.75)) + (1 - up) * bot * 0.4 + breathe;
  ctx.save(); ctx.beginPath(); ctx.rect(-24, -24, W + 48, full + 24); ctx.clip(); const bg = Lo.land ? img.bank_wide : img.bank_tall, bk = Math.max(W / bg.width, full / bg.height) * 1.04; ctx.fillStyle = Lo.land ? '#0d0647' : '#150a56'; ctx.fillRect(-24, -24, W + 48, full + 24); if (!Lo.land) { ctx.globalAlpha = 0.14; ctx.drawImage(bg, (W - bg.width * bk) / 2, (full - bg.height * bk) / 2, bg.width * bk, bg.height * bk); ctx.globalAlpha = 1; }
  const nHit = Math.floor((age - MAXS.first) / MAXS.step) + 1, sinceHit = age - MAXS.first - (nHit - 1) * MAXS.step, sink = nHit > 0 && !open ? 6 * Math.exp(-sinceHit * 9) * Math.cos(sinceHit * 20) : 0, S = maxPic('strain'), hard = S && !open && nHit < 3;
  const lh = open ? Math.sin(G.t * 9) * 1.6 : sink, tr = hard && up > 0.9 ? Math.sin(G.t * 46) * 1.1 : 0; ctx.drawImage(open ? L : hard ? S : D, ox + tr, oy + lh, pw, ph);    
  if (!open) for (let i = 0; i < 6; i++) { const t = age - MAXS.first - i * MAXS.step; if (t < 0) break; const q = columnLight(i); ctx.globalAlpha = Math.min(1, t / 0.08); ctx.drawImage(q.c, ox + tr + q.x0 * s, oy + lh + q.y0 * s, q.c.width * s, q.c.height * s); ctx.globalAlpha = 1; }
  for (let i = 0; i < 6; i++) { const t = age - MAXS.first - i * MAXS.step + 0.09, x = ox + D.width * MAXS[k][i] * s, y1 = oy + D.height * MAXS.top[k] * s; if (t < 0 || t > 0.34) continue; if ((B.hits || 0) <= i) { B.hits = i + 1; sfx('strike', 0.7, 0.85 + i * 0.07); shake(5 + i); } const w = pw * 0.12, y2 = oy + D.height * MAXS.foot[k] * s; eyeBolt(x + (i % 2 ? 1 : -1) * pw * 0.05, -20, x, Math.max(y1, y1 + (y2 - y1) * 0.35), t < 0.15 ? 1 : (0.34 - t) / 0.19, Math.min(1, t / 0.07), w * 0.7, w); }
  if (open) { const t = age - MAXS.gate; if (!B.opened) { B.opened = true; sfx('trigger', 1, 1); sfx('roll', 0.8); shake(18); G.flash = 0.8; } if (t < 0.45) { const g = ctx.createRadialGradient(W / 2, oy + ph * 0.24, 0, W / 2, oy + ph * 0.24, Math.max(W, full) * 0.8); g.addColorStop(0, `rgba(255,232,150,${0.42 * (1 - t / 0.45)})`); g.addColorStop(1, 'rgba(255,190,70,0)'); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = g; ctx.fillRect(0, 0, W, full); ctx.globalCompositeOperation = 'source-over'; }
    maxFlood(B, dt, t, ox, oy, pw, ph); }
   
  const n = Math.max(0, Math.min(6, (age - MAXS.first) / MAXS.step)), st = Math.floor(n), fr = Math.min(1, (n - st) / 0.75), part = open ? 1 : Math.min(0.98, (st < 1 && n <= 0 ? 0 : (Math.min(st, 5) + (n >= 6 ? 1 : ez(fr))) / 6)); const v = B.from + (B.to - B.from) * part; G.bigV = v;
  const pl = img.plate_bronze, tx = money(open ? B.to : stepped(v)), pop = 1 + 0.1 * Math.max(0, 1 - (n - st) * 4) * (n > 0 && n < 6 ? 1 : 0) + (open ? 0.16 * Math.max(0, 1 - (age - MAXS.gate) * 3) : 0);
  const aw = Lo.land ? W * 0.265 : Math.min(W * 0.82, pw), ah = aw * pl.height / pl.width * (Lo.land ? 1.8 : 1.15), ax = Lo.land ? W - aw / 2 - W * 0.008 : W / 2, ay = Lo.land ? bot * 0.2 : Math.min(bot - ah * 0.5 - Math.max(17, W * 0.052) * 2.75, oy + ph * 0.86), ap = Math.min(1, Math.max(0, (age - 0.5) * 5));
  if (ap > 0) { ctx.save(); ctx.globalAlpha = ap; ctx.translate(ax, ay); ctx.scale(pop, pop); ctx.drawImage(pl, -aw / 2, -ah / 2, aw, ah); metalText(tx, 0, ah * 0.02, fit(tx, aw * 0.76, ah * 0.5, 13), 1); ctx.restore(); }
  if (age >= MAXS.gate + 0.2) { const q = Math.min(1, (age - MAXS.gate - 0.2) / 0.2), z = 1 + 0.4 * Math.pow(1 - q, 2); if (!B.stamped) { B.stamped = true; sfx('land', 1, 0.8); shake(14); } ctx.save(); ctx.globalAlpha = q; if (Lo.land) { const f = fit('MAX', W * 0.2, bot * 0.19, 18); ctx.translate(W * 0.13, bot * 0.2); ctx.scale(z, z); metalText('MAX', 0, -f * 0.52, f, 1); metalText('WIN', 0, f * 0.52, f, 1); } else { ctx.translate(W / 2, Math.max(head * 0.55, oy * 0.52)); ctx.scale(z, z); metalText('MAX WIN', 0, 0, fit('MAX WIN', W * 0.8, Math.max(26, Math.min(oy * 0.8, 62)), 20), 1); } ctx.restore();
    ctx.save(); ctx.globalAlpha = q; const lf = Lo.land ? Math.max(11, Math.min(26, bot * 0.055)) : Math.max(17, W * 0.052); if (Lo.land) { const w2 = Math.min(W * 0.27, 420), h2 = w2 * 0.2, x2 = W - w2 / 2 - W * 0.012, y2 = Math.min(bot - h2 * 0.62, !Lo.mini && G.lay ? G.lay.strike.y - G.lay.strike.d / 2 - h2 * 0.5 - 4 : 9999), f2 = Math.min(fit('TOP PRIZE 25,000X', w2 * 0.72, h2 * 0.32, 7), h2 * 0.32); ctx.drawImage(pl, x2 - w2 / 2, y2 - h2 / 2, w2, h2); txt('TOP PRIZE 25,000X', x2, y2 - h2 * 0.15, f2, '#ffe45c', 'center', '#04071f'); txt('IT ENDS THE ROUND', x2, y2 + h2 * 0.17, f2 * 0.8, '#f4ecd0', 'center', '#04071f'); } else { const f1 = fit('TOP PRIZE 25,000X', aw * 0.98, lf, 9); txt('TOP PRIZE 25,000X', ax, ay + ah * 0.5 + lf * 0.95, f1, '#f4ecd0', 'center', '#04071f'); txt('IT ENDS THE ROUND', ax, ay + ah * 0.5 + lf * 0.95 + f1 * 1.25, fit('IT ENDS THE ROUND', aw * 0.9, f1 * 0.82, 7), '#c9d3ff', 'center', '#04071f'); } ctx.restore(); }
  ctx.restore(); return true;
}
const BREATH = 0.95;   
function drawBigScene(dt) {    
  const B = G.big; G.bigDraw = false; if (!B || !Lo.portrait || !img.god_wide) return; const age = G.t - B.t0, bot = Lo.land ? Lo.sky : Lo.by + Lo.cell * ROWS + 8;
  if (B.name === 'MAX WIN' && drawMaxScene(B, age, bot, dt)) return;
  G.bigDraw = true; G.faceKey = faceTick();
  const full = Lo.land ? bot + 8 : H, a = age * (B.sp || 1), S0 = BREATH, k1 = Math.min(1, a / S0), after = a - S0, cx = W / 2, tc = 0.04, td = 1.92, cu = Math.min(1, Math.max(0, (after - tc) / td));
  G.suck = after < 0 ? Math.sin(Math.min(1, a / (S0 * 0.8)) * 1.571) : -1.15 * Math.exp(-after * 2.6) * Math.cos(after * 8); G.laughK = after > 1.6 ? Math.min(1, (after - 1.6) * 4) * (0.75 + 0.25 * Math.sin(G.t * 3.1)) : 0; G.goldK = after < 0 ? 0 : Math.max(0.85 * Math.exp(-after * 3), 0.2 + 0.62 * cu + (cu >= 1 ? 0.1 + 0.07 * Math.sin(G.t * 7) : 0));    
  if (after >= 0 && !B.struck) { B.struck = true; sfx('strike', 1, 0.6); shake(18); G.flash = Math.max(G.flash, 1.1); B.co = []; }
  ctx.save(); ctx.beginPath(); ctx.rect(-24, -24, W + 48, full + 24); ctx.clip(); ctx.fillStyle = '#04051a'; ctx.fillRect(-24, -24, W + 48, full + 24); wideDraw(img.god_wide);    
   
  const q = widePlace(), mx = q.ox + 842 * q.s, my = q.oy + 560 * q.s;
  if (after < 0) {
    ctx.fillStyle = `rgba(8,5,44,${0.42 * k1})`; ctx.fillRect(-24, -24, W + 48, full + 24);
    const im = softCloud();     if (im) for (let i = 0; i < 12; i++) { const u = Math.min(1, Math.max(0, (a - 0.02 - (i % 6) * 0.075) / 0.62)); if (u <= 0 || u >= 1) continue; const e = u * u, an = i / 12 * 6.283 + 0.4, R = Math.max(W, bot) * 0.62, x = mx + Math.cos(an) * R * (1 - e), y = my + Math.sin(an) * R * 0.62 * (1 - e), w = (Lo.land ? W * 0.3 : W * 0.62) * (1 - 0.82 * e); ctx.save(); ctx.translate(x, y); ctx.rotate((i % 2 ? 1 : -1) * e * 0.7); ctx.drawImage(im, -w / 2, -w * 0.25, w, w * 0.5); ctx.restore(); }
    wideDraw(frontGod() || img.god_wide);
  } else {
     
    const near = Math.max(0, 1 - after / 0.55), run = !B.mini || after < 0.8;
    const side = () => { if (!run) return; ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (const sd of [-1, 1]) { const i = ((Math.floor(G.t * 9 + (sd > 0 ? 3 : 0)) * 7) % 5 + 5) % 5, im = img['bolt' + i], hh = bot * 1.02, ww = Math.min(W * 0.26, hh * 0.55); if (im) { ctx.globalAlpha = 0.7 + 0.3 * Math.sin(G.t * 40 + sd); ctx.save(); ctx.translate(sd < 0 ? W * 0.02 : W * 0.98, 0); if (sd > 0) ctx.scale(-1, 1); ctx.drawImage(im, 0, 0, ww, hh); ctx.restore(); } } ctx.restore(); };
    if (Lo.land) side();
     
    const sz0 = Math.max(18, Math.min(50, bot * (Lo.land ? 0.085 : 0.066))), beats = [0, 0.8, 1.6], cnt = [34, 26, 40]; B.nb = B.nb || 0; let add = 0; if (B.nb < 3 && after >= beats[B.nb]) add = cnt[B.nb++]; B.acc = (B.acc || 0) + 5 * dt; while (B.acc >= 1) { B.acc -= 1; add++; }
    for (let i = 0; i < add && B.co; i++) { const sd = Math.random() < 0.5 ? -1 : 1, fr = Math.random() < 0.2, up = 0.5 + 0.55 * Math.random(); B.co.push({ x: mx + sd * q.s * (fr ? 270 + 200 * Math.random() : 90 + 300 * Math.random()), y: q.oy + q.s * (fr ? 700 : 300 + 260 * Math.random()), vx: sd * W * (Lo.land ? 0.05 + 0.32 * Math.random() : 0.03 + 0.4 * Math.random()) * (fr ? 0.55 : 1), vy: -bot * up * (fr ? 1.75 : 1.4), sz: sz0 * (fr ? (Lo.land ? 1.5 : 1.25) + 0.6 * Math.random() : 0.7 + 0.5 * Math.random()), ph: Math.random() * 12, t: 0, fr }); }
    const coins = (front) => { if (!img.coins) return; for (const c of B.co || []) { if ((c.fr || c.vy > bot * 0.25) !== front) continue; const f = Math.floor(c.t * 16 + c.ph) % 12; ctx.drawImage(img.coins, (f % 4) * 200, Math.floor(f / 4) * 200, 200, 200, c.x - c.sz / 2, c.y - c.sz / 2, c.sz, c.sz); } };
    for (const c of B.co || []) { c.t += dt; c.vy += bot * 1.7 * dt; c.x += c.vx * dt; const y0 = c.y; c.y += c.vy * dt; const dx = (c.x - mx) / q.s, ym = q.oy + q.s * (478 + Math.abs(dx) * 0.22); if (c.vy > 0 && !c.bn && Math.abs(dx) < 300 && y0 < ym && c.y >= ym) { c.bn = true; c.fr = true; c.y = ym; c.vy *= -0.42; c.vx = Math.sign(dx || 1) * W * (0.1 + 0.16 * Math.random()); } } if (B.co)     B.co = B.co.filter((c) => c.y < bot + 60);
    { const r = Math.max(W, bot) * 0.8, g = ctx.createRadialGradient(mx, bot * 0.8, 0, mx, bot * 0.8, r), al = 0.5 * near + 0.5 * cu; g.addColorStop(0, `rgba(255,150,30,${al})`); g.addColorStop(0.6, `rgba(190,84,30,${al * 0.6})`); g.addColorStop(1, 'rgba(120,40,60,0)'); ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = g; ctx.fillRect(-24, -24, W + 48, full + 24); ctx.restore(); }    
    coins(false); wideDraw(frontGod() || img.god_wide);
    { ctx.save(); ctx.globalCompositeOperation = 'lighter'; const r = Math.max(W, bot) * 0.75, g = ctx.createRadialGradient(mx, my, 0, mx, my, r), al = 0.05 + 0.34 * near + 0.1 * cu + (run ? 0.05 * Math.sin(G.t * 31) : 0); g.addColorStop(0, `rgba(255,176,72,${Math.max(0, al)})`); g.addColorStop(0.55, `rgba(214,110,70,${Math.max(0, al * 0.45)})`); g.addColorStop(1, 'rgba(120,60,120,0)'); ctx.fillStyle = g; ctx.fillRect(-24, -24, W + 48, full + 24); ctx.restore(); }
    if (!Lo.land) side(); coins(true);
  }
  G.bigDraw = false;
   
  const pl = img.plate_bronze, z0 = B.from < B.to ? B.from : 0; if (pl && after > 0) {
    const u = Math.min(1, Math.max(0, (after - tc) / td)), sp3 = Math.min(2, Math.floor(after / 0.8)), v = z0 + (B.to - z0) * (sp3 + Math.min(1, (after - sp3 * 0.8) / 0.32)) / 3; if (sp3 > (B.st3 || 0)) { B.st3 = sp3; sfx('strike', 0.9, 0.7 + 0.12 * sp3); shake(12 + 4 * sp3); G.flash = Math.max(G.flash, 0.6); }   if (B.from < B.to) G.bigV = v;
    const kk = Math.min(1, after / 0.18), st = 1 + 0.7 * Math.pow(1 - kk, 2), don = u >= 1 ? after - tc - td : -1, pop = don >= 0 ? 1 + 0.14 * Math.exp(-don * 5) : 1, pw = Lo.land ? W * 0.42 : W * 0.9, ph = pw * pl.height / pl.width * 1.75, cy = Lo.land ? bot * 0.56 : bot - ph * 0.5 - 10, px = Lo.land ? W * 0.235 : cx;
    if (don >= 0 && !B.stamped) { B.stamped = true; sfx('land', 1, 0.8); shake(12); G.flash = Math.max(G.flash, 0.35); G.sumT = G.t; }   
    ctx.save(); ctx.globalAlpha = kk; ctx.translate(px, cy); ctx.scale(st, st); ctx.drawImage(pl, -pw / 2, -ph / 2, pw, ph); metalText(B.name, 0, -ph * 0.17, fit(B.name, pw * 0.7, ph * 0.27, 12), 1);
    const tx = money(u >= 1 ? B.to : stepped(v)); ctx.scale(pop, pop); metalText(tx, 0, ph * 0.17, fit(tx, pw * 0.7, ph * 0.34, 9), u >= 1 ? 1 : 0.85); ctx.restore(); }
  ctx.restore();
}
function softCloud() {    
  if (G.softC) return G.softC; const im = img.cloud_lilac || img.raincloud; if (!im) return null; const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; c.getContext('2d').drawImage(im, 0, 0); return (G.softC = c);
}
function paleCloud() {    
  if (G.paleC) return G.paleC; const a = softCloud(); if (!a) return null; const c = document.createElement('canvas'); c.width = a.width; c.height = a.height; const g = c.getContext('2d'); g.drawImage(a, 0, 0); g.globalCompositeOperation = 'soft-light'; g.fillStyle = '#ffffff'; g.fillRect(0, 0, c.width, c.height); g.globalCompositeOperation = 'destination-in'; g.drawImage(a, 0, 0); return (G.paleC = c);
}
function riseClouds(bd) {    
  const x0 = Lo.land ? 0 : 0, w0 = Lo.land ? Lo.bx * 2 + Lo.cell * COLS * (Lo.xw || 1) : W, bot = Lo.land ? Lo.sky : Lo.by + Lo.cell * ROWS; ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, bot + 8); ctx.clip();
  const im = softCloud(); if (im) for (let i = 0; i < 7; i++) { const w = w0 * (Lo.land ? 0.5 + 0.08 * (i % 3) : 0.8 + 0.12 * (i % 3)), h = w * 0.5, sd = i % 2 ? 1 : -1; ctx.save(); ctx.globalAlpha = 1; ctx.translate(x0 + w0 * (0.5 + sd * (Lo.land ? 0.04 + 0.05 * i + 0.1 * bd * bd : 0.08 + 0.07 * i + 0.35 * bd * bd)), bot - h * (0.1 + 0.16 * (i % 3)) - (1 - bd) * h * 0.25 + h * 1.5 * Math.pow(Math.max(0, (bd - 0.5) * 2), 2)); ctx.scale(sd, 1); ctx.drawImage(im, -w / 2, -h / 2, w, h); ctx.restore(); }
  ctx.restore();
}
const COVER = { shut: 0.25, open: 0.35, end: 0.65 };   
function coverOn() { return !!G.cover && G.t - G.cover.t0 < COVER.open; }
function cloudBank() {    
  const im = softCloud(), A = Math.ceil(Lo.land ? Lo.sky + 8 : H - Lo.barH + 8), key = W + 'x' + H; if (!im) return null; if (G.bankC && G.bankK === key) return G.bankC;
  const mk = () => { const c = document.createElement('canvas'); c.width = Math.ceil(W * 1.3); c.height = A; return c; }, u = Lo.land ? A * 0.98 : W * 0.86, asp = im.height / im.width, rnd = (i) => (Math.sin(i * 127.1 + 11.7) * 43758.5453) % 1;
  const half = (sd) => { const c = mk(), g = c.getContext('2d'), X = (x) => (sd < 0 ? x : c.width - x), edge = W * 0.52, rows = Math.ceil(A / (u * 0.3)) + 2, bg = g.createLinearGradient(0, 0, 0, A); bg.addColorStop(0, '#24106a'); bg.addColorStop(1, '#3a1f92'); g.fillStyle = bg; g.fillRect(sd < 0 ? 0 : c.width - edge * 0.94, 0, edge * 0.94, A);
    const put = (x, y, w, f, fl) => { g.save(); g.translate(X(x), y); g.scale(fl ? -1 : 1, 1); g.filter = f; g.drawImage(im, -w / 2, -w * asp / 2, w, w * asp); g.restore(); };
    for (let q = 0; q < rows; q++) { const y = q * u * 0.3 - u * 0.06; for (let k = Math.ceil((edge + u * 0.3) / (u * 0.62)); k >= 0; k--) { const r = Math.abs(rnd(q * 31 + k * 7 + (sd > 0 ? 500 : 0))), x = edge * 0.9 - k * u * 0.62 - (q % 2) * u * 0.3 + r * u * 0.1, w = u * (0.8 + 0.34 * r), b = 0.72 + 0.14 * r + 0.14 * (q % 2); put(x, y + r * u * 0.06, w, `brightness(${b.toFixed(2)}) saturate(1.6)`, r > 0.5); } }    
    return c; };
  const glow = mk(), gg = glow.getContext('2d'), q = gg.createRadialGradient(W * 0.46, A * 0.42, 0, W * 0.46, A * 0.42, Math.max(W, A) * 0.42); q.addColorStop(0, 'rgba(214,190,255,0.75)'); q.addColorStop(0.5, 'rgba(120,80,230,0.35)'); q.addColorStop(1, 'rgba(60,20,150,0)'); gg.fillStyle = q; gg.fillRect(0, 0, W, A);
  G.bankK = key; return (G.bankC = { l: half(-1), r: half(1), glow });
}
function drawCover() {    
  const C = G.cover; if (!C) return; const age = G.t - C.t0; if (age > COVER.end) return; const b = cloudBank(); if (!b) return; const ez = (u) => u * u * (3 - 2 * u);
  const k = age < COVER.shut ? ez(age / COVER.shut) : age < COVER.open ? 1 : 1 - ez((age - COVER.open) / (COVER.end - COVER.open)), d = (1 - k) * W * 0.98; ctx.drawImage(b.l, -d, 0); ctx.drawImage(b.r, W - b.r.width + d, 0);
  const f = age < 0.17 || age > 0.45 ? 0 : Math.sin((age - 0.17) / 0.28 * Math.PI) * (0.75 + 0.25 * Math.sin(age * 90)); if (f > 0.02) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.min(1, 0.85 * f * k); ctx.drawImage(b.glow, 0, 0); ctx.restore(); }
}
function drawCoins(dt) {
  if (!img.coins) return; const now = G.t;
  if (G.coinRate && now < (G.coinUntil || 0) && now >= (G.coinDelay || 0)) { G.coinAcc = (G.coinAcc || 0) + G.coinRate * dt; while (G.coinAcc >= 1) { G.coinAcc -= 1; if (G.coins.length < 12 && !G.big) G.coins.push({ x: W * (Math.random() < 0.5 ? 0.02 + 0.13 * Math.random() : 0.85 + 0.13 * Math.random()), y: -30, vy: H * (0.45 + 0.35 * Math.random()), vx: (Math.random() - 0.5) * 40, ph: Math.random() * 12, sz: Math.max(26, Lo.cell * (0.4 + 0.25 * Math.random())), t: 0 }); } }
  for (const c of G.coins) { c.t += dt; c.y += c.vy * dt; c.vy += H * 0.4 * dt; c.x += c.vx * dt; const f = Math.floor(c.t * 14 + c.ph) % 12; ctx.drawImage(img.coins, (f % 4) * 200, Math.floor(f / 4) * 200, 200, 200, c.x - c.sz / 2, c.y - c.sz / 2, c.sz, c.sz); }
  G.coins = G.coins.filter((c) => c.y < H + 40);
}
function drawPuff() {   
  const p = GOD.puff; if (!p || !Lo.portrait || G.bonus) return; const u = (GOD.t - p.t0) / 1.8; if (u < 0) return; if (u > 1) { GOD.puff = null; return; } const im = softCloud(); if (!im) return;    
  const P = godPlace(), mx = W / 2, my = P.oy + 645 * P.ks, w = W * (0.1 + 0.3 * u), h = w * im.height / im.width, sd = p.side || 1; ctx.save(); ctx.globalAlpha = Math.min(1, u * 12, (1 - u) * 6); ctx.drawImage(im, mx + sd * (W * 0.12 + u * W * 0.34) - w / 2, my + 4 - u * H * 0.05 - h / 2, w, h); ctx.restore();
}
const PICKODDS = [[96, 121, 182, 284, 365], [2061, 1717, 1156, 816, 665], [44, 48, 67, 116, 150], [871, 617, 400, 314, 262]];   
const offB = (id) => (id === 'turbo' && G.jur.disabledTurbo) || (id === 'auto' && G.jur.disabledAutoplay);   
function strikeAsleep() { return G.down || Lo.portrait && G.reel < 0 && !G.busy && !G.replay; }    
function dimBtn(b) { if (G.dimB) return G.dimB; const c = document.createElement('canvas'); c.width = b.width; c.height = b.height; const g = c.getContext('2d'); g.drawImage(b, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(28,20,52,0.62)'; g.fillRect(0, 0, c.width, c.height); return (G.dimB = c); }
const TABCOL = ['#1f55f2', '#7a45e6', '#c8648c', '#e88636', '#ffb81c'];   
const BEAM = { left: 'MORE STORMS', right: 'MORE BIG WINS', img: { x0: 0.152, x1: 0.912 } };
function beamTick(dt) {    
  if (G.busy) { G.idleT = G.t; G.picked = false; } const free = !G.busy && !G.bonus && !G.big && !G.replay, on = free && (G.reel < 0 || G.picked || G.t - (G.idleT || -9) > 3), card = free && (G.reel < 0 || G.picked);
  const go = (v, t, a, b) => t ? Math.min(1, (v || 0) + dt / a) : Math.max(0, (v || 0) - dt / b); G.beamU = go(G.beamU, on, 0.3, 0.16); G.cardU = go(G.cardU, card, 0.22, 0.12);
}
const BOLT8 = [true, true, true, false, false];   
function drawBeam() { if (Lo.mini) return; if (Lo.land) { const im = img.choice_beam, u = G.beamU || 0; if (!im || u <= 0) return; const h = Lo.chipH * 1.5, w = h * im.width * 0.46 / im.height, y = 5, R = Lo.bx + Lo.cell * COLS * Lo.xw, d = Lo.cell * 0.2; ctx.save(); ctx.globalAlpha = u; ctx.drawImage(im, 0, 0, im.width * 0.46, im.height, Lo.bx - d - w, y, w, h); ctx.drawImage(im, im.width * 0.54, 0, im.width * 0.46, im.height, R + d, y, w, h); const f = Math.max(12, Math.min(fit('BIG WINS', w * 0.6, h * 0.42, 8), 26)); txt('STORMS', Lo.bx - d - w * 0.4, y + h * 0.56, f, '#ffffff', 'center', '#04071f'); txt('BIG WINS', R + d + w * 0.42, y + h * 0.56, f, '#ffffff', 'center', '#3a1c02'); ctx.restore(); return; }    
  const im = img.choice_beam, u = G.beamU || 0; if (!im || u <= 0) return; const bw = Lo.cell * COLS * (Lo.xw || 1), w = Lo.land ? (Lo.mini ? 214 : bw + 64) : Math.min(W - 4, bw + 34), h = Lo.land && !Lo.mini ? Math.min(w * im.height / im.width, Lo.by - Lo.chipH - 10) : w * im.height / im.width, nw = h * im.width / im.height, x = Lo.land ? Lo.bx - (Lo.mini ? -8 : 1) : Math.max(2, Lo.bx + bw / 2 - w / 2), y1 = Lo.land ? (Lo.mini ? Math.max(1, Lo.by - Lo.chipH - 3 - h * 0.87) : 1) : Lo.by - Lo.chipH - h - 4, e = 1 - Math.pow(1 - u, 3), y = y1 - (1 - e) * (Lo.land ? y1 + h + 6 : h * 0.7);
  ctx.save(); if (!Lo.land) ctx.globalAlpha = e;    
  { const a = 0.17, b = 0.87; ctx.drawImage(im, 0, 0, im.width * a, im.height, x, y, nw * a, h); ctx.drawImage(im, im.width * a, 0, im.width * (b - a), im.height, x + nw * a - 0.3, y, w - nw * (1 - b + a) + 0.6, h); ctx.drawImage(im, im.width * b, 0, im.width * (1 - b), im.height, x + w - nw * (1 - b), y, nw * (1 - b), h); }     const wl = Lo.mini ? 'STORMS' : BEAM.left, wr = Lo.mini ? 'BIG WINS' : BEAM.right, L0 = x + nw * BEAM.img.x0, L1 = x + w - nw * (1 - BEAM.img.x1), gap = w * 0.03, mid = (L0 + L1) / 2, half = mid - gap / 2 - L0, ar = h * 0.075, fs = fit(wl + wr, L1 - L0 - w * 0.05 - ar * 5.4, h * 0.4, 9), cy = y + h * 0.556;
  txt(wl, L0 + ar * 2.5, cy + 1, fs, '#ffffff', 'left', '#04071f'); txt(wr, L1 - ar * 2.5, cy + 1, fs, '#ffffff', 'right', '#3a1c02');
  for (const [ax, d] of [[L0 + ar * 0.6, -1], [L1 - ar * 0.6, 1]]) { ctx.beginPath(); ctx.moveTo(ax + d * ar, cy); ctx.lineTo(ax - d * ar, cy - ar * 1.25); ctx.lineTo(ax - d * ar, cy + ar * 1.25); ctx.closePath(); ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(2, fs * 0.2); ctx.strokeStyle = d < 0 ? '#04071f' : '#3a1c02'; ctx.stroke(); ctx.fillStyle = '#ffffff'; ctx.fill(); }
  ctx.restore();
}
function drawCard() {    
  const pl = img.plate_bronze, u = G.cardU || 0; if (!pl || u <= 0) return; const m = Lo.mini, hot = G.toast && G.toast.s === 'PICK A REEL', r = G.reel; let w, h, x, y;
  if (Lo.land) { w = m ? 158 : Math.min(W * 0.31, 460); h = w * (m ? 0.5 : 0.4); x = Lo.bx + Lo.cell * COLS * (Lo.xw || 1) + 8; y = Lo.sky - h - (m ? 2 : 26); if (!m) { const st = stage(), b = buyRect(), t = Lo.logo.y + Lo.logo.h + 48; w = Math.min(st.w * 0.204, 400); h = Math.min(w * 0.52, b.y - t - 6); x = st.x + st.w * 0.104 - w / 2; y = (t + b.y - h) / 2; } }
  else { w = Math.min(W - 30, 380); h = w * 0.36; x = W / 2 - w / 2; y = Lo.by + Lo.cell * ROWS - h - 8; }
  const cx = x + w / 2;
  ctx.save(); ctx.globalAlpha = u; ctx.translate(0, (1 - u) * 10); ctx.drawImage(pl, x, y, w, h);
  if (G.reel < 0) { txt('PICK A REEL', cx, y + h * (Lo.land ? 0.34 : 0.32), fit('PICK A REEL', w * 0.62, h * (Lo.land ? 0.21 : 0.24), 10), hot ? '#ffffff' : '#ffe45c', 'center', '#04071f'); const L2 = ['TAP ONE OF THE FIVE,', 'THEN STRIKE'], f3 = Math.min(...L2.map((q) => fit(q, w * 0.62, h * 0.14, 8))); L2.forEach((q, k) => txt(q, cx, y + h * (Lo.land ? 0.57 + 0.16 * k : 0.56 + 0.15 * k), f3, '#f4ecd0', 'center', '#04071f')); }
  else {    
    const A = G.special === 'STORM' ? 2 : 0, L = [[`REEL ${r + 1}: ${PICKSTYLE[r]}`, 1, '#ffe45c'], [`BONUS 1 IN ${PICKODDS[A][r]}`, 1.12, '#ffffff'], ...(G.knows || m ? [] : [['ALL 5 REELS PLAY', 0.72, '#c9d3ff']])], iw = w * (Lo.big && !Lo.mini ? 0.75 : 0.67), base = Math.min(h * (L.length > 2 ? 0.178 : 0.22), ...L.map((q) => fit(say(q[0]), iw, h * 0.3 * q[1], 8) / q[1])), sum = L.reduce((t, q) => t + base * q[1] * 1.32, 0); let yy = y + h * 0.5 - sum / 2; HOOKS.__cardF = base;
    for (const [t, z, c] of L) { const q = base * z * 1.32; txt(say(t), cx, yy + q / 2, base * z, c, 'center', '#04071f'); yy += q; } }
  ctx.restore();
}
const PICKSTYLE = ['MOST STORMS', 'MORE STORMS', 'BALANCED', 'MORE BIG WINS', 'MOST BIG WINS'];   
const PICKBOLT = [[49, 37, 31, 24, 21], [49, 37, 31, 24, 20]];   
const PICKHIT = [3, 2, 2, 1, 1];   
const PICKLINE = ['ONE|STORM TEMPLE COMES MOST OFTEN', 'TWO|STORM TEMPLE COMES OFTEN', 'THREE|A BIT OF BOTH', 'FOUR|BIG WINS COME OFTEN', 'FIVE|BIG AND HUGE WINS COME MOST OFTEN, THE RAREST STORM'];   
function reelFrame(i, from, to, a, w) {   
  const x = Lo.bx + i * Lo.cell * (Lo.xw || 1) + 1, x2 = x + Lo.cell * (Lo.xw || 1) - 2, y0 = Lo.by - Lo.chipH - (Lo.land ? 9 : 2), y1 = Math.min(Lo.by + Lo.cell * ROWS, y0 + (Lo.by + Lo.cell * ROWS - y0) * to);
  const yf = Lo.by + Lo.cell * ROWS, hw = x2 - x + 30, hh = yf - y0 + 30, c = baked(`rf${hw.toFixed(1)}x${hh.toFixed(1)}x${w}`, hw, hh, (g) => { g.translate(15 - x, 15 - y0); g.lineCap = 'round'; g.strokeStyle = 'rgb(255,205,80)'; g.shadowColor = '#ffb020'; g.shadowBlur = 10; g.lineWidth = w; g.beginPath(); g.moveTo(x, y0 + 2); g.lineTo(x, yf); g.moveTo(x2, y0 + 2); g.lineTo(x2, yf); g.moveTo(x, y0 + 2); g.lineTo(x2, y0 + 2); g.stroke(); });
  const sh = Math.min(c.height, (y1 - y0 + (to >= 1 ? 30 : 15)) * DPR); ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a; ctx.drawImage(c, 0, 0, c.width, sh, x - 15, y0 - 15, c.width / DPR, sh / DPR); ctx.restore();
}
function drawPickFx() {   
  if (!Lo.portrait || G.bonus) return; const P = G.pickFx;
  if (G.reel >= 0 && !G.busy && !(P && G.t - P.t0 < 2.6)) reelFrame(G.reel, 0, 1, 0.3 + 0.1 * Math.sin(G.t * 5), 2);   
  if (!P) return; const age = G.t - P.t0; if (age > 2.6) { G.pickFx = null; return; }
  const e = (u) => u * u * (3 - 2 * u), tx = reelX(P.reel + 0.5), ty = Lo.by - Lo.chipH - 2;
  if (age >= 0.35 && !P.fl) { P.fl = true; godKick(0.5); }
  if (age >= 1.2 && !P.nod) { P.nod = true; godKick(2.2); }
  if (!G.busy || age < 1) eyeStrike(age - 0.1, 0.35, 0.15, tx, Lo.land ? ty : Lo.by + Lo.cell * 0.5, 0.6);
  if (age >= 0.6 && !P.struck) { P.struck = true; sparks(tx, ty + 4, 10, '#ffe45c'); sfx('strike', 0.4, 1.6); G.flash = Math.max(G.flash, 0.25); }
  if (age >= 0.6) { const fuse = Math.min(1, (age - 0.6) / 0.5); if (age < 0.72) { const cx0 = reelX(P.reel), yy0 = Lo.by - Lo.chipH - 2 - 6; ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 1; frame(cx0 + 2, yy0, reelW() - 4, Lo.chipH + 10, true); frame(cx0 + 2, yy0, reelW() - 4, Lo.chipH + 10, true); ctx.restore(); } reelFrame(P.reel, 0, fuse, 0.95, 3.5); }
}

const ACTS = { bird: 2.5, sneeze: 2.3, hiccup: 2.3, rain: 2.9, fizzle: 2.2, yawn: 2.4, curl: 2.2, nod: 2.5 }, HICS = [0.25, 0.85, 1.4];   
function startAct() { if (!Lo.portrait || !img.bird || G.replay) return; const P3 = G.lastActs = G.lastActs || [], L = Object.keys(ACTS).filter((k) => !P3.includes(k) && !(k === 'bird' && G.birdT != null && G.t - G.birdT < 45)), n = G.actN = (G.actN || 0) + 1, k = HOOKS.__act2 || (G.birdT == null && (n === 2 || (n === 1 && Math.random() < 0.5)) ? 'bird' : L[Math.floor(Math.random() * L.length)]); P3.push(k);     if (k === 'bird') G.birdT = G.t; if (P3.length > 3) P3.shift();     G.act = { k, t0: G.t, side: Lo.land || Math.random() < 0.5 ? 1 : -1, out: Lo.land ? 1 : 0 }; }    


function actFace() {    
  const A = G.act; if (!A) return null; const f = actFace0(); if (A.cf === undefined) { A.cf = f; A.ct = -9; } if (f !== A.cf) { A.pf = A.cf; A.cf = f; A.ct = G.t; } const d = G.t - A.ct; if (!(d < 0.1) || !A.pf || !f) return f;
  const n = d < 0.05 ? 1 : 2, a = A.pf + '_' + f, b = f + '_' + A.pf; return TW_LIST.includes(a) ? 'tw_' + a + '_' + n : TW_LIST.includes(b) ? 'tw_' + b + '_' + (3 - n) : f; }
function actFace0() { const A = G.act; if (!A) return null; const u = G.t - A.t0;
  if (A.k === 'bird') return u < 0.42 ? null : u < 0.49 ? 'shut' : u < 0.95 ? 'squint' : u < 1.02 ? 'shut' : u < 1.2 ? 'grit' : u < 1.27 ? 'shut' : u < 1.95 ? 'squint' : u < 2.02 ? 'shut' : 'brow';
  if (A.k === 'hiccup') { for (const h of HICS) if (u >= h && u < h + 0.26) return 'hic'; for (const h of HICS) if (u >= h + 0.26 && u < h + 0.33) return 'shut'; return u < 0.25 ? 'shut' : u > 1.73 ? 'sheepish' : 'impressed'; }   
  if (A.k === 'rain') return u < 0.45 ? 'brow' : u < 0.6 ? 'shut' : u < 0.88 ? 'halfwet' : u < 1.25 ? 'wet' : u < 1.85 ? 'wetup' : u < 2.1 ? 'wet' : u < 2.5 ? 'halfwet' : u < 2.58 ? 'shut' : 'brow';
  if (A.k === 'fizzle') return u < 0.2 ? 'grit' : u < 0.46 ? (Math.floor(u * 24) % 2 ? 'fizz' : 'grit') : u < 1.36 ? 'fizz' : u < 1.56 ? (Math.floor(u * 24) % 2 ? 'fizz' : 'brow') : u < 1.62 ? 'shut' : 'impressed';
  if (A.k === 'yawn') return u < 0.14 ? 'shut' : u < 1.6 ? 'yawn' : u < 1.95 ? 'shut' : 'brow';
  if (A.k === 'curl') return u < 0.08 ? 'shut' : u < 1.3 ? 'curl' : u < 1.62 ? 'hic' : u < 1.7 ? 'shut' : 'impressed';
  if (A.k === 'nod') return u < 1.3 ? 'shut' : u < 1.72 ? 'hic' : u < 1.79 ? 'shut' : 'sheepish';
  return u < 0.07 ? 'shut' : u < 0.75 ? 'ahh' : u < 1.05 ? 'choo' : u < 1.7 ? 'mop' : u < 1.95 ? 'mid' : u < 2.05 ? 'shut' : 'brow'; }
function birdVisit() {    
  if (!img.bird || !REST.done || G.busy || G.act || G.menu || G.bonus || G.big || G.auto > 0 || G.replay || G.down || coverOn() || document.hidden) { G.restT = G.t; return; }
  G.restT = Math.max(G.restT == null ? G.t : G.restT, G.touchT || 0); G.restD = G.restD || 8 + 4 * Math.random(); if (G.t - G.restT < G.restD || G.t - (G.birdT == null ? -99 : G.birdT) < 60) return; G.restD = 0; G.birdT = G.t; G.act = { k: 'bird', t0: G.t, side: Lo.land || Math.random() < 0.5 ? 1 : -1, out: Lo.land ? 1 : 0, visit: true };
}
for (const e of ['pointerdown', 'keydown']) window.addEventListener(e, () => { G.touchT = G.t; }, { capture: true, passive: true });
function birdOff() { const A = G.act, B = G.birdAt; if (A && A.k === 'bird' && B && G.t - B.t < 0.1 && !G.birdGo) G.birdGo = { ...B, t0: G.t }; }    
function drawBirdGo() { const B = G.birdGo; if (!B) return; const v = (G.t - B.t0) / 0.3, im = img.bird; if (v >= 1 || !im || G.big || G.bonus) { G.birdGo = null; return; } const C = im.width / 4, f = v < 0.18 ? 9 : [11, 1, 11, 2][Math.floor(v * 10) % 4]; ctx.save(); ctx.translate(B.x + (Lo.land ? 1 : B.sd < 0 ? 1 : -1) * W * (Lo.land ? 0.2 : 0.5) * v * (0.4 + 0.6 * v), B.y - H * 0.28 * v * (0.5 + 0.5 * v)); if (!Lo.land && B.sd > 0) ctx.scale(-1, 1); ctx.rotate(-0.25 * v); ctx.globalAlpha = Math.min(1, (1 - v) * 4); const w = B.w * (1 - 0.2 * v); ctx.drawImage(im, (f % 4) * C, Math.floor(f / 4) * C, C, C, -w / 2, -w * 0.95, w, w); ctx.restore(); }
function actMove() {    
  const A = G.act; if (!A) return [0, 0, 0, 1]; const u = G.t - A.t0;
  if (A.k === 'bird') { const d = u - 0.45, dip = d > 0 ? 9 * Math.exp(-d * 7) * Math.cos(d * 26) : 0, sh = u > 1.9 && u < 2.3 ? Math.sin((u - 1.9) * 40) * 12 * (1 - (u - 1.9) / 0.4) : 0, sn = u > 0.95 && u < 1.27 ? -20 * Math.sin((u - 0.95) / 0.32 * 3.14) : 0, fl = A.side * (u < 0.42 ? 16 * Math.sin(u / 0.42 * 1.57) : 16 * Math.max(0, 1 - (u - 0.42) / 0.3)) + (u > 2.15 ? (A.out ? 1 : -A.side) * 14 * Math.min(1, (u - 2.15) / 0.2) * Math.min(1, (2.5 - u) / 0.12) : 0); return [sh + fl, dip + sn, 0, 1]; }    
  if (A.k === 'hiccup') { for (const h of HICS) if (u >= h && u < h + 0.4) { const d = u - h; return [0, -34 * Math.exp(-d * 9) * Math.cos(d * 22), 0, 1 + 0.03 * Math.exp(-d * 9)]; } return [0, 0, 0, 1]; }
  if (A.k === 'rain') { const d = u - 0.6, k = u > 2.1 ? Math.max(0, 1 - (u - 2.1) / 0.45) : 0; return d < 0 ? [0, 0, 0, 1] : [k ? Math.sin((u - 2.1) * 52) * 30 * k : 0, u < 2.1 ? 14 * Math.min(1, d * 5) : 14 * k, 0, 1]; }
  if (A.k === 'fizzle') { const k = u > 0.85 && u < 1.36 ? Math.sin((u - 0.85) * 50) * 22 * (1 - (u - 0.85) / 0.56) : 0; return [k, u > 1.36 && u < 1.6 ? -10 * Math.sin((u - 1.36) / 0.24 * 3.14) : 0, 0, 1]; }
  if (A.k === 'yawn') { const w = Math.sin(Math.min(1, Math.max(0, (u - 0.14) / 1.46)) * 3.14); return [0, -20 * w, 0, 1 + 0.055 * w]; }
  if (A.k === 'curl') { const d = u - 0.08, e = u - 1.3; return [0, d > 0 && u < 1.3 ? -16 * Math.exp(-d * 6) * Math.cos(d * 24) : e > 0 ? 14 * Math.exp(-e * 8) : 0, 0, 1]; }
  if (A.k === 'nod') { if (u < 1.3) { const n = Math.min(3, Math.floor(u / 0.36)), v = Math.min(1, (u - n * 0.36) / 0.2), H4 = [0, 30, 68, 112, 112], e = v * v * (3 - 2 * v); return [0, H4[n] + (H4[n + 1] - H4[n]) * e - (v >= 1 && n < 3 ? 6 * Math.sin((u - n * 0.36 - 0.2) / 0.16 * 3.14) : 0), 0, 1]; }   const d = u - 1.3; return [Math.sin(d * 34) * 6 * Math.exp(-d * 5), 112 * Math.exp(-d * 26) - 40 * Math.exp(-d * 6) * Math.sin(Math.min(1, d * 9) * 1.57), 0, 1]; }
  if (u < 0.75) { const w = u / 0.75; return [Math.sin(u * 60) * 3 * w, -26 * w * w, 0, 1 + 0.035 * w * w]; }
  if (u < 1.05) { const d = u - 0.75; return [-18 * Math.exp(-d * 5), 22 * Math.exp(-d * 6), 0, 1 + 0.09 * Math.exp(-d * 5)]; }
  if (u < 1.7) { const d = u - 1.05; return [Math.sin(d * 24) * 9 * Math.exp(-d * 3), 14 * Math.exp(-d * 5) * Math.cos(d * 18), 0, 1]; }
  const d = u - 1.7; return [0, 16 * Math.exp(-d * 8) * Math.cos(d * 22), 0, 1]; }
function drawAct() {
  birdVisit(); drawBirdGo(); const A = G.act; if (!A) return; const u = G.t - A.t0; if (u > ACTS[A.k] || G.bonus || G.big) { G.act = null; return; } const q = widePlace(), P = (x, y) => [q.ox + x * q.s, q.oy + y * q.s];
  if (A.k === 'bird') { if (u > 0.3 && !A.c1) { A.c1 = 1; actSfx('chirp', 0.8); } const im = img.bird, C = im.width / 4, sd = A.side; let f, x = 842, y = 424, k = 1, rot = 0;
    if (u < 0.42) { const e = 1 - Math.pow(1 - u / 0.42, 2); x = 842 + sd * 620 * (1 - e); y = 424 - 330 * (1 - e) + Math.sin(e * 3.14) * 40; f = u > 0.34 ? 3 : [0, 1, 2, 1][Math.floor(u * 22) % 4]; }
    else if (u < 0.95) { const v = u - 0.42; f = v < 0.1 ? 3 : v < 0.26 ? 4 : v < 0.4 ? 5 : 6; y -= (v < 0.2 ? Math.sin(v / 0.2 * 3.14) : 0) * 10; }
    else if (u < 1.35) { const v = (u - 0.95) / 0.4; f = v < 0.75 ? 9 : 3; y -= Math.sin(v * 3.14) * 120; if (!A.sn) { A.sn = 1; godKick(1); actSfx('chirp', 0.9, 1.15); } }
    else if (u < 1.9) { const v = u - 1.35; f = v < 0.18 ? 6 : v < 0.26 ? 7 : v < 0.32 ? 4 : v < 0.4 ? 7 : 8; if (v > 0.18 && !A.pk) { A.pk = 1; godKick(0.8); actSfx('peck', 0.9); } }
    else if (u < 2.05) { f = 9; y -= Math.sin((u - 1.9) / 0.15 * 3.14) * 34; }
    else { const v = (u - 2.05) / 0.45; f = v < 0.2 ? 9 : [11, 1, 11, 2][Math.floor(v * 9) % 4]; x = 842 + (A.out ? 1 : -sd) * 760 * v * v; y = 424 - 60 * v - 420 * v * v; k = 1 - 0.25 * v; }
    if (u > 0.95 && u < 1.4) { const im2 = softCloud(), v = (u - 0.95) / 0.45; if (im2) for (const s2 of [-1, 1]) { const [qx, qy] = P(842 + s2 * (40 + 170 * v), 440 + 30 * v), w2 = (90 + 190 * v) * q.s; ctx.save(); ctx.globalAlpha = 0.85 * (1 - v); ctx.drawImage(im2, qx - w2 / 2, qy - w2 * 0.3, w2, w2 * 0.6); ctx.restore(); } }
    const sit = (u >= 0.42 && u < 0.95) || (u >= 1.3 && u < 1.9), hd = sit ? actMove() : [0, 0], air = sit ? 0 : 1; if (sit) { x += hd[0]; y += hd[1]; } const [px, py] = P(x, y), w = (Lo.land ? 400 : 440) * q.s * k, ld = u >= 0.42 && u < 0.62 ? Math.sin((u - 0.42) / 0.2 * 3.14) * 0.16 : u >= 1.3 && u < 1.46 ? Math.sin((u - 1.3) / 0.16 * 3.14) * 0.12 : 0; G.birdAt = { x: px, y: py, w, sd, t: G.t }; if (!air) { const [gx, gy] = P(842 + hd[0], 428 + hd[1]); glowAt(gx, gy, 92 * q.s, '26,10,70', 0.55, 26 * q.s); }     ctx.save(); ctx.translate(px, py); ctx.scale(1 + ld * 0.6, 1 - ld); if ((u < 0.42 ? sd > 0 : u >= 2.05 && !A.out && sd > 0)) ctx.scale(-1, 1); ctx.rotate(rot); ctx.drawImage(im, (f % 4) * C, Math.floor(f / 4) * C, C, C, -w / 2, -w * 0.95, w, w); ctx.restore(); return; }
  if (A.k === 'hiccup') { HICS.forEach((h, n) => { const v = u - h; if (v < 0 || v > 0.55) return; if ((A.n || 0) <= n) { A.n = n + 1; actSfx('hiccup', 0.9, 1 + n * 0.08); }    
      const al = v < 0.34 ? 1 : (0.55 - v) / 0.21; for (let i = 0; i < 3; i++) { const a = [-0.8, 0.12, 0.9][i] + n * 0.12, r0 = 40 + 420 * v, r1 = r0 + 170, pt = (r) => P(840 + Math.sin(a) * r, 500 + Math.cos(a) * r * 0.8), [x0, y0] = pt(r0), [x1, y1] = pt(r1); eyeBolt(x0, y0, x1, y1, al, 1, 95 * q.s, 130 * q.s); } }); return; }
  const puff = (x, y, w0, al, pic) => { const im = pic || softCloud(); if (!im || al <= 0) return; const [qx, qy] = P(x, y), w = w0 * q.s; ctx.save(); ctx.globalAlpha = Math.min(1, al); ctx.drawImage(im, qx - w / 2, qy - w * 0.3, w, w * 0.6); ctx.restore(); };
  if (A.k === 'fizzle') { if (u > 0.2 && !A.a) { A.a = 1; actSfx('fizzle', 0.8); } if (u > 1.36 && !A.b) { A.b = 1; sfx('click', 0.7, 1.4); }
    if (u > 1.5 && u < 1.95) { const [x, y] = P(721, 327), r = 150 * q.s, g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(190,225,255,${0.8 * (1 - (u - 1.5) / 0.45)})`); g.addColorStop(1, 'rgba(150,200,255,0)'); ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = g; ctx.fillRect(x - r, y - r, 2 * r, 2 * r); ctx.restore(); } return; }
  if (A.k === 'yawn') { const sd = A.side; if (!A.a) { A.a = 1; actSfx('yawn', 0.9); } if (u > 0.3 && u < 0.85) { const v = (u - 0.3) / 0.55, e = v * v; puff(842 + sd * 620 * (1 - e), 560 - 150 * (1 - e), 360 * (1 - e * 0.74), 1.6 * Math.min(1, v * 4, (1 - v) * 8), paleCloud()); } if (u > 1.15 && u < 2.2) { const v = (u - 1.15) / 1.05; puff(842 + sd * 520 * v, 560 - 190 * v, 90 + 300 * v, 1.6 * Math.min(1, v * 8) * (1 - v * v * v), paleCloud()); } return; }    
  if (A.k === 'curl') { if (!A.a) { A.a = 1; actSfx('boing', 0.9); } if (u > 1.3) { if (!A.b) { A.b = 1; sfx('land', 0.35, 1.7); } const v = (u - 1.3) / 0.55; if (v < 1) for (const d of [-1, 1]) puff(842 + d * (60 + 330 * v), 500 - 90 * v, 100 + 230 * v, 0.9 * (1 - v)); } return; }    
  if (A.k === 'nod') { if (u > 0.3 && !A.z) { A.z = 1; actSfx('snore', 0.8); } for (let k = 0; k < 2; k++) { const v = (u - 0.4 - k * 0.45) / 0.55; if (v > 0 && v < 1 && u < 1.3) puff(900 + 230 * v, 590 - 230 * v + 30 * k, 150 + 260 * v, 1.6 * Math.sin(v * 3.14), paleCloud()); }    
    if (u > 1.28 && !A.a) { A.a = 1; sfx('strike', 0.6, 0.6); shake(7); GOD.bolt = { t0: GOD.t, d: 0.4, side: 1, i: 2 }; } return; }    
  if (A.k === 'rain') { const im = img.raincloud; if (!im) return; const ez = (v) => v * v * (3 - 2 * v), w = (Lo.land ? 470 : 560) * q.s, h = w * im.height / im.width, sd = A.side, cxp = u < 0.45 ? 842 + sd * 900 * (1 - ez(u / 0.45)) : u > 2.15 ? 842 + (A.out ? 1 : -sd) * 1000 * Math.pow((u - 2.15) / 0.45, 2) : 842, [px, py] = P(cxp + Math.sin(u * 4) * 8, 92);
    if (u > 0.4 && u < 2.15) { if (!A.r) { A.r = 1; actSfx('drizzle', 0.8); } const al = Math.min(1, (u - 0.4) * 6, (2.15 - u) * 6); ctx.save(); ctx.lineCap = 'round'; ctx.strokeStyle = '#d9efff';
      for (let i = 0; i < 64; i++) { const z = (u * (1.7 + (i % 5) * 0.12) + i * 0.7549) % 1, xx = px + ((i * 0.5698 + 0.13) % 1 - 0.5) * w * 0.92, y0 = py + h * 0.22, L = 660 * q.s, yy = y0 + z * L, big = i % 3 === 0; ctx.globalAlpha = al * (big ? 0.95 : 0.7) * (1 - z * 0.45); const dp = img.pt_drop, dw = Math.max(big ? 5 : 3.5, (big ? 30 : 20) * q.s); if (dp) ctx.drawImage(dp, xx - dw / 2, yy, dw, dw * dp.height / dp.width * 1.25); }
      for (let i = 0; i < 9; i++) { const z = (u * 3.4 + i * 0.29) % 1, [sx, sy] = P(842 + ((i * 0.618) % 1 - 0.5) * 330, 196 + (i % 3) * 16), r = (10 + 34 * z) * q.s; ctx.globalAlpha = al * 0.9 * (1 - z); ctx.lineWidth = Math.max(1.4, 7 * q.s); for (const a of [-0.9, 0, 0.9]) { ctx.beginPath(); ctx.moveTo(sx + Math.sin(a) * r * 0.5, sy - Math.cos(a) * r * 0.5); ctx.lineTo(sx + Math.sin(a) * r * 1.25, sy - Math.cos(a) * r * 1.25); ctx.stroke(); } }
      ctx.restore(); }
    if (u > 1.2 && u < 2.1) { const g = Math.min(1, (u - 1.2) / 0.45), f = Math.max(0, u - 1.68), [nx, ny] = P(842, 452 + f * f * 2600), r = 20 * q.s * g; if (f < 0.42) { ctx.save(); ctx.globalAlpha = 0.95; const dp = img.pt_drop; if (dp) ctx.drawImage(dp, nx - r * 1.3, ny - r * 1.9, r * 2.6, r * 2.6 * dp.height / dp.width); ctx.restore(); } }   
    if (u > 2.12 && u < 2.7) { const v = (u - 2.12) / 0.58; ctx.save(); ctx.fillStyle = '#d9efff'; for (let i = 0; i < 26; i++) { const a = (i / 25 - 0.5) * 4.4, r = (260 + 620 * v * (0.6 + 0.4 * ((i * 0.618) % 1))), [dx, dy] = P(842 + Math.sin(a) * r, 430 - Math.cos(a) * r * 0.55 + 380 * v * v), d = (26 + (i % 3) * 12) * q.s, dp = img.pt_drop; ctx.globalAlpha = Math.min(1, (1 - v) * 2); if (dp) { ctx.save(); ctx.translate(dx, dy); ctx.rotate(a * 0.8 + Math.PI * (1 - v) * 0.9); ctx.drawImage(dp, -d / 2, -d / 2, d, d * dp.height / dp.width); ctx.restore(); } } ctx.restore(); }   
    const pu = 1 + 0.03 * Math.sin(u * 14); ctx.save(); ctx.translate(px, py); ctx.scale(pu, 2 - pu); ctx.drawImage(im, -w / 2, -h / 2, w, h); ctx.restore(); return; }
  if (!A.br) { A.br = 1; actSfx('breath', 0.9); }
  { const v = (u - 0.98) / 0.22, im = paleCloud(); if (v > 0 && v < 1 && im) for (let i = 0; i < 3; i++) { const [qx, qy] = P(842 + (i - 1) * (120 + 160 * v), 520 - 150 * v + (i % 2) * 40), w = (430 + 260 * v) * q.s; ctx.save(); ctx.translate(qx, qy); ctx.rotate([-0.5, 1.2, 0.6][i]); ctx.globalAlpha = 0.9 * Math.sin(v * 3.14); ctx.drawImage(im, -w / 2, -w * 0.3, w, w * 0.6); ctx.restore(); } }    
  if (u > 0.75 && !A.bang) { A.bang = 1; shake(9); actSfx('sneeze', 1); tween(340, (z) => { const h = -Math.sin(z * 3.14) * 0.09; cells.forEach((c) => { c.dy = z >= 1 ? 0 : h; }); }); }    
}
function drawGodFront() {
  drawAct(); drawPuff();
  if (Lo.portrait && !G.bonus) { const la = Math.max(Math.abs(G.rim || 0) * 0.45, (G.sl || 0) * 0.3); if (la > 0.02) { const g = ctx.createLinearGradient(0, Lo.by - 16, 0, Lo.by + 14); g.addColorStop(0, 'rgba(170,200,255,0)'); g.addColorStop(0.5, `rgba(190,215,255,${la})`); g.addColorStop(1, 'rgba(170,200,255,0)'); ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = g; ctx.fillRect(Lo.bx - 4, Lo.by - 16, Lo.cell * COLS * (Lo.xw || 1) + 8, 30); ctx.restore(); } }
  const s = GOD.s; if (!(s.lean > 0.03) || !Lo.portrait || Lo.land || img.god_wide || !img.god_laugh || HOOKS.__nolaugh) return; const P = godPlace(), ph = GOD.t - (GOD.leanStart || 0), d0 = G.big ? 0.5 : 1.3; if (ph < d0) return;
  const u = Math.min(1, (ph - d0) / 0.4), out = 1 - Math.min(1, s.lean), k = Math.max(P.ks * 1.3, W * 1.04 / 1024), ey = P.oy + 425 * P.ks + 0.08 * Lo.cell, rise = (1 - easeOut(u) + out) * Lo.cell * 3, shx = Math.sin(GOD.t * 55) * 2.5 * u * (1 - out);
  if (u > 0.5 && !G.laughSeen) { G.sumT = G.t; sfx('strike', 0.9, 0.6); shake(8); } if (u > 0.5) G.laughSeen = true; ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, Lo.by + Lo.cell * ROWS + 4); ctx.clip(); ctx.translate(shx, rise); ctx.drawImage(img.god_laugh, W / 2 - 512 * k, ey - 390 * k, 1024 * k, 1536 * k); ctx.restore();
  if (u > 0.9 && Math.sin(GOD.t * 55) > 0.9) shake(4);
  if (u > 0.9 && Math.random() < 0.35) sparks(W * (0.12 + Math.random() * 0.76), P.oy + 60 + Math.random() * Lo.cell * 2, 3, Math.random() < 0.5 ? '#ffe45c' : '#fff2b0');
}

const RAIN = {};
function rainTile(k) {   
  if (RAIN[k]) return RAIN[k]; const far = k === 'far', c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); let sd = far ? 7 : 19; const R = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  for (let q = 0; q < (far ? 46 : 26); q++) { const x = R() * 256, y = R() * 256, L = far ? 26 + R() * 30 : 54 + R() * 60, w = far ? 1 + R() * 0.8 : 2 + R() * 1.6, dx = 0, dy = L; for (const oy of [-256, 0, 256]) for (const ox of [-256, 0, 256]) { const gr = g.createLinearGradient(x + ox, y + oy, x + ox + dx, y + oy + dy); gr.addColorStop(0, 'rgba(200,210,255,0)'); gr.addColorStop(0.55, far ? 'rgba(190,200,255,0.55)' : 'rgba(225,230,255,0.85)'); gr.addColorStop(1, 'rgba(200,210,255,0)'); g.strokeStyle = gr; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x + ox, y + oy); g.lineTo(x + ox + dx, y + oy + dy); g.stroke(); } }
  return (RAIN[k] = c);
}
function rainSheet(k) { const id = k + 'S'; if (RAIN[id]) return RAIN[id]; const t = rainTile(k), c = newC(768, 1024), g = c.getContext('2d'); for (let y = 0; y < 1024; y += 256) for (let x = 0; x < 768; x += 256) g.drawImage(t, x, y); return (RAIN[id] = c); }
const RNY = {};
function drawRain(x0, y0, w, h, k, S) {   
  if (PF.lv >= 3 && k === 'far') return; const t = rainSheet(k), a = Math.min(1, 0.1 + S * 1.1) * (k === 'far' ? 0.55 : 0.8), sp = (k === 'far' ? 260 : 520) * (1 + S * 1.2), ox = 0, rk = k + Math.round(x0) + (y0 > 1 ? 'b' : ''), oy = (RNY[rk] = ((RNY[rk] || 0) + FT / 60 * sp) % 256), ang = (S < 0.3 ? 0 : S < 0.45 ? 10 : S < 0.6 ? 20 : S < 0.85 ? 35 : 45) * Math.PI / 180; G.rainA = (G.rainA || 0) + (ang - (G.rainA || 0)) * ease60(0.05); const tn = Math.tan(G.rainA);
  ctx.save(); ctx.beginPath(); ctx.rect(x0, y0, w, h); ctx.clip(); ctx.globalAlpha = a; ctx.translate(x0 + w / 2, y0); ctx.transform(1, 0, -tn, 1, 0, 0); ctx.translate(-(x0 + w / 2), -y0); for (let y = y0 - 256 + oy; y < y0 + h; y += 1024) for (let x = x0 - 256; x < x0 + w + h * tn + 256; x += 768) { const sh = Math.min(1024, y0 + h - y + 1), sw = Math.min(768, x0 + w + h * tn + 256 - x); ctx.drawImage(t, 0, 0, sw, sh, x, y, sw, sh); } ctx.restore();
}
function drawSplash(bx, by, bw, bh, S) {   
  G.spl = G.spl || []; const n = S > 0.3 ? Math.random() < (0.6 * S + 0.1) * FT : 0; if (n) { const e = Math.random() < 0.5; G.spl.push({ x: bx + Math.random() * bw, y: e ? by - 3 : by + bh + 3, t: 0 }); }
  ctx.save(); ctx.strokeStyle = 'rgba(215,225,255,0.85)'; ctx.lineWidth = 1.6; ctx.lineCap = 'round'; for (const q of G.spl) { q.t += FT / 60; const u = q.t / 0.28; for (const a of [-0.9, -0.3, 0.3, 0.9]) { const r = 3 + u * 11, yy = q.y - Math.sin(u * 3.14) * 9 * Math.cos(a); ctx.globalAlpha = 1 - u; ctx.beginPath(); ctx.moveTo(q.x + Math.sin(a) * r * 0.5, yy); ctx.lineTo(q.x + Math.sin(a) * r, yy - 3 * (1 - u)); ctx.stroke(); } } ctx.restore(); G.spl = G.spl.filter((q) => q.t < 0.28);
}
function eyeLight() {   
  const S = G.storm || 0; if (S < 0.8 || !img.god_open) return; const pts = eyePts(); if (!pts) return; const k = Math.min(1, (S - 0.8) / 0.2), f = 0.6 + 0.4 * Math.sin(G.t * 9); ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (const [x, y] of pts) { const r = (Lo.land ? W * 0.07 : W * 0.16), gy = y + r * 0.7, q = 0; glowAt(x, gy, r, '150,190,255', 0.32 * k * f); } ctx.restore();
}
function drawWind(dt) { G.wind = []; return;       
  const S = G.storm || 0; G.wind = G.wind || []; G.gust = (G.gust || 0) - dt; if (S > 0.6 && G.gust < -4 - Math.random() * 2) G.gust = 1.6; if (S > 0.6 && G.gust > 0 && Math.random() < 0.12) { G.wind.push({ x: -30, y: Lo.by + Math.random() * Lo.cell * ROWS, vx: 380 + Math.random() * 220, vy: (Math.random() - 0.5) * 90, r: Math.random() * 6, vr: (Math.random() - 0.5) * 9, leaf: true, s: 12 + Math.random() * 7, t: 0 }); }    
  ctx.save(); for (const p of G.wind) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt + Math.sin(p.t * 5 + p.r) * 1.2; p.r += p.vr * dt; if (p.leaf) { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.fillStyle = p.s > 15 ? '#44601f' : '#34491a'; ctx.beginPath(); ctx.ellipse(0, 0, p.s, p.s * 0.45, 0, 0, 7); ctx.fill(); ctx.strokeStyle = '#2f3f14'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-p.s, 0); ctx.lineTo(p.s, 0); ctx.stroke(); ctx.restore(); } else { ctx.strokeStyle = 'rgba(200,190,240,0.35)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.s * 4, p.y + 1); ctx.stroke(); } }
  ctx.restore(); G.wind = G.wind.filter((p) => p.x < W + 30); if (S < 0.3) G.wind = G.wind.filter((p) => p.x < W * 0.5 || Math.random() < 0.9);
}
const CLX = {}, CLS = {};
function cloudStrip(n, im, k) {    
  if (CLS[n] && CLS[n].k >= k) return CLS[n].c; const c = newC(im.width * k, im.height), g = c.getContext('2d'); for (let i = 0; i < k; i++) g.drawImage(im, i * im.width, 0); CLS[n] = { k, c }; return c; }
function drawStorm() {
  { const S0 = G.storm || 0, tg = S0 < 0.28 ? 0 : S0 < 0.5 ? 0.15 : S0 < 0.8 ? 0.25 : 0.3; G.dk = (G.dk || 0) + (tg - (G.dk || 0)) * ease60(0.08); }
  const t = GOD.t; ctx.save(); ctx.globalCompositeOperation = 'screen';
  for (const [n, sp, a, y, hh] of [['cloud_far', 7, 0.75, 0.0, 0.2], ['cloud_near', 16, 0.9, 0.07, 0.2]]) { const im = img[n]; if (!im || (PF.lv >= 3 && n === 'cloud_far')) continue; const h = H * hh, w = h * im.width / im.height, c = cloudStrip(n, im, Math.ceil(W / w) + 2); CLX[n] = ((CLX[n] || 0) + FT / 60 * sp * (1 + (G.storm || 0) * 3)) % w; ctx.globalAlpha = a; ctx.drawImage(c, -CLX[n], H * y, c.width / im.width * w, h); }
  ctx.restore();
  { const S = G.storm || 0; drawRain(0, 0, W, Lo.sky, 'far', S);
    G.fl = 0; if (S > 0.45) { const ph = CK.beat % 1, fl = S < 0.55 ? 0 : ph < 0.05 ? ph / 0.05 : ph < 0.26 ? Math.max(0, 1 - (ph - 0.05) / 0.21) * (0.65 + 0.35 * Math.sin(G.t * 55)) : 0; G.fl = fl; if (fl > 0.02 && img.sky) { const sk = img.sky, k = Math.max(W / sk.width, H / sk.height), w = sk.width * k, h = sk.height * k; ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, Lo.sky); ctx.clip(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.min(1, (CF ? 1.15 : 0.7) * fl * S); HOOKS.__lightPass = 1; if (img.god_wide) wideDraw(img.god_wide); else ctx.drawImage(sk, (W - w) / 2, (H - h) / 2, w, h); HOOKS.__lightPass = 0; ctx.restore(); } } }   
  if (!GOD.bolt || t > GOD.bolt.t0 + GOD.bolt.d + 3) GOD.bolt = { t0: t + 6 + Math.random() * 4, d: 0.4, side: 1, i: Math.floor(Math.random() * 5) };   
 
  const b = GOD.bolt, u = (t - b.t0) / b.d; G.rim = 0; if (u >= 0 && u <= 1 && !((G.night || 0) > 0.05)) {     const f = Math.abs(Math.sin(u * 3.14 * 3)) * (1 - u), im = img['bolt' + b.i]; G.rim = f * b.side; if (im) { const h = H * 0.3, w = h * im.width / im.height; ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha = f > 0.28 ? Math.min(1, 0.65 + f) : 0;     ctx.drawImage(im, W / 2 + b.side * W * 0.36 - w / 2, 0, w, h); ctx.restore(); } }
}

const TW = { godX: 60, godY: 100, armX: 550, armY: 78, px: 690, py: 695, hand: [760, 150], palm: [640, 165], mouth: 560, cx: 418 };
const LP = { s: 0.62, tx: 425, ty: 40 };   
function fig() {
  if (Lo.land) { const sp = 0.56 * W / 1024, P1 = { sp, px: W - 1024 * sp, py: 0 }, K0 = Math.max(W / 1024, Lo.sky / 1536), P0 = { sp: K0, px: (W - 1024 * K0) / 2, py: 0 }, e = G.introE == null ? 1 : G.introE, L = (a, b) => a + (b - a) * e, P = e >= 1 ? P1 : { sp: L(P0.sp, P1.sp), px: L(P0.px, P1.px), py: L(P0.py, P1.py) }; return { psf: P.sp, pfx: P.px, pfy: P.py, sf: P.sp * LP.s, fx: P.px + LP.tx * P.sp, fy: P.py + LP.ty * P.sp }; }   
  const target = Lo.by - Lo.chipH - 8, K0 = Math.max(W / 1024, H / 1536), sp = Math.max(Math.min(0.5, (target - 4) / 330), W / 1024), P1 = { sp, px: (W - 1024 * sp) * 0.92, py: target - 420 * sp };
  const e = G.introE == null ? 1 : G.introE, P0 = { sp: K0, px: (W - 1024 * K0) / 2, py: 0 }, L = (a, b) => a + (b - a) * e, P = e >= 1 ? P1 : { sp: L(P0.sp, P1.sp), px: L(P0.px, P1.px), py: L(P0.py, P1.py) };
  return { psf: P.sp, pfx: P.px, pfy: P.py, sf: P.sp * LP.s, fx: P.px + LP.tx * P.sp, fy: P.py + LP.ty * P.sp };
}
const wx = (F, x) => F.fx + x * F.sf, wy = (F, y) => F.fy + y * F.sf;
const PROF = { overarm: { tw: 0.25, hold: 0.12, rot: 0.175, rock: 6, lift: 0.5, mouth: 1, dip: 0 }, slam: { tw: 0.34, hold: 0.18, rot: 0.42, rock: 11, lift: 0.5, mouth: 1, dip: 12 }, flick: { tw: 0.12, hold: 0.07, rot: 0.08, rock: 3, lift: 0.3, mouth: 0, dip: 0 } };
function armState(age, kind = 'overarm') {   
  const P = PROF[kind] || PROF.overarm, out = { rot: 0, thrown: false, mid: false, bolt: 1, mouth: false, rock: 0, flight: -1, dip: 0, P };
  const t1 = P.tw, t2 = P.tw + P.hold, t3 = t2 + P.lift;
  if (age < t1) { out.rot = P.rot * easeOut(age / t1); out.bolt = 1; out.mouth = !!P.mouth; out.dip = -P.dip * 0.5 * (age / t1); }
  else if (age < t2) { out.thrown = true; out.bolt = 0; out.mouth = !!P.mouth; const u = (age - t1) / P.hold; out.rock = Math.sin(u * Math.PI) * P.rock / 6; out.dip = P.dip * Math.sin(u * Math.PI); out.flight = u; }
  else if (age < t3) { out.bolt = (age - t2) / P.lift; out.mouth = false; if (age < t2 + 0.1) out.flight = 1 + (age - t2) / 0.1; }
  if (age >= t1 && age < t1 + 0.055) { out.mid = true; out.thrown = false; } else if (age >= t2 && age < t2 + 0.07) { out.mid = true; out.thrown = false; }
  return out;
}
function drawTemple() {
  const cam = G.cam || { z: 1, ay: 0 }, F = fig(), age = G.arm ? (G.t - G.arm.t0) * (G.arm.sp || 1) : 9, a = armState(age, G.arm && G.arm.kind), miss = G.miss ? Math.max(0, 1 - (G.t - G.miss) / 0.9) : 0;
  const k = Math.max(W / 1024, H / 1536), sw = 1024 * k, sh = 1536 * k;
  ctx.save(); ctx.translate(W / 2, cam.ay * H); ctx.scale(cam.z, cam.z); ctx.translate(-W / 2, -cam.ay * H);
  { const open0 = a.mouth || (G.roarUntil && G.t < G.roarUntil) || (G.armOpenUntil && G.t < G.armOpenUntil); const bg = open0 && img.t_bg2o ? img.t_bg2o : img.t_bg2, w = 1024 * F.psf, h = 1536 * F.psf; if (Lo.land && F.pfx > 1) for (let q = 1, x1 = F.pfx; x1 > -w; q++, x1 -= w) { ctx.save(); ctx.translate(x1, 0); if (q % 2) ctx.scale(-1, 1); ctx.drawImage(bg, q % 2 ? 0 : -w, F.pfy, w, h); ctx.restore(); }
  ctx.drawImage(bg, F.pfx, F.pfy, w, h); if (F.pfy + h < H) ctx.drawImage(bg, 0, 1530, 1024, 6, F.pfx, F.pfy + h - 1, w, H - (F.pfy + h) + 2); if (F.pfy > 0) ctx.drawImage(bg, 0, 0, 1024, 6, F.pfx, 0, w, F.pfy + 1); }
  const roar = a.mouth || (G.roarUntil && G.t < G.roarUntil), rock = a.rock * 6 + a.dip + miss * 7 * Math.abs(Math.sin((G.t - (G.miss || 0)) * 9)), hx = miss * Math.sin((G.t - (G.miss || 0)) * 22) * 4;
  ctx.save(); ctx.translate(hx, rock);
  const A = F.sf, dr = (im, x, y, ex = 0) => ctx.drawImage(im, wx(F, x) + ex, wy(F, y), im.width * A, im.height * A);
  
  ctx.save(); ctx.translate(wx(F, TW.px), wy(F, TW.py)); ctx.rotate(a.rot); ctx.translate(-wx(F, TW.px), -wy(F, TW.py)); dr(a.mid && img.t_arm_mid ? img.t_arm_mid : a.thrown ? img.t_arm_thrown : img.t_arm_up, TW.armX, TW.armY); ctx.restore();
  { if (!G.armPatch) { const c = document.createElement('canvas'); c.width = 200; c.height = 160; const g = c.getContext('2d'); g.drawImage(img.t_bg2, 824, 300, 200, 160, 0, 0, 200, 160); g.globalCompositeOperation = 'destination-in'; const m = g.createLinearGradient(0, 0, 0, 160); m.addColorStop(0, 'rgba(0,0,0,0)'); m.addColorStop(0.45, 'rgba(0,0,0,1)'); g.fillStyle = m; g.fillRect(0, 0, 200, 160); G.armPatch = c; } ctx.drawImage(G.armPatch, F.pfx + 824 * F.psf, F.pfy + 300 * F.psf, 200 * F.psf, 160 * F.psf); }   
  if (!a.thrown && !a.mid) { ctx.save(); ctx.translate(wx(F, TW.px), wy(F, TW.py)); ctx.rotate(a.rot); ctx.translate(-wx(F, TW.px), -wy(F, TW.py));
    if (a.bolt > 0.02) { const b = img.t_bolt, bs = A * (0.55 + 0.45 * a.bolt), bw = b.width * bs, bh = b.height * bs; ctx.save(); ctx.globalAlpha = Math.min(1, a.bolt * 1.4); ctx.translate(wx(F, TW.hand[0]), wy(F, TW.hand[1])); ctx.rotate(0.66); ctx.drawImage(b, -bw / 2, -bh / 2, bw, bh); ctx.restore(); }
    dr(img.t_fingers, TW.armX, TW.armY); ctx.restore(); }
  ctx.restore();
  { const st = Math.min(1, (G.strike || 0) / 6); G.rain = G.rain || Array.from({ length: 140 }, () => ({ x: Math.random(), y: Math.random(), v: 0.8 + Math.random() * 0.8 }));
    if (st > 0) { ctx.fillStyle = `rgba(4,6,30,${0.34 * st})`; ctx.fillRect(0, 0, W, H); }
    if (G.emptyN > 0) { const e = Math.min(1, G.emptyN / 4), fx = 0.5 + 0.5 * Math.sin(G.t * 17) * Math.sin(G.t * 5.3); ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 4; i++) { const x = W * (0.2 + 0.2 * i), y = H - sh * 0.2 - 6, r = W * (0.2 + 0.1 * e), g = ctx.createRadialGradient(x, y, 3, x, y, r); g.addColorStop(0, `rgba(255,140,40,${0.45 * e * (0.7 + 0.3 * fx)})`); g.addColorStop(1, 'rgba(255,80,0,0)'); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, 2 * r, 2 * r); } ctx.restore(); }
    const nR = Math.floor(30 + 110 * st); ctx.strokeStyle = `rgba(190,200,255,${0.28 + 0.2 * st})`; ctx.lineWidth = 1.2; ctx.beginPath(); for (let i = 0; i < nR; i++) { const r = G.rain[i], yy = ((r.y + G.t * r.v * (0.9 + st)) % 1) * H, xx = ((r.x - yy / H * 0.18 + 1) % 1) * W; ctx.moveTo(xx, yy); ctx.lineTo(xx - 5, yy + 16 + 10 * st); } ctx.stroke();
    if (st > 0 && Math.random() < 0.004 + 0.012 * st) G.flash = Math.max(G.flash || 0, 0.5); }
  ctx.globalCompositeOperation = 'lighter'; const gl = 0.10 + 0.05 * Math.sin(G.t * 2.1) + (G.flash || 0) * 0.12, tx = W / 2, ty = H - sh * 0.2, r = 300 * k; const g = ctx.createRadialGradient(tx, ty, 10, tx, ty, r); g.addColorStop(0, `rgba(255,190,90,${gl})`); g.addColorStop(1, 'rgba(255,190,90,0)'); ctx.fillStyle = g; ctx.fillRect(tx - r, ty - r, 2 * r, 2 * r);
  ctx.globalCompositeOperation = 'source-over'; ctx.restore();
}
async function boltStraight() { const b = img.t_bolt; if (!G.boltS) { const th0 = Math.atan2(b.height, -b.width), L0 = Math.hypot(b.width, b.height), c = document.createElement('canvas'); c.width = Math.ceil(L0); c.height = Math.ceil(L0 * 0.6); const g = c.getContext('2d'); g.translate(0, c.height / 2); g.rotate(-th0); g.drawImage(b, -b.width, 0); G.boltS = c; } }
function paintBolt(x0, y0, x1, y1, alpha, reach) {   
  const b = img.t_bolt; if (!G.boltS) { const th0 = Math.atan2(b.height, -b.width), L0 = Math.hypot(b.width, b.height), c = document.createElement('canvas'); c.width = Math.ceil(L0); c.height = Math.ceil(L0 * 0.6); const g = c.getContext('2d'); g.translate(0, c.height / 2); g.rotate(-th0); g.drawImage(b, -b.width, 0); G.boltS = c; }
  const len = Math.hypot(x1 - x0, y1 - y0), bs = G.boltS, xs = len * reach / bs.width; ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.max(0, Math.min(1, alpha)); ctx.translate(x0, y0); ctx.rotate(Math.atan2(y1 - y0, x1 - x0)); ctx.scale(xs, Math.min(Math.max(xs * 0.9, 0.35), 0.7)); ctx.drawImage(bs, 0, -bs.height / 2); ctx.restore();
}
function taperBolt(r) {    
  paintBolt(0, 0, 1, 1, 0, 0); const T = G.taperS = G.taperS || {}, k = r.toFixed(2); if (T[k]) return T[k]; const bs = G.boltS, c = document.createElement('canvas'); c.width = bs.width; c.height = bs.height; const g = c.getContext('2d');
  for (let x = 0; x < bs.width; x += 2) { const f = (1 + (r - 1) * x / bs.width) / r, h = bs.height * f; g.drawImage(bs, x, 0, 2, bs.height, x, (bs.height - h) / 2, 2, h); } return (T[k] = c);
}
function eyeBolt(x0, y0, x1, y1, alpha, reach, t0, t1) {    
  const bs = taperBolt(t1 / t0), len = Math.hypot(x1 - x0, y1 - y0); if (reach <= 0 || alpha <= 0) return;
  ctx.save(); ctx.globalAlpha = Math.min(1, alpha); ctx.translate(x0, y0); ctx.rotate(Math.atan2(y1 - y0, x1 - x0)); ctx.scale(len * reach / bs.width, t1 * Math.min(1, 0.35 + reach) / bs.height); ctx.drawImage(bs, 0, -bs.height / 2); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha *= 0.45; ctx.drawImage(bs, 0, -bs.height / 2); ctx.restore();
}
const KPOW = [1, 1, 1, 0.92, 1.55];   
function eyeStrike(age, c, l, tx, ty, pow, kind = 2) {    
  const pts = eyePts(); if (!pts || age < 0) return; const [a, b] = pts, ed = Math.hypot(b[0] - a[0], b[1] - a[1]), mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, end = c + l;
  const g = Math.min(1, age / c), fade = age < end + 0.14 ? 1 : Math.max(0, 1 - (age - end - 0.14) / 0.28), u = (age - c) / l, fl = 0.85 + 0.15 * Math.sin(G.t * 80);
  if (u > 0 && !(G.sgT > G.t - age)) { G.sgT = G.t - Math.max(0, age - c); G.sgP = Math.min(1, 0.72 * pow + 0.1); }
  if (fade > 0) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const rad = (x, y, r, col, al) => glowAt(x, y, r, col, al);
    for (const [x, y] of pts) rad(x, y, ed * (0.18 + 0.3 * g * pow), '170,215,255', 0.75 * g * fade);
    if (u > 0) rad(mx, my + ed * 0.75, ed * 1.7 * pow, '255,196,110', 0.34 * fade * fl);   
    ctx.restore();
    if (u > 0) { const w = ed * (Lo.land ? 0.62 : 1.07) * pow, al = fade * fl;    
      const side = tx - mx; for (const [x, y] of Lo.land ? [a] : Math.abs(side) > ed * 0.6 ? [side < 0 ? a : b] : pts) { const top = Lo.by - Lo.cell * 0.35;
        if (kind === 0) { eyeBolt(x, y, tx, top, al, Math.min(1, u * 1.7), w * 0.8, w); if (u > 0.5) eyeBolt(tx, top, tx, ty + Lo.cell * (Lo.land ? 2.6 : 0.6), al, Math.min(1, (u - 0.5) * 2.4), w * 1.2, w * 1.5); }
        else if (kind === 1) { eyeBolt(x, y, tx, ty, al, Math.min(1, u), w * 0.85, w * 1.1); if (u > 0.55) for (const d of [-1, 1]) eyeBolt(x + (tx - x) * 0.55, y + (ty - y) * 0.55, tx + d * Lo.cell * 0.85, ty + Lo.cell * 0.5, al * 0.9, Math.min(1, (u - 0.55) * 2.4), w * 0.45, w * 0.6); }
        else if (kind === 3) { const v = age - end - 0.07; eyeBolt(x, y, tx, ty, v < 0 ? al : al * 0.35, Math.min(1, u), w * 0.8, w * 1.1); if (v > 0) eyeBolt(x, y, tx + Lo.cell * 0.18, ty + Lo.cell * 0.3, al, Math.min(1, v / 0.05), w, w * 1.45); }
        else eyeBolt(x, y, tx, ty, al, Math.min(1, u), w, w * 1.5); } }
  }
   
}
function eyeBoltOn() { const A = G.arm; if (!G.bonus || !A) return false; const P = PROF[A.kind] || PROF.overarm, age = (G.t - A.t0) * (A.sp || 1); return age > P.tw * 0.6 && age < P.tw + P.hold + 0.35; }
function drawThrowBolt() { { const E = G.eyeFx, sg = sgK(), A = G.bonus ? G.arm : E; if (sg > 0.03 && A && !G.big && Lo.portrait) { const x = A.tx, y = G.bonus ? A.ty : Lo.by + Lo.cell * 2, r = Lo.cell * 3.4; ctx.save(); ctx.beginPath(); { const o = G.tk > 0 && LoT ? templeOpen() : null; if (o) ctx.rect(o.x, o.y, o.w, o.h); else ctx.rect(Lo.bx - 4, Lo.by - 4, Lo.cell * COLS * (Lo.xw || 1) + 8, Lo.cell * ROWS + 8); } ctx.clip(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.55 * sg; ctx.drawImage(goldSpot(), x - r, y - r * 1.2, r * 2, r * 2.4); ctx.restore(); if (G.tk > 0 && LoT) { const T = LoT.T, sp = goldSpot(), z = Lo.cell * 1.5; ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.5 * sg; ctx.drawImage(sp, x - z * 1.5, T.yb - 16 - z * 0.7, z * 3, z * 1.4); for (const px of [T.cw / 2 - T.off, T.Tw - T.cw / 2 + T.off]) { ctx.globalAlpha = 0.6 * sg * Math.max(0.25, 1 - Math.abs(px - x) / T.Tw); ctx.drawImage(sp, px - z * 0.7, y - z * 1.6, z * 1.4, z * 3.2); } ctx.restore(); } else { const bw = Lo.cell * COLS * (Lo.xw || 1), bh = Lo.cell * ROWS, g = ctx.createRadialGradient(x, Lo.by, 0, x, Lo.by, bh * 1.1); g.addColorStop(0, `rgba(255,214,120,${0.95 * sg})`); g.addColorStop(0.5, `rgba(255,160,50,${0.55 * sg})`); g.addColorStop(1, 'rgba(255,120,30,0)'); ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = g; ctx.lineWidth = Math.max(4, Lo.cell * 0.11); ctx.strokeRect(Lo.bx - 5, Lo.by - 5, bw + 10, bh + 10); ctx.restore(); }     } }
     
  if (!Lo.portrait || G.big) return;
  if (G.bonus) { const A = G.arm; if (!A) return; const P = PROF[A.kind] || PROF.overarm; eyeStrike((G.t - A.t0) * (A.sp || 1), P.tw, P.hold, A.tx, A.ty, 0.75 + 0.08 * Math.max(1, G.throwN || 1), [2, 1, 3, 2, 3, 4][Math.max(0, (G.throwN || 1) - 1) % 6]); if (!Lo.land && !LoT && G.locks >= 0 && !(G.bdrop != null && G.bdrop < 1) && eyeBoltOn()) drawBonusPanel(); return; }   
  const E = G.eyeFx; if (E) { if (G.t - E.t0 > 2) G.eyeFx = null; else eyeStrike(G.t - E.t0, E.c, E.l, E.tx, E.ty, E.pow, E.kind); }
}

const TIN = { mix: 0.55, c: [0.62, 0.84], roof: 1.2, end: 1.75 };   
async function bonusIntro() {
  G.bdrop = 1; G.cam = { z: 1, ay: 0 }; G.introE = 1; if (!LoT) return; G.roarUntil = G.t + 2; G.tIn = { t: 0 }; const hit = [false, false, false], sp = G.turbo ? 0.6 : 1;
  await tween(TIN.end * 1000 * sp, (u) => { const t = u * TIN.end, e = Math.min(1, t / TIN.mix); G.tIn.t = t; G.tk = Math.max(0.001, e * e * (3 - 2 * e)); applyLo();
    [...TIN.c, TIN.roof].forEach((x, q) => { if (t >= x && !hit[q]) { hit[q] = true; const T = LoT.T, X = q === 0 ? T.cw / 2 : q === 1 ? T.Tw - T.cw / 2 : T.Tw / 2; sfx(q === 2 ? 'trigger' : 'land', 1, q === 2 ? 1 : 0.7); shake(q === 2 ? 14 : 9); G.flash = q === 2 ? 0.8 : 0.4; templeLand(X, q === 2 ? T.yb : T.bot - T.st, q === 2 ? 8 : 6, q === 2 ? T.Tw * 0.8 : T.cw * 1.1); } }); });
  G.tk = 1; applyLo(); G.tIn = null;
}
function templeAway() { G.tk = 0; G.tIn = null; G.tp = null; applyLo(); }
function templeLand(x, y, n, w) {    
  (G.crack = G.crack || []).push({ x, y, w, t: 0 }); if (img.chunks) for (let q = 0; q < n; q++) { const sd = q % 2 ? 1 : -1; (G.chunk = G.chunk || []).push({ x: x + sd * w * (0.2 + 0.25 * Math.random()), y: y - 2, vx: sd * (60 + 150 * Math.random()), vy: -90 - 130 * Math.random(), g: 900, t: 0, life: 0.4, ch: q % 6, col: '#cfc4ea', r: Math.random() * 6, vr: (Math.random() - 0.5) * 14, s: 3 + 4 * Math.random() }); } }
 
const DRUM = [[322, 425], [425, 507], [507, 590], [590, 673], [673, 765]].map(([a, b]) => [a - 244, b - 244]);
function templeLight(dt) { const lk = cells.reduce((n, c) => n + (c.v === LOCK), 0), S = G.tp = G.tp || { a: Array(10).fill(0), f: Array(10).fill(-9), off: Array(10).fill(-9), n: 0, ex: 0 }, ok = !G.tIn; for (let q = 0; q < 10; q++) { const on = ok && q < lk, was = q < S.n; if (on && !was) { S.f[q] = G.t; } if (!on && was) { S.off[q] = G.t; } S.a[q] += ((on ? 1 : 0) - S.a[q]) * (1 - Math.exp(-dt * (on ? 9 : 7))); } S.n = ok ? lk : 0; const top = (G.lv || [9, 10, 11])[2], ex = ok ? Math.max(0, Math.min(1, (lk - 10) / Math.max(1, top - 10))) : 0; S.ex += (ex - S.ex) * (1 - Math.exp(-dt * 6)); return S; }
function drumXY(q) { const T = LoT.T, L = q % 2 === 0, k = 4 - (q >> 1), h = templeColH(), y = T.yb - T.tuck + (DRUM[k][0] + DRUM[k][1]) / 2 / 578 * h, x = L ? T.cw / 2 - T.off : T.Tw - T.cw / 2 + T.off; return [x, y, (DRUM[k][1] - DRUM[k][0]) / 578 * h]; }
const templeColH = () => { const T = LoT.T; return T.bot - T.st - T.yb + T.tuck + 3; };
function templeOpen() { const T = LoT.T; return { x: (LoT.X || 0) + T.cw * 0.45 - T.off, w: T.Tw - T.cw * 0.9 + 2 * T.off, y: T.yb - 2, h: T.bot - T.st - T.yb + 3 }; }
let templeT = 0;
function drawTempleHouse() { ctx.save(); ctx.translate((LoT && LoT.X) || 0, 0); drawTempleHouse0(); ctx.restore(); }
function drawTempleHouse0() {    
  if (!LoT || !img.tp_col || !(G.tk > 0)) return; const T = LoT.T, dt = Math.min(0.12, Math.max(0, G.t - templeT)); templeT = G.t; const S = templeLight(dt), I = G.tIn, h = templeColH(), y1 = T.yb - T.tuck, fall = (t0) => { if (!I) return 0; const u = Math.min(1, Math.max(0, (I.t - t0 + 0.26) / 0.26)); return -(1 - u * u) * (T.bot + 40); };
  { const u = I ? Math.min(1, I.t / TIN.mix) : 1, ex = S.ex > 0.5 ? 1 : S.ex * 2; ctx.save(); ctx.globalAlpha = u; const sh = 123 * T.k, x0 = 0; ctx.beginPath(); ctx.rect(0, T.bot - T.st, T.Tw * 1.13, T.st + 2); ctx.clip(); const sx = Lo.land ? 913 : 820, sw = Lo.land ? 913 * T.k : T.Tw, sh1 = Lo.land ? T.st * 1.02 : Math.max(sh, T.st); ctx.drawImage(img.tp_step, 0, 0, sx, 123, x0, T.bot - T.st, sw, sh1); if (ex > 0.01) { ctx.globalAlpha = ex; ctx.drawImage(img.tp_stepl, 0, 0, sx, 123, x0, T.bot - T.st, sw, sh1); } ctx.restore(); }
  for (const sd of [0, 1]) { const dy = fall(TIN.c[sd]), x = sd ? T.Tw - T.cw + T.off : -T.off; ctx.save(); ctx.translate(sd ? x + T.cw : x, y1 + dy); if (sd) ctx.scale(-1, 1); ctx.drawImage(img.tp_col, 0, 0, T.cw, h); for (let q = sd; q < 10; q += 2) { const a = S.a[q]; if (a < 0.02) continue; const [s0, s1] = DRUM[4 - (q >> 1)]; ctx.globalAlpha = Math.min(1, a); ctx.drawImage(img.tp_coll, 0, s0, 140, s1 - s0, 0, s0 / 578 * h, T.cw, (s1 - s0) / 578 * h); } ctx.restore(); }
  { const dy = fall(TIN.roof), ex = Math.max(0, S.ex * 2 - 1); const roof = (im) => { if (!Lo.land || Lo.mini) return ctx.drawImage(im, T.rx, T.y0 + dy, T.rw, T.roof); const b = 155 * T.k * T.vy, z = im.height / 218; ctx.drawImage(im, 0, 0, im.width, 156 * z, T.rx, 2 + dy, T.rw, T.y0 + b - 1); ctx.drawImage(im, 0, 155 * z, im.width, 63 * z, T.rx, T.y0 + b + dy, T.rw, T.roof - b); }; roof(img.tp_roof); if (ex > 0.01) { ctx.save(); ctx.globalAlpha = ex; roof(img.tp_roofl); ctx.restore(); } }
   
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; const sp = goldSpot(); for (let q = 0; q < 10; q++) { const a = S.a[q]; if (a < 0.03) continue; const [x, y, dh] = drumXY(q), fl = Math.max(0, 1 - (G.t - S.f[q]) / 0.45), pu = 0.86 + 0.14 * Math.sin(G.t * 5 + q * 1.7), r = dh * (1.5 + 1.3 * fl), sd = q % 2 ? -1 : 1; ctx.globalAlpha = Math.min(1, (0.34 * pu + 0.9 * fl) * a); ctx.drawImage(sp, x - r, y - r, r * 2, r * 2); ctx.globalAlpha = (0.2 * pu + 0.35 * fl) * a; const r2 = Lo.cell * 2.1; ctx.drawImage(sp, x + sd * T.cw * 0.45 - r2, y - r2 * 0.8, r2 * 2, r2 * 1.6); }
  { const n = S.a.reduce((p, v) => p + v, 0) / 10; if (n > 0.02) { const o = templeOpen(); ctx.globalAlpha = Math.min(1, n); ctx.drawImage(strip('morning', [[0, 'rgba(255,110,60,0)'], [0.3, 'rgba(255,110,60,0.12)'], [1, 'rgba(255,150,40,0.42)']]), o.x - (LoT.X || 0), o.y, o.w, o.h);     ctx.globalAlpha = 0.5 * n + 0.3 * S.ex; ctx.drawImage(sp, T.Tw * 0.05, T.bot - T.st - Lo.cell * 1.2, T.Tw * 0.9, Lo.cell * 2.4); } } ctx.restore();
}
function drawTempleFront() { ctx.save(); ctx.translate((LoT && LoT.X) || 0, 0); drawTempleFront0(); ctx.restore(); }
function drawTempleFront0() {    
  if (!LoT || !img.tp_col || !(G.tk > 0)) return; const T = LoT.T; if (G.crack && G.crack.length) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (const c of G.crack) { c.t += FT / 60; const u = c.t / 0.22; if (u >= 1) continue; const w = c.w * (0.7 + 0.8 * u), h = 26 * (1 - u) + 4; ctx.globalAlpha = 1 - u; ctx.drawImage(glow('255,236,190'), c.x - w, c.y - h, w * 2, h * 2); } ctx.restore(); G.crack = G.crack.filter((c) => c.t < 0.22); }
  if (G.tIn || G.big || coverOn()) return; const lk = cells.reduce((n, c) => n + (c.v === LOCK), 0); { const q = G.lkPrev == null ? lk : G.lkPrev; if (lk < q) G.brokeT = G.t; else if (lk > q) G.brokeT = 0; G.lkPrev = lk; }
  const Q = lockGoal(lk), full = G.capHit || (G.held && G.t - G.held.t < 2.6), yB = T.y0 + 187 * T.k * T.vy, zB = 34 * T.k * T.vy, xl = (Lo.land ? 30 : 13) * T.k, xr = T.Tw - xl, bw = xr - xl;
  if (!Lo.mini) {
    if (!G.endPl) {    
      const tn = G.throwN >= 6 ? 'LAST THROW' : `THROW ${Math.max(1, G.throwN || 1)}/6`, F1 = Math.min(28, zB * (Lo.land ? 1.12 : 1.3)); ctx.font = `${F1}px ${FONT}`; const f = Math.min(F1, F1 * bw * (Lo.land ? 0.5 : 0.53) / (ctx.measureText('THROW 6/6').width + ctx.measureText('25,000X').width)); ctx.font = `${f}px ${FONT}`; const w1 = ctx.measureText('THROW 6/6').width, w2 = ctx.measureText(Q.v).width, x1 = xl + w1 + f * 0.32, x2 = xr - w2 - f * 0.28, s = Math.min(zB * 1.02, (x2 - x1) / Q.n), x0 = x1 + ((x2 - x1) - s * Q.n) / 2;
      txt(tn, xl, yB, fit(tn, w1, f, 7), '#ffffff', 'left', '#04071f'); txt(Q.v, xr, yB, f, full ? '#fff2b0' : '#ffe45c', 'right', '#04071f');
      for (let q = 0; q < Q.n; q++) { const x = x0 + q * s, z = s * 0.96, y = yB - z / 2; if (q < lk && img.s6) { const k = 1 + 0.35 * Math.max(0, 1 - (G.t - ((G.tp && q < 10 && G.tp.f[q]) || -9)) * 3); ctx.drawImage(img.s6, x + s / 2 - z * k / 2, yB - z * k / 2, z * k, z * k); } else { ctx.fillStyle = '#1a1246'; ctx.fillRect(x + s * 0.09, y + z * 0.06, z * 0.92, z * 0.88); ctx.strokeStyle = 'rgba(255,240,210,0.55)'; ctx.lineWidth = 1; ctx.strokeRect(x + s * 0.09 + 0.5, y + z * 0.06 + 0.5, z * 0.92 - 1, z * 0.88 - 1); } } }
    if (G.endPl) return; const B = G.brokeMsg && G.t - G.brokeMsg.t < 1 ? G.brokeMsg : null, H = G.held && G.t - G.held.t < 2.6 ? G.held : null, SW = B ? { t: G.t - B.t, tx: B.s.replace('.', ''), s: `${B.n} HOLD` } : H || G.capHit ? { t: 1, tx: 'FULL STORM', s: G.capHit && !(H && H.of && H.n < H.of) ? 'MAX WIN' : H && H.amt != null ? `${H.n} LOCKS = ${money(H.amt)}` : `${H.n} OF ${H.of || H.n} LOCKS` } : G.signWin && G.t - G.signWin.f < 0.1 ? G.signWin : null;
    if (SW && img.plate_bronze) { const pw = Math.min(T.Tw * (Lo.land ? 0.66 : 0.9), 460), dkT = Lo.land && !Lo.mini, bmT = T.y0 + 155 * T.k * T.vy, ph = dkT ? Math.min(84, pw * 0.165, bmT - 5) : Math.max(54, Math.min(84, pw * 0.165)), y = dkT ? bmT - 2 - ph * 0.5 : T.y0 + 154 * T.k * T.vy - ph * 0.5, z = 1 + 0.12 * Math.max(0, 1 - SW.t * 6); ctx.save(); ctx.translate(T.rx + T.rw / 2, y); ctx.scale(z, z); ctx.drawImage(img.plate_bronze, -pw / 2, -ph / 2, pw, ph); txt(SW.tx, 0, SW.s ? -ph * 0.17 : 0, fit(SW.tx, pw * 0.76, ph * 0.31, 9), '#ffffff', 'center', '#04071f'); if (SW.s) txt(SW.s, 0, ph * 0.17, fit(SW.s, pw * 0.74, ph * 0.41, 10), '#ffe45c', 'center', '#04071f'); ctx.restore(); }
    if (!G.endPl) { const w = Math.min(T.Tw * 0.86, 420) / 7, h = T.st - 5; ladderSteps(T.Tw / 2 - w * 3.5, T.bot - T.st + 2, w, h); } }
}

function deskBank() { const k = W + 'x' + H + 'x' + DPR; if (G.dbK === k) return G.dbC; G.dbK = k; const h = Lo.barH + H * 0.2, c = G.dbC = newC(W * DPR, h * DPR), g = c.getContext('2d'), im = img.sky_calm, z = Math.max(c.width / im.width, c.height / (im.height * 0.42)), sw = c.width / z, sh = c.height / z; g.drawImage(im, (im.width - sw) / 2, im.height - sh, sw, sh, 0, 0, c.width, c.height); const q = g.createLinearGradient(0, 0, 0, H * 0.2 * DPR); q.addColorStop(0, 'rgba(0,0,0,0)'); q.addColorStop(0.75, 'rgba(0,0,0,0.85)'); q.addColorStop(1, '#000'); g.globalCompositeOperation = 'destination-in'; g.fillStyle = q; g.fillRect(0, 0, c.width, c.height); return c; }
function drawBg0() {
  ctx.fillStyle = '#0a1038'; ctx.fillRect(0, 0, W, H);
  const im = G.bonus ? img.bgb : img.bg; if (!im) return;
  if (Lo.portrait && img.sky && img.god_wide && wideGodLayer()) {
    G.bsh = (G.bsh || 0) + ((G.bonus ? 1 : 0) - (G.bsh || 0)) * ease60(0.06); G.night = (G.night || 0) + ((G.bonus ? 1 : 0) - (G.night || 0)) * ease60(0.05);
    ctx.fillStyle = '#0a1038'; ctx.fillRect(0, 0, W, H);
    G.leanK = leanK(); G.faceKey = faceTick();
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, Lo.land ? (!Lo.mini ? H : Lo.sky + 6) : Lo.by + Lo.cell * ROWS + 10); ctx.clip(); wideDraw(img.god_wide); if (!Lo.land && (G.tk || 0) > 0) { const q = widePlace(), y = q.oy + WIDE.h * q.s - 1; ctx.save(); ctx.translate(0, y); ctx.scale(1, -1); for (const x of [0, 1272]) ctx.drawImage(img.god_wide, x, WIDE.h - 330, 400, 330, x ? W - (W + 40) / 2 : -40 + 0, -330 * q.s * 1.6, (W + 80) / 2, 330 * q.s * 1.6); ctx.restore(); }
    drawStorm(); if ((G.dk || 0) > 0.01) { ctx.fillStyle = `rgba(4,5,26,${G.dk})`; ctx.fillRect(0, 0, W, Lo.sky); }

    if ((G.night || 0) > 0.01) { const nh = Lo.land ? Lo.sky : Lo.by + Lo.cell * ROWS; ctx.fillStyle = `rgba(2,3,20,${0.5 * G.night})`; ctx.fillRect(0, 0, W, nh); drawRain(0, 0, W, nh, 'far', 0.4 * G.night); drawRain(0, 0, W, nh, 'near', 0.22 * G.night);
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (const [lx, ly] of [[0.04, 0.78], [0.97, 0.78]]) { const r = nh * 0.3, fl = 0.8 + 0.2 * Math.sin(G.t * 9 + lx * 40) * Math.sin(G.t * 3.1); glowAt(W * lx, nh * ly, r, '255,170,70', 0.38 * fl * G.night); } ctx.restore(); }
    { const sg = sgK(); if (sg > 0.03) { const [ex, ey] = (eyePts() || [[W / 2, H * 0.2]])[0], r = (Lo.land ? W * 0.42 : W * 0.95); ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.42 * sg; ctx.drawImage(goldSpot(), ex - r, ey - r * 0.8, r * 2, r * 1.8); ctx.restore(); } }    
    wideDraw(frontGod()); if (Lo.land && !Lo.mini) { const c = deskBank(); ctx.drawImage(c, 0, H - c.height / DPR, W, c.height / DPR); } warmUp();   
    ctx.restore(); eyeLight(); return; }
  if (Lo.portrait && !G.bonus && img.sky && img.god_open) { const sk = img.sky, k = Math.max(W / sk.width, H / sk.height), w = sk.width * k, h = sk.height * k, dx = 5 * Math.sin(GOD.t * 0.25), SS = G.storm || 0; ctx.save(); ctx.translate(W / 2, H * 0.3); ctx.rotate(SS * SS * 0.05 * Math.sin(GOD.t * 0.5)); ctx.scale(1 + SS * 0.1, 1 + SS * 0.1); ctx.translate(-W / 2, -H * 0.3); ctx.drawImage(sk, (W - w) / 2 + dx, (H - h) / 2, w, h); ctx.restore(); drawStorm(); if ((G.dk || 0) > 0.01) { ctx.fillStyle = `rgba(4,5,26,${G.dk})`; ctx.fillRect(0, 0, W, Lo.by); } if (!(GOD.s.lean > 0.5 && GOD.t - (GOD.leanStart || 0) >= (G.big ? 0.5 : 1.3))) drawGod2(); eyeLight(); return; }    
  if (Lo.portrait) { const k = Math.max(W / im.width, H / im.height), w = im.width * k, h = im.height * k, ox = (W - w) / 2, oy = (H - h) / 2; ctx.drawImage(im, 0, GY * im.width / 1024, im.width, im.height - GY * im.width / 1024, ox, oy + GY * k * im.width / 1024 - 1, w, h - GY * k * im.width / 1024 + 1); if (!G.bonus) drawGod(k * (w / im.width) / k * (im.width / 1024) * 0 + w / 1024, ox, oy, im); else ctx.drawImage(im, ox, oy, w, h); return; }
  const wi = G.bonus ? img.bgwb : img.bgw;   
  if (wi) { const k = Math.max(W / wi.width, H / wi.height), w = wi.width * k, h = wi.height * k; ctx.drawImage(wi, (W - w) / 2, 0, w, h); return; }
  
  const h = H, w = im.width * h / im.height; let x = (W - w) / 2, n = 0;
  for (let xx = x; xx > -w; xx -= w) { ctx.save(); ctx.translate(xx, 0); if (++n % 2) { ctx.translate(w, 0); ctx.scale(-1, 1); } ctx.drawImage(im, 0, 0, w, h); ctx.restore(); }
  ctx.drawImage(im, x, 0, w, h); n = 0;
  for (let xx = x + w; xx < W; xx += w) { ctx.save(); ctx.translate(xx, 0); if (++n % 2) { ctx.translate(w, 0); ctx.scale(-1, 1); } ctx.drawImage(im, 0, 0, w, h); ctx.restore(); }
}

const CL = CLOUDS.map((n, i) => ({ n, layer: i % 3, y: [0.05, 0.16, 0.30, 0.09, 0.22, 0.38][i], ph: i * 0.37, sc: [0.9, 0.7, 0.45, 0.6, 0.8, 0.4][i] }));
function drawLife() {
  const t = G.t, fast = G.bonus ? 1.6 : 1;
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.rect(Lo.bx, Lo.by, Lo.cell * COLS * (Lo.xw || 1), Lo.cell * ROWS); ctx.clip('evenodd');
  if (!Lo.portrait) CL.forEach((c) => {
    const im = img['cl' + c.n]; if (!im) return;
    const sp = [10, 18, 30][c.layer] * fast, k = Math.min(W, H * 0.75) / 700 * c.sc * (1 + c.layer * 0.15) * 1.6, w = im.width * k, h = im.height * k, span = W + w * 2;
    const x = ((c.ph * span + t * sp) % span) - w, y = H * c.y + Math.sin(t * 0.3 + c.ph * 9) * 4;
    ctx.save(); ctx.globalAlpha = [0.55, 0.72, 0.9][c.layer]; ctx.drawImage(im, x, y, w, h); ctx.restore();
  });
  ctx.restore();
  if (!Lo.portrait && t > SKY.next && !SKY.strike) { SKY.strike = true; SKY.t0 = t; SKY.x = Math.random() < 0.5 ? 0.06 + Math.random() * 0.2 : 0.74 + Math.random() * 0.2; SKY.flip = Math.random() < 0.5; SKY.next = t + (G.bonus ? 2.5 : 5) + Math.random() * 5; }
  if (SKY.strike) {
    const an = img.an_strike, k = Math.floor((t - SKY.t0) * 16);
    if (k > 11 || !an) SKY.strike = false;
    else {
      const bh = H * 0.8, bw = bh * 240 / 426; ctx.save(); ctx.translate(W * SKY.x, 0); if (SKY.flip) ctx.scale(-1, 1);
      ctx.drawImage(an, (k % 4) * 240, Math.floor(k / 4) * 426, 240, 426, -bw / 2, 0, bw, bh); ctx.restore();
      if (k >= 4 && k <= 8 && !SKY.lit) { SKY.lit = true; G.flash = Math.max(G.flash, 0.22); } if (k > 9) SKY.lit = false;
    }
  }
}


function godPlace() { const SH = 150, mouthSrc = 645, mouthY = LoN.by - LoN.chipH - 54, drop = 20; let ks = (mouthY - drop) / (mouthSrc - SH); ks = Math.min(ks, W * 1.15 / 1024); return { ks, ox: (W - 1024 * ks) / 2, oy: -SH * ks + drop }; }
 
const WIDE = { w: 1672, h: 941, ex: 842.5, ey: 327, ed: 243, eyes: [[721, 327], [964, 327]] };
function leanK() {    
  const st = GOD.s; if (!(st.lean > 0.03) || HOOKS.__nolaugh) return 0; const ph = GOD.t - (GOD.leanStart || 0), d0 = G.big ? 0.5 : 1.3; if (ph < d0) return 0;
  const u = Math.min(1, (ph - d0) / 0.4), out = 1 - Math.min(1, st.lean); if (u > 0.5 && !G.laughSeen) { G.sumT = G.t; sfx('strike', 0.9, 0.6); shake(8); } if (u > 0.5) G.laughSeen = true; return easeOut(u) * (1 - out);
}
const closeK = () => { const E = G.endPl; if (!E || Lo.land) return 0; const a = G.t - E.t0, e = Math.min(1, a / 0.3) * Math.max(0, Math.min(1, (E.d - 0.35 - a) / 0.3)); return e * e * (3 - 2 * e); };   
const nodY = () => { const a = G.t - (G.nodT == null ? -9 : G.nodT); return a > 0 && a < 1.1 ? Math.sin(Math.min(1, a / 0.42) * Math.PI) * 9 + (a > 0.5 ? Math.sin(Math.min(1, (a - 0.5) / 0.4) * Math.PI) * 5 : 0) : 0; };   
function widePlace() {
  const br = 1 + 0.008 * Math.sin(GOD.t * 0.9);
  if (G.bigDraw) { const B = G.big, ba = B && B.name !== 'MAX WIN' ? (G.t - B.t0) * (B.sp || 1) : 9, z = ba < BREATH ? 1 + 0.07 * easeOut(ba / BREATH) : 1.03 + 0.12 * Math.exp(-(ba - BREATH) * 5), s = z * (Lo.land ? Math.max(W / WIDE.w, Lo.sky / WIDE.h) * (B && B.name !== 'MAX WIN' ? 1.12 : 1.04 * 0.985) : Math.min(Math.max(W / WIDE.w, H / WIDE.h) * 1.04, W * 1.12 / 820)) * br, mx = B && B.name === 'MAX WIN', oy = Lo.land ? (mx ? Lo.sky / 2 - WIDE.h * s / 2 : Lo.sky * 0.4 - WIDE.ey * s) : mx ? 0 : -16 - 6 * (G.laughK || 0) * Math.abs(Math.sin(G.t * 8.5)); return { s: s, ox: Lo.land && !mx ? Math.max(W * 0.68 - WIDE.ex * s, W + 3 - WIDE.w * s) : W * 0.5 - WIDE.ex * s, oy }; }   
  if (Lo.land) { const st = stage(), k = G.leanK || 0, sq = !Lo.mini && W / H < 1.5, s = Math.max(0.6 * st.w / 1200, sq ? (Lo.sky + 12) / WIDE.h : 0) * br * (1 + 0.12 * k), ex = sq ? Math.max((reelX(COLS) + W) / 2 + 6, reelX(COLS) + 150 * s) : st.x + st.w * 0.81, ey = Lo.mini ? nodY() + Lo.sky * 0.4 : WIDE.ey * s - 5 - nodY() * 0.3; return { s, ox: ex - WIDE.ex * s, oy: ey - WIDE.ey * s }; }
  if (Lo.land) { const sH = Lo.sky, k = G.leanK || 0, s = Math.max(0.56 * W / 1024, sH * 0.67 / (WIDE.h - WIDE.ey)) * br * (1 + 0.3 * k) * (1 - 0.15 * (G.bsh || 0)), ex = (0.7 + 0.13 * (G.bsh || 0)) * W, ey = nodY() + sH * (0.39 + 0.06 * k) + (k > 0.9 ? Math.sin(GOD.t * 55) * 2 : 0); return { s, ox: ex - WIDE.ex * s, oy: ey - WIDE.ey * s }; }
  const nm = wideNormal(), tk = LoT ? G.tk || 0 : 0; if (tk <= 0) return nm; const T = LoT.T, z = Math.min(1.5, Math.max(1, T.y0 / 78)), s2 = W * 0.62 / 820 * z * br * (1 + 0.1 * (G.leanK || 0)), t2 = { s: s2, ox: W / 2 - WIDE.ex * s2, oy: T.y0 - 13 * z + nodY() * 0.6 - WIDE.ey * s2 }, mx = (a, b) => a + (b - a) * tk; return { s: mx(nm.s, t2.s), ox: mx(nm.ox, t2.ox), oy: mx(nm.oy, t2.oy) };
}
function wideNormal() {
  const br = 1 + 0.008 * Math.sin(GOD.t * 0.9), P = godPlace(), kk = G.leanK || 0, s = Math.max(275 * P.ks / WIDE.ed, W / WIDE.w * 1.02) * (1 + 0.25 * kk) * (1 + 0.24 * closeK()), ey0 = P.oy + 425 * P.ks + kk * 18 - (G.bsh || 0) * (H < 760 ? 24 : 27) + nodY() + closeK() * 24; return { s: s * br, ox: W / 2 - WIDE.ex * s * br, oy: ey0 - WIDE.ey * s * br };
}
function frontGod() {    
  const g0 = G.wideGod; if (!Lo.land || !g0) return g0; if (G.wideGodL) return G.wideGodL;
  const c = document.createElement('canvas'); c.width = g0.width; c.height = g0.height; const g = c.getContext('2d'); g.drawImage(g0, 0, 0);
  const l = g.createLinearGradient(0, 0, 366, 0); l.addColorStop(0, 'rgba(0,0,0,1)'); l.addColorStop(0.25, 'rgba(0,0,0,0.9)'); l.addColorStop(1, 'rgba(0,0,0,0)'); g.globalCompositeOperation = 'destination-out'; g.fillStyle = l; g.fillRect(0, 0, 366, c.height);
  return (G.wideGodL = c);
}
function wideGodLayer() {
  if (G.wideGod) return G.wideGod; const im = img.god_wide, mk = img.god_wide_mask; if (!im || !mk) return null;
  const m = document.createElement('canvas'); m.width = mk.width; m.height = mk.height; const mg = m.getContext('2d', { willReadFrequently: true }); mg.drawImage(mk, 0, 0); const d = mg.getImageData(0, 0, m.width, m.height); for (let i = 0; i < d.data.length; i += 4) { d.data[i + 3] = d.data[i]; } mg.putImageData(d, 0, 0);
  const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0); g.globalCompositeOperation = 'destination-in'; g.drawImage(m, 0, 0, c.width, c.height); return (G.wideGod = c);
}
const FB = { x: 380, y: 22, w: 924, h: 848 };    
const FACEMAP = { closed: 'shut', angry: 'grit', amused: 'grin', roar: 'roar', impressed: 'impressed', brow: 'brow', laugh: 'laugh' };
const JAW = { roar: { cut: 548, amp: 9 }, laugh: { cut: 508, amp: 18 } };    
const fcv = [0, 1].map(() => document.createElement('canvas')); fcv.forEach((c) => { c.width = FB.w; c.height = FB.h; });
 
const MOUTH = { kind: null, p: 0, jl: 0, j: 0, b: 0, vb: 0, t: 0, held: 0, ph: 0, out: 0, last: 0, gl: null, bad: false }, MJ = { roar: { y: [522, 632, 715, 938], D: 96, mid: 590, shut: 0 }, laugh: { y: [500, 598, 660, 900], D: 84, mid: 560, shut: 0.12 }, grin: { y: [500, 598, 660, 900], D: 0.001, mid: 540, shut: 0 } }, BEATS = [[0.27, 0.74], [0.29, 0.68], [0.33, 0.6], [0.39, 0.5], [0.47, 0.38], [0.45, 0.1]];
const MVS = 'attribute vec2 a; varying vec2 v; void main() { v = a * vec2(0.5, -0.5) + 0.5; gl_Position = vec4(a, 0.0, 1.0); }', MFS = `precision highp float; varying vec2 v; uniform sampler2D A0, A1, B, F, K; uniform vec4 Y; uniform float p, j, b, o, t, D, mid, slit, fw, gold, ch;
float ss(float a, float c, float x) { return smoothstep(a, c, x); }
float nz(float s) { return 0.5 * sin(t * 41.0 + s) + 0.3 * sin(t * 67.0 + 2.1 * s) + 0.35 * sin(t * 23.0 + 0.7 * s); }
vec2 uv(vec2 q) { return clamp((q - vec2(380.0, 22.0)) / vec2(924.0, 848.0), 0.001, 0.999); }
float fld(float x, float y) { float s = 1.0 - ss(95.0, 330.0, abs(x - 842.0)), i = clamp((y - Y.x) / (Y.y - Y.x), 0.0, 1.0), c = 1.0 - ss(Y.z, Y.w, y) * 0.75; return D * ((1.0 - j) * c + (j - b) * ss(Y.z - 30.0, Y.z + 150.0, y) * (1.0 - ss(Y.w - 60.0, Y.w, y) * 0.6)) * i * s; }
vec4 open(vec2 q) { float lo = q.y - 30.0, hi = q.y + D * 1.35; for (int n = 0; n < 11; n++) { float c = 0.5 * (lo + hi); if (c - fld(q.x, c) < q.y) lo = c; else hi = c; } float dx = q.x - 842.0, dy = q.y - 455.0, e = q.y - 590.0;
  return texture2D(B, uv(vec2(q.x - 0.045 * j * exp(-e * e / 12100.0) * dx * exp(-dx * dx / 36100.0), 0.5 * (lo + hi) + 7.0 * j * exp(-dy * dy / 2116.0) * exp(-dx * dx / 67600.0)))); }
void main() { vec2 q = vec2(380.0, 22.0) + v * vec2(924.0, 848.0); float ax = abs(q.x - 842.0), sg = sign(q.x - 842.0), far = ax / 330.0;
  float L = clamp((q.y - 700.0) / 160.0, 0.0, 1.0) * exp(-far * far * far * far) + exp(-(q.y - 640.0) * (q.y - 640.0) / 14400.0) * clamp((ax - 190.0) / 170.0, 0.0, 1.0) + 0.6 * clamp((ax - 360.0) / 200.0, 0.0, 1.0); L = clamp(L, 0.0, 1.0) * clamp(min(min(v.x, 1.0 - v.x) * 924.0, (1.0 - v.y) * 848.0) / 60.0, 0.0, 1.0);
  float ck = 3.2 * nz(2.4) * exp(-(q.y - 560.0) * (q.y - 560.0) / 6400.0) * sg * exp(-(ax - 210.0) * (ax - 210.0) / 3600.0);
  q -= o * vec2(L * (8.5 * sin(q.y * 0.021 - t * 15.0 + sg * 0.8) + 4.0 * sin(q.y * 0.043 - t * 24.0 + 2.0)) + ck, L * 6.0 * sin(ax * 0.016 - t * 14.0));
  q.y += ch * 13.0 * exp(-(q.y - 405.0) * (q.y - 405.0) / 2600.0) * exp(-(ax - 165.0) * (ax - 165.0) / 7200.0);   /* the cheeks push up under the eyes */
  vec4 c; if (p > 0.995) c = open(q); else { vec2 f = vec2(0.0), g = vec2(0.0); if (fw > 0.5) { vec2 u = uv(q); f = (texture2D(F, vec2(u.x, u.y * 0.4976)).rg * 255.0 - 128.0) * 0.5; g = (texture2D(F, vec2(u.x, 0.5012 + u.y * 0.4976)).rg * 255.0 - 128.0) * 0.5; }
    vec2 qa = uv(q - p * f * fw); vec4 a = mix(texture2D(A0, qa), texture2D(A1, qa), ss(0.0, 0.5, p)), d = open(q - (1.0 - p) * g * fw);
    float h = 34.0 * ss(0.18, 0.72, p), hw = 60.0 + 62.0 * ss(0.18, 0.6, p), z = ax / hw, w = (q.y - 524.0 - 0.1 * ax) / max(h, 0.5), m = slit * (h > 0.6 ? clamp((1.0 - z * z * z * z - w * w) * max(h, 1.0) / 5.0, 0.0, 1.0) : 0.0);
    float R = -60.0 + 1150.0 * pow(clamp((p - 0.5) / 0.48, 0.0, 1.0), 1.35), k = ss(0.0, 1.0, (R - length(vec2(ax * 0.95, q.y - mid))) / 62.0), e = clamp(1.0 - abs(m - 0.5) * 2.0, 0.0, 1.0); c = mix(mix(a, d, m) * (1.0 - 0.45 * e * (1.0 - k)), d, k); }
  if (gold > 0.01) { float l = dot(c.rgb, vec3(0.3, 0.59, 0.11)), y = 1.0 - (22.0 + v.y * 848.0) / 941.0; vec3 g0 = vec3(1.0, 0.784, 0.118), g1 = vec3(1.0, 0.643, 0.047), g2 = vec3(1.0, 0.541, 0.078), gc = y < 0.45 ? mix(g0, g1, y / 0.45) : mix(g1, g2, (y - 0.45) / 0.55); float yy = y / 0.95, al = yy < 0.4 ? mix(1.0, 0.85, yy / 0.4) : yy < 0.62 ? mix(0.85, 0.42, (yy - 0.4) / 0.22) : mix(0.42, 0.7, clamp((yy - 0.62) / 0.38, 0.0, 1.0)); c.rgb = mix(c.rgb, min(vec3(1.0), min(1.0, l / 0.71) * gc + vec3(0.11, 0.04, 0.18)), gold * al); }
  float al = texture2D(K, v).a * texture2D(B, v).a; gl_FragColor = vec4(clamp(c.rgb, 0.0, 1.0) * al, al); }`;
function mouthInit() { const M = MOUTH; if (M.gl || M.bad) return !!M.gl; if (!G.wideGod || !['mo_rest', 'mo_grin', 'mo_roar', 'mo_laugh', 'mo_smile', 'mo_smileg', 'gf_roar', 'gf_laugh', 'gf_grin', 'gf_grit'].every((k) => img[k])) return false;
  try { const c = newC(FB.w, FB.h), gl = c.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false }); if (!gl) throw 0; const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; }, pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, MVS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, MFS)); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error('link'); gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const at = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
    const tx = {}, tex = (n, im) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); tx[n] = t; }, cut = (im) => { const q = newC(FB.w, FB.h); q.getContext('2d').drawImage(im, FB.x, FB.y, FB.w, FB.h, 0, 0, FB.w, FB.h); return q; };
    tex('rest', cut(img.god_wide)); tex('mask', cut(G.wideGod)); for (const [n, k] of [['restT', 'mo_rest'], ['grinT', 'mo_grin'], ['roarF', 'mo_roar'], ['laughF', 'mo_laugh'], ['smile', 'mo_smile'], ['smileg', 'mo_smileg'], ['roar', 'gf_roar'], ['laugh', 'gf_laugh']]) tex(n, img[k]); for (const n of ['grin', 'grit']) { const q = cut(img.god_wide); q.getContext('2d').drawImage(img['gf_' + n], 0, 0, FB.w, FB.h); tex(n, q); }    
    const U = {}; for (const u of ['A0', 'A1', 'B', 'F', 'K', 'Y', 'p', 'j', 'b', 'o', 't', 'D', 'mid', 'slit', 'fw', 'gold', 'ch']) U[u] = gl.getUniformLocation(pr, u); ['A0', 'A1', 'B', 'F', 'K'].forEach((u, i) => gl.uniform1i(U[u], i)); gl.viewport(0, 0, FB.w, FB.h); c.addEventListener('webglcontextlost', (e) => { e.preventDefault(); M.gl = null; M.bad = true; M.kind = null; G.faceRaw = G.faceMasked = null; G.fcK = null; }); Object.assign(M, { c, gl, tx, U }); return true;
  } catch (e) { console.warn('mouth: still pictures', e && e.message); M.bad = true; return false; } }
function mouthDraw(gold) { if (!MOUTH.gl || !MJ[MOUTH.kind]) { MOUTH.kind = null; return false; } const M = MOUTH, { gl, tx, U } = M, J = MJ[M.kind], A = M.a; [A === 'grin' ? tx.grin : A === 'grit' ? tx.grit : tx.rest, A === 'grin' ? tx.grinT : A === 'grit' ? tx.grit : M.kind === 'grin' ? tx.rest : tx.restT, tx[M.kind], M.kind === 'grin' ? (A === 'grit' ? tx.smileg : tx.smile) : tx[M.kind + 'F'], tx.mask].forEach((t, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); });
  gl.uniform4f(U.Y, ...J.y); for (const [u, x] of [['p', M.p], ['j', M.j], ['b', M.b], ['o', M.out], ['t', M.t % 600], ['D', J.D], ['mid', J.mid], ['slit', A === 'rest' ? 1 : 0], ['fw', A === 'grit' && M.kind !== 'grin' ? 0 : 1], ['gold', gold], ['ch', M.kind === 'laugh' ? sm01(M.jl) * (0.35 + 0.65 * (M.bt || 0)) : 0]]) gl.uniform1f(U[u], x); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLES, 0, 3); return true; }
const sm01 = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }, nz1 = (t, s) => 0.5 * Math.sin(t * 41 + s) + 0.3 * Math.sin(t * 67 + 2.1 * s) + 0.35 * Math.sin(t * 23 + 0.7 * s);
function mouthTick(want, a) {    
  const M = MOUTH, dt = Math.min(0.1, Math.max(0, G.t - M.last)); M.last = G.t; if (!M.kind) { if (!want || !mouthInit()) return null; Object.assign(M, { kind: want, p: 0, jl: 0, b: MJ[want].shut, vb: 0, held: 0, ph: 0, out: 0, a }); } if (M.p < 0.02 && want) M.a = a; if (!want && M.jl > 0) M.a = a;
  if (M.kind === 'grin') { M.j = M.b = M.out = 0; G.faceBob = 0; M.p += M.dir * dt / 0.24; if (M.p >= 1 || M.p <= 0) { M.kind = null; return null; } return 'grin'; }
  const fast = G.big ? 0.6 : G.bonus ? 1 : 0, J = MJ[M.kind], go = want === M.kind; M.t += dt; if (go) { M.p = Math.min(1, M.p + dt / (M.a === 'grit' ? 0.12 : fast ? 0.18 : 0.27)); if (M.p > 0.86) M.jl = Math.min(1, M.jl + dt / (fast ? 0.22 : 0.28)); if (M.jl >= 1) M.held += dt; } else { M.held = 0; M.jl = Math.max(0, M.jl - dt / (G.big ? 0.32 : fast ? 0.34 : 0.46)); if (M.jl <= 0) { M.p -= dt / (M.a === 'grit' ? 0.12 : G.big ? 0.2 : 0.32); if (M.p <= 0) { M.kind = null; return null; } } }
  const e = sm01(M.jl); let j; if (M.kind === 'laugh') { M.ph += dt; let q = M.ph % 2.2, k = 0; while (k < 5 && q > BEATS[k][0]) q -= BEATS[k++][0]; const v = q / BEATS[k][0], am = BEATS[k][1]; M.bt = v < 0.34 ? 1 - sm01(v / 0.34) : v < 0.46 ? 0 : sm01((v - 0.46) / 0.4); M.am = am; j = J.shut + (1.03 - J.shut) * e * (1 - am * (1 - M.bt));   } else j = 0.1 * sm01((M.p - 0.66) / 0.34) * (go || M.jl > 0 ? 1 : 0) + 0.9 * e + (go ? 0.055 * Math.sin(Math.min(1, M.held / 0.18) * Math.PI) + 0.034 * Math.min(1, M.held * 8) * (nz1(M.t, 1) - 0.6) : 0);
  M.j = j; for (let q = dt; q > 1e-5; q -= 0.012) { const h = Math.min(q, 0.012); M.vb += (150 * (j - M.b) - 15 * M.vb) * h; M.b += M.vb * h; } M.out = e * (M.kind === 'laugh' ? 0.55 : 1); G.faceBob = M.kind === 'laugh' ? e * (20 * (1 - M.bt) * (M.am || 0) - 5) : e * (3 + 1.6 * nz1(M.t, 0.3)); return M.kind; }
function faceTick() {    
  const f = GOD.blinkClosed > GOD.t ? 'closed' : godPick(); if (f !== GOD.face) godFace(f);
  if (GOD.face === 'open' && GOD.t > GOD.nextBlink2 && !(GOD.hold && GOD.t < GOD.hold.until)) { GOD.blinkClosed = GOD.t + (GOD.slow ? 0.45 : 0.12); GOD.nextBlink2 = GOD.t + 2.5 + Math.random() * 3; GOD.slow = false; }
  const F = G.fcs = G.fcs || { cur: null, tgt: null, q: [], until: 0, idleAt: G.t + 5 + Math.random() * 3, idleEnd: 0 };
  let want = GOD.face === 'open' ? null : FACEMAP[GOD.face] || null;
  if (G.struckT && G.t - G.struckT < 1.2 && !G.bonus) { const a = G.t - G.struckT; want = G.begin === 1 ? (a < 0.95 ? 'shut' : 'grit') : G.begin === 2 ? (a < 0.85 ? 'ahh' : 'grit') : 'roar'; }    
  if (G.big) { const ba = (G.t - G.big.t0) * (G.big.sp || 1); if (F.big !== G.big) { F.big = G.big; MOUTH.kind = null; F.cur = F.tgt = 'shut'; F.q = []; F.until = 0; } want = G.big.name !== 'MAX WIN' && ba < BREATH - 0.42 ? 'shut' : G.big.name === 'MAX WIN' ? (ba < BREATH + 0.75 ? 'roar' : 'laugh') : ba < BREATH + 0.8 ? 'roar' : ba < BREATH + 1.6 ? 'grin' : 'laugh'; }
  if (!G.big && G.bonus && G.arm && G.t - G.arm.t0 < 1.2 && G.t - G.arm.t0 > 0.05) want = 'roar'; else if (G.bonus && want === null) want = 'grit';
  if ((G.leanK || 0) > 0.25 && !(G.big && G.big.name !== 'MAX WIN')) want = 'laugh'; else if (G.lossAt && G.t - G.lossAt > 0.9 && G.t - G.lossAt < 3) want = 'impressed'; else if (!want && G.pickFx && G.t - G.pickFx.t0 < 0.9) want = 'grit';
  const AF = actFace(); if (AF) { if (F.cur !== AF || F.q.length) { F.q = []; F.cur = AF; } F.tgt = AF; F.until = 0; } else {
  if (!want) { if (G.t > F.idleAt && F.cur === null) { F.idleEnd = G.t + 0.6; F.idleAt = G.t + 5 + Math.random() * 3; } if (G.t < F.idleEnd) want = 'brow'; }
  if (want !== F.tgt) {
    const path = [], from = MOUTH.kind && F.cur === MOUTH.kind ? (MOUTH.kind === 'grin' && MOUTH.dir < 0 ? null : MOUTH.kind) : F.tgt;    
    const live = mouthInit(), OPENS = ['roar', 'laugh', 'grin']; if (live && (OPENS.includes(from) || OPENS.includes(want))) {    
      const merry = want === 'laugh' || want === 'grin'; let at = from; if (from === 'roar') { F.a = !merry && (want === 'grit' || G.bonus && want) ? 'grit' : 'rest'; at = F.a === 'grit' ? 'grit' : null; } else if (from === 'laugh') { F.a = 'grin'; at = 'grin'; }
      if (at === 'grin' && !merry) { path.push(['unsmile', 9]); at = null; }
      if (merry) { if (at !== 'grin') { if (at && at !== 'grit' && at !== 'shut') path.push(['shut', 0.07]); path.push([at === 'grit' ? 'smileg' : 'smile', 9]); } if (want === 'laugh') { path.push(['grin', 0.03]); F.a2 = 'grin'; } }
      else if (want === 'roar') { if (at && at !== 'grit' && at !== 'shut') path.push(['shut', 0.07]); F.a2 = at === 'grit' ? 'grit' : 'rest'; } else if (want && want !== 'shut' && at !== want) path.push(['shut', 0.07]); }
    else if (from === 'roar') { path.push(['tw_roar_grit_1', 0.05], ['tw_roar_grit_2', 0.05], ['grit', 0.1]); if (want !== 'grit' && want !== 'shut') path.push(['shut', 0.07]); }
    else if (want === 'roar') { if (from !== 'grit') { if (from !== 'shut') path.push(['shut', 0.07]); path.push(['grit', 0.09]); } path.push(['tw_roar_grit_2', 0.04], ['tw_roar_grit_1', 0.04]); }
    else if (from !== 'shut' && want !== 'shut') path.push(['shut', 0.07]);
    path.push([want, 1e9]); if (MOUTH.kind && want === MOUTH.kind && F.cur === want) { F.q = []; F.tgt = want; } else { F.q = path; F.tgt = want; F.until = Math.min(F.until, G.t); }
  }
  if (MOUTH.kind) mouthTick(F.cur === MOUTH.kind && F.tgt === MOUTH.kind ? MOUTH.kind : null, F.a);    
  if (F.q.length && G.t >= F.until && !MOUTH.kind) { const [fc, d] = F.q.shift(); F.cur = fc; F.until = G.t + d; if (/smile/.test(fc)) { F.cur = 'grin'; F.until = G.t; if (MOUTH.gl) Object.assign(MOUTH, { kind: 'grin', a: fc === 'smileg' ? 'grit' : 'rest', dir: fc === 'unsmile' ? -1 : 1, p: fc === 'unsmile' ? 0.99 : 0.01, jl: 0, j: 0, b: 0, last: G.t }); } if ((fc === 'roar' || fc === 'laugh') && mouthInit()) { F.a = F.a2 || F.a || 'rest'; F.a2 = null; mouthTick(fc, F.a); } if (fc === 'roar') { godKick(0.8); G.roarT = G.t; } } }
  if (AF) MOUTH.kind = null; if (MOUTH.kind && mouthDraw(0)) { G.fcK = null; G.faceRaw = G.faceMasked = MOUTH.c; return MOUTH.kind; }
  let key = F.cur; if (!key) { G.faceRaw = G.faceMasked = null; return key; }
  G.faceBob = 0;
  if (WHOLE[key]) { G.faceRaw = G.faceMasked = null; return key; }
  if (!img['gf_' + key]) { G.faceRaw = G.faceMasked = null; return F.cur; }
  const im = img['gf_' + key], fk = key + !!G.wideGod; if (G.fcK === fk) { G.faceRaw = fcv[0]; G.faceMasked = fcv[1]; return key; } G.fcK = fk; const c = fcv[0].getContext('2d');   
  c.clearRect(0, 0, FB.w, FB.h); c.drawImage(im, 0, 0);
  const c2 = fcv[1].getContext('2d'); c2.globalCompositeOperation = 'source-over'; c2.clearRect(0, 0, FB.w, FB.h); c2.drawImage(fcv[0], 0, 0);
  if (G.wideGod) { c2.globalCompositeOperation = 'destination-in'; c2.drawImage(G.wideGod, FB.x, FB.y, FB.w, FB.h, 0, 0, FB.w, FB.h); c2.globalCompositeOperation = 'source-over'; }
  G.faceRaw = fcv[0]; G.faceMasked = fcv[1]; return key;
}
function litGod() { if (!Lo.land) return img.god_wide; if (G.litC) return G.litC; const im = img.god_wide, c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0); const l = g.createLinearGradient(0, 0, 420, 0); l.addColorStop(0, 'rgba(0,0,0,1)'); l.addColorStop(1, 'rgba(0,0,0,0)'); g.globalCompositeOperation = 'destination-out'; g.fillStyle = l; g.fillRect(0, 0, 420, im.height); return (G.litC = c); }
const WHOLE = { mop: 1, mid: 1, choo: 1, hic: 1, wet: 1, halfwet: 1, wetup: 1, yawn: 1, curl: 1, fizz: 1, sheepish: 1 };
for (const n of [1, 2]) { const im = img['god_tw_roar_grit_' + n]; if (im) { const c = document.createElement('canvas'); c.width = FB.w; c.height = FB.h; c.getContext('2d').drawImage(im, FB.x * im.width / WIDE.w, FB.y * im.height / WIDE.h, FB.w * im.width / WIDE.w, FB.h * im.height / WIDE.h, 0, 0, FB.w, FB.h); img['gf_tw_roar_grit_' + n] = c; } }   
for (const p of TW_LIST) if (p !== 'roar_grit') WHOLE['tw_' + p + '_1'] = WHOLE['tw_' + p + '_2'] = 1;   
function wholePic(f) {    
  const im = img['god_' + f]; if (!im || !f.startsWith('tw_')) return im; const c = G.twC = G.twC || document.createElement('canvas'); if (c.width !== WIDE.w) { c.width = WIDE.w; c.height = WIDE.h; } if (G.twK !== f) { G.twK = f; c.getContext('2d').drawImage(im, 0, 0, WIDE.w, WIDE.h); } return c;
}
function mopFront() {    
  const f = actFace(), key = f + !!Lo.land; if (G.mopC && G.mopK === key) return G.mopC; const im = wholePic(f), c = G.mopC = G.mopC || document.createElement('canvas'); if (c.width !== im.width) { c.width = im.width; c.height = im.height; } const g = c.getContext('2d'); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0); G.mopK = key;
  if (Lo.land) { g.globalCompositeOperation = 'destination-out'; const l = g.createLinearGradient(0, 0, 366, 0); l.addColorStop(0, 'rgba(0,0,0,1)'); l.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = l; g.fillRect(0, 0, 366, c.height); } return c;
}
function wideDraw(im, extra) {
  if (G.act) { const [dx, dy, , k] = actMove(), q = widePlace(), cx = q.ox + 842 * q.s, cy = q.oy + 520 * q.s; ctx.save(); ctx.translate(cx + dx * q.s, cy + dy * q.s); ctx.scale(k, k); ctx.translate(-cx, -cy); }
  if (G.act && im === img.god_wide) { const q = widePlace(), dy = actMove()[1]; if (dy > 0) ctx.drawImage(im, 0, 0, im.width, 5, q.ox, q.oy - (dy + 14) * q.s, im.width * q.s, (dy + 16) * q.s); }
  try { const wf = G.act && im.width >= 1000 ? actFace() : null; if (wf && WHOLE[wf] && img['god_' + wf]) wideDraw0(im === img.god_wide ? wholePic(wf) : mopFront(), extra); else wideDraw0(im, extra); } finally { if (G.act) ctx.restore(); }
}
function goldTone(h, cw, ch, fc) {
      h.globalCompositeOperation = 'saturation'; h.fillStyle = '#808080'; h.fillRect(0, 0, cw, ch); h.globalCompositeOperation = 'color-dodge'; h.fillStyle = '#4a4a4a'; h.fillRect(0, 0, cw, ch);
      h.globalCompositeOperation = 'multiply'; const l = h.createLinearGradient(0, ch, 0, 0); l.addColorStop(0, '#ffc81e'); l.addColorStop(0.45, '#ffa40c'); l.addColorStop(1, '#ff8a14'); h.fillStyle = l; h.fillRect(0, 0, cw, ch); h.globalCompositeOperation = 'lighter'; h.fillStyle = '#1c0a2e'; h.fillRect(0, 0, cw, ch);
      h.globalCompositeOperation = 'destination-in'; h.drawImage(fc, 0, 0, cw, ch); const m = h.createLinearGradient(0, ch * 0.95, 0, 0); m.addColorStop(0, 'rgba(0,0,0,1)'); m.addColorStop(0.4, 'rgba(0,0,0,0.85)'); m.addColorStop(0.62, 'rgba(0,0,0,0.42)'); m.addColorStop(1, 'rgba(0,0,0,0.7)'); h.fillStyle = m; h.fillRect(0, 0, cw, ch);
}
function goldFace(k) {    
  const M = G.goldB = G.goldB || {}, id = k + !!Lo.land; if (M[id]) return M[id]; const g0 = frontGod(), im = img['gf_' + k]; if (!g0 || !im) return null; const f = document.createElement('canvas'); f.width = g0.width; f.height = g0.height; const g = f.getContext('2d'), t = document.createElement('canvas'); t.width = FB.w; t.height = FB.h; const tg = t.getContext('2d'); tg.drawImage(im, 0, 0); tg.globalCompositeOperation = 'destination-in'; tg.drawImage(G.wideGod, FB.x, FB.y, FB.w, FB.h, 0, 0, FB.w, FB.h); g.drawImage(g0, 0, 0); g.drawImage(t, FB.x, FB.y);
  const c = document.createElement('canvas'); c.width = 836; c.height = Math.round(836 * f.height / f.width); const h = c.getContext('2d'); h.fillStyle = '#000'; h.fillRect(0, 0, c.width, c.height); h.drawImage(f, 0, 0, c.width, c.height); goldTone(h, c.width, c.height, f); return (M[id] = c); }
const GOLDF = ['grit', 'roar', 'shut', 'grin', 'laugh'];
function warmUp() {    
  if (!REST.pics) return;
  if (!Lo.portrait || !G.wideGod || G.busy) return; const key = W + 'x' + H; if (G.warmK === key && !(G.warmN > 0) && G.t - (G.warmT || 0) < 0.06) return; if (G.warmK !== key) { G.warmK = key; const need = ([k]) => /^(an_|brk_|pt_|bolt\d|t_bolt|chunks|coins|lyre_|board_sky|gf_|cloud_lilac)/.test(k), all = Object.entries(img).filter(([, m]) => m && m.decode && m.naturalWidth), show = ([, m]) => () => m.decode().then(() => { g.drawImage(m, 0, 0); }).catch(() => {}),     sc = G.warmC = document.createElement('canvas'); sc.width = sc.height = 1024; const g = sc.getContext('2d');
    const pcs = (Ls) => Ls.flatMap((L) => ['sh', 'dim', 'cold'].flatMap((k) => [[0, 1, 2], [3, 4], [5, 6]].map((vs) => () => vs.forEach((v) => piece(img['s' + v], v, k, L)))));
    const first = [() => mouthInit(), () => { G.frontC = G.frontC || newC(G.wideGod.width, G.wideGod.height); }, () => rainSheet('far'), () => rainSheet('near')].concat(pcs([LoN]), [2, 3.5].map((w) => () => reelFrame(0, 0, 1, 0, w)), [3, 4, 5].map((k) => () => { if (G.lay) barBtn(k, G.lay.strike.d, false); }), [0, 2, 4].map((v) => () => partsOf(v)), [() => softCloud(), () => paleCloud(), () => goldSpot()], all.filter(need).map(show));
    G.warm = first.concat(GOLDF.map((k) => () => { if (!(G.goldB || {})[k + !!Lo.land]) goldFace(k); }), pcs([LoT].filter(Boolean)), [() => cloudBank(), () => maxPic('dark'), () => maxPic('lit'), () => maxPic('strain')], [0, 1, 2, 3, 4, 5].map((q) => () => maxPic('dark') && columnLight(q)), all.filter((e) => !need(e)).map(show)); G.warmN = first.length; G.warmRun = { open: first.length }; }
  const t0 = performance.now(), run = G.warmRun; do { const f = G.warm.shift(); if (!f) return; const must = G.warmN > 0; if (must) G.warmN--; G.warmT = G.t; G.warming = true; let p = null; try { p = f(); } catch (e) {   } G.warming = false; if (must) Promise.resolve(p).then(() => { if (--run.open === 0 && run === G.warmRun && REST.go) REST.go(); }); } while (G.warmN > 0 && performance.now() - t0 < 10); }
function sgK() { const a = G.t - (G.sgT == null ? -9 : G.sgT); return a < 0 || a > 0.75 ? 0 : (a < 0.13 ? 1 : Math.exp(-(a - 0.13) * 6.5)) * (G.sgP || 0.85); }
function goldSpot() { if (G.goldS) return G.goldS; const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), q = g.createRadialGradient(128, 128, 0, 128, 128, 128); q.addColorStop(0, 'rgba(255,190,70,1)'); q.addColorStop(0.4, 'rgba(255,140,40,0.5)'); q.addColorStop(1, 'rgba(200,80,30,0)'); g.fillStyle = q; g.fillRect(0, 0, 256, 256); return (G.goldS = c); }
function belowSky() { const k = W + 'x' + H + 'x' + DPR; if (G.belowK === k) return G.belowC; G.belowK = k; const h = Math.max(240, H * 0.8), c = G.belowC = newC(W * DPR, h * DPR), g = c.getContext('2d'); g.scale(DPR, DPR); g.translate(0, 56);
  const gr = g.createLinearGradient(0, -1, 0, 170); gr.addColorStop(0, '#2b1a77'); gr.addColorStop(1, '#1a1050'); g.fillStyle = gr; g.fillRect(0, -1, W, 171); g.fillStyle = '#1a1050'; g.fillRect(0, 169, W, h); const st = img.sky_tall; if (st) { const z = W / st.width, hs = st.height * z; g.drawImage(st, 0, -hs * 0.032, W, hs); }
  const fg = g.createLinearGradient(0, -56, 0, 14); fg.addColorStop(0, 'rgba(43,26,119,0)'); fg.addColorStop(0.8, 'rgba(43,26,119,0.95)'); fg.addColorStop(1, 'rgba(43,26,119,0.6)'); g.fillStyle = fg; g.fillRect(0, -56, W, 70); return c; }
function wideDraw0(im, extra) {
  if (HOOKS.__lightPass) { const q = widePlace(), SS = G.storm || 0; ctx.save(); ctx.translate(W / 2, H * 0.3); ctx.rotate(SS * SS * 0.05 * Math.sin(GOD.t * 0.5)); ctx.scale(1 + SS * 0.1, 1 + SS * 0.1); ctx.translate(-W / 2, -H * 0.3); ctx.drawImage(litGod(), q.ox, q.oy, im.width * q.s, im.height * q.s); ctx.restore(); return; }
  const q = widePlace(), SS = G.storm || 0; ctx.save(); ctx.translate(W / 2, H * 0.3); ctx.rotate(SS * SS * 0.05 * Math.sin(GOD.t * 0.5)); ctx.scale(1 + SS * 0.1, 1 + SS * 0.1); ctx.translate(-W / 2, -H * 0.3); if (extra) extra();
  const sk = G.bigDraw ? G.suck || 0 : 0, lg = G.bigDraw ? G.laughK || 0 : 0, fx = (x) => { const d = x - 842, r = Math.max(0, Math.abs(d) - 200) / 500; const e = Math.max(0, Math.min(1, Math.min(x, 1672 - x) / 330)); return x - Math.sign(d) * sk * 62 * Math.min(1.5, r * (1.4 - 0.4 * Math.min(1, r))) * e * e * (3 - 2 * e); }, hy = (xm, r) => lg * 15 * r * Math.sin(G.t * 17 - r * 2.2);    
  const hh = im.height * q.s, A = SS > 0.02 ? 11 * SS : 0, still = !A && !sk && !lg;    
  const lo = Math.max(0, Math.floor((-30 - q.ox) / q.s)), hi = Math.min(WIDE.w, Math.ceil((W + 30 - q.ox) / q.s)), mid = sk ? 200 : 330, cs = 12;    
  const cuts = (a, b, put) => { a = Math.max(a, lo - lo % cs); b = Math.min(b, hi); if (still) { if (b > a) put(a, b, 0, a, b); return; } for (let x = a; x < b;) { let e = Math.min(b, x + cs - (x % cs)); const quiet = x >= 842 - mid && x < 842 + mid; if (quiet) e = Math.min(b, 842 + mid - (842 + mid) % cs); if (e <= x) e = Math.min(b, x + cs); const xm = (x + e) / 2, r = Math.min(1, Math.max(0, (Math.abs(xm - 842) - 330) / 370)), dy = quiet ? 0 : A * r * Math.sin(CK.hair + xm * 0.005 + Math.sin(GOD.t * 0.6 + xm * 0.003) * 1.5) + hy(xm, r); put(x, e, dy, sk && !quiet ? fx(x) : x, sk && !quiet ? fx(e) : e); x = e; } };
  const base = im === img.god_wide || im === G.twC || Object.keys(WHOLE).some((k) => im === img['god_' + k]), front = !base && im.width >= 1000;
  const show = (src, ox, oy, w, h) => cuts(ox, ox + w, (a, b, dy, da, db) => ctx.drawImage(src, a - ox, 0, b - a, h, q.ox + da * q.s, q.oy + (oy + dy) * q.s, (db - da) * q.s + (still ? 0 : 0.6), h * q.s));
  if (front) {    
    const gk = G.bigDraw ? G.goldK || 0 : 0, sg = G.bigDraw ? 0 : sgK(), gf = gk > 0.02 ? goldFace(G.faceKey) : sg > 0.03 && G.goldB ? G.goldB[G.faceKey + !!Lo.land] : null, ga = gk > 0.02 ? Math.min(1, gk) : Math.min(1, sg * 0.8);
    if (still) { show(im, 0, 0, im.width, im.height); if (G.faceMasked) show(G.faceMasked, FB.x, FB.y + (G.faceBob || 0), FB.w, FB.h); }
    else { const fc = G.frontC = G.frontC || newC(im.width, im.height); if (fc.width !== im.width) { fc.width = im.width; fc.height = im.height; } const g = fc.getContext('2d'), a0 = Math.max(0, lo - 70), a1 = Math.min(im.width, hi + 70); g.clearRect(a0, 0, a1 - a0, fc.height);
      const cols = (src, ox, oy, w, h) => cuts(ox, ox + w, (a, b, dy, da, db) => { const xa = Math.round(da), xb = Math.round(db); g.drawImage(src, a - ox, 0, b - a, h, xa, oy + dy, xb - xa, h); }); cols(im, 0, 0, im.width, im.height); if (G.faceMasked) cols(G.faceMasked, FB.x, FB.y + (G.faceBob || 0), FB.w, FB.h);
      ctx.drawImage(fc, a0, 0, a1 - a0, fc.height, q.ox + a0 * q.s, q.oy, (a1 - a0) * q.s, hh); }
    if (gf) {    
      ctx.save(); ctx.globalAlpha = ga; if (still) ctx.drawImage(gf, q.ox, q.oy, im.width * q.s, hh);
      else { const c2 = G.goldC = G.goldC || newC(836, 836 * im.height / im.width), h = c2.getContext('2d'); h.clearRect(0, 0, c2.width, c2.height); cuts(0, im.width, (a, b, dy, da, db) => { const xa = Math.round(da / 2), xb = Math.round(db / 2); h.drawImage(gf, a / 2, 0, (b - a) / 2, gf.height, xa, dy / 2, xb - xa, gf.height); }); ctx.drawImage(c2, q.ox, q.oy, im.width * q.s, hh); }
      ctx.restore(); if (MOUTH.kind && mouthDraw(ga)) { show(MOUTH.c, FB.x, FB.y + (G.faceBob || 0), FB.w, FB.h); mouthDraw(0); } }
  } else { if (im.width >= 1000) show(im, 0, 0, im.width, im.height); else ctx.drawImage(im, q.ox, q.oy, im.width * q.s, hh); if (im === img.god_wide && G.faceRaw) show(G.faceRaw, FB.x, FB.y + (G.faceBob || 0), FB.w, FB.h); }
  const bot = q.oy + hh;
  if (!Lo.land && bot < H) { const c = belowSky(); ctx.drawImage(c, 0, bot - 56, W, c.height / DPR); if (bot - 56 + c.height / DPR < H) { ctx.fillStyle = '#1a1050'; ctx.fillRect(0, bot - 57 + c.height / DPR, W, H); } }    
  if (Lo.land && q.ox > 0 && base && img.sky_calm) {    
    const Fz = Math.max(150 * q.s, W * 0.2), K = G.skyK; let sc = G.skyC; if (!sc || K.w !== W || K.h !== H || Math.abs(K.ox - q.ox) > 24 || Math.abs(K.hh - hh) > 40) { const D = Math.ceil(q.ox + Fz); sc = G.skyC = newC(D, hh); G.skyK = { w: W, h: H, ox: q.ox, hh }; const c = sc.getContext('2d');
      c.drawImage(img.sky_calm, 0, 0, img.sky_calm.width, img.sky_calm.height, 0, 0, Math.max(D, hh * 16 / 9), sc.height);
      const g = c.createLinearGradient(q.ox, 0, D, 0); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,1)'); c.globalCompositeOperation = 'destination-out'; c.fillStyle = g; c.fillRect(q.ox, 0, D - q.ox, sc.height); }
    const dx = q.ox - G.skyK.ox; ctx.drawImage(sc, 0, 0, 2, sc.height, -26, q.oy, 28 + Math.max(0, dx), hh); ctx.drawImage(sc, dx, q.oy, sc.width, hh);
  }
  ctx.restore();
}
function eyePts() { if (img.god_wide && Lo.portrait) { const q = widePlace(); return WIDE.eyes.map(([x, y]) => [q.ox + x * q.s, q.oy + y * q.s, WIDE.ed * q.s * 0.2]); } if (!img.god_open || !Lo.portrait) return null; const P0 = godPlace(); return eyePts_old(P0); }
function eyePts_old(P) { const dy = GOD.s.jolt * 0.6; return [[385, 425], [660, 420]].map(([x, y]) => [P.ox + x * P.ks, P.oy + y * P.ks + dy, 1024 * P.ks * 0.05]); }
function eyePts_unused() { if (!img.god_open || !Lo.portrait) return null; const P = godPlace(), dy = GOD.s.jolt * 0.6; return [[385, 425], [660, 420]].map(([x, y]) => [P.ox + x * P.ks, P.oy + y * P.ks + dy, 1024 * P.ks * 0.05]); }
function drawEyes() {
  if (Lo.portrait) return; const e = G.eye; if (!(e > 0.01)) return; const pts = eyePts(); if (!pts) return;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (const [x, y, r] of pts) {
    const R = r * (0.5 + 1.2 * e) * 0.8; glowAt(x, y, R, '140,170,255', 0.8 * e); glowAt(x, y, R * 0.45, '255,255,255', e * 1.2);
    ctx.save(); ctx.translate(x, y); ctx.scale(1, 0.32 + 0.3 * e); ctx.beginPath(); ctx.arc(0, 0, r * 0.62, 0, 6.283); ctx.fillStyle = `rgba(255,255,255,${Math.min(1, e * 1.4)})`; ctx.fill(); ctx.restore();
  }
  ctx.restore();
}
async function godStrikes() {
  
  const fast = G.turbo || G.skip; tween(fast ? 120 : 300, (u) => { G.eye = 0.55 * easeOut(u); });
  G.oldStrip = cells.map((c) => (c.a > 0.01 ? c.v : -1)); G.strip = G.oldStrip; G.stripMs = 0; G.stripDur = 480; cells.forEach((c) => { c.a = 0; c.stone = false; });
  { const o = [0, 1, 2].filter((k) => k !== G.begin); G.begin = G.replay || G.begin == null ? 0 : o[Math.floor(Math.random() * o.length)]; if (HOOKS.__begin != null) G.begin = HOOKS.__begin; }
  G.struck = true; G.struckT = G.t; if (G.begin === 2) actSfx('breath', 0.9); sfx('shatter', 0.7); godFace('angry', 60);
}
function reelCloud() {    
  if (G.begin === 2 && G.struckT && G.t - G.struckT < 0.95 && !G.bonus && !G.big) { const a = G.t - G.struckT, im = paleCloud(), q = widePlace(), mx = q.ox + 842 * q.s, my = q.oy + 540 * q.s; if (im) for (let i = 0; i < 6; i++) { const u = (a - 0.05 - i * 0.07) / 0.5; if (u <= 0 || u >= 1) continue; const e = u * u, sd = i % 2 ? 1 : -1, w = q.s * 420 * (1 - 0.75 * e); ctx.save(); ctx.globalAlpha = 0.9 * Math.min(1, u * 5) * Math.min(1, (1 - u) * 4); ctx.drawImage(im, mx + sd * q.s * 760 * (1 - e) - w / 2, my - q.s * (260 - 110 * i) * (1 - e) * 0.6 - w * 0.28, w, w * im.height / im.width); ctx.restore(); } }
  const E = G.eyeFx; if (!E || E.kind !== 0 || G.bonus || G.big) return; const im = softCloud(), age = G.t - E.t0, end = E.c + E.l, k = Math.min(1, age / (E.c * 0.9)), al = age < end + 0.15 ? Math.min(1, k * 1.6) : Math.max(0, 1 - (age - end - 0.15) / 0.45); if (!im || al <= 0) return;
  for (let i = 0; i < 4; i++) { const w = Lo.cell * (2.7 + 0.5 * (i % 2)), dx = (i - 1.5) * Lo.cell * (0.62 + 1.3 * (1 - k)); ctx.save(); ctx.globalAlpha = al; ctx.drawImage(im, E.tx + dx - w / 2, Lo.by - Lo.chipH - Lo.cell * (0.62 + 0.22 * (i % 2)) - w * 0.28, w, w * im.height / im.width); ctx.restore(); }
}
function drawBg() { drawBg0(); reelCloud(); if (Lo.portrait && G.eye > 0.05 && !G.bonus) { ctx.fillStyle = `rgba(3,5,24,${0.16 * G.eye})`; ctx.fillRect(0, 0, W, H); } drawEyes(); drawLife(); }
function drawBoard() {
  const tem = LoT && img.tp_col && (G.tk || 0) > 0, op = tem ? templeOpen() : null, tk = G.tIn && G.tIn.t < TIN.roof ? 0 : 1, mixT = (a, b) => a + (b - a) * tk, { cell } = Lo, bx = tem ? mixT(Lo.bx, op.x + 4) : Lo.bx, by = tem ? mixT(Lo.by, op.y + 4) : Lo.by, bw = tem ? mixT(cell * COLS * (Lo.xw || 1), op.w - 8) : cell * COLS * (Lo.xw || 1), bh = tem ? mixT(cell * ROWS, op.h - 8) : cell * ROWS;
  ctx.fillStyle = G.bonus && Lo.portrait ? '#070b30' : 'rgba(8,12,46,0.8)'; ctx.fillRect(bx - 4, by - 4, bw + 8, bh + 8);
  if (Lo.portrait && img.board_sky) {   
    const sk = img.board_sky, wv = Math.min(5, G.chain || 0), sp = 6 + wv * 7, k = Math.max((bw + 8) / sk.width, (bh + 8) / (sk.height * 0.8)) * 1.12, dw = sk.width * k, dh = sk.height * k, dx = Math.sin(CK.sky) * 10;
    ctx.save(); ctx.beginPath(); ctx.rect(bx - 4, by - 4, bw + 8, bh + 8); ctx.clip(); ctx.drawImage(sk, bx + bw / 2 - dw / 2 + dx, by - 4 - dh * 0.02, dw, dh);
    ctx.drawImage(strip('board', [[0, 'rgba(6,8,34,0)'], [1, 'rgba(6,8,34,0.1)']]), bx - 4, by - 4, bw + 8, bh + 8);
    drawRain(bx - 4, by - 4, bw + 8, bh + 8, 'far', G.storm || 0);
    if ((G.storm || 0) > 0.55 && img.board_sky_lit && G.fl > 0.02) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.min(0.6, 0.55 * G.fl); HOOKS.__lightPass = 1; ctx.drawImage(img.board_sky_lit, bx + bw / 2 - dw / 2 + dx, by - 4 - dh * 0.02, dw, dh); HOOKS.__lightPass = 0; ctx.restore(); }    
    { const dk = G.dk || 0; if (dk > 0.01) { ctx.fillStyle = `rgba(4,5,26,${dk})`; ctx.fillRect(bx - 4, by - 4, bw + 8, bh + 8); } }    
    if (G.lights && G.lights.length && img.board_sky_lit) { if (!G.litB || G.litB.width !== Math.ceil(bw + 8)) G.litB = newC(bw + 8, bh + 8);
      const lc = G.litB, lg = lc.getContext('2d'), L2 = img.board_sky_lit;
      if (!G.cloudMask && img.board_sky && L2.width) { try { const mw = 96, mh = Math.round(96 * L2.height / L2.width), a1 = document.createElement('canvas'), a2 = document.createElement('canvas'); a1.width = a2.width = mw; a1.height = a2.height = mh; const c1 = a1.getContext('2d', { willReadFrequently: true }), c2 = a2.getContext('2d', { willReadFrequently: true }); c1.drawImage(img.board_sky, 0, 0, mw, mh); c2.drawImage(L2, 0, 0, mw, mh); const d1 = c1.getImageData(0, 0, mw, mh), d2 = c2.getImageData(0, 0, mw, mh), v = []; for (let i = 0; i < d1.data.length; i += 4) v.push(Math.max(0, (d2.data[i] + d2.data[i + 1] + d2.data[i + 2]) - (d1.data[i] + d1.data[i + 1] + d1.data[i + 2]))); const sv = v.slice().sort((x, y) => x - y), hi = Math.max(30, sv[Math.floor(sv.length * 0.9)]); for (let i = 0, k = 0; i < d1.data.length; i += 4, k++) { d1.data[i] = d1.data[i + 1] = d1.data[i + 2] = 0; d1.data[i + 3] = Math.round(255 * Math.min(1, 0.25 + 0.75 * v[k] / hi)); } c1.putImageData(d1, 0, 0); G.cloudMask = a1; } catch (e) { G.cloudMask = 1; } }    
      const act = G.lights.filter((l) => G.t - l.t0 < 0.7).sort((p, q) => q.t0 - p.t0).slice(0, 2);    
      for (const l of act) { const a = G.t - l.t0, f = a < 0.08 ? a / 0.08 : Math.max(0, 1 - (a - 0.08) / 0.62); if (f <= 0.01) continue; lg.globalCompositeOperation = 'source-over'; lg.globalAlpha = 1; lg.clearRect(0, 0, lc.width, lc.height); lg.drawImage(L2, lc.width / 2 - dw / 2 + dx, -4 - dh * 0.02 + 4, dw, dh); lg.globalCompositeOperation = 'destination-in'; const gx = l.x - (bx - 4), gy = l.y - (by - 4), r = cell * 1.35, x0 = gx - r, y0 = gy - r; lg.globalAlpha = Math.min(1, f * 1.2); lg.drawImage(glow('0,0,0'), x0, y0, r * 2, r * 2); lg.globalAlpha = 1; if (G.cloudMask && G.cloudMask.width) { lg.globalCompositeOperation = 'destination-in'; lg.drawImage(G.cloudMask, lc.width / 2 - dw / 2 + dx, -4 - dh * 0.02 + 4, dw, dh); } ctx.drawImage(lc, bx - 4, by - 4); } }
    ctx.restore(); }
  if ((!tem || !tk) && img.bar_mid) { const d = Lo.land ? Math.max(5, cell * 0.12) : Lo.portrait ? Math.max(10, cell * 0.15) : cell * 0.1; ctx.save(); ctx.beginPath(); ctx.rect(bx - d - 4, by - d - 4, bw + 2 * d + 8, bh + 2 * d + 8); ctx.rect(bx - 4, by - 4, bw + 8, bh + 8); ctx.clip('evenodd'); nine(img.bar_mid, bx - d - 4, by - d - 4, bw + 2 * d + 8, bh + 2 * d + 8, 44, d * 1.3); ctx.restore(); }
  if (tem) drawTempleHouse();
  ctx.save(); ctx.beginPath(); ctx.rect(bx - 4, Lo.portrait ? by - 4 : by - cell * 3, bw + 8, bh + (Lo.portrait ? 8 : cell * 3 + 4)); ctx.clip();
  const sz = cell * (Lo.big ? 0.95 : Lo.portrait ? 0.91 : 0.94);
  drawGhosts();
  [...cells.keys()].sort((p, q) => (cells[p].win ? 1 : 0) - (cells[q].win ? 1 : 0)).forEach((i) => { const c = cells[i];
    if (c.a <= 0.01) return; const [x, y] = cellXY(i), im = c.stone ? stoneImage() : img['s' + c.v]; if (!im) return;
    let sx = c.sx, sy = c.sy, rot = c.rot, dyW = 0;
    if (G.stir && G.stir.c === c && !G.busy) { const u = (GOD.t - G.stir.t0) / 0.7; if (u > 1) G.stir = null; else if (u >= 0) { const b = Math.sin(u * Math.PI); dyW -= 0.12 * b; sx *= 1 + 0.06 * b; sy *= 1 - 0.04 * b; rot += 0.1 * Math.sin(u * Math.PI * 3); } }
    if (c.win) { if (!hasAnim(c.v)) { if ((c.v === 0 || c.v === 2 || c.v === 4) && img.pt_cap) { c.pcU = G.t - (c.wt || 0) - (c.wk || 0); c.hot = 0; } else if (c.v === 1 && img.lyre_body) { const a = G.t - (c.wt || 0) - (c.wk || 0), L = (x, y, t) => Math.max(0, Math.min(1, (t - x) / (y - x)));     const dip = a < 0 ? 0 : a < 0.14 ? Math.sin(a / 0.14 * 1.57) : Math.max(0, 1 - (a - 0.14) / 0.1), swell = a < 0.14 ? 0 : a < 0.22 ? easeOut(L(0.14, 0.22, a)) : a < 0.7 ? 1 : 1 - easeIn(L(0.7, 0.95, a)); dyW = 0.06 * dip - 0.06 * swell; sx = sy = 1 + 0.3 * swell; rot = -0.08 * dip + 0.1 * swell * Math.sin(a * 22) * Math.exp(-Math.max(0, a - 0.22) * 4); c.hot = swell > 0.9 && a < 0.5 ? 0.7 : 0; c.lyreU = a; } else { const age = G.t - (c.wt || 0), u = Math.min(1, age / 0.75), k = u < 0.18 ? u / 0.18 : u < 0.5 ? 1 - (u - 0.18) / 0.32 : 0;   const crouch = u < 0.18 ? Math.sin(u / 0.18 * 1.57) : 0, air = u >= 0.18 && u < 0.7 ? Math.sin((u - 0.18) / 0.52 * 3.14) : 0; sx = 1 + 0.14 * crouch - 0.04 * air + 0.1 * air; sy = 1 - 0.18 * crouch + 0.16 * air; dyW = -0.32 * air; rot = 0.12 * Math.sin(u * 12.6) * air; c.hot = air > 0.85 ? 1 : air > 0.5 ? 0.5 : 0; } } }
    else if (!G.busy) { sy *= 1 + 0.012 * Math.sin(G.t * 2 + c.ph); }
    
    ctx.save(); ctx.translate(x, y + (c.dy + dyW) * cell); ctx.rotate(rot); ctx.scale(sx, sy); ctx.globalAlpha = Math.max(0, c.a); const dimmed = G.dim && !c.win && Lo.portrait && !(G.megaNow && c.v === LOCK); const pid = c.stone ? 'st' : c.v, still = Lo.portrait && img.board_sky && !c.win;
    const an = !c.stone && c.win && hasAnim(c.v) && img['an_' + ANIM[c.v]];
    if (an) {   
      const age = G.t - (c.wt || 0), k = animFrame(age, c.wtier || 1), ac = ANIMC[ANIM[c.v]] || { cw: 320, ch: 320, scale: ANIM_SCALE }, fx = (k % 4) * ac.cw, fy = Math.floor(k / 4) * ac.ch, d = sz * ac.scale, dh = d * ac.ch / ac.cw, mix = Math.min(1, age / 0.07);
      ctx.globalAlpha *= 1 - mix; ctx.drawImage(im, -sz / 2, -sz / 2, sz, sz); ctx.globalAlpha = Math.max(0, c.a) * mix;
      ctx.drawImage(an, fx, fy, ac.cw, ac.ch, -d / 2, -dh / 2 + sz * 0.02, d, dh);
    } else if (!c.stone && c.lb && img.an_lockbreak) {   
      const k = Math.min(c.lb.to, c.lb.from + Math.floor((G.t - c.lb.t0) * 16)), w = sz * 1.28, h = w * 420 / 320;
      ctx.drawImage(img.an_lockbreak, (k % 4) * 320, Math.floor(k / 4) * 420, 320, 420, -w / 2, -h / 2, w, h);
    } else if (!c.stone && c.win && (c.v === 0 || c.v === 2 || c.v === 4) && img.pt_cap && (c.pcU || 0) >= 0) { drawPieceWin(c.v, c.pcU || 0, sz, c);
    } else if (!c.stone && c.win && c.v === 1 && img.lyre_body && img.lyre_strings) {   
      const a = c.lyreU || 0, k = 768 / sz, pull = a < 0 ? 0 : a < 0.14 ? easeOut(a / 0.14) : 0, rel = a - 0.14, ring = rel > 0 ? Math.exp(-rel * 4.5) * Math.sin(rel * 55) : 0;
      ctx.drawImage(img.lyre_body, -sz / 2, -sz / 2, sz, sz);
      for (let si = 0; si < 5; si++) { const cx = [280, 333, 383, 433, 485][si], fat = a > 0 && a < 0.9 ? 1.25 : 1, x0 = cx - 20, w = 40, y0 = 168, h = 354, n = 12;
        for (let j = 0; j < n; j++) { const ph = Math.sin(Math.PI * (j + 0.5) / n), off = ph * (pull * 70 + ring * 70), sy0 = y0 + h * j / n; ctx.drawImage(img.lyre_strings, x0, sy0, w, h / n + 1, (x0 + off - w * (fat - 1) / 2) / k - sz / 2, sy0 / k - sz / 2, w * fat / k, (h / n + 1) / k); } }
    } else if (still) { const [pc, pk] = piece(im, pid, dimmed ? 'dim' : 'sh'), pz = sz * pk; ctx.drawImage(pc, -pz / 2, -pz / 2, pz, pz); } else ctx.drawImage(im, -sz / 2, -sz / 2, sz, sz);
    if (c.hot > 0) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = c.hot * 0.3; ctx.drawImage(im, -sz / 2, -sz / 2, sz, sz); }
    if (Lo.portrait && G.lights && G.lights.length && !c.stone) { let q = 0, ddx = 0, ddy = 0; for (const l of G.lights) { const a = G.t - l.t0, f = a < 0.1 ? a / 0.1 : Math.max(0, 1 - (a - 0.1) / 0.6), d = Math.hypot(l.x - x, l.y - y), r = cell * 1.6; if (f > 0 && d < r) { const qq = f * (1 - d / r); if (qq > q) { q = qq; ddx = (l.x - x) / (d || 1); ddy = (l.y - y) / (d || 1); } } }
      if (q > 0.02) { const [pc, pk] = piece(im, pid, 'cold'), pz = sz * pk; ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.max(0, c.a) * 0.4 * q; ctx.drawImage(pc, -pz / 2, -pz / 2, pz, pz); ctx.globalAlpha = Math.max(0, c.a) * 0.45 * q; ctx.drawImage(pc, -pz / 2 + ddx * 2.5, -pz / 2 + ddy * 2.5, pz, pz); } }   
    ctx.restore();
  });
  drawLyreWaves();
  { const S = G.storm || 0; if (S > 0.1) { drawRain(bx - 4, by - 4, bw + 8, bh + 8, 'near', S * 0.9); drawSplash(bx, by, bw, bh, S); } }    
  if (Lo.portrait && G.reel >= 0) { ctx.save(); ctx.fillStyle = 'rgba(4,7,31,0.2)';  if ((G.reelHit || 0) > 0) { ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(150,180,255,${0.08 * G.reelHit})`; ctx.fillRect(reelX(G.reel), by, reelW(), bh); G.reelHit *= Math.pow(0.93, FT); } ctx.restore(); }
  ctx.restore();
  if (Lo.portrait && G.reel >= 0 && !G.bonus && img.bar_mid) { const cwx = cell * (Lo.xw || 1), x = bx + G.reel * cwx, d = cell * 0.07; const fw = cwx + 2 * d + 6, fh = bh + 2 * d + 20, fc = baked(`r${cell.toFixed(1)}x${bh.toFixed(1)}`, fw, fh, (g) => { nine(toned(img.bar_mid, 'gold'), 0, 0, fw, fh, 44, d * 1.3, g); g.clearRect(d + 4, d + 6, cwx - 2, bh + 8); }); ctx.drawImage(fc, x - d - 3, by - d - 10, fc.width / DPR, fc.height / DPR); }
  if (Lo.portrait && G.lights && G.lights.length) { let f = 0; for (const l of G.lights) { const a = G.t - l.t0; f = Math.max(f, a < 0.1 ? a / 0.1 : Math.max(0, 1 - (a - 0.1) / 0.6)); } const bw2 = Lo.cell * COLS * (Lo.xw || 1), bh2 = Lo.cell * ROWS; ctx.save(); ctx.globalCompositeOperation = 'lighter'; if (!(G.tk > 0)) { const ew = bw2 + 34, eh = bh2 + 34, ec = baked(`e${ew.toFixed(1)}x${eh.toFixed(1)}`, ew, eh, (g) => { g.strokeStyle = 'rgb(190,205,255)'; g.shadowColor = '#8fa0ff'; g.shadowBlur = 14; g.lineWidth = 3; g.strokeRect(15, 15, bw2 + 4, bh2 + 4); }); ctx.globalAlpha = 0.4 * f; ctx.drawImage(ec, Lo.bx - 17, Lo.by - 17, ec.width / DPR, ec.height / DPR); } ctx.restore();   
    if (!Lo.land) { ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, Lo.by); ctx.clip(); ctx.globalCompositeOperation = 'lighter'; glowAt(W / 2, Lo.by * 0.46, W * 0.4, '150,170,255', 0.32 * f); ctx.restore(); } }   
}



function drawSL(dt) {   
  if (!(G.sl > 0.02)) return; G.sl *= Math.exp(-3.2 * dt);
}
function drawLit(dt) {
  drawSL(dt); if (!(G.lit > 0.02)) return; const { bx, by, cell } = Lo, a = G.lit; G.lit *= Math.exp(-2.6 * dt);
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  ctx.strokeStyle = `rgba(255,214,110,${0.55 * a})`; ctx.lineWidth = Math.max(3, cell * 0.07); if (!(G.tk > 0)) ctx.strokeRect(bx - 3, by - 3, cell * COLS * (Lo.xw || 1) + 6, cell * ROWS + 6);
  for (const i of (Lo.portrait ? [] : G.litCells || [])) { const x = bx + (i % COLS) * cell, y = by + Math.floor(i / COLS) * cell; ctx.fillStyle = `rgba(255,225,140,${0.16 * a})`; ctx.fillRect(x, y, cell, cell); if (i % COLS === 0) { ctx.fillStyle = `rgba(255,214,110,${0.5 * a})`; ctx.fillRect(bx - cell * 0.12, y + cell * 0.1, cell * 0.1, cell * 0.8); } if (i % COLS === COLS - 1) { ctx.fillStyle = `rgba(255,214,110,${0.5 * a})`; ctx.fillRect(bx + cell * COLS * (Lo.xw || 1) + cell * 0.02, y + cell * 0.1, cell * 0.1, cell * 0.8); } }
  ctx.restore();
}

G.reel = -1;   
const NUMMID = 0.055;   
function drawReels() {
  const { bx, by, cell, chipH } = Lo, y = by - chipH - 2;
  if (!G.bonus) drawBeam();
  for (const i of [0, 1, 2, 3, 4].sort((p, q) => (p === G.reel) - (q === G.reel))) {
    if (G.bonus && !Lo.land) break;    
    const cwx = cell * (Lo.xw || 1), x = bx + i * cwx, on = i === G.reel && !G.bonus, gx = on ? Math.min(6, cell * 0.09) : 0, gy = on ? (Lo.land ? 6 : Math.min(12, chipH * 0.3)) : 0, w = cwx - 4 + gx * 2, h = chipH + gy, yy = y - gy;
    ctx.save(); if (!on) ctx.globalAlpha = 0.9; if ((G.storm || 0) > 0.8) ctx.globalAlpha *= 0.82 + 0.18 * Math.sin(G.t * 37 + i * 5.3); frame(x + 2 - gx, yy, w, h + 4, on); if (!G.bonus) { const q = Math.max(2.5, chipH * 0.1); ctx.globalAlpha *= on ? 0.9 : 0.78; ctx.fillStyle = TABCOL[i]; ctx.fillRect(x + 2 - gx + q, yy + q, w - q * 2, h + 4 - q * 2); } ctx.restore();
     
    const top = yy + Math.max(3, chipH * 0.12) + (on && Lo.land ? 2 : 0), foot = by - (Lo.land ? Math.max(5, cell * 0.15) + (on ? (Lo.mini ? 4 : 6) : 2) : Math.max(10, cell * 0.15) + 5), free = foot - top, fs = Math.min(free * (on ? 1.24 : 1.1), cell * 0.62) * (on || Lo.land ? 1 : 0.94); txt(String(i + 1), x + cwx / 2, (top + foot) / 2 + fs * NUMMID, fs, on ? '#fff6b0' : '#ffffff', 'center', '#04071f');
    if (!G.busy) hits.push({ id: 'reel' + i, x, y: yy - 4, w: reelW(), h: h + 12 });
  }
  if (!G.busy) for (let i = 0; i < COLS; i++) hits.push({ id: 'reel' + i, x: reelX(i), y: by, w: reelW(), h: cell * ROWS });
  if (G.reelHit > 0.02) G.reelHit *= Math.pow(0.94, FT);
  if (G.reel < 0 && !G.busy && !G.bonus && !G.menu) {    
    const ph = (G.t * 2.6) % 6, k = Math.floor(ph), u = ph - k; if (k < COLS) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.7 * Math.sin(u * 3.14); frame(reelX(k) + 2, y - 2, reelW() - 4, chipH + 8, true); ctx.restore(); }
  }
}
const on_ = (i) => i >= 0;
function counts() { const n = Array(7).fill(0); cells.forEach((c) => { if (c.a > 0.5) n[c.v]++; }); return n; }
function drawTally() {
  const T = Lo.tally, n = counts(), cw = T.w / T.cols; let ch, ty, hh, gap = 0;
  if (Lo.portrait) { hh = T.hh; ch = T.h - hh; ty = T.y + hh; }
  else { hh = Math.max(12, Math.min(26, T.h * 0.05)); ch = Math.min((T.h - 2 * hh) / 2, cw * 1.1); ty = T.y + (T.h - (2 * ch + 2 * hh)) / 2 + hh; gap = hh; }
  const ic = Math.min(cw * 0.66, ch * 0.6);
  
  const head = (s, cx, y, on) => txt(s, cx, y, fit(s, cw * 2.8, hh * 0.95, 8), on ? '#ffe45c' : '#b9c2e8');
  if (Lo.portrait) { head('PICK ONE', T.x + cw * 1.5, T.y + hh * 0.52, true); head('ALSO ON THE BOARD', T.x + cw * 4.5, T.y + hh * 0.52, false); }
  else { head('PICK ONE', T.x + cw * 1.5, ty - hh * 0.5, true); head('ALSO ON THE BOARD', T.x + cw * 1.5, ty + ch + gap - hh * 0.5, false); }
  TALLY_ORDER.forEach((p, k) => {
    const col = Lo.portrait ? k : k % T.cols, row = Lo.portrait ? 0 : Math.floor(k / T.cols), x = T.x + col * cw + cw / 2, y = ty + row * (ch + gap);
    const pk = PICKS.findIndex((q) => q.piece === p), need = G.busy || G.fav >= 0 ? (p === G.fav ? G.favNeed : G.need) : pk >= 0 ? PICKS[pk].need : 9;
    const lit = n[p] >= need, isPick = pk >= 0;
    const sel = isPick && !G.busy && pk === G.pick && !G.special;
    ctx.save(); if (!isPick) ctx.globalAlpha = 0.72; frame(x - cw / 2 + 2, y + 1, cw - 4, ch - 2, sel || (G.busy && p === G.fav)); ctx.restore();
    if (isPick && !G.busy) { hits.push({ id: 'pick' + pk, x: x - cw / 2, y, w: cw, h: ch }); if (!sel) { ctx.save(); ctx.globalAlpha = 0.4; ctx.fillStyle = 'rgba(6,10,40,0.5)'; ctx.fillRect(x - cw / 2 + 5, y + 5, cw - 10, ch - 10); ctx.restore(); } }
    const im = img['s' + p]; if (im) { const s = ic * (lit ? 1.1 + 0.05 * Math.sin(G.t * 12) : 1); ctx.save(); if (!isPick) ctx.globalAlpha = 0.92; ctx.drawImage(im, x - s / 2, y + ch * 0.1 + (ic - s) / 2, s, s); ctx.restore(); }
    const t = `${n[p]}/${need}`; txt(t, x, y + ch * 0.1 + ic + (ch - ic - ch * 0.1) * 0.5, fit(t, cw * 0.74, Math.max(10, ch * (isPick ? 0.27 : 0.22)), 8), lit ? '#ffe45c' : isPick ? '#ffffff' : '#c9cfe8');
  });
}


const press_ = { id: null };
function nine(im, x, y, w, h, c, d, ctx = CTX) {   
  const W0 = im.width, H0 = im.height; d = Math.min(d, w / 2.2, h / 2.2);
  const sx = [0, c, W0 - c, W0], sy = [0, c, H0 - c, H0], dx = [x, x + d, x + w - d, x + w], dy = [y, y + d, y + h - d, y + h];
  for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) ctx.drawImage(im, sx[i], sy[j], sx[i + 1] - sx[i], sy[j + 1] - sy[j], dx[i], dy[j], dx[i + 1] - dx[i], dy[j + 1] - dy[j]);
}
function frame(x, y, w, h, hot) {   
  const im = img.bar_mid; if (!im) return; const d = Math.max(5, Math.min(16, Math.min(w, h) * 0.17)), wr = Math.round(w * 2) / 2, hr = Math.round(h * 2) / 2, c = baked(`f${wr}x${hr}${hot ? 1 : 0}`, wr, hr, (g) => { nine(im, 0, 0, wr, hr, 44, d, g); if (hot) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.45; nine(im, 0, 0, wr, hr, 44, d, g); } }, 2);
  if (c) { ctx.drawImage(c, x, y, c.width / DPR * w / wr, c.height / DPR * h / hr); return; } nine(im, x, y, w, h, 44, d);
  if (hot) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.45; nine(im, x, y, w, h, 44, d); ctx.restore(); }
}
function fit(s, maxW, size, min = 7) { if (typeof s === 'string') s = say(s); ctx.font = `${size}px ${FONT}`; while (size > min && ctx.measureText(s).width > maxW) { size -= 1; ctx.font = `${size}px ${FONT}`; } return size; }
function slab(x, y, w, h) {   
  const im = img.bar_slab; if (!im) return; const k = h / im.height, cap = im.width * 0.12, cw = Math.min(cap * k, w / 2.4), midW = (im.width - 2 * cap), tile = midW * k;
  ctx.save(); ctx.beginPath(); ctx.rect(x + cw - 1, y, w - 2 * cw + 2, h); ctx.clip();
  let fl = false; for (let tx = x + cw - 1; tx < x + w - cw + 1; tx += tile) { ctx.save(); if (fl) { ctx.translate(tx + tile, 0); ctx.scale(-1, 1); ctx.drawImage(im, cap, 0, midW, im.height, 0, y, tile, h); } else ctx.drawImage(im, cap, 0, midW, im.height, tx, y, tile, h); ctx.restore(); fl = !fl; }   
  ctx.restore(); ctx.drawImage(im, 0, 0, cap, im.height, x, y, cw, h); ctx.drawImage(im, im.width - cap, 0, cap, im.height, x + w - cw, y, cw, h);
}
function barItems() {
  const y0 = H - Lo.barH, h = Lo.barH, items = [], p = Lo.portrait;
  const asp = (n) => BM[n].w / BM[n].h;
  const mk = (id, sp, hh, label, text) => ({ id, sp, h: hh, w: hh * asp(sp), label, text });
  if (!p) {
    const pH = h * 0.74, rH = h * 0.66, sH = h * 0.76, bH = h * 1.12;
    const row = [mk('', Lo.mini ? 'mid' : 'wide', pH, 'BALANCE', balTxt()), mk('minus', 'ringA', rH, '', '-'), mk('', 'mid', pH * 0.94, 'BET', money(bet())), mk('plus', 'ringB', rH, '', '+'), mk('', Lo.mini ? 'mid' : 'wide', pH * 1.04, 'WIN', winTxt()),
      mk('turbo', 'stone', sH, '', 'TURBO'), mk('strike', 'big', bH, '', G.busy && !G.replay ? 'SKIP' : 'STRIKE'), mk('auto', 'stone', sH, '', G.auto ? `AUTO ${G.auto}` : 'AUTO')];
    const gap0 = Math.max(4, h * 0.07); let tot = row.reduce((t, r) => t + r.w, 0) + gap0 * (row.length - 1), k = Math.min(1, (W - 12) / tot); row.forEach((r) => { r.w *= k; r.h *= k; });
    tot = row.reduce((t, r) => t + r.w, 0); const gap = Math.max(2, (W - 12 - tot) / (row.length - 1)); let x = 6;
    row.forEach((r) => { r.x = x; r.y = y0 + h * 0.5 - r.h / 2 + (r.id === 'strike' ? 0 : h * 0.02); x += r.w + gap; items.push(r); });
  } else {
    const pH = h * 0.32, rH = h * 0.27; const r1 = [mk('', 'wide', pH, 'BALANCE', balTxt()), mk('minus', 'ringA', rH, '', '-'), mk('', 'mid', pH * 0.96, 'BET', money(bet())), mk('plus', 'ringB', rH, '', '+'), mk('', 'wide', pH, 'WIN', winTxt())];
    const g1 = 3; let t1 = r1.reduce((t, r) => t + r.w, 0) + g1 * 4, k1 = Math.min(1, (W - 10) / t1); r1.forEach((r) => { r.w *= k1; r.h *= k1; }); t1 = r1.reduce((t, r) => t + r.w, 0) + g1 * 4; let x = (W - t1) / 2;
    r1.forEach((r) => { r.x = x; r.y = y0 + h * 0.31 - r.h / 2; x += r.w + g1; items.push(r); });
    const sH = h * 0.36, bH = h * 0.58, r2 = [mk('turbo', 'stone', sH, '', 'TURBO'), mk('strike', 'big', bH, '', G.busy && !G.replay ? 'SKIP' : 'STRIKE'), mk('auto', 'stone', sH, '', G.auto ? `AUTO ${G.auto}` : 'AUTO')];
    const cw = [W * 0.2, W * 0.5, W * 0.8]; r2.forEach((r, i) => { r.x = cw[i] - r.w / 2; r.y = y0 + h * 0.74 - r.h / 2; items.push(r); });
  }
  return items;
}
function bar() {
  const y0 = H - Lo.barH; slab(0, y0, W, Lo.barH); barPrice();
  for (const r of barItems()) {
    const im = img['bar_' + r.sp], m = BM[r.sp], sc = r.w / m.w, down = r.id && press_.id === r.id, on = (r.id === 'turbo' && G.turbo) || (r.id === 'auto' && G.auto > 0), dead = r.id === 'strike' && G.busy && G.skip;
    ctx.save(); const cx = r.x + r.w / 2, cy = r.y + r.h / 2; if (down) { ctx.translate(cx, cy + 2); ctx.scale(0.95, 0.95); ctx.translate(-cx, -cy); } if (dead) ctx.globalAlpha = 0.88;
    ctx.drawImage(im, r.x, r.y, r.w, r.h);
    if (on) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.32; ctx.drawImage(im, r.x, r.y, r.w, r.h); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
    const fx = r.x + m.face[0] * sc, fy = r.y + m.face[1] * sc, fw = m.face[2] * sc, fh = m.face[3] * sc;
    if (r.label) {
      const ls = Math.max(6, fh * 0.26); txt(r.label, fx + fw * 0.07, fy + fh * 0.2, ls, '#aab6ff', 'left', '#04071f');
      const vs = fit(r.text, fw * 0.9, fh * 0.52); txt(r.text, fx + fw / 2, fy + fh * 0.64, vs, r.label === 'WIN' ? '#ffe45c' : '#ffffff', 'center', '#04071f');
    } else {
      const base = r.id === 'strike' ? fh * 0.3 : r.id === 'minus' || r.id === 'plus' ? fh * 1.05 : fh * 0.44, vs = fit(r.text, fw * (r.id === 'strike' ? 0.8 : 0.96), base, 9);
      txt(r.text, fx + fw / 2, fy + fh / 2, vs, on ? '#ffe45c' : '#ffffff', 'center', r.id === 'strike' ? '#4a0508' : '#04071f');
    }
    ctx.restore();
    if (r.id) { const pad = r.id === 'minus' || r.id === 'plus' ? 6 : 2; hits.push({ id: r.id, x: r.x - pad, y: r.y - pad, w: r.w + 2 * pad, h: r.h + 2 * pad }); }
  }
}


 
function inkOf(t, z) { ctx.font = `${z}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const q = ctx.measureText(t); return { l: q.actualBoundingBoxLeft, r: q.actualBoundingBoxRight, t: q.actualBoundingBoxAscent, b: q.actualBoundingBoxDescent }; }
function inked(t, cx, cy, z, fill, ow = Math.max(2, z * 0.16), stroke = '#04071f') {    
  const q = INK[t + z] = INK[t + z] || inkOf(t, z), pad = ow + 2, w = q.l + q.r + pad * 2, h = q.t + q.b + pad * 2, c = baked(`i${t}|${z}|${fill}|${ow}|${stroke}`, w, h, (g) => { g.font = `${z}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = ow; g.strokeStyle = stroke; g.fillStyle = fill; g.strokeText(t, pad + q.l, pad + q.t); g.fillText(t, pad + q.l, pad + q.t); }); if (HOOKS.__box) boxOf(t, cx, cy, z, 'center'); if (HOOKS.__drawn) HOOKS.__drawn.add(t); const sn = (v) => Math.round(v * DPR) / DPR; ctx.drawImage(c, sn(cx - w / 2), sn(cy - h / 2), c.width / DPR, c.height / DPR); return { w: w - ow - 4, h: h - ow - 4 }; }
const INK = {};
function signs(id, r, d) {    
  const t = id === 'minus' ? '-' : '+', want = Math.min(r.w, r.h) * 0.56, q = INK['1' + t] = INK['1' + t] || inkOf(t, 100), z = Math.round(want / (q.l + q.r) * 400) / 4; inked(t, r.x + r.w / 2, r.y + r.h / 2 + d, z, '#ffe9a0', Math.max(3, r.h * 0.12)); }
function iconWord(id, r, im, on, num, d, air) {    
  const w = id === 'auto' && num ? 'STOP' : id.toUpperCase(), q = INK['1' + 'TURBO'] = INK['1' + 'TURBO'] || inkOf('TURBO', 100), z = Math.floor(Math.min((r.w - air * 2) / ((q.l + q.r) / 100 + 0.16), r.h * 0.3) * 4) / 4, wh = z * ((q.t + q.b) / 100 + 0.16), wy = r.y + r.h - air - wh / 2, top = r.y + air * 0.8, room = r.h - air * 2.2 - wh, sz = Math.min(room * 1.08, r.w * 0.8), cx = r.x + r.w / 2;
  if (im) ctx.drawImage(im, cx - sz / 2 - (num ? r.w * 0.17 : 0), top + room / 2 - sz / 2 + d, sz, sz); if (num) inked(String(num), r.x + r.w * 0.74, top + room / 2 + d, Math.round(Math.min(room * 0.7, r.w * 0.34 / Math.max(1, String(num).length * 0.55))), '#ffe45c'); inked(w, cx, wy + d, z, on ? '#ffe45c' : '#e8edff'); }
function winGroup(r, t, lz, vz, col, lab = 'WIN', lcol = '#c9d3ff') {    
  const side = r.h * 0.22; ctx.font = `${lz}px ${FONT}`; const lw = ctx.measureText(say(lab)).width, gap = Math.max(6, lz * 0.7), v = fit(t, r.w - side * 2 - lw - gap, vz, 7), vw = ctx.measureText(say(t)).width, x = r.x + (r.w - lw - gap - vw) / 2, cy = r.y + r.h / 2; txt(lab, x, cy, lz, lcol, 'left', '#04071f'); if (lab === 'WIN' && winWaits()) ctx.globalAlpha = 0; txt(t, x + lw + gap + vw / 2, cy + 1, v, col, 'center', '#04071f'); }
 
function nineCut(g, im, cx, cy, x, y, w, h, dx, dy) { const S = [0, cx, im.width - cx, im.width], T = [0, cy, im.height - cy, im.height], X = [x, x + dx, x + w - dx, x + w], Y = [y, y + dy, y + h - dy, y + h]; for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) g.drawImage(im, S[i], T[j], S[i + 1] - S[i], T[j + 1] - T[j], X[i], Y[j], X[i + 1] - X[i], Y[j + 1] - Y[j]); }
function barLay() {    
  const key = `${W}x${H}x${Lo.barH}`, land = !!Lo.land, mini = !!Lo.mini; if (G.layK === key) return G.lay; G.layK = key; const R = {};
  if (land) { const BWD = !mini ? Math.min(W, H * 1.9) : W, BXD = (W - BWD) / 2, h = Lo.barH, y0 = H - h, f = h * (mini ? 0.07 : 0.095), k = f / 88, wd = mini ? 8.5 : Math.max(10.5, Math.min(18, h * 0.13)), in0 = y0 + f, ih = h - 2 * f, cy = in0 + ih / 2, g = mini ? 3 : Math.max(8, W * 0.0085), x0 = BXD + 135 * k + g, x1 = W - x0, fh = ih * (mini ? 0.8 : 0.82), db = Math.min(ih - wd - (mini ? 3 : 8), mini ? 28 : 84), ds = mini ? 56 : Math.min(H * 0.189, 230), sm = Math.max(mini ? 24 : 34, fh * 0.64), by = in0 + (ih - db - wd - (mini ? 1.5 : 4)) / 2 + db / 2;
    const gs = mini ? g : Math.max(g, 9 + Math.max(0, 44 - db) / 2), fix = sm * 2 + db * 2 + ds + g * 6 + gs * 2 + (mini ? 6 : 16), free = x1 - x0 - fix, wB = free * (mini ? 0.33 : 0.355), wT = free * (mini ? 0.325 : 0.25), wW = free * (mini ? 0.345 : 0.395); let x = x0; const fld = (n, w) => { R[n] = { x, y: cy - fh / 2, w, h: fh }; x += w + g; }, btn = (n, d, y) => { R[n] = { x: x + d / 2, y, d }; x += d + g; };
    fld('balance', wB); btn('minus', sm, cy); fld('bet', wT); btn('plus', sm, cy); fld('win', wW); x += (mini ? 3 : 8); btn('turbo', db, by); x += gs - g; btn('strike', ds, y0 + h - f - ds / 2 + (mini ? 1 : 2)); x += gs - g; btn('auto', db, by); Object.assign(R, { box: { x: BXD, y: y0, w: BWD, h }, f, k, wd, wy: by + db / 2 + (mini ? 1.5 : 4) + wd / 2, stack: true }); }
  else {  
    const w = W - 8, h = Lo.barH - 6, x0 = 4, y0 = H - h - 2, u = W / 414, f = 11.5 * u, k = f / 88, g = 4.5 * u, cor = 135 * k, sd = 68 * k, T = y0 + f + 2.5 * u, B = y0 + h - f - 2 * u, wd = Math.max(10, 12 * u); Object.assign(R, { box: { x: x0, y: y0, w, h }, f, k, wd });
    const ih = B - T, h1 = ih * 0.212, h2 = ih * 0.182, L = x0 + sd + g, Rr = x0 + w - sd - g, y2 = T + h1 + g, sm = h2, free = Rr - L - sm * 2 - g * 3, wl = free * 0.605, wb = free - wl, ty = y2 + h2 + 1.5 * u, ds = y0 + h - 2.5 * u - ty, db = Math.min(B - ty - wd - 6 * u, 64 * u), byy = ty + (B - ty - db - wd - 3 * u) / 2 + db / 2, side = (w / 2 - sd - ds / 2 - db) / 2, off = ds / 2 + side * 0.86 + db / 2;
    R.win = { x: x0 + cor + g * 0.6, y: T, w: w - 2 * (cor + g * 0.6), h: h1 }; R.balance = { x: L, y: y2, w: wl, h: h2 }; R.minus = { x: L + wl + g + sm / 2, y: y2 + h2 / 2, d: sm }; R.bet = { x: L + wl + sm + g * 2, y: y2, w: wb, h: h2 }; R.plus = { x: Rr - sm / 2, y: y2 + h2 / 2, d: sm }; R.strike = { x: W / 2, y: ty + ds / 2, d: ds }; R.turbo = { x: W / 2 - off, y: byy, d: db }; R.auto = { x: W / 2 + off, y: byy, d: db }; R.wy = byy + db / 2 + 3 * u + wd / 2; }
  for (const n of ['win', 'balance', 'bet']) { const r = R[n], t = Math.max(3, Math.min(r.h * (mini ? 0.1 : land ? 0.13 : 0.1), 8)); r.t = t; r.in = { x: r.x + t, y: r.y + t, w: r.w - 2 * t, h: r.h - 2 * t }; }
  return (G.lay = R);
}
function barBody(R) {    
  const B = R.box, words = [say('TURBO'), say(G.auto > 0 ? 'STOP' : 'AUTO')], labs = [say('WIN'), say('BALANCE'), say('BET')]; return baked(`bar${G.layK}|${words}|${labs}`, B.w, B.h + 2, (g) => {
    g.translate(-B.x, -B.y); nineCut(g, img.bar_land_frame, 175, 300, B.x, B.y, B.w, B.h, 175 * R.k, Math.min(300 * R.k, B.h * 0.46));
    for (const n of ['win', 'balance', 'bet']) { const r = R[n], q = r.in, rad = Math.min(q.h * 0.42, 22), d = Math.min(r.h / 2, r.t * 110 / 27); g.save(); g.shadowColor = 'rgba(70,34,30,0.55)'; g.shadowBlur = 5 * DPR; g.shadowOffsetY = -1.5 * DPR; nineCut(g, img.bar_ring, 110, 100, r.x, r.y, r.w, r.h, d, d); g.restore();
      g.save(); g.beginPath(); g.roundRect(q.x - 1, q.y - 1, q.w + 2, q.h + 2, rad); g.clip(); const im = img.bar_field, z = Math.max(q.w / im.width, q.h / im.height), sw = q.w / z, sh = q.h / z; g.drawImage(im, (im.width - sw) * (n === 'bet' ? 0.95 : 0.1), (im.height - sh) / 2, sw, sh, q.x - 1, q.y - 1, q.w + 2, q.h + 2); const s = g.createLinearGradient(0, q.y - 1, 0, q.y + q.h + 1); s.addColorStop(0, 'rgba(4,2,30,0.85)'); s.addColorStop(0.3, 'rgba(4,2,30,0.12)'); s.addColorStop(0.86, 'rgba(120,90,255,0)'); s.addColorStop(1, 'rgba(150,120,255,0.42)'); g.fillStyle = s; g.fillRect(q.x - 1, q.y - 1, q.w + 2, q.h + 2); g.restore(); nineCut(g, img.bar_ring, 110, 100, r.x, r.y, r.w, r.h, d, d); }
    for (const n of ['minus', 'plus', 'turbo', 'auto', 'strike']) { const b = R[n]; g.save(); g.fillStyle = '#5a2c1c'; g.shadowColor = 'rgba(60,26,26,0.75)'; g.shadowBlur = b.d * 0.09 * DPR; g.shadowOffsetY = b.d * 0.05 * DPR; g.beginPath(); g.arc(b.x, b.y, b.d * 0.485, 0, 7); g.fill(); g.restore(); }
    g.textBaseline = 'middle'; g.lineJoin = 'round';
    for (const [t, b] of [[words[0], R.turbo], [words[1], R.auto]]) { g.font = `${R.wd}px ${FONT}`; g.textAlign = 'center'; const o = Math.max(0.6, R.wd * 0.075); g.fillStyle = 'rgba(255,252,240,0.95)'; g.fillText(t, b.x + o * 0.5, R.wy + o); g.fillStyle = '#21145f'; g.fillText(t, b.x, R.wy); }    
  });
}
function barBtn(kind, d, dead) {    
  const big = kind > 2, z = big ? 400 : 220, sx = big ? 660 + (kind - 3) * 400 : kind * 220; return baked(`bb${kind}|${d.toFixed(1)}|${dead ? 1 : 0}`, d, d, (g) => { g.drawImage(img.bar_buttons, sx, 0, z, z, 0, 0, d, d); if (dead) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(66,50,72,0.55)'; g.fillRect(0, 0, d, d); } }); }
function barIcon(id, z, mode) { const im = img['ic_' + id]; if (!im) return null; return baked(`bi${id}|${z.toFixed(1)}|${mode}`, z, z, (g) => { g.drawImage(im, 0, 0, z, z); if (mode) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = mode === 'on' ? 'rgba(74,30,0,0.76)' : 'rgba(30,14,60,0.45)'; g.fillRect(0, 0, z, z); } }); }
function boxOf(s, x, y, z, al) { ctx.font = `${z}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const q = ctx.measureText(s), w = q.actualBoundingBoxLeft + q.actualBoundingBoxRight, cx = al === 'left' ? x + w / 2 : al === 'right' ? x - w / 2 : x, m = ctx.getTransform(); HOOKS.__box.push({ s: String(s), z: z * m.a / DPR, x: (m.a * (cx - w / 2) + m.e) / DPR, y: (m.d * (y - q.actualBoundingBoxAscent) + m.f) / DPR, w: w * m.a / DPR, h: (q.actualBoundingBoxAscent + q.actualBoundingBoxDescent) * m.d / DPR }); }
const seenW = (...t) => { if (HOOKS.__drawn) for (const s of t) HOOKS.__drawn.add(say(s)); };
function slim(t, w, z) { if (fit(t, w, z, 4) >= 8) return [t, '']; const a = t.replace(/\.0+(?=\D*$)/, ''); if (fit(a, w, z, 4) >= 8) return [a, '']; const q = /^(\D*)([\d.,]+)(\D*)$/.exec(a); return q ? [q[2], ' ' + (q[1] + q[3]).trim()] : [a, '']; }    
function figure(r, lab, t, vz, col, pop = 1, stack = true, zz = 0, lab0 = 0) {    
  const q = r.in, ax = Lo.mini ? 1.7 : Math.max(4, Math.min(8, q.h * 0.2)), cx = q.x + q.w / 2; if (stack) { const lzA = fit(lab, q.w - ax * (Lo.mini ? 1.1 : 2), Math.max(Lo.mini ? 8 : 10, Math.min(q.h * 0.3, G.lay.bet.in.h * 0.34, 17)), 6), lz = Lo.mini ? Math.min(8, Math.floor(lzA * (q.w - 5) / Math.max(1, (ctx.font = `${lzA}px ${FONT}`, ctx.measureText(say(lab)).width)) * 4) / 4) : lzA, v = Math.min(zz || 99, fit(t, q.w - ax * 2, vz, Lo.mini ? 4 : 6)); txt(lab, cx, q.y + q.h * 0.225, lz, '#cdd6ff', 'center', '#04071f'); figPop(t, cx, q.y + q.h * 0.69, v, col, pop); return; }
  const lz = lab0 || Math.max(10, Math.min(q.h * 0.42, 24)); ctx.font = `${lz}px ${FONT}`; const lw = ctx.measureText(say(lab)).width, gap = lz * (lab0 ? 0.5 : 0.65), v = lab0 ? vz : fit(t, q.w - ax * 2.4 - lw - gap, vz, 7);
  if (!lab0 && v < (W / H < 1.5 ? 17 : 10.5) && Lo.land) { const l = Math.max(7.5, q.h * 0.34); txt(lab, cx, q.y + q.h * 0.21, l, '#cdd6ff', 'center', '#04071f'); return figPop(t, cx, q.y + q.h * 0.695, fit(t, q.w - 6, Math.max(10.1, q.h * 0.5), 6), col, pop); }
  const vw = (ctx.font = `${v}px ${FONT}`, ctx.measureText(say(t)).width), x = q.x + (q.w - lw - gap - vw) / 2, cy = q.y + q.h / 2; txt(lab, x, cy, lz, '#cdd6ff', 'left', '#04071f'); figPop(t, x + lw + gap + vw / 2, cy + v * 0.03, v, col, pop); }
function figPop(t, x, y, z, col, pop) { if (Math.abs(pop - 1) < 0.004) return txt(t, x, y, z, col, 'center', '#04071f'); ctx.save(); ctx.translate(x, y); ctx.scale(pop, pop); txt(t, 0, 0, z, col, 'center', '#04071f'); ctx.restore(); }
function drawBar() {
  if (!img.bar_land_frame || !img.bar_buttons || !img.bar_ring || !img.bar_field) return; const R = barLay(), body = barBody(R), B = R.box, land = !!Lo.land, mini = !!Lo.mini; ctx.drawImage(body, B.x, B.y, body.width / DPR, body.height / DPR); seenW('TURBO', G.auto > 0 ? 'STOP' : 'AUTO');
   
  { const r = R.win, pu = Math.max(0, 1 - (G.t - (G.wpT || -9)) * 3.5), sa = G.t - (G.sumT || -9), sb = sa < 0 ? 0 : sa < 0.1 ? sa / 0.1 : Math.exp(-(sa - 0.1) * 3.2), hot = Math.max(pu, sb), q = r.in, h390 = q.h < 34; G.winTarget = { x: q.x + q.w / 2, y: q.y + q.h / 2 }; if (hot > 0.03) { ctx.save(); ctx.beginPath(); ctx.rect(q.x + 1, q.y + 1, q.w - 2, q.h - 2); ctx.clip(); ctx.globalCompositeOperation = 'lighter'; glowAt(q.x + q.w / 2, q.y + q.h / 2, q.w * 0.55, '255,190,70', 0.5 * hot, q.h * 1.1); ctx.restore(); }
    const wq = mini ? slim(winTxt(), q.w - 3.4, q.h * 0.62) : [winTxt(), '']; figure(r, 'WIN' + wq[1], wq[0], mini ? q.h * 0.62 : q.h * (land ? 0.92 : 0.95), sb > 0.5 ? '#ffffff' : pu > 0.4 ? '#fff6b0' : '#ffe45c', (1 + 0.1 * Math.sin(pu * 3.14)) * (1 + 0.1 * sb), mini); }
  { const ante = mini && G.special === 'STORM' && !G.down, vz = R.bet.in.h * (mini ? 0.54 : land ? 0.7 : 0.8), a = mini ? 3.4 : Math.max(4, Math.min(8, R.bet.in.h * 0.2)) * 2, [bt, bc] = mini ? slim(ante ? money(bet() * 2.5) : betTxt(), R.bet.in.w - a, vz) : [betTxt(), ''], [bl, lc] = mini ? slim(balTxt(), R.balance.in.w - a, vz) : [balTxt(), ''], lzB = mini ? 0 : Math.max(9.5, Math.min(R.bet.in.h * (land ? 0.34 : 0.4), land ? 26 : 13)), lw = (t) => { if (mini) return 0; ctx.font = `${lzB}px ${FONT}`; return ctx.measureText(say(t)).width + lzB * 0.5; }, z1 = fit(bl, R.balance.in.w - a - lw('BALANCE'), vz, mini ? 4 : 6), z2 = fit(bt, R.bet.in.w - a - lw('BET'), vz, mini ? 4 : 6), same = Math.min(z1, z2) >= vz * 0.72 ? Math.min(z1, z2) : 0;    
    if (G.betS !== bt) { if (G.betS) G.betT = G.t; G.betS = bt; } const p = Math.max(0, 1 - (G.t - (G.betT || -9)) * 6); const put = (r, lab, t, z, pop) => { const q = r.in; if (mini || z >= (land && W / H < 1.5 ? 17 : 10.5)) return figure(r, lab, t, same || z, '#ffffff', pop, mini, same, lzB); const l = Math.min(Math.max(7.5, q.h * 0.34), fit(lab, q.w - 5, Math.max(7.5, q.h * 0.34), 6)), v = fit(t, q.w - 6, Math.max(10.1, q.h * 0.5), 6); txt(lab, q.x + q.w / 2, q.y + q.h * 0.21, l, '#cdd6ff', 'center', '#04071f'); figPop(t, q.x + q.w / 2, q.y + q.h * 0.695, v, '#ffffff', pop); }; put(R.balance, 'BALANCE' + lc, bl, z1, 1); put(R.bet, ante ? 'BET X2.5' : 'BET' + bc, bt, z2, 1 + 0.12 * Math.sin(p * 3.14)); barPrice(); }
  const down = (id) => press_.id === id, hitR = {};
  for (const id of ['minus', 'plus', 'turbo', 'auto']) { const b = R[id], on = (id === 'turbo' && G.turbo) || (id === 'auto' && G.auto > 0), dead = offB(id) || ((id === 'minus' || id === 'plus') && G.busy), dn = down(id) && !dead, c = barBtn(on ? 2 : dn ? 1 : 0, b.d, dead), sk = dn ? b.d * 0.045 : 0; ctx.drawImage(c, b.x - b.d / 2, b.y - b.d / 2 + (dn && on ? sk : 0), b.d, b.d);
    if (id === 'minus' || id === 'plus') { const t = id === 'minus' ? '-' : '+', q = INK['1' + t] = INK['1' + t] || inkOf(t, 100), z = Math.round(b.d * 0.36 / (q.l + q.r) * 400) / 4; ctx.save(); if (dead) ctx.globalAlpha = 0.6; inked(t, b.x, b.y + sk, z, dn ? '#d8c48a' : '#fff0bd', Math.max(2, b.d * 0.07)); ctx.restore(); }
    else if (id === 'auto' && G.auto > 0) { const s = String(G.auto); inked(s, b.x, b.y + sk, Math.round(b.d * (s.length > 2 ? 0.3 : 0.4)), '#ffffff', Math.max(2, b.d * 0.07), '#4a1e00'); }
    else { const z = b.d * 0.46, ic = barIcon(id, z, on ? 'on' : dn ? 'down' : ''); if (ic) { ctx.save(); if (dead) ctx.globalAlpha = 0.55; ctx.drawImage(ic, b.x - z / 2, b.y - z / 2 + sk, z, z); ctx.restore(); } } }
  { const b = R.strike, skip = G.busy && !G.replay, asleep = strikeAsleep(), used = skip && (G.skip || G.jur.disabledSlamstop), dn = down('strike') && !asleep, br = !skip && !asleep && !dn ? 1 + 0.012 * Math.sin(G.t * 2.4) : 1, d = b.d * br, c = barBtn(skip ? 5 : dn ? 4 : 3, b.d, asleep || used); ctx.drawImage(c, b.x - d / 2, b.y - d / 2, d, d); const lb = skip ? 'SKIP' : 'STRIKE', z = fit(lb, b.d * 0.7, b.d * 0.205, 8); txt(lb, b.x, b.y + b.d * 0.02 + (dn ? b.d * 0.03 : 0), z, asleep || used ? '#cbbfc4' : '#fff6da', 'center', skip ? '#04103f' : '#4a0508'); }
   
  const s = R.strike, area = (id, x, y, w, h) => hits.push({ id, x, y, w, h }), m = 44;
  if (land) { for (const id of ['minus', 'plus', 'turbo', 'auto']) { const b = R[id], z = Math.max(b.d, m); if (offB(id)) continue; area(id, b.x - z / 2, b.y - z / 2, z, z); } hits.push({ id: 'strike', x: s.x - s.d / 2, y: s.y - s.d / 2, w: s.d, h: s.d }); return; }
  const z = Math.max(R.minus.d, m), sr = s.d * 0.45, top = Math.min(R.minus.y - z / 2, s.y - sr - 8 - z);     for (const id of ['minus', 'plus']) area(id, R[id].x - z / 2, top, z, z); for (const id of ['turbo', 'auto']) if (!offB(id)) { const b = R[id], q = Math.max(b.d, m); area(id, b.x - q / 2, Math.max(b.y - q / 2, top + z + 8), q, q); }
  hits.push({ id: 'strike', x: s.x - sr, y: s.y - sr, w: sr * 2, h: sr * 2, r: sr });
}
function drawFx(dt) {
  
  for (const b of G.bolts) {
    b.t += dt; const an = img.an_strike;
    if (img.t_bolt) { const dx = b.x1 - b.x0, dy = b.y1 - b.y0; paintBolt(b.x0, b.y0, b.x1, b.y1, Math.max(0, 1 - Math.max(0, b.t / b.d - 0.3) / 0.7) * (0.75 + 0.25 * Math.sin(b.t * 70)), 1); } else if (an) {   
      const k = Math.min(11, Math.floor(b.t / b.d * 12)), dx = b.x1 - b.x0, dy = b.y1 - b.y0, L = Math.hypot(dx, dy) * 1.08, wd = Math.max(Lo.cell * 0.9, Math.min(Lo.cell * 2.2, L * 240 / 426));
      ctx.save(); ctx.translate(b.x0, b.y0); ctx.rotate(Math.atan2(dy, dx) - Math.PI / 2); ctx.drawImage(an, (k % 4) * 240, Math.floor(k / 4) * 426, 240, 426, -wd / 2, -L * 0.04, wd, L); ctx.restore();
    } else { const a = Math.max(0, 1 - b.t / b.d); ctx.save(); ctx.globalAlpha = a; ctx.lineJoin = 'miter'; ctx.strokeStyle = '#fff6b0'; ctx.lineWidth = Lo.cell * 0.2; ctx.beginPath(); b.pts.forEach(([x, y], q) => (q ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke(); ctx.restore(); }
  }
  G.bolts = G.bolts.filter((b) => b.t < b.d);
  
  for (const p of G.chunk || []) { p.t += dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt; const a = Math.max(0, Math.min(1, (p.life - p.t) / 0.3)), im = img.chunks; ctx.save(); ctx.globalAlpha = a; ctx.translate(p.x, p.y); ctx.rotate(p.r);
    if (im) { ctx.drawImage(tinted(im, p.ch, p.col || PCOL[0]), -p.s, -p.s, p.s * 2, p.s * 2); } else { ctx.fillStyle = '#efe6cf'; ctx.fillRect(-p.s / 2, -p.s / 3, p.s, p.s * 0.66); } ctx.restore(); }
  G.chunk = (G.chunk || []).filter((p) => p.t < p.life);
  for (const p of G.parts) { p.life += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 520 * dt; const a = Math.max(0, 1 - p.life / p.max); ctx.save(); ctx.globalAlpha = a; ctx.translate(p.x, p.y); ctx.rotate(p.rot + p.life * 6); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = p.col; ctx.beginPath(); ctx.arc(0, 0, p.s * 0.7, 0, 7); ctx.fill(); ctx.restore(); }
  G.parts = G.parts.filter((p) => p.life < p.max);
  
  for (const p of G.pops) { p.t += dt; const u = Math.min(1, p.t / 0.35), s = p.size * (0.6 + 0.5 * easeOut(u)) * (p.t > 1.3 ? 0.9 : 1), a = p.t > 1.6 ? Math.max(0, 1 - (p.t - 1.6) / 0.4) : 1; ctx.save(); ctx.globalAlpha = a; if (Lo.portrait) { const T = G.winTarget || { x: W * 0.3, y: H * 0.9 }, fly = p.t > 0.5 ? easeIn(Math.min(1, (p.t - 0.5) / 0.45)) : 0, sz = p.size * (0.6 + 0.5 * easeOut(u)) * (1 - 0.4 * fly), px0 = Math.max(Lo.bx + Lo.cell * 0.5, Math.min(Lo.bx + Lo.cell * COLS * (Lo.xw || 1) - Lo.cell * 0.5, p.x)), px = px0 + (T.x - px0) * fly, py = p.y - p.t * 12 + (T.y - (p.y - p.t * 12)) * fly; ctx.globalAlpha = p.t > 0.95 ? Math.max(0, 1 - (p.t - 0.95) / 0.1) : 1; if (p.nm && p.t < 1.3) { const cnt = Math.max(1, Math.min(p.n, Math.ceil(p.n * Math.min(1, p.t / 0.4)))); G.signWin = { t: p.t, tx: `${cnt} ${cnt === 1 ? p.nm.slice(0, -1) : p.nm}` + (cnt >= p.n && p.px ? '  ' + p.px : ''), s: cnt >= p.n ? (p.sx || p.s) : '', f: G.t }; } else if (!p.nm) txt(p.s, px, py, sz, '#ffe45c', 'center', '#04071f'); if (fly >= 0.99 && !p.landed) { p.landed = true; G.wpT = G.t; }} else txt(p.s, p.x, p.y - p.t * 14, s, '#ffe45c'); ctx.restore(); }
  G.pops = G.pops.filter((p) => p.t < (Lo.portrait ? 1.3 : 2));
  if (G.flash > 0.01 && Lo.portrait) G.flash = 0;
  if (G.flash > 0.01) { ctx.fillStyle = `rgba(255,252,220,${Math.min(Lo.portrait ? 0.35 : 0.85, G.flash)})`; if (!Lo.portrait) ctx.fillRect(0, 0, W, H);   G.flash *= Math.pow(0.0008, dt); }
}
function bonusPanelRect() {    
  if (Lo.mini) return { x: (LoT && G.tk > 0 ? LoT.T.Tw : Lo.bx + Lo.cell * COLS * (Lo.xw || 1)) + 6, y: LoN.by - 4, w: 122, r1: 22, r2: 0, r3: 50, h: 76 };    
  if (Lo.land) { const x = Lo.bx + Lo.cell * COLS * (Lo.xw || 1) + 12, w = Math.max(210, Math.min(W * 0.72 - x, W * 0.27)), r1 = Math.max(44, Lo.cell * 0.88), r2 = Math.max(40, Lo.cell * 0.78), r3 = Math.max(80, Lo.cell * 1.6), h = r1 + r2 + r3 + 12; return { x, y: Lo.by + Math.max(0, (Lo.cell * ROWS - h - Lo.cell * 1.6) * 0.5) + Lo.cell * 0.5, w, r1, r2, r3, h }; }
  const w = W - 12, y0 = Lo.by - Lo.chipH - 38; return { x: 6, y: y0, h: Lo.by - 6 - y0, w, r1: 0, r2: 0, r3: 0, side: true };
}
function lockGoal(lk) {    
  const LV = G.lv || [10, 11, 12], LP = G.lvPay || [20000, 60000, 250000], top = Math.max(-1, ...Object.keys(G.ladder || {}).map(Number)), at = LV.reduce((t, n, q) => (lk >= n ? q : t), -1), q = at > top ? at : Math.min(2, top + 1); return { n: LV[q], v: (LP[q] / 10).toLocaleString('en-US') + 'X' };
}
function drawLadder(cx, cy) {    
  const L = G.bonus ? LADDER_BONUS : LADDER, n = Math.min(7, G.chain) - 1, m = Lo.mini, R = Lo.land && G.bonus ? bonusPanelRect() : null; if (L[n] !== G.mult) console.error('ladder: step', n, 'says', L[n], 'the round says', G.mult);
  const all = Lo.land ? (m ? 122 : Math.min(stage().x + stage().w - 16 - 68 - (Lo.bx + Lo.cell * COLS * (Lo.xw || 1) + 14), 600)) : Math.min(W * 0.84, 390), w = all / 7, h = m ? 17 : Lo.land ? Math.min(54, w * 0.72) : Math.max(28, w * 0.66), x0 = Lo.land ? (R ? R.x : Lo.bx + Lo.cell * COLS * (Lo.xw || 1) + 14) : W - all - 8, y0 = Lo.land ? cy - h / 2 : G.bonus ? bonusPanelRect().y - h - 5 : Lo.by - Lo.chipH - h - 18;
  if (Lo.land && !m && img.plate_bronze) { const px = 34, py = 15; ctx.drawImage(img.plate_bronze, x0 - 4, y0 - py, all + px * 2, h + py * 2); ladderSteps(x0 - 4 + px, y0, w, h); } else ladderSteps(x0, y0, w, h);
}
function ladderSteps(x0, y0, w, h) {
  const L = G.bonus ? LADDER_BONUS : LADDER, n = Math.min(7, G.chain || 0) - 1, k = Math.max(0, 1 - (G.t - (G.waveT || 0)) * 4);
  for (const q of [0, 1, 2, 3, 4, 5, 6].sort((a, b) => (a === n) - (b === n))) { const on = q === n, was = q < n, z = on ? 1.2 + 0.2 * k : 1, x = x0 + q * w + w / 2, y = y0 + h / 2; ctx.save(); ctx.translate(x, y); ctx.scale(on ? 1 + 0.12 * k : 1, z); frame(-w / 2 + 1, -h / 2, w - 2, h, on); if (on || was) { ctx.globalAlpha = on ? 0.95 : 0.4; ctx.fillStyle = on ? '#e2571c' : '#7a4a16'; ctx.fillRect(-w / 2 + 4, -h / 2 + 3, w - 8, h - 6); ctx.globalAlpha = 1; } const t = 'X' + L[q]; txt(t, 0, 0, fit(t, w * 0.84, h * 0.7, 6), on ? '#ffffff' : was ? '#ffe45c' : '#9aa4dc', 'center', '#04071f'); ctx.restore(); }
}
function drawBonusPanel() {
  if (G.endPl) return;   
  const R = bonusPanelRect(), pl = img.plate_bronze, lk = cells.reduce((n, c) => n + (c.v === LOCK), 0); { const q = G.lkPrev == null ? lk : G.lkPrev; if (lk < q) G.brokeT = G.t; else if (lk > q) G.brokeT = 0; G.lkPrev = lk; }    
  const plate = (x, y, w, h) => ctx.drawImage(pl, x, y, w, h), Q = lockGoal(lk), H = G.held && G.t - G.held.t < 2.6 ? G.held : null, B = G.brokeMsg && G.t - G.brokeMsg.t < 1 ? G.brokeMsg : null;
  let y = R.y; const one = (h, t, c) => { plate(R.x, y, R.w, h); txt(t, R.x + R.w / 2, y + h / 2 + 1, fit(t, R.w * 0.78, Math.max(11, h * 0.52), 9), c, 'center', '#04071f'); y += h + 4; };
  one(R.r1, B ? B.s.replace('.', '') : H || G.capHit ? 'FULL STORM' : G.throwN >= 6 ? 'LAST THROW' : `THROW ${Math.max(1, G.throwN || 1)}/6`, '#f4ecd0'); plate(R.x, y, R.w, R.r3); const f = R.r3 * 0.26; txt(`${Math.min(lk, Q.n)} OF ${Q.n} LOCKS`, R.x + R.w / 2, y + R.r3 * 0.34, fit(`${lk} OF ${Q.n} LOCKS`, R.w * 0.74, f, 8), '#f4ecd0', 'center', '#04071f'); { const t = G.capHit ? 'MAX WIN' : H && H.amt != null ? money(H.amt) : Q.v; txt(t, R.x + R.w / 2, y + R.r3 * 0.66, fit(t, R.w * 0.72, f * 1.2, 8), '#ffd34a', 'center', '#04071f'); }
}
function stepped(v) { const b = G.betOf || bet(), c = 10 ** -((money(0).split('.')[1] || '').replace(/\D/g, '').length), s = Math.max(c, Math.floor(Math.min(0.1, b / 10) / c + 1e-6) * c); return Math.round(Math.floor(v / s + 1e-6) * s * 1e8) / 1e8; }    
function winTgt() { return Math.min(Math.round((G.win + (G.winLead || 0) + (G.leadQ || []).reduce((t, q) => t + (G.t >= q[0] ? q[1] : 0), 0)) * 1e6) / 1e6, 25000 * (G.betOf || bet())); }    
const winWaits = () => false;   
function winDisp() { if (!G.busy) { G.winFreeze = null; G.bigV = null; G.winLead = 0; G.leadQ = []; } if (G.big) { G.winFreeze = null; return G.bigV != null ? Math.min(G.win, stepped(G.bigV)) : G.big.from; } else G.bigV = null; if (G.winFreeze != null) return G.winFreeze; const tg = winTgt(); return G.winShow == null || Math.abs(tg - G.winShow) < Math.max(0.005, 0.15 * bet()) ? tg : Math.min(tg, stepped(G.winShow)); }    
function drawHud() {
  const im = G.big || coverOn() || (Lo.land && G.tk > 0) ? null : img.logo; if (im) { const L = Lo.logo, h = L.h, w = h * im.width / im.height; ctx.drawImage(im, L.x - w / 2, L.y, w, h); }
  const lad = G.bonus ? LADDER_BONUS : LADDER, bx = Lo.bx, bw = Lo.cell * COLS * (Lo.xw || 1), by = Lo.by + Lo.cell * ROWS;
  if (Lo.portrait) {
    
    if (!(G.bonus && LoT && !Lo.mini)) { const SW = G.signWin && G.t - G.signWin.f < 0.1 ? G.signWin : null, cx = Lo.land ? (G.bonus ? bonusPanelRect().x + bonusPanelRect().w / 2 : Lo.bx + Lo.cell * COLS * (Lo.xw || 1) + 14 + Math.min(Lo.sw * 0.4, H * 0.3) / 2) : (G.bonus ? W - 58 : W * 0.79), cy = Lo.land ? (G.bonus ? bonusPanelRect().y + bonusPanelRect().h + Math.min(H * 0.11, Lo.cell * 1.3) : Lo.mini ? 22 : Lo.by + Math.min(H * 0.085, Lo.cell * 1.05)) : G.bonus && Lo.portrait ? Lo.by - Lo.chipH - 72 : Math.max(H * 0.1, Lo.by - Lo.chipH - 42); let fx = 1, face = 'wave';
      if (SW) { const t = SW.t; if (t < 0.14) fx = Math.cos(t / 0.14 * Math.PI / 2); else if (t < 0.28) { face = 'win'; fx = Math.sin((t - 0.14) / 0.14 * Math.PI / 2); } else if (t < 1.1) face = 'win'; else if (t < 1.24) { face = 'win'; fx = Math.cos((t - 1.1) / 0.14 * Math.PI / 2); } else fx = Math.sin(Math.min(1, (t - 1.24) / 0.14) * Math.PI / 2); }
      if (G.bonus && !Lo.land) { face = 'wave'; fx = 1; }    
      const thr = null;
      if (face === 'win' && img.plate_bronze) { const pl = img.plate_bronze, pw0 = Math.min(Lo.sw * 0.4, H * 0.3), pw2 = SW && SW.s ? Lo.land ? Math.min(Math.max(Lo.mini ? 122 : 150, pw0 * 1.25), G.bonus || W / H >= 1.5 ? 1e9 : W - reelX(COLS) - 20) : Math.min(Lo.sw - 16, pw0 * 1.5) : pw0, ph2 = Math.max(Lo.mini ? 40 : Lo.land ? 54 : 0, pw0 * pl.height / pl.width * 1.25 * (pw2 > pw0 ? 1.1 : 1)), f2 = Math.max(15, pw0 * 0.13), cxw = Lo.land ? (G.bonus ? cx : Lo.bx + Lo.cell * COLS * (Lo.xw || 1) + 14 + pw2 / 2) : Math.min(cx, W - pw2 / 2 - 6); ctx.save(); ctx.globalAlpha = Math.min(1, fx * 1.3); ctx.translate(cxw, cy + 2 - (1 - fx) * 8);  ctx.drawImage(pl, -pw2 / 2, -ph2 / 2, pw2, ph2); txt(SW.tx, 0, SW.s ? -ph2 * 0.18 : 0, fit(SW.tx, pw2 * (Lo.mini ? 0.7 : 0.78), Lo.mini ? ph2 * 0.26 : f2 * 1.1, 7), '#f4ecd0', 'center', '#04071f'); const ss = SW.s && /X\d+ = /.test(SW.s) && fit(SW.s, pw2 * 0.75, 20, Lo.mini ? 8 : 10) <= (Lo.mini ? 8 : 10) && ctx.measureText(SW.s).width > pw2 * 0.75 ? SW.s.slice(SW.s.indexOf('= ')) : SW.s;   if (ss) txt(ss, 0, ph2 * 0.2, fit(ss, pw2 * 0.75, Lo.mini ? ph2 * 0.36 : Math.max(20, f2 * 1.4), 7), '#ffe45c', 'center', '#04071f'); ctx.restore(); }
      else if (G.chain > 0) drawLadder(cx, cy);
      else if (thr && img.plate_bronze) { const pl = img.plate_bronze, f2 = Math.max(15, Lo.sw * 0.04); ctx.font = `${f2}px ${FONT}`; const pw2 = Math.min(Lo.sw * 0.62, ctx.measureText(thr).width + f2 * 2.4), ph2 = pw2 * pl.height / pl.width * 1.1; ctx.drawImage(pl, cx - pw2 / 2, cy - ph2 / 2, pw2, ph2); txt(thr, cx, cy + 1, f2, '#f4ecd0', 'center', '#04071f'); } }
    if (G.locks >= 0 && (G.bonus || G.locks > 0) && !Lo.portrait) { const pl = img.plate_bronze, pw = Lo.land ? Math.max(84, Lo.cell * 2.1) : Math.max(92, W * 0.27), ph2 = pw * pl.height / pl.width, px = Lo.land ? Lo.bx + Lo.cell * COLS * (Lo.xw || 1) + 14 : 8, py = Lo.land ? Lo.by + Math.min(H * 0.3, Lo.cell * 2.6) : Lo.logo.y + Lo.logo.h + 6; ctx.drawImage(pl, px, py, pw, ph2); const lk = G.bonus ? cells.reduce((n, c) => n + (c.v === LOCK), 0) : G.locks; if (lk !== G.lkPrev) { G.lkPrev = lk; G.lkT = G.t; } const lp = Math.max(0, 1 - (G.t - (G.lkT || -9)) * 2.5); ctx.save(); ctx.translate(px + pw / 2, py + ph2 / 2); ctx.scale(1 + 0.25 * lp, 1 + 0.25 * lp); txt(`LOCKS ${lk}`, 0, 0, Math.max(14, ph2 * 0.38), lp > 0.2 ? '#fff6b0' : '#ffd34a', 'center', '#04071f'); ctx.restore(); }
    if (Lo.portrait && G.bonus && !(LoT && !Lo.mini) && G.locks >= 0 && img.plate_bronze && !(G.bdrop != null && G.bdrop < 1) && !(Lo.land && eyeBoltOn())) drawBonusPanel();
  } else {
    
    const S = Lo.side, w = Math.min(S.w, Lo.cell * 2.2), x = S.x + (S.w - w) / 2, mr = menuRect(), ty0 = x + w > mr.x - 4 && !REPLAY ? Math.max(Lo.by, mr.y + mr.h + 4) : Lo.by, rowH = Math.min(Lo.cell * 0.62, (Lo.cell * ROWS - (ty0 - Lo.by)) / (lad.length + 2.4), (H - Lo.barH - 60 - (ty0 - Lo.by)) / (lad.length + 2));
    frame(x, ty0, w, rowH * (lad.length + 2.4), false);
    { const t = G.bonus ? 'STORM LADDER' : 'WAVE LADDER'; txt(t, x + w / 2, ty0 + rowH * 0.62, fit(t, w * 0.8, Math.max(9, rowH * 0.42), 7), '#aab6ff'); }
    lad.forEach((m, k) => { const y = ty0 + rowH * (k + 1.45), on = G.chain === k + 1 || (G.chain > lad.length && k === lad.length - 1); if (on) { ctx.fillStyle = 'rgba(233,195,74,0.5)'; ctx.fillRect(x + w * 0.1, y - rowH * 0.38, w * 0.8, rowH * 0.92); } txt(`WAVE ${k + 1}`, x + w * 0.16, y + rowH * 0.15, fit('WAVE 7', w * 0.45, Math.max(8, rowH * 0.42), 6), on ? '#fff' : '#aab6ff', 'left'); txt(`x${m}`, x + w * 0.86, y + rowH * 0.15, fit('x25', w * 0.26, Math.max(9, rowH * 0.55), 6), on ? '#ffe45c' : '#f4ecd0', 'right'); });
    if (G.locks >= 0 && (G.bonus || G.locks > 0)) txt(`LOCKS ${G.locks}`, x + w / 2, ty0 + rowH * (lad.length + 1.9), Math.max(10, rowH * 0.55), '#ff8a4a');
  }
  if (G.endPl) { const E = G.endPl, a = G.t - E.t0, k = easeOut(Math.min(1, a / 0.22)), al = Math.min(1, a * 6) * Math.max(0, Math.min(1, (E.d - a) * 4)), pl = img.plate_bronze; if (pl && al > 0) { const bw = Lo.cell * COLS * (Lo.xw || 1), pw = Math.min(Lo.land ? bw * 1.12 : bw * 0.92, 420), ph = pw * pl.height / pl.width * 2.05, cx = Lo.bx + bw / 2, cy = Lo.by + Lo.cell * ROWS * 0.47, tx = money(E.amt), p2 = 1 + 0.12 * Math.max(0, 1 - Math.abs(a - 0.42) * 7); ctx.save(); ctx.globalAlpha = al; ctx.translate(cx, cy); ctx.scale(0.8 + 0.2 * k, 0.8 + 0.2 * k); ctx.drawImage(pl, -pw / 2, -ph / 2, pw, ph);
    const f1 = fit('STORM TEMPLE', pw * 0.62, ph * 0.15, 8); txt('STORM TEMPLE', 0, -ph * 0.24, f1, '#ffe45c', 'center', '#04071f'); txt(say('6 THROWS, TOTAL'), 0, -ph * 0.07, fit(say('6 THROWS, TOTAL'), pw * 0.6, ph * 0.11, 7), '#f4ecd0', 'center', '#04071f'); if (a > 0.32) { ctx.scale(p2, p2); const f = fit(tx, pw * 0.64, ph * 0.27, 9); if (E.grin) metalText(tx, 0, ph * 0.15, f, 1); else txt(tx, 0, ph * 0.15, f, '#fff2b0', 'center', '#04071f'); } ctx.restore(); } if (a > E.d) G.endPl = null; }    
  const c = G.callout && !coverOn() && !(G.big && G.callout.big && G.big.to != null) ? G.callout : null; if (c) {
    c.t += FT / 60; const u = Math.min(1, c.t / 0.25), a = c.t > c.d - 0.3 ? Math.max(0, (c.d - c.t) / 0.3) : 1;
    if (c.t > c.d) G.callout = null;
    else if (!(c.lk && Lo.portrait)) {    
      const BW = Lo.cell * COLS * (Lo.xw || 1), BH = Lo.cell * ROWS, cx = Lo.bx + BW / 2, k = easeOut(u), pe = c.pl && img['pl_' + c.pl];
      const ph = Math.min(BH * 0.25, BW * 0.4) * (0.6 + 0.4 * k), fs = Math.min(BW * 0.13, BH * 0.075) * (c.big ? 1.1 : 0.8) * (0.8 + 0.2 * k);
      const fz0 = fit(say(c.s), BW * 0.92, fs, 10), cy = c.pl === 'entry' ? Lo.by + BH * 0.5 : pe ? Lo.by + BH * 0.03 + fz0 * 1.3 + ph / 2 : Lo.by + BH * 0.45;   
      ctx.save(); ctx.globalAlpha = a;
      let plate = false; if (Lo.portrait && c.s && c.s.startsWith('THROW')) { plate = true; } else if (Lo.portrait && c.big && img.plate_bronze && c.pl !== 'entry') { const pl = img.plate_bronze, pw = BW * 0.94 * (0.7 + 0.3 * k), pH = pw * pl.height / pl.width * (c.lk ? 1.45 : 1), py = Lo.by + BH * 0.52; ctx.save(); ctx.translate(cx, py); ctx.rotate(Math.sin(c.t * 7) * 0.015 * (1 - u)); ctx.drawImage(pl, -pw / 2, -pH / 2, pw, pH); ctx.restore(); const nm = c.pre && c.t < 1.0 ? c.pre : c.s, wf = fit(say(nm), pw * 0.62, pH * (c.lk ? 0.2 : 0.3), 10); txt(say(nm), cx, py - pH * (c.lk ? (c.amt == null ? 0.11 : 0.2) : 0.2), wf, '#f4ecd0', 'center', '#04071f'); if (c.go && c.goT == null) c.goT = c.t; const sk = c.lk ? (c.goT == null ? -1 : c.t - c.goT) : c.t - (c.pre ? 1.4 : 0.55); if (c.lk) { const nn = c.lk; txt(c.amt == null ? `${nn} LOCKS: MAX WIN` : `${nn} LOCKS HELD`, cx, py + pH * (c.amt == null ? 0.12 : 0.01), fit(`${nn} LOCKS: MAX WIN`, pw * 0.7, pH * 0.19, 10), '#ffe45c', 'center', '#04071f'); } if (c.amt != null && sk >= 0) { if (!c.stamped) { c.stamped = true; shake(c.big && G.big ? 20 : 12); G.flash = Math.max(G.flash, 0.5); sfx('land', 1, 0.8); } const st = 1 + 0.8 * Math.pow(Math.max(0, 1 - sk / 0.16), 2); ctx.save(); ctx.translate(cx, py + pH * (c.lk ? 0.22 : 0.17)); ctx.scale(st, st); txt(money(c.amt), 0, 0, fit(money(c.amt), pw * 0.62, Math.min(pH * (c.lk ? 0.21 : 0.36), BW * 0.1), 7), '#fff2b0', 'center', '#04071f'); ctx.restore(); } plate = true; }
      if (!plate && Lo.portrait && img.plate_bronze && (!pe || c.pl === 'entry')) { const pl = img.plate_bronze, tw = say(c.s), f2 = Math.max(18, Math.min(fz0 * 0.8, Lo.sw * 0.075)); ctx.font = `${f2}px ${FONT}`; const pw2 = Math.min(Lo.sw * 0.92, ctx.measureText(tw).width + f2 * 2.6), ph3 = pw2 * pl.height / pl.width * 1.05; ctx.save(); ctx.translate(cx, cy); ctx.rotate(Math.sin(c.t * 7) * 0.012 * (1 - u)); ctx.drawImage(pl, -pw2 / 2, -ph3 / 2, pw2, ph3); ctx.restore(); txt(tw, cx, cy + 1, f2, '#f4ecd0', 'center', '#04071f'); plate = true; }
      if (!plate && pe) { const pw = ph * pe.width / pe.height, wob = Math.sin(c.t * 7) * 0.02 * (1 - u); ctx.save(); ctx.translate(cx, cy); ctx.rotate(wob); ctx.drawImage(pe, -pw / 2, -ph / 2, pw, ph); ctx.restore(); }
      const ty = pe ? Lo.by + BH * 0.03 + fz0 * 0.65 : cy, fz = fz0;
      if (!plate) { txt(say(c.s), cx, ty + fz * 0.07, fz, '#e9a826', 'center', '#04071f'); txt(say(c.s), cx, ty, fz, '#f4ecd0', 'center', '#04071f'); }   
      ctx.restore();
    }
  }
  if (G.note && Lo.portrait) { const age = G.t - G.note.t; if (age > (G.note.d || 2.2)) G.note = null; else if (img.plate_bronze) { const pl = img.plate_bronze, ln = G.note.s.split('|'), f2 = Math.max(Lo.mini ? 11 : 15, Lo.sw * 0.04) * (ln.length > 2 ? 1.3 : /^(TOTAL WIN|KEEP)/.test(G.note.s) ? 1.6 : 1.12); ctx.font = `${f2}px ${FONT}`; const tw0 = Math.max(...ln.map((l) => ctx.measureText(l).width)), pw2 = Math.min(Lo.sw * 0.94, tw0 / 0.72), f3 = Math.min(f2, f2 * pw2 * 0.74 / tw0), ph2 = pw2 * pl.height / pl.width * (ln.length > 4 ? 2.45 : ln.length > 3 ? 2 : ln.length > 2 ? 1.7 : ln.length > 1 ? 1.4 : 1.05), cx2 = Lo.cx, cy2 = Lo.by + Lo.cell * ROWS * 0.5; ctx.save(); ctx.globalAlpha = Math.min(1, age * 5) * Math.max(0, Math.min(1, ((G.note.d || 2.2) - age) * 3)); ctx.drawImage(pl, cx2 - pw2 / 2, cy2 - ph2 / 2, pw2, ph2); const tw = /^(TOTAL WIN|KEEP)/.test(G.note.s); ln.forEach((l, q) => txt(l, cx2, cy2 + (q - (ln.length - 1) / 2) * f3 * (tw ? 1.15 : 1.25), tw ? (q ? fit(l, pw2 * 0.72, f3 * 1.3, 9) : f3 * 0.74) : f3, q ? '#f4ecd0' : '#ffe45c', 'center', '#04071f')); ctx.restore(); } }
  if (G.toast) { G.toast.t += FT / 60; if (G.toast.t > (G.toast.d || 2.4)) G.toast = null; else if (G.toast.s !== 'PICK A REEL') { const pl = img.plate_bronze, tw = Math.min(Lo.land ? Math.max(Lo.cell * COLS * (Lo.xw || 1), 200) : W * 0.94, 420), th = tw * 0.2, tx = Lo.land ? Lo.bx + Lo.cell * COLS * (Lo.xw || 1) / 2 : W / 2, ty = Lo.by + Lo.cell * 2; if (pl) ctx.drawImage(pl, tx - tw / 2, ty - th / 2, tw, th); { const L = G.toast.s.split('|'); L.forEach((l, i) => txt(l, tx, ty + (i - (L.length - 1) / 2) * th * 0.24, fit(l, tw * 0.74, th * (L.length > 1 ? 0.2 : 0.3), 7), '#ffe45c', 'center', '#04071f')); } } }
  if (G.busy && !G.bonus && !G.replay && G.reel >= 0 && !G.big && !coverOn() && (G.priceM || 1) <= 2.5 && Lo.portrait && !(Lo.mini && G.signWin && G.t - G.signWin.f < 0.1)) {   
    const t = say(`REEL ${G.reel + 1}: ${PICKSTYLE[G.reel]}`), fs = Lo.mini ? 9 : Math.max(11, Math.min(14, Lo.cell * 0.2)); ctx.font = `${fs}px ${FONT}`; const w = ctx.measureText(t).width + fs * 1.6, h = fs * 2, x = W - w - 6, y = 4 + (G.special === 'STORM' && !Lo.land ? 32 : 0); frame(x, y, w, h, false); txt(t, x + w / 2, y + h / 2, fs, '#f4ecd0', 'center', '#04071f');
  }
  if (G.special === 'STORM' && !G.bonus && !G.big && !coverOn() && !Lo.mini) {   
    const t = say(G.bonus ? ((G.special || '')[0] === 'T' ? 'TRIDENTS' : 'BOLTS') + ' FROM 8, REST FROM 9' : G.special === 'TEMPLE_BUY' ? 'STORM TEMPLE'   : 'ANTE ON: ' + money(bet() * 2.5)), fs = Lo.mini ? 10 : Lo.land ? Math.max(12, Math.min(22, H * 0.024)) : Lo.portrait ? (H < 760 ? 11 : 14) : Math.max(10, Math.min(15, Lo.cell * 0.26)); const fz = !G.bonus && !Lo.land ? fit(t, menuRect().x - Lo.logo.x - Lo.logo.h * 1.02 - 6 - fs * 1.6, fs, 7) : G.bonus ? fit(t, Lo.land ? W * 0.4 : W - Lo.logo.x - Lo.logo.h * 1.05 - 30, Lo.land && !Lo.mini ? Math.min(20, H * 0.026) : fs, 7) : fs; ctx.font = `${fz}px ${FONT}`; const w = ctx.measureText(t).width + fz * 1.6, h = fz * 2;
    const x = Lo.land ? G.bonus ? Math.round(W - w - 6) : Math.round(menuRect().x - w - 8) : Lo.portrait ? G.bonus ? Math.round(W - w - 6) : Math.round(Math.max(Lo.logo.x + Lo.logo.h * 1.02, menuRect().x - w - 6)) : Lo.bx + Lo.cell * COLS * (Lo.xw || 1) / 2 - w / 2, y = Lo.portrait ? 4 : Lo.by + Lo.cell * ROWS + 2; frame(x, y, w, h, true); txt(t, x + w / 2, y + h / 2, fz, '#ffe45c', 'center', '#04071f');
  }
}


const MODES = [
  { id: null, name: 'STANDARD', mult: 1, line: 'PICK YOUR REEL, THEN STRIKE' },
  { id: 'STORM', name: 'STORM ANTE', mult: 2.5, line: 'MORE CHANCE OF STORM TEMPLE. STAYS ON' },
  { id: 'TEMPLE_BUY', name: 'BUY STORM TEMPLE', mult: 60, line: 'START IN THE BONUS WITH 3 LOCKED TILES', once: true, lv: '10 LOCKS THAT SURVIVE HIS THROW PAY 2,000X, 11 PAY 6,000X, 12 PAY 25,000X' },
  { id: 'TEMPLE_MAX', name: 'BUY TEMPLE MAX', mult: 200, line: 'START IN THE BONUS WITH 5 LOCKED TILES', once: true, lv: '12 LOCKS THAT SURVIVE HIS THROW PAY 2,000X, 13 PAY 6,000X, 14 PAY 25,000X' },
];

const PAYTAB = [
  ["B1",[[4,4,4,4],[5,5,6,6],[7,8,8,10],[11,13,14,18],[null,28,null,null],[null,null,null,null]]],
  ["B2",[[4,4,4,5],[5,6,6,7],[8,8,9,11],[12,14,15,19],[null,30,null,null],[null,null,null,null]]],
  ["B3",[[4,4,4,4],[5,6,6,7],[7,8,9,10],[12,13,15,19],[null,null,null,null],[null,null,null,null]]],
  ["B4",[[5,5,6,7],[8,8,9,10],[11,12,13,15],[18,20,22,27],[null,null,null,null],[null,null,null,null]]],
  ["B5",[[5,5,6,7],[8,8,9,10],[11,12,13,15],[18,20,22,27],[38,null,null,null],[null,null,null,null]]],
  ["A1",[[11,11,12,13],[15,16,17,19],[21,23,25,29],[34,38,42,53],[null,84,null,null],[null,null,null,null]]],
  ["A2",[[10,10,11,12],[15,16,17,19],[21,23,25,29],[33,37,42,52],[null,null,null,62],[null,null,null,null]]],
  ["A3",[[10,10,11,11],[13,14,15,17],[19,21,23,27],[31,34,38,48],[null,null,null,null],[null,null,null,null]]],
  ["A4",[[15,15,17,18],[21,23,24,27],[30,33,36,43],[49,55,61,76],[106,null,null,null],[null,null,null,null]]],
  ["A5",[[16,16,17,19],[22,23,25,28],[31,34,38,44],[50,56,63,78],[null,null,null,null],[null,null,null,null]]],
  ["T1",[[27,27,30,33],[38,41,43,49],[54,60,65,76],[null,98,109,136],[null,null,null,163],[null,null,null,null]]],
  ["T2",[[33,33,37,40],[47,50,53,60],[67,73,80,93],[107,120,134,167],[null,null,null,200],[null,null,null,null]]],
  ["T3",[[51,51,56,62],[72,77,82,92],[103,113,123,144],[164,null,205,257],[null,null,null,308],[null,null,null,null]]],
  ["T4",[[76,76,83,91],[106,114,121,137],[152,167,182,212],[243,273,null,379],[null,null,null,455],[null,null,null,null]]],
  ["T5",[[80,80,88,96],[112,120,127,143],[159,175,191,223],[null,null,319,398],[null,null,null,478],[null,null,null,null]]],
  ["TB",[[35,35,38,42],[49,52,56,63],[70,77,84,98],[112,126,null,174],[null,null,null,209],[null,null,null,314]]],
  ["TM",[[125,125,138,150],[175,188,201,226],[251,276,301,351],[null,451,null,627],[null,null,null,752],[null,null,null,1128]]]
];
function payPage(key, title, from8) { const t = PAYTAB.find((q) => q[0] === key)[1], n = ['9', '10 TO 11', '12 TO 14', '15 TO 17', '18 TO 20', '21+']; return [title, ['PAYS AT X1, TIMES YOUR BET.', 'COUNT | COLUMN LYRE | WREATH HELMET | TRIDENT | BOLT', ...t.map((r, k) => r.every((v) => v == null) ? null : n[k] + ' | ' + r.map((v) => v == null ? '-' : (v / 10).toFixed(1) + 'X').join(' | ')).filter(Boolean), key[0] === 'T' ? 'A DASH NEVER COMES UP. IN A FULL STORM THE BOLTS PAY ITS PRIZE, NOT THESE PAYS.' : 'A DASH, OR A GROUP LARGER THAN SHOWN: NEVER COMES UP.', ...(from8 ? [`8 ${from8} PAY THE SAME AS 9.`] : [])]]; }
const RULES = [
  ['THE RESULT', ['THE RESULT OF EVERY ROUND IS SET WHEN YOU BET. EACH REEL PLAYS DIFFERENTLY, AND EVERY REEL RETURNS 96.50%.', 'LIGHTNING STRIKES YOUR REEL EVERY ROUND, BEFORE THE FIRST WAVE. NOTHING ON THE BOARD CAN BE TOUCHED OR MOVED.', 'SKIP AND TURBO ONLY MAKE THE SAME ROUND PLAY FASTER. THEY NEVER CHANGE WHAT YOU WIN.']],
  ['HIS FIRST STRIKE', ['REEL | PIECES | BOLT | LOCK', '1 | 3 | 49% | 6%', '2 | 2 | 37% | 4%', '3 | 2 | 31% | 3%', '4 | 1 | 24% | 4%', '5 | 1 | 21% | 1%', 'PIECES: HOW MANY OF YOUR REEL HE STRIKES IN EVERY ROUND. BOLT AND LOCK: HOW OFTEN A STRUCK PIECE BECOMES ONE. OTHERWISE IT BECOMES ANY OTHER PIECE.', 'REELS 4 AND 5 GET FEWER STRIKES AND FEWER STORMS, BUT THEIR WINS ARE LARGER. A STORM BONUS PAYS ON AVERAGE 35X ON REEL 1, 45X ON REEL 2, 68X ON REEL 3, 108X ON REEL 4 AND 136X ON REEL 5. THESE AVERAGES INCLUDE THE RARE TOP PRIZES. HALF OF ALL STORM BONUSES PAY NO MORE THAN 22X, 30X, 45X, 74X AND 105X. NINE COLUMNS IN A NORMAL ROUND PAY 0.4X ON REELS 1 TO 3 AND 0.5X ON REELS 4 AND 5.', 'MORE BOLTS HELP BOLTS PAY. LOCKED TILES OPEN STORM TEMPLE. WITH THE STORM ANTE THE SHARES ARE NEARLY THE SAME.']],
  ['HOW IT PAYS', ['THE BOARD IS 5 COLUMNS BY 6 ROWS. A PIECE PAYS WHEN 9 OR MORE OF IT ARE ANYWHERE ON THE BOARD. A LOCKED TILE IS NOT A BOLT AND NEVER COUNTS AS ONE. EACH WIN SHOWS ITS COUNT, FOR EXAMPLE 9 HELMETS. BOLTS PAY FROM 8 ON REELS 1 TO 3 AND FROM 9 ON REELS 4 AND 5.', 'PAYING PIECES POP, THE REST FALL AND NEW ONES DROP IN. EACH WAVE PAYS MORE: THE LADDER IN THE BASE GAME IS X1, X1, X2, X2, X3, X3, X4.']],
  ['STORM TEMPLE', ['3 OR MORE LOCKED TILES WHEN THE WAVES END OPEN STORM TEMPLE: 6 STRIKES ON ONE BOARD; MORE CANNOT BE WON. LIGHTNING HITS, FORKS TO THE LOCKED TILES AND TURNS THEM INTO BOLTS, THEN WAVES PAY.', 'IN THE STORM TEMPLE PIECES PAY MORE THAN IN A NORMAL ROUND: THE PAY TABLES SHOW EVERY PAY. INSIDE THE STORM TEMPLE OF A PICKED REEL, BOLTS PAY FROM 8 AND EVERYTHING ELSE FROM 9. IN THE BOUGHT TEMPLES THE TRIDENT PAYS FROM 8 AND EVERYTHING ELSE FROM 9.', 'EVERY PAY IS ROUNDED TO 0.1X ONCE AT X1 AND THEN MULTIPLIED, SO X2 PAYS EXACTLY DOUBLE, X3 EXACTLY TRIPLE AND SO ON.', 'IN THE BONUS THE LADDER IS DIFFERENT: X1, X2, X4, X6, X10, X15, X25, AND IT RESTARTS AT X1 EVERY STRIKE.']],
  ['FULL STORM', ['WITH ENOUGH LOCKED TILES AT A STRIKE, EVERY FREE CELL BECOMES A BOLT. SEE THE TABLE FOR HOW MANY LOCKS. THE COUNT IS TAKEN AS HIS THROW LANDS, BEFORE ITS WAVES. A LEVEL PAYS ONCE, AND LOWER LEVELS NO LONGER PAY AFTER A HIGHER ONE. EACH LEVEL PAYS ONCE PER STORM TEMPLE. THE MAXIMUM WIN IS 25,000X YOUR BET.']],
  ['MODES', ['MODE | COST | RTP | MAX WIN', 'BASE (ANY OF THE 5 REELS) | 1X | 96.50% | 25,000X', 'STORM ANTE (ANY REEL) | 2.5X | 96.50% | 25,000X', 'BUY STORM TEMPLE | 60X | 96.50% | 25,000X', 'BUY TEMPLE MAX | 200X | 96.50% | 25,000X', 'A BOUGHT STORM TEMPLE ALWAYS PAYS SOMETHING.', 'STORM ANTE: EVERY STRIKE COSTS 2.5X YOUR BET, AND STORM TEMPLE COMES MORE OFTEN.', 'BUY STORM TEMPLE: 60X YOUR BET. STORM TEMPLE OPENS AT ONCE WITH 3 LOCKED TILES.', 'BUY TEMPLE MAX: 200X YOUR BET. STORM TEMPLE OPENS AT ONCE WITH 5 LOCKED TILES.', 'THE ODDS ON THE REEL PLATE ARE AVERAGES. EVERY SPIN IS INDEPENDENT OF THE ONES BEFORE IT.', '100X MEANS 100 TIMES YOUR BET, ALSO WITH THE STORM ANTE.', 'THE REEL YOU PICK CHANGES HOW OFTEN THINGS HAPPEN, NEVER THE RETURN: EVERY REEL RETURNS 96.50%.']],
  ['FULL STORM LEVELS', ['LOCKS IN HIS THROW | 2,000X | 6,000X | 25,000X', 'BASE AND STORM ANTE | 9 | 10 | 11+', 'BUY STORM TEMPLE | 10 | 11 | 12+', 'BUY TEMPLE MAX | 12 | 13 | 14+', 'THE TOP LEVEL IS THAT NUMBER OR MORE.']],
  ['WHAT USUALLY HAPPENS', ['HIS THROW CAN BREAK LOCKED TILES. WHEN ENOUGH LOCKS ARE STANDING FOR A LEVEL THAT IS NOT YET PAID, THAT LEVEL USUALLY DOES NOT SURVIVE THE THROW. THE TABLE SHOWS WHAT THE NEXT THROW DOES. OTHER: IT PAYS ANOTHER LEVEL.', 'MODE | PAYS IT | OTHER | NOTHING', 'NORMAL REEL 1 | 19% | 5% | 76%', 'NORMAL REEL 2 | 28% | 6% | 65%', 'NORMAL REEL 3 | 13% | 4% | 82%', 'NORMAL REEL 4 | 17% | 4% | 79%', 'NORMAL REEL 5 | 9% | 4% | 87%', 'STORM ANTE REEL 1 | 14% | 7% | 80%', 'STORM ANTE REEL 2 | 16% | 9% | 74%', 'STORM ANTE REEL 3 | 21% | 5% | 74%', 'STORM ANTE REEL 4 | 29% | 15% | 56%', 'STORM ANTE REEL 5 | 12% | 3% | 85%', 'BUY STORM TEMPLE | 17% | 9% | 74%', 'BUY TEMPLE MAX | 8% | 7% | 85%']],
];
RULES.splice(3, 0, ['PAY TABLES', ['@pay']]);   
const PAYSETS = [['NORMAL', 'B', 'PAYS'], ['ANTE', 'A', 'STORM ANTE PAYS'], ['TEMPLE', 'T', 'TEMPLE PAYS'], ['BUY', 'TB', 'BUY STORM TEMPLE PAYS'], ['BUY MAX', 'TM', 'BUY TEMPLE MAX PAYS']];
function payNow(M) { const k = M.ps || 0, r = M.pr || Math.max(1, G.reel + 1) || 1, [, key, nm] = PAYSETS[k]; return k < 3 ? payPage(key + r, `${nm}: REEL ${r}`, k === 2 || r <= 3 ? 'BOLTS' : '') : payPage(key, nm, 'TRIDENTS'); }
{ const M = RULES.splice(RULES.findIndex((r) => r[0] === 'MODES'), 1)[0], k = M[1].findIndex((q, i) => i && !q.includes(' | ')); RULES.unshift(['MODES', M[1].slice(0, k)], ['ABOUT THE MODES', M[1].slice(k)]); }   
RULES.splice(1, 0, ['CONTROLS', ['1 TO 5 | HE STRIKES THIS REEL FIRST', 'STRIKE | START A ROUND (SPACE BAR)', 'SKIP | THIS ROUND PLAYS FASTER', 'MINUS, PLUS | CHANGE THE BET (ARROWS)', 'TURBO | EVERY ROUND PLAYS FASTER', 'AUTO | 10 TO 100 ROUNDS, OR STOP', 'SOUND | ALL SOUND ON OR OFF (M)', 'BUY BONUS | TWO TEMPLES, STORM ANTE', 'MENU | RULES, PAYS, ALL SOUND', 'YOUR REEL AND MODE CHANGE THE ODDS. NOTHING ELSE CHANGES A RESULT.']]);
RULES.push(['YOUR REEL', ['REEL | BONUS | 100X OR MORE', ...[0, 1, 2, 3, 4].map((q) => `REEL ${q + 1} | 1 IN ${PICKODDS[0][q]} | 1 IN ${PICKODDS[1][q].toLocaleString('en-US')}`), 'WITH THE STORM ANTE:', 'REEL | BONUS | 100X OR MORE', ...[0, 1, 2, 3, 4].map((q) => `REEL ${q + 1} | 1 IN ${PICKODDS[2][q]} | 1 IN ${PICKODDS[3][q].toLocaleString('en-US')}`), 'BONUS: STORM TEMPLE. 100X OR MORE: A ROUND THAT PAYS AT LEAST 100 TIMES YOUR BET. AVERAGES OVER VERY MANY ROUNDS.']]);
RULES.push(['GOOD TO KNOW', ['MALFUNCTION VOIDS ALL WINS AND PLAYS. A CONSISTENT INTERNET CONNECTION IS REQUIRED. IN THE EVENT OF A DISCONNECTION, RELOAD THE GAME TO FINISH ANY UNCOMPLETED ROUNDS. THE EXPECTED RETURN IS CALCULATED OVER MANY PLAYS. THE GAME DISPLAY IS NOT REPRESENTATIVE OF ANY PHYSICAL DEVICE AND IS FOR ILLUSTRATIVE PURPOSES ONLY. WINNINGS ARE SETTLED ACCORDING TO THE AMOUNT RECEIVED FROM THE REMOTE GAME SERVER AND NOT FROM EVENTS WITHIN THE WEB BROWSER. TM AND © 2026 REELBIT.', 'THE RETURN OF 96.50% IS AN AVERAGE OVER A VERY LARGE NUMBER OF ROUNDS.']]);
function wrap(str, maxW, size) { ctx.font = `${size}px ${FONT}`; const out = []; let line = ''; for (const w of str.split(' ')) { const t = line ? line + ' ' + w : w; if (ctx.measureText(t).width > maxW && line) { out.push(line); line = w; } else line = t; } if (line) out.push(line); return out; }
function menuBtn(mh, id, label, x, y, w, h, hot, col = '#fff', red = false) { frame(x, y, w, h, hot); if (red && img.bar_buttons) { const e = Math.max(4, h * 0.13); ctx.drawImage(img.bar_buttons, 790, 190, 130, 110, x + e, y + e, w - 2 * e, h - 2 * e); }    
  const fs = fit(label, w * 0.84, Math.max(10, h * 0.42), 8); txt(label, x + w / 2, y + h / 2, fs, col, 'center', '#04071f'); mh.push({ id, x, y, w, h, m: 1 }); }
function menuRect() { if (Lo.land && !Lo.mini) { const st = stage(), h = Math.max(26, Math.min(44, H * 0.06)), w = h * 2.3; return { x: st.x + st.w - w - 16, y: 16, w, h }; } const h = Math.max(24, Math.min(44, Math.min(W, H) * 0.06)), w = h * 2.3; return { x: W - w - 6, y: 6, w, h }; }
function drawSound() {    
  if (G.big) return;   
  const dk = Lo.land && !Lo.mini, h = Lo.mini ? 18 : Lo.land ? Math.max(22, Math.min(32, H * 0.045)) : 24, w = h * (Lo.mini ? 2.3 : 2.55), tb = Lo.land && G.tk > 0 && LoT && !G.big && !dk, x = dk ? (!(G.tk > 0) ? LoN.logo.x - w / 2 : stage().x + stage().w - w - 16) : tb ? (Lo.mini ? W - w - 6 : LoT.T.k * 913 + 10) : Lo.land ? 5 : 6, mx = (G.big && G.big.name === 'MAX WIN') || (Lo.land && G.tk > 0 && !dk), y = dk && G.tk > 0 ? 16 : tb && Lo.mini ? 28 : mx ? (Lo.land ? Lo.sky : H - Lo.barH) - h - 10 : (Lo.logo ? Lo.logo.y + Lo.logo.h : 40) + (Lo.mini ? 3 : 5), im = img.s1, t = muted ? 'OFF' : 'ON';
  ctx.save(); frame(x, y, w, h, !muted); if (im) { const z = h * 1.18; ctx.globalAlpha = muted ? 0.45 : 1; ctx.drawImage(im, x + h * 0.12, y + h / 2 - z / 2, z, z); ctx.globalAlpha = 1; } txt(t, x + w * 0.72, y + h / 2, fit(t, w * 0.42, h * 0.56, 7), muted ? '#aab6ff' : '#ffe45c', 'center', '#04071f'); ctx.restore(); if (!G.menu) { const ah = Math.max(44, h); hits.push({ id: 'sound', x: Math.max(0, x - 6), y: y + h / 2 - ah / 2, w: Math.max(44, w + 12), h: ah }); }
}
const modeName = (m) => { const q = /^(BASE|STORM)_REEL(\d)$/.exec(m); return q ? `${q[1] === 'BASE' ? 'BASE' : 'STORM ANTE'}, REEL ${q[2]}` : m === 'TEMPLE_MAX' ? 'BUY TEMPLE MAX' : 'BUY STORM TEMPLE'; };   
function drawReplayStrip() {    
  const r = G.replay, pl = img.plate_bronze, top = Lo.land ? Lo.sky : H - Lo.barH, h = H - top; ctx.fillStyle = '#150b4a'; ctx.fillRect(0, top, W, h); const f = img.bar_land_frame; if (f) { const sc = Math.min(h, 170) / 821, c = 175 * sc, cy = 300 * sc, S = [0, 175, 1545, 1720], T = [0, 300, 521, 821], X = [0, c, W - c, W], Y = [top, top + cy, top + h - cy, top + h]; for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) ctx.drawImage(f, S[i], T[j], S[i + 1] - S[i], T[j + 1] - T[j], X[i], Y[j], X[i + 1] - X[i], Y[j + 1] - Y[j]); } if (!r || !pl) return;
  const pw = Math.min(W * 0.9, Lo.land ? 700 : 480), ph = Math.min(h * 0.82, pw * (Lo.land ? 0.16 : 0.3)), cx = W / 2, cy = top + h / 2; ctx.drawImage(pl, cx - pw / 2, cy - ph / 2, pw, ph); const cm = COST[r.mode] || 1, name = modeName(r.mode), a = 'BET REPLAY: ' + name, b = `TOTAL BET COST ${money(bet() * cm)}`, c = 'WIN ' + money(G.busy ? winDisp() : bet() * r.payoutMultiplier), fs = ph * 0.2;
  txt(a, cx, cy - ph * 0.21, fit(a, pw * 0.7, fs, 7), '#ffe45c', 'center', '#04071f'); txt(b, cx, cy, fit(b, pw * 0.7, fs * 0.85, 7), '#f4ecd0', 'center', '#04071f'); txt(c, cx, cy + ph * 0.22, fit(c, pw * 0.7, fs * 1.15, 8), '#ffffff', 'center', '#04071f'); G.winTarget = { x: cx, y: cy + ph * 0.22 };
}
 
function buyRect() { if (Lo.land && !Lo.mini) { const st = stage(); const w = Math.min(st.w * 0.148, 230), h = w * 1.12; return { x: st.x + st.w * 0.104 - w / 2, y: Lo.sky - h - 16, w, h, tall: true }; }
  if (Lo.mini) return { x: W * 0.106 - 33, y: Lo.sky - 52, w: 66, h: 48 }; if (!Lo.land) { const w = Math.min(124, W * 0.31), mr = menuRect(); if (H < 620) return { x: W - w - 6, y: mr.y + mr.h + 9, w, h: 37, low: true }; return { x: W - w - 6, y: Math.max(44, mr.y + mr.h / 2 + 22) + 8, w, h: 46 }; }
  const w = Math.min(Lo.bx - 18, 230), h = w * 1.12; return { x: (Lo.bx - w) / 2 - 2, y: Lo.by + Lo.cell * ROWS * 0.36, w, h, tall: true };
}
function drawBuyButton() {
  if (G.bonus || G.tk > 0 || G.big || coverOn() || REPLAY || G.down || G.jur.disabledBuyFeature) return; const { x, y, w, h, tall, low } = buyRect(), off = G.busy || G.auto > 0; if (low && off) return; const on = press_.id === 'buy' && !off, im = img.pl_entry; ctx.save(); if (off) ctx.globalAlpha = 0.38; if (on) { ctx.translate(x + w / 2, y + h / 2); ctx.scale(0.95, 0.95); ctx.translate(-x - w / 2, -y - h / 2); }
  frame(x, y, w, h, !off); const z = h * (Lo.mini ? 0.62 : tall ? 0.54 : 1.2); if (im) ctx.drawImage(im, Lo.mini || tall ? x + w / 2 - z * 0.48 : x - z * 0.06, Lo.mini || tall ? y + h * 0.045 : y + h / 2 - z * 0.54, z * 0.96, z);
  if (Lo.mini) { const a = G.special === 'STORM'; txt(a ? 'ANTE ON' : 'BUY', x + w / 2, y + h - 10, a ? 8.5 : 12, '#ffe45c', 'center', '#04071f'); } else if (tall) { const f = fit('BONUS', w * 0.8, h * 0.19, 9); txt('BUY', x + w / 2, y + h * 0.69, f, '#ffe45c', 'center', '#04071f'); txt('BONUS', x + w / 2, y + h * 0.87, f, '#ffffff', 'center', '#04071f'); } else { const tx = x + z * 0.9, tw = w - z * 0.9 - h * 0.24, f = Math.min(fit('BUY', tw, h * 0.4, 9), fit('BONUS', tw, h * 0.4, 9)); txt('BUY', tx + tw / 2, y + h * 0.31, f, '#ffe45c', 'center', '#04071f'); txt('BONUS', tx + tw / 2, y + h * 0.69, f, '#ffffff', 'center', '#04071f'); }
  ctx.restore(); if (!off && !G.menu) hits.push(low ? { id: 'buy', x, y: 52, w, h: 44 } : { id: 'buy', x, y, w, h });
}
function drawMenuButton() {
  if (G.busy || G.menu || REPLAY || G.big) return; const { x, y, w, h } = menuRect(); frame(x, y, w, h, false);
  txt(say('MENU'), x + w / 2, y + h / 2, fit('MENU', w * 0.8, h * 0.5, 9), '#fff', 'center', '#04071f'); { const aw = Math.max(44, w), ah = Math.max(44, h), ay = Math.max(0, y + h / 2 - ah / 2); hits.push({ id: 'menu', x: x + w / 2 - aw / 2, y: ay, w: aw, h: ah }); }
}
function cardStack(cw, ch, k0 = 1) {    
  const asp = Math.max(...[img.pl_entry, img.pl_gold].map((q) => (q ? q.height / q.width : 1))), wide = (t, z) => fit(say(t), cw * 0.8, z, 6), z0 = wide('STORM TEMPLE', Math.min(26, ch * 0.075) * k0), z1 = Math.min(z0 * 0.86, wide('STARTS WITH 5 LOCKS', z0)), z2 = wide('200X YOUR BET', z0 * 1.05), z4 = Math.min(z1 * 1.02, wide('TOP WIN 25,000X', z0 * 0.93)), b = Math.max(26, Math.min(52, ch * 0.135 * k0)), t = Math.min(34, cw * 0.8 / 4.76, ch * 0.1), top = Math.max(12, ch * 0.04), low = Math.max(12, ch * 0.045), H0 = [z0 * 1.2, z1 * 1.3, z2 * 1.3, b, z4 * 1.25, z4 * 1.25], sum = H0.reduce((a, v) => a + v, 0) + t * 0.45, zw = Math.min(cw * 0.76, (ch - top - low - sum - 22) / asp), zh = zw * asp; if (zh < ch * 0.36 && k0 > 0.7) return cardStack(cw, ch, k0 - 0.05); const gap = Math.max(2, Math.min(ch * 0.035, (ch - top - low - sum - zh) / 5)), y = []; let q = top + zh + t * 0.45 + (ch - top - low - sum - zh - gap * 4) * 0.5 + gap * 0.5; H0.forEach((h, k) => { y.push(q + h / 2); q += h + (k === 2 || k === 3 || k === 0 ? gap : k === 1 ? gap * 0.6 : 0); }); return { zw, zh, t, top, b, y, z: [z0, z1, z2, 0, z4] }; }
function drawMenu() {
  const M = G.menu; if (!M) return;
  ctx.save(); ctx.fillStyle = 'rgba(4,7,31,0.82)'; ctx.fillRect(0, 0, W, H); ctx.restore();
  const small = G.menu.p === 'auto' || G.menu.p === 'down', pw = Math.min(W - 12, small ? 460 : 680), ph = Math.min(H - 12, small ? 290 : 560), px = (W - pw) / 2, py = (H - ph) / 2, mh = []; frame(px, py, pw, ph, false);
  const u = Math.min(pw, ph * 1.3), ts = Math.max(13, Math.min(30, ph * 0.065)), bs = Math.max(9, Math.min(17, ph * 0.034)), cmp = ph < 300, bh = cmp ? 22 : Math.max(44, Math.min(48, ph * 0.1)), pad = Math.max(10, pw * 0.04);
  const title = (t) => txt(say(t), W / 2, py + pad + ts * 0.7, fit(say(t), pw * 0.8, ts, 10), '#ffe45c', 'center', '#04071f');
  const bottom = (btns) => { const gap = btns.length > 3 ? (cmp ? 6 : 8) : 10, bw = Math.min(pw * (btns.length > 3 ? 0.225 : 0.3), 190), tot = btns.length * bw + (btns.length - 1) * gap; btns.forEach((b, i) => menuBtn(mh, b[0], say(b[1]), W / 2 - tot / 2 + i * (bw + gap), py + ph - bh - Math.max(pad * 0.8, cmp ? 12 : 19), bw, bh, false, b[2])); };
  if (M.p === 'modes') {
    title('MENU'); const L = [['m_info', 'RULES'], ['m_pays', 'PAY TABLES'], ['m_sound', muted ? 'ALL SOUND: OFF' : 'ALL SOUND: ON'], ['m_buy', G.jur.disabledBuyFeature ? 'STORM ANTE' : 'BUY BONUS']], y0 = py + pad + ts * 1.7, y1 = py + ph - bh - pad * 1.4, two = ph < 430, rows = two ? 2 : 4, g = cmp ? 5 : 10, h = Math.min(two ? 92 : 78, (y1 - y0 - g * (rows - 1)) / rows), w = two ? (pw - pad * 2 - g) / 2 : Math.min(pw * 0.78, 440), yy = y0 + (y1 - y0 - h * rows - g * (rows - 1)) / 2;
    L.forEach(([id, t], k) => menuBtn(mh, id, say(t), two ? px + pad + (k % 2) * (w + g) : W / 2 - w / 2, yy + (two ? k >> 1 : k) * (h + g), w, h, id === 'm_buy', id === 'm_buy' || (id === 'm_sound' && !muted) ? '#ffe45c' : '#fff')); bottom([['m_close', 'CLOSE']]);
  } else if (M.p === 'buy') {    
    title(G.jur.disabledBuyFeature ? 'STORM ANTE' : 'BUY BONUS'); const y0 = py + pad * (cmp ? 0.7 : 1) + ts * (cmp ? 1.3 : 1.55) + (Lo.mini ? 5 : 0), y1 = py + ph - bh - Math.max(pad * (cmp ? 1 : 1.3) + (cmp ? 0 : 3), cmp ? 15 : 28), g = cmp ? 5 : 10, ah = cmp ? 36 : Math.max(58, Math.min(84, (y1 - y0) * 0.2)), ch = y1 - y0 - ah - g, cw = (pw - pad * 1.6 - g) / 2, X = px + pad * 0.8;
    if (!G.jur.disabledBuyFeature) [2, 3].forEach((i, k) => { const q = MODES[i], cost = bet() * q.mult, lock = cost > G.balance + 1e-9, x = X + k * (cw + g), n = k ? 5 : 3, im = k ? img.pl_gold : img.pl_entry, flat = ch < 230, C = (t, yy, f, col, mw) => txt(say(t), x + (flat ? cw * 0.64 : cw / 2), y0 + ch * yy, fit(say(t), cw * Math.min(mw || 1, flat ? 0.5 : 0.74), f, 5), col, 'center', '#04071f');
      frame(x, y0, cw, ch, true); const S0 = flat ? null : cardStack(cw, ch), zw = flat ? cw * 0.25 : S0.zw, zh = im ? zw * im.height / im.width : zw, ix = flat ? x + cw * 0.085 : x + cw / 2 - zw / 2, iy = flat ? y0 + ch * 0.42 - zh / 2 : y0 + S0.top + S0.zh - zh; if (im) ctx.drawImage(im, ix, iy, zw, zh);
      const t = flat ? Math.min(zw * 0.34, zw / (1 + 0.72 * (n - 1))) : S0.t * (n > 3 ? 1 : 1.25), s = img.s6; if (s) for (let a = 0; a < n; a++) ctx.drawImage(s, (flat ? ix + zw / 2 : x + cw / 2) + (a - (n - 1) / 2) * t * (flat ? 0.72 : 0.94) - t / 2, iy + zh - t * 0.55, t, t);    
      if (flat) { const F = Math.min(26, ch * (flat ? 0.15 : 0.062)); C(q.name.replace('BUY ', ''), flat ? 0.18 : 0.53, fit('STORM TEMPLE', cw * (flat ? 0.5 : 0.74), F, 7), '#ffffff'); C(`STARTS WITH ${n} LOCKS`, flat ? 0.34 : 0.605, F * 0.82, '#c9d3ff'); C(`${q.mult}X YOUR BET`, flat ? 0.5 : 0.68, F * 0.92, '#ffe45c');
      { const bw = cw * (flat ? 0.54 : 0.84), bh2 = ch * (flat ? 0.24 : 0.115), bx = x + (flat ? cw * 0.64 : cw / 2) - bw / 2, by = y0 + ch * (flat ? 0.56 : 0.73); frame(bx, by, bw, bh2, true); if (img.bar_buttons && !lock) { const e = Math.max(3, bh2 * 0.12); ctx.drawImage(img.bar_buttons, 790, 190, 130, 110, bx + e, by + e, bw - 2 * e, bh2 - 2 * e); } const tt = lock ? 'BALANCE TOO LOW' : money(cost); txt(say(tt), bx + bw / 2, by + bh2 / 2, fit(say(tt), bw * 0.84, bh2 * 0.62, 7), lock ? '#ff9a6a' : '#ffffff', 'center', '#04071f'); }
      C(`RTP 96.50%${flat ? ', TOP WIN 25,000X' : ''}`, flat ? 0.86 : 0.89, F * (flat ? 0.6 : 0.74), '#c9d3ff', flat ? 0.54 : 0.8); if (!flat) C('TOP WIN 25,000X', 0.94, F * 0.74, '#c9d3ff', 0.8); } else { const y = (k) => y0 + S0.y[k], ln = (t, yy, z, col) => txt(say(t), x + cw / 2, yy, fit(say(t), cw * 0.8, z, 6), col, 'center', '#04071f'); ln(q.name.replace('BUY ', ''), y(0), S0.z[0], '#ffffff'); ln(`STARTS WITH ${n} LOCKS`, y(1), S0.z[1], '#c9d3ff'); ln(`${q.mult}X YOUR BET`, y(2), S0.z[2], '#ffe45c'); const bw = cw * 0.84, bh2 = S0.b, bx = x + cw * 0.08, by = y(3) - bh2 / 2, tt = lock ? 'BALANCE TOO LOW' : money(cost), e = Math.max(3, bh2 * 0.12); frame(bx, by, bw, bh2, true); if (!lock) ctx.drawImage(img.bar_buttons, 790, 190, 130, 110, bx + e, by + e, bw - 2 * e, bh2 - 2 * e); txt(say(tt), bx + bw / 2, by + bh2 / 2, fit(say(tt), bw * 0.84, bh2 * 0.62, 7), lock ? '#ff9a6a' : '#ffffff', 'center', '#04071f'); ln('RTP 96.50%', y(4), S0.z[4], '#c9d3ff'); ln('TOP WIN 25,000X', y(5), S0.z[4], '#c9d3ff'); }
      if (!lock) mh.push({ id: 'm_mode' + i, x, y: y0, w: cw, h: ch, m: 1 }); });
    { const on = G.special === 'STORM', y = G.jur.disabledBuyFeature ? (y0 + y1 - ah) / 2 : y1 - ah, w = pw - pad * 1.6, sw = Math.min(w * 0.3, 150), sh = Math.max(cmp ? 22 : 34, ah * 0.52), sx = X + w - sw - ah * 0.16, sy = y + ah / 2 - sh / 2, f = Math.min(20, ah * 0.27), tw = w - sw - ah * 0.55; ctx.save(); ctx.fillStyle = on ? 'rgba(226,87,28,0.28)' : 'rgba(80,90,200,0.2)'; ctx.fillRect(X, y, w, ah); ctx.restore();
      txt(say('STORM ANTE: MORE STORMS'), X + ah * 0.16, y + ah * 0.32, fit(say('STORM ANTE: MORE STORMS'), tw, f, 7), on ? '#ffe45c' : '#ffffff', 'left', '#04071f'); { const t = say(`${money(bet() * 2.5)} EVERY STRIKE, 2.5X`); txt(t, X + ah * 0.16, y + ah * 0.68, fit(t, tw, f * 0.86, 7), '#c9d3ff', 'left', '#04071f'); }
      frame(sx, sy, sw, sh, on); for (const [k, t] of [[0, 'OFF'], [1, 'ON']]) { const a = !!k === on, cx = sx + sw * (0.27 + 0.46 * k); if (a) { ctx.fillStyle = on ? '#e2571c' : '#3c4488'; ctx.fillRect(cx - sw * 0.21, sy + sh * 0.16, sw * 0.42, sh * 0.68); } txt(t, cx, sy + sh / 2, fit(t, sw * 0.34, sh * 0.5, 7), a ? '#ffffff' : '#8891cc', 'center', '#04071f'); } mh.push({ id: 'm_mode1', x: X, y, w, h: ah, m: 1 }); }
    bottom([['m_close', 'CLOSE']]);
  } else if (M.p === 'auto') {
    title('AUTO'); const N = [10, 25, 50, 100], gp = H < 340 ? 5 : 10, iw = pw - pad * 2, bw4 = (iw - gp * 3) / 4, bh4 = H < 340 ? Math.min(bw4 * 0.72, 40) : Math.max(44, Math.min(bw4 * 0.6, 50)), fs = Math.max(cmp ? 10 : 14, Math.min(20, pw * 0.042)), lh = fs * (cmp ? 1.35 : 1.7), o = M.named = { ...order(), n: M.n }, q = autoSum(M.n, o.amount / API, COST[o.mode]);
    const yb = py + ph - pad * 1.1 - bh4, yt = py + pad * (cmp ? 1.1 : 1.6) + ts * 1.4, mid = (yt + bh4 + yb) / 2;
    N.forEach((n, i) => menuBtn(mh, 'm_n' + n, String(n), px + pad + i * (bw4 + gp), yt, bw4, bh4, M.n === n, M.n === n ? '#ffe45c' : '#fff'));
    [`${M.n} ROUNDS, ${money(q.each)} EACH`, `${money(q.all)} AT MOST`, 'PRESS AUTO TO STOP AT ANY TIME'].forEach((t, i) => txt(say(t), W / 2, mid + (i - 1) * lh, fit(say(t), pw * 0.84, fs, 8), i === 1 ? '#ffe45c' : i ? '#aab6ff' : '#fff', 'center', '#04071f'));
    const b2 = (iw - gp) / 2; menuBtn(mh, 'm_go', say('START'), px + pad, yb, b2, bh4, true, '#fff', true); menuBtn(mh, 'm_close', say('CANCEL'), px + pad + b2 + gp, yb, b2, bh4, false);
  } else if (M.p === 'confirm') {
    const m = MODES[M.i], cost = bet() * m.mult; G.deal = { amount: Math.round(bet() * API), mode: m.id }; const bb = cmp ? 34 : Math.max(50, Math.min(72, ph * 0.13)), yB = py + ph - pad * 1.1 - bb, im = m.once ? img['max_' + (Lo.land ? 'wide' : 'tall') + '_lit'] : img.god_wide, hy = Math.min(ph * (cmp ? 0.34 : ph < 430 ? 0.33 : 0.42), pw * 0.5), e = Math.max(5, pw * 0.014);
    if (im) { const fr = Math.max(5, Math.min(16, Math.min(pw, ph) * 0.17)), q = fr * 0.6, X = px + q, Y = py + q, w = pw - 2 * q, h = hy + e - q, k = Math.max(w / im.width, h / im.height), sw = w / k, sh = h / k; ctx.save(); ctx.beginPath(); ctx.roundRect(X, Y, w, h, [fr * 0.8, fr * 0.8, 0, 0]); ctx.clip(); ctx.drawImage(im, (im.width - sw) / 2, m.once ? Math.min(im.height - sh, im.height * 0.03) : Math.max(0, im.height * 0.36 - sh / 2), sw, sh, X, Y, w, h); ctx.drawImage(strip('foot', [[0, 'rgba(9,12,50,0)'], [1, 'rgba(9,12,50,0.75)']]), X, Y + h * 0.8, w, h * 0.2); ctx.restore();
      ctx.save(); ctx.beginPath(); ctx.rect(px - 2, py - 2, pw + 4, h + q + 2); ctx.roundRect(X, Y, w, h + fr * 2, fr * 0.8); ctx.clip('evenodd'); frame(px, py, pw, ph, false); ctx.restore(); const rl = Math.max(4, Math.min(8, pw * 0.014)); ctx.drawImage(img.bar_mid, 60, 0, 280, 26, X - 1, Y + h - rl / 2, w + 2, rl); }
    const q1 = m.once ? `${m.name} FOR` : `TURN ON ${m.name}?`, q2 = m.once ? `${money(cost)}?` : `${money(cost)} EVERY STRIKE`, f1 = Math.max(cmp ? 13 : 18, Math.min(32, ph * 0.055)), l1 = `${m.mult}X YOUR BET. ` + (m.once ? `STARTS WITH ${m.id === 'TEMPLE_MAX' ? 5 : 3} LOCKS.` : 'MORE STORMS. STAYS ON.'), l2 = cmp || !m.lv ? [] : wrap(say('FULL STORM: ' + m.lv), pw * 0.84, bs * 0.9), ya = py + e + hy, room = yB - pad * 0.5 - ya, H1 = f1 * 1.3 + f1 * 1.75 + bs * 1.7 + l2.length * bs * 1.2; let y = ya + Math.max(0, (room - H1) / 2);
    txt(say(q1), W / 2, y + f1 * 0.65, fit(say(q1), pw * 0.86, f1, 9), '#ffffff', 'center', '#04071f'); y += f1 * 1.3; txt(say(q2), W / 2, y + f1 * 0.87, fit(say(q2), pw * 0.86, f1 * 1.45, 10), '#ffe45c', 'center', '#04071f'); y += f1 * 1.75; txt(say(l1), W / 2, y + bs * 0.75, fit(say(l1), pw * 0.86, bs * 1.1, 8), '#ffffff', 'center', '#04071f'); y += bs * 1.7; l2.forEach((l, k) => txt(l, W / 2, y + (k + 0.5) * bs * 1.2, bs * 0.9, '#aab6ff', 'center', '#04071f'));
    { const g = cmp ? 8 : 14, w = (pw - pad * 2 - g) / 2, k = 1 + 0.07 * Math.max(0, Math.sin(Math.min(1, (G.t - (M.nudge || -9)) / 0.35) * Math.PI)); ctx.save(); ctx.translate(W / 2, yB + bb / 2); ctx.scale(k, k); ctx.translate(-W / 2, -yB - bb / 2); menuBtn(mh, 'm_ok', 'YES', px + pad, yB, w, bb, true, '#fff', true); menuBtn(mh, 'm_back', 'NO', px + pad + w + g, yB, w, bb, false); ctx.restore(); mh.push({ id: 'm_nudge', x: px, y: py, w: pw, h: ph, m: 1, bg: 1 }); }    
  } else if (M.p === 'replay') {
    const r = G.replay, cm = COST[r.mode] || 1, amt = bet(); title('BET REPLAY');
    const rows = [['MODE', modeName(r.mode)], ['BASE BET', money(amt)], ['COST MULTIPLIER', `${cm}x`], ['TOTAL BET COST', money(amt * cm)], ['PAYOUT MULTIPLIER', `${r.payoutMultiplier}x`], ['TOTAL WIN', money(amt * r.payoutMultiplier)]];
    const fs = Math.max(11, Math.min(20, ph * 0.045)), top = py + pad * 2 + ts * 1.8, step = Math.min(fs * 2.2, (ph - (top - py) - bh - pad * 2) / rows.length);
    rows.forEach(([k, v], i) => { const y = top + i * step; txt(say(k), px + pad * 1.6, y, fit(say(k), pw * 0.5, fs, 8), '#aab6ff', 'left', '#04071f'); txt(say(v), px + pw - pad * 1.6, y, fit(say(v), pw * 0.4, fs, 8), i === 5 ? '#ffe45c' : '#fff', 'right', '#04071f'); });
    { const nt = 'THIS IS A REPLAY OF A PREVIOUS ROUND. NO BETS ARE PLACED.', ns = Math.max(8, fs * 0.72); wrap(say(nt), pw * 0.84, ns).slice(0, 2).forEach((l, i, a) => txt(l, W / 2, py + ph - bh - pad * (cmp ? 1.3 : 1.5) - (a.length - 1 - i) * ns * 1.25, ns, '#c9d3ff', 'center', '#04071f')); }
    { const bw = Math.min(pw * 0.6, 260); menuBtn(mh, 'm_rep', M.done ? 'PLAY AGAIN' : 'START REPLAY', W / 2 - bw / 2, py + ph - bh - pad * 0.7, bw, bh, true, '#fff', true); }
  } else if (M.p === 'down') {    
    const T = { session: ['SESSION EXPIRED', 'YOUR SESSION HAS ENDED. NOTHING WAS TAKEN FROM YOUR BALANCE. RELOAD THE GAME; IF THAT DOES NOT HELP, OPEN IT AGAIN FROM THE SITE.'], login: ['CANNOT CONNECT', 'THE GAME SERVER DID NOT ANSWER OR DOES NOT KNOW THIS SESSION. YOUR BALANCE IS READ FROM IT AS SOON AS IT ANSWERS.'], round: ['CONNECTION LOST', 'YOUR ROUND IS SAFE WITH THE GAME SERVER. TRY AGAIN TO SEE IT TO ITS END.'], replay: ['REPLAY NOT FOUND', 'THIS ROUND COULD NOT BE LOADED.'] }[M.why] || ['CANNOT CONNECT', '']; title(T[0]);
    const fs = Math.max(cmp ? 11 : 14, Math.min(22, ph * 0.045)), ls = wrap(say(M.trying ? 'CONNECTING...' : T[1]), pw * 0.8, fs); ls.forEach((l, i) => txt(l, W / 2, py + ph * 0.45 + (i - (ls.length - 1) / 2) * fs * 1.45, fs, '#fff', 'center', '#04071f'));
    const bw = Math.min(pw * 0.6, 260); if (!M.trying) { const h2 = H < 300 ? bh * 1.3 : 50; menuBtn(mh, 'm_retry', M.why === 'session' ? 'RELOAD GAME' : 'TRY AGAIN', W / 2 - bw / 2, py + ph - h2 - pad * 1.1, bw, h2, true, '#fff', true); }
  } else if (M.p === 'rules') {
    const fs = Math.max(10, Math.min(18, ph * 0.04)), y0 = py + pad * 2 + ts * 1.6, pcY = Math.max(pad * 1.5, Math.max(pad * 0.8, cmp ? 12 : 19) + bs * 0.55 + 3), yEnd = py + ph - bh - pcY - Math.max(bs, 10) * 1.3, tw = pw - pad * 2.8, x0 = px + pad * 1.4;
     
    const key = [W, H, say('BET')].join(); if (G.rulesK !== key) { G.rulesK = key; G.rulesP = []; RULES.forEach(([h, ps]) => { if (ps[0] === '@pay') { G.rulesP.push([h, [{ pay: 1 }]]); return; } let pg = [], y = y0, hdr = null; const flush = () => { if (pg.length) G.rulesP.push([h, pg]); pg = []; y = y0; };
      const big = h === 'MODES' || h === 'CONTROLS', RH = h === 'MODES' ? Math.min(fs * 4, (yEnd - y0 - fs * (cmp ? 5.4 : 5)) / 4) : h === 'CONTROLS' ? Math.min(fs * 3, (yEnd - y0 - fs * (cmp ? 0.4 : 5.6)) / 9) : fs * 2; ps.forEach((par, n) => { const cs = par.split(' | '); if (big && cs.length > 1) { const hd = h === 'MODES' && !n, z = hd ? fs * 1.7 : RH; if (y + z * 0.6 > yEnd) flush(); pg.push({ row: cs, z, hd, y0: y }); y += z; if (!ps[n + 1] || !ps[n + 1].includes(' | ')) { pg.push({ gap: 1 }); y += fs * 0.6; } return; } if (cs.length > 1) { const head = !ps[n - 1] || !ps[n - 1].includes(' | '); if (head) { hdr = cs; if (y + fs * 5.7 > yEnd) flush(); } else if (y + fs * 1.9 > yEnd) { flush(); pg.push({ c: hdr, h: true }); y += fs * 1.9; } pg.push({ c: cs, h: head }); y += fs * 1.9; }
        else { const ls = wrap(say(par), tw, fs); if (y > y0 && y + ls.length * fs * 1.35 > yEnd) flush(); ls.forEach((l) => { if (y + fs * 1.35 > yEnd) flush(); pg.push({ t: l }); y += fs * 1.35; }); pg.push({ gap: 1 }); y += fs * 0.6; } }); flush(); }); }
    if (M.to) { M.pg = Math.max(0, G.rulesP.findIndex((q) => q[0] === M.to)); M.to = null; }
    if (M.pg < 0) {    
      title('RULES'); const L = [['MODES AND RTP', 'MODES'], ['CONTROLS', 'CONTROLS'], ['HOW A ROUND WORKS', 'THE RESULT'], ['YOUR REEL', 'YOUR REEL'], ['HIS FIRST STRIKE', 'HIS FIRST STRIKE'], ['HOW IT PAYS', 'HOW IT PAYS'], ['PAY TABLES', 'PAY TABLES'], ['STORM TEMPLE', 'STORM TEMPLE'], ['FULL STORM', 'FULL STORM'], ['LOCKS NEEDED', 'FULL STORM LEVELS'], ['WHAT USUALLY HAPPENS', 'WHAT USUALLY HAPPENS'], ['GOOD TO KNOW', 'GOOD TO KNOW']];
      const top = py + pad * (cmp ? 1.1 : 2) + ts * 1.3, bot = py + ph - bh - pad * (cmp ? 1.1 : 1.8), gp = cmp ? 3 : 7, rowsN = Math.ceil(L.length / 2), rh = Math.min(56, (bot - top - gp * (rowsN - 1)) / rowsN), cw2 = (pw - pad * 2 - gp) / 2;
      L.forEach(([lb, to], i) => { const k = G.rulesP.findIndex((q) => q[0] === to); menuBtn(mh, 'm_pg' + k, say(lb), px + pad + (i % 2) * (cw2 + gp), top + Math.floor(i / 2) * (rh + gp), cw2, rh, false); }); bottom([['m_modes', 'MENU'], ['m_close', 'CLOSE']]);
    } else {
    const PG = G.rulesP; M.pg = Math.min(M.pg, PG.length - 1); const [h, it] = PG[M.pg]; let y = y0; if (!it[0].pay) title(h); else {
      const [t, ls] = payNow(M), k = M.ps || 0, r = M.pr || Math.max(1, G.reel + 1) || 1, cp = cmp || ph < 430, tall = !cp && !Lo.land && H >= 800, b2 = cmp ? 18 : cp ? 36 : tall ? 40 : 32, gp = cmp ? 3 : cp ? 6 : tall ? 8 : 6, X = px + pad * 0.9, w = pw - pad * 1.8, tab = (id, lb, x, y1, w1, on) => menuBtn(mh, id, lb, x, y1, w1, b2, on, on ? '#ffe45c' : '#fff'); title(cp ? t + ', X1, TIMES YOUR BET' : t); let yy = y0 - ts * 0.75;
      const n1 = cp ? 6 : 5, w1 = (w - gp * (n1 - 1)) / n1; PAYSETS.forEach((q, i) => tab('m_ps' + i, q[0], X + i * (w1 + gp), yy, w1, i === k)); if (cp) { if (k < 3) tab('m_pr' + (r % 5 + 1), `REEL ${r}`, X + 5 * (w1 + gp), yy, w1, true); } else { yy += b2 + gp; if (k < 3) for (let q = 1; q <= 5; q++) tab('m_pr' + q, 'REEL ' + q, X + (q - 1) * (w1 + gp), yy, w1, q === r); } yy += b2 + (cp ? fs * 0.9 : fs * 1.2);
      const T = ls.filter((q) => q.includes(' | ')).map((q) => q.split(' | ')), N8 = ls.filter((q, i) => i && !q.includes(' | ')), nl = cp ? [N8.join(' ')] : [ls[0], ...N8], wrapped = nl.flatMap((q) => wrap(say(q), tw, fs * 0.92)), nh = fs * (cp ? 1.05 : 1.3), z = Math.min(fs * 2, (yEnd + fs * 0.4 - yy - wrapped.length * nh) / T.length), cx = [0, 0.18, 0.41, 0.64, 0.83], cw = [0.17, 0.22, 0.22, 0.18, 0.17];
      T.forEach((q, n) => { q.forEach((c, i) => { if (!n && i) { [[0, 1], [2, 3], [4], [5]][i - 1].forEach((pc, u) => { const im = img['s' + pc], hh = Math.min(z * 1.02, fs * 1.9); ctx.drawImage(im, x0 + tw * cx[i] + u * hh * 0.95, yy - hh * 0.55, hh * im.width / im.height, hh); }); return; } txt(c, x0 + tw * cx[i], yy, fit(c, tw * cw[i] - 4, fs, 8), n ? '#fff' : '#ffe45c', 'left', '#04071f'); }); yy += z; }); yy += cp ? 0 : fs * 0.2; wrapped.forEach((l) => { txt(l, x0, yy, fs * 0.92, '#c9d3ff', 'left', '#04071f'); yy += nh; }); }
    it.forEach((q) => { if (q.pay) return; if (q.gap) { y += fs * 0.6; return; } if (q.row) { const four = q.row.length === 4, cy = y - fs * 0.5 + q.z / 2, X = px + pad * 0.9, w = pw - pad * 1.8; if (!q.hd && !cmp) frame(X, cy - q.z / 2 + 1, w, q.z - 3, false); else if (!q.hd) { ctx.fillStyle = 'rgba(120,100,230,0.2)'; ctx.fillRect(X, cy - q.z / 2 + 0.5, w, q.z - 1); } if (four) q.row.forEach((c0, k) => { const c = pw < 480 ? c0.replace(/ \(ANY.*\)/, '') : c0, at = [0.035, 0.555, 0.7, 0.965][k], al = k === 0 ? 'left' : k === 3 ? 'right' : 'center', mw = w * [0.44, 0.12, 0.14, 0.17][k]; txt(c, X + w * at, cy, fit(c, mw, q.hd ? fs * 0.86 : fs * 1.06, 7), q.hd ? '#aab6ff' : k ? '#ffe45c' : '#fff', al, '#04071f'); }); else { txt(q.row[0], X + w * 0.035, cy, fit(q.row[0], w * 0.2, fs, 7), '#ffe45c', 'left', '#04071f'); txt(q.row[1], X + w * 0.255, cy, fit(q.row[1], w * 0.715, fs * 0.94, 7), '#fff', 'left', '#04071f'); } y += q.z; return; } if (q.t) { txt(q.t, x0, y, fs, '#fff', 'left', '#04071f'); y += fs * 1.35; return; } const five = q.c.length === 5, cx = five ? [0, 0.18, 0.41, 0.64, 0.83] : q.c.length === 3 ? [0, 0.34, 0.62] : [0, 0.47, 0.64, 0.82], cw = five ? [0.17, 0.22, 0.22, 0.18, 0.17] : q.c.length === 3 ? [0.32, 0.26, 0.38] : [0.46, 0.16, 0.17, 0.18]; q.c.forEach((c, k) => { if (five && q.h && k) { [[0, 1], [2, 3], [4], [5]][k - 1].forEach((pc, z) => { const im = img['s' + pc], hh = fs * 1.9, ww = hh * im.width / im.height; ctx.drawImage(im, x0 + tw * cx[k] + z * fs * 1.7, y - hh * 0.55, ww, hh); }); return; } txt(say(c), x0 + tw * cx[k], y, fit(say(c), tw * cw[k] - 4, fs, 8), q.h ? '#ffe45c' : '#fff', 'left', '#04071f'); }); y += fs * 1.9; });
    txt(`${M.pg + 1} / ${PG.length}`, W / 2, py + ph - bh - pcY, bs, '#aab6ff', 'center', '#04071f');
    bottom([...(M.pg ? [['m_prev', 'BACK']] : []), ['m_list', 'LIST'], ['m_next', M.pg < PG.length - 1 ? 'NEXT' : 'MENU'], ['m_close', 'CLOSE']]); }
  }
  hits = mh;   
}
function menuPress(id) {
  const M = G.menu;
  if (id === 'm_retry') { if (M.why === 'session') return location.reload(); if (!M.trying) { M.trying = true; startUp(); } return; }
  if (/^m_p[sr]\d$/.test(id)) { M[id.slice(2, 4)] = +id[4]; return; }
  if (id === 'm_nudge') { M.nudge = G.t; return; }
  if (id === 'm_buy') { G.menu = { p: 'buy', t0: G.t }; return; }
  if (id === 'm_pays') { G.menu = { p: 'rules', pg: 0, to: 'PAY TABLES' }; return; }
  if (id === 'm_close') G.menu = null;
  else if (id === 'm_info') G.menu = { p: 'rules', pg: 0 };
  else if (id === 'm_prev') { if (M.pg > 0) M.pg--; else M.pg = -1; }
  else if (id.startsWith('m_n') && M.p === 'auto' && id !== 'm_next') M.n = +id.slice(3);
  else if (id === 'm_go') { const n = M.n; G.menu = null; G.auto = n; G.autoFor = M.named && M.named.n === n ? M.named : RGS_ON ? null : order(); playRound(); }
  else if (id === 'm_modes') G.menu = { p: 'modes' };
  else if (id === 'm_list') M.pg = -1;
  else if (id.startsWith('m_pg')) M.pg = Math.max(0, +id.slice(4));
  else if (id === 'm_next') { if (M.pg < (G.rulesP || RULES).length - 1) M.pg++; else G.menu = { p: 'modes' }; }
  else if (id === 'm_back') G.menu = { p: 'buy', t0: G.t };
  else if (id.startsWith('m_mode')) { const i = +id.slice(6); if (MODES[i].once && G.jur.disabledBuyFeature) return; if (!MODES[i].id) { G.special = null; G.menu = null; } else if (i === 1 && G.special === 'STORM') G.special = null;     else if (bet() * MODES[i].mult <= G.balance + 1e-9) { G.deal = null; G.menu = { p: 'confirm', i, t0: G.t }; } }
  else if (id === 'm_rep') { G.menu = null; playRound(); }
  else if (id === 'm_ok') { const m = MODES[M.i]; G.menu = null; if (G.busy || G.down || G.asking) return; G.special = m.id; G.once = !!m.once; G.auto = 0; if (m.once) playRound(); }
}
let last = performance.now();
const CK = { hair: 0, beat: 0, sky: 0, beard: 0, hair2: 0 };    
const OOPS = new Set(); function oops(e) { const k = String(e && e.message || e); if (OOPS.has(k) || OOPS.size > 20) return; OOPS.add(k); setTimeout(() => { throw e; }); }    
function loop(now) { try { onePicture(now); } catch (e) { oops(e); for (let i = 0; i < 40; i++) ctx.restore(); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.filter = 'none'; } requestAnimationFrame(loop); }    
function onePicture(now) {
  if (REST.pics && !REST.done && (!Lo.portrait || !img.god_wide) && REST.go) REST.go();    
  perfTick(now - last); const probe = PF.probe; if (probe) flushed(); const drawT0 = performance.now(); const rawDt = Math.min(0.12, Math.max(0, (now - last) / 1000)); last = now; FT = rawDt * 60; G.t += rawDt; const dt = rawDt * speed(); { const wT = winTgt(), ws = G.winShow == null ? wT : G.winShow; G.winShow = wT < ws || G.skip ? wT : Math.abs(wT - ws) < 0.005 ? wT : ws + (wT - ws) * (1 - Math.exp(-rawDt * 5)); }
  for (const tw of [...tweens]) { tw.t += dt; const u = Math.min(1, tw.t / tw.d); try { tw.fn(u); } catch (e) { oops(e); } if (u >= 1) { tweens.delete(tw); tw.res(); } }
  if (G.lights && G.lights.length) G.lights = G.lights.filter((l) => G.t - l.t0 < 0.7); if (G.menu && G.act) endAct();    
  { const s = G.storm || 0, w = Math.min(5, G.chain || 0), C = CK; C.hair += rawDt * (1.3 + s); C.beat += rawDt * (0.8 + s * 0.7); C.sky += rawDt * 0.05 * (1 + w * 0.6); C.beard += rawDt * (1.1 + s * 3.5); C.hair2 += rawDt * (0.8 + s * 3); }
  { const st = G.storm || 0, tg = G.busy && !G.bonus ? Math.min(1, Math.max(0, (G.chain || 0) - 1) / 6) : 0; G.storm = st + (tg - st) * (1 - Math.exp(-rawDt * (tg > st ? 3 : 2.2))); }   
  for (let q = rawDt; q > 1e-5; q -= 0.033) godUpdate(Math.min(q, 0.033)); ctx.setTransform(DPR, 0, 0, DPR, 0, 0); hits = [];
  ctx.save(); if (G.shake > 0.2) { ctx.translate((Math.random() - 0.5) * G.shake, (Math.random() - 0.5) * G.shake); G.shake *= Math.pow(0.002, rawDt); }
  drawBg(); 
  const bd = G.bonus && Lo.portrait && G.bdrop != null && G.bdrop < 1 ? Math.max(0, G.bdrop) : 1; ctx.save(); if (bd < 1) { ctx.beginPath(); ctx.rect(0, 0, W, Lo.land ? Lo.sky : Lo.by + Lo.cell * ROWS + 8); ctx.clip(); const e = 1 - Math.pow(1 - bd, 3); ctx.translate(0, (1 - e) * H * 0.7); } if (bd > 0.02) { if (G.jump) { const ja = G.t - G.jump.t0; if (ja > 0.7) G.jump = null; else ctx.translate(0, -Math.abs(Math.sin(ja * 11)) * 16 * Math.exp(-ja * 4)); } if (Lo.portrait) { if (bd >= 1 && !(G.tk > 0)) drawReels(); } else drawTally(); drawBoard(); } ctx.restore(); if (bd < 1) riseClouds(bd); drawBigScene(dt); drawWind(dt); drawPickFx(); drawLit(dt); drawFx(dt); drawCoins(dt); drawGodFront(); drawTempleFront(); drawBuyButton(); drawCover(); drawHud(); beamTick(rawDt); drawCard(); drawThrowBolt(); ctx.restore(); if (REPLAY) drawReplayStrip(); else if (Lo.portrait) drawBar(); else bar(); drawSound(); drawMenuButton(); drawMenu();
  PF.draw.push(performance.now() - drawT0); if (probe) { flushed(); PF.took.push(performance.now() - drawT0); }
}


resize(); window.addEventListener('resize', resize);
async function startUp() {    
  if (REPLAY) {   
    setSocial(qs.get('social') === 'true'); G.balance = 0; G.down = true;
    try {
      const r = await replayRound(), m = COST[qs.get('mode')] && qs.get('mode') !== 'STORM' ? qs.get('mode') : (r.state.find((e) => e.type === 'round') || {}).mode || 'BASE_REEL3'; G.replay = { state: r.state, payoutMultiplier: fairMult(r.payoutMultiplier, r.state).mult, mode: m };
      const amt = +qs.get('amount'), a = amt > 0 ? amt / API : 1; BETS.splice(0, BETS.length, a); G.betI = 0; const mm = /^(BASE|STORM)_REEL(\d)$/.exec(m); if (mm) { G.reel = +mm[2] - 1; G.special = mm[1] === 'STORM' ? 'STORM' : null; } else G.special = m; G.down = false; G.menu = { p: 'replay', done: false };
    } catch (e) { G.menu = { p: 'down', why: 'replay' }; }
    return;
  }
  if (DEV) { recall(); return; }
  dropBuy(); G.auto = 0; G.down = G.asking = true; if (NO_SESSION) { G.menu = { p: 'down', why: 'login' }; return; }
  try {
    const A = await post('/wallet/authenticate'), cf = A.config; G.jur = cf.jurisdiction || {}; G.modeMax = Object.fromEntries((cf.gameModes || []).filter((g) => g.maxBet).map((g) => [g.mode, g.maxBet])); setSocial(G.jur.socialCasino); setCurrency(A.balance.currency);
    let lv = cf.betLevels.filter((v) => (cf.minBet == null || v >= cf.minBet) && (cf.maxBet == null || v <= cf.maxBet)); if (!lv.length) lv = cf.betLevels;
    const had = G.loggedIn ? Math.round(bet() * API) : null; BETS.splice(0, BETS.length, ...lv.map((v) => v / API)); G.betI = Math.max(0, lv.includes(had) ? lv.indexOf(had) : lv.indexOf(cf.defaultBetLevel)); G.loggedIn = true; recall(false); if (muted) offNow();     if (G.jur.disabledTurbo) G.turbo = false; G.balance = A.balance.amount / API; G.down = false; G.menu = null;
    const o = A.round && A.round.active ? await serverState() : null; if (o) setTimeout(() => { G.asking = false; playOpen(o, false, true); }, 900); else G.asking = false;   
  } catch (e) { G.down = true; G.menu = { p: 'down', why: 'login' }; }
}
await startUp(); loadOver();
HOOKS.__sceneImgs = new Set(['t_bg2', 't_bg2o', 'sky', 'god_open', 'god_laugh'].map((k) => img[k]).filter(Boolean));
requestAnimationFrame(loop);
