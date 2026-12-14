// BAD FORTUNE, Stage 4: the playable base game on the real books (math/library/ship/BASE.json, local testing; the RGS in play).
// Every round is turned into a timeline of beats at absolute times on one game clock; render(t) draws the screen from the clock and the
// timeline only, so live play and recorded video show the same thing. Her moves are her approved HeyGen clips (tools/s4/bake_clips.py),
// chosen by the timeline and kept in step with the clock. Words and numbers are set in code in the game's own two faces (no system font).
import * as PIXI from './pixi.min.mjs';
import { layout, BOOTH, CAB, SIGNS } from './layout.mjs';
import { Sound } from './sound.js';
import { Menus } from './menus.js';
import { API, NET, REPLAY, dev, rgs, login, replay, words, asBook, amountParam, modeParam, setCurrency, money, soc, setSocial, isSocial, loading } from './net.js';

const qs = { get: dev, has: k => dev(k) !== null };   // our own test settings: never read on Engine's server
const CAPTURE = qs.has('capture'), SEED = +(qs.get('seed') || 0);
// ---------- Engine: who is playing (or which round is being replayed). net.js has the calls ----------
let AUTH = null, REP = null, dropped = null;
try { if (REPLAY) REP = await replay(); else if (NET) AUTH = await login(); } catch (e) { dropped = words(e); loading.say(dropped[0] + '. ' + (REPLAY ? 'This replay could not be loaded.' : 'Reload the game to try again.')); throw e; }
const JUR = (AUTH && AUTH.config && AUTH.config.jurisdiction) || {}; setSocial(JUR.socialCasino); if (AUTH) setCurrency(AUTH.balance.currency);

// ---------- loading ----------
// two typefaces: the logo's own lettering (tools/s4/bake_font.py) for titles, win names and amounts; Rokkitt for everything else
const ff = new FontFace('Bad Fortune', 'url(./BadFortune.ttf)'); await ff.load(); document.fonts.add(ff);
const fr = new FontFace('Rokkitt', 'url(./Rokkitt-ExtraBold.ttf)'); await fr.load(); document.fonts.add(fr);   // the bet bar's one face
const ART = await (await fetch('./assets/art.json')).json();
// Dave's picks, 14 Dec 14:22: the teal enamel bar and logo 1
const ratio = n => ART[n].w / ART[n].h; Object.assign(SIGNS, { logo: ratio('logo'), plate: ratio('plate_25'), plateS: ratio('plate_25_s') });
const LINES = (await (await fetch('./books/lines.json')).json()).lines;
const RULES = await (await fetch('./books/rules.json')).json();
const BOOKS = {};   // local books, one file per mode, fetched when the mode is first played (the RGS deals the rounds in play)
async function loadBooks(m) { return BOOKS[m] ||= await (await fetch(`./books/${m}.json`)).json(); }
if (!NET) await loadBooks('BASE');
const app = new PIXI.Application();
await app.init({ resizeTo: window, background: 0x120a14, antialias: true, resolution: Math.min(2, window.devicePixelRatio || 1), autoDensity: true, preference: 'webgl', autoStart: false });
document.getElementById('stage').appendChild(app.canvas);
const T = {};
// a dropped file is asked for again (up to 4 more times) instead of stopping the game
async function loadImg(u) { const r = await fetch(u); if (!r.ok) throw new Error(u + ' ' + r.status); return createImageBitmap(await r.blob(), { premultiplyAlpha: 'premultiply' }); }
// three load tiers (art.json `tier`): 1 the first screen, 2 the rest of the base game, 3 the bonus. 2 and 3 stream in behind the first screen;
// a sprite whose picture is still on its way is filled in when it lands.
const WAITING = {};
// a few files at a time: run f over the list with n workers
const few = (list, n, f) => { const q = [...list]; return Promise.all(Array.from({ length: n }, async () => { while (q.length) await f(q.shift()); })); };
const loadTier = n => few(Object.entries(ART).filter(([k, v]) => v.file && v.tier === n), 4, async ([k, v]) => {
  for (let i = 0; ; i++) try { T[k] = PIXI.Texture.from(await loadImg('./assets/' + v.file)); break; } catch (e) { if (i >= 7) throw e; await new Promise(r => setTimeout(r, 300 * (i + 1))); }
  for (const s of WAITING[k] || []) s.texture = T[k]; });

// ---------- her clips ----------
const VID = {};
const loadClip = n => new Promise(ok => {
  const v = document.createElement('video'); v.src = `./clips/${n}.mp4`; v.muted = true; v.playsInline = true; v.preload = 'auto';
  v.setAttribute('playsinline', ''); v.setAttribute('muted', '');
  v.addEventListener('loadeddata', () => { const src = new PIXI.VideoSource({ resource: v, autoPlay: false, autoLoad: true, loop: false, muted: true, playsinline: true });
    VID[n] = { v, tex: new PIXI.Texture({ source: src }), dur: v.duration }; ok(); }, { once: true });
  v.addEventListener('error', () => ok(), { once: true }); v.load(); setTimeout(ok, 9000);   // a stalled clip is asked for again (loadClips), it never holds the game
});
const loadClips = names => few(names, 2, async n => { for (let i = 0; i < 6 && !VID[n]; i++) { if (i) await new Promise(r => setTimeout(r, 300 * i)); await loadClip(n); } if (!VID[n] && n !== 'idleA') VID[n] = VID.idleA; });   // a dropped clip is asked for again; failing that she idles
{ const n = Object.values(ART).filter(v => v.tier === 1).length; let k = 0; const go = setInterval(() => { k = Object.values(ART).filter(v => v.tier === 1 && v.file && T[Object.keys(ART).find(q => ART[q] === v)]).length; loading.step(k / n); }, 120); await Promise.all([loadTier(1), loadClips(['idleA'])]); clearInterval(go); }
let baseIn = false, bonusIn = false;
const baseReady = (async () => { await Promise.all([loadTier(2), loadClips(['qf_bolt', 'qf_piano', 'qf_cat', 'turbotick', 'hb_in', 'hb_hold', 'hb_hit', 'hb_miss', 'flinch', 'leanin', 'headshake'])]); baseIn = true; loadClips(['room']); })();   // the room starts moving last: it never holds up a spin
const bonusReady = (async () => { await baseReady; await Promise.all([loadTier(3), loadClips(['rundown', 'qf_mirror', 'qf_ladder', 'room_storm'])]); bonusIn = true; })();

// ---------- helpers ----------
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const seg = (t, a, b) => clamp((t - a) / (b - a));
const hash = n => { const x = Math.sin(n * 127.1 + 3.7) * 43758.5453; return x - Math.floor(x); };
const pop = u => u < 0 ? 0 : u < 0.05 ? 1.35 : u < 0.1 ? 0.9 : u < 0.15 ? 1.05 : 1;   // stepped pop: overshoot, settle (no smooth tween)
const INK = 0x281610, CREAMC = 0xf6e8c4, RED = 0xb2261e;
function txt(parent, size, fill, opts = {}) {
  const style = { fontFamily: opts.font || ['Bad Fortune', 'Rokkitt'], fontSize: size, fill, align: 'center', ...(opts.stroke ? { stroke: { color: opts.stroke, width: opts.sw || size * 0.12, join: 'round' } } : {}) };
  style.padding = Math.ceil(size * 0.3);   // without it the canvas slices the tops off the capitals
  const t = new PIXI.Text({ text: '', style, resolution: 2 }); t.anchor.set(0.5); parent.addChild(t); t.maxW = 1e9; return t;
}
const SEEN = new Set(); window.__texts = () => [...SEEN];   // every word the game has set, for the wording scan
function setTxt(t, s, size, maxW) { s = soc(s); if (SEEN.size < 4000) SEEN.add(s); if (t.text !== s) t.text = s; t.style.fontSize = size; t.style.padding = Math.ceil(size * 0.3); t.scale.set(1); const w = t.width; if (maxW && w > maxW) t.scale.set(maxW / w); }
function spr(name, parent, ax = 0.5, ay = 0.5) { const s = new PIXI.Sprite(T[name]); if (!T[name]) (WAITING[name] ||= []).push(s); s.anchor.set(ax, ay); parent.addChild(s); return s; }
function size(s, w, h) { s.width = w; s.height = h ?? w * s.texture.height / s.texture.width; return s; }
function fitIn(s, w, h, k = 1) { const r = Math.min(w / s.texture.width, h / s.texture.height) * k; s.scale.set(r); return r; }
let rngS = SEED || (Date.now() & 0xffffff);
const rnd = () => { rngS = (rngS * 1664525 + 1013904223) >>> 0; return rngS / 4294967296; };

// ---------- scene graph ----------
const root = new PIXI.Container(); app.stage.addChild(root);
{ const plain = T.s_X; for (const [k, w] of [['s_X', '13'], ['s_VII', 'VII']]) { const g = new PIXI.Container(), b = new PIXI.Sprite(plain), n = txt(g, 46, INK); g.addChildAt(b, 0); setTxt(n, w, 46, 92); n.position.set(b.width * 0.5, b.height * 0.533);
  T[k] = app.renderer.generateTexture({ target: g, frame: new PIXI.Rectangle(0, 0, b.width, b.height), resolution: 1 }); } }
const world = new PIXI.Container(); root.addChild(world);
const scene = spr('scene', world, 0, 0), sceneS = spr('scene_storm', world, 0, 0); sceneS.visible = false;
// the living room: a looping clip of the same painting laid exactly over the still, which shows until the clip is in
const rooms = [['room', scene], ['room_storm', sceneS]].map(([n, over]) => { const s = new PIXI.Sprite(); s.visible = false; over.addChild(s); return { n, over, s, on: false }; });
function drawRooms(t) { for (const o of rooms) { const V = VID[o.n], on = !!V && V !== VID.idleA && o.over.visible && !(o.over === scene && sceneS.visible);   // never two rooms at once
  if (on && !o.s.visible) { o.s.texture = V.tex; o.s.visible = true; o.s.width = o.over.texture.width; o.s.height = o.over.texture.height; V.v.loop = true; }
  if (on && CAPTURE) { V.v.currentTime = Math.min(t % V.dur, V.dur - 0.01); seeks.push(V); } else if (on !== o.on && V) { if (on) V.v.play().catch(() => {}); else V.v.pause(); } o.on = on; } }
