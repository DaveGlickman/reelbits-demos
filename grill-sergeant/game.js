// GRILL SERGEANT, Stage 5: bonuses and modes (built on Stage 4's base game). Mode menu, CONFIRM before any mode over 2x, Cook-Off at
// golden hour, Inferno at night (its own painted scene), Mystery reveal, bonus music. ?mode=COOK_OFF&demo=... plays that mode's sample/ship books.
// Every round is a book (math/BOOK_FORMAT.md): the front end decides nothing, it plays the book's events in order on ONE game clock.
// Each event is handled when the clock reaches it (so the Sergeant's clips can be cued at the moment they are needed); it schedules
// keyframed motion for the foods, sear-mark changes, sounds and his reactions, and says when the next event starts.
// ?capture: window.__render(t) draws time t exactly (clip frames are seeks); ?demo=tag,tag,...: scripted spins from the sample books.
import * as PIXI from './pixi.min.mjs';
import { makeSergeant, POINT } from './sergeant_rig.js';
import { layout, SG } from './layout.mjs';
import { makeSound } from './sound.js';

const qs = new URLSearchParams(location.search);
const TEXTS = new Set(); window.__texts = () => [...TEXTS];   // every string the hand-lettering has drawn (social-mode scan)
const CAPTURE = qs.has('capture');
// our own scripted-demo setting, for local captures only. Engine launches every game with demo=true (13 Dec: the game then spun by
// itself forever on Engine and the menu stayed locked), so it is ignored whenever the game is connected to Engine.
const DEMO = qs.get('rgs_url') ? [] : (qs.get('demo') || '').split(',').filter(b => b && b !== 'true' && b !== 'false');
const app = new PIXI.Application();
await app.init({ background: 0x2a2018, resizeTo: window, antialias: true, resolution: Math.min(devicePixelRatio || 1, 2), autoDensity: true, autoStart: !CAPTURE });
document.body.appendChild(app.canvas);
const SND = makeSound();
const SFXLOG = []; window.__sfx = SFXLOG;
function sfx(t, name, vol = 1, rate = 1) { SFXQ.push({ t, name, vol, rate }); }
const SFXQ = [];

// ---------- art ----------
const K2 = './k/';
const FR = await (await fetch(K2 + 'frame.json')).json();
const GL = await (await fetch(K2 + 'glyphs.json')).json();
const FOODS = 'TRBSMOPCL'.split('');
const names = ['scene', 'frame', 'grate', 'title', ...[1, 2, 3, 4, 5, 6, 7, 8].map(i => 'sear' + i), ...FOODS.map(c => 'sym_' + c),
  ...['plank', 'plate_long', 'plate_a', 'spin', 'spin_down', 'minus', 'plus', 'turbo', 'auto', 'menu'].map(n => 'bar_' + n)];
const T = {};
await Promise.all(names.map(async n => { T[n] = await PIXI.Assets.load(K2 + n + '.webp'); }));
// loading screen: the painted title, breathing, until the first build() (the Sergeant's rig takes a few seconds on Engine)
const LOADER = new PIXI.Sprite(T.title); LOADER.anchor.set(0.5); app.stage.addChild(LOADER);
const loaderTick = () => { const W = app.screen.width, H = app.screen.height, k = Math.min(W * 0.6 / T.title.width, H * 0.4 / T.title.height);
  LOADER.position.set(W / 2, H / 2); LOADER.scale.set(k * (1 + 0.03 * Math.sin(performance.now() / 260))); };
loaderTick(); app.ticker.add(loaderTick);
for (const n of ['spin', 'spin_down', 'minus', 'plus', 'turbo', 'auto', 'menu']) { const src = T['bar_' + n].source; src.autoGenerateMipmaps = true; src.style.mipmapFilter = 'linear'; src.updateMipmaps(); }   // knobs shrink ~7x: smooth, not jagged
try { T.night = await PIXI.Assets.load(K2 + 'scene_night.webp'); } catch (e) { T.night = null; }
let GJ = null;   // the bonus grill (Dave, 13 Dec): brick base + open black lid; food from the board flies in behind the lid
try { [T.bg_base, T.bg_lid, GJ] = await Promise.all([PIXI.Assets.load(K2 + 'bgrill_base.webp'), PIXI.Assets.load(K2 + 'bgrill_lid.webp'), fetch(K2 + 'bgrill.json').then(r => r.json())]); } catch (e) { GJ = null; }
// the bar is the pit's brick ledge: a stone capping slab over courses of brick (both tile sideways; the bricks tile downwards too)
for (const n of ['bar_panel', 'bar_plaque', 'bar_plaque_s']) { try { T[n] = await PIXI.Assets.load(K2 + n + '.webp'); } catch (e) { T[n] = null; } }
if (T.bar_panel) T.bar_panel.source.style.addressMode = 'repeat';
const METAL = !!(T.bar_panel && T.bar_plaque);   // the bar is the iron front of the grill, values on cream enamel plaques
const INK = { val: METAL ? 0xffc46a : 0xfbf5e6, lab: METAL ? 0xb9a78a : 0xcfc3a6, mode: METAL ? 0xff8a3c : 0xffd36a, knob: METAL ? 0x2b2622 : 0x24130a, win: METAL ? 0xffe08a : 0xffd77a, on: METAL ? 0xc0300c : 0x8a1a0a };   // stainless bar: warm amber readouts on smoked glass, dark labels on steel
for (const n of ['f1', 'f2', 'f3', 'e1', 'e2', 'e3', 'e4', 'e5']) T['fx_' + n] = await PIXI.Assets.load(K2 + 'fx_' + n + '.webp');
const AMB = { smoke: [], leaf: [] };   // drawn smoke puffs and oak leaves for the living yard (optional)
await Promise.all([1, 2, 3, 4, 5, 6].flatMap(i => ['smoke', 'leaf'].map(async k => { try { AMB[k][i - 1] = await PIXI.Assets.load(K2 + 'amb_' + k + i + '.webp'); } catch (e) {} })));
await Promise.all(Object.entries(GL).map(async ([ch, g]) => { T['g' + ch] = await PIXI.Assets.load(K2 + g.f); }));

// ---------- hand-lettered text ----------
function glyphText(str, h, tint) {
  str = soc(str); TEXTS.add(str); const c = new PIXI.Container(); let x = 0; const s = h / 150;
  for (const ch0 of str) {
    if (ch0 === ' ') { x += 62 * s; continue; }
    if (ch0 === '\u00a9') {   // (c) for Engine's disclaimer: the hand's own C inside its own O
      const go = GL.O, gc = GL.C, o = new PIXI.Sprite(T.gO), cc = new PIXI.Sprite(T.gC);
      o.tint = cc.tint = tint; o.scale.set(s); o.position.set(x, -go.base * s); cc.scale.set(s * 0.5);
      cc.position.set(x + (go.w - gc.w * 0.5) / 2 * s, -go.base * s + (go.h - gc.h * 0.5) / 2 * s); c.addChild(o, cc); x += (go.w - 18) * s; continue; }
    const ch = GL[ch0] ? ch0 : ch0.toUpperCase(), g = GL[ch]; if (!g) continue;
    const sp = new PIXI.Sprite(T['g' + ch]); sp.tint = tint; sp.scale.set(s); sp.position.set(x, -g.base * s); c.addChild(sp); x += (g.w - 18) * s;
  }
  c.textW = x; return c;
}
function textAt(parent, str, h, tint, cx, baseY, maxW) {
  const t = glyphText(str, h, tint), f = maxW && t.textW > maxW ? maxW / t.textW : 1;
  t.scale.set(f); t.position.set(cx - t.textW * f / 2, baseY); parent.addChild(t); return t;
}
const nine = (tex, l, t, r, b) => new PIXI.NineSliceSprite({ texture: tex, leftWidth: l, topHeight: t, rightWidth: r, bottomHeight: b });

// ---------- money ----------
const BETS = [0.1, 0.2, 0.3, 0.5, 1, 2, 3, 5, 10, 20, 50, 100];
let betI = 4, balance = 1000, TURBO = false, autoLeft = 0;
// cost: x the base bet. lv: the gentle copy. buy: plays one bought round, then back to the base game.
const MODES = [
  { k: 'BASE', name: 'BASE GAME', cost: 1, lv: 'BASE_LV', d: 'THE GAME', ic: 'C' },
  { k: 'ANTE', name: 'ANTE', cost: 3, lv: 'ANTE_LV', d: 'MORE BELLS', ic: 'L' },
  { k: 'SUPER_ANTE', name: 'SUPER ANTE', cost: 6, lv: 'SUPER_ANTE_LV', d: 'EVEN MORE BELLS', ic: 'LL' },
  { k: 'EPIC_ANTE', name: 'EPIC ANTE', cost: 20, lv: 'EPIC_ANTE_LV', d: 'FALL IN! EVERY SPIN', ic: 'T' },
  { k: 'COOK_OFF', name: 'COOK-OFF', cost: 90, lv: 'COOK_OFF_LV', d: '10 SPINS, MARKS STAY', ic: 'LLL', buy: true },
  { k: 'LONG_COOK_OFF', name: 'LONG COOK-OFF', cost: 140, d: '12 SPINS, MARKS STAY', ic: 'LLLL', buy: true },
  { k: 'MYSTERY', name: 'MYSTERY', cost: 150, d: 'A RANDOM BONUS', ic: '?', buy: true },
  { k: 'INFERNO_GENTLE', name: 'INFERNO LITE', cost: 250, d: 'INFERNO, TOP WIN 10,000x', ic: 'LLLLL', buy: true },
  { k: 'INFERNO', name: 'INFERNO', cost: 500, d: '12 SPINS AT NIGHT, 6 FOODS', ic: 'LLLLL', buy: true },
  { k: 'SCORCHED', name: 'SCORCHED', cost: 1000, d: 'INFERNO, EVERY SQUARE x2', ic: 'S', buy: true },
];
let MODE = new URLSearchParams(location.search).get('mode') || 'BASE', GENTLE = MODE.endsWith('_LV');
/* ---------- Engine RGS: with rgs_url + sessionID in the URL every round comes from the RGS; without them (local play, capture) the game deals
   from the local books. Money from the RGS is in micro-units (x1,000,000). Same flow as Don't Break Me (published). ---------- */
const RGSH = (qs.get('rgs_url') || '').trim().replace(/^https?:\/\//i, '').replace(/\/+$/, ''), SID = qs.get('sessionID') || '', API = 1e6;
const RGS_ON = !!RGSH && !CAPTURE, REPLAY = RGS_ON && qs.get('replay') === 'true';
const rgsUrl = p => `${/^(localhost|127\.0\.0\.1|192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(RGSH) ? 'http' : 'https'}://${RGSH}${p}`;
async function rgsPost(path, body) {
  let res; try { res = await fetch(rgsUrl(path), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ sessionID: SID, ...body }) }); }
  catch (e) { throw { code: 'NETWORK' }; }
  let d = null; try { d = await res.json(); } catch (e) { /* no body */ }
  if (!res.ok) throw { code: (d && d.error) || 'HTTP_' + res.status, status: res.status };
  return d;
}
let AUTH = null, REPLAYB = null;
if (REPLAY) { const r = await fetch(rgsUrl(`/bet/replay/${encodeURIComponent(qs.get('game') || '')}/${encodeURIComponent(qs.get('version') || '')}/${encodeURIComponent(qs.get('mode') || 'BASE')}/${encodeURIComponent(qs.get('event') || '')}`)); REPLAYB = await r.json(); }
else if (RGS_ON) AUTH = await rgsPost('/wallet/authenticate', {});
const JUR = (AUTH && AUTH.config && AUTH.config.jurisdiction) || {};
if (AUTH) { BETS.splice(0, BETS.length, ...AUTH.config.betLevels.map(v => v / API)); const di = AUTH.config.betLevels.indexOf(AUTH.config.defaultBetLevel); betI = di >= 0 ? di : Math.min(4, BETS.length - 1); balance = AUTH.balance.amount / API; }
if (REPLAYB) { BETS.splice(0, BETS.length, (+qs.get('amount') || API) / API); betI = 0; balance = 0; }
// social mode: Engine's restricted words are swapped wherever the hand-lettering draws text (phrases first, then single words)
const SOCIAL = qs.get('social') === 'true' || !!JUR.socialCasino;
const SOC = [[/TOTAL BET COST/g, 'TOTAL PLAY'], [/COST MULTIPLIER/g, 'PLAY MULTIPLIER'], [/BET REPLAY/g, 'REPLAY'], [/BASE BET/g, 'PLAY AMOUNT'], [/PAYOUT MULTIPLIER/g, 'WIN MULTIPLIER'], [/x THE BET OF/g, 'x THE PLAY AMOUNT OF'], [/^CONFIRM$/g, 'CONFIRM FEATURE'], [/EACH SPIN COSTS/g, 'EACH SPIN IS'], [/\bCOSTS\b/g, 'IS'], [/HOW IT PAYS/g, 'HOW IT WINS'], [/COOK-OFF PAYS/g, 'COOK-OFF WINS'], [/PAYS: x BET/g, 'WINS: x PLAY'],
  [/x THE BASE BET/g, 'x THE BASE PLAY'], [/\bTHE BET\b/g, 'THE PLAY'], [/\bBETS\b/g, 'PLAYS'], [/\bBET\b/g, 'PLAY'], [/\bPAYS\b/g, 'WINS'], [/\bPAY\b/g, 'WIN'],
  [/\bPAID\b/g, 'WON'], [/\bBUYS\b/g, 'PICKS'], [/\bBUY\b/g, 'PICK'], [/\bBOUGHT\b/g, 'PICKED'], [/\bCOST\b/g, 'PLAY'], [/\bMONEY\b/g, 'COINS'], [/\bCASH\b/g, 'COINS']];
