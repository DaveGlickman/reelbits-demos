// RUNE SWIPE v3, "the board stays": the board on screen stays from round to round and the player swipes ANY match; that swipe is the bet.
// The server's book (math/BOOK_FORMAT.md) decides only what each cascade wave pays (stones and coins); cascade.mjs builds falling runes on
// the real board so every wave pays exactly that, and this file draws it: lines break with their drawn break frames, thunder strikes,
// rime cracks, coins fly to the longship, survivors fall and new runes drop in. Only Auto, replays and the local video tour swipe by themselves.
// ?mode=GOLD_VEIN etc. picks the mode; ?rgs_url=...&sessionID=... plays against an RGS (tools/mock_rgs.mjs locally).
import * as PIXI from './pixi.min.mjs';
import * as K from './cascade.mjs';

const qs = new URLSearchParams(location.search);
const C = 6, R = 7, N = 42, STONES = 'RSEAMI';
const BREATH = [1, 2, 3, 5, 8, 13, 21, 34, 55, 89, 144, 233];

// ---------- app, font, textures ----------
const app = new PIXI.Application();
await app.init({ background: 0x10151c, resizeTo: window, antialias: true, resolution: Math.min(devicePixelRatio || 1, 2), autoDensity: true });
document.body.appendChild(app.canvas);
const ff = new FontFace('Germania', 'url(./fonts/GermaniaOne-Regular.ttf)'); await ff.load(); document.fonts.add(ff);
const A = './a/';
const PL = await (await fetch(A + 'plates.json')).json();
const T = {};
const NAMES = ['plate_desktop', 'plate_phone', 'gold_desktop', 'gold_phone', 'wing_plate_L', 'wing_plate_R', 'wing_gold_L', 'wing_gold_R', ...[...STONES, 'X', 'Y'].map(l => 's_' + l), ...[...STONES].map(l => 'b_' + l), 'c_bronze', 'c_silver', 'c_gold', 'c_rune', 'thunder', 'panel',
  'plaque_long', 'plaque_mid', 'plaque_win', ...['spin', 'minus', 'plus', 'turbo', 'auto', 'menu'].flatMap(b => ['btn_' + b, 'btn_' + b + '_down']), 'menu_tablet', 'emb_0', 'emb_1', 'emb_2', 'emb_3', 'emb_4', ...['crack', 'rumble', 'aval', 'giant', 'voyage', 'total'].map(n => 't_' + n), 'eye_desktop', 'eye_phone', 'breath', 'frost_desktop', 'frost_phone', 'hand'];
await Promise.all(NAMES.map(async n => { T[n] = await PIXI.Assets.load(A + n + '.webp'); }));
const TT = {}; for (const n of ['crack', 'rumble', 'aval', 'giant', 'voyage', 'total']) TT[n] = await (await fetch(A + 't_' + n + '.json')).json();
const BREAK = {};   // letter -> 16 frame textures
for (const l of STONES) BREAK[l] = [...Array(16).keys()].map(i => new PIXI.Texture({ source: T['b_' + l].source, frame: new PIXI.Rectangle((i % 8) * 256, Math.floor(i / 8) * 256, 256, 256) }));
const TH = [...Array(8).keys()].map(i => new PIXI.Texture({ source: T.thunder.source, frame: new PIXI.Rectangle(0, i * 128, 768, 128) }));

// ---------- money, modes, RGS ----------
const MODES = { BASE: 1, GOLD_VEIN: 2, THUNDER_SWIPE: 30, HOARD_VOYAGE: 100, DEEP_HOARD: 350 };
let MODE = MODES[qs.get('mode')] ? qs.get('mode') : 'BASE';
const MINFO = {   // what the menu, the CONFIRM step and the rules say about each mode (max win = x the base bet, from math/library)
  BASE: { name: 'BASE GAME', max: 12500, buy: false, d: ['EVERY SWIPE', 'IS A ROUND. COLLECT 5', 'COINS FOR THE VOYAGE.'] },
  GOLD_VEIN: { name: 'GOLD VEIN', max: 33600, buy: false, d: ['MORE GOLD COINS,', 'EACH WORTH DOUBLE.', 'VOYAGE LIKELIER.'] },
  THUNDER_SWIPE: { name: 'THUNDER SWIPE', max: 49000, buy: true, d: ['YOUR SWIPED STONE', 'STRIKES ROW AND COLUMN.', 'BREATH STARTS AT x3.'] },
  HOARD_VOYAGE: { name: 'HOARD VOYAGE', max: 50000, buy: true, d: ['STRAIGHT INTO', 'THE BONUS: 8 SWIPES,', 'HOARD FROM x1.'] },
  DEEP_HOARD: { name: 'DEEP HOARD', max: 50000, buy: true, d: ['THE DEEP BONUS:', '10 SWIPES,', 'HOARD FROM x5.'] } };
const MKEYS = Object.keys(MODES);
if (MINFO[MODE].buy) MODE = 'BASE';   // a bought mode always goes through the menu and CONFIRM
let homeMode = MINFO[MODE].buy ? 'BASE' : MODE;   // a bought round plays once, then the game returns here
const BETS = [0.1, 0.2, 0.4, 0.6, 0.8, 1, 2, 4, 6, 8, 10, 20, 50, 100];
let betI = 5, balance = 1000;
const RGSH = (qs.get('rgs_url') || '').trim().replace(/^https?:\/\//i, '').replace(/\/+$/, ''), SID = qs.get('sessionID') || '', API = 1e6;
const RGS_ON = !!RGSH;
const rgsUrl = p => `${/^(localhost|127\.0\.0\.1|192\.168\.|10\.)/.test(RGSH) ? 'http' : 'https'}://${RGSH}${p}`;
async function rgsPost(path, body) {
  let res; try { res = await fetch(rgsUrl(path), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ sessionID: SID, ...body }) }); }
  catch (e) { throw { code: 'NETWORK' }; }
  let d = null; try { d = await res.json(); } catch (e) { /* no body */ }
  if (!res.ok) throw { code: (d && d.error) || 'HTTP_' + res.status };
  return d;
}
let AUTH = null, REPLAYB = null, RESUME = null, FATAL = null;   // FATAL: 'connect' | 'replay' | 'settle' -> the error panel, nothing playable
const REPLAY = RGS_ON && qs.get('replay') === 'true';
if (REPLAY) { try { const r = await fetch(rgsUrl(`/bet/replay/${encodeURIComponent(qs.get('game') || '')}/${encodeURIComponent(qs.get('version') || '')}/${encodeURIComponent(qs.get('mode') || 'BASE')}/${encodeURIComponent(qs.get('event') || '')}`)); const j = r.ok ? await r.json() : null; if (j && Array.isArray(j.state)) REPLAYB = j; else { FATAL = 'replay'; balance = 0; } } catch (e) { REPLAYB = null; FATAL = 'replay'; balance = 0; } }
if (REPLAYB) { MODE = MODES[REPLAYB.mode] ? REPLAYB.mode : (MODES[qs.get('mode')] ? qs.get('mode') : 'BASE'); }
if (REPLAY) { /* no wallet in a replay */ } else if (RGS_ON) { try { AUTH = await rgsPost('/wallet/authenticate', {}); const cf = AUTH && AUTH.config; if (!cf || !Array.isArray(cf.betLevels) || !cf.betLevels.length || !AUTH.balance) throw { code: 'BAD_AUTH' };
  let lv = cf.betLevels.filter(v => (cf.minBet == null || v >= cf.minBet) && (cf.maxBet == null || v <= cf.maxBet)); if (!lv.length) lv = cf.betLevels.slice();
  BETS.splice(0, BETS.length, ...lv.map(v => v / API)); const di = lv.indexOf(cf.defaultBetLevel);
  betI = di >= 0 ? di : lv.reduce((b, v, i) => Math.abs(v - cf.defaultBetLevel) < Math.abs(lv[b] - cf.defaultBetLevel) ? i : b, 0); balance = AUTH.balance.amount / API;
  if (AUTH.round && AUTH.round.active) {   // back after leaving mid-round: that round's own bet and mode, played on the player's press
    RESUME = AUTH.round; const a = RESUME.amount / API; let ri = BETS.findIndex(v => Math.abs(v - a) < 1e-9);
    if (ri < 0) { BETS.push(a); BETS.sort((x, y) => x - y); ri = BETS.findIndex(v => Math.abs(v - a) < 1e-9); }
    betI = ri; if (MODES[RESUME.mode]) { MODE = RESUME.mode; if (!MINFO[MODE].buy) homeMode = MODE; } } } catch (e) { AUTH = null; RESUME = null; FATAL = 'connect'; balance = 0; } }
if (REPLAYB) { const amt = +qs.get('amount'); BETS.splice(0, BETS.length, (amt > 0 ? amt : API) / API); betI = 0; balance = 0; }
const JUR = (AUTH && AUTH.config && AUTH.config.jurisdiction) || {};
const SOCIAL = qs.get('social') === 'true' || !!JUR.socialCasino;
const SOC = [[/COST IS x THE BASE BET\./g, 'EACH MODE IS PLAYED AT x THE BASE PLAY AMOUNT.'], [/MAX WIN IS x THE BASE BET\./g, 'MAX WIN IS x THE BASE PLAY AMOUNT.'],
  [/THE BONUS BUYS/g, 'THE BONUS FEATURES'], [/EACH WAVE PAYS 0\.1x THE BET/g, 'EACH WAVE WINS 0.1x THE PLAY AMOUNT'], [/^COSTS /g, 'PLAYS FOR '], [/^BUY: /g, 'FEATURE: '], [/x BET$/g, 'x PLAY AMOUNT'],
  [/A FREED COIN PAYS ITS VALUE/g, 'A FREED COIN WINS ITS VALUE'], [/CHANGE THE BET\./g, 'CHANGE THE PLAY AMOUNT.'], [/BET - AND BET \+/g, 'PLAY - AND PLAY +'], [/^HOW IT PAYS$/g, 'HOW IT WINS'],
  [/TOTAL BET COST/g, 'TOTAL PLAY'], [/COST MULTIPLIER/g, 'PLAY MULTIPLIER'], [/BET REPLAY/g, 'REPLAY'], [/BASE BET/g, 'PLAY AMOUNT'], [/PAYOUT MULTIPLIER/g, 'WIN MULTIPLIER'], [/\bPAYOUT\b/g, 'WIN'],
  [/x THE BET OF/g, 'x THE PLAY AMOUNT OF'], [/^CONFIRM$/g, 'CONFIRM FEATURE'], [/NO BETS WILL BE PLACED\./g, 'NOTHING WILL BE PLAYED FROM YOUR BALANCE.'], [/\bCOSTS\b/g, 'IS'], [/\bTHE BET\b/g, 'THE PLAY'], [/\bBETS\b/g, 'PLAYS'], [/\bBET\b/g, 'PLAY'],
  [/\bPAYS\b/g, 'WINS'], [/\bPAY\b/g, 'WIN'], [/\bPAID\b/g, 'WON'], [/\bBUYS\b/g, 'PICKS'], [/\bBUY\b/g, 'PICK'], [/\bBOUGHT\b/g, 'PICKED'], [/\bCOST\b/g, 'PLAY'], [/\bMONEY\b/g, 'COINS'], [/\bCASH\b/g, 'COINS'], [/\bGAMBLE\b/g, 'PLAY']];
const soc = str => { if (!SOCIAL || !str) return str; for (const [re, to] of SOC) str = str.replace(re, to); return str; };
const CUR = ((AUTH && AUTH.balance && AUTH.balance.currency) || qs.get('currency') || 'USD').toUpperCase();
const CURS = { USD: ['$', '', 2], CAD: ['CA$', '', 2], AUD: ['A$', '', 2], EUR: ['€', '', 2], GBP: ['£', '', 2], MXN: ['MX$', '', 2], JPY: ['¥', '', 0], BRL: ['R$', '', 2],
  XSC: ['', ' SC', 2], XGC: ['', ' GC', 2], XEC: ['', ' SC', 2], BTC: ['', ' BTC', 6], ETH: ['', ' ETH', 6], LTC: ['', ' LTC', 6] };
const CI = CURS[CUR] || ['', ' ' + CUR, 2], CSYM = CI[0], CSUF = CI[1], CDP = CI[2];
const money = v => {   // the currency's own decimals, widened (up to 6) so an amount under a cent is never rounded away
  let dp = CDP; while (dp < 6 && Math.abs(Math.round(v * 10 ** dp) / 10 ** dp - v) > 1e-9 * Math.max(1, Math.abs(v))) dp++;
  return CSYM + v.toLocaleString('en-US', { minimumFractionDigits: CDP, maximumFractionDigits: dp }) + CSUF; };
const LIBS = {};
async function lib(k) { if (!LIBS[k]) { const L = await (await fetch('./math/library/ship/' + k + '.json')).json(); L.tw = BigInt(L.totalWeight); LIBS[k] = L; } return LIBS[k]; }
function pickBook(L) { const r = BigInt(Math.floor(Math.random() * 2 ** 52)) * L.tw / (2n ** 52n); let acc = 0n; for (const b of L.books) { acc += BigInt(b.weight); if (acc > r) return b; } return L.books.at(-1); }
const DEMO = (qs.get('demo') || '').split(',').filter(Boolean); let demoI = 0;   // ?demo=id:12,top,voyage : scripted rounds for checks and videos
async function nextBook(bet) {
  if (REPLAYB) return { events: REPLAYB.state || [], payoutMultiplier: Math.round((REPLAYB.payoutMultiplier || 0) * 100) };
  if (RGS_ON) { const d = await rgsPost('/wallet/play', { amount: Math.round(bet * API), mode: MODE }); balance = d.balance.amount / API; return { events: d.round.state, payoutMultiplier: Math.round(d.round.payoutMultiplier * 100) }; }
  const L = await lib(MODE); const tag = DEMO.length ? DEMO[demoI++ % DEMO.length] : '';
  if (tag.startsWith('id:')) return L.books.find(b => String(b.id) === tag.slice(3)) || pickBook(L);
  if (tag === 'top') return L.books.reduce((a, b) => b.payoutMultiplier > a.payoutMultiplier ? b : a);
  if (tag === 'voyage') return L.books.find(b => b.events.some(e => e.type === 'bonus')) || pickBook(L);
  if (tag === 'big') { const c = L.books.filter(b => b.payoutMultiplier >= 1000); return c[Math.floor(Math.random() * c.length)] || pickBook(L); }
  return pickBook(L);
}

// ---------- tweens on the ticker ----------
let SPEED = (() => { try { return localStorage.getItem('rs_turbo') === '1' ? 2 : 1; } catch (e) { return 1; } })();   // turbo = 2, remembered across a reload
const TW = new Set();
const E = { lin: u => u, out: u => 1 - (1 - u) ** 2, out3: u => 1 - (1 - u) ** 3, in: u => u * u, io: u => u < .5 ? 2 * u * u : 1 - 2 * (1 - u) * (1 - u),
  back: u => { const s = 1.9; return 1 + (s + 1) * (u - 1) ** 3 + s * (u - 1) ** 2; }, bounce: u => { const n = 7.5625, d = 2.75; if (u < 1 / d) return n * u * u; if (u < 2 / d) return n * (u -= 1.5 / d) * u + .75; if (u < 2.5 / d) return n * (u -= 2.25 / d) * u + .9375; return n * (u -= 2.625 / d) * u + .984375; } };