// her booth: clip in the window, the painted frame on top (two bulb states, a 0.25 s chase); portrait shows the window only
const booth = new PIXI.Container(); world.addChild(booth);
const herS = new PIXI.Sprite(VID.idleA.tex); booth.addChild(herS);
const ballS = [1, 2, 3, 4].map(n => { const o = spr('ball_' + n, booth, 0, 0); o.visible = false; return o; });
const boothA = spr('booth_a', booth, 0, 0), boothB = spr('booth_b', booth, 0, 0), boothO = spr('booth_off', booth, 0, 0);
const boothMask = new PIXI.Graphics(); booth.addChild(boothMask);
// reel cabinet
const cab = new PIXI.Container(); world.addChild(cab);
const reelBack = spr('reelback', cab, 0, 0);
const reelL = new PIXI.Container(); cab.addChild(reelL);
const reelMask = new PIXI.Graphics(); cab.addChild(reelMask); reelL.mask = reelMask;
const dimG = new PIXI.Graphics(); cab.addChild(dimG);
const fxL = new PIXI.Container(); cab.addChild(fxL);          // inside the window (masked): cat, piano wreck, bolts
const fxMask = new PIXI.Graphics(); cab.addChild(fxMask); fxL.mask = fxMask;
const cabA = spr('cab_a', cab, 0, 0), cabB = spr('cab_b', cab, 0, 0), cabO = spr('cab_off', cab, 0, 0);
const teaseL = new PIXI.Container(); cab.addChild(teaseL); const tzA = spr('tz_0_reel', teaseL), tzB = spr('tz_1_reel', teaseL);
const overL = new PIXI.Container(); cab.addChild(overL);      // over the frame: flying cards, the falling piano, badges, win figures
const title = spr('logo', world, 0, 0), prize = spr('plate_25', world, 0, 0);
let dip = false;   // lights dip on a lightning strike
// the bonus column: two hung boards; and the meter along the cabinet's top, one card slot per free spin
const signs = ['SPINS LEFT', 'TOTAL'].map(n => { const c = new PIXI.Container(); world.addChild(c); spr('m_sign', c, 0, 0); const a = txt(c, 30, 0x5c3418), v = txt(c, 60, INK); c.visible = false; return { c, n, a, v }; });
const meterL = new PIXI.Container(); world.addChild(meterL); const railS = spr('m_rail', meterL, 0.5, 0);
const slots = Array.from({ length: 13 }, () => { const c = new PIXI.Container(); meterL.addChild(c); const b = spr('m_slot', c, 0.5, 1), f = spr('card_bolt', c); return { c, b, f }; });
// Pot Luck and The Last Card: one big card dealt over the reels
const bigCard = new PIXI.Container(); world.addChild(bigCard); const bcB = spr('s_F', bigCard), bcF = spr('card_blank', bigCard), bcS = spr('s_X', bigCard), bcR = spr('ban_1', bigCard), bcT = txt(bigCard, 60, RED), bcN = txt(bigCard, 30, INK);
// bet bar
const bar = new PIXI.Container(); root.addChild(bar);
const barShade = new PIXI.Graphics(); world.addChildAt(barShade, world.getChildIndex(booth)); const panel = spr('bar_land', bar, 0, 0);   // a hard two-step shadow on the room only: the machines stand on the bar, so it never crosses their feet
const CTRL = {}, LABEL = { balance: 'BALANCE', bet: 'BET', win: 'WIN', menu: 'MENU', bonus: 'BONUS', turbo: 'TURBO', auto: 'AUTO' };
let quietTill = 0;   // a finger that has just closed the opening pictures or a menu does not also press what was under it
function makeControl(id) {
  const g = new PIXI.Container(); bar.addChild(g); const o = { g, id };
  if (id === 'balance' || id === 'bet' || id === 'win') {   // figures sit in the panel's painted windows; WIN has its own window beside the reels
    if (id === 'win') { o.plate = new PIXI.NineSliceSprite({ texture: T.c_readout, leftWidth: 50, rightWidth: 50, topHeight: 50, bottomHeight: 50 }); g.addChild(o.plate); }
    o.val = txt(g, 30, 0xfff3d2, { font: 'Rokkitt' }); }
  else { o.btn = spr('bt_' + id, g); o.btn.eventMode = 'static'; o.btn.cursor = 'pointer';
    o.btn.on('pointerdown', () => { o.down = clock; }); o.btn.on('pointertap', () => { if (performance.now() > quietTill) press(id); }); }
  // every title is a small framed nameplate in the logo's lettering, the same frame as the WIN window (Dave, 14 Dec); WIN's own sits inside its window
  if (LABEL[id] && id !== 'win') { o.tag = new PIXI.NineSliceSprite({ texture: T.c_readout, leftWidth: 50, rightWidth: 50, topHeight: 50, bottomHeight: 50 }); g.addChild(o.tag); }
  o.lab = txt(g, 20, 0xffd98a); return o;
}
for (const id of ['balance', 'bet', 'win', 'menu', 'bonus', 'minus', 'plus', 'turbo', 'spin', 'auto']) CTRL[id] = makeControl(id);

// ---------- reel symbols: one pool of sprites per cell plus spinning strips ----------
const SYMTEX = l => 's_' + l, BLURTEX = l => 'b_' + l;
const cells = [];
for (let i = 0; i < 20; i++) { const c = new PIXI.Container(); reelL.addChild(c); const s = spr('s_G', c); const w = spr('wd_0', c); const lab = txt(c, 40, CREAMC, { stroke: INK, sw: 7 });
  const s13 = txt(c, 40, INK); cells.push({ c, s, w, lab, s13 }); }
const strips = [0, 1, 2, 3, 4].map(() => Array.from({ length: 7 }, () => spr('s_G', reelL)));
// feature actors
const cardFx = [0, 1, 2, 3, 4, 5].map(() => { const c = new PIXI.Container(); overL.addChild(c); const b = spr('s_F', c), f = spr('card_bolt', c); return { c, b, f }; });
const badges = Array.from({ length: 20 }, () => { const c = new PIXI.Container(); overL.addChild(c); spr('badge', c); const t = txt(c, 44, INK); t.y = -2; return { c, t }; });
const storms = Array.from({ length: 6 }, () => { const c = new PIXI.Container(); overL.addChild(c); spr('bigbadge', c); const t = txt(c, 60, INK); t.y = -3; return { c, t }; });
const boltS = spr('bolt', overL, 0.12, 0.98), sparks = [spr('spark', overL), spr('spark', overL), spr('spark', overL)];
const shadowG = new PIXI.Graphics(); fxL.addChild(shadowG);
// [frame, seconds after the hit when it ends]: 24ths of a second, the burst holds longest; turbo drops every other frame and keeps the pace
const CRASH = [1, 2, 4, 7, 10, 12, 14, 16, 18, 20, 22, 24].map((n, i) => [i, n / 24]), CRASH_T = [[0, 1 / 24], [2, 3 / 24], [4, 6 / 24], [6, 8 / 24], [8, 10 / 24], [11, 13 / 24]];
const pianoS = spr('piano', overL, 0.5, 1), crashS = spr('cr_0', overL, 0.5, 712 / 724);   // the falling piano, and its 12 drawn crash frames (tools/s4/bake_crash.py)
const catS = spr('cat_0', fxL, 0.5, 0.92);
// wins: the small figure on the reels (level 1) and the banner with its tier name (level 2)
const winSmall = new PIXI.Container(); overL.addChild(winSmall); const wsB = spr('ban_1', winSmall), wsT = txt(winSmall, 40, RED, { stroke: RED, sw: 2.4 });
const winBig = new PIXI.Container(); overL.addChild(winBig); const wbB = spr('ban_2', winBig), wbN = txt(winBig, 30, INK), wbT = txt(winBig, 70, RED);
const TIERS = [['FINE. YOU WIN.', 10], ["DON'T GET USED TO IT", 40], ["I DIDN'T SEE THAT COMING", 150]];   // Dave's pick, set A (14 Dec 10:39): name, from x bet
const BANW = [0.9, 1, 1.12];   // each tier's scroll, wider than the last (x the reels' width)
// lettering on a banner: the name on top, the amount under it, both inside the scroll's clear cream (art.json _ban) with room all round
function letter(sp, n, w, nameT, name, amtT, amt) {
  const [bx, by, bw, bh] = ART._ban[n], A = ART[n], k = w / A.w; sp.texture = T[n]; sp.scale.set(k); const cy = (by + bh / 2 - A.h / 2) * k, cw = bw * k * 0.9, ch = bh * k;
  if (name) { setTxt(nameT, name, ch * 0.46, cw); nameT.position.set((bx + bw / 2 - A.w / 2) * k, cy - ch * 0.235); }
  setTxt(amtT, amt, ch * (name ? 0.43 : 0.66), cw); amtT.position.set((bx + bw / 2 - A.w / 2) * k, cy + (name ? ch * 0.215 : 0)); return A.h * k; }
// bonus cards (Stage 5 gives the bonus its own look; Stage 4 plays it through so the base books pay right)
const card = new PIXI.Container(); world.addChild(card); const cardB = spr('bk_5', card), cardT1 = txt(card, 40, INK), cardT2 = txt(card, 64, RED), cardT3 = txt(card, 28, CREAMC, { stroke: INK, sw: 6 });
const cardP = [spr('s_W', card), spr('card_piano', card)], cardR1 = txt(card, 24, 0x3c2010, { font: 'Rokkitt' }), cardR2 = txt(card, 24, 0x3c2010, { font: 'Rokkitt' });
const cardR3 = txt(card, 24, 0x3c2010, { font: 'Rokkitt' });
const cardShade = new PIXI.Graphics(); world.addChildAt(cardShade, world.getChildIndex(card)); world.addChild(bigCard);   // the big card is in front of the shade
const mirS = spr('mir_1', world);   // the mirror that cracks to open Seven Years'
// first-visit splash: three pictures, no words (card lands -> disaster hits -> it pays)
const splash = new PIXI.Container(); root.addChild(splash);

// ---------- layout ----------
let L;
function place() {
  const W = app.screen.width, H = app.screen.height; L = layout(W, H);
  // the room's window (the part that lives) sits behind the sign column at every shape; 2% spare on every side, so a shake never shows the edge
  { const cx = L.title.x + L.title.w / 2, land = W > H; for (const [s, wx, z] of [[scene, 0.735, land ? 1.22 : 1], [sceneS, 0.604, land ? 1.45 : 1]]) {
    const tw = scene.texture.width, th = scene.texture.height, sc = Math.max(W / tw, H / th) * 1.04 * z; s.scale.set(sc);
    s.x = Math.max(W * 1.02 - tw * sc, Math.min(-W * 0.02, cx - wx * tw * sc)); s.y = land ? Math.max(H * 1.02 - th * sc, -H * 0.02) : H * 1.02 - th * sc; } }
  const b = L.booth; booth.position.set(b.x, b.y);
  for (const s of [boothA, boothB, boothO]) s.scale.set(b.s * BOOTH.W / ART.booth_a.w);
  herS.position.set(BOOTH.win[0] * b.s, BOOTH.win[1] * b.s); herS.width = BOOTH.win[2] * b.s; herS.height = BOOTH.win[3] * b.s;
  for (const o of ballS) { o.position.set((BOOTH.win[0] + ART._ball.x) * b.s, (BOOTH.win[1] + ART._ball.y) * b.s); o.scale.set(ART._ball.w * b.s / ART.ball_1.w, ART._ball.h * b.s / ART.ball_1.h); }
  boothMask.clear().rect(0, 0, b.w, b.windowOnly ? BOOTH.windowOnlyH * b.s : b.h).fill(0xffffff); booth.mask = boothMask;
  const c = L.cab; cab.position.set(c.x, c.y);
  for (const s of [cabA, cabB, cabO]) s.scale.set(c.s * CAB.W / ART.cab_a.w);
  const R = L.reels, rx = R.x - c.x, ry = R.y - c.y;
  reelBack.position.set(rx - 3, ry - 3); reelBack.width = R.w + 6; reelBack.height = R.h + 6;
  for (const g of [reelMask, fxMask]) g.clear().rect(rx, ry, R.w, R.h).fill(0xffffff);
  L.rx = rx; L.ry = ry;
  for (const s of [tzA, tzB]) s.scale.set(R.h * 1.12 / ART.tz_0_reel.h);
  title.position.set(L.title.x, L.title.y); size(title, L.title.w, L.title.h);
  prize.position.set(L.prize.x, L.prize.y);
  for (let i = 0; i < 2; i++) { const g = L.signs[i], o = signs[i]; o.c.position.set(g.x, g.y); o.c.scale.set(g.w / ART.m_sign.w); }
  // bar: one painted panel per layout
  bar.position.set(0, L.bar.y); panel.texture = T['bar_' + L.bar.art]; panel.x = L.bar.x; panel.width = L.bar.w; panel.height = L.bar.h; { const k = L.bar.h / 137.6, w = L.portrait || L.small ? L.W : L.bar.w; barShade.y = L.bar.y; barShade.clear().rect(L.portrait || L.small ? 0 : L.bar.x, -13 * k, w, 24 * k).fill({ color: 0x120a0e, alpha: 0.34 }).rect(L.portrait || L.small ? 0 : L.bar.x, -5 * k, w, 14 * k).fill({ color: 0x120a0e, alpha: 0.6 }); }
  for (const d of L.controls) { const o = CTRL[d.id], by = L.bar.y; o.def = d;
    if (d.kind === 'knob') { o.btn.position.set(d.cx, d.cy - by); o.btn.scale.set(2 * d.r / o.btn.texture.width); o.base = o.btn.scale.x; }
    else if (o.plate) { const th = o.plate.texture.height; o.plate.position.set(d.x, d.y - by); o.plate.scale.set(d.h / th); o.plate.width = d.w / o.plate.scale.x; o.plate.height = th; }
    o.lab.visible = d.ly != null; if (o.lab.visible) { setTxt(o.lab, LABEL[d.id], d.id === 'win' && !L.small ? d.h * 0.3 : L.lab, d.lw); o.lab.position.set(d.lx ?? d.cx, d.ly - by); fitTag(o); } }
  for (const id of Object.keys(CTRL)) CTRL[id].g.visible = L.controls.some(d => d.id === id) && (!REPLAY || id === 'win'); panel.visible = barShade.visible = !REPLAY;   // a replay shows no betting controls
  layoutSplash();
}
function fitTag(o) { const g = o.tag; if (!g || (g.fit === o.lab.text + o.lab.width + o.lab.x + o.lab.y)) return; g.fit = o.lab.text + o.lab.width + o.lab.x + o.lab.y;   // the plate follows its word
  const h = L.lab * 1.16, w = o.lab.width + h * 0.66, q = h / 126; g.scale.set(q); g.width = w / q; g.height = 126; g.position.set(o.lab.x - w / 2, o.lab.y - h / 2); }