const soc = str => { if (!SOCIAL || !str) return str; for (const [re, to] of SOC) str = str.replace(re, to); return str; };
// currency: the sign for dollars; any other currency shows its code after the amount. ?currency=MXN|BTC|USDT|XGC to probe; the RGS sets it live.
const CUR = ((AUTH && AUTH.balance && AUTH.balance.currency) || qs.get('currency') || 'USD').toUpperCase();
const CURS = { USD: ['$', 2], CAD: ['$', 2], AUD: ['$', 2], BTC: ['', 8], ETH: ['', 6], LTC: ['', 6], DOGE: ['', 2] };
const CSYM = (CURS[CUR] || ['', 2])[0], CDP = (CURS[CUR] || ['', 2])[1];
const money = v => { const n = v.toLocaleString('en-US', { minimumFractionDigits: Math.min(CDP, 2), maximumFractionDigits: CDP }); return CSYM ? CSYM + n : n + ' ' + CUR; };

const modeOf = k => MODES.find(m => m.k === k || m.lv === k) || MODES[0];

// ---------- books ----------
const SAMPLES = {};
async function sampleLib(k) { k = k.replace(/_LV$/, ''); if (!(k in SAMPLES)) { try { SAMPLES[k] = await (await fetch('./math/library/sample/' + k + '.json')).json(); } catch (e) { SAMPLES[k] = null; } } return SAMPLES[k]; }
const LIBS = {};
async function lib(k) { if (!LIBS[k]) { const L = await (await fetch('./math/library/ship/' + k + '.json')).json(); L.tw = BigInt(L.totalWeight); LIBS[k] = L; } return LIBS[k]; }
function pickBook(L) {   // weighted draw, exact (BigInt)
  const r = BigInt(Math.floor(Math.random() * 2 ** 52)) * L.tw / (2n ** 52n); let acc = 0n;
  for (const b of L.books) { acc += BigInt(b.weight); if (acc > r) return b; }
  return L.books[L.books.length - 1];
}
let demoI = 0;
async function demoBook(mode) {   // ?demo=tag,tag: the next sample book with that tag; 'mode:COOK_OFF' switches mode; 'any' = a real weighted draw
  const tag = DEMO[demoI++ % DEMO.length];
  if (tag.startsWith('mode:')) { MODE = tag.slice(5); return demoBook(MODE); }
  if (tag.startsWith('id:')) { const L = await lib(mode); return L.books.find(b => String(b.id) === tag.slice(3)) || L.books[0]; }
  if (tag === 'any' || tag.startsWith('top')) {   // 'top': the biggest book of the mode's ship library
    const L = await lib(mode); return tag === 'any' ? pickBook(L) : L.books.reduce((a, b) => b.payoutMultiplier > a.payoutMultiplier ? b : a);
  }
  const S0 = await sampleLib(mode), used = demoBook.used || (demoBook.used = new Set());
  if (!S0) return pickBook(await lib(mode));
  const b = S0.books.find(b => b.tags.includes(tag) && !used.has(b.id)) || S0.books.find(b => b.tags.includes(tag)) || S0.books[0];
  used.add(b.id); return b;
}

// ---------- scene graph ----------
const world = new PIXI.Container(); app.stage.addChild(world); world.visible = false;   // shown by the first build(): while the rig loads, unscaled art must not show (13 Dec, Engine)
const scene = new PIXI.Sprite(T.scene); world.addChild(scene);
const leafL = new PIXI.Container(); world.addChild(leafL);   // leaves drift down from the yard tree, behind the grill
const grate = new PIXI.Sprite(T.grate); world.addChild(grate);
const searL = new PIXI.Container(); world.addChild(searL);
const hotL = new PIXI.Container(); world.addChild(hotL);
const foodL = new PIXI.Container(); world.addChild(foodL);
const foodMask = new PIXI.Graphics(); world.addChild(foodMask); foodL.mask = foodMask;
const frame = new PIXI.Sprite(T.frame); world.addChild(frame);
const smokeL = new PIXI.Container(); world.addChild(smokeL);   // barbecue smoke rising off the top of the grill
const tagL = new PIXI.Container(); world.addChild(tagL);
const fireL = new PIXI.Container(); world.addChild(fireL);   // drawn flames and sparks (three flicker keys, five sparks)
const S = await makeSergeant({ base: './rig/', capture: CAPTURE });
world.addChild(S.root); S.root.pivot.set(SG.CX, SG.FEET);
const flyL = new PIXI.Container(); world.addChild(flyL);   // food flying off the board into the bonus grill (in front of him, behind the lid)
const grillC = new PIXI.Container(); world.addChild(grillC); grillC.visible = false;
const gBack = new PIXI.Container(); grillC.addChild(gBack);   // flames and smoke behind the lid
const gBase = new PIXI.Sprite(T.bg_base || PIXI.Texture.EMPTY), gLid = new PIXI.Sprite(T.bg_lid || PIXI.Texture.EMPTY); grillC.addChild(gBase, gLid);
if (GJ) { gBase.position.set(-GJ.hinge[0], -GJ.base.h); gLid.pivot.set(GJ.hinge[0] - GJ.lidAt[0], GJ.hinge[1] - GJ.lidAt[1]); gLid.position.set(0, -GJ.base.h + GJ.hinge[1]); }
const flyF = new PIXI.Container(); world.addChild(flyF);   // the same food while it is still rising: in front of the grill, so it is tossed up OVER the lid, never through it (13 Dec, Dave)
const title = new PIXI.Sprite(T.title); world.addChild(title);
const barL = new PIXI.Container(); world.addChild(barL);
const fxL = new PIXI.Container(); world.addChild(fxL);   // pay pop-ups, banners

const CELLS = [...Array(49).keys()];
const sear = CELLS.map(() => { const s = new PIXI.Sprite(T.sear1); s.anchor.set(0.5); s.blendMode = 'multiply'; s.visible = false; searL.addChild(s); return s; });
const hot = CELLS.map(() => { const s = new PIXI.Sprite(T.sear8); s.anchor.set(0.5); s.visible = false; hotL.addChild(s); return s; });
const tags = CELLS.map(() => { const c = new PIXI.Container(); tagL.addChild(c); return c; });

let L;
const cellXY = (col, row) => [L.grid.x + (col + 0.5) * L.grid.cw, L.grid.y + (row + 0.5) * L.grid.ch];
function build() {
  world.visible = true; if (!LOADER.destroyed) { app.ticker.remove(loaderTick); LOADER.destroy(); }
  const W = app.screen.width, H = app.screen.height;
  L = layout(W, H, FR);
  const st = scene.texture, sc = Math.max(W / st.width, H / st.height);
  scene.scale.set(sc); scene.position.set((W - st.width * sc) / 2, H - st.height * sc);
  frame.position.set(L.frame.x, L.frame.y); frame.scale.set(L.frame.s); frame.tint = 0xe6d6c8;
  grate.position.set(L.grid.x, L.grid.y); grate.width = L.grid.cw * 7; grate.height = L.grid.ch * 7;
  foodMask.clear().rect(L.win.x, L.win.y, L.win.w, L.win.h).fill(0xffffff);
  for (const c of CELLS) {
    const [x, y] = cellXY(c % 7, Math.floor(c / 7));
    for (const s of [sear[c], hot[c]]) { s.position.set(x, y); s.width = L.grid.cw * (s === hot[c] ? 0.86 : 0.98); s.height = L.grid.ch * (s === hot[c] ? 0.86 : 0.98); }
    markLevel[c] = -1;   // force the tag to rebuild at the new size
  }
  S.root.position.set(L.ser.x, L.ser.y); S.root.scale.set(L.ser.s);
  title.visible = L.title.h > 20; title.position.set(L.title.x, L.title.y); title.width = L.title.w; title.height = L.title.h;
  buildBar();
}

// ---------- the bet bar ----------
const PL = {};   // plate id -> { box, str, text }
const KN = {};   // knob id -> { sp, n }
function replayCard(p) {   // the compact copy of the Bet Replay panel, kept in the bar during the run
  const tex = METAL ? T.bar_plaque : T.bar_plate_long, s = p.h / tex.height, sp = METAL ? nine(tex, 100, 95, 100, 95) : nine(tex, 110, 100, 110, 100), w = Math.max(p.w, L.W * (L.portrait ? 0.6 : 0.3));
  sp.scale.set(s); sp.width = w / s; sp.height = tex.height; sp.position.set(p.x, p.y - p.h / 2); barL.addChild(sp);
  const R0 = REPLAYB, mk = R0.mode || qs.get('mode') || 'BASE', h = Math.max(p.lab, 9);
  const t1 = glyphText('REPLAY  ' + modeOf(mk).name, h, INK.mode); t1.position.set(p.x + 118 * s, p.y - h * 0.1); barL.addChild(t1);
  const t2 = glyphText(money(BETS[0]) + '  x' + (R0.costMultiplier || modeOf(mk).cost) + '  PAYS ' + (+R0.payoutMultiplier).toLocaleString('en-US', { maximumFractionDigits: 2 }) + 'x', h, INK.val);
  const f = Math.min(1, (w - 236 * s) / t2.textW); t2.scale.set(f); t2.position.set(p.x + 118 * s, p.y + h * 1.15); barL.addChild(t2);
}
const W2off = s => (L.W / 2) % (T.bar_panel ? T.bar_panel.width * s : 1);
function buildBar() {
  barL.removeChildren().forEach(o => o.destroy({ children: true }));
  const k = L.k, B = L.bar;
  const rows = L.portrait ? Math.max(2, Math.round((B.h + 14 * k) / (76 * k))) : L.small ? 2 : 1, rh = (B.h + 14 * k) / rows;
  if (METAL) {   // the grill's iron front: steel rail on top, riveted plate and grate bars, from the rail down to the screen edge
    const top = B.y - Math.max(L.small ? 4 : 10 * k, 3), h = L.H - top, ps = h / T.bar_panel.height;
    const pn = new PIXI.TilingSprite({ texture: T.bar_panel, width: B.w, height: h });
    pn.tileScale.set(ps); pn.tilePosition.set(W2off(ps), 0); pn.position.set(0, top); barL.addChild(pn);
  } else for (let i = 0; i < rows; i++) {
    const ps = rh * 1.06 / T.bar_plank.height, pl = nine(T.bar_plank, 150, 30, 150, 30), off = (i % 2) * 60 * ps;
    pl.scale.set(ps); pl.width = (B.w + 2 * 140 * ps + off) / ps; pl.height = T.bar_plank.height;
    pl.position.set(-140 * ps - off, B.y - 4 * k + i * rh - (i ? rh * 0.03 : 0)); barL.addChild(pl);
  }
  for (const p of L.plates) {
    if (REPLAYB && p.id !== 'win') { if (p.id === 'balance') replayCard(p); continue; }
    const tex = METAL ? T.bar_plaque : T.bar_plate_long, s = p.h / tex.height, sp = METAL ? nine(tex, 100, 95, 100, 95) : nine(tex, 110, 100, 110, 100);
    sp.scale.set(s); sp.width = p.w / s; sp.height = tex.height; sp.position.set(p.x, p.y - p.h / 2); barL.addChild(sp);
    const m0 = modeOf(MODE), lbl = p.id === 'bet' && m0.k !== 'BASE' && !m0.buy ? m0.name : p.label;
    const pad = (METAL ? 108 : 118) * s, lab = Math.max(p.lab, 9), lt = glyphText(lbl, lab, m0.k !== 'BASE' && p.id === 'bet' ? INK.mode : INK.lab);
    lt.position.set(p.x + pad, p.y + lab * 0.5); barL.addChild(lt);
    const vc = new PIXI.Container(); barL.addChild(vc);
    PL[p.id] = { p, vc, str: null, right: p.x + p.w - pad, room: p.w - 2 * pad - lt.textW - lab * 0.5, v: Math.max(p.v, 12.5) };
  }
  for (const n of L.knobs) {
    if (REPLAYB) continue;   // a replay shows no betting controls at any point
    const tex = T['bar_' + n.id], sp = new PIXI.Sprite(tex); sp.anchor.set(0.5);
    sp.base = n.r * 2 / Math.max(tex.width, tex.height); sp.scale.set(sp.base); sp.position.set(n.x, n.y); barL.addChild(sp);
    sp.eventMode = 'static'; sp.cursor = 'pointer'; sp.hitArea = new PIXI.Circle(0, 0, Math.max(tex.width, tex.height) / 2 * 1.15);
    sp.on('pointerdown', () => { sp.down = true; press(n.id, true); });
    sp.on('pointerup', () => { if (sp.down) { sp.down = false; press(n.id, false); act(n.id); } });
    sp.on('pointerupoutside', () => { sp.down = false; press(n.id, false); });
    KN[n.id] = { sp, n, lbl: null };
    const LBL = { menu: 'MENU', turbo: 'TURBO', auto: 'AUTO' }[n.id];
    if (LBL && !n.nolab) {
      const lh = Math.max(14 * k, 9), yb = n.above ? n.y - n.r - lh * 0.3 : Math.min(n.y + n.r + lh * 1.1, L.H - 3);
      KN[n.id].lbl = textAt(barL, LBL, lh, INK.knob, n.x, yb, n.r * 3.2); KN[n.id].lblArgs = [LBL, lh, n.x, yb, n.r * 3.2];
    }
  }
  for (const id in PL) PL[id].str = null;
  setLabels();
}
function setPlate(id, str, col = INK.val) {
  const P = PL[id]; if (!P || P.str === str) return; P.str = str;
  P.vc.removeChildren().forEach(o => o.destroy({ children: true }));
  const m = /^(.*\d)\s+([A-Z]{2,5})$/.exec(str);   // a currency code after the number is drawn smaller, so the number keeps its size
  const t = glyphText(m ? m[1] : str, P.v, col), cc = m ? glyphText(m[2], P.v * 0.6, col) : null, gap = cc ? P.v * 0.18 : 0;
  const tw = t.textW + (cc ? gap + cc.textW : 0), f = Math.min(1, P.room / tw);
  t.scale.set(f); t.position.set(P.right - tw * f, P.p.y + P.v * f * 0.5); P.vc.addChild(t);
  if (cc) { cc.scale.set(f); cc.position.set(P.right - cc.textW * f, P.p.y + P.v * f * 0.5); P.vc.addChild(cc); }
  P.shown = [str, +(P.v * f).toFixed(1)];
}
function setLabels() {   // TURBO / AUTO show their state on the bench
  for (const id of ['turbo', 'auto']) {
    const kn = KN[id]; if (!kn || !kn.lbl) continue;
    const [w, lh, x, yb, mw] = kn.lblArgs, str = id === 'turbo' ? (TURBO ? 'TURBO ON' : 'TURBO') : (autoLeft ? 'AUTO ' + autoLeft : 'AUTO');
    if (kn.lbl.str === str) continue; kn.lbl.destroy({ children: true });
    kn.lbl = textAt(barL, str, lh, (id === 'turbo' ? TURBO : autoLeft) ? INK.on : INK.knob, x, yb, mw); kn.lbl.str = str;
  }
  KN.turbo && (KN.turbo.sp.tint = TURBO ? 0xffd9a0 : 0xffffff);
  KN.auto && (KN.auto.sp.tint = autoLeft ? 0xffd9a0 : 0xffffff);
}
function press(id, down) {
  const kn = KN[id]; if (!kn) return;
  if (id === 'spin') kn.sp.texture = down ? T.bar_spin_down : T.bar_spin;
  kn.down = down; kn.sp.scale.set(kn.sp.base * (down ? 0.93 : 1));
  if (down) { SND.unlock(); SND.play('ui_click', 0.6); }
}
function act(id) {
  const t = now();
  if (RESUME && (id === 'spin' || id === 'auto')) { const r = RESUME; RESUME = null; POPS.splice(0, POPS.length, ...POPS.filter(p => !p.resume)); startRound(t, r); return; }   // a round left open: it carries on only when the player presses (13 Dec, Dave)
  if (RESUME && (id === 'menu' || id === 'minus' || id === 'plus')) return;
  if (id === 'spin') { if (REPLAYB) return; if (!round && !rgsOpen) startRound(t); }
  else if (id === 'minus' || id === 'plus') { if (round) return; betI = Math.max(0, Math.min(BETS.length - 1, betI + (id === 'plus' ? 1 : -1))); SND.play('ui_bet', 0.7); }
  else if (id === 'turbo') { if (JUR.disabledTurbo) return; TURBO = !TURBO; setLabels(); }
  else if (id === 'menu') { if (round) return; menuOpen = true; confirmFor = null; drawMenu(); }
  else if (id === 'auto' && (JUR.disabledAutoplay || REPLAYB)) return;
  else if (id === 'auto') { autoLeft = autoLeft ? 0 : 10; setLabels(); if (autoLeft && !round) startRound(t); }
}
window.addEventListener('keydown', e => { if (e.code === 'Space') { e.preventDefault(); SND.unlock(); act('spin'); } });