function tween(o, to, ms, ease = 'out', delay = 0) {
  return new Promise(res => { const from = {}; for (const k in to) from[k] = k.includes('.') ? k.split('.').reduce((a, p) => a[p], o) : o[k];
    TW.add({ o, from, to, t: -delay / (SPEED * PACE), d: Math.max(1, ms / (SPEED * PACE)), e: E[ease] || ease, res }); });
}
function setp(o, k, v) { if (k.includes('.')) { const p = k.split('.'); p.slice(0, -1).reduce((a, q) => a[q], o)[p.at(-1)] = v; } else o[k] = v; }
const wait = ms => new Promise(r => { TW.add({ o: null, t: 0, d: Math.max(1, ms / (SPEED * PACE)), res: r }); });
let PACE = 1;   // the Hoard Voyage's swipes run quicker (1.35); its entry and HOARD TOTAL keep full time
app.ticker.add(tk => { const dt = tk.deltaMS; for (const w of [...TW]) { w.t += dt; if (w.t < 0) continue; const u = Math.min(1, w.t / w.d);
  if (w.o && !w.o.destroyed) for (const k in w.to) setp(w.o, k, w.from[k] + (w.to[k] - w.from[k]) * w.e(u));
  if (u >= 1) { TW.delete(w); w.res(); } } });

// ---------- scene graph ----------
const world = new PIXI.Container(); app.stage.addChild(world);
const backdrop = new PIXI.Sprite(); world.addChild(backdrop);   // the plate again, cover-scaled and dimmed (only seen through gaps)
const edgeL = new PIXI.Container(); world.addChild(edgeL);      // the plate's own outer strips stretched into any side / top gap
const plate = new PIXI.Sprite(); world.addChild(plate);
const wingL = new PIXI.Container(); world.addChild(wingL);      // painted side extensions of the scene for wide screens (fade into the plate edge)
const shipL = new PIXI.Container(); world.addChild(shipL);       // coins resting in the longship's notches
const gridL = new PIXI.Container(); world.addChild(gridL);
const stoneL = new PIXI.Container(); gridL.addChild(stoneL);
const gridMask = new PIXI.Graphics(); gridL.addChild(gridMask); stoneL.mask = gridMask;
const fxL = new PIXI.Container(); world.addChild(fxL);
const popL = new PIXI.Container(); app.stage.addChild(popL);
const ui = new PIXI.Container(); app.stage.addChild(ui);
const backdropDim = new PIXI.Graphics(); world.addChildAt(backdropDim, 1);

// ---------- layout ----------
const G = { gold: false, x: 0, y: 0, cw: 0, ch: 0, s: 1, portrait: false, notches: [] };
const NOTCH = { desktop: [[1526, 580], [1526, 474], [1526, 366], [1526, 260], [1526, 150]], phone: [[332, 488], [451, 488], [570, 488], [689, 488], [804, 488]] };
// ---------- the giant: drawn eyelid frames + drawn frost breath (ChatGPT, art/raw/giant; tools/cut_giant.py, cut_breath.py) ----------
const EYE = { desktop: await (await fetch(A + 'eye_desktop.json')).json(), phone: await (await fetch(A + 'eye_phone.json')).json() };
const BRJ = await (await fetch(A + 'breath.json')).json();
const NOSE = { desktop: { x: 352, y: 212, w: 250 }, phone: { x: 318, y: 96, w: 150 } };   // plate pixels; the breath blows out towards the grid
const eyeTex = {}; for (const k of ['desktop', 'phone']) { const E = EYE[k], S = E.scale; eyeTex[k] = E.frames.map((_, i) => new PIXI.Texture({ source: T['eye_' + k].source, frame: new PIXI.Rectangle(i * E.w * S, 0, E.w * S, E.h * S) })); }
const brTex = [...Array(BRJ.n).keys()].map(i => new PIXI.Texture({ source: T.breath.source, frame: new PIXI.Rectangle(i * BRJ.fw, 0, BRJ.fw, BRJ.fh) }));
const eyeSp = new PIXI.Sprite(), puffL = new PIXI.Container(); eyeSp.visible = false;
let eyeState = 0, eyeGoal = 0, eyeBusy = null;   // 0 closed (the plate itself), 1 slit, 2 half, 3 wide open
const giantKey = () => G.portrait ? 'phone' : 'desktop';
function showEye() { const k = giantKey(), E = EYE[k]; eyeSp.visible = eyeState > 0 && !G.gold; if (eyeState > 0) eyeSp.texture = eyeTex[k][eyeState - 1]; eyeSp.position.set(E.x, E.y); eyeSp.scale.set(1 / E.scale); }
function eyeTo(goal, ms = 70) {   // steps through the drawn lids one frame at a time (never a cross-fade)
  eyeGoal = goal; if (eyeBusy) return eyeBusy;
  eyeBusy = (async () => { while (eyeState !== eyeGoal) { eyeState += eyeGoal > eyeState ? 1 : -1; showEye(); await wait(ms); } eyeBusy = null; })(); return eyeBusy; }
function puff(big = 1) {   // one drawn breath: 8 frames, the drift is in the drawing
  if (G.gold) return; const N = NOSE[giantKey()], sp = new PIXI.Sprite(brTex[0]); sp.anchor.set(.13, .5); sp.scale.set(N.w * big / BRJ.fw); sp.position.set(N.x, N.y); puffL.addChild(sp);
  (async () => { for (let i = 1; i < BRJ.n; i++) { await wait(i < 4 ? 80 : 110); if (sp.destroyed) return; sp.texture = brTex[i]; } await wait(110); if (!sp.destroyed) sp.destroy(); })(); }
// ---------- frost stages on the grid frame (Giant's Breath x3 / x8 / x21 / x55): 4 drawn ChatGPT edits of the frame, tools/cut_frost.py ----------
const FRJ = { desktop: await (await fetch(A + 'frost_desktop.json')).json(), phone: await (await fetch(A + 'frost_phone.json')).json() };
const frTex = {}; for (const k of ['desktop', 'phone']) { const F = FRJ[k]; frTex[k] = [...Array(F.n).keys()].map(i => new PIXI.Texture({ source: T['frost_' + k].source, frame: new PIXI.Rectangle(i * F.w * F.scale, 0, F.w * F.scale, F.h * F.scale) })); }
const frostSp = new PIXI.Sprite(); frostSp.visible = false; let frostStage = 0;
const FROST_AT = [3, 8, 21, 55];
function showFrost() { const k = giantKey(), F = FRJ[k]; frostSp.visible = frostStage > 0 && !G.gold; if (frostStage > 0) frostSp.texture = frTex[k][frostStage - 1]; frostSp.position.set(F.x, F.y); frostSp.scale.set(1 / F.scale); }
function frostTo(b) {   // the frost jumps to its drawn stage; on a rise, a drawn frost puff bursts up from each pillar at the new ice line
  const st = FROST_AT.filter(m => b >= m).length; if (st === frostStage) return; const up = st > frostStage; frostStage = st; showFrost();
  if (!up || G.gold) return; const P = G.portrait ? PL.phone : PL.desktop, [gx0, gy0, gx1, gy1] = P.grid, y = gy1 - (gy1 - gy0) * st / 4;
  sfx('rime', { vol: .5 + st * .1, jit: .05 }); sfx('frost', { vol: .25 + st * .08, jit: .04 });
  for (const [x, fl] of [[gx0 - 14, -1], [gx1 + 14, 1]]) { const sp = new PIXI.Sprite(brTex[0]); sp.anchor.set(.13, .5); sp.rotation = -Math.PI / 2; sp.scale.set((G.portrait ? 120 : 170) / BRJ.fw, fl * (G.portrait ? 120 : 170) / BRJ.fw); sp.position.set(x, y + 10); puffL.addChild(sp);
    (async () => { for (let i = 1; i < BRJ.n; i++) { await wait(60); if (sp.destroyed) return; sp.texture = brTex[i]; } await wait(70); if (!sp.destroyed) sp.destroy(); })(); } }
const SHIP_TOP = 416, HEAD_CUT_MAX = 300;   // phone plate: the longship bar's top border row; most of the band that may be cut
const headSp = new PIXI.Sprite(); world.addChildAt(headSp, world.getChildIndex(plate) + 1);
function placeHead(sp, tex, s, px, py) {   // the plate's top rows 0..(SHIP_TOP - cut), laid over the cut band, so the head sits on the bar
  const cut = G.portrait ? Math.max(0, Math.min(SHIP_TOP - 40, Math.round(-py / s))) : 0;
  if (sp.texture && sp.texture !== PIXI.Texture.EMPTY && sp.texture.source === tex.source && sp.__cut === cut) { sp.scale.set(s); sp.x = px; sp.y = py + cut * s; return; }
  if (sp.__own) sp.texture.destroy(false);
  const h = G.portrait ? SHIP_TOP - cut : PL.desktop.h; sp.texture = new PIXI.Texture({ source: tex.source, frame: new PIXI.Rectangle(0, 0, tex.width, h) }); sp.__own = true; sp.__cut = cut;
  sp.scale.set(s); sp.x = px; sp.y = py + cut * s;
}
function giantLayout() { if (!frostSp.parent) plate.addChild(frostSp); showFrost(); if (eyeSp.parent !== headSp) headSp.addChild(eyeSp, puffL); puffL.removeChildren().forEach(c => c.destroy()); showEye(); }
let giantOn = false, nextPuff = performance.now() + 2500, nextBlink = performance.now() + 9000;
app.ticker.add(() => { const t = performance.now(); if (!giantOn || G.gold || menuOpen || document.hidden) return;   // he sleeps, breathing; now and then a lid twitches
  if (t > nextPuff) { puff(.85 + Math.random() * .3); nextPuff = t + 4200 + Math.random() * 2600; }
  if (t > nextBlink) { nextBlink = t + 14000 + Math.random() * 12000; if (eyeGoal === 0 && eyeState === 0) (async () => { await eyeTo(1, 90); await wait(450 + Math.random() * 600); if (eyeGoal === 1) await eyeTo(0, 90); })(); } });
function layout() {
  const W = app.screen.width, H = app.screen.height; G.portrait = H > W * 1.05; const P = G.portrait ? PL.phone : PL.desktop;
  const tex = G.gold ? (G.portrait ? T.gold_phone : T.gold_desktop) : (G.portrait ? T.plate_phone : T.plate_desktop); plate.texture = tex; backdrop.texture = tex;
  G.barRef = G.portrait ? Math.max(104, H * 0.17) : Math.max(50, H * 0.17);
  // phones (Dave, 18 Dec): no knotwork strip on top of the bar and a tighter gap above the buttons: the bar is only as tall as its
  // controls (same sizes as before) plus the ice ledge, and the room goes to the giant's head
  G.barH = G.portrait ? G.barRef * .7465 + 12 * W / PL.phone.w + (T.panel.height - 198) * G.barRef * .62 / T.panel.height : G.barRef;
  const [gx0, gy0, gx1, gy1] = P.grid; const need = gy1 + (G.portrait ? 2 : 34);   // phones: the bar laps over the frame's bottom border
  // phones (Dave, 18 Dec): the grid fills the width (frame braid half off-screen, no stretched side strips) for bigger stones;
  // the top of the giant is cropped as needed, but the longship bar (from ~420) always stays on screen
  // phones (Dave, 18 Dec): the plate fills the width (no stretched side strips) for bigger stones; when that is too tall, the band
  // between the giant's head and the longship bar (hand, chest, coin ledge) is cut out, so his head always shows (headSp below)
  const s = G.portrait ? Math.max(W / P.w, Math.min((H - G.barH) / need, W / (gx1 - gx0 + 70), (H - G.barH) / (need - HEAD_CUT_MAX)))
                       : Math.min((H - G.barH) / need, W / P.w);
  G.s = s; plate.scale.set(s); plate.x = Math.round((W - P.w * s) / 2); plate.y = Math.round(Math.min(0, (H - G.barH) - need * s));
  const bs = Math.max(W / P.w, H / P.h); backdrop.scale.set(bs); backdrop.x = (W - P.w * bs) / 2; backdrop.y = (H - P.h * bs) / 2;
  placeHead(headSp, tex, s, plate.x, plate.y);
  backdropDim.clear().rect(0, 0, W, H).fill({ color: 0x0b0f15, alpha: 0.45 }); giantLayout();
  edgeL.removeChildren().forEach(c => c.destroy());
  const strip = (fx, fy, fw, fh, x, y, w, h) => { const t = new PIXI.Texture({ source: tex.source, frame: new PIXI.Rectangle(fx, fy, fw, fh) }); const sp = new PIXI.Sprite(t); sp.x = x; sp.y = y; sp.width = w; sp.height = h; sp.tint = 0xc8ccd4; edgeL.addChild(sp); };
  const pw = P.w * s, phh = P.h * s, sw = Math.round(P.w * .05);
  if (plate.x > 0) { strip(0, 0, sw, P.h, 0, plate.y, plate.x + 2, phh); strip(P.w - sw, 0, sw, P.h, plate.x + pw - 2, plate.y, W - plate.x - pw + 2, phh); }
  if (plate.y > 0) strip(0, 0, P.w, Math.round(P.h * .04), 0, 0, W, plate.y + 2);
  addWings(wingL, G.gold);
  G.x = plate.x + gx0 * s; G.y = plate.y + gy0 * s; G.cw = (gx1 - gx0) * s / C; G.ch = (gy1 - gy0) * s / R; G.cell = Math.min(G.cw, G.ch);
  gridMask.clear().rect(G.x - G.cw * .3, G.y - 2, G.cw * (C + .6), G.ch * R + 4).fill(0xffffff);
  G.notches = NOTCH[G.portrait ? 'phone' : 'desktop'].map(([x, y]) => [plate.x + x * s, plate.y + y * s]);
  for (let i = 0; i < N; i++) if (B[i]) placeCell(B[i], i);
  // a 6th or later coin in one round (common in THUNDER SWIPE) rests on the last notch
  shipL.children.forEach((c, k) => { const q = G.notches[Math.min(k, G.notches.length - 1)]; c.x = q[0]; c.y = q[1]; c.width = c.height = G.cell * 0.5; });
  buildBar();
}
const cx = i => G.x + (i % C + .5) * G.cw, cy = i => G.y + (Math.floor(i / C) + .5) * G.ch;