const cellXY = i => [L.rx + L.reels.cw * ((i >> 2) + 0.5), L.ry + L.reels.ch * ((i & 3) + 0.5)];

// ---------- state ----------
const BETS = AUTH ? AUTH.config.betLevels.map(v => v / API) : [0.1, 0.2, 0.4, 0.6, 0.8, 1, 2, 4, 5, 8, 10, 20, 50, 100];
let betIdx = AUTH ? Math.max(0, [AUTH.round && AUTH.round.active && AUTH.round.amount, AUTH.config.defaultBetLevel].map(v => AUTH.config.betLevels.indexOf(v)).find(i => i >= 0) ?? 0) : (qs.has('lvl') ? Math.min(BETS.length - 1, +qs.get('lvl')) : 5);
let balance = AUTH ? AUTH.balance.amount / API : (+qs.get('bal') || 1000), turbo = false, auto = 0, clock = 0, round = null, shownWin = 0;
const MODE = Menus.MODE;
const IDLE_BOARD = 'GOVLBHDCSHGOVLBHDCSV';
let lastBoard = IDLE_BOARD;
const HERQ = [];   // her moves on the clock: {clip, t, hold?: until}; idle loops between them

// ---------- book -> timeline ----------
let mode = 'BASE';   // the mode the SPIN button plays (BASE or an ante); bought rounds are played once
const FORCE = (qs.get('books') || '').split(',').filter(Boolean).map(Number);
async function pickBook(m) { const BOOK = await loadBooks(m);
  if (FORCE.length) { const id = FORCE.shift(); const b = BOOK.books.find(x => x.id === id); if (b) return b; }
  let r = 0n; const tw = BigInt(BOOK.totalWeight);
  for (let i = 0; i < 4; i++) r = (r << 16n) | BigInt(Math.floor(rnd() * 65536)); r %= tw;
  for (const b of BOOK.books) { r -= BigInt(b.weight); if (r < 0n) return b; } return BOOK.books[BOOK.books.length - 1];
}
const STEP = [2, 3, 5, 10];
function queueHer(clip, t, extra = {}) {
  const last = HERQ[HERQ.length - 1], end = last ? herEnd(last) : -1e9;
  if (t < end) { if (extra.force) { HERQ.pop(); } else return null; }
  const m = { clip, t, ...extra }; HERQ.push(m); return m;
}
// m.let: the hands stay on the lit ball after the hit until this time (the bonus card coming up)
const HIT_HOLD = 0.4;
function herEnd(m) { return m.until !== undefined ? (m.let ?? m.until) + (m.after ? VID[m.after].dur - (m.let !== undefined ? HIT_HOLD : 0) : 0) : m.t + (VID[m.clip] ? VID[m.clip].dur : 0); }

// one spin (paid or free) from `from` board to its event, starting at T. Returns the beat list and its end time.
function buildSpin(ev, T, opt) {
  const f = opt.turbo ? 0.5 : 1, S = { ev, T, f, free: !!opt.free, kept: opt.kept || [], keptP: opt.keptP || [] };
  const board = ev.board, X = c => board[c * 4] === 'X' || board[c * 4 + 1] === 'X' || board[c * 4 + 2] === 'X' || board[c * 4 + 3] === 'X';
  S.stops = [0, 1, 2, 3, 4].map(c => T + f * (0.8 + 0.2 * c));
  S.tease = !opt.turbo && !opt.free && X(0) && X(2);
  if (S.tease) S.stops[4] += 2.2;
  S.ballOnly = opt.turbo && !opt.free && X(0) && X(2);   // B9 in turbo: the ball lights on its own
  if (S.ballOnly) S.stops[4] += 0.7;
  S.strips = [0, 1, 2, 3, 4].map(c => { const n = (opt.turbo ? 6 : 10) + 2 * c + (S.tease && c === 4 ? 26 : 0), col = [];
    for (let r = 0; r < 4; r++) col.push(board[c * 4 + r]);
    for (let i = 0; i < n; i++) col.push('GOVLBCSHD'[Math.floor(hash(T * 7 + c * 13 + i) * 9)]);
    for (let r = 0; r < 4; r++) col.push(opt.from[c * 4 + r]);
    return col; });
  S.land = S.stops[4] + 0.1;
  // her: one-away -> hands on the ball (hit, or about one near miss in three) or the milder lean-in
  if (S.tease) {
    const hit = ev.scatters >= 3, big = hit || (opt.id % 3 === 0);
    if (big) { queueHer('hb_in', S.stops[2] + 0.02, { force: true }); HERQ[HERQ.length - 1].until = S.stops[4]; HERQ[HERQ.length - 1].after = hit ? 'hb_hit' : 'hb_miss'; if (hit) { HERQ[HERQ.length - 1].let = 1e9; S.holds = HERQ[HERQ.length - 1]; } }
    else queueHer('leanin', S.stops[2] - 0.1, { force: true });
  }
  // cards, one at a time in reading order (ev.cards is the flip order)
  const tiles = {};   // cell -> list of {t, kind, x}
  const setTile = (cell, t, kind, x) => (tiles[cell] = tiles[cell] || []).push({ t, kind, x });
  for (const [cell, x] of S.kept) setTile(cell, T - 1, 'storm', x);
  for (const reel of S.keptP) for (let r = 0; r < 4; r++) if (!S.kept.some(k => k[0] === reel * 4 + r)) setTile(reel * 4 + r, T - 1, 'piano');
  const stormAt = (cell, t) => { const l = tiles[cell]; if (!l) return null; let s = null; for (const e of l) if (e.t <= t) s = e; return s && s.kind === 'storm' ? s : null; };
  let t = S.land + 0.3 * f; S.cards = [];
  const faceOf = { L: 'card_bolt', P: 'card_piano', C: 'card_cat', M: 'card_mirror', U: 'card_ladder' };
  if (S.ballOnly) S.ball = { a: S.stops[2], b: S.stops[4], hit: ev.scatters >= 3 };
  if (ev.cards.length) queueHer(opt.turbo ? 'turbotick' : 'qf_' + { L: 'bolt', P: 'piano', C: 'cat', M: 'mirror', U: 'ladder' }[ev.cards[0][1]], S.ball ? S.ball.b + 0.5 : S.land - 0.35 * f);
  for (const cd of ev.cards) {
    const [cell, kind] = cd, k = { cell, kind, t, face: faceOf[kind] || 'card_bolt', flip: t + 0.45 * f };
    if (kind === 'L') { k.hit = k.flip + 0.12 * f; setTile(cell, k.hit, 'storm', cd[2]);
      if (cd[3] >= 0) { k.arc = cd[3]; k.arcT = k.hit + 0.18 * f; setTile(cd[3], k.arcT + 0.05, 'storm', cd[4]); }
      k.end = k.hit + 0.35 * f; t += 0.8 * f;
    } else if (kind === 'P') { k.shadow = k.flip + 0.05 * f; k.fall = k.flip + 0.35 * f; k.fallDur = 0.36 * Math.sqrt(f); k.hit = k.fall + k.fallDur;
      const reel = cell >> 2; for (let r = 0; r < 4; r++) { const c = reel * 4 + r;
        if (c !== cell && (board[c] === 'F' || board[c] === 'X' || stormAt(c, k.hit))) continue;
        setTile(c, k.hit + (0.31 + (3 - r) * 0.05) * f, 'piano'); }
      if (!opt.turbo) queueHer('flinch', k.hit - 0.3);
      k.end = k.hit + 0.6 * f; t += 1.6 * f;
    } else if (kind === 'C') { const dir = cd[2], steps = cd[3], reel = cell >> 2, row = cell & 3; k.dir = dir; k.path = [cell];
      for (let i = 1; i <= steps; i++) { const rr = reel + dir * i; if (rr < 0 || rr > 4) break; k.path.push(rr * 4 + row); }
      k.walk0 = k.flip + 0.08 * f; k.stepT = 0.3 * f;
      k.path.forEach((c, i) => { if (i === 0 || !(board[c] === 'F' || board[c] === 'X' || stormAt(c, k.walk0 + i * k.stepT))) setTile(c, k.walk0 + i * k.stepT, 'cat'); });
      k.leap = k.walk0 + (k.path.length - 1) * k.stepT + 0.12 * f; k.end = k.leap + 0.3 * f; t = Math.max(t + 0.8 * f, k.end - 0.1);
    } else if (kind === 'U') { k.hit = k.flip + 0.1 * f; for (const c in tiles) { const s = stormAt(+c, k.hit); if (s) setTile(+c, k.hit + 0.05, 'storm', STEP[Math.min(3, STEP.indexOf(s.x) + 1)] || 10); } k.end = k.hit + 0.3; t += 0.8 * f;
    } else if (kind === 'M') { k.hit = k.flip + 0.15 * f; const src = cell >> 2, dst = src === 4 ? 3 : src + 1;
      for (let r = 0; r < 4; r++) { const a = src * 4 + r, b = dst * 4 + r; if (ev.final[b] !== board[b]) { const s = stormAt(a, k.hit); setTile(b, k.hit + 0.04 * r, s ? 'storm' : 'copy', s ? s.x : ev.final[b]); } }
      setTile(cell, k.hit, 'wild'); k.end = k.hit + 0.3; t += 0.9 * f;
    }
    S.cards.push(k);
  }
  // make sure every W in the final board shows as a wild (the books are the truth), storms with their final values
  for (const [cell, x] of ev.bolts) { const s = stormAt(cell, 1e9); if (!s || s.x !== x) setTile(cell, t, 'storm', x); }
  for (let c = 0; c < 20; c++) if (ev.final[c] === 'W' && !tiles[c]) setTile(c, t, 'wild');
  S.tiles = tiles;
  // storms that join: arcs, then one badge with the joined value
  const joined = ev.storms.filter(s => s[1].length > 1);
  S.join = joined.length ? { t: t + 0.05, storms: joined } : null; if (S.join) t += 0.75 * f;
  // wins
  const win = ev.win / 10;   // x base bet
  S.winX = win; S.winCells = new Set();
  for (const ln of ev.lines) for (let r = 0; r < ln[2]; r++) S.winCells.add(r * 4 + LINES[ln[0]][r]);
  S.winT = t + 0.1;
  S.count = win > 0 ? clamp((0.7 + Math.log10(win + 1) * 1.1) * f, 0.5, 4.5) : 0;
  S.big = win >= TIERS[0][1];
  S.end = win > 0 ? S.winT + S.count + (S.big ? 1.4 : 0.6) * f : S.winT + (opt.free ? 0.4 : 0.05);
  if (!opt.free && !ev.cards.length && !win && !S.tease && opt.id % 9 === 4 && !opt.turbo) queueHer('headshake', S.land);
  return S;
}