// ---------- the board: food instances with keyframes ----------
// key: { t, x: col, y: row, s: scale, a: alpha, sx: x squash (Fall In flip), e: ease into this key }
const E = { lin: u => u, out: u => 1 - (1 - u) * (1 - u), in: u => u * u, io: u => u < 0.5 ? 2 * u * u : 1 - 2 * (1 - u) * (1 - u),
  land: u => { if (u < 0.72) { const v = u / 0.72; return v * v; } const v = (u - 0.72) / 0.28; return 1 - 0.09 * Math.sin(v * Math.PI) * (1 - v); },
  back: u => { const c = 1.9; return 1 + (c + 1) * Math.pow(u - 1, 3) + c * Math.pow(u - 1, 2); } };
const insts = [];
let board = new Array(49).fill(null);
function inst(L0, col, row, t, extra = {}) {
  const sp = new PIXI.Sprite(T['sym_' + L0]); sp.anchor.set(0.5); foodL.addChild(sp);
  const o = { L: L0, sp, k: [{ t, x: col, y: row, s: 1, a: 1, sx: 1, ...extra }], dieAt: Infinity, win: [] };
  insts.push(o); return o;
}
function key(o, t, v, e = 'io') { const last = o.k[o.k.length - 1]; o.k.push({ ...last, ...v, t, e }); }
function hold(o, t) { key(o, t, {}, 'lin'); }
function sample(o, t) {
  const k = o.k; if (t <= k[0].t) return k[0];
  for (let i = 1; i < k.length; i++) if (t < k[i].t) {
    const a = k[i - 1], b = k[i], u = (E[b.e] || E.io)((t - a.t) / Math.max(1e-6, b.t - a.t));
    return { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u, s: a.s + (b.s - a.s) * u, a: a.a + (b.a - a.a) * u, sx: a.sx + (b.sx - a.sx) * u };
  }
  return k[k.length - 1];
}
// the opening board (no win), so the grill is never empty
const OPEN = 'CPOSMCBOTRMPSCMBTROCPPCORSMOSOCBTPCMPROCSBCOMPLOS';
for (let c = 0; c < 49; c++) board[c] = inst(OPEN[c], c % 7, Math.floor(c / 7), 0);

// ---------- idle: the food sizzles. Every 0.3 s one resting food (never two in step) squashes, hops off the hot bars, lands with a
// squash and spits a drawn ember; anticipation, action and follow-through, on the game clock so captures are exact.
const RATTLE = [];   // { cell, t0, t1 }: a ringing bell shakes, growing until it stops
const SIZ = 0.3, SIZLEN = 0.5, sizSpark = new Set();
function sizzle(cell, t) {
  for (const sl of [Math.floor(t / SIZ), Math.floor(t / SIZ) - 1]) {
    if (Math.floor(hash(sl * 3.17 + 0.5) * 49) !== cell) continue;
    const u = (t - sl * SIZ) / SIZLEN; if (u < 0 || u > 1) continue;
    const big = hash(sl * 1.91) > 0.75, hgt = big ? 0.15 : 0.09, dir = hash(sl * 7.3) > 0.5 ? 1 : -1;
    if (!sizSpark.has(sl) && u > 0.22) { sizSpark.add(sl); sparks(cell % 7, Math.floor(cell / 7) + 0.3, t, big ? 3 : 1, 0.5); }
    if (u < 0.22) { const k = Math.sin(u / 0.22 * Math.PI / 2); return { up: 0, sx: 1 + 0.07 * k, sy: 1 - 0.09 * k, rot: 0 }; }          // squash down
    if (u < 0.62) { const v = (u - 0.22) / 0.4, a = Math.sin(v * Math.PI); return { up: hgt * a, sx: 1 - 0.04 * a, sy: 1 + 0.06 * a, rot: dir * 0.06 * a }; }   // hop
    if (u < 0.8) { const k = Math.sin((u - 0.62) / 0.18 * Math.PI); return { up: 0, sx: 1 + 0.05 * k, sy: 1 - 0.07 * k, rot: 0 }; }   // land squash
    const k = Math.sin((u - 0.8) / 0.2 * Math.PI) * (1 - (u - 0.8) / 0.2); return { up: 0.01 * k, sx: 1, sy: 1 + 0.02 * k, rot: 0 };   // settle
  }
  return null;
}

// ---------- sear marks over time ----------
const MARKQ = [];   // { t, cell, level }
const markLevel = new Array(49).fill(0);
const markShown = new Array(49).fill(0), markAt = new Array(49).fill(-9);
const HOTQ = [];    // { cell, t0, t1, peak }
function setMark(t, cell, level) { MARKQ.push({ t, cell, level: +level }); MARKQ.sort((a, b) => a.t - b.t); }
const MARKX = [1, 2, 4, 8, 16, 32, 64, 128, 256];
function drawTag(c, lv, pop) {
  const ct = tags[c]; ct.removeChildren().forEach(o => o.destroy({ children: true }));
  sear[c].visible = lv > 0; if (lv > 0) sear[c].texture = T['sear' + Math.min(8, lv)];
  if (!lv) return;
  // bolder tags (panel: too small to read): bigger lettering, and the colour heats up with the level
  const cs = L.grid.cell, h = Math.max(cs * 0.3, 9), HEAT = [0, 0xfff4dc, 0xfff4dc, 0xffe08a, 0xffd36a, 0xffb347, 0xff9a3c, 0xff7b2e, 0xff5a1f];
  const t0 = glyphText('x' + MARKX[lv], h, HEAT[Math.min(8, lv)]);
  const tw = t0.textW + h * 1.5, th = h * 2.1, ts = th / T.bar_plate_a.height;
  const tag = nine(T.bar_plate_a, 100, 95, 100, 95); tag.scale.set(ts); tag.width = Math.max(tw / ts, 220); tag.height = T.bar_plate_a.height;
  const [x, y] = cellXY(c % 7, Math.floor(c / 7));
  ct.position.set(x - L.grid.cw * 0.5 + cs * 0.03 + tw / 2, y - L.grid.ch * 0.5 + cs * 0.03 + th / 2); ct.pivot.set(tw / 2, th / 2);
  tag.position.set(0, 0); ct.addChild(tag); t0.position.set(h * 0.75, th / 2 + h * 0.5); ct.addChild(t0);
}

// ---------- fx: pop-ups and banners ----------
const POPS = [];    // { t0, dur, str, cx, cy, h, col, kind }
function pop(t0, str, col, row, h = 0.64, dur = 1.1, colr = 0xffd36a) { POPS.push({ t0, dur, str, col, row, h, colr, kind: 'pay' }); }
function banner(t0, dur, lines, flick = 0) { POPS.push({ t0, dur, lines, kind: 'banner', flick }); }


// ---------- drawn fire: flames (three keys of one flicker) and sparks; deterministic so videos match live play ----------
const FIRE = [];   // { kind: 'flame', cell, t0, t1, sz } | { kind: 'spark', col, row, t0, dur, vx, vy, k, rot }
const hash = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
let fireN = 0;
function flame(cell, t0, dur, sz = 1) { FIRE.push({ kind: 'flame', cell, t0, t1: t0 + dur, sz, ph: hash(++fireN) }); }
function sparks(col, row, t0, n, pow = 1) {
  for (let i = 0; i < n; i++) { const h = hash(++fireN), g = hash(++fireN), q = hash(++fireN);
    FIRE.push({ kind: 'spark', col: col + (h - 0.5) * 0.6, row: row + (g - 0.5) * 0.4, t0: t0 + q * 0.12, dur: 0.6 + q * 0.5, vx: (h - 0.5) * 1.4 * pow, vy: -(1.2 + g * 1.6) * pow, k: 1 + Math.floor(q * 5) % 5, rot: (g - 0.5) * 6 }); }
}
function drawFire(t) {
  fireL.removeChildren().forEach(o => o.destroy());
  for (let i = FIRE.length - 1; i >= 0; i--) {
    const f = FIRE[i]; if (t > (f.kind === 'flame' ? f.t1 : f.t0 + f.dur)) { FIRE.splice(i, 1); continue; } if (t < f.t0) continue;
    if (f.kind === 'flame') {
      const u = (t - f.t0) / (f.t1 - f.t0), grow = u < 0.25 ? E.back(u / 0.25) : u > 0.7 ? Math.max(0, 1 - (u - 0.7) / 0.3) : 1;
      const key = u > 0.8 ? 1 : 1 + Math.floor((t * 11 + f.ph * 3)) % 3, tex = T['fx_f' + key], sp = new PIXI.Sprite(tex);
      const [x, y] = cellXY(f.cell % 7, Math.floor(f.cell / 7)), h = L.grid.cell * 1.05 * f.sz * grow;
      sp.anchor.set(0.5, 0.92); sp.scale.set(h / tex.height * (key === 1 ? 1.25 : 1)); sp.position.set(x, y + L.grid.ch * 0.42); fireL.addChild(sp);
    } else {
      const u = (t - f.t0) / f.dur, tex = T['fx_e' + f.k], sp = new PIXI.Sprite(tex);
      const [x, y] = cellXY(f.col + f.vx * u, f.row + f.vy * u + 0.9 * u * u), h = L.grid.cell * 0.2 * (u < 0.15 ? u / 0.15 : 1 - Math.max(0, u - 0.55) / 0.45);
      sp.anchor.set(0.5); sp.scale.set(Math.max(0, h) / tex.height); sp.rotation = f.rot * u; sp.position.set(x, y); fireL.addChild(sp);
    }
  }
}

// ---------- win tiers: the total counts up through the tier names; bigger wins hold longer ----------
const PLATEPOP = [];   // [t0, dur]: the WIN plate pulses while a tier plays
const BNAME = { COOK_OFF: 'COOK-OFF', LONG_COOK_OFF: 'LONG COOK-OFF', INFERNO: 'INFERNO', INFERNO_GENTLE: 'INFERNO', SCORCHED: 'SCORCHED' };
const TIERS = [[1000, 'FIVE-STAR GRILL!'], [250, 'HUGE GRILL!'], [50, 'BIG GRILL!']];
function winTier(at, x, bet, head) {   // returns when the round may go on
  const tiers = TIERS.filter(([m]) => x >= m).reverse(), dur = Math.min(1.4 + tiers.length * 1.3, 5.5) * (TURBO ? 0.6 : 1);
  const nameAt = el => { let n = tiers[0][1]; for (let i = 0; i < tiers.length; i++) if (el >= dur * 0.75 * i / tiers.length) n = tiers[i][1]; return n; };
  banner(at, dur + 0.9, [...(head ? [[head, 0.32, 0xcfc3a6]] : []), [nameAt, 0.8, 0xffd36a]]);   // one win readout: the money is on the WIN plate only
  PLATEPOP.push([at, dur]);
  tiers.forEach((tr, i) => { const tt = at + dur * 0.75 * i / tiers.length; sfx(tt, i ? 'win_med' : 'win_big', i ? 0.8 : 1); shakeAt = tt; shakeAmp = 0.006 + 0.004 * i;
    for (let k = 0; k < 6 + 4 * i; k++) sparks(hash(k + i * 17) * 7 - 0.5, 6.5, tt + k * 0.05, 1, 1.6); });
  cue(at, tt => S.react('bigwin', tt, { cut: true }));
  return at + dur + 1.0;
}