// ---------- tiles ----------
const B = new Array(N).fill(null);   // cell -> tile { L, v (coin value), sp }
function coinTex(v) { return v === -2 ? T.c_rune : v >= 50 ? T.c_gold : v >= 10 ? T.c_silver : T.c_bronze; }
function makeTile(L, v) {
  const sp = new PIXI.Container(); const img = new PIXI.Sprite(L === 'O' ? coinTex(v) : T['s_' + L]); img.anchor.set(.5); sp.addChild(img); sp.img = img;
  if (L === 'O' && v !== -2) { const t = new PIXI.Text({ text: coinLabel(v), style: { fontFamily: 'Germania', fontSize: 64, fill: 0x2a1d0e, stroke: { color: 0xf3dc9c, width: 6 }, align: 'center' } }); t.anchor.set(.5); t.y = 4; sp.addChild(t); sp.lab = t; }
  stoneL.addChild(sp); return { L, v, sp };
}
function coinLabel(v) { return money(v / 10 * BETS[betI]); }
function placeCell(t, i) { const k = G.cell * (t.L === 'O' ? .92 : t.L === 'X' || t.L === 'Y' ? 1.0 : 1.0) / 256; t.sp.img.scale.set(k); if (t.sp.lab) { t.sp.lab.scale.set(Math.min(k * 1.25, (G.cell * .62) / Math.max(1, t.sp.lab.width / t.sp.lab.scale.x))); } t.sp.x = cx(i); t.sp.y = cy(i); t.sp.rotation = 0; }
function setTileTex(t, L) { t.L = L; t.sp.img.texture = T['s_' + L]; }

// ---------- effects ----------
function breakAt(i, L, delay = 0) {   // the tile at i plays its drawn break frames, then is gone
  const t = B[i]; B[i] = null; if (!t) return Promise.resolve();
  const frames = BREAK[STONES.includes(L) ? L : 'I'];
  return wait(delay).then(() => new Promise(res => {
    const a = new PIXI.AnimatedSprite(frames); a.anchor.set(.5); a.x = t.sp.x; a.y = t.sp.y; a.scale.set(G.cell * 1.02 / 240); if (!STONES.includes(L)) a.tint = 0xdfefff;
    a.animationSpeed = 0.62 * SPEED; a.loop = false; a.onComplete = () => { a.destroy(); res(); }; fxL.addChild(a); a.play(); t.sp.destroy({ children: true });
  }));
}
async function popRun(cells, amp = 1) {   // anticipation: the run lifts and swells, then breaks (lines that pay lift higher)
  await Promise.all(cells.map((i, k) => { const t = B[i]; if (!t) return; return tween(t.sp, { 'scale.x': 1 + .18 * amp, 'scale.y': 1 + .18 * amp, y: t.sp.y - G.cell * .06 * amp }, 120, 'back', k * 25); }));
}
function thunder(cell) {
  return new Promise(res => { const r = Math.floor(cell / C), c = cell % C; const parts = [];
    const h = new PIXI.AnimatedSprite(TH); h.anchor.set(.5); h.x = G.x + G.cw * C / 2; h.y = cy(cell); h.width = G.cw * C * 1.08; h.height = G.ch * 1.1; parts.push(h);
    const v = new PIXI.AnimatedSprite(TH); v.anchor.set(.5); v.rotation = Math.PI / 2; v.x = cx(cell); v.y = G.y + G.ch * R / 2; v.scale.set((G.ch * R * 1.08) / 768, (G.cw * 1.1) / 128); parts.push(v);
    for (const p of parts) { p.animationSpeed = .42 * SPEED; p.loop = false; fxL.addChild(p); p.play(); }
    parts[0].onComplete = () => { parts.forEach(p => p.destroy()); res(); }; shake(G.cell * .08, 260); sfx('thunder', { jit: .06 });
  });
}
function shake(px, ms) { const t0 = performance.now(); const f = () => { const u = (performance.now() - t0) / ms; if (u >= 1) { world.x = world.y = 0; app.ticker.remove(f); return; } const k = px * (1 - u); world.x = (Math.random() * 2 - 1) * k; world.y = (Math.random() * 2 - 1) * k; }; app.ticker.add(f); }
let notchN = 0;
async function coinToShip(t, i) {   // a freed coin arcs up to the next notch on the longship's rail
  B[i] = null; const k = Math.min(4, notchN++); const [tx, ty] = G.notches[k]; const sp = t.sp; stoneL.removeChild(sp); fxL.addChild(sp);
  const x0 = sp.x, y0 = sp.y, o = { u: 0 }; const peak = Math.min(y0, ty) - G.cell * 1.6;
  sfx('coin', { rate: 1 + k * .05 }); await tween(sp, { 'scale.x': 1.25, 'scale.y': 1.25 }, 110, 'back');
  await new Promise(res => { TW.add({ o, from: { u: 0 }, to: { u: 1 }, t: 0, d: 520 / SPEED, e: E.io, res }); const f = () => { const u = o.u; sp.x = x0 + (tx - x0) * u; sp.y = (1 - u) ** 2 * y0 + 2 * (1 - u) * u * peak + u * u * ty; sp.scale.set(1.25 - .7 * u); if (u >= 1) app.ticker.remove(f); }; app.ticker.add(f); });
  sp.destroy({ children: true });
  const rest = new PIXI.Sprite(coinTex(t.v)); rest.anchor.set(.5); rest.x = tx; rest.y = ty; rest.width = rest.height = G.cell * .5; shipL.addChild(rest);
  sfx('notch', { rate: 1 + k * .06, jit: .02 }); rest.scale.set(rest.scale.x * 1.5); await tween(rest, { 'scale.x': rest.scale.x / 1.5, 'scale.y': rest.scale.y / 1.5 }, 180, 'back');
}
// the win flows into the WIN box: painted coins burst off the line and arc down into it; it counts up and thumps as they land
const flyL = new PIXI.Container();
let countId = 0;
function winPlaque() { return bar.children.find(c => c.texture === T.plaque_win); }
function thumpWin(k = 1) { const pq = winPlaque(); if (!pq) return; pq.bx = pq.bx || pq.scale.x; pq.by = pq.by || pq.scale.y; pq.scale.set(pq.bx * (1 + .1 * k), pq.by * (1 + .14 * k)); tween(pq, { 'scale.x': pq.bx, 'scale.y': pq.by }, 220, 'back');
  if (TXT.win) { const t = TXT.win, b = t.scale.x; t.scale.set(b * (1 + .12 * k)); tween(t, { 'scale.x': b, 'scale.y': b }, 220, 'back'); } }
function countWin(ms) {   // display only: counts what is on screen up to winNow, the real total (set by the caller), so it always lands on the truth
  const id = ++countId, v0 = shownWin, o = { u: 0 }; const pq = winPlaque();
  const up = () => { if (id !== countId) { app.ticker.remove(up); return; } const v = v0 + (winNow - v0) * o.u; shownWin = v; if (TXT.win && pq) { TXT.win.text = money(Math.round(v * 10 ** CDP) / 10 ** CDP); fit(TXT.win, pq.width / (pq.scale.x / (pq.bx || pq.scale.x)) * .75); } };
  app.ticker.add(up); return tween(o, { u: 1 }, ms, 'out').then(() => { app.ticker.remove(up); if (id === countId) setWin(winNow); }); }
function coinsToBar(cells, n, to) {
  if (!flyL.parent) { app.stage.addChild(flyL); app.stage.addChild(popL); }   // amounts stay readable on top of the coins
  const pq = winPlaque(); winNow = to; if (!pq) { setWin(to); return; }
  const tx = pq.x, ty = pq.y, kinds = ['c_gold', 'c_gold', 'c_silver', 'c_bronze']; const fly = (n - 1) * 45 + 620; wait(500).then(() => countWin(fly / SPEED));
  for (let k = 0; k < n; k++) { const i = cells[k % cells.length], sp = new PIXI.Sprite(T[kinds[k % 4]]); sp.anchor.set(.5); const z = G.cell * (.55 + Math.random() * .2); sp.width = sp.height = z; const sx = sp.scale.x;
    const x0 = cx(i) + (Math.random() - .5) * G.cell * .5, y0 = cy(i) + (Math.random() - .5) * G.cell * .5, side = (Math.random() - .5) * G.cell * 3, peak = Math.min(y0, ty) - G.cell * (1 + Math.random() * 1.4);
    sp.x = x0; sp.y = y0; sp.visible = false; flyL.addChild(sp); const o = { u: 0 }, vr = (Math.random() - .5) * 14;
    wait(260 + k * 45).then(() => { sp.visible = true; const f = () => { const u = o.u, v = 1 - u; sp.x = v * v * x0 + 2 * v * u * (x0 + side) + u * u * tx; sp.y = v * v * y0 + 2 * v * u * peak + u * u * ty; sp.rotation = vr * u; sp.scale.set(sx * (u < .25 ? 1 + u * 1.2 : 1.3 - .75 * (u - .25) / .75)); }; app.ticker.add(f);
      return tween(o, { u: 1 }, 560, 'in').then(() => { app.ticker.remove(f); sp.destroy(); if (k % 2 === 0 || k === n - 1) sfx('coin', { vol: .4, rate: 1 + Math.min(.6, waveK * .07 + k * .02), jit: .03 }); thumpWin(k === n - 1 ? 1.4 : .5); }); }); }
}
function popText(str, x, y, size, color = 0xf6d36b, hold = 650) {
  const t = new PIXI.Text({ text: str, style: { fontFamily: 'Germania', fontSize: size, fill: color, stroke: { color: 0x14171d, width: Math.max(3, size * .14) } } }); t.anchor.set(.5); t.x = x; t.y = y; t.scale.set(.4); popL.addChild(t);
  return tween(t, { 'scale.x': 1, 'scale.y': 1 }, 200, 'back').then(() => wait(hold)).then(() => tween(t, { alpha: 0, y: y - size * .6 }, 260, 'in')).then(() => t.destroy());
}


// ---------- sound: ElevenLabs effects + music (game/snd, made by tools/snd/*.py). Loaded in the background, started by the first tap. ----------
const AC = new (window.AudioContext || window.webkitAudioContext)();
const OUTG = AC.createGain(), SFXG = AC.createGain(), MUSG = AC.createGain(), AMBG = AC.createGain();
SFXG.gain.value = 1; MUSG.gain.value = .5; AMBG.gain.value = .55;   // beds sit about 6 dB under the effects
[SFXG, MUSG, AMBG].forEach(g => g.connect(OUTG)); OUTG.connect(AC.destination);
let soundOn = (() => { try { return localStorage.getItem('rs_sound') !== '0'; } catch (e) { return true; } })(); OUTG.gain.value = soundOn ? 1 : 0;
const SNDN = ['click', 'swap', 'land', 'break', 'break_b', 'break_c', 'thunder', 'rime', 'rime_break', 'coin', 'coin_b', 'notch', 'breath', 'slam', 'quake', 'growl',
  'horn', 'gold_tide', 'frost', 'hoard_up', 'riser', 'win', 'amb_cave', 'amb_hoard', 'mus_base', 'mus_bonus'];
const SB = {}; const RR = { break: ['break', 'break_b', 'break_c'], coin: ['coin', 'coin_b'] }; const rrI = {};
const sndReady = Promise.all(SNDN.map(n => fetch('./snd/' + n + '.m4a').then(r => r.arrayBuffer()).then(b => AC.decodeAudioData(b)).then(d => { SB[n] = d; }).catch(() => {})));
function sfx(name, o = {}) {   // o: vol, rate, jit (random pitch spread), delay (ms)
  if (!soundOn || AC.state !== 'running') return; const set = RR[name]; if (set) { rrI[name] = ((rrI[name] || 0) + 1 + Math.floor(Math.random() * (set.length - 1))) % set.length; name = set[rrI[name]]; }
  const buf = SB[name]; if (!buf) return; (window.__sfxLog = window.__sfxLog || []).push(name); const src = AC.createBufferSource(), g = AC.createGain(); src.buffer = buf;
  src.playbackRate.value = (o.rate || 1) * (1 + (Math.random() * 2 - 1) * (o.jit ?? .04)) * (SPEED > 1 && o.turbo !== false ? 1.06 : 1); g.gain.value = o.vol ?? 1;
  src.connect(g); g.connect(SFXG); src.start(AC.currentTime + (o.delay || 0) / 1000);
}
const BED = { mus: null, amb: null };
function bed(kind, name, fade = 1.2) {   // swap a looping bed (music or ambience) with an equal-power style crossfade
  const cur = BED[kind]; if (cur && cur.name === name) return; const t = AC.currentTime;
  if (cur) { cur.g.gain.cancelScheduledValues(t); cur.g.gain.setValueAtTime(cur.g.gain.value, t); cur.g.gain.linearRampToValueAtTime(0, t + fade); cur.src.stop(t + fade + .05); }
  BED[kind] = null; const buf = SB[name]; if (!buf) return;
  const src = AC.createBufferSource(), g = AC.createGain(); src.buffer = buf; src.loop = true; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + fade);
  src.connect(g); g.connect(kind === 'mus' ? MUSG : AMBG); src.start(t); BED[kind] = { name, src, g };
}
function beds() { bed('mus', inBonus ? 'mus_bonus' : 'mus_base'); bed('amb', inBonus ? 'amb_hoard' : 'amb_cave'); }
let sndStarted = false;
function unlockSound() { if (AC.state !== 'running') AC.resume(); if (sndStarted) return; sndStarted = true; sndReady.then(() => { if (AC.state !== 'running') AC.resume(); beds(); }); }
window.addEventListener('keydown', e => { if (e.code !== 'Space' && e.key !== ' ') return; e.preventDefault(); if (e.repeat || menuOpen || REPLAYB) return; act('spin'); });   // space bar shows a move (there is no SPIN button)
window.addEventListener('pointerdown', unlockSound, true); window.addEventListener('keydown', unlockSound, true);
function setSound(on) { soundOn = on; try { localStorage.setItem('rs_sound', on ? '1' : '0'); } catch (e) {} OUTG.gain.setTargetAtTime(on ? 1 : 0, AC.currentTime, .05); if (on) unlockSound(); }
document.addEventListener('visibilitychange', () => { if (document.hidden) AC.suspend(); else if (sndStarted) AC.resume(); });

// ---------- the board that stays (v3): BD holds the cascade codes, B the tiles drawn for them ----------
const LET = 'RSEAMIOXY';
const BD = new Int8Array(N);
const letters = b => Array.from(b, v => LET[v]).join('');