function startRound(book, bet, m) {
  const evs = book.events, T0 = clock + 0.02;
  round = { book, bet, mode: m, t0: T0, segs: [], evs, i: 0, paid: false, mult: bet, snd: [], faces: [] };
  if (evs[0].type === 'spin') { const sp = buildSpin(evs[0], T0, { turbo, from: lastBoard, id: book.id }); sp.type = 'spin'; round.segs.push(sp); round.i = 1; lastBoard = evs[0].board.replace(/F/g, 'H'); spinSounds(sp); }
  else advance();
  shownWin = 0;
}
// Seven Years' opens with the mirror: [seconds after it lands on the wall, frame]; the sound is cut to these times (build_mirror.py)
const MIRROR = [[0, 2], [0.10, 3], [0.22, 4], [0.40, 5], [0.65, 6], [0.80, 7], [1.0, 8]], MIR_IN = 0.75, MIR_END = 2.15;
const CARD_NAME = { FRIDAY: 'FRIDAY THE 13TH', SEVEN: "SEVEN YEARS' BAD LUCK" };
// after a segment ends, extend the timeline from the next events (title cards and plaques wait for a press)
function advance() {
  const R = round, last = R.segs[R.segs.length - 1]; let T = last ? last.end : clock + 0.02;
  while (R.i < R.evs.length) {
    const e = R.evs[R.i];
    if ((e.type === 'bonus' || e.type === 'lastCard' || e.type === 'mystery') && !bonusIn) { if (last) last.end = clock + 0.1; return; }   // its art is still streaming: wait on the result
    if (e.type === 'mystery' || e.type === 'lastCard') { const top = e.type === 'lastCard', S = { type: 'reveal', T, up: T + 0.1, flip: T + (top ? 2.1 : 1.3) * (turbo ? 0.6 : 1), ev: e }; S.end = S.flip + (top && e.win ? 3.4 : 1.7); R.segs.push(S); R.i++;
      queueHer('hb_in', T, { force: true }); Object.assign(HERQ[HERQ.length - 1], { until: S.flip, after: top && !e.win ? 'hb_miss' : 'hb_hit' });
      snd(S.up, 'card_lift'); snd(T, 'tease', { stop: S.flip }); snd(S.flip, 'card_flip'); snd(S.flip + 0.1, top && !e.win ? 'tease_miss' : top ? (e.win >= 250000 ? 'win_mega' : 'win_huge') : 'tease_hit'); return; }
    if (e.type === 'bonus') { const won = last && last.type === 'spin', u = won ? 1.5 : 1.0; R.bonus = e; R.total0 = won ? last.ev.win / 10 : 0; const mT = T + u, mir = e.bonus === 'SEVEN' ? MIR_END : 0;
      const S = { type: 'card', T, lights: T + (won ? 0.65 : 0.1), up: mT + mir, mir: mir ? mT : null, end: 1e9, wait: true, ev: e, won }; if (last && last.holds) last.holds.let = S.up;
      if (won) { S.scat = []; for (let i = 0; i < 20; i++) if (last.ev.board[i] === 'X') S.scat.push(i); snd(T + 0.1, 'scatter3'); }
      snd(S.lights, 'lights_out'); if (mir) snd(mT + MIR_IN, 'mirror'); snd(S.up, 'bonus_sting'); snd(S.up, 'sign'); R.segs.push(S); R.i++; return; }
    if (e.type === 'freeSpin') { const S = buildSpin(e, T, { turbo, free: true, from: lastBoard, id: R.book.id + e.n, kept: e.keptLightning, keptP: e.keptPianos }); S.type = 'spin'; R.segs.push(S); lastBoard = e.board; R.i++; spinSounds(S);
      const c = e.cards[0]; R.faces.push({ t: S.cards[0] ? S.cards[0].flip : S.land, f: c ? { L: 'card_bolt', P: 'card_piano', C: 'card_cat', M: 'card_mirror', U: 'card_ladder' }[c[1]] : 'card_noroom' }); snd(R.faces[R.faces.length - 1].t + 0.05, 'slot'); return; }
    if (e.type === 'bonusEnd') { const S = { type: 'plaque', T, up: T + (turbo ? 1.4 : 3.1), end: 1e9, wait: true, pay: e.pay / 10, max: e.maxWin }; R.segs.push(S); queueHer('rundown', T + 0.05, { force: true }); snd(T + 0.05, 'rundown', { stop: turbo ? S.up : undefined }); snd(S.up, 'plaque'); R.i++; return; }
    R.i++;   // 'end' and anything else
  }
  R.done = true;
}
// ---------- sound: every effect is a beat on the round's timeline (loops follow the picture, see render) ----------
function snd(t, n, o = {}) { if (round) round.snd.push({ t, n, ...o }); }
function spinSounds(S) {
  S.stops.forEach((t, c) => { snd(t, 'reelstop' + (c + 1)); });
  if (!S.free) { let k = 0; for (const c of [0, 2, 4]) if ([0, 1, 2, 3].some(r => S.ev.board[c * 4 + r] === 'X')) snd(S.stops[c] + 0.04, 'scatter' + Math.min(3, ++k)); }
  if (S.tease || S.ballOnly) { snd(S.stops[3] - 0.1, 'tease', { stop: S.stops[4] }); snd(S.stops[4] + 0.06, S.ev.scatters >= 3 ? 'tease_hit' : 'tease_miss'); }
  for (const k of S.cards) { snd(k.t, 'card_lift'); snd(k.flip - 0.14, 'card_flip');
    if (k.kind === 'L') { snd(k.hit, 'bolt'); if (k.arc !== undefined) snd(k.arcT, 'arc'); }
    if (k.kind === 'P') { snd(k.hit - 0.36, 'piano_fall'); snd(k.hit, 'piano_crash'); }
    if (k.kind === 'C') { snd(k.walk0, 'cat_meow'); for (let t = k.walk0; t < k.leap; t += 0.15) snd(t, 'cat_step'); snd(k.leap, 'cat_leap'); }
    if (k.kind === 'U') snd(k.hit, 'whirr'); if (k.kind === 'M') snd(k.hit, 'tease_miss'); }
  if (S.join) snd(S.join.t, 'join');
  if (S.winX > 0) { if (!S.big) snd(S.winT + 0.15, 'win_small'); else TIERS.forEach((z, i) => { if (S.winX >= z[1]) snd(S.winT + S.count * (i ? z[1] / S.winX : 0), i ? 'win_small' : 'sign'); });
    const tier = TIERS.filter(z => S.winX >= z[1]).length; if (tier) snd(S.winT + S.count, ['win_big', 'win_big', 'win_huge', 'win_mega'][tier]); }
}

// ---------- her: which clip and where in it, at time t ----------
function herAt(t) {
  let cur = null, idleFrom = 0;
  for (const m of HERQ) { if (t >= m.t && t < herEnd(m)) cur = m; else if (t >= herEnd(m)) idleFrom = herEnd(m); }
  if (!cur) return { clip: 'idleA', at: ((t - idleFrom) % VID.idleA.dur + VID.idleA.dur) % VID.idleA.dur, loop: true };
  if (cur.until !== undefined) {
    const inD = VID[cur.clip].dur;
    if (t < cur.t + inD) return { clip: cur.clip, at: t - cur.t };
    if (t < cur.until) return { clip: 'hb_hold', at: (t - cur.t - inD) % VID.hb_hold.dur, loop: true };
    if (cur.let !== undefined) { if (t < cur.until + HIT_HOLD) return { clip: cur.after, at: t - cur.until }; if (t < cur.let) return { clip: 'hb_hold', at: (t - cur.until - HIT_HOLD) % VID.hb_hold.dur, loop: true }; return { clip: cur.after, at: t - cur.let + HIT_HOLD }; }
    return { clip: cur.after, at: t - cur.until };
  }
  return { clip: cur.clip, at: t - cur.t };
}
let herCur = null, stormFlash = -1;
const HERSND = { flinch: 'jaw', headshake: 'whirr', leanin: 'whirr', hb_in: 'whirr', qf_bolt: 'whirr', qf_cat: 'whirr', qf_piano: 'whirr', qf_mirror: 'whirr', qf_ladder: 'whirr', turbotick: 'jaw' };
const seeks = [];
function driveHer(t) {
  const h = herAt(t), V = VID[h.clip]; if (!V) return;
  if (herCur !== h.clip) { if (HERSND[h.clip]) Sound.play(HERSND[h.clip], t); if (herCur === 'rundown') Sound.play('windup', t); if (herCur && VID[herCur]) VID[herCur].v.pause(); herCur = h.clip; herS.texture = V.tex; V.v.loop = !!h.loop; V.v.currentTime = Math.min(h.at, V.dur - 0.01); if (!CAPTURE) V.v.play().catch(() => {}); else seeks.push(V); return; }
  if (CAPTURE) { V.v.currentTime = Math.min(h.at, V.dur - 0.01); seeks.push(V); return; }
  const d = Math.abs(V.v.currentTime - Math.min(h.at, V.dur - 0.01)); if (d > 0.2 && !(h.loop && d > V.dur - 0.25)) V.v.currentTime = Math.min(h.at, V.dur - 0.01);
  if (V.v.paused && h.at < V.dur - 0.05) V.v.play().catch(() => {});
}

// ---------- drawing ----------
function travel(t, t0, t1) {
  const u = seg(t, t0, t1); if (u <= 0) return 0; if (u >= 1) return 1;
  if (u < 0.1) return 0.5 * 0.94 / 0.85 * u * u / 0.1;
  const lin = 0.94 * (u - 0.05) / 0.85; if (u < 0.9) return lin;
  const v = (u - 0.9) / 0.1; return 0.94 + 0.06 * (1 + 2.2 * Math.pow(v - 1, 3) + 1.2 * Math.pow(v - 1, 2));
}
function drawSym(s, l, x, y, cw, ch, blur) {
  const tex = l === 'X' ? 's_X' : l === 'F' ? (blur ? 'b_F' : 's_F') : (blur ? BLURTEX(l) : SYMTEX(l));
  s.texture = T[tex]; s.position.set(x, y); fitIn(s, cw, ch, l === 'F' ? 0.97 : 0.9); if (blur) s.scale.y *= 1.12;
}
function tileAt(S, cell, t) { const l = S.tiles[cell]; if (!l) return null; let s = null; for (const e of l) if (e.t <= t) s = e; return s; }