// ---------- the round player ----------
let round = null;   // { book, ev: [...], i, at, bet, spinsLeft, bonus }
let winShown = 0, winFrom = 0, winTo = 0, winT0 = 0, winDur = 0.01;
let shakeAt = -9, shakeAmp = 0;
const REACT = [];   // { t, fn } Sergeant cues, fired in time order
function cue(t, fn) { REACT.push({ t, fn }); REACT.sort((a, b) => a.t - b.t); }
const tx = s => s * (TURBO ? 0.55 : 1);
// ---- RGS: end-round once the round has been shown (only paying rounds stay open); errors in plain words ----
let rgsOpen = false, RESUME = null;   // RESUME: the round the RGS still has open, waiting for the player's press
function rgsFail(e, t) { autoLeft = 0; setLabels(); const c = (e && e.code) || '';
  banner(t, 2.8, [[c === 'ERR_IPB' ? 'NOT ENOUGH BALANCE' : c === 'NETWORK' ? 'CONNECTION LOST' : /ERR_IS|ERR_ATE|HTTP_401|HTTP_403/.test(c) ? 'SESSION EXPIRED' : c === 'ERR_GLE' ? 'BET LIMIT REACHED' : 'TRY AGAIN', 0.45, 0xfff4dc]]); }
function rgsEnd() {
  rgsPost('/wallet/end-round', {}).then(r => { rgsOpen = false; balance = r.balance.amount / API; })
    .catch(e => { if (e && e.code === 'NETWORK') { banner(now(), 2, [['CONNECTION LOST', 0.45, 0xfff4dc]]); setTimeout(rgsEnd, 3000); } else { rgsOpen = false; rgsFail(e, now()); } });
}

async function startRound(t, resume = null) {   // resume: a round the RGS still has open from an earlier visit (shown, then ended)
  if (resume) { MODE = modeOf(resume.mode).k === resume.mode ? resume.mode : (modeOf(resume.mode).lv === resume.mode ? resume.mode : MODE); buildBar(); }
  const bet = resume && resume.amount ? resume.amount / API : BETS[betI], mk = MODE, cost = modeOf(mk).cost;
  // (a replay places no bet, and its balance is 0, so it skips the balance check)
  if (!resume && !REPLAYB && balance < bet * cost - 1e-9) { banner(t, 1.4, [['NOT ENOUGH BALANCE', 0.5, 0xfff4dc]]); autoLeft = 0; setLabels(); return; }
  round = { pending: true };
  let book;
  if (resume) { book = { id: resume.betID, payoutMultiplier: Math.round(resume.payoutMultiplier * 100 * 1e6) / 1e6, events: resume.state || [] }; rgsOpen = true; }
  else if (REPLAYB) book = { id: 0, payoutMultiplier: Math.round(REPLAYB.payoutMultiplier * 100 * 1e6) / 1e6, events: REPLAYB.state || [] };
  else if (RGS_ON) {   // the RGS decides; it returns the round's book (its events) and the balance after the bet
    try { const r = await rgsPost('/wallet/play', { amount: Math.round(bet * API), mode: mk });
      book = { id: r.round.betID, payoutMultiplier: Math.round(r.round.payoutMultiplier * 100 * 1e6) / 1e6, events: r.round.state };
      rgsOpen = !!r.round.active; balance = r.round.active ? balance - bet * cost : r.balance.amount / API; }
    catch (e) { round = null; rgsFail(e, now()); return; }
  } else book = DEMO.length ? await demoBook(mk) : pickBook(await lib(mk));
  if (!RGS_ON && !REPLAYB) balance -= bet * cost;
  const ev = [];
  for (const e of book.events) { ev.push(e); if (e.type === 'spin' && e.fallIn) ev.push({ type: '_fallin', ...e.fallIn }); }
  round = { book, ev, i: 0, at: Math.max(t, now()), bet, bonus: null, spinsLeft: 0, mode: MODE };
  winFrom = winShown = winTo = 0; setPlate('win', money(0), INK.win);
  sfx(t, 'spin_start', 0.8);
  if (autoLeft) { autoLeft--; setLabels(); }
}
function step(t) {   // handle every event whose time has come
  while (round && !round.pending && t >= round.at) {
    const e = round.ev[round.i++];
    if (!e) { endRound(round.at); break; }
    round.at = H[e.type] ? H[e.type](e, round.at) : round.at;
  }
}
function endRound(t) {
  const r = round; round = null;
  const win = r.book.payoutMultiplier / 100 * r.bet;
  if (RGS_ON && !REPLAYB) { if (rgsOpen) rgsEnd(); } else if (!REPLAYB) balance += win;
  if (REPLAYB) { replayPanel = 'again'; menuOpen = true; cue(t + 0.8, () => drawMenu()); }
  window.__ends = (window.__ends || []).concat([+t.toFixed(2)]);
  if (modeOf(r.mode).buy) { MODE = GENTLE ? 'BASE_LV' : 'BASE'; buildBar(); }   // a bought round is played once
  if (autoLeft || (DEMO.length && !qs.has('flow'))) { const nt = t + (win > 0 ? 1.1 : 0.6); cue(nt, tt => { if (!round && (autoLeft || DEMO.length)) startRound(tt); }); }
}
const H = {
  spin(e, at) {
    const bet = round.bet, base = e.n === 0;
    // the old food falls off the grill, column by column
    for (let c = 0; c < 49; c++) { const o = board[c]; if (!o) continue; const col = c % 7, row = Math.floor(c / 7), t0 = at + tx(col * 0.03);
      hold(o, t0); key(o, t0 + tx(0.28), { y: row + 8 }, 'in'); o.dieAt = t0 + tx(0.3); }
    board = new Array(49).fill(null);
    let t = at + tx(0.1);   // the new food follows the old straight down: the grill is never empty
    if (base) for (let c = 0; c < 49; c++) setMark(t, c, 0);
    // embers: these squares start the spin seared x2 (they flare as they catch)
    if (e.embers) { e.embers.forEach((c, j) => { const tt = t + tx(0.25 + j * 0.06); setMark(tt, c, 1); HOTQ.push({ cell: c, t0: tt, t1: tt + tx(0.6), peak: 1 }); flame(c, tt - tx(0.05), tx(0.5), 0.55); sparks(c % 7, Math.floor(c / 7), tt, 1, 0.7); }); sfx(t + tx(0.25), 'ember', 0.7); }   // they catch while the food drops in
    // a FLARE-UP: the whole line catches before the food lands
    if (e.flare) {
      const line = [...Array(7).keys()].map(i => e.flare.dir === 'row' ? e.flare.index * 7 + i : i * 7 + e.flare.index);
      cue(t, tt => S.react('flare', tt, { cut: true, rate: TURBO ? 2 : 1.4 }));
      sfx(t + tx(0.15), 'flare', 1);
      line.forEach((c, j) => { const tt = t + tx(0.2 + j * 0.06); HOTQ.push({ cell: c, t0: tt, t1: tt + tx(0.9), peak: 1 }); flame(c, tt, tx(1.0), 1);
        sparks(c % 7, Math.floor(c / 7), tt + tx(0.25), 2);
        if (e.flare.up.includes(c)) setMark(tt + tx(0.1), c, +e.marks[c]); });
      t += tx(1.15);
    }
    // the food lands, column by column, with a bounce
    for (let c = 0; c < 49; c++) {
      // each column falls as one block: the new food rides 8 rows behind the old, on the same clock, so no square is ever bare
      const col = c % 7, row = Math.floor(c / 7), t0 = at + tx(col * 0.03);
      const o = inst(e.board[c], col, row - 8, t0); key(o, t0 + tx(0.28), { y: row }, 'in'); key(o, t0 + tx(0.29), { y: row }, 'land'); board[c] = o;
    }
    for (let col = 0; col < 7; col++) sfx(at + tx(col * 0.03 + 0.28), col % 2 ? 'food_land2' : 'food_land', 0.45);
    const landed = at + tx(6 * 0.03 + 0.29 + 0.3);   // last column down, plus its squash and rebound
    for (let c = 0; c < 49; c++) setMark(landed, c, +e.marks[c]);   // the book's grill at the first look, exactly
    const nb = [...e.board].filter(x => x === 'L').length;
    if (nb) sfx(landed - tx(0.05), 'bell', 0.7 + 0.1 * nb);
    if (!base) round.spinsLeft = Math.max(0, round.spinsLeft - 1);
    return landed;
  },
  _fallin(e, at) {   // FALL IN!: he barks the order and points; the row turns into one food on the point
    const rate = TURBO ? 2.2 : 1;
    const s0 = S.react('fallin', at, { cut: true, rate, speedAfter: TURBO ? { at: POINT + 0.35, rate: 3 } : undefined });
    const pt = s0 + POINT / rate;
    sfx(Math.max(at, s0 + 0.35 / rate), 'fallin_whistle', 0.9); sfx(pt - 0.05, 'bark', 1);
    for (let col = 0; col < 7; col++) {
      const c = e.row * 7 + col, o = board[c], t0 = pt + col * 0.05 * (TURBO ? 0.6 : 1);
      hold(o, t0); key(o, t0 + 0.09, { sx: 0 }, 'in'); o.dieAt = t0 + 0.09;
      const n = inst(e.food, col, e.row, t0 + 0.09, { sx: 0 }); key(n, t0 + 0.2, { sx: 1.12 }, 'out'); key(n, t0 + 0.32, { sx: 1 }, 'io'); board[c] = n;
      HOTQ.push({ cell: c, t0: t0 + 0.05, t1: t0 + 0.5, peak: 0.7 });
    }
    shakeAt = pt; shakeAmp = 0.012;
    return pt + 0.55 * (TURBO ? 0.6 : 1);
  },
  tumble(e, at) {
    const bet = round.bet, tw = at, tr = tw + tx(0.7), td = tr + tx(0.22);
    const won = new Set(e.removed);
    for (const c of e.removed) { const o = board[c]; hold(o, tw); key(o, tw + tx(0.16), { s: 1.16 }, 'back'); hold(o, tr); key(o, tr + tx(0.22), { s: 0.25, a: 0 }, 'in'); o.dieAt = tr + tx(0.22);
      o.win.push([tw, tr]); HOTQ.push({ cell: c, t0: tw, t1: tr + tx(0.15), peak: 1 }); }
    if (round.bonus && GJ) e.removed.slice(0, 16).forEach((c, j) => { const o = board[c], t0 = tr + tx(j * 0.035), d = tx(0.55);   // off the bars, over, and down behind the lid
      o.dieAt = t0 - 0.05; FLY.push({ L: o.L, col: c % 7, row: Math.floor(c / 7), t0, t1: t0 + d, k: j }); GR.hits.push(t0 + d);
      sfx(t0 + d, j % 2 ? 'food_land2' : 'food_land', 0.35); if (j === 0) sfx(t0 + d, e.win / 10 >= 5 ? 'sizzle_big' : 'sizzle', 0.8); });
    e.removed.forEach((c, j) => { if (j % 2 === 0 || e.removed.length <= 6) SMOKEQ.push({ t0: tw + tx(0.12 + (j % 5) * 0.05), col: c % 7, row: Math.floor(c / 7), k: j }); });   // the matched food sizzles: smoke off each one
    for (let c = 0; c < 49; c++) if (!won.has(c) && board[c]) board[c].dim = (board[c].dim || []).concat([[tw, tr]]);
    for (const cl of e.clusters) {
      const cols = cl.cells.map(c => c % 7), rows = cl.cells.map(c => Math.floor(c / 7));
      const cx = cols.reduce((a, b) => a + b, 0) / cols.length, cy = rows.reduce((a, b) => a + b, 0) / rows.length;
      const str = money(cl.win / 10 * bet) + (cl.markSum > 1 ? '  x' + cl.markSum : '');
      pop(tw + tx(0.15), str, cx, cy, 0.62, tx(1.1));
    }
    const big = e.win / 10 >= 5;
    sfx(tw, big ? 'sizzle_big' : 'sizzle', 0.9);
    if (big) { shakeAt = tw + tx(0.1); shakeAmp = Math.min(0.02, 0.006 + e.win / 10 / 2000); }
    // the WIN plate counts up to the round total
    winFrom = winShown; winTo = e.roundWin / 10 * bet; winT0 = tw + tx(0.15); winDur = tx(Math.min(1.2, 0.35 + e.win / 10 * 0.02));
    // every square that took part sears one level hotter
    for (const [c, lv] of e.sear) { setMark(tr + tx(0.05), c, lv); if (lv >= 3) sparks(c % 7, Math.floor(c / 7), tr + tx(0.05), lv >= 6 ? 3 : 1, 0.8 + lv * 0.08); }
    if (e.win / 10 >= 5) e.removed.forEach((c, j) => j % 2 || sparks(c % 7, Math.floor(c / 7), tw + tx(0.1), 2, 1.2));
    if (e.sear.length) sfx(tr + tx(0.05), 'sear', 0.8);
    if (e.maxWin || !e.drop) return td + tx(0.3);
    // the drop: what is left slides to the bottom, new food falls in from the top
    const nb = new Array(49).fill(null);
    for (let col = 0; col < 7; col++) {
      const keep = []; for (let row = 0; row < 7; row++) { const c = row * 7 + col; if (!won.has(c)) keep.push(board[c]); }
      const nNew = e.drop[col].length, t0 = td + tx(col * 0.03);
      keep.forEach((o, j) => { const row = nNew + j; hold(o, t0); key(o, t0 + tx(0.3), { y: row }, 'land'); nb[row * 7 + col] = o; });
      [...e.drop[col]].forEach((L0, j) => { const o = inst(L0, col, j - nNew - 1, t0); key(o, t0 + tx(0.36), { y: j }, 'land'); nb[j * 7 + col] = o; });
    }
    board = nb;
    sfx(td + tx(0.25), 'tumble', 0.6);
    return td + tx(0.5);
  },
  spinEnd(e, at) {
    const bet = round.bet, x = e.roundWin / 10;
    if (e.trigger) { sfx(at, 'bell_trigger', 1); cue(at, tt => S.react('salute', tt, { cut: true })); e.bellCells.forEach((c, j) => { HOTQ.push({ cell: c, t0: at, t1: at + 1.6, peak: 1 }); RATTLE.push({ cell: c, t0: at + j * 0.12, t1: at + 1.6 });   // the bells ring harder and harder
      for (let q = 0; q < 5; q++) sparks(c % 7, Math.floor(c / 7), at + j * 0.12 + q * 0.3, 1 + (q >> 1), 0.6 + q * 0.15); });
      return at + (TURBO ? 1.2 : 2.2); }
    if (round.bonus) {   // inside a bonus: a big spin gets its cheer; the tiers wait for the bonus total
      const sw = e.win / 10;
      if (sw >= 250) { cue(at, tt => S.react('bigwin', tt, { cut: true })); sfx(at, 'win_big', 0.9); return at + tx(1.6); }
      if (sw >= 20) { cue(at, tt => S.react('jig', tt, { cut: true, rate: TURBO ? 1.6 : 1 })); sfx(at, 'win_med', 0.9); return at + tx(1.0); }
      if (sw > 0) cue(at, tt => S.react(sw >= 5 ? 'cheer' : 'nod', tt, { cut: true, rate: TURBO ? 1.6 : 1 }));
      return at + tx(0.35);
    }
    if (x >= 50) return winTier(at, x, bet);
    if (x >= 10) { cue(at, tt => S.react('cheer', tt, { cut: true })); sfx(at, 'win_med', 0.9); return at + tx(0.6); }
    if (x > 0) { sfx(at, 'win_small', 0.7); cue(at, tt => S.react('nod', tt, { cut: true, rate: TURBO ? 1.6 : 1 })); return at + tx(0.3); }
    if (e.bells === 2) { cue(at, tt => S.react('grumble', tt, { cut: true })); sfx(at, 'grumble', 0.8); }
    return at + tx(0.15);
  },
  bonusStart(e, at) {
    round.bonus = e.bonus; round.spinsLeft = e.spins;
    const name = BNAME[e.bonus.replace('_LV', '')] || 'COOK-OFF';
    banner(at, 2.2, [[name, 0.6, 0xffd36a], [e.spins + ' SPINS', 0.45, 0xfff4dc], ['THE MARKS STAY ON THE GRILL', 0.22, 0xcfc3a6]]);
    sfx(at, 'win_med', 0.8); cue(at + 0.1, tt => S.react('march', tt, { cut: true }));
    sceneTo(at + 0.1, e.scene === 'inferno' ? 'inferno' : 'cookoff'); musicTo(at + 0.5, 'music_bonus');
    if (GJ) { GR.tin = at + 0.55; GR.tout = Infinity; GR.hits = [GR.tin + 0.42]; sfx(GR.tin + 0.42, 'food_land2', 0.9); sfx(GR.tin + 0.5, 'flare', 0.6); }   // the bonus grill drops in
    for (let c = 0; c < 7; c++) { flame(42 + c, at + 0.32 + c * 0.04, 0.9, 1.1); sparks(c, 6.3, at + 0.34 + c * 0.04, 2, 1.3); }   // the coals catch in the dark
    sfx(at + 0.32, 'flare', 0.9);
    e.marks.split('').forEach((d, c) => setMark(at + 0.5, c, +d));
    return at + 2.4;
  },
  retrigger(e, at) { round.spinsLeft = e.spinsLeft; banner(at, 1.5, [['+' + e.add + ' SPINS', 0.55, 0xffd36a]]); sfx(at, 'bell_trigger', 0.8); cue(at, tt => S.react('salute', tt, { cut: true })); return at + 1.6; },
  bonusEnd(e, at) {
    const bet = round.bet, x = e.win / 10, nm = (BNAME[e.bonus.replace('_LV', '')] || 'COOK-OFF') + ' DONE';
    let end;
    if (x >= 50) end = winTier(at, x, bet, nm);
    else { banner(at, 2.2, [[nm + '!', 0.6, 0xffd36a]]); PLATEPOP.push([at, 1.6]);
      cue(at, tt => S.react('jig', tt, { cut: true })); sfx(at, 'win_med', 1); end = at + 2.8; }
    sceneTo(end - 0.8, 'day'); musicTo(end - 0.6, 'music_base'); GR.tout = end - 0.9;
    round.bonus = null; return end;
  },
  mystery(e, at) {   // the reveal: the three names flick past, slowing, then the pick lands with the bell
    const N = ['COOK-OFF', 'LONG COOK-OFF', 'INFERNO'], pick = { COOK_OFF: 0, LONG_COOK_OFF: 1, INFERNO: 2 }[e.picked];
    let tt = at; const steps = 9 + pick;
    for (let i = 0; i <= steps; i++) { const d = 0.08 + 0.03 * i * i / steps; banner(tt, i === steps ? 1.6 : d + 0.02, [['MYSTERY', 0.35, 0xcfc3a6], [N[i % 3], 0.6, i === steps ? 0xffd36a : 0xfff4dc]], i === steps ? 0 : 1);
      sfx(tt, i === steps ? 'bell_trigger' : 'tick', i === steps ? 0.9 : 0.8); tt += d; }
    return tt + 1.4;
  },
  end(e, at) { return at; },
};