// ---------- a round ----------
let ROUNDS = 0, WON = 0;
let busy = false, auto = false, autoLeft = 0, winNow = 0;
async function dropBoard(board, coinValues) {   // only at load: the first board falls in
  const old = B.map(t => t).filter(Boolean); B.fill(null);
  const gone = Promise.all(old.map((t, k) => tween(t.sp, { y: t.sp.y + G.ch * (R + 2), alpha: .6 }, 300, 'in', (k % C) * 18).then(() => t.sp.destroy({ children: true }))));
  await wait(old.length ? 140 : 0);
  const cv = new Map(coinValues || []); const moves = [];
  for (let i = 0; i < N; i++) { const t = makeTile(board[i], cv.get(i)); B[i] = t; placeCell(t, i); const ty = t.sp.y; t.sp.y = G.y - (R - Math.floor(i / C)) * G.ch - G.ch;
    moves.push(tween(t.sp, { y: ty }, 420, 'bounce', (i % C) * 40 + (R - 1 - Math.floor(i / C)) * 26)); }
  sfx('land', { delay: 330, vol: .9 }); sfx('land', { delay: 520, vol: .7 }); await Promise.all([...moves, gone]);
}
// WAIT: the board waits for a swipe. Any two neighbouring runes that make a line can be swiped. After 3 s with no swipe (or straight
// after a wrong swipe / SPIN) one move wiggles and the painted finger shows it. Only Auto, replays and the local video tour swipe by
// themselves (after 1 s; 0.6 s in turbo).
let WAIT = null;
function awaitSwipe(kind) {
  return new Promise(resolve => {
    const TOUR = !RGS_ON && DEMO.length > 0;   // the local video tour only (Engine launches with demo=true, which must NOT swipe for the player)
    const moves = K.validSwaps(BD); let pair = moves[Math.floor(Math.random() * moves.length)];
    let on = true, last = performance.now(), wig = null; const t0 = performance.now();
    const self = () => auto || REPLAYB || TOUR, selfAt = () => TOUR ? 1700 : SPEED > 1 ? 600 : 1000;
    const hand = new PIXI.Sprite(T.hand); hand.anchor.set(.428, .012); hand.visible = false; fxL.addChild(hand);   // anchored at the fingertip
    const say = lab(kind === 'bonus' ? 'SWIPE!' : 'SWIPE TO PLAY', Math.round(G.cell * .5), 0xfff4dc); say.anchor.set(.5); say.alpha = 0; popL.addChild(say);
    const stop = (v) => { if (!on) return; on = false; app.ticker.remove(f); hand.destroy(); say.destroy(); for (const i of pair) if (B[i]) { B[i].sp.rotation = 0; if (!down || down.i !== i) placeCell(B[i], i); } WAIT = null; clearInterval(iv); resolve(v); };
    const f = () => { if (!on) return; const now = performance.now(), idle = now - last > (TOUR ? 250 : 3000) && !down && !menuOpen;
      const [a, b] = pair, ta = B[a], tb = B[b]; if (!ta || !tb) return;
      say.x = G.x + G.cw * C / 2; say.y = G.y + G.ch * R * .5; say.alpha += ((idle ? 1 : 0) - say.alpha) * .12; if (say.width > G.cw * C) say.scale.set(G.cw * C / (say.width / say.scale.x));
      if (!idle) { if (wig) { ta.sp.rotation = tb.sp.rotation = 0; if (!down || down.i !== a) { ta.sp.x = cx(a); ta.sp.y = cy(a); } wig = null; } hand.visible = false; return; }
      if (!wig) wig = now;
      const tw = now - wig, wigOn = tw < 1100 || TOUR, k = wigOn ? Math.sin(tw / 70) * .16 * Math.min(1, tw / 200) * (TOUR ? 1 : Math.min(1, (1100 - tw) / 300)) : 0;
      ta.sp.rotation = k; tb.sp.rotation = -k; ta.sp.x = cx(a); ta.sp.y = cy(a);
      if (!TOUR && tw < 2000) { hand.visible = false; return; }   // first the wiggle, then 2 s later only the hand
      // the finger: pops in on the first stone, presses, drags it toward the second, lifts and pops out (a 1.5 s loop)
      const u = ((now - wig - (TOUR ? 0 : 2000)) % 1500) / 1500, sz = G.cell * 1.35 / T.hand.height, px = cx(b) - cx(a), py = cy(b) - cy(a);
      const low = Math.max(Math.floor(a / C), Math.floor(b / C)) >= R - 2; hand.rotation = low ? Math.PI : 0;   // near the bottom frame it points down from above
      const pop = u < .12 ? E.back(u / .12) : u > .86 ? 1 - (u - .86) / .14 : 1, press = u > .12 && u < .25 ? .9 : 1, m = u < .25 ? 0 : u < .7 ? E.io((u - .25) / .45) : 1;
      hand.visible = pop > .02; hand.scale.set(sz * pop * press); hand.x = cx(a) + px * m * .9; hand.y = cy(a) + py * m * .9 + G.cell * (low ? -.08 : .08); };
    app.ticker.add(f);
    const iv = setInterval(() => { if (on && self() && !menuOpen && performance.now() - last > selfAt()) stop(pair); }, 40);
    WAIT = { kind, get pair() { return pair; }, poke: () => { last = -1e9; }, touch: () => { last = performance.now(); },
      take: (sw) => stop(sw), cancel: () => stop(null) };
  });
}
let idleOn = false;
async function idleLoop() {   // between rounds: the board waits for the next swipe (that swipe is the bet)
  if (idleOn || busy || FATAL || REPLAY) return; idleOn = true;
  const sw = await awaitSwipe('idle'); idleOn = false;
  if (sw) playRound(sw);
}
async function doSwap(swap) {
  const [a, b] = swap; const ta = B[a], tb = B[b]; sfx('swap');
  await Promise.all([tween(ta.sp, { x: cx(b), y: cy(b), rotation: 0 }, 200, 'io'), tween(tb.sp, { x: cx(a), y: cy(a), rotation: 0 }, 200, 'io')]);
  B[a] = tb; B[b] = ta;
}
// build the book's waves on the real board (cascade.mjs), then draw every step
let waveK = 0;   // paying waves so far in this swipe's cascade
async function cascade(swap, waves, bet, opt) {
  waveK = 0;
  const want = waves.map(w => ({ s: w.s, c: w.c })); let res = null; const seed = (Math.random() * 2 ** 31) >>> 0;
  for (let k = 0; k < 120 && !(res && res.ok); k++) { const cp = Int8Array.from(BD); res = K.build(K.makeRng(seed, k), cp, swap, want, { thunderSwap: !!opt.thunderSwap, tries: k < 60 ? 300 : 1500 }); if (res.ok) BD.set(cp); }
  if (!res.ok) { console.error('cascade build failed', want); for (const w of waves) { if (w.pay > 0) { setWin(winNow + w.pay / 10 * bet); } } return; }
  await playSteps(res.steps, waves, bet);
  const bad = BD.some((v, i) => !B[i] || B[i].L !== LET[v]); if (bad) console.warn('board out of step');
}
const BRK = L => STONES.includes(L) ? L : 'X';
async function playSteps(steps, waves, bet) {
  for (const st of steps) {
    if (st.k === 'swap') continue;
    if (st.k === 'wave') await drawWave(st, st.bookWave >= 0 ? waves[st.bookWave] : null, bet);
    else if (st.k === 'fall') await drawFall(st);
    else if (st.k === 'snort') await drawSnort(st.cells);
    else if (st.k === 'shuffle') await drawShuffle(st.board);
  }
}
async function drawWave(st, bw, bet) {
  if (bw && bw.breath) { if (bw.breath > curBreath && bw.breath >= 3) { sfx('breath', { vol: Math.min(1, .4 + bw.breath * .04), jit: .03 }); puff(Math.min(1.6, 1 + bw.breath * .04)); if (bw.breath >= 8 && eyeGoal < 1) eyeTo(1); } setBreath(bw.breath, bw.hoard); }
  const lineCells = new Set(st.lines.flatMap(L => L.cells)), coins = st.coins.map(c => c[0]);
  const paidLines = st.lines.filter(L => L.paid), freeLines = st.lines.filter(L => !L.paid);
  if (st.lines.length) { await Promise.all([...paidLines.map(L => popRun(L.cells)), ...freeLines.map(L => popRun(L.cells, .6))]); const nk = lineCells.size; sfx('break', { jit: .07 }); if (nk > 4) sfx('break', { delay: 70, vol: .8, jit: .1 }); if (nk > 8) sfx('break', { delay: 150, vol: .7, jit: .12 }); }
  const brk = []; [...lineCells].forEach((i, k) => { const t = B[i]; if (t) brk.push(breakAt(i, BRK(t.L), k * 14)); });
  if (st.strikes.length) { await Promise.all(st.strikes.map(thunder)); const tk = new Set(); for (const s of st.strikes) { const r = Math.floor(s / C), c = s % C; for (let q = 0; q < C; q++) tk.add(r * C + q); for (let q = 0; q < R; q++) tk.add(q * C + c); }
    [...tk].forEach((i, k) => { if (lineCells.has(i) || coins.includes(i)) return; const t = B[i]; if (t) brk.push(breakAt(i, BRK(t.L), 40 + k * 10)); }); }
  if (st.shatter.length) sfx('rime_break', { delay: 40 }); if (st.crack.length) sfx('rime', { delay: 20 });
  for (const i of st.shatter) { const t = B[i]; if (t) brk.push(breakAt(i, 'X', 30)); }
  for (const i of st.crack) { const t = B[i]; if (t) { setTileTex(t, 'Y'); tween(t.sp, { 'scale.x': 1.12, 'scale.y': 1.12 }, 90, 'out').then(() => tween(t.sp, { 'scale.x': 1, 'scale.y': 1 }, 160, 'back')); } }
  const flights = coins.map((i, k) => { const t = B[i]; return t ? wait(80 + k * 90).then(() => coinToShip(t, i)) : null; });
  if (st.lines.some(L => L.cells.length >= 5)) shake(G.cell * .05, 200);
  await Promise.all(brk);
  if (bw && bw.pay > 0) { const cells = paidLines.flatMap(L => L.cells).concat(paidLines.length ? [] : coins);
    const mx = cells.length ? cells.reduce((a, i) => a + cx(i), 0) / cells.length : G.x + G.cw * 3, my = cells.length ? cells.reduce((a, i) => a + cy(i), 0) / cells.length : G.y + G.ch * 3;
    waveK++; const xb = bw.pay / 10, amt = xb * bet;   // each paying wave of a cascade hits harder than the one before
    if (xb >= 5) { shake(G.cell * Math.min(.16, .05 + xb * .004), 300); await wait(70 / SPEED); }   // a beat of hit-stop on a big wave
    const sz = Math.round(G.cell * Math.min(1.05, .62 + waveK * .08 + Math.min(.25, xb * .015)));
    popText(money(amt), mx, my, sz, waveK >= 4 ? 0xffe27a : 0xf6d36b, 520 + Math.min(420, waveK * 70));
    if (bw.breath > 1) wait(120).then(() => popText('x' + bw.breath, mx + sz * 1.6, my - sz * .75, Math.round(sz * .62), 0x9fe3ff, 420 + Math.min(420, waveK * 70)));
    coinsToBar(cells.length ? cells : [24], Math.min(18, 4 + Math.round(Math.sqrt(xb) * 3)), winNow + amt); }
  await Promise.all(flights.filter(Boolean));
}
async function drawFall(st) {   // survivors fall to their new cells, then the new runes (and coins) drop in from above
  const nb = B.slice(); for (const [i] of st.moves) nb[i] = null; for (const [i, j] of st.moves) nb[j] = B[i]; for (let i = 0; i < N; i++) B[i] = nb[i];
  const moves = [];
  for (const [, j] of st.moves) { const t = B[j]; if (!t) continue; const dist = cy(j) - t.sp.y; moves.push(tween(t.sp, { x: cx(j), y: cy(j) }, 180 + Math.sqrt(Math.max(0, dist) / G.ch) * 120, 'bounce', (j % C) * 22)); }
  const perCol = {}; for (const [i] of st.drops) { const c = i % C; perCol[c] = (perCol[c] || 0) + 1; }
  for (const [i, v, cv] of st.drops) { const t = makeTile(LET[v], v === K.COIN ? cv : undefined); placeCell(t, i); B[i] = t; const r = Math.floor(i / C), c = i % C;
    t.sp.y = G.y - (perCol[c] - r) * G.ch - G.ch * .4; const dist = cy(i) - t.sp.y; moves.push(tween(t.sp, { y: cy(i) }, 180 + Math.sqrt(dist / G.ch) * 120, 'bounce', c * 22)); }
  if (moves.length) sfx('land', { delay: 170, vol: .6, jit: .08 }); await Promise.all(moves); await wait(60);
}
async function drawSnort(cells) {   // the giant snorts: a frost gust shatters runes on the top row (no pay), and new ones fall
  sfx('breath', { vol: 1, jit: 0 }); puff(1.6); if (eyeGoal < 1) eyeTo(1); shake(G.cell * .07, 420);
  popText('THE GIANT SNORTS!', G.x + G.cw * C / 2, G.y + G.ch * .5, Math.round(G.cell * .4), 0x9fe3ff, 500);
  await wait(260); sfx('rime_break', { jit: .05 });
  await Promise.all(cells.map((i, k) => { const t = B[i]; return t ? breakAt(i, 'X', k * 45) : null; }).filter(Boolean));
}
async function drawShuffle(board) {   // no move left: the runes spin and come back in a new order (rare)
  sfx('frost', { vol: .7 }); await Promise.all(B.map((t, i) => t && STONES.includes(t.L) ? tween(t.sp, { rotation: Math.PI, 'scale.x': .2, 'scale.y': .2 }, 220, 'in', (i % C) * 20) : null).filter(Boolean));
  board.forEach((v, i) => { const t = B[i]; if (t && STONES.includes(t.L) && LET[v] !== t.L) setTileTex(t, LET[v]); });
  await Promise.all(B.map((t, i) => t && STONES.includes(t.L) ? tween(t.sp, { rotation: 0, 'scale.x': 1, 'scale.y': 1 }, 260, 'back', (i % C) * 20) : null).filter(Boolean));
  B.forEach((t, i) => t && placeCell(t, i));
}
async function playRound(swap) {
  if (busy || FATAL || (REPLAY && !REPLAYB)) return; const res = RESUME, bet = BETS[betI], cost = bet * MODES[MODE];
  if (!REPLAYB && !res && cost > balance + 1e-9) { if (swap && B[swap[0]]) placeCell(B[swap[0]], swap[0]); lowBalance(); auto = false; autoLeft = 0; refreshBar(); idleLoop(); return; }   // no play request goes out
  if (WAIT) WAIT.cancel();
  if (res) { RESUME = null; if (TXT.resume) { TXT.resume.destroy({ children: true }); TXT.resume = null; } }
  busy = true; PACE = 1; refreshBar(); setWin(0); if (eyeGoal) eyeTo(0, 90); notchN = 0; shipL.removeChildren().forEach(c => c.destroy());
  const early = swap && !res && !REPLAYB ? doSwap(swap) : null;   // a fresh swipe moves at once while the server answers
  let book; try { if (!RGS_ON && !REPLAYB && !res) balance -= cost; setBalance(balance); book = res ? { events: res.state || [], payoutMultiplier: Math.round((res.payoutMultiplier || 0) * 100) } : await nextBook(bet); }
  catch (e) { if (early) { await early; await doSwap([swap[1], swap[0]]); } busy = false; auto = false; autoLeft = 0; if (!RGS_ON && !REPLAYB && !res) balance += cost; setBalance(balance); popText(e.code === 'ERR_IPB' ? 'BALANCE TOO LOW' : 'CONNECTION PROBLEM. PLEASE TRY AGAIN.', app.screen.width / 2, app.screen.height / 2, Math.round(G.cell * .42), 0xffffff, 1800); refreshBar(); idleLoop(); return; }
  setBalance(balance); if (early) await early; else if (swap && res && B[swap[0]]) placeCell(B[swap[0]], swap[0]);
  for (const ev of book.events) {
    if (ev.type === 'round') {
      setBreath(ev.breathStart || 1);
      let sw = early ? swap : null; if (!sw) { const mv = K.validSwaps(BD); sw = mv[Math.floor(Math.random() * mv.length)]; await doSwap(sw); }
      await cascade(sw, book.events.filter(e => e.type === 'wave'), bet, { thunderSwap: ev.thunderSwap });
    }
    else if (ev.type === 'voyage') { if (ev.notches >= 5) { sfx('riser'); eyeTo(3, 110); puff(1.5); } /* the bonus event that follows plays the HOARD VOYAGE title */ }
    else if (ev.type === 'bonus') { await bonusStart(ev); }
    else if (ev.type === 'swipe') { await bonusSwipe(ev, bet); }
    else if (ev.type === 'bonusEnd') { await bonusEnd(ev, bet); }
    else if (ev.type === 'end') { winNow = ev.win / 10 * bet; setWin(winNow); if (!book.events.some(e => e.type === 'bonusEnd')) await tier(ev.win / 10, bet); }   // a voyage already had its HOARD TOTAL
  }
  if (REPLAYB) { /* nothing to settle */ }
  else if (RGS_ON && book.payoutMultiplier > 0) { let ok = false; for (let k = 0; k < 2 && !ok; k++) { try { const d = await rgsPost('/wallet/end-round', {}); balance = d.balance.amount / API; ok = true; } catch (e) { await wait(1000); } }
    if (!ok) { busy = false; auto = false; autoLeft = 0; FATAL = 'settle'; openMenu('error'); return; } }
  else if (!RGS_ON && !REPLAYB) balance += winNow;
  ROUNDS++; WON += winNow; setBalance(balance); busy = false;
  if (REPLAYB) { auto = false; await wait(700); openMenu('replay_again'); return; }
  if (MINFO[MODE].buy) { MODE = homeMode; auto = false; }
  if (auto && --autoLeft <= 0) { auto = false; autoLeft = 0; }
  refreshBar(); if (menuOpen && menuPage === 'modes' && !confirmFor) drawMenu();
  idleLoop();
}
let hoardNow = 1, swipesLeft = 0, swipeN = 0, inBonus = false;
async function sceneWipe(toGold) {   // a molten tide rises (into the hoard) or frost creeps down (back to the cold); never a cross-fade
  const P = G.portrait ? PL.phone : PL.desktop; const tex = toGold ? (G.portrait ? T.gold_phone : T.gold_desktop) : (G.portrait ? T.plate_phone : T.plate_desktop);
  const W = app.screen.width, H = app.screen.height; const nu = new PIXI.Sprite(tex); nu.scale.set(G.s); nu.x = plate.x; nu.y = plate.y;
  const edge = new PIXI.Sprite(tex); edge.width = W; edge.height = H; edge.tint = 0xc8ccd4;   // covers the side strips during the wipe
  const wings = new PIXI.Container(); addWings(wings, toGold);
  const nuHead = new PIXI.Sprite(); placeHead(nuHead, tex, G.s, plate.x, plate.y);
  const holder = new PIXI.Container(); holder.addChild(edge, wings, nu, nuHead); world.addChildAt(holder, world.getChildIndex(wingL) + 1);
  const m = new PIXI.Graphics(); world.addChild(m); holder.mask = m; const teeth = [...Array(24)].map(() => Math.random());
  const o = { u: 0 }; shake(G.cell * .12, 900); sfx(toGold ? 'gold_tide' : 'frost', { jit: 0 }); setTimeout(beds, 300);
  const draw = () => { const u = o.u, y = toGold ? H * (1 - u * 1.08) : H * (u * 1.08); m.clear(); const pts = [];
    for (let k = 0; k <= 24; k++) pts.push(W * k / 24, y + (teeth[k % 24] - .5) * G.cell * .7 * (toGold ? 1 : -1));
    if (toGold) m.poly([0, H, ...pts, W, H]).fill(0xffffff); else m.poly([0, 0, ...pts, W, 0]).fill(0xffffff); };
  app.ticker.add(draw); await tween(o, { u: 1 }, 1100, 'io'); app.ticker.remove(draw);
  G.gold = toGold; eyeState = eyeGoal = 0; frostStage = 0; holder.mask = null; m.destroy(); holder.destroy({ children: true }); layout();
}
function addWings(cont, gold) {   // the painted extensions (art/raw/wings, tools/cut_wings.py): 60 px of each fades over the plate edge
  cont.removeChildren().forEach(c => c.destroy()); if (G.portrait || plate.x <= 0) return; const P = PL.desktop, ov = 60, sc = gold ? 'gold' : 'plate';
  const l = new PIXI.Sprite(T['wing_' + sc + '_L']), r = new PIXI.Sprite(T['wing_' + sc + '_R']); l.scale.set(G.s); r.scale.set(G.s);
  l.x = plate.x - (l.texture.width - ov) * G.s; r.x = plate.x + (P.w - ov) * G.s; l.y = r.y = plate.y; cont.addChild(l, r);
}
function bonusHud() { if (TXT.breath) { TXT.breath.text = inBonus ? 'SWIPE ' + swipeN + ' OF ' + (swipeN + swipesLeft) + '      HOARD x' + hoardNow : "GIANT'S BREATH x" + curBreath; TXT.breath.style.fill = inBonus ? 0xffd25a : 0x9fe3ff; } }
async function bonusStart(ev) {
  hoardNow = ev.hoard; swipesLeft = ev.swipes; swipeN = 0; inBonus = true;
  shake(G.cell * .1, 700); sfx('growl', { jit: 0 }); await wait(500); sfx('horn', { jit: 0, delay: 150 });
  await showTitle('voyage', null, { hold: 300, big: true });
  await sceneWipe(true);
  await popText(ev.swipes + ' SWIPES   HOARD x' + ev.hoard, app.screen.width / 2, app.screen.height * .42, Math.round(G.cell * .55), 0xffe9a6, 700);
  bonusHud(); PACE = 1.35;
}
function coinShower(ms, rate = 1) {   // painted coins pour from the top of the screen, tumbling under gravity, for ms
  const W = app.screen.width, H = app.screen.height, L = new PIXI.Container(); titleL.addChildAt(L, 0); const fl = []; const kinds = ['c_gold', 'c_gold', 'c_silver', 'c_bronze'];
  const t0 = performance.now(); let acc = 0;
  const f = () => { const now = performance.now(); if (now - t0 < ms) { acc += rate * SPEED; while (acc >= 1) { acc -= 1; const sp = new PIXI.Sprite(T[kinds[Math.floor(Math.random() * 4)]]); sp.anchor.set(.5);
        const z = G.cell * (.35 + Math.random() * .4); sp.width = sp.height = z; sp.x = Math.random() * W; sp.y = -z; L.addChild(sp); fl.push({ sp, vx: (Math.random() - .5) * 3, vy: 2 + Math.random() * 4, vr: (Math.random() - .5) * .25 }); } }
    for (const c of fl) { c.sp.x += c.vx * SPEED; c.sp.y += c.vy * SPEED; c.vy += .32 * SPEED; c.sp.rotation += c.vr * SPEED; if (c.sp.y > H + G.cell) c.sp.visible = false; }
    if (now - t0 > ms && fl.every(c => !c.sp.visible)) { app.ticker.remove(f); L.destroy({ children: true }); } };
  app.ticker.add(f);
}
async function bonusEnd(ev, bet) {
  PACE = 1; const x = ev.pay / 10;   // the whole voyage's win in bets: the bigger it is, the longer it counts and the harder it rains
  sfx('win', { jit: 0, delay: 250 }); sfx('quake', { jit: 0, vol: .7 }); sfx('horn', { jit: 0, delay: 500, vol: .8 }); shake(G.cell * .1, 600);
  const count = x >= 100 ? 4200 : x >= 20 ? 3200 : 2400; coinShower(count + 1800, x >= 100 ? 1.6 : x >= 20 ? 1 : .6);
  if (x > 0) { if (TXT.win) { TXT.win.scale.set(TXT.win.scale.x * 1.4); tween(TXT.win, { 'scale.x': TXT.win.scale.x / 1.4, 'scale.y': TXT.win.scale.y / 1.4 }, 400, 'back'); } }
  await showTitle('total', x * bet, { big: true, count, hold: 2400 });
  inBonus = false; await sceneWipe(false); bonusHud();
}
async function bonusSwipe(ev, bet) {
  notchN = 0; shipL.removeChildren().forEach(c => c.destroy()); swipeN = ev.n; swipesLeft = ev.swipesLeft - (ev.extraSwipes || 0); bonusHud();   // the +2 shows only once it is won
  const sw = await awaitSwipe('bonus'); await doSwap(sw); await cascade(sw, ev.waves, bet, {});
  if (ev.hoard !== hoardNow) { hoardNow = ev.hoard; bonusHud(); sfx('hoard_up', { jit: .02 }); if (TXT.breath) { TXT.breath.scale.set(1.5); tween(TXT.breath, { 'scale.x': 1, 'scale.y': 1 }, 420, 'back'); } }
  if (ev.extraSwipes) { swipesLeft = ev.swipesLeft; bonusHud(); sfx('horn', { vol: .6, rate: 1.1, jit: 0 }); }
  if (ev.extraSwipes) await popText('+' + ev.extraSwipes + (ev.extraSwipes === 1 ? ' SWIPE' : ' SWIPES'), app.screen.width / 2, G.y + G.ch, Math.round(G.cell * .5), 0x9fe3ff, 500);
}