// the win banner's home is the lower third; it goes to the upper third only when at home it would hide most of the winning squares
function bannerY(sp, w, h) {
  const R = L.reels, cw = R.cw, ch = R.ch, lim = y => Math.max(y, 5 - L.cab.y + h / 2);   // never off the top of the screen
  const hid = y => { let n = 0; for (const i of sp.winCells) { const cx = ((i >> 2) + 0.5) * cw, cy = L.ry + (i % 4 + 0.5) * ch; if (Math.abs(cx - R.w / 2) < w / 2 && Math.abs(cy - y) < h * 0.42) n++; } return n / Math.max(1, sp.winCells.size); };
  const low = L.ry + (h > 2.2 * ch ? 4.2 * ch - h * 0.42 : 2.95 * ch), high = lim(L.ry + 0.85 * ch); return hid(low) > 0.6 && hid(high) < hid(low) ? high : low;
}
// ---------- the bonus's own look: Friday keeps the arcade, darker and cold; Seven Years' has the lights out, the room lit by the storm ----------
const mulC = (a, b) => (((a >> 16) * (b >> 16) / 255) << 16) | (((a >> 8 & 255) * (b >> 8 & 255) / 255) << 8) | ((a & 255) * (b & 255) / 255);
const LOOK = { base: { scene: 0xffffff, her: 0xffffff, frame: 0xffffff, reel: 0xffffff, room: 0xffffff },
  friday: { scene: 0x8f94cc, her: 0xe6e6ff, frame: 0xd4d6f0, reel: 0xf6f4ff, room: 0xc8caec },
  seven: { scene: 0xb4b8d6, her: 0x7680bc, frame: 0x8e98ce, reel: 0xd2d8fa, room: 0xb0b6e0 } };