// ---------- scenes: day, Cook-Off golden hour, Inferno night ----------
const SCENEQ = [{ t: -1e9, k: 'day' }];
const SC = { day: { tex: 'scene', tint: 0xffffff, fr: 0xe6d6c8 }, cookoff: { tex: 'scene', tint: 0xffc99a, fr: 0xf0c4a0 },
  inferno: { tex: 'night', tint: 0xffffff, fr: 0xc9a6a0, alt: 0x6c5f8c } };
function sceneTo(t, k) { SCENEQ.push({ t, k }); SCENEQ.sort((a, b) => a.t - b.t); }
function musicTo(t, n) { sfx(t, '~' + n); }
const mix = (a, b, u) => { const c = (x, sh) => (x >> sh) & 255, l = sh => Math.round(c(a, sh) + (c(b, sh) - c(a, sh)) * u); return (l(16) << 16) | (l(8) << 8) | l(0); };
const DUSK = 0x8a6a5c;
function drawScene(t) {   // the light goes down to dusk, the scene changes in the dark, the new light comes up (no cross-fade)
  let i = 0; while (i + 1 < SCENEQ.length && SCENEQ[i + 1].t <= t) i++;
  const k1 = SCENEQ[i].k, k0 = i ? SCENEQ[i - 1].k : k1, u = Math.min(1, (t - SCENEQ[i].t) / 0.85);
  const look = k => { const s0 = SC[k]; return s0.tex === 'night' && !T.night ? { tex: 'scene', tint: s0.alt, fr: s0.fr } : s0; };
  const A = look(k0), B = look(k1), first = u < 0.5, S0 = first ? A : B, v = first ? E.io(u * 2) : E.io((1 - u) * 2);
  const tex = T[S0.tex]; if (scene.texture !== tex) { scene.texture = tex; build(); }
  scene.tint = mix(S0.tint, DUSK, v); frame.tint = first ? A.fr : B.fr;
  const night = S0 === B ? k1 : k0, gT = night === 'inferno' ? 0xb89a92 : night === 'cookoff' ? 0xf4dcc4 : 0xffffff;
  grate.tint = gT;   // the grill and the Sergeant stay lit: only the yard behind goes dark
  const dT = night === 'inferno' ? 0xf2cdb4 : night === 'cookoff' ? 0xffe6cc : 0xffffff;   // the Sergeant takes the light of the scene
  S.rest.tint = S.vid.tint = dT;
}


// ---------- the rules (opens on the mode table, as Engine asks; RTP always shown) ----------
const MAXW = { BASE: '39,231x', ANTE: '40,469x', SUPER_ANTE: '50,000x', EPIC_ANTE: '50,000x', COOK_OFF: '12,312x', LONG_COOK_OFF: '22,908x',
  MYSTERY: '47,113x', INFERNO_GENTLE: '9,362x', INFERNO: '50,000x', SCORCHED: '50,000x' };   // the top of each mode's own books (REPORT_TABLE.md)
const PAYS = { T: '1.5 2.2 3 4.4 7.7 15 44 150', R: '1.1 1.5 2.2 3 4.4 8.8 22 75', B: '0.8 1.1 1.5 2.2 3 6 12 38', S: '0.6 0.9 1.2 1.5 2.2 3.8 7.5 22',
  M: '0.4 0.6 0.9 1.1 2 3 6 16', O: '0.4 0.6 0.8 0.9 1.5 2.2 4.4 11', P: '0.3 0.4 0.6 0.8 1.1 1.7 3.3 8', C: '0.3 0.4 0.6 0.8 1.1 1.7 3.3 8' };   // design.json pay
const RULES = [
  { title: 'THE MODES', rows: [['MODE', 'COST', 'RTP', 'MAX WIN'], ...MODES.map(m => [m.name, m.cost.toLocaleString('en-US') + 'x', '96.50%', MAXW[m.k]])],
    foot: 'MAX WIN IS x THE BASE BET. EVERY MODE OVER 2x ASKS FIRST.' },
  { title: 'GENTLE MODES', rows: [['MODE', 'COST', 'RTP', 'MAX WIN'], ...MODES.filter(m => m.lv).map(m => [m.name, m.cost + 'x', '96.50%', '5,000x'])],
    foot: 'SMALLER SWINGS, FALL IN! MORE OFTEN, MARKS UP TO x32.' },
  { title: 'HOW IT PAYS', feats: [['TT', '5 OR MORE OF ONE FOOD TOUCHING UP, DOWN, LEFT', 'OR RIGHT PAY. ALL CLUSTERS PAY AT ONCE.'],
    ['RR', 'WINNERS LEAVE THE GRILL, THE REST DROPS AND', 'NEW FOOD FALLS IN. IT PAYS AGAIN UNTIL NO WIN.'],
    ['L', 'THE DINNER BELL NEVER PAYS AND NEVER LEAVES.', '3 OR MORE BELLS START A BONUS.']] },
  { title: 'PAYS: x BET', pays: 0, head: ['5', '6', '7', '8'] },
  { title: 'PAYS: x BET', pays: 4, head: ['9', '10-11', '12-14', '15+'] },
  { title: 'SEAR MARKS', feats: [['S', 'EVERY SQUARE IN A WIN SEARS ONE LEVEL HOTTER:', 'x2, x4, x8 ... UP TO x256.'],
    ['B', 'A CLUSTER ON MARKED SQUARES PAYS x THE SUM', 'OF ITS MARKS. MARKS CLEAR ON EVERY PAID SPIN.'],
    ['C', 'EMBERS: 4 SQUARES START EVERY PAID SPIN', 'SEARED x2 (6 IN SUPER ANTE AND EPIC ANTE).']] },
  { title: 'THE SERGEANT', feats: [['T', 'FALL IN!: HE ORDERS A WHOLE ROW INTO ONE', 'FOOD. A WIN OF 7 OR MORE, EVERY TIME.'],
    ['S', 'FLARE-UP: A WHOLE ROW OR COLUMN SEARS ONE', 'LEVEL HOTTER BEFORE THE FOOD LANDS.'],
    ['T', 'EPIC ANTE: FALL IN! ON EVERY SPIN.', '']] },
  { title: 'THE BONUSES', feats: [['LLL', 'COOK-OFF: 3 BELLS, 10 SPINS. 4 BELLS, 12 SPINS.', 'MARKS STAY ON THE GRILL. NO CORN.'],
    ['LLLLL', 'INFERNO: 5 OR MORE BELLS, 12 SPINS AT NIGHT.', 'MARKS STAY. NO CORN, NO PEPPER.'],
    ['LLL', '3 OR MORE BELLS IN A BONUS ADD 5 SPINS.', 'MYSTERY BUYS ONE OF THE THREE AT RANDOM.']] },
  { title: 'GENERAL', lines: ['RTP IS 96.50% IN EVERY MODE.', 'MAX WIN IS x THE BASE BET, NOT x THE MODE COST.', 'A ROUND STOPS AT THE MODE\'S MAX WIN.', 'MALFUNCTION VOIDS ALL WINS AND PLAYS.'] },
  { title: 'DISCLAIMER', lines: ['MALFUNCTION VOIDS ALL WINS AND PLAYS. A CONSISTENT', 'INTERNET CONNECTION IS REQUIRED. IN THE EVENT OF A', 'DISCONNECTION, RELOAD THE GAME TO FINISH ANY UNCOMPLETED', 'ROUNDS. THE EXPECTED RETURN IS CALCULATED OVER MANY PLAYS.', 'THE GAME DISPLAY IS NOT REPRESENTATIVE OF ANY PHYSICAL', 'DEVICE AND IS FOR ILLUSTRATIVE PURPOSES ONLY. WINNINGS ARE', 'SETTLED ACCORDING TO THE AMOUNT RECEIVED FROM THE REMOTE', 'GAME SERVER AND NOT FROM EVENTS WITHIN THE WEB BROWSER. TM', 'AND © 2026 ENGINE.'] },
];
let rulesPage = -1;   // -1: closed
function drawRules(c, ix, iy, iw, ih, th) {
  const P = RULES[rulesPage], n = RULES.length, port = L.portrait;
  textAt(c, P.title, th * 1.15, 0xffd36a, ix + iw / 2, iy + th * 1.15, iw * 0.7);
  const top = iy + th * 2.1, bot = iy + ih - th * 2.4, avail = bot - top;
  if (P.rows) {   // a table: columns placed by fraction of the width
    const cx = port ? [0.02, 0.5, 0.68, 0.84] : [0.06, 0.48, 0.63, 0.8], rh = avail / (P.rows.length + (P.foot ? 1.2 : 0.3)), cap = Math.min(rh * 0.62, th * 0.9);
    P.rows.forEach((r, j) => r.forEach((v, q) => { const tt = glyphText(v, cap, j ? (q === 0 ? 0xfbf5e6 : 0xffe2a8) : 0xcfc3a6), w0 = (q === 0 ? cx[1] - cx[0] : 0.16) * iw * 0.96, f = Math.min(1, w0 / tt.textW);
      tt.scale.set(f); tt.position.set(ix + cx[q] * iw, top + rh * (j + 0.8)); c.addChild(tt); }));
    if (P.foot) textAt(c, P.foot, cap * 0.85, 0xcfc3a6, ix + iw / 2, top + rh * (P.rows.length + 0.9), iw * 0.94);
  } else if (P.pays !== undefined) {   // the whole table over two pages: a cluster of N foods pays x the bet
    const rh = avail / 9.6, cap = Math.min(rh * 0.6, th * 0.9), cx = [0.14, 0.34, 0.52, 0.7, 0.88];
    textAt(c, 'CLUSTER', cap * 0.8, 0xcfc3a6, ix + cx[0] * iw, top + rh * 0.75, iw * 0.16);
    P.head.forEach((v, q) => textAt(c, v, cap, 0xcfc3a6, ix + cx[q + 1] * iw, top + rh * 0.75));
    Object.entries(PAYS).forEach(([f, r], j) => { const y = top + rh * (j + 1.6); icons(c, f, ix + cx[0] * iw, y, rh * 0.95);
      r.split(' ').slice(P.pays, P.pays + 4).forEach((v, q) => textAt(c, v + 'x', cap, 0xfbf5e6, ix + cx[q + 1] * iw, y + cap * 0.45)); });
  } else if (P.feats) {
    const fh = avail / P.feats.length, cap = Math.min(fh * 0.2, th * 0.72);
    P.feats.forEach(([ic, a, b], j) => { const y = top + fh * (j + 0.5), ish = Math.min(fh * 0.55, iw * 0.08);
      icons(c, ic, ix + iw * 0.1, y, ish);
      const tx0 = ix + iw * 0.2, w0 = iw * 0.78;
      for (const [str, dy] of [[a, -0.15], [b, 1.25]]) if (str) { const tt = glyphText(str, cap, 0xfbf5e6), f = Math.min(1, w0 / tt.textW); tt.scale.set(f); tt.position.set(tx0, y + cap * dy); c.addChild(tt); } });
  } else {
    const lh = avail / Math.max(P.lines.length + 0.5, 5), cap = Math.min(lh * 0.62, th * 0.75);
    P.lines.forEach((str, j) => textAt(c, str, cap, 0xfbf5e6, ix + iw / 2, top + lh * (j + 1), iw * 0.94));
  }
  const kw = Math.min(iw * 0.26, th * 6), kh = Math.max(th * 1.8, 24), ky = iy + ih - kh * 0.6;
  knob(c, 'BACK', ix + iw * 0.18, ky, kw, kh, () => { rulesPage = rulesPage > 0 ? rulesPage - 1 : -1; drawMenu(); });
  textAt(c, (rulesPage + 1) + ' / ' + n, th * 0.8, 0xcfc3a6, ix + iw / 2, ky + th * 0.3);
  if (rulesPage < n - 1) knob(c, 'NEXT', ix + iw * 0.82, ky, kw, kh, () => { rulesPage++; drawMenu(); }, 0xffd36a);
  else knob(c, 'CLOSE', ix + iw * 0.82, ky, kw, kh, () => { rulesPage = -1; drawMenu(); });
}