// ---------- painted titles: rebuilt from their carved pieces; each strip slams down in turn, the chips burst off, then it all falls away ----------
const titleL = new PIXI.Container(); app.stage.addChild(titleL);
async function showTitle(name, sub, opts = {}) {
  const M = TT[name], W = app.screen.width, H = app.screen.height, gold = name === 'voyage' || name === 'total';
  const tw = Math.min(W * (G.portrait ? .94 : .62), (opts.big ? 1.15 : 1) * G.cw * C * 1.35), s = tw / M.w, c = new PIXI.Container(); titleL.addChild(c);
  const gx = G.x + G.cw * C / 2; c.x = Math.max(8, Math.min(W - tw - 8, gx - tw / 2)); c.y = (opts.y || G.y + G.ch * R * .4) - M.h * s / 2;
  const dim = new PIXI.Graphics().rect(0, 0, W, H).fill({ color: 0x05080d, alpha: gold ? .35 : .42 }); dim.alpha = 0; titleL.addChildAt(dim, 0); tween(dim, { alpha: 1 }, 160);
  const mk = q => { const sp = new PIXI.Sprite(new PIXI.Texture({ source: T['t_' + name].source, frame: new PIXI.Rectangle(q.ax, q.ay, q.w, q.h) })); sp.anchor.set(.5); sp.scale.set(s); sp.hx = (q.x + q.w / 2) * s; sp.hy = (q.y + q.h / 2) * s; c.addChild(sp); return sp; };
  const parts = M.pieces.filter(q => q.k === 'part').map(mk), chips = M.pieces.filter(q => q.k === 'chip').map(mk);
  chips.forEach(sp => { sp.x = sp.hx; sp.y = sp.hy; sp.visible = false; });
  const st = (opts.stagger || 45);
  await Promise.all(parts.map((sp, i) => { sp.x = sp.hx; sp.y = sp.hy - H * .55; sp.rotation = (Math.random() - .5) * .5; sp.scale.set(s * 1.25);
    return tween(sp, { y: sp.hy, rotation: 0, 'scale.x': s, 'scale.y': s }, 300, 'back', i * st).then(() => { if (i === 0 || i === parts.length - 1 || i % 3 === 0) sfx('slam', { vol: i === parts.length - 1 ? 1 : .45, jit: .08 }); shake(G.cell * (opts.big ? .07 : .035), 160);
      sp.scale.set(s * 1.12, s * .86); tween(sp, { 'scale.x': s, 'scale.y': s }, 200, 'back'); }); }));   // land: squash, then settle
  // the chips burst off and fall under gravity
  const fly = chips.map(sp => ({ sp, vx: (sp.hx - tw / 2) / tw * 9 + (Math.random() - .5) * 4, vy: -4 - Math.random() * 6, vr: (Math.random() - .5) * .3 }));
  chips.forEach(sp => { sp.visible = true; }); const g = () => { for (const f of fly) { f.sp.x += f.vx * SPEED; f.sp.y += f.vy * SPEED; f.vy += .45 * SPEED; f.sp.rotation += f.vr * SPEED; } }; app.ticker.add(g);
  tween(c, { 'scale.x': 1, 'scale.y': 1 }, 1); c.pivot.set(tw / 2, M.h * s / 2); c.x += tw / 2; c.y += M.h * s / 2; c.scale.set(1.08); tween(c, { 'scale.x': 1, 'scale.y': 1 }, 260, 'back');
  let amt = null;
  if (sub) { amt = lab('', Math.round(Math.max(18, M.h * s * (name === 'total' ? .6 : .42))), gold ? 0xffe9a6 : 0xffffff); amt.anchor.set(.5, 0); amt.x = tw / 2; amt.y = M.h * s * .98; c.addChild(amt);
    if (typeof sub === 'number') { const o = { v: 0 }; const up = () => { amt.text = money(Math.round(o.v * 10 ** CDP) / 10 ** CDP); };   // the count-up runs in whole cents; the true amount lands at the end
      app.ticker.add(up); let tk = 0; const tick = setInterval(() => { if (++tk % 2 === 0) sfx('coin', { vol: .35, rate: 1 + Math.min(.5, o.v / sub * .5), jit: .04 }); }, 90); await tween(o, { v: sub }, opts.count || 900, 'out'); app.ticker.remove(up); clearInterval(tick); amt.text = money(sub);
      amt.scale.set(1.25); tween(amt, { 'scale.x': 1, 'scale.y': 1 }, 240, 'back'); } else { amt.text = soc(sub); } }
  await wait(opts.hold || 1100);
  // exit: the strips drop away one after another
  await Promise.all(parts.map((sp, i) => tween(sp, { y: sp.hy + H, rotation: (Math.random() - .5) * .8 }, 380, 'in', i * 25)).concat(amt ? [tween(amt, { y: amt.y + H }, 380, 'in', 60)] : []));
  app.ticker.remove(g); await tween(dim, { alpha: 0 }, 140); dim.destroy(); c.destroy({ children: true });
}
const TIERS = [[500, 'giant'], [100, 'aval'], [25, 'rumble'], [10, 'crack']];
async function tier(x, bet) { const t = TIERS.find(([m]) => x >= m); if (!t) return;
  sfx('win', { jit: 0, delay: 250 }); if (t[0] >= 100) sfx('quake', { jit: 0 }); if (t[0] >= 500) sfx('growl', { jit: 0, delay: 400 });
  if (t[0] >= 100 && !inBonus) { eyeTo(t[0] >= 500 ? 3 : 2, 90); puff(t[0] >= 500 ? 1.6 : 1.3); }
  if (t[0] >= 25) coinShower({ rumble: 2400, aval: 3400, giant: 4400 }[t[1]], { rumble: .5, aval: 1, giant: 1.7 }[t[1]]); shake(G.cell * (t[0] >= 100 ? .1 : .05), 500);
  await showTitle(t[1], x * bet, { big: t[1] === 'giant' || t[1] === 'aval', count: { crack: 700, rumble: 1100, aval: 1800, giant: 2600 }[t[1]], hold: 900 + (t[0] >= 100 ? 600 : 0) }); if (eyeGoal && !inBonus) eyeTo(0, 120); }