const BLINK = [1, 0, 0, 1, 0, 1, 1, 0, 0, 0, 1];   // how the lights go: frames on the old look (1) before the new one holds
function lookAt(t) {   // {k: look, from: seconds since it began}
  let k = 'base', at = -1e9, prev = 'base'; if (round) for (const q of round.segs) {
    if (q.type === 'card' && t >= q.lights) { prev = k; k = q.ev.bonus === 'SEVEN' ? 'seven' : 'friday'; at = q.lights; }
    if (q.type === 'plaque' && t >= q.end) { prev = k; k = 'base'; at = q.end; } }
  const f = Math.floor((t - at) * 24); return { k: f < BLINK.length && BLINK[f] ? prev : k, in: k !== 'base', since: t - at };
}
function render(t) {
  const R = L.reels, cw = R.cw, ch = R.ch, fr = Math.floor(t * 24);
  const bulb = Math.floor(t / 0.25) % 2, look = lookAt(t), dead = look.k === 'seven';
  boothB.visible = !dead && !!bulb; boothA.visible = !dead && !bulb; cabB.visible = !dead && !!bulb; cabA.visible = !dead && !bulb; boothO.visible = cabO.visible = dead; sceneS.visible = dead;
  let S = null, sp = null; if (round) for (const s of round.segs) if (t >= s.T) { S = s; if (s.type === 'spin') sp = s; if (s.type === 'reveal') sp = null; }
  const live = sp && S === sp;   // the spin being played (not a card over its held result)
  // shake (piano hit, bolt)
  let shx = 0, shy = 0;
  // ---- reels
  for (const st of strips) for (const s of st) s.visible = false;
  for (let i = 0; i < 20; i++) { const C = cells[i]; C.c.visible = true; C.w.visible = false; C.lab.visible = false; C.s13.visible = false; C.s.visible = true; C.s.tint = 0xffffff; C.w.tint = 0xffffff; C.c.scale.set(1); }
  const board = sp ? sp.ev.board : lastBoard;
  for (let c = 0; c < 5; c++) {
    const moving = sp && t < sp.stops[c] + 0.02;
    if (moving) {
      const strip = sp.strips[c], n = strip.length - 4, u = travel(t, sp.T + 0.04 * c, sp.stops[c]), off = u * n, blur = u > 0.04 && u < 0.92;
      for (let r = 0; r < 4; r++) { const i = c * 4 + r, tl = tileAt(sp, i, sp.T - 0.5); cells[i].c.visible = !!tl;
        if (tl) { const C = cells[i], [x, y] = cellXY(i); C.c.position.set(x, y); C.s.visible = false; C.w.visible = true; C.w.texture = T[tl.kind === 'storm' ? 's_W' : 'wildtile']; fitIn(C.w, cw, ch, 0.92);
          if (tl.kind !== 'storm') { C.lab.visible = true; setTxt(C.lab, 'WILD', ch * 0.24, cw * 0.74); } } }
      let j = 0;
      for (let k = 0; k < strip.length && j < 7; k++) { const row = k - n + off; if (row < -1.2 || row > 4.2) continue; if (cells[c * 4 + Math.round(row)] && cells[c * 4 + Math.round(row)].c.visible && row > -0.5 && row < 3.5) continue;
        const s = strips[c][j++]; s.visible = true; drawSym(s, strip[k], L.rx + cw * (c + 0.5), L.ry + ch * (row + 0.5), cw, ch, blur); }
      continue;
    }
    for (let r = 0; r < 4; r++) {
      const i = c * 4 + r, C = cells[i], [x, y] = cellXY(i); C.c.position.set(x, y);
      const l = board[i]; drawSym(C.s, l, 0, 0, cw, ch, false); C.s.position.set(0, 0);
      if (l === 'X') {
        if (sp && !sp.free) { const lu = t - sp.stops[c] - 0.02; C.c.scale.set(pop(lu) || 1); }
        if (S && S.type === 'card' && S.won) { const u = t - S.T - 0.1 - 0.06 * c, a = Math.floor(clamp(u / 0.4) * 8) / 8 * Math.PI * 2; if (u > 0) { const k = 1 + 0.16 * Math.sin(clamp(u / 0.4) * Math.PI);   // the 13s turn over once: 13 again = Friday, VII = Seven Years'
          if (a >= Math.PI) C.s.texture = T[S.ev.bonus === 'SEVEN' ? 's_VII' : 's_X']; C.c.scale.set(k * Math.max(0.08, Math.abs(Math.cos(a / 1))), k); if (u > 0.4) C.c.scale.set(pop(u - 0.4) || 1); } } }
      if (sp) {
        const tl = tileAt(sp, i, t);
        const k = sp.cards.find(q => q.cell === i);
        if (l === 'F' && k && t >= k.t - 0.02) C.s.visible = false;
        if (tl) { const u = t - tl.t; C.w.visible = true; C.s13.visible = false;
          if (tl.kind === 'storm') { C.s.visible = false; C.w.texture = T.s_W; fitIn(C.w, cw, ch, 0.9); }
          else if (tl.kind === 'copy') { C.w.texture = T[SYMTEX(tl.x)] || T.s_G; fitIn(C.w, cw, ch, 0.9); C.s.visible = false; }
          else { C.s.visible = false; C.w.texture = T[tl.kind === 'cat' ? 'wd_1' : tl.kind === 'piano' ? 'wildtile' : 'wd_0']; fitIn(C.w, cw, ch, tl.kind === 'piano' ? 0.98 : 0.92);
            if (tl.kind !== 'cat') { C.lab.visible = true; setTxt(C.lab, 'WILD', ch * 0.24, cw * 0.74); } }
          C.c.scale.set(pop(u) || 1);
        }
      }
    }
  }
  // ---- B7 one away: the lit tease frame on the reel still hunting
  { let st = 0; const B = sp && sp.ball;   // turbo ball light: off -> rising -> full -> flare (hit) or dead (miss)
    if (B && t >= B.a) { if (t < B.a + 0.12) st = 1; else if (t < B.b) st = (Math.floor((t - B.a) * 24) % 17 === 5) ? 1 : 2;
      else if (B.hit) st = t < B.b + 0.35 ? 3 : t < B.b + 0.5 ? 2 : 0; else st = t < B.b + 0.4 ? 4 : 0; }
    if (dead && !st) st = herCur === 'rundown' ? 0 : Math.floor(t * 24) % 23 === 7 ? 1 : 2;   // lights out: her ball is the one warm light
    if (herCur && herCur.startsWith('hb_')) st = 0;
    ballS.forEach((o, i) => { o.visible = st === i + 1; }); }
  teaseL.visible = !!(sp && sp.tease && t >= sp.stops[3] && t < sp.stops[4] + 0.05);
  if (teaseL.visible) { const [x] = cellXY(16); tzA.position.set(x, L.ry + R.h / 2); tzB.position.set(x, L.ry + R.h / 2); tzA.visible = !bulb; tzB.visible = !!bulb; }
  // ---- cards: lift, flip in clicks, hold, gone into the disaster
  cardFx.forEach(o => o.c.visible = false);
  if (live) sp.cards.forEach((k, j) => { const o = cardFx[j]; if (!o || t < k.t - 0.02 || t > (k.kind === 'P' ? k.fall + 0.05 : (k.hit ?? k.walk0) + 0.02)) return;
    const [x, y] = cellXY(k.cell), f = sp.f, up = clamp(Math.floor(seg(t, k.t, k.t + 0.2 * f) * 3) / 3), fl = Math.floor(seg(t, k.t + 0.2 * f, k.flip) * 5) / 5;
    const sc = 1 + 0.55 * up, a = Math.cos(fl * Math.PI); o.c.visible = true; o.c.position.set(x, y - ch * 0.18 * up); o.c.rotation = 0.08 * Math.sin(fl * Math.PI);
    o.b.visible = a > 0; o.f.visible = a <= 0; o.f.texture = T[k.face];
    fitIn(o.b, cw, ch, 0.97 * sc); o.b.scale.x *= Math.max(0.06, Math.abs(a)); fitIn(o.f, cw, ch, 0.97 * sc); o.f.scale.x *= Math.max(0.06, Math.abs(a)); });
  // ---- lightning
  boltS.visible = false; sparks.forEach(s => s.visible = false); dip = false;
  if (sp) sp.cards.forEach((k, j) => { if (k.kind !== 'L') return; const u = t - k.hit;
    if (u >= 0 && u < 0.3) { const f2 = Math.floor(u * 24), [x, y] = cellXY(k.cell);
      if (f2 < 3 || (f2 >= 4 && f2 < 6)) { boltS.visible = true; boltS.position.set(x - (f2 >= 4 ? -cw * 0.08 : cw * 0.05), y + ch * 0.1); boltS.scale.set((f2 >= 4 ? -1 : 1) * ch * 1.9 / boltS.texture.height, ch * 1.9 / boltS.texture.height); }
      if (f2 < 1 || f2 === 4) dip = true;
      if (f2 < 7) { const s = sparks[j % 3]; s.visible = true; s.position.set(x, y); s.scale.set((0.45 + 0.12 * (f2 % 3)) * ch / 120); s.rotation = f2 * 0.9; }
      if (f2 < 3) { shx += (hash(fr) - 0.5) * 6; shy += (hash(fr + 3) - 0.5) * 6; } }
    if (k.arc !== undefined) { const ua = t - k.arcT; if (ua >= 0 && ua < 0.2) { const [x0, y0] = cellXY(k.cell), [x1, y1] = cellXY(k.arc), s = sparks[(j + 1) % 3];
      const v = Math.floor(ua * 24) / 4; s.visible = true; s.position.set(x0 + (x1 - x0) * clamp(v), y0 + (y1 - y0) * clamp(v)); s.scale.set(0.4 * ch / 120); s.rotation = ua * 30; } } });
  // ---- storm badges (value on every lightning square), joined storm badge
  badges.forEach(b => b.c.visible = false); storms.forEach(b => b.c.visible = false);
  if (sp) { let bi = 0; for (let i = 0; i < 20; i++) { const tl = tileAt(sp, i, t); if (!tl || tl.kind !== 'storm') continue; if (sp.join && t >= sp.join.t + 0.4 * sp.f && sp.join.storms.some(q => q[1].includes(i))) continue; const b = badges[bi++]; if (!b) break;
      const [x, y] = cellXY(i); b.c.visible = true; b.c.position.set(x + cw * 0.26, y + ch * 0.28); b.c.scale.set((ch * 0.5 / 134) * (pop(t - tl.t - 0.04) || 1)); setTxt(b.t, 'x' + tl.x, 44, 90); }
    if (sp.join && t >= sp.join.t) sp.join.storms.forEach(([v, cs], j) => { const o = storms[j]; if (!o) return; const u = t - sp.join.t;
      let x = 0, y = 0; for (const c of cs) { const p = cellXY(c); x += p[0] / cs.length; y += p[1] / cs.length; }
      if (u < 0.4 * sp.f) { const s = sparks[j % 3]; s.visible = true; s.position.set(x + (hash(fr + j) - 0.5) * cw, y + (hash(fr * 3 + j) - 0.5) * ch); s.scale.set(0.35 * ch / 120); s.rotation = fr; return; }
      o.c.visible = true; o.c.position.set(x, y); o.c.scale.set((ch * 0.78 / 188) * (pop(u - 0.4 * sp.f) || 1)); setTxt(o.t, 'x' + v, 60, 150); }); }
  if (sp && sp.ev.stormWarning && t < sp.land + 0.2) sp.ev.stormWarning.forEach((c, j) => { const o = storms[j], [x, y] = cellXY(c), u = t - sp.T - 0.1 - j * 0.12; if (u < 0) return; o.c.visible = true; o.c.position.set(x, y); o.c.scale.set((ch * 0.6 / 188) * (pop(u) || 1) * (fr % 12 < 6 ? 1 : 1.06)); setTxt(o.t, '!', 80, 150); });
  // ---- piano: shadow grows, it falls, hits the reel's foot, squashes, debris and dust
  shadowG.clear(); pianoS.visible = false; crashS.visible = false;
  if (sp) sp.cards.forEach(k => { if (k.kind !== 'P') return; const reel = k.cell >> 2, x = L.rx + cw * (reel + 0.5), yHit = L.ry + R.h;
    if (t >= k.shadow && t < k.hit) { const g = clamp(Math.floor(seg(t, k.shadow, k.hit) * 6) / 6, 0.15, 1); shadowG.ellipse(x, L.ry + R.h * 0.55, cw * 0.5 * g, R.h * 0.42 * (0.5 + 0.5 * g)).fill({ color: 0x1a0d12, alpha: 0.38 }); }
    const cs = cw * 2.8 / 470;   // the burst is three reels wide; the piano grows to the first frame's size as it comes down
    if (t >= k.fall && t < k.hit) { const u = (t - k.fall) / k.fallDur, ps = cw * (1.25 + 0.95 * u * u) / pianoS.texture.width; pianoS.visible = true; pianoS.scale.set(ps); pianoS.position.set(x, -pianoS.height * 0.2 + (yHit + pianoS.height * 0.2) * u * u); pianoS.rotation = -0.08 + 0.06 * u; }
    if (t >= k.hit) { const u = t - k.hit, fs = sp.f < 1 ? CRASH_T : CRASH, n = fs.findIndex(q => u < q[1] - 1e-4); if (n >= 0) { crashS.visible = true; crashS.texture = T['cr_' + fs[n][0]]; crashS.scale.set(cs); crashS.position.set(x, yHit); }
      if (u < 0.5) { const amp = ch * 0.12 * Math.exp(-u * 7); shx += amp * (hash(fr) - 0.5) * 1.4; shy += amp * (fr % 2 ? 1 : -1); } }
  });
  // ---- the cat walks its path, every square it crosses turns wild, then it leaps off
  catS.visible = false;
  if (sp) sp.cards.forEach(k => { if (k.kind !== 'C' || t < k.walk0 || t > k.end) return; const [x0, y0] = cellXY(k.path[0]);
    const span = (k.path.length - 1) * k.stepT, u = clamp((t - k.walk0) / Math.max(0.01, span)), xs = x0 + k.dir * cw * (k.path.length - 1) * u;
    catS.visible = true; const s = ch * 0.95 / 150;
    if (t < k.leap) { catS.texture = T['cat_' + (Math.floor(t * 12) % 6)]; catS.position.set(xs, y0 + ch * 0.38); }
    else { const v = (t - k.leap) / (k.end - k.leap); catS.texture = T.cat_6; catS.position.set(xs + k.dir * cw * 1.6 * v, y0 + ch * 0.38 - ch * 0.9 * Math.sin(v * Math.PI * 0.6)); }
    catS.scale.set(s * k.dir, s); });
  // ---- wins: losers dim (B6), winners pop in turn, then the figure (one figure at a time: the bar's WIN waits for the count)
  dimG.clear(); winSmall.visible = false; winBig.visible = false;
  const proof = CAPTURE && qs.has('ban') ? qs.get('ban').split(':').map(Number) : null; if (proof && sp) { sp.big = proof[0] > 0; sp.winX = Math.max(sp.winX, 1); }   // proof stills only: ?ban=tier:amount
  if (live && sp.winX > 0 && t >= sp.winT) {
    const u = t - sp.winT;
    for (let i = 0; i < 20; i++) { const C = cells[i]; if (sp.winCells.has(i)) { const cyc = (u - (i >> 2) * 0.1) % 1.1; if (cyc >= 0 && cyc < 0.22) C.c.scale.set(C.c.scale.x * (1 + 0.12 * Math.sin(cyc / 0.22 * Math.PI))); }
      else { C.s.tint = 0x6e6676; C.w.tint = 0x6e6676; } }
    const cu = clamp(u / Math.max(0.01, sp.count)), amt = proof ? proof[1] : round.mult * sp.winX * (Math.max(1, Math.floor(cu * 30)) / 30);
    const small = L.small ? 1.3 : 1, hOf = (n, w) => w * ART[n].h / ART[n].w;
    if (!sp.big) { winSmall.visible = u > 0.15; const w = R.w * 0.68 * small; winSmall.position.set(L.rx + R.w / 2, bannerY(sp, w, hOf('ban_1', w))); letter(wsB, 'ban_1', w, null, '', wsT, money(amt)); wsT.style.stroke.width = wsT.style.fontSize * 0.045; winSmall.scale.set(pop(u - 0.15) || 1); }
    else { for (let i = 0; i < 20; i++) if (!sp.winCells.has(i)) dimG.rect(L.rx + (i >> 2) * cw, L.ry + (i % 4) * ch, cw, ch); dimG.fill({ color: 0x0e0814, alpha: 0.45 * clamp(Math.floor(u * 12) / 3) });
      const tt = proof ? proof[0] - 1 : Math.max(0, TIERS.filter(z => amt / round.mult >= z[1] - 1e-9).length - 1), ft = proof ? tt : TIERS.filter(z => sp.winX >= z[1]).length - 1, fw = R.w * BANW[ft] * small;
      winBig.visible = true; winBig.position.set(L.rx + R.w / 2, bannerY(sp, fw, hOf('ban_' + (ft + 1), fw))); letter(wbB, 'ban_' + (tt + 1), R.w * BANW[tt] * small, wbN, TIERS[tt][0], wbT, money(amt));
      const lastPromo = Math.max(sp.winT, ...TIERS.map(z => z[1]).filter(v => v <= amt / round.mult).map(v => sp.winT + sp.count * v / sp.winX));
      winBig.scale.set(pop(t - lastPromo) || 1); }
  }
  // ---- bonus title card / end plaque (waits for a press)
  card.visible = false; cardShade.clear(); bigCard.visible = false;
  const shadeR = a => { cardShade.rect(L.rx, L.ry, R.w, R.h).fill({ color: 0x0e0814, alpha: a }); cardShade.position.copyFrom(cab.position); };
  // ---- Seven Years' opens: the mirror drops onto the wall of the reels, takes a hit, crazes and falls out of its frame
  mirS.visible = !!(S && S.type === 'card' && S.mir != null && t >= S.mir && t < S.up);
  if (mirS.visible) { const u = t - S.mir, hit = u - MIR_IN; shadeR(0.55); let f = 1; if (hit >= 0) for (const [a, n] of MIRROR) if (hit >= a) f = n; mirS.texture = T['mir_' + f];
    const h = R.h * 1.02, drop = Math.floor(Math.pow(1 - seg(u, 0, 0.22), 2) * 8) / 8, sw = u > 0.22 && u < 0.62 ? Math.sin((u - 0.22) * 22) * 0.05 * (1 - (u - 0.22) / 0.4) : 0, jolt = k => hit >= k && hit < k + 0.1 ? (fr % 2 ? 1 : -1) * R.w * 0.008 : 0;
    const out = seg(u, MIR_END - 0.16, MIR_END); mirS.scale.set(h / mirS.texture.height); mirS.rotation = sw; mirS.position.set(L.cab.x + L.rx + R.w / 2 + jolt(0) + jolt(0.65), L.cab.y + L.ry + R.h * 0.5 - drop * R.h * 1.3 + Math.floor(out * 4) / 4 * R.h * 1.5); }
  if (S && (S.type === 'card' || S.type === 'plaque') && t >= S.up && t < S.end) { const u = t - S.up; card.visible = true; shadeR(0.55);
    const w = Math.min(R.w * 0.94, R.h * (L.small ? 1.18 : 1.04) * 560 / 600); size(cardB, w); card.position.set(L.cab.x + L.rx + R.w / 2, L.cab.y + L.ry + R.h / 2 - R.h * 0.03); const bh = cardB.height, line = (o, str, y, h, k = 0.7, v = true) => { o.visible = v && !!str; if (o.visible) { setTxt(o, str, bh * h, w * k); o.y = bh * y; } };
    const hint = CAPTURE || auto ? '' : 'PRESS TO CONTINUE'; cardP.forEach(q => { q.visible = false; });
    if (S.type === 'card') { const seven = S.ev.bonus === 'SEVEN', worst = S.ev.fs === 'worst', pics = seven ? ['s_W', 'card_piano'] : ['s_W', 's_F'];
      line(cardT1, worst ? 'WORST LUCK' : CARD_NAME[S.ev.bonus], -0.245, 0.075);
      pics.forEach((n, i) => { const q = cardP[i]; q.visible = true; q.texture = T[n]; q.scale.set(bh * 0.2 / q.texture.height); q.position.set((i ? 1 : -1) * w * 0.13, -bh * 0.085); });
      line(cardR1, worst ? 'STARTS WITH A STORM ON THE REELS' : 'LIGHTNING STAYS ON THE REELS', 0.05, 0.056); line(cardR2, seven ? 'PIANO REELS STAY WILD' : 'EVERY SPIN DEALS A CARD', 0.11, 0.056);
      const two = S.ev.fs === 'seven' && RULES.sevenDecks; line(cardR3, two ? (S.ev.bought ? 'BOUGHT DECK: MORE PIANOS' : 'WON DECK: LIGHTNING JUMPS MORE') : '', 0.1, 0.048); if (two) { cardP.forEach(q => { q.y = -bh * 0.115; q.scale.set(q.scale.x * 0.9); }); cardR1.y = bh * 0.005; cardR2.y = bh * 0.053; }   // names the deck in play (Seven Years' has two)
      line(cardT2, S.ev.spins + ' FREE SPINS', S.ev.fs === 'seven' && RULES.sevenDecks ? 0.172 : 0.175, 0.068); }
    else { line(cardT1, round.bonus.fs === 'worst' ? 'WORST LUCK' : CARD_NAME[round.bonus.bonus], -0.23, 0.07); line(cardR1, S.max ? 'THE TOP PRIZE' : 'YOUR FORTUNE', -0.11, 0.095); line(cardR2, '', 0, 0.04); line(cardR3, '', 0, 0.04); line(cardT2, money(round.book.payoutMultiplier / 100 * round.mult), 0.06, 0.16, 0.75); }
    line(cardT3, hint, 0.6, 0.045); card.scale.set(pop(u) || 1); }
  // ---- Pot Luck / The Last Card: one big card slides up, waits, turns over
  if (S && S.type === 'reveal' && t < S.end) { const u = seg(t, S.up, S.up + 0.35), v = Math.floor((1 - Math.pow(1 - u, 3)) * 8) / 8, e = S.ev, h = R.h * 0.8; shadeR(0.55); bigCard.visible = t >= S.up;
    const a = Math.floor(seg(t, S.flip, S.flip + 0.26) * 6) / 6 * Math.PI, face = a > Math.PI / 2, lift = 1 + 0.08 * Math.sin(a), shiver = t < S.flip && t > S.flip - 0.5 ? (fr % 2 ? 1 : -1) * R.w * 0.004 : 0;
    bigCard.position.set(L.cab.x + L.rx + R.w / 2 + shiver, L.cab.y + L.ry + R.h * (0.5 + (1 - v) * 0.9)); bigCard.scale.set(lift * Math.max(0.05, Math.abs(Math.cos(a))), lift);
    bcB.visible = !face; bcF.visible = face; bcB.scale.set(h / bcB.texture.height); const lc = e.type === 'lastCard';
    bcF.texture = T[lc && e.win ? 'card_coins' : 'card_blank']; bcF.scale.set(h / bcF.texture.height); const cwB = h * 0.61;
    bcS.visible = face && !lc; if (bcS.visible) { bcS.texture = T[e.picked === 'FRIDAY' ? 's_X' : 's_VII']; bcS.scale.set(h * 0.4 / bcS.texture.height); bcS.y = -h * 0.1; }
    bcN.visible = face && !(lc && e.win); if (bcN.visible) { setTxt(bcN, lc ? 'NOTHING' : CARD_NAME[e.picked === 'FRIDAY' ? 'FRIDAY' : 'SEVEN'], h * (lc ? 0.09 : 0.07), cwB * 0.78); bcN.y = lc ? 0 : h * 0.2; }
    bcT.visible = face && lc && !!e.win; bcR.visible = bcT.visible; if (bcT.visible) { letter(bcR, 'ban_1', Math.min(R.w * 0.95, cwB * 1.7), null, '', bcT, money(e.win / 10 * round.mult)); bcR.y = h * 0.36; bcT.y += h * 0.36; } }
  // ---- the bonus's meter and boards
  const bon = round && round.bonus && look.in, n13 = bon ? round.bonus.spins : 0; meterL.visible = !!bon; title.visible = prize.visible = !bon; signs.forEach(o => { o.c.visible = !!bon; });
  const counting = live && sp.winX > 0 && t < sp.winT + sp.count;
  if (bon) { const mw = L.cab.w * (n13 > 9 ? 0.97 : 0.86), step = mw / n13, sh = Math.min(step * 0.96 * 150 / 112, L.cab.h * 0.15), top = L.cab.y + L.cab.h * 0.005; meterL.position.set(L.cab.x + L.cab.w / 2, top);
    railS.width = mw + step * 0.2; railS.height = L.cab.h * 0.036; railS.y = sh - railS.height * 0.35;
    slots.forEach((o, i) => { o.c.visible = i < n13; if (!o.c.visible) return; o.c.position.set((i + 0.5) * step - mw / 2, sh); o.b.scale.set(sh / ART.m_slot.h); const q = round.faces[i], on = q && t >= q.t + 0.05; o.f.visible = !!on; o.b.tint = on ? 0xffffff : 0x6f6a78;
      if (on) { o.f.texture = T[q.f]; o.f.scale.set(sh * 0.92 / o.f.texture.height * (pop(t - q.t - 0.05) || 1)); o.f.y = -sh * 0.5; } });
    const won = round.book.payoutMultiplier / 100, before = round.segs.find(q => q.type === 'spin' && !q.free)?.winX || 0; let left = round.bonus.spins, tot = Math.min(won, before);   // TOTAL carries the triggering spin's win
    for (const q of round.segs) if (q.type === 'spin' && q.free && t >= q.T) { left = q.ev.left; if (t >= q.winT + q.count) tot = Math.min(won, before + q.ev.total / 10); }
    signs.forEach((o, i) => { setTxt(o.a, o.n, 30, 250); o.a.position.set(210, ART.m_sign.h * 0.53); setTxt(o.v, i ? money(tot * round.mult) : String(left), 56, 290); o.v.position.set(210, ART.m_sign.h * 0.735); }); }
  // ---- the sign under the title says what SPIN plays and its top prize
  { const m = round && !round.settled ? round.mode : mode, top = RULES.modes[m].max >= 25000 ? '25' : '5', n = `plate_${top}`;
    if (T[n]) { prize.texture = T[n]; size(prize, L.prize.w, L.prize.h); }
    const d = CTRL.bet.def; setTxt(CTRL.bet.lab, mode === 'BASE' || L.small ? 'BET' : MODE[mode].name.toUpperCase() + ' BET', L.lab, d.lw); if (d.lmin) CTRL.bet.lab.x = Math.max(d.lx, d.lmin + (CTRL.bet.lab.width + L.lab * 0.77) / 2); fitTag(CTRL.bet); }
  // ---- bar values: one win figure at a time; the WIN window is empty while the reels' own banner is counting, and away in the bonus (TOTAL has it)
  let winShown = round && round.paidShown !== undefined ? round.paidShown : 0;
  if (sp && !sp.free && sp.winX > 0 && t >= sp.winT + sp.count) winShown = Math.max(winShown, sp.winX * round.mult);
  CTRL.win.g.visible = !bon; setPlate('balance', money(displayBalance())); setPlate('bet', money(BETS[betIdx] * RULES.modes[mode].cost)); setPlate('win', counting ? '' : money(winShown));
  // buttons: raised, pressed in (finger down, or TURBO / AUTO switched on), or dulled when the press would do nothing
  { const free = canSpin(), off = { bonus: !free, minus: !free || betIdx === 0, plus: !free || betIdx === BETS.length - 1, turbo: !!JUR.disabledTurbo, auto: !!JUR.disabledAutoplay };
    for (const id of ['menu', 'bonus', 'minus', 'plus', 'turbo', 'spin', 'auto']) { const o = CTRL[id], on = (id === 'turbo' && turbo) || (id === 'auto' && !!auto), inn = on || (o.down !== undefined && clock - o.down < 0.16);
      o.btn.texture = T['bt_' + id + (inn ? '_d' : '')]; o.btn.tint = on ? 0xffc65a : off[id] ? 0x8c8279 : 0xffffff; } }
  world.position.set(Math.round(shx), Math.round(shy)); drawRooms(t);
  { const K = LOOK[look.k], d = dip ? 0x7d7896 : 0xffffff; let room = K.room, sc = K.scene;
    if (dead) { const c = Math.floor(t / 5.3), w = t - c * 5.3 - 1 - 3 * hash(c), f2 = Math.floor(w * 24); if (f2 >= 0 && (f2 < 2 || f2 === 4 || f2 === 5)) { sc = room = 0xffffff; stormFlash = c; rooms[1].s.visible = false; }   /* the strike: the painting with the bolt shows for these frames */  }   // the storm outside lights the room
    scene.tint = sceneS.tint = mulC(sc, d); herS.tint = mulC(K.her, d); boothA.tint = boothB.tint = mulC(K.her === 0x7680bc ? K.her : 0xffffff, d); boothO.tint = mulC(dead && sc === 0xffffff ? 0xb8bee6 : K.her, d); cabA.tint = cabB.tint = mulC(K.frame, d); cabO.tint = mulC(dead && sc === 0xffffff ? 0xd0d6f4 : K.frame, d);
    reelBack.tint = reelL.tint = K.reel; title.tint = prize.tint = d; for (const o of ballS) o.tint = d; }
  loopSounds(t, sp, live, look, counting);
  driveHer(t);
  renderSplash(t);
}
let lastBoardShown = IDLE_BOARD;
function setPlate(id, s) { const o = CTRL[id], d = o.def; if (!d || !o.g.visible) return; setTxt(o.val, s, d.v, d.vw); o.val.position.set(d.vx, d.vy - L.bar.y); }
function displayBalance() { if (!round || round.done && round.settled) return balance; return balance; }