// ---------- the mode menu and the CONFIRM step ----------
const menuL = new PIXI.Container(); app.stage.addChild(menuL); menuL.visible = false;
let menuOpen = false, confirmFor = null, replayPanel = null;
const isBuy = k => !!modeOf(k).buy;
function totalBet() { const m = modeOf(MODE); return BETS[betI] * (m.buy ? 1 : m.cost); }
function knob(parent, str, cx, cy, w, h, fn, tint = 0xfbf5e6) {
  const c = new PIXI.Container(); c.position.set(cx, cy); parent.addChild(c);
  const pl = nine(T.bar_plate_a, 100, 95, 100, 95), s = h / T.bar_plate_a.height; pl.scale.set(s); pl.width = Math.max(w / s, 220); pl.height = T.bar_plate_a.height;
  pl.position.set(-w / 2, -h / 2); c.addChild(pl); textAt(c, str, h * 0.36, tint, 0, h * 0.18, w * 0.7);
  c.eventMode = 'static'; c.cursor = 'pointer'; c.hitArea = new PIXI.Rectangle(-w / 2, -h / 2, w, h);
  c.on('pointerdown', () => { c.scale.set(0.95); SND.unlock(); SND.play('ui_click', 0.6); }); c.on('pointerupoutside', () => c.scale.set(1));
  c.on('pointerup', () => { c.scale.set(1); fn(); }); return c;
}
function icons(parent, ic, cx, cy, h) {   // a little row of foods (or the bell) that says what the mode is about
  if (ic === '?') { textAt(parent, '?', h, 0xffd36a, cx, cy + h * 0.4); return; }
  const n = ic.length, step = h * (n > 3 ? 0.55 : 0.8), x0 = cx - step * (n - 1) / 2;
  [...ic].forEach((ch, i) => { const tex = ch === 'S' ? T.sear8 : T['sym_' + ch], sp = new PIXI.Sprite(tex); sp.anchor.set(0.5);
    const f = h / Math.max(tex.width, tex.height); sp.scale.set(f); sp.position.set(x0 + i * step, cy); parent.addChild(sp); });
}
// the menu board drops in on its hanger and swings to rest; page changes inside it settle with a small dip
let menuWas = false, menuSig = '', menuAnim = null;
function drawMenu() {
  drawMenu0();
  if (!menuOpen) { menuWas = false; menuAnim = null; return; }
  menuL.children.forEach(c => { c.baseY = c.y; });
  const sig = rulesPage + '|' + (confirmFor && confirmFor.k) + '|' + replayPanel;
  if (!menuWas) menuAnim = { t0: now(), open: true }; else if (sig !== menuSig) menuAnim = { t0: now(), open: false };
  menuWas = true; menuSig = sig; animMenu(now());
}
function animMenu(t) {
  if (!menuL.visible || !menuAnim) return;
  const dur = menuAnim.open ? 0.42 : 0.2, u = Math.min(1, Math.max(0, (t - menuAnim.t0) / dur));
  const off = menuAnim.open ? -L.H * 0.7 * (1 - E.back(u)) : L.H * 0.025 * Math.sin(u * Math.PI) * (1 - u);
  menuL.children.forEach((c, i) => { if (i === 0) c.alpha = menuAnim.open ? Math.min(1, u * 2.5) : 1; else c.y = c.baseY + off; });
  if (u >= 1) menuAnim = null;
}
function drawMenu0() {
  menuL.removeChildren().forEach(o => o.destroy({ children: true }));
  menuL.visible = menuOpen; if (!menuOpen) return;
  const W = L.W, H = L.H, port = L.portrait, k = Math.min(W / 1280, H / 720) * (port ? 1.5 : 1);
  const dim = new PIXI.Graphics().rect(0, 0, W, H).fill({ color: 0x140c08, alpha: 0.62 }); dim.eventMode = 'static'; menuL.addChild(dim);
  const bw = port ? W * 0.96 : Math.min(W * 0.94, H * 1.75), bh = port ? H * 0.9 : H * 0.94, bx = (W - bw) / 2, by = (H - bh) / 2;
  const board = nine(T.bar_plate_long, 110, 100, 110, 100), bs = Math.min(0.7, bh / T.bar_plate_long.height * 0.2, bw / T.bar_plate_long.width * 0.45);   // the iron frame stays a frame, not giant screws
  board.scale.set(bs); board.width = bw / bs; board.height = bh / bs; board.position.set(bx, by); menuL.addChild(board);
  const pad = 110 * bs, ih = bh - 2 * pad, iw = bw - 2 * pad, ix = bx + pad, iy = by + pad;
  const th = Math.max(port ? Math.min(ih * 0.05, iw * 0.085) : ih * 0.085, 12);
  if (rulesPage >= 0) { drawRules(menuL, ix, iy, iw, ih, th); return; }
  if (replayPanel) {   // Engine's Bet Replay panel: what was played, what it cost, what it paid
    const R0 = REPLAYB, mk = (R0.mode || qs.get('mode') || 'BASE'), base = BETS[0], cm = R0.costMultiplier || modeOf(mk).cost, pm = R0.payoutMultiplier;
    textAt(menuL, 'BET REPLAY', th * 1.2, 0xffd36a, ix + iw / 2, iy + th * 1.3, iw * 0.8);
    const rows = [['MODE', modeOf(mk).name + (mk.endsWith('_LV') ? ' (GENTLE)' : '')], ['BASE BET', money(base)], ['COST MULTIPLIER', cm + 'x'], ['TOTAL BET COST', money(base * cm)],
      ['PAYOUT MULTIPLIER', (+pm).toLocaleString('en-US', { maximumFractionDigits: 2 }) + 'x'], ['TOTAL WIN', money(base * pm)]];
    const rh = (ih - th * 6.8) / rows.length, cap = Math.min(rh * 0.5, th * 0.85);
    rows.forEach(([a, b], j) => { const y = iy + th * 2.4 + rh * (j + 0.75), st = port, c2 = st ? cap * 0.8 : cap;   // portrait: value under its label
      const ta = glyphText(a, c2, 0xcfc3a6), fa = Math.min(1, iw * (st ? 0.84 : 0.46) / ta.textW); ta.scale.set(fa); ta.position.set(ix + iw * 0.08, st ? y - c2 * 0.55 : y); menuL.addChild(ta);
      const tb = glyphText(b, c2, j === 5 ? 0xffd36a : 0xfbf5e6), f = Math.min(1, iw * (st ? 0.84 : 0.4) / tb.textW); tb.scale.set(f); tb.position.set(ix + iw * 0.92 - tb.textW * f, st ? y + c2 * 0.75 : y); menuL.addChild(tb); });
    textAt(menuL, SOCIAL ? 'THIS IS A REPLAY OF A PREVIOUS ROUND.' : 'THIS IS A REPLAY OF A PREVIOUS ROUND. NO BETS WILL BE PLACED.', Math.max(cap * 0.62, th * 0.55, 9), 0xcfc3a6, ix + iw / 2, iy + ih - th * 2.85, iw * 0.84);
    knob(menuL, replayPanel === 'start' ? 'START REPLAY' : 'PLAY AGAIN', ix + iw / 2, iy + ih - th * 1.2, Math.min(iw * 0.5, th * 9), Math.max(th * 1.9, 24),
      () => { menuOpen = false; replayPanel = null; drawMenu(); startRound(now()); }, 0xffd36a);
    return;
  }
  if (confirmFor) {   // CONFIRM: what it is, what it costs, BUY / BACK
    const m = confirmFor, cost = BETS[betI] * m.cost, cx = W / 2;
    textAt(menuL, m.name, th * 1.5, 0xffd36a, cx, iy + ih * 0.24, iw * 0.9);
    icons(menuL, m.ic, cx, iy + ih * 0.38, th * 1.4);
    textAt(menuL, m.d, th * 0.75, 0xfbf5e6, cx, iy + ih * 0.56, iw * 0.9);
    textAt(menuL, (m.buy ? 'COSTS ' : 'EACH SPIN COSTS ') + money(cost), th * 1.05, 0xfbf5e6, cx, iy + ih * 0.68, iw * 0.9);
    textAt(menuL, m.cost + 'x THE BET OF ' + money(BETS[betI]), th * 0.7, 0xcfc3a6, cx, iy + ih * 0.76, iw * 0.9);
    const kw = Math.min(iw * 0.36, th * 7), kh = Math.max(th * 2.1, 26);
    knob(menuL, 'CONFIRM', cx - kw * 0.6, iy + ih * 0.87, kw, kh, () => pick(m, true), 0xffd36a);
    knob(menuL, 'CANCEL', cx + kw * 0.6, iy + ih * 0.87, kw, kh, () => { confirmFor = null; drawMenu(); });
    return;
  }
  textAt(menuL, 'MODES', th * (port ? 0.95 : 1.2), 0xffd36a, port ? ix + iw * 0.26 : ix + iw / 2, iy + th * (port ? 2.72 : 1.15), port ? iw * 0.46 : iw * 0.4);   // portrait: left, under RULES (SOUND sits right)
  const gw = Math.min(iw * (port ? 0.44 : 0.3), th * 8), gh = Math.max(th * 1.5, 22);
  knob(menuL, GENTLE ? 'GENTLE: ON' : 'GENTLE: OFF', ix + iw - gw / 2, iy + th * 0.7, gw, gh, () => { GENTLE = !GENTLE; MODE = GENTLE ? (modeOf(MODE).lv || 'BASE_LV') : modeOf(MODE).k; buildBar(); drawMenu(); }, GENTLE ? 0xffd36a : 0xfbf5e6);
  const sw = Math.min(iw * (port ? 0.3 : 0.17), th * 5.5);
  knob(menuL, 'RULES', ix + sw / 2, iy + th * 0.7, sw, gh, () => { rulesPage = 0; drawMenu(); }, 0xffd36a);
  if (!port) knob(menuL, SND.on ? 'SOUND: ON' : 'SOUND: OFF', ix + sw * 1.62, iy + th * 0.7, sw * 1.1, gh, () => { SND.setOn(!SND.on); drawMenu(); });
  else knob(menuL, SND.on ? 'SOUND: ON' : 'SOUND: OFF', ix + iw - gw / 2, iy + th * 2.0, gw, gh * 0.9, () => { SND.setOn(!SND.on); drawMenu(); });
  const cols = port ? 2 : 5, rows = Math.ceil(MODES.length / cols), top = iy + th * (port ? 3.0 : 1.9), bot = iy + ih - Math.max(th * 2.2, 28);
  const cw = iw / cols, ch = (bot - top) / rows;
  MODES.forEach((m, i) => {
    const c = new PIXI.Container(), x = ix + (i % cols) * cw + cw / 2, y = top + Math.floor(i / cols) * ch + ch / 2; c.position.set(x, y); menuL.addChild(c);
    const w = cw * 0.94, h = ch * 0.92, on = modeOf(MODE) === m, off = GENTLE && !m.lv;
    const pl = nine(T.bar_plate_a, 100, 95, 100, 95), s = Math.min(1, h / T.bar_plate_a.height * 0.42);
    pl.scale.set(s); pl.width = w / s; pl.height = h / s; pl.position.set(-w / 2, -h / 2); pl.tint = on ? 0xffd9a0 : 0xffffff; c.addChild(pl);
    // top to bottom: name, foods, price, what it does (heights in caps: 1 + .25 + 1.4 + .3 + 1 + .25 + .6)
    const ip = 92 * s, inH = h - 2 * ip, showD = inH / 4.9 * 0.6 >= 7, cap = Math.min(inH / (showD ? 4.9 : 4.05), (w - 2 * ip) * 0.16);
    let yy = -h / 2 + ip + (inH - cap * (showD ? 4.8 : 3.95)) / 2;
    textAt(c, m.name, cap, on ? 0xffd36a : 0xfbf5e6, 0, yy + cap, w - 2 * ip); yy += cap * 1.25;
    icons(c, m.ic, 0, yy + cap * 0.7, cap * 1.4); yy += cap * 1.7;
    textAt(c, money(BETS[betI] * m.cost), cap, 0xffd36a, 0, yy + cap, w - 2 * ip); yy += cap * 1.25;
    if (showD) textAt(c, m.d, cap * 0.6, 0xcfc3a6, 0, yy + cap * 0.6, w - 2 * ip);
    if (off) c.alpha = 0.38;
    c.eventMode = off ? 'none' : 'static'; c.cursor = 'pointer'; c.hitArea = new PIXI.Rectangle(-w / 2, -h / 2, w, h);
    c.on('pointerdown', () => { c.scale.set(0.96); SND.unlock(); SND.play('ui_click', 0.6); }); c.on('pointerupoutside', () => c.scale.set(1));
    c.on('pointerup', () => { c.scale.set(1); pick(m, false); });
  });
  knob(menuL, 'BACK', ix + iw / 2, iy + ih - Math.max(th * 1.1, 14), Math.min(iw * (port ? 0.5 : 0.3), th * 7), Math.max(th * 1.9, 24), () => { menuOpen = false; drawMenu(); });
}
function pick(m, sure) {   // any mode over 2x asks first
  if (m.cost > 2 && !sure) { confirmFor = m; drawMenu(); return; }
  const key = GENTLE && m.lv ? m.lv : m.k;
  menuOpen = false; confirmFor = null; MODE = key; buildBar(); drawMenu();
  if (m.buy) startRound(now());
}