// ---------- swipe input on the grid: any two neighbouring runes that make a line ----------
let down = null;
const cellAt = (x, y) => { const c = Math.floor((x - G.x) / G.cw), r = Math.floor((y - G.y) / G.ch); return c >= 0 && c < C && r >= 0 && r < R ? r * C + c : -1; };
const toward = (i, dx, dy) => { const r = Math.floor(i / C), c = i % C; if (Math.abs(dx) >= Math.abs(dy)) return dx > 0 ? (c < C - 1 ? i + 1 : -1) : (c > 0 ? i - 1 : -1); return dy > 0 ? (r < R - 1 ? i + C : -1) : (r > 0 ? i - C : -1); };
app.stage.eventMode = 'static'; app.stage.hitArea = app.screen;
app.stage.on('pointerdown', e => { if (menuOpen || !WAIT) { down = null; return; } const p = e.global, i = cellAt(p.x, p.y); if (i < 0) return; down = { x: p.x, y: p.y, i }; WAIT.touch(); });
app.stage.on('pointermove', e => { if (!down || !WAIT || menuOpen) return; const i = down.i, t = B[i]; if (!t || !K.isStone(BD[i])) return;
  const dx = e.global.x - down.x, dy = e.global.y - down.y, o = toward(i, dx, dy); if (o < 0) { placeCell(t, i); return; }
  const vx = cx(o) - cx(i), vy = cy(o) - cy(i), L = Math.hypot(vx, vy), d = Math.max(0, Math.min(L * .4, (dx * vx + dy * vy) / L));   // the stone follows the finger toward its neighbour
  t.sp.x = cx(i) + vx / L * d; t.sp.y = cy(i) + vy / L * d; });
app.stage.on('pointerup', e => { if (menuOpen || !down) { down = null; return; } const p = e.global, dx = p.x - down.x, dy = p.y - down.y, i = down.i, len = Math.hypot(dx, dy); down = null;
  if (!WAIT) return; const o = len > G.cell * .25 ? toward(i, dx, dy) : -1;
  if (o >= 0 && K.isSwap(BD, i, o)) { WAIT.take([i, o]); return; }
  if (B[i]) { const t = B[i].sp; tween(t, { x: cx(i), y: cy(i) }, 160, 'back'); if (len > G.cell * .15) { sfx('click', { rate: .8, jit: .05 }); const x0 = cx(i); tween(t, { x: x0 + G.cell * .06 }, 50).then(() => tween(t, { x: x0 - G.cell * .06 }, 70)).then(() => tween(t, { x: x0 }, 60)); } }
  WAIT.poke(); });   // not a match: the stone shakes "no" and the finger shows a move

// ---------- the painted bet bar (standard slot layout) ----------
const bar = new PIXI.Container(); ui.addChild(bar);
const TXT = {}; const BTN = {};
function lab(str, size, color = 0xe8e0cd, ink = true) { return new PIXI.Text({ text: soc(str), style: { fontFamily: 'Germania', fontSize: size, fill: color, ...(ink ? { stroke: { color: 0x14161c, width: Math.max(2, size * .16) } } : {}) } }); }
function plaque(key, w, h) { const s = new PIXI.Sprite(T[key]); s.anchor.set(.5); s.width = w; s.height = h; return s; }
function button(id, size, label, skin = id, ls = 0) {   // skin: the art to wear (AUTO wears the big round arrows button)
  const c = new PIXI.Container(); const s = new PIXI.Sprite(T['btn_' + skin]); s.anchor.set(.5); s.width = s.height = size; c.addChild(s); c.spr = s; c.eventMode = 'static'; c.cursor = 'pointer';
  c.on('pointerdown', ev => { ev.stopPropagation(); s.texture = T['btn_' + skin + '_down']; c.scale.set(.94); sfx('click', { jit: .05 }); });
  const up = ev => { s.texture = T['btn_' + skin]; c.scale.set(1); }; c.on('pointerupoutside', up);
  c.on('pointerup', ev => { ev.stopPropagation(); up(); act(id); });
  if (label) { const t = lab(label, ls || Math.max(G.portrait ? 10 : 7, size * .3)); t.anchor.set(.5, 1); t.y = -size * .5 - 1; c.addChild(t); c.lab = t; }
  BTN[id] = c; return c;
}
function buildBar() {
  bar.removeChildren().forEach(c => c.destroy({ children: true }));
  const W = app.screen.width, H = app.screen.height, bh = G.barRef, y0 = H - G.barH;
  // the painted bar in three slices (knotwork / calm stone face / ice ledge) so the face can be as tall as the controls need
  if (!T.panel_top) { const img = T.panel.source.resource, pw = T.panel.width, cut = (y, h) => { const c = document.createElement('canvas'); c.width = pw; c.height = h; c.getContext('2d').drawImage(img, 0, y, pw, h, 0, 0, pw, h); return PIXI.Texture.from(c); };
    T.panel_top = cut(0, 70); T.panel_mid = cut(90, 100); T.panel_bot = cut(198, T.panel.height - 198); }
  const k = G.portrait ? bh * .62 / T.panel.height : bh * 1.04 / T.panel.height, topH = G.portrait ? 0 : 70 * k, botH = (T.panel.height - 198) * k, bandTop = G.portrait ? H - G.barH : H - bh * 1.04;
  const slice = (tex, y, h) => { const t = new PIXI.TilingSprite({ texture: tex, width: W + 20, height: h }); t.tileScale.set(k, h / tex.height); t.x = -10; t.y = y; bar.addChild(t); };
  slice(T.panel_mid, bandTop + topH - 2, H - bandTop - topH - botH + 4); if (topH) slice(T.panel_top, bandTop, topH); slice(T.panel_bot, H - botH, botH);
  const face = bandTop + topH, fh = H - botH - face, fc = face + fh / 2;   // the calm face between the knotwork and the ice
  const u = G.portrait ? Math.min(W / 400, bh / 72) : Math.min(W / 400, bh / 48);   // 1 unit = 1 px of the 400-wide design
  const vs = Math.round(11.5 * u), ls = Math.round(7.4 * u);
  const put = (o, x, y) => { o.x = x; o.y = y; bar.addChild(o); return o; };
  const valBox = (key, id, x, y, w, h, title, col = 0xe8e0cd) => { put(plaque(key, w, h), x, y); const t = lab('', vs, 0x1e1812, false); t.anchor.set(.5); put(t, x, y + 1); TXT[id] = t; const l = lab(title, ls, col); l.anchor.set(.5, 1); put(l, x, y - h / 2 - 1); TXT[id + '_l'] = l; };
  if (REPLAYB) {   // a replay shows no betting controls: only the win and a compact copy of the Bet Replay panel
    const yc = fc + ls * .55, X = v => W / 2 + (v - 200) * u;
    valBox('plaque_win', 'win', X(G.portrait ? 270 : 244), yc, 17 * u * 5.5, 17 * u, 'WIN', 0xf4c448);
    const rc = lab(replayCardText(), Math.round((G.portrait ? 9 : 8.5) * u)); rc.anchor.set(.5); put(rc, X(G.portrait ? 105 : 110), yc); TXT.rc = rc;
    put(plaque('plaque_mid', 1, 1), -99, -99); put(plaque('plaque_mid', 1, 1), -99, -99); TXT.bal = lab('', 1); TXT.bet = lab('', 1);
  } else if (!G.portrait) {
    const sm = Math.min(17 * u, fh * .62), ph = Math.min(14.5 * u, fh * .52), yc = fc + ls * .55, X = v => W / 2 + (v - 200) * u;
    put(button('menu', sm, 'MENU'), X(22), yc);
    valBox('plaque_mid', 'bal', X(76), yc, ph * 3.4, ph, 'BALANCE');
    put(button('minus', sm * .9), X(122), yc); valBox('plaque_mid', 'bet', X(155), yc, ph * 3.4, ph, 'BET'); put(button('plus', sm * .9), X(188), yc);
    valBox('plaque_win', 'win', X(254), yc, ph * 1.12 * 5.5, ph * 1.12, 'WIN', 0xf4c448);
    put(button('turbo', sm, 'TURBO'), X(316), yc); put(button('auto', sm * 1.3, 'AUTO', 'spin'), X(368), yc + sm * .08);   // no SPIN: swiping is the play, AUTO is the one big button
  } else {   // portrait: three values on top, controls below with the big AUTO button on the right
    // Dave, 18 Dec (phone test): buttons and value text 25% bigger; buttons sit just above the ice, the values just above them
    // the bar keeps its slim height: padding trimmed instead, the plaques keep their height and their text grows into them
    const ph = bh * .22, sm = bh * .3125, ttl = Math.round(bh * .105), bl = Math.round(bh * .094), r2 = H - botH - bh * .006 - sm / 2, r1 = bandTop + bh * .012 + ttl + ph / 2;
    const valBoxP = (key, id, x, w, title, col) => { put(plaque(key, w, ph), x, r1); const t = lab('', Math.round(bh * .158), 0x1e1812, false); t.anchor.set(.5); put(t, x, r1 + 1); TXT[id] = t; const l = lab(title, ttl, col || 0xe8e0cd); l.anchor.set(.5, 1); put(l, x, r1 - ph / 2 - 1); TXT[id + '_l'] = l; };
    valBoxP('plaque_mid', 'bal', W * .19, W * .33, 'BALANCE'); valBoxP('plaque_mid', 'bet', W * .5, W * .24, 'BET'); valBoxP('plaque_win', 'win', W * .8, W * .34, 'WIN', 0xf4c448);
    put(button('menu', sm, 'MENU', 'menu', bl), W * .09, r2); put(button('minus', sm, 'BET -', 'minus', bl), W * .25, r2); put(button('plus', sm, 'BET +', 'plus', bl), W * .41, r2);
    put(button('turbo', sm, 'TURBO', 'turbo', bl), W * .58, r2); put(button('auto', sm * 1.08, 'AUTO', 'spin', bl), W * .8, r2 - sm * .02);
  }
  // Giant's Breath readout above the grid
  const br = lab('', Math.round(G.cell * .42), 0x9fe3ff); br.anchor.set(.5); br.style.stroke = { color: 0x0c1016, width: Math.max(3, Math.round(G.cell * .42) * .26) }; br.style.dropShadow = { color: 0x0c1016, alpha: 1, blur: 0, distance: Math.max(2, G.cell * .04), angle: Math.PI / 2 }; br.x = G.x + G.cw * C / 2; br.y = G.y - G.ch * .32; bar.addChild(br); TXT.breath = br;
  if (RESUME && !REPLAYB) {   // a round left open waits for the player's swipe or AUTO
    const m = lab('YOUR LAST ROUND IS WAITING\nSWIPE OR PRESS AUTO TO FINISH IT', Math.round(G.cell * .4), 0xfff4dc); m.style.align = 'center'; m.anchor.set(.5);
    m.x = G.x + G.cw * C / 2; m.y = G.y + G.ch * R / 2; if (m.width > G.cw * C * .9) m.scale.set(G.cw * C * .9 / m.width);
    const box = new PIXI.Container(), dim = new PIXI.Graphics().rect(G.x, m.y - m.height * .8, G.cw * C, m.height * 1.6).fill({ color: 0x070a10, alpha: .62 }); box.addChild(dim, m); bar.addChild(box); TXT.resume = box;
    box.alpha = 0; tween(box, { alpha: 1 }, 300); }
  refreshBar(); setBreath(curBreath, curHoard);
}
function fit(t, maxW) { t.scale.set(1); if (t.width > maxW) t.scale.set(maxW / t.width); }
let shownWin = 0, curBreath = 1, curHoard = 0;
function setBalance(v) { if (TXT.bal) { TXT.bal.text = money(v); fit(TXT.bal, TXT.bal.parent ? bar.children.find(c => c.texture === T.plaque_mid).width * .71 : 999); } }
function setWin(v) { if (v === 0) countId++; winNow = v; shownWin = v; if (TXT.win) { TXT.win.text = v > 0 ? money(v) : ''; fit(TXT.win, bar.children.find(c => c.texture === T.plaque_win).width * .75); } }
function setBreath(b, h) { curBreath = b; curHoard = h || 0; frostTo(b); if (TXT.breath) { if (inBonus) { TXT.breath.text = 'SWIPE ' + swipeN + ' OF ' + (swipeN + swipesLeft) + "      BREATH x" + b + '   HOARD x' + hoardNow; TXT.breath.style.fill = 0xffd25a; } else { TXT.breath.text = "GIANT'S BREATH x" + b; TXT.breath.style.fill = 0x9fe3ff; } } }
function refreshBar() {
  if (!TXT.bet) return; TXT.bet.text = money(BETS[betI] * MODES[MODE]); if (TXT.bet_l) TXT.bet_l.text = soc(MODE === 'BASE' ? 'BET' : MINFO[MODE].name); fit(TXT.bet, bar.children.filter(c => c.texture === T.plaque_mid)[1].width * .71);
  setBalance(balance); setWin(winNow);
  if (BTN.turbo) BTN.turbo.lab.text = SPEED > 1 ? 'TURBO ON' : 'TURBO'; if (BTN.auto) { BTN.auto.lab.text = auto ? 'STOP ' + autoLeft : 'AUTO'; if (BTN.auto.labW) fit(BTN.auto.lab, BTN.auto.labW); }
  for (const id of ['minus', 'plus', 'menu']) if (BTN[id]) BTN[id].alpha = busy ? .5 : 1;
}
function lowBalance() { flashBalance(); popText('BALANCE TOO LOW', app.screen.width / 2, app.screen.height * .45, Math.round(G.cell * .5), 0xffffff, 1200); }
function flashBalance() { if (TXT.bal) { TXT.bal.style.fill = 0xb3261e; setTimeout(() => { TXT.bal.style.fill = 0x1e1812; }, 700); } }
function act(id) {
  if (FATAL) return;
  if (id === 'spin') { if (RESUME && WAIT && !busy) { WAIT.take(WAIT.pair); return; } if (WAIT) { WAIT.poke(); popText('SWIPE ANY MATCH', G.x + G.cw * C / 2, G.y + G.ch * R * .5, Math.round(G.cell * .42), 0xffffff, 700); } }   // SPIN never swipes for the player: it shows a move
  else if (id === 'minus' && !busy && !RESUME) { betI = Math.max(0, betI - 1); refreshBar(); restamp(); }
  else if (id === 'plus' && !busy && !RESUME) { betI = Math.min(BETS.length - 1, betI + 1); refreshBar(); restamp(); }
  else if (id === 'turbo') { SPEED = SPEED > 1 ? 1 : 2; try { localStorage.setItem('rs_turbo', SPEED > 1 ? '1' : '0'); } catch (e) {} refreshBar(); }
  else if (id === 'auto') { if (RESUME) { if (WAIT) WAIT.take(WAIT.pair); return; } if (auto) { auto = false; autoLeft = 0; refreshBar(); } else if (!busy) openMenu('auto'); }
  else if (id === 'menu' && !RESUME) openMenu('modes');   // open in a round too (sound switch, rules); modes are picked only between rounds
}
function restamp() { for (const t of B) if (t && t.sp.lab) { t.sp.lab.text = coinLabel(t.v); } }