// ---------- round flow ----------
const NX = { open: false, again: false };   // open: the server is holding a round we have not closed yet
function canSpin() { return !REPLAY && !busy && !NX.open && (!round || (round.done && round.settled && clock >= Math.max(round.segs[round.segs.length - 1].end, round.t0 + (JUR.minimumRoundDuration || 0) / 1000))); }
let busy = false;   // a round has been asked for and not arrived yet
async function spin(buy) {
  if (busy || Menus.open) return; if (splash.visible) { hideSplash(); return; } if (REPLAY && (!round || round.done)) return;
  if (round && !canSpin()) { // tap during a round: continue a waiting card, or skip ahead to the result
    const S = round.segs[round.segs.length - 1]; if (S.wait) go(S);
    else if (S.type === 'spin' && !S.skipped) skipTo(S);
    return; }
  const m = buy || mode, bet = BETS[betIdx], cost = bet * RULES.modes[m].cost; if (balance < cost - 1e-9) { auto = 0; Menus.poor(); return; }
  let book; busy = true; if (!baseIn) await baseReady;
  let open = false;
  if (NET) { try { if (NX.again) { const a = await login(); NX.again = false; balance = a.balance.amount / API; if (a.round && a.round.active) { busy = false; waiting(a.round); return; } }
      const r = await rgs('/wallet/play', { amount: Math.round(bet * API), mode: m }); book = asBook(r.round); open = !!r.round.active; balance = r.balance.amount / API; }
    catch (e) { auto = 0; busy = false; if (!e || e.code !== 'ERR_IPB') NX.again = true; Menus.note(...words(e)); return; } }
  else { book = await pickBook(m); balance -= cost; }
  busy = false; NX.open = open; startRound(book, bet, m);
}
// a round left open last time: shown to the end, then closed (Engine refuses new rounds until it is)
function waiting(r) { const b = asBook(r), bet = (r.amount || API) / API, i = BETS.indexOf(bet), M = RULES.modes[r.mode]; NX.open = true; if (i >= 0) betIdx = i;
  Menus.back(M ? r.mode : 'BASE', bet, () => { if (b.events.length && M) startRound(b, bet, r.mode); else closeRound(); }, () => { const w = b.payoutMultiplier / 100 * bet; closeRound(() => Menus.note('All settled', w > 0 ? `That round won ${money(w)}. It is in your balance.` : 'That round did not win.')); }); }