// ---------- draw ----------
let L_SHAKE = 0;
// ---------- the living yard: on the game clock, so captures are exact and no two moments look alike ----------
const LEAVES = [0, 1, 2, 3, 4].map(i => ({ sp: new PIXI.Sprite(), P: 6.5 + i * 1.7, ph: i * 2.9, x0: 0.56 + (i * 0.083) % 0.4, k: i }));
const SMOKEQ = [];   // { t0, col, row, k }: smoke rises only off food that has just matched (Dave, 13 Dec: not all the time)
const PUFFS = Array.from({ length: 24 }, () => ({ sp: new PIXI.Sprite() }));
for (const l of LEAVES) { l.sp.anchor.set(0.5); leafL.addChild(l.sp); }
for (const q of PUFFS) { q.sp.anchor.set(0.5, 0.8); smokeL.addChild(q.sp); }
const GR = { tin: Infinity, tout: Infinity, hits: [] }, FLY = [];
const FLYS = Array.from({ length: 16 }, () => { const s = new PIXI.Sprite(); s.anchor.set(0.5); flyL.addChild(s); return s; });
const GFL = Array.from({ length: 6 }, () => { const s = new PIXI.Sprite(); s.anchor.set(0.5, 0.9); gBack.addChild(s); return s; });
const GSM = Array.from({ length: 8 }, () => { const s = new PIXI.Sprite(); s.anchor.set(0.5, 0.8); gBack.addChild(s); return s; });
function drawGrill(t) {
  const on = !!GJ && t >= GR.tin && t < GR.tout + 0.7; grillC.visible = on; flyL.visible = on; flyF.visible = on; if (!on) return;
  const dogH = SG.H * L.ser.s, H = L.H, gy = Math.min(L.ser.y + 0.02 * dogH, L.bar.y + 0.012 * H), gs = (gy - (L.ser.y - 0.63 * dogH)) / (GJ.base.h - GJ.lidAt[1]);   // the bricks sit on the bar, never under it; the lid stops at his chest, so his face and the tongs stay clear
  const ui = Math.min(1, (t - GR.tin) / 0.42), uo = Math.max(0, (t - GR.tout) / 0.6);
  let y = gy - (1 - E.in(ui)) * (gy + 0.2 * H) + E.in(uo) * (H - L.ser.y + 1.2 * GJ.base.h * gs);   // drops in from above, sinks away
  const wl = t - GR.tin - 0.42, sq = wl > 0 && wl < 0.5 ? Math.exp(-wl * 8) * Math.cos(wl * 28) : 0;   // lands with a squash
  grillC.position.set(L.ser.x, y); grillC.scale.set(gs * 1.12 * (1 + 0.06 * sq), gs * (1 - 0.08 * sq));   // a touch broader than drawn: a proper back-yard barbecue, not a toy
  let j = 0, w2 = 0; for (const h of GR.hits) { const w = t - h; if (w > 0 && w < 0.6) { j += Math.exp(-w * 7) * Math.sin(w * 32); w2 = Math.max(w2, 1 - w / 0.6); } }
  gLid.scale.set(1, 1 + 0.07 * j); gLid.rotation = 0.025 * j;   // the lid jumps on its hinge every time food lands behind it
  const top = -GJ.base.h + GJ.lidAt[1], lw = GJ.lid.w;
  // flames lick up over the lid, smoke rolls off it, for each landing
  const recent = GR.hits.filter(h => t >= h && t < h + 1.4).slice(-8);
  GFL.forEach((s, i) => { const h = recent[recent.length - 1 - i]; const u = h === undefined ? 1 : (t - h) / 0.55; s.visible = u < 1; if (!s.visible) return;
    const n = Math.round(h * 100); s.texture = T['fx_f' + (1 + Math.floor(t * 12 + i) % 3)]; s.position.set(lw * 0.34 * Math.sin(n * 1.7), top + 140 - 170 * E.out(u));
    const k = 0.42 * lw * Math.sin(Math.PI * Math.min(1, u * 1.1)) / s.texture.width; s.scale.set(k * (n % 2 ? -1 : 1), k); s.alpha = 1 - E.in(u); });
  GSM.forEach((s, i) => { const h = recent[recent.length - 1 - (i >> 1)]; const u = h === undefined ? 1 : (t - h - (i % 2) * 0.12) / 1.3; s.visible = u > 0 && u < 1 && AMB.smoke.length > 0; if (!s.visible) return;
    const n = Math.round(h * 100) + i; s.texture = AMB.smoke[n % AMB.smoke.length]; s.position.set(lw * 0.3 * Math.sin(n * 2.3) + 40 * Math.sin(u * 4 + n) - lw * 0.7 * E.out(u), top + 60 - 240 * E.out(u));   // rolls off the lid and drifts away from his face
    const k = (0.9 + 1.2 * u) * lw / 3 / s.texture.width; s.scale.set(k * (n % 2 ? -1 : 1), k); s.alpha = 0.85 * (u < 0.15 ? u / 0.15 : 1) * (1 - E.in(u)); s.tint = 0xc9bfb4; });
  // the food in the air: off its square, up over the top of the lid, and down behind it
  const mx = L.ser.x, my = y + (-GJ.base.h + GJ.hinge[1] - 20) * gs, lidTop = y + top * gs;
  while (FLY.length && t > FLY[0].t1 + 1) FLY.shift();
  const live = FLY.filter(f => t >= f.t0 && t < f.t1).slice(-FLYS.length);
  FLYS.forEach((s, i) => { const f = live[i]; s.visible = !!f; if (!f) return;
    const u = (t - f.t0) / (f.t1 - f.t0), [x0, y0] = cellXY(f.col, f.row), x1 = mx + lw * gs * 0.28 * Math.sin(f.k * 2.1), y1 = my;
    const apex = lidTop - 0.06 * H, cx = (x0 + x1) / 2, cy = Math.min(Math.min(y0, lidTop) - 0.18 * H, 2 * apex - (y0 + y1) / 2), a = E.lin(u), b = 1 - a;   // halfway along it is always well above the lid
    const want = u < 0.5 ? flyF : flyL; if (s.parent !== want) want.addChild(s);   // rising: in front; over the top: drops in behind the lid
    s.texture = T['sym_' + f.L]; const sc = L.grid.cell * 0.95 / Math.max(s.texture.width, s.texture.height) * (1.08 - 0.3 * u);
    s.position.set(b * b * x0 + 2 * a * b * cx + a * a * x1, b * b * y0 + 2 * a * b * cy + a * a * y1); s.scale.set(sc); s.rotation = (f.k % 2 ? 1 : -1) * u * Math.PI * 2.2; });
}
function ambient(t) {
  const ss = scene.scale.x, sx0 = scene.position.x, sy0 = scene.position.y, st = scene.texture;
  for (const l of LEAVES) {
    const tex = AMB.leaf.length ? AMB.leaf[(l.k + Math.floor((t + l.ph) / l.P)) % AMB.leaf.length] : null; l.sp.visible = !!tex; if (!tex) continue;
    const u = ((t + l.ph) % l.P) / l.P, n = Math.floor((t + l.ph) / l.P);
    const x0 = st.width * (l.x0 + 0.06 * Math.sin(n * 2.1)), y0 = st.height * 0.16, fall = st.height * 0.48;
    const x = x0 - st.width * 0.09 * u + st.width * 0.035 * Math.sin(u * Math.PI * 3 + l.k), y = y0 + fall * u;   // flutters side to side as it drifts down
    l.sp.texture = tex; l.sp.position.set(sx0 + x * ss, sy0 + y * ss);
    const flip = Math.cos(u * Math.PI * 5 + l.k);
    l.sp.scale.set(ss * 0.46 * (0.3 + 0.7 * Math.abs(flip)) * (flip < 0 ? -1 : 1), ss * 0.46);   // tree-leaf size (Dave, 13 Dec) l.sp.rotation = 0.6 * Math.sin(u * Math.PI * 4 + l.k);
    l.sp.alpha = u < 0.08 ? u / 0.08 : u > 0.85 ? (1 - u) / 0.15 : 1; l.sp.tint = scene.tint;
  }
  const g = L.grid, LIFE = 1.5;
  while (SMOKEQ.length && t > SMOKEQ[0].t0 + LIFE + 1) SMOKEQ.shift();
  const live = SMOKEQ.filter(q => t >= q.t0 && t < q.t0 + LIFE).slice(-PUFFS.length);
  PUFFS.forEach((q, i) => {
    const m = live[i], tex = m && AMB.smoke.length ? AMB.smoke[m.k % AMB.smoke.length] : null; q.sp.visible = !!tex; if (!tex) return;
    const u = (t - m.t0) / LIFE, [x, y] = cellXY(m.col, m.row);
    q.sp.texture = tex; q.sp.position.set(x + g.cw * 0.35 * Math.sin(u * 3 + m.k), y - g.ch * 1.4 * E.out(u));
    const sc = g.cell * (0.55 + 0.9 * u) / tex.width; q.sp.scale.set(sc * (m.k % 2 ? -1 : 1), sc); q.sp.rotation = 0.15 * Math.sin(u * 2 + m.k);
    q.sp.alpha = 0.9 * (u < 0.12 ? u / 0.12 : 1) * (1 - E.in(u)); q.sp.tint = 0xc9bfb4;   // a touch grey, to read on the pale squares
  });
}
async function render(t) {
  while (REACT.length && REACT[0].t <= t) { const r = REACT.shift(); r.fn(r.t); }
  step(t);
  while (SFXQ.length) { const q = SFXQ.shift(); SFXLOG.push([+q.t.toFixed(3), q.name, q.vol, q.rate]); if (!CAPTURE) setTimeout(() => q.name[0] === '~' ? SND.music(q.name.slice(1)) : SND.play(q.name, q.vol, q.rate), Math.max(0, (q.t - t) * 1000)); }
  drawScene(t); drawFire(t);
  await S.update(t);
  ambient(t); drawGrill(t);
  // marks
  while (MARKQ.length && MARKQ[0].t <= t) { const m = MARKQ.shift(); if (markShown[m.cell] !== m.level) { if (m.level > 1 && m.level > (markShown[m.cell] || 0)) { flame(m.cell, m.t, 0.45, 0.6); sparks(m.cell % 7, Math.floor(m.cell / 7) - 0.2, m.t, 1, 0.5); } markShown[m.cell] = m.level; markAt[m.cell] = m.t; } markLevel[m.cell] = -1; }
  for (const c of CELLS) {
    if (markLevel[c] !== markShown[c]) { drawTag(c, markShown[c]); markLevel[c] = markShown[c]; }
    const u = Math.min(1, (t - markAt[c]) / 0.45), sc = 1 + 0.6 * (1 - u) * (1 - u) * Math.cos(u * Math.PI * 1.5);
    tags[c].scale.set(sc); tags[c].rotation = 0.18 * Math.sin(u * Math.PI * 3) * (1 - u);
  }
  // hot squares
  const hv = new Array(49).fill(0);
  for (let i = HOTQ.length - 1; i >= 0; i--) { const h = HOTQ[i]; if (t > h.t1 + 0.5) { HOTQ.splice(i, 1); continue; } if (t < h.t0) continue;
    const u = (t - h.t0) / (h.t1 - h.t0), a = u < 0.15 ? u / 0.15 : u > 1 ? Math.max(0, 1 - (u - 1) * 4) : 1; hv[h.cell] = Math.max(hv[h.cell], a * h.peak); }
  for (const c of CELLS) { hot[c].visible = hv[c] > 0.01; hot[c].alpha = hv[c] * (0.85 + 0.15 * Math.sin(t * 13 + c)); }
  // foods
  for (let i = insts.length - 1; i >= 0; i--) {
    const o = insts[i];
    if (t > o.dieAt + 0.05) { o.sp.destroy(); insts.splice(i, 1); continue; }
    const v = sample(o, t), [x, y] = cellXY(v.x, v.y), tex = o.sp.texture, f = L.grid.cell * 0.95 / Math.max(tex.width, tex.height);
    const lift = o.win.some(([a, b]) => t >= a && t <= b) ? 0.12 * Math.abs(Math.sin((t - o.win[0][0]) * 11)) : 0;   // winners bounce on the bars
    const hp = o.dieAt === Infinity && t > o.k[o.k.length - 1].t + 0.25 && !lift ? sizzle(Math.round(v.y) * 7 + Math.round(v.x), t) : null;
    const cell0 = Math.round(v.y) * 7 + Math.round(v.x), rt = RATTLE.find(r => r.cell === cell0 && t >= r.t0 && t <= r.t1);
    if (rt && o.dieAt === Infinity) { const w = (t - rt.t0) / (rt.t1 - rt.t0), amp = 0.05 + 0.17 * w;
      o.sp.position.set(x, y - Math.abs(Math.sin((t - rt.t0) * 22)) * L.grid.cell * 0.05 * w); o.sp.scale.set(f * v.s * (1 + 0.1 * w), f * v.s * (1 + 0.1 * w)); o.sp.rotation = amp * Math.sin((t - rt.t0) * (30 + 20 * w)); o.sp.alpha = v.a; continue; }
    let ls = 0; for (let j = o.k.length - 1; j > 0; j--) { const kk = o.k[j]; if (kk.e === 'land' && t >= kk.t && t < kk.t + 0.34) { const w = (t - kk.t) / 0.34; ls = Math.sin(w * Math.PI * 2) * Math.exp(-w * 2.6) * (1 - w); break; } }   // squash, then a rebound stretch, settling
    if (ls !== 0) { o.sp.position.set(x, y + ls * L.grid.cell * 0.07); o.sp.scale.set(f * v.s * v.sx * (1 + 0.24 * ls), f * v.s * (1 - 0.3 * ls)); o.sp.rotation = 0; }   // lands with a squash and a rebound
    else if (hp) { o.sp.position.set(x, y - hp.up * L.grid.cell); o.sp.scale.set(f * v.s * v.sx * hp.sx, f * v.s * hp.sy); o.sp.rotation = hp.rot; }
    else { o.sp.position.set(x, y); o.sp.scale.set(f * v.s * v.sx * (1 + lift), f * v.s * (1 + lift)); o.sp.rotation = 0; }
    o.sp.alpha = v.a;
    o.sp.tint = o.dim && o.dim.some(([a, b]) => t >= a + 0.1 && t <= b) ? 0xbab2a6 : 0xffffff;
  }
  // the SPIN knob is never still: at rest it breathes with a slow ember glow; while a round plays its arrow keeps turning
  if (KN.spin && !KN.spin.down) { const k = KN.spin.sp;
    if (round) { k.rotation = -(t - (round.at || t)) * 2.2; k.scale.set(k.base); k.tint = 0xffffff; }
    else { const b = 0.5 + 0.5 * Math.sin(t * 2.4); k.rotation = 0.035 * Math.sin(t * 1.2); k.scale.set(k.base * (1 + 0.025 * b));
      k.tint = PIXI.Color.shared.setValue([1, 0.93 + 0.07 * (1 - b), 0.86 + 0.14 * (1 - b)]).toNumber(); } }
  animMenu(t);
  // win plate count-up
  const wu = Math.min(1, Math.max(0, (t - winT0) / winDur)); winShown = winFrom + (winTo - winFrom) * E.out(wu);
  setPlate('win', money(winShown), INK.win);
  if (PL.win) { let k = 0; for (const [a, d] of PLATEPOP) if (t >= a && t <= a + d) k = Math.max(k, 0.06 + 0.05 * Math.sin((t - a) * 9)); const P = PL.win, vc = P.vc;
    vc.pivot.set(P.right - P.room / 2, P.p.y); vc.position.set(P.right - P.room / 2, P.p.y); vc.scale.set(1 + k); } setPlate('balance', money(balance + (round ? 0 : 0))); setPlate('bet', money(totalBet()));
  if (round && round.bonus) setPlate('bet', 'SPINS ' + round.spinsLeft, INK.mode);
  // pop-ups and banners
  fxL.removeChildren().forEach(o => o.destroy({ children: true }));
  for (let i = POPS.length - 1; i >= 0; i--) {
    const p = POPS[i]; if (t > p.t0 + p.dur) { POPS.splice(i, 1); continue; } if (t < p.t0) continue;
    const u = (t - p.t0) / p.dur, a = p.flick ? 1 : u < 0.12 ? u / 0.12 : u > 0.75 ? (1 - u) / 0.25 : 1;
    if (p.kind === 'pay') {
      const [x, y] = cellXY(p.col, p.row); let h = L.grid.cell * p.h * (u < 0.15 ? 0.6 + 0.4 * E.back(u / 0.15) : u > 0.93 ? Math.max(0.01, 1 - E.in((u - 0.93) / 0.07)) : 1);
      const W0 = PL.win, fu = u > 0.62 ? E.in((u - 0.62) / 0.38) : 0, pul = 1 + 0.07 * Math.sin((t - p.t0) * 16) * (1 - fu);   // pulses, then flies to WIN
      let xx = x, yy = y - Math.min(u, 0.62) * L.grid.cell * 0.8 + h * 0.4;
      if (W0 && fu > 0) { const tx2 = W0.right - W0.room / 2, ty2 = W0.p.y; xx = x + (tx2 - x) * fu; yy = yy + (ty2 - yy) * fu - Math.sin(fu * Math.PI) * L.grid.cell * 1.2; }
      h *= pul * (1 - 0.55 * fu); const o = Math.max(1.2, h * 0.07);
      for (const [dx, dy] of [[-o, 0], [o, 0], [0, -o], [0, o], [-o, -o], [o, o], [o, -o], [-o, o], [o * 1.4, o * 1.8]]) {   // ink outline + drop
        const sh = glyphText(p.str, h, 0x1e120a); sh.position.set(xx - sh.textW / 2 + dx, yy + dy); fxL.addChild(sh); }
      const tt = glyphText(p.str, h, p.colr); tt.position.set(xx - tt.textW / 2, yy); fxL.addChild(tt);
    } else {
      const g = L.grid, big = p.lines.some(l => l[1] >= 0.75), cx = g.x + g.cw * 3.5, cy = g.y + g.ch * 3.5, W0 = g.cw * (big ? 7.3 : 6.4);
      const hs = p.lines.map(l => l[1] * g.cell * (big ? 1.2 : 1)), Htot = hs.reduce((a, b) => a + b * 1.35, 0) + g.cell * 0.5;
      const el = t - p.t0, rem = p.t0 + p.dur - t, IN = 0.26, OUT = 0.24;
      let dy = 0, sx = 1, sy = 1, rot = 0;
      if (!p.flick && el < IN) { const v = el / IN; if (v < 0.6) dy = -(L.H * 0.7) * (1 - E.in(v / 0.6)); else { const w = (v - 0.6) / 0.4, k = Math.sin(w * Math.PI) * (1 - w); sx = 1 + 0.12 * k; sy = 1 - 0.14 * k; } }
      else if (!p.flick && rem < OUT) { const v = 1 - rem / OUT; if (v < 0.3) { sy = 1 + 0.06 * Math.sin(v / 0.3 * Math.PI); } else { const w = (v - 0.3) / 0.7; dy = -L.H * 0.8 * E.in(w); rot = -0.12 * E.in(w); } }   // hauled back up on its chains, never over the bar
      else if (!p.flick) { const e2 = el - IN; rot = 0.025 * Math.sin(e2 * 7) * Math.exp(-e2 * 2.2) + 0.012 * Math.sin(e2 * 2.6); dy = L.grid.cell * 0.05 * Math.sin(e2 * 3.1); sx = sy = 1 + 0.012 * Math.sin(e2 * 5.2);   // keeps swaying on its chains
        if (Math.floor(e2 / 0.35) !== (p.spk || 0)) { p.spk = Math.floor(e2 / 0.35); sparks(1 + (p.spk * 2.3) % 5, 4.6, t, 1, 0.6); } }
      const c = new PIXI.Container(); c.position.set(cx, cy + dy); c.scale.set(sx, sy); c.rotation = rot; fxL.addChild(c);
      if (!p.flick && el >= IN * 0.6 && !p.dust) { p.dust = 1; sfx(t, 'food_land2', 0.6); if (t - shakeAt > 0.6) { shakeAt = t; shakeAmp = 0.004; } for (let k = 0; k < 6; k++) sparks(0.6 + k, 3.5 + (k % 2) * 0.4, t, 1, 0.7); }
      const pl = nine(T.bar_plate_long, 110, 100, 110, 100), ps = Math.min(1, Htot / T.bar_plate_long.height);
      pl.scale.set(Htot / T.bar_plate_long.height); pl.width = W0 / pl.scale.x; pl.height = T.bar_plate_long.height; pl.position.set(-W0 / 2, -Htot / 2); c.addChild(pl);
      let y = -Htot / 2 + g.cell * 0.25;
      p.lines.forEach(([str, hh, col], j) => { y += hs[j] * 1.2; const big1 = j === p.lines.length - 1 && p.lines.length > 1 ? 1 + 0.05 * Math.sin((t - p.t0) * 7) : 1; textAt(c, typeof str === 'function' ? str(t - p.t0) : str, hs[j] * big1, col, 0, y, W0 * 0.86); y += hs[j] * 0.15; });
    }
  }
  // shake
  const su = t - shakeAt, sa = su >= 0 && su < 0.6 ? shakeAmp * Math.min(L.W, L.H) * Math.exp(-su * 7) * Math.sin(su * 55) : 0;
  world.position.set(sa, sa * 0.5);
  if (CAPTURE) app.render();
}