// ---------- the menus: modes + CONFIRM, rules, Bet Replay (one carved slate tablet that drops in and settles) ----------
const menuL = new PIXI.Container(); app.stage.addChild(menuL); menuL.visible = false;
let menuOpen = false, menuPage = 'modes', confirmFor = null, rulesI = 0;
const xs = v => (+v).toLocaleString('en-US', { maximumFractionDigits: 2 }) + 'x';
function replayCardText() { if (!REPLAYB) return ''; const base = BETS[0], cm = REPLAYB.costMultiplier || MODES[MODE];
  return soc('BET REPLAY\n' + MINFO[MODE].name + '   ' + money(base) + ' x ' + cm + '\nPAYOUT ' + xs(REPLAYB.payoutMultiplier || 0)); }
const RULES = () => [
  { title: 'MODES', table: [['MODE', 'COST', 'RTP', 'MAX WIN'], ...MKEYS.map(k => [MINFO[k].name, MODES[k] + 'x', '96.50%', MINFO[k].max.toLocaleString('en-US') + 'x'])],
    foot: 'COST IS x THE BASE BET. MAX WIN IS x THE BASE BET. A ROUND STOPS AT ITS MODE\'S MAX WIN.' },
  { title: 'HOW IT PLAYS', lines: ['THE 6 x 7 BOARD STAYS FROM ROUND TO ROUND. EVERY SWIPE IS ONE ROUND.', 'SWIPE ANY TWO NEIGHBOURING STONES THAT MAKE A LINE: THE BET IS PLACED AS YOU SWIPE.', 'WAIT A MOMENT AND A FINGER SHOWS A MOVE.',
    'EVERY STRAIGHT LINE OF 3 OR MORE MATCHING STONES BREAKS.', 'A LINE OF 5 OR MORE CALLS THUNDER: ITS WHOLE ROW AND COLUMN BREAK.', 'STONES FALL, NEW ONES DROP IN, AND NEW LINES BREAK AGAIN.',
    'ALL SIX STONES PAY THE SAME.'] },
  { title: 'THE MODES', lines: ['BASE GAME (1x): EVERY SWIPE IS A ROUND. COLLECT 5 COINS IN ONE ROUND FOR THE VOYAGE.',
    'GOLD VEIN (2x): MORE COINS DROP IN, EACH WORTH DOUBLE. THE VOYAGE IS LIKELIER.',
    "THUNDER SWIPE (30x, ONE ROUND): THE STONE YOU SWIPE STRIKES ITS WHOLE ROW AND COLUMN, THE GIANT'S BREATH STARTS AT x3 AND COINS DROP IN THICK: THE VOYAGE COMES ABOUT 1 ROUND IN 4.",
    'HOARD VOYAGE (100x, ONE ROUND): STRAIGHT INTO THE VOYAGE. 8 SWIPES, HOARD FROM x1.',
    'DEEP HOARD (350x, ONE ROUND): STRAIGHT INTO THE VOYAGE. 10 SWIPES, HOARD FROM x5.',
    'GOLD VEIN STAYS ON UNTIL YOU CHOOSE ANOTHER MODE. THE OTHERS PLAY ONE ROUND, THEN RETURN.'] },
  { title: 'HOW IT PAYS', lines: ['YOUR SWIPE BREAKS ITS LINE FOR FREE. LINES THAT STONES MAKE AS THEY SLIDE DOWN ALSO BREAK FOR FREE.', 'A LINE PAYS WHEN A STONE THAT HAS JUST DROPPED IN FROM THE TOP IS PART OF IT:',
    "EVERY STONE IN SUCH LINES PAYS 0.2x THE BASE BET, TIMES THE GIANT'S BREATH.", "THE GIANT'S BREATH CLIMBS ON EVERY WAVE THAT PAYS: x1 x2 x3 x5 x8 x13 ... UP TO x233.",
    'WHEN A CASCADE STALLS, THE GIANT MAY SNORT: A FROST GUST SHATTERS STONES ON THE TOP ROW (NO PAY) AND NEW ONES DROP IN.',
    'EVERY FREED COIN PAYS ITS VALUE ON TOP.', "ALL WINS ARE x THE BASE BET. A ROUND STOPS AT ITS MODE'S MAX WIN."] },
  { title: 'COINS AND RIME', lines: ['EVERY COIN SHOWS ITS VALUE. BASE GAME AND THUNDER SWIPE COINS: 0.1x TO 10x THE BASE BET.',
    'GOLD VEIN COINS: 0.2x TO 20x.   VOYAGE COINS: 0.5x TO 50x.', 'COINS DROP IN WITH THE NEW STONES. EVERY COIN THAT LANDS FLIES TO THE LONGSHIP ON THE NEXT WAVE AND PAYS ITS VALUE.', 'GOLDEN HOARD RUNE (VOYAGE ONLY): PAYS NOTHING ITSELF AND DOUBLES THE HOARD (NO +1).', 'IT COUNTS AS A COIN FOR EXTRA SWIPES.',
    'RIME IS FROZEN: IT CANNOT BE SWIPED AND PAYS NOTHING. IT CAN FORM WHEN A RUNE HAS NOWHERE CALM TO LAND. IT CRACKS WHEN A STONE NEXT TO IT BREAKS, AND SHATTERS ON THE NEXT HIT.', 'THUNDER SHATTERS RIME AT ONCE.'] },
  { title: 'HOARD VOYAGE', lines: ['COLLECT 5 COINS IN ONE ROUND: THE LONGSHIP SAILS INTO THE HOARD.', '8 SWIPES, EACH ONE YOURS (DEEP HOARD: 10 SWIPES).', 'THE HOARD MULTIPLIER STARTS AT x1 (DEEP HOARD: x5),',
    'GROWS +1 FOR EVERY COIN AND DOUBLES FOR EVERY GOLDEN HOARD RUNE.', 'IT NEVER FALLS, AND FROM THE NEXT WAVE ON IT MULTIPLIES EVERY WAVE AND COIN.', 'COLLECT 3 OR MORE COINS IN ONE SWIPE FOR +2 SWIPES (15 AT MOST).'] },
  { title: 'THE BUTTONS', lines: ['SWIPE THE BOARD TO PLAY: EVERY SWIPE IS ONE BET. THE SPACE BAR SHOWS A MOVE; AUTO (THE BIG ROUND BUTTON) SWIPES FOR YOU.', 'BET - AND BET +: CHANGE THE BET.   TURBO: FASTER ANIMATIONS (ON / OFF).',
    'AUTO: OPENS AUTOPLAY. PICK 10, 25, 50 OR 100 ROUNDS, OR CANCEL. AUTO SWIPES A MOVE AFTER 1 SECOND. STOP ENDS IT.', 'MENU: OPENS THE MODES PAGE, ALSO DURING A ROUND.',
    'A ROUND LEFT UNFINISHED WAITS ON THE BOARD: A SWIPE OR AUTO FINISHES IT.', 'RTP IS 96.50% IN EVERY MODE.'] },
  { title: 'THE MENU', lines: ['SOUND ON / SOUND OFF: TURNS ALL SOUND AND MUSIC ON OR OFF.', 'RULES: OPENS THESE PAGES. MODES OR BACK, AND NEXT, MOVE BETWEEN THEM.', 'CLOSE: BACK TO THE GAME.',
    'TAP A MODE TO CHOOSE IT (BETWEEN ROUNDS). ANY MODE OVER 2x ASKS YOU TO CONFIRM OR CANCEL FIRST.', 'BET REPLAY: START REPLAY SHOWS A PAST ROUND; PLAY AGAIN SHOWS IT ONCE MORE.'] },
  { title: 'DISCLAIMER', lines: ['MALFUNCTION VOIDS ALL WINS AND PLAYS.', 'A CONSISTENT INTERNET CONNECTION IS REQUIRED. IN THE EVENT OF A DISCONNECTION, RELOAD THE GAME TO FINISH ANY UNCOMPLETED ROUNDS.',
    'THE EXPECTED RETURN IS CALCULATED OVER MANY PLAYS.', 'THE GAME DISPLAY IS NOT REPRESENTATIVE OF ANY PHYSICAL DEVICE AND IS FOR ILLUSTRATIVE PURPOSES ONLY.', 'WINNINGS ARE SETTLED ACCORDING TO THE AMOUNT RECEIVED FROM THE REMOTE GAME SERVER AND NOT FROM EVENTS WITHIN THE WEB BROWSER.', 'TM AND © 2026 ENGINE.'] }];