function closeRound(then) { rgs('/wallet/end-round', {}).then(r => { balance = r.balance.amount / API; NX.open = false; if (then) then(); }).catch(e => { if (e && e.code === 'NETWORK') { setTimeout(() => closeRound(then), 3000); return; } NX.open = false; NX.again = true; auto = 0; Menus.note(...words(e)); }); }
function go(S) { if (clock < S.up) { clockOffset += S.up - clock; Sound.cut('mirror', clock); } else if (clock >= S.up + 0.35) { S.end = clock; advance(); } }   // press on a title card or plaque: bring it up, then on
function skipTo(S) { // pressing spin skips to the result: jump the clock to the end of the cards (her clip cuts to its rest frame)
  const target = Math.max(S.winT - 0.02, clock); const d = target - clock; if (d <= 0) return; S.skipped = true;
  for (const m of HERQ) if (m.t > clock) m.t -= 0; clockOffset += d;
}
function settle() { // round finished: credit the win
  const R = round; if (!R || R.settled) return; R.settled = true; const win = R.book.payoutMultiplier / 100 * R.bet;
  if (NET) { if (NX.open) closeRound(); } else balance += win;
  R.paidShown = win; if (R.bonus) lastBoard = lastBoard.replace(/[FW]/g, 'H'); lastBoardShown = lastBoard;
}
// loops: on while the picture they belong to is on screen
let lastFlash = -1;
function loopSounds(t, sp, live, look, counting) {
  Sound.loop('reelspin', !!(live && t < sp.stops[4] - 0.05), t); Sound.loop('rollup', !!(counting && sp.count > 0.8), t);
  Sound.loop('bed', !look.in, t); Sound.loop('bed_storm', look.in, t); Sound.loop('rain', look.k === 'seven', t); Sound.loop('ticks', herCur === 'idleA', t); Sound.loop('hum', look.k !== 'seven', t);
  if (stormFlash !== lastFlash) { lastFlash = stormFlash; Sound.play('bolt', t, { gain: 0.16, rate: 0.6 }); }
}
function tick() {
  if (round) for (const q of round.snd) if (!q.done && clock >= q.t) { q.done = true; if (clock - q.t < 0.25) Sound.play(q.n, q.t, { stop: q.stop }); }
  if (round && !round.done) { const S = round.segs[round.segs.length - 1]; if (!S.wait && clock >= S.end) advance();
    else if (S.wait && (auto || CAPTURE) && clock >= S.up + 2.2) { S.end = clock; advance(); } }
  if (round && round.done && !round.settled && clock >= round.segs[round.segs.length - 1].end) settle();
  if (auto && !Menus.open && canSpin() && round && round.settled && clock >= round.segs[round.segs.length - 1].end + 0.35) { auto--; if (auto) spin(); }
  if (REP && round && round.done && round.settled && !round.told && clock >= round.segs[round.segs.length - 1].end + 0.9) { round.told = true; Menus.replay(REPV, true, playReplay); }
}
function press(id) { if (CTRL[id]) { CTRL[id].down = clock; Sound.play(id === 'minus' || id === 'plus' ? 'coin' : 'click', clock); }
  if (id.startsWith('buy:')) return canSpin() && spin(id.slice(4));
  if (id.startsWith('mode:')) { if (canSpin()) mode = id.slice(5); return; }
  if (REPLAY && ['menu', 'bonus', 'auto', 'minus', 'plus', 'turbo'].includes(id)) return;
  if (id === 'menu') return Menus.rules(); if (id === 'bonus') { if (canSpin()) Menus.bonus(); return; }
  if (id === 'spin') return spin();
  if (id === 'turbo') { if (!JUR.disabledTurbo) turbo = !turbo; return; }
  if (id === 'auto') { if (JUR.disabledAutoplay) return; if (auto) { auto = 0; return; } const run = n => { auto = n + 1; if (canSpin()) { auto--; spin(); } }; if (qs.has('auto')) run(+qs.get('auto')); else if (canSpin()) Menus.auto(run, BETS[betIdx] * RULES.modes[mode].cost); return; }
  if (!canSpin()) return;
  if (id === 'minus') betIdx = Math.max(0, betIdx - 1);
  if (id === 'plus') betIdx = Math.min(BETS.length - 1, betIdx + 1);
}
window.addEventListener('keydown', e => { if (e.code === 'Space') { e.preventDefault(); if (e.repeat || JUR.disabledSpacebar) return; if (REPLAY && Menus.open) return; press('spin'); } });
app.stage.eventMode = 'static'; app.stage.hitArea = app.screen;
app.stage.on('pointertap', e => { if (splash.visible) { hideSplash(); return; } if (round && !round.done) { const S = round.segs[round.segs.length - 1]; if (S.wait) go(S); } });

// ---------- first visit: three pictures, no words ----------
const SPL = [];
function buildSplash() {
  const shade = new PIXI.Graphics(); splash.addChild(shade); splash.shade = shade;
  for (let i = 0; i < 3; i++) { const p = new PIXI.Container(); splash.addChild(p); const back = spr('reelback', p); const s = spr(['s_F', 's_W', 's_G'][i], p);
    const extra = i === 0 ? spr('s_F', p) : i === 1 ? spr('bolt', p, 0.12, 0.98) : spr('ban_1', p); const b = i === 1 ? spr('badge', p) : null; const bt = i === 1 ? txt(p, 40, INK) : i === 2 ? txt(p, 40, RED) : null;
    SPL.push({ p, back, s, extra, b, bt }); }
  splash.arrows = [0, 1].map(() => { const g = new PIXI.Graphics(); g.poly([-0.5, -0.62, 0.62, 0, -0.5, 0.62]).fill(CREAMC).stroke({ color: INK, width: 0.16, join: 'round' }); splash.addChild(g); return g; }); splash.logo = spr('logo', splash);
}
function layoutSplash() {
  if (!splash.shade) return; const W = app.screen.width, H = app.screen.height; splash.shade.clear().rect(0, 0, W, H).fill({ color: 0x0b0610, alpha: 0.72 });
  const vertical = L.portrait, pw = vertical ? Math.min(W * 0.56, H * 0.235) : Math.min(W * 0.27, H * 0.58), gap = pw * 0.18, lh = vertical ? H * 0.2 : H * 0.3, cy = vertical ? H * 0.61 : H * 0.64; size(splash.logo, lh * ART.logo.w / ART.logo.h, lh); splash.logo.position.set(W / 2, vertical ? H * 0.12 : H * 0.18);
  SPL.forEach((o, i) => { const x = vertical ? W / 2 : W / 2 + (i - 1) * (pw + gap), y = vertical ? cy + (i - 1) * (pw * 0.86 + gap * 0.9) : cy;
    o.p.position.set(x, y); size(o.back, pw, pw * 0.8); o.pw = pw; });
  splash.arrows.forEach((a, i) => { a.scale.set(pw * 0.1); a.rotation = vertical ? Math.PI / 2 : 0; a.position.set(vertical ? W / 2 : W / 2 + (i - 0.5) * (pw + gap), vertical ? cy + (i - 0.5) * (pw * 0.86 + gap * 0.9) : cy); });
}
function renderSplash(t) {
  if (!splash.visible) return; const fr = Math.floor(t * 24);
  SPL.forEach((o, i) => { const pw = o.pw, ph = pw * 0.8, u = (((t - i * 0.9) % 3.6) + 3.6) % 3.6; fitIn(o.s, pw * 0.5, ph * 0.62); o.s.position.set(0, 0);
    if (i === 0) { const v = clamp(u / 0.4); o.extra.visible = true; fitIn(o.extra, pw * 0.5, ph * 0.62); o.extra.position.set(0, -ph * 0.6 * (1 - v * v)); o.s.visible = false;
      o.extra.scale.x *= u > 1.0 ? Math.abs(Math.cos(clamp((u - 1.0) / 0.4) * Math.PI)) : 1; if (u > 1.2) o.extra.texture = T.card_bolt; else o.extra.texture = T.s_F; }
    if (i === 1) { const f2 = Math.floor(u * 24); o.extra.visible = f2 < 5; o.extra.position.set(0, ph * 0.05); o.extra.scale.set(ph * 1.2 / o.extra.texture.height); o.s.visible = u > 0.15;
      o.b.visible = u > 0.3; o.b.position.set(pw * 0.17, ph * 0.18); o.b.scale.set(ph * 0.35 / 134 * (pop(u - 0.3) || 1)); o.bt.visible = o.b.visible; setTxt(o.bt, 'x3', ph * 0.12); o.bt.position.set(pw * 0.17, ph * 0.17); }
    if (i === 2) { o.extra.visible = u > 0.5; size(o.extra, pw * 0.9); o.extra.position.set(0, ph * 0.1); o.bt.visible = o.extra.visible; setTxt(o.bt, money(Math.floor(clamp((u - 0.5) / 0.9) * 30) / 30 * 15), o.extra.height * 0.42, pw * 0.56); o.bt.position.set(0, ph * 0.14); o.s.position.set(0, -ph * 0.18); fitIn(o.s, pw * 0.35, ph * 0.4); }
  });
}
function opened() { if (REP) bonusReady.then(() => Menus.replay(REPV, false, playReplay)); else if (AUTH && AUTH.round && AUTH.round.active) waiting(AUTH.round); }
function hideSplash() { splash.visible = false; quietTill = performance.now() + 400; opened(); try { localStorage.setItem('bf_seen', '1'); } catch (e) {} }
buildSplash();
Menus.init({ RULES, money, bet: () => BETS[betIdx], mode: () => mode, setMode: m => press('mode:' + m), buy: m => press('buy:' + m), Sound, noBuy: !!JUR.disabledBuyFeature });
// ---------- Bet Replay: the round's facts, START REPLAY, a small copy while it runs, the facts again with PLAY AGAIN ----------
let REPV = null; function playReplay() { Menus.replayStrip(REPV); lastBoard = lastBoardShown = IDLE_BOARD; HERQ.length = 0; startRound(REPV.book, REPV.bet, REPV.mode); }
if (REP) { const m = [String(REP.mode || '').toUpperCase(), modeParam()].find(k => RULES.modes[k]) || 'BASE'; mode = RULES.modes[m] && MODE[m].keep ? m : 'BASE'; REPV = { mode: m, bet: amountParam(), cost: REP.costMultiplier || RULES.modes[m].cost, book: asBook(REP) }; }
baseReady.then(() => Sound.load());
splash.visible = !CAPTURE && (qs.get('splash') === '1' || !(() => { try { return localStorage.getItem('bf_seen'); } catch (e) { return null; } })());
if (CAPTURE && qs.get('splash') === '1') splash.visible = true;
loading.off(); try { sessionStorage.removeItem('bf_try'); } catch (e) {} if (!splash.visible) opened();

// ---------- clock ----------
let clockOffset = 0;
place(); window.addEventListener('resize', () => setTimeout(place, 30));
function frame(t) { clock = t + clockOffset; tick(); render(clock); app.renderer.render(app.stage); }
if (!CAPTURE) { const t0 = performance.now(); const loop = () => { frame((performance.now() - t0) / 1000); requestAnimationFrame(loop); }; loop(); }
// capture: the recorder steps the clock frame by frame and waits for her clip to land on the right frame
window.__step = async (t) => { seeks.length = 0; clock = t; tick(); render(clock);
  await Promise.all(seeks.map(V => new Promise(ok => { if (!V.v.seeking) return ok(); V.v.addEventListener('seeked', ok, { once: true }); setTimeout(ok, 500); })));
  for (const V of seeks) V.tex.source.update(); app.renderer.render(app.stage); };
window.__press = press; window.__probe = () => ({ has: !!round, mode: round && round.mode, pay: round && round.book.payoutMultiplier / 100, shown: round && round.paidShown, mult: round && round.mult, settled: round && !!round.settled, balance, bal: displayBalance(), winTxt: CTRL.win.g.visible ? CTRL.win.val.text : null, ban: [winSmall.visible && wsT.text, winBig.visible && wbT.text], left: signs[0].c.visible ? signs[0].v.text : null, total: signs[1].c.visible ? signs[1].v.text : null, plaque: card.visible && round && round.segs.at(-1).type === 'plaque' ? cardT2.text : null, bonus: !!(round && round.bonus) }); window.__sfx = Sound.log; window.__noSound = Sound.ready; window.__ready2 = bonusReady;
window.__bet = () => ({ bet: BETS[betIdx] }); window.__state = () => ({ clock, balance, busy: !canSpin(), turbo, auto, seg: round && round.segs[round.segs.length - 1].type });
window.__setTurbo = v => { turbo = v; };
window.__ready = true;