// ---------- clock ----------
let T0 = performance.now() / 1000;
const now = () => CAPTURE ? capT : performance.now() / 1000 - T0;
let capT = 0;
build(); window.addEventListener('resize', () => { if (app.resize) app.resize(); build(); drawMenu(); });   // Pixi's own resize is queued to the next frame: size the screen first, or the layout is built for the old size
if (REPLAYB) { MODE = REPLAYB.mode || qs.get('mode') || 'BASE'; replayPanel = 'start'; menuOpen = true; drawMenu(); }
if (qs.has('rules')) cue(0.3, () => { menuOpen = true; rulesPage = +qs.get('rules') || 0; drawMenu(); });
else if (qs.has('flow')) {   // for the videos: open the menu, CONFIRM the mode, buy it
  const m = MODES.find(x => x.k === qs.get('flow'));
  cue(0.6, () => { menuOpen = true; confirmFor = null; drawMenu(); sfx(0.6, 'ui_click', 0.6); });
  cue(2.6, () => { confirmFor = m; drawMenu(); sfx(2.6, 'ui_click', 0.6); });
  cue(4.6, tt => { sfx(tt, 'ui_click', 0.6); pick(m, true); });
} else if (qs.has('menu')) cue(0.3, () => { menuOpen = true; confirmFor = qs.get('menu') === '1' ? null : MODES.find(m => m.k === qs.get('menu')); drawMenu(); });
else if (AUTH && AUTH.round && AUTH.round.active && !REPLAYB) {   // back after leaving mid-round: show that round to the end, then close it
  RESUME = AUTH.round;
  cue(0.4, tt => { if (!RESUME) return; banner(tt, 1e6, [['YOUR LAST ROUND IS WAITING', 0.4, 0xfff4dc], ['PRESS SPIN TO FINISH IT', 0.28, 0xffd36a]]); POPS[POPS.length - 1].resume = true; });
} else if (DEMO.length) cue(1.2, tt => startRound(tt));
window.__DUR = +(qs.get('dur') || 40);
window.__log = S.log;
window.__bar = () => Object.fromEntries(Object.entries(PL).map(([k, P]) => [k, P.shown]));
window.__ui = { menu: () => { menuOpen = true; confirmFor = null; rulesPage = -1; drawMenu(); }, rules: n => { menuOpen = true; rulesPage = n; drawMenu(); }, nRules: RULES.length,
  confirm: k => { menuOpen = true; rulesPage = -1; confirmFor = MODES.find(m => m.k === k); drawMenu(); }, modes: MODES.map(m => m.k),
  replay: () => { if (!REPLAYB) REPLAYB = { mode: 'BASE', costMultiplier: 1, payoutMultiplier: 0, state: [] }; replayPanel = 'start'; menuOpen = true; drawMenu(); }, close: () => { menuOpen = false; confirmFor = null; rulesPage = -1; replayPanel = null; drawMenu(); } };
window.__closeMenu = () => { menuOpen = false; confirmFor = null; drawMenu(); };
window.__state = () => ({ menu: !!menuOpen, balance: +balance.toFixed(2), bet: BETS[betI], busy: !!round, turbo: TURBO, auto: autoLeft, knobs: Object.fromEntries(Object.entries(KN).map(([k, v]) => [k, [Math.round(v.n.x), Math.round(v.n.y)]])), mode: typeof MODE === "string" ? MODE : "BASE" });
if (CAPTURE) { window.__render = async t => { capT = t; await render(t); }; window.__ready = true; }
else { let busy = false; app.ticker.add(() => { if (!busy) { busy = true; render(now()).finally(() => busy = false); } }); }