function openMenu(page) { if (FATAL && page !== 'error') return; if (busy && !['replay_start', 'replay_again', 'modes', 'rules', 'error'].includes(page)) return; menuPage = page; menuOpen = true; confirmFor = null; rulesI = 0; drawMenu(true); }
function closeMenu() { if (FATAL) return; menuOpen = false; drawMenu(); }
function tx(parent, str, size, color, x, y, maxW, ax = .5) { const t = lab(str, Math.max(8, Math.round(size)), color); t.anchor.set(ax, .5); t.x = x; t.y = y; if (maxW && t.width > maxW) t.scale.set(maxW / t.width); parent.addChild(t); return t; }
function knob(parent, str, x, y, w, h, fn, col = 0x2a2219) {   // a painted plaque that presses in
  const c = new PIXI.Container(); c.position.set(x, y); parent.addChild(c);
  const pl = plaque('plaque_long', w, h); c.addChild(pl); const t = lab(str, Math.max(9, Math.round(h * .42)), col, false); t.anchor.set(.5); t.y = 1; if (t.width > w * .78) t.scale.set(w * .78 / t.width); c.addChild(t);
  c.eventMode = 'static'; c.cursor = 'pointer'; c.hitArea = new PIXI.Rectangle(-w / 2, -h / 2, w, h);
  c.on('pointerdown', e => { e.stopPropagation(); c.scale.set(.94); }); c.on('pointerupoutside', () => c.scale.set(1));
  c.on('pointerup', e => { e.stopPropagation(); c.scale.set(1); sfx('click', { jit: .05 }); setTimeout(fn, 0); }); return c;   // run after the tap is done: fn often redraws the menu and destroys this plaque
}
function emblem(parent, k, x, y, size, on) { const sp = new PIXI.Sprite(T['emb_' + MKEYS.indexOf(k)]); sp.anchor.set(.5); sp.width = sp.height = size * (on ? 1.08 : 1); sp.x = x; sp.y = y; parent.addChild(sp); return sp; }
function drawMenu(fresh) {
  menuL.removeChildren().forEach(o => o.destroy({ children: true })); menuL.visible = menuOpen; if (!menuOpen) return;
  const W = app.screen.width, H = app.screen.height, port = G.portrait;
  const dim = new PIXI.Graphics().rect(0, 0, W, H).fill({ color: 0x070a10, alpha: .62 }); dim.eventMode = 'static'; dim.on('pointerup', e => e.stopPropagation()); menuL.addChild(dim);
  const tab = new PIXI.Container(); menuL.addChild(tab);
  const bw = port ? W * .97 : Math.min(W * .96, H * 1.62), bh = port ? Math.min(H * .9, W * 1.9) : H * .94, bx = (W - bw) / 2, by = (H - bh) / 2;
  const k = Math.max(.15, Math.min(.8, Math.min(bw / 1200, bh / 741) * (port ? 1.15 : 1)));
  const ns = new PIXI.NineSliceSprite({ texture: T.menu_tablet, leftWidth: 92, topHeight: 104, rightWidth: 92, bottomHeight: 118 }); ns.scale.set(k); ns.width = bw / k; ns.height = bh / k; ns.x = bx; ns.y = by; tab.addChild(ns);
  const ix = bx + 100 * k, iy = by + 104 * k, iw = bw - 200 * k, ih = bh - 104 * k - 130 * k;
  const th = Math.max(10, port ? Math.min(ih * .045, iw * .075) : ih * .075);   // the title cap height everything is sized from
  if (menuPage === 'modes') {
    if (confirmFor) drawConfirm(tab, ix, iy, iw, ih, th); else drawModes(tab, ix, iy, iw, ih, th, port);
  } else if (menuPage === 'rules') drawRules(tab, ix, iy, iw, ih, th, port);
  else if (menuPage === 'auto') drawAuto(tab, ix, iy, iw, ih, th, port);
  else if (menuPage === 'error') drawError(tab, ix, iy, iw, ih, th, port);
  else drawReplay(tab, ix, iy, iw, ih, th, port);
  if (fresh) { tab.y = -H * .8; tab.rotation = -.03; dim.alpha = 0; tween(dim, { alpha: 1 }, 200); tween(tab, { y: 0, rotation: 0 }, 420, 'back'); }
  else { tab.y = H * .012; tween(tab, { y: 0 }, 160, 'out'); }
}
function drawModes(c, ix, iy, iw, ih, th, port) {
  const kh = Math.max(th * 1.5, 22), kw = Math.min(iw * (port ? .3 : .17), th * 5.5);
  if (port) knob(c, soundOn ? 'SOUND ON' : 'SOUND OFF', ix + iw / 2, iy + th * .9, kw, kh, () => { setSound(!soundOn); drawMenu(); });
  else { tx(c, 'MODES', th * 1.15, 0xf4c448, ix + iw / 2, iy + th * .9, iw * .3); knob(c, soundOn ? 'SOUND ON' : 'SOUND OFF', ix + kw * 1.5 + 10, iy + th * .9, kw, kh, () => { setSound(!soundOn); drawMenu(); }); }
  knob(c, 'RULES', ix + kw / 2 + 4, iy + th * .9, kw, kh, () => { menuPage = 'rules'; rulesI = 0; drawMenu(); });
  knob(c, 'CLOSE', ix + iw - kw / 2 - 4, iy + th * .9, kw, kh, closeMenu);
  const cols = port ? 2 : 5, rows = Math.ceil(MKEYS.length / cols), top = iy + th * 2.1, bot = iy + ih - th * .3, cw = iw / cols, ch = (bot - top) / rows;
  const descs = [];
  MKEYS.forEach((key, i) => {
    const m = MINFO[key], on = key === homeMode, lone = port && i === MKEYS.length - 1 && MKEYS.length % cols, x = lone ? ix + iw / 2 : ix + (i % cols) * cw + cw / 2, cc = new PIXI.Container(); c.addChild(cc);
    const showD = ch > th * 6.5 && app.screen.height >= 320, cap = Math.min(ch * .075, cw * .11), es = Math.max(cap * 2, Math.min(cw * .72, (ch * .97 - cap * (showD ? 8.3 : 5.2)) / 1.1));
    const blockH = es * 1.1 + cap * (showD ? 8.3 : 5.2), y0 = top + Math.floor(i / cols) * ch + Math.max(0, (ch - blockH) / 2);
    emblem(cc, key, x, y0 + es * .5, es, on);
    tx(cc, m.name, cap * 1.2, on ? 0xf4c448 : 0xe8e0cd, x, y0 + es * 1.1 + cap * .4, cw * .94);
    const pr = plaque('plaque_mid', Math.min(cw * .82, cap * 7), cap * 1.9); pr.x = x; pr.y = y0 + es * 1.1 + cap * 2.3; cc.addChild(pr);
    const pt = lab(money(BETS[betI] * MODES[key]), Math.round(cap * 1.05), 0x2a2219, false); pt.anchor.set(.5); pt.x = x; pt.y = pr.y + 1; if (pt.width > pr.width * .8) pt.scale.set(pr.width * .8 / pt.width); cc.addChild(pt);
    tx(cc, (m.buy ? 'BUY: ' : 'EACH ROUND: ') + MODES[key] + 'x BET', cap * .8, 0xb9c6d4, x, pr.y + cap * 1.8, cw * .94);
    if (showD) m.d.forEach((d, q) => { const t = lab(d, Math.round(cap * .72), 0x9fb0c2); t.anchor.set(.5); t.x = x; t.y = pr.y + cap * (2.9 + q * .95); t.fitW = cw * .95; cc.addChild(t); descs.push(t); });
    if (on && !m.buy) tx(cc, 'ON', cap * .9, 0xf4c448, x + es * .48, y0 + es * .08, cw);
    cc.eventMode = 'static'; cc.cursor = 'pointer'; cc.hitArea = new PIXI.Rectangle(x - cw / 2, top + Math.floor(i / cols) * ch, cw, ch);
    const lk = busy || auto || !!RESUME, a0 = lk ? .45 : 1; cc.alpha = a0;   // greyed while a round runs: modes are picked between rounds
    cc.on('pointerdown', e => { e.stopPropagation(); if (!lk) cc.alpha = .8; }); cc.on('pointerupoutside', () => { cc.alpha = a0; });
    cc.on('pointerup', e => { e.stopPropagation(); cc.alpha = a0; if (!lk) pick(key, false); });
  });
  const ds = Math.min(1, ...descs.map(t => t.fitW / t.width)); descs.forEach(t => t.scale.set(ds));   // one size for every description line
}
function drawConfirm(c, ix, iy, iw, ih, th) {
  const key = confirmFor, m = MINFO[key], cx = ix + iw / 2, cost = BETS[betI] * MODES[key];
  if (app.screen.height < 320) {   // the 400x225 popout: no picture, bigger words
    tx(c, m.name, th * 1.5, 0xf4c448, cx, iy + ih * .12, iw * .9); tx(c, m.d.join(' '), th * .95, 0xe8e0cd, cx, iy + ih * .34, iw * .96);
    tx(c, 'COSTS ' + money(cost), th * 1.4, 0xe8e0cd, cx, iy + ih * .54, iw * .9); tx(c, MODES[key] + 'x THE BET OF ' + money(BETS[betI]), th * .95, 0xb9c6d4, cx, iy + ih * .7, iw * .9);
  } else {
  tx(c, m.name, th * 1.3, 0xf4c448, cx, iy + ih * .1, iw * .9);
  emblem(c, key, cx, iy + ih * .31, Math.min(ih * .3, iw * .34), false);
  tx(c, m.d.join(' '), th * .62, 0xe8e0cd, cx, iy + ih * .53, iw * .92);
  tx(c, 'COSTS ' + money(cost), th * 1.0, 0xe8e0cd, cx, iy + ih * .65, iw * .9);
  tx(c, MODES[key] + 'x THE BET OF ' + money(BETS[betI]), th * .66, 0xb9c6d4, cx, iy + ih * .74, iw * .9); }
  const kw = Math.min(iw * .34, th * 7), kh = Math.max(th * 1.7, 24);
  knob(c, 'CONFIRM', cx - kw * .58, iy + ih * .88, kw, kh, () => pick(key, true), 0x6b2a0c);
  knob(c, 'CANCEL', cx + kw * .58, iy + ih * .88, kw, kh, () => { confirmFor = null; drawMenu(); });
}
function pick(key, sure) {   // any mode over 2x asks first; nothing is charged before CONFIRM
  if (busy || auto || RESUME) { popText('FINISH THE ROUND FIRST', app.screen.width / 2, app.screen.height * .5, Math.round(G.cell * .42), 0xffffff, 900); return; }
  if (MODES[key] > 2 && !sure) { confirmFor = key; drawMenu(); return; }
  if (!MINFO[key].buy) { homeMode = key; MODE = key; closeMenu(); refreshBar(); return; }
  const cost = BETS[betI] * MODES[key]; if (cost > balance + 1e-9) { closeMenu(); lowBalance(); return; }
  MODE = key; auto = false; closeMenu(); refreshBar(); playRound(null);
}
function drawAuto(c, ix, iy, iw, ih, th, port) {   // autoplay asks first: how many rounds, or CANCEL
  const cx = ix + iw / 2, small = app.screen.height < 320;
  tx(c, 'AUTOPLAY', th * (small ? 1.5 : 1.3), 0xf4c448, cx, iy + ih * .1, iw * .8);
  tx(c, 'HOW MANY ROUNDS?', th * (small ? 1.1 : .95), 0xe8e0cd, cx, iy + ih * .25, iw * .9);
  tx(c, MINFO[MODE].name + ':  ' + money(BETS[betI] * MODES[MODE]) + ' EACH ROUND', th * (small ? .85 : .7), 0xb9c6d4, cx, iy + ih * .36, iw * .9);
  const kw = Math.min(iw * (port ? .4 : .2), th * (small ? 4.2 : 5.5)), kh = Math.max(th * (small ? 2 : 1.8), 26);
  [10, 25, 50, 100].forEach((n, i) => { const x = port ? cx + (i % 2 ? 1 : -1) * kw * .58 : cx + (i - 1.5) * kw * 1.14, y = port ? iy + ih * (.49 + Math.floor(i / 2) * .15) : iy + ih * .54;
    knob(c, String(n), x, y, kw, kh, () => startAuto(n), 0x6b2a0c); });
  if (port) ['AUTOPLAY STOPS AFTER THESE ROUNDS,', 'WHEN THE BALANCE IS TOO LOW,', 'OR WHEN YOU PRESS STOP.'].forEach((l, q) => tx(c, l, th * .8, 0x9fb0c2, cx, iy + ih * (.74 + q * .035), iw * .92));
  else tx(c, 'AUTOPLAY STOPS AFTER THESE ROUNDS, WHEN THE BALANCE IS TOO LOW, OR WHEN YOU PRESS STOP.', th * (small ? .7 : .55), 0x9fb0c2, cx, iy + ih * .72, iw * .96);
  knob(c, 'CANCEL', cx, iy + ih * .89, Math.min(iw * .4, kw * 1.3), kh, closeMenu);
}
function drawError(c, ix, iy, iw, ih, th, port) {   // painted tablet, one RELOAD knob; the game behind stays locked
  const cx = ix + iw / 2, L = { connect: ['CANNOT CONNECT', ['THE GAME COULD NOT REACH THE SERVER.', 'PLEASE CHECK YOUR CONNECTION AND RELOAD.']],
    replay: ['REPLAY UNAVAILABLE', ['THIS REPLAY COULD NOT BE LOADED.', 'PLEASE RELOAD OR TRY AGAIN LATER.']],
    settle: ['CONNECTION LOST', ['THE ROUND HAS ENDED ON THE SERVER.', 'PLEASE RELOAD THE GAME TO SEE YOUR BALANCE.']] }[FATAL] || ['ERROR', ['PLEASE RELOAD THE GAME.']];
  tx(c, L[0], th * 1.4, 0xf4c448, cx, iy + ih * .2, iw * .9);
  L[1].forEach((l, q) => tx(c, l, th * (port ? .8 : .75), 0xe8e0cd, cx, iy + ih * (.42 + q * .1), iw * .94));
  knob(c, 'RELOAD', cx, iy + ih * .8, Math.min(iw * .45, th * 7), Math.max(th * 1.8, 26), () => location.reload(), 0x6b2a0c);
}
function startAuto(n) { autoLeft = n; auto = true; closeMenu(); refreshBar(); if (WAIT) WAIT.touch(); }
function drawRules(c, ix, iy, iw, ih, th, port) {
  const P = RULES()[rulesI], n = RULES().length;
  tx(c, P.title, th * 1.1, 0xf4c448, ix + iw / 2, iy + th * .9, iw * .7);
  const top = iy + th * 2, bot = iy + ih - th * 2.3, avail = bot - top;
  if (P.table) {
    const cxs = port ? [.0, .5, .68, .84] : [.04, .5, .66, .82], rh = avail / (P.table.length + 1.4), cap = Math.min(rh * .5, th * .8);
    P.table.forEach((r, j) => r.forEach((v, q) => tx(c, v, cap, j ? (q === 0 ? 0xe8e0cd : 0xf4dca0) : 0x9fb0c2, ix + cxs[q] * iw, top + rh * (j + .6), (q === 0 ? cxs[1] - cxs[0] : .15) * iw * .95, 0)));
    const fl = P.foot.split('. '); fl.forEach((f, q) => tx(c, f + (q < fl.length - 1 ? '.' : ''), cap * .72, 0x9fb0c2, ix + iw / 2, top + rh * (P.table.length + .45 + q * .5), iw * .96));
  } else {   // each line wraps at a readable size; the size steps down only until the page fits
    let cap = th * (port ? 1.05 : .62), items = [], tot = 0; const gap = () => cap * .5;
    for (let k = 0; k < 10; k++) {
      items = P.lines.map(str => { const t = lab(str, Math.max(8, Math.round(cap)), 0xe8e0cd); t.style.wordWrap = true; t.style.wordWrapWidth = iw * .94; t.style.align = 'center'; t.anchor.set(.5, 0); return t; });
      tot = items.reduce((a, t) => a + t.height, 0) + gap() * (items.length - 1); if (tot <= avail || cap <= 8) break; items.forEach(t => t.destroy()); cap *= .9; }
    const blk = new PIXI.Container(); c.addChild(blk); let y = 0; items.forEach(t => { t.x = 0; t.y = y; blk.addChild(t); y += t.height + gap(); });
    const k = Math.min(1, avail / tot); blk.scale.set(k); blk.x = ix + iw / 2; blk.y = top + Math.max(0, (avail - tot * k) / 2); }
  const kw = Math.min(iw * .26, th * 5.5), kh = Math.max(th * 1.6, 22), ky = iy + ih - kh * .55;
  knob(c, rulesI ? 'BACK' : 'MODES', ix + kw / 2 + 4, ky, kw, kh, () => { if (rulesI) rulesI--; else menuPage = 'modes'; drawMenu(); });
  tx(c, (rulesI + 1) + ' / ' + n, th * .7, 0x9fb0c2, ix + iw / 2, ky);
  if (rulesI < n - 1) knob(c, 'NEXT', ix + iw - kw / 2 - 4, ky, kw, kh, () => { rulesI++; drawMenu(); }); else knob(c, 'CLOSE', ix + iw - kw / 2 - 4, ky, kw, kh, closeMenu);
}
function drawReplay(c, ix, iy, iw, ih, th, port) {   // Engine's Bet Replay panel: what was played, what it cost, what it paid
  const base = BETS[0], cm = (REPLAYB && REPLAYB.costMultiplier) || MODES[MODE], pm = (REPLAYB && REPLAYB.payoutMultiplier) || 0;
  tx(c, 'BET REPLAY', th * 1.15, 0xf4c448, ix + iw / 2, iy + th * .9, iw * .8);
  const rows = [['MODE', MINFO[MODE].name], ['BASE BET', money(base)], ['COST MULTIPLIER', xs(cm)], ['TOTAL BET COST', money(base * cm)], ['PAYOUT MULTIPLIER', xs(pm)], ['TOTAL WIN', money(base * pm)]];
  const top = iy + th * 1.9, rh = (ih - th * 5.6) / rows.length, cap = Math.min(rh * .46, th * .78);
  rows.forEach(([a, b], j) => { const y = top + rh * (j + .5);
    if (port) { tx(c, a, cap * .8, 0x9fb0c2, ix + iw * .06, y - cap * .5, iw * .88, 0); tx(c, b, cap * .9, j === 5 ? 0xf4c448 : 0xe8e0cd, ix + iw * .94, y + cap * .5, iw * .88, 1); }
    else { tx(c, a, cap, 0x9fb0c2, ix + iw * .08, y, iw * .45, 0); tx(c, b, cap, j === 5 ? 0xf4c448 : 0xe8e0cd, ix + iw * .92, y, iw * .4, 1); } });
  tx(c, 'THIS IS A REPLAY OF A PREVIOUS ROUND. NO BETS WILL BE PLACED.', Math.max(cap * .8, 10), 0xb9c6d4, ix + iw / 2, iy + ih - th * 2.6, iw * .9);
  knob(c, menuPage === 'replay_start' ? 'START REPLAY' : 'PLAY AGAIN', ix + iw / 2, iy + ih - th * .95, Math.min(iw * .5, th * 9), Math.max(th * 1.8, 26), () => { closeMenu(); setWin(0); playRound(null); }, 0x6b2a0c);
}

// ---------- start ----------
window.addEventListener('resize', () => setTimeout(() => { layout(); drawMenu(); }, 30));
layout();
// an idle board so the first screen is never empty: the first book's board, without playing it
// no rime at the start: it sank to the bottom row and sat there for minutes
BD.set(K.freshBoard(K.makeRng((Math.random() * 2 ** 31) >>> 0, 1), 0)); await dropBoard(letters(BD), []);
giantOn = true; nextPuff = performance.now() + 1200; nextBlink = performance.now() + 7000;
if (FATAL) openMenu('error');
else if (REPLAYB) openMenu('replay_start');
else idleLoop();
if (FATAL || REPLAYB) {} else if (qs.get('menu') === 'confirm') { openMenu('modes'); pick('DEEP_HOARD', false); } else if (qs.get('menu')) openMenu(qs.get('menu'));
window.__rs = { swipe: () => { if (WAIT) WAIT.take(WAIT.pair); }, get waiting() { return WAIT ? WAIT.pair : null; }, get board() { return letters(BD); }, get moves() { return K.validSwaps(BD); }, get tiles() { return B.map(t => t ? t.L : '.').join(''); }, take: sw => WAIT && WAIT.take(sw), cellXY: i => [cx(i), cy(i)], startAuto, sfx, setSound, get snd() { return { state: AC.state, loaded: Object.keys(SB).length, soundOn, mus: BED.mus && BED.mus.name, amb: BED.amb && BED.amb.name }; }, showTitle, playRound, act, openMenu, closeMenu, pick, get menu() { return { menuOpen, menuPage, confirmFor, MODE, homeMode }; }, testReplay: (b) => { REPLAYB = b; winNow = 0; MODE = b.mode; BETS.splice(0, BETS.length, 1); betI = 0; balance = 0; layout(); openMenu('replay_start'); }, B, G, setSpeed: v => { SPEED = v; }, stats: () => ({ balance, rounds: ROUNDS, won: WON }), get busy() { return busy; }, eyeTo, puff, frostTo, get frost() { return frostStage; }, get eye() { return [eyeState, eyeGoal]; }, TXT, BETS, get betI() { return betI; }, get auto() { return { auto, autoLeft }; } };
