// TILL DEBT DO US PART, Stage 4: the playable base game on the real books (math/library/publish_files, sampled by tools/make_books.py).
// One round = a list of timed acts on one game clock. render(t) draws the whole screen from the clock and the acts only,
// so live play and a captured video show the same thing. Her, the groom and the dog are baked video layers (tools/bake_clips.py).
import * as PIXI from './pixi.min.mjs';
import { API, NET, REPLAY_NET, rgs, login, replay, words, asBook, amountParam, modeParam, setCurrency, money, currency } from './net.js';

const Q = new URLSearchParams(location.search);
// with Engine's server (rgs_url) our own test switches are ignored: the server decides every round and the mode
if (NET) { for (const k of ['book', 'capture', 'splash', 'bal']) Q.delete(k); if (!REPLAY_NET) Q.delete('mode'); }
const CAP = Q.has('capture');
// social mode (?social=true): every word on screen is swapped for Engine's allowed wording, wherever it is drawn
let SOCIAL = Q.get('social') === 'true';
const SW_MAP = [[/No bets will be placed/g, 'Nothing will be played from your balance'], [/BET REPLAY/g, 'REPLAY'], [/Bet Replay/g, 'Replay'], [/Total Bet Cost/g, 'Total Play'], [/Cost Multiplier/g, 'Play Multiplier'], [/Base Bet/g, 'Play Amount'], [/Payout Multiplier/g, 'Win Multiplier'], [/BUY THIS BONUS\?/g, 'PLAY THIS BONUS?'], [/BUY IT/g, 'PLAY IT'], [/buy it now/g, 'play it now'], [/can only be bought/g, 'can only be played'], [/\bCOST\b/g, 'PLAY'], [/\bcosts?\b/gi, 'plays'], [/\bBET\b/g, 'PLAY'], [/\bbets?\b/gi, 'play amount'], [/\bpays\b/gi, 'wins'], [/\bpay\b/gi, 'win'], [/\bpaid\b/gi, 'won'], [/No bets will be placed/g, 'Nothing will be played from your balance'], [/taken from your balance now/g, 'played from your balance now'], [/\bmoney\b/gi, 'prize'], [/\bcash\b/gi, 'prize'], [/\bcredit\b/gi, 'prize'], [/\$/g, 'SC ']];
const SW = t => { if (!SOCIAL || typeof t !== 'string') return t; for (const [re, to] of SW_MAP) t = t.replace(re, to); return t; };
{ const P = PIXI.AbstractText?.prototype ?? PIXI.Text.prototype; const d = Object.getOwnPropertyDescriptor(P, 'text'); if (d && d.set) Object.defineProperty(P, 'text', { get: d.get, set(v) { d.set.call(this, SW(String(v))); }, configurable: true }); }
const ZOOM = +(Q.get('zoom') ?? 1.08), ZOOMY = +(Q.get('zy') ?? 0.375); let WX = 0, WY = 0;   // desktop: the whole scene is blown up around the reels so the grid fills more of the screen
let DW = 2560, DH = 1440, portrait = false;                                   // design canvas; everything is laid out here and scaled to the window
const FX = 382, FY = 69;                                      // frame space -> scene space
const loadEl = document.getElementById('load');
let AUTH = null, REP = null;
const sayEarly = t => { const e = document.getElementById('ls'); if (e) e.textContent = t; };
try { if (REPLAY_NET) REP = await replay(); else if (NET) AUTH = await login(); } catch (e) { const w = words(e); sayEarly(w[0] + '. ' + w[1] + ' Reload the game.'); throw e; }
if (AUTH) { setCurrency(AUTH.balance.currency); if (AUTH.config && AUTH.config.jurisdiction && AUTH.config.jurisdiction.socialCasino) SOCIAL = true; }
const say = t => { const e = document.getElementById('ls'); if (e) e.textContent = t; const m = /(\d+)%/.exec(t), b = document.querySelector('#lb i'); if (m && b) b.style.width = m[1] + '%'; };

// ---------- pictures ----------
const META = await (await fetch('./art.json')).json(), ART = META.art, DEB = META.deb;
const CL = await (await fetch('./clips/clips.json')).json();
const BKS = NET ? Object.fromEntries(['BASE', 'RETAINER', 'DOG', 'SERVED', 'MUST_GO', 'HE_GRABS', 'COURT', 'PAPERS', 'HOUSE', 'SCORCHED'].map(m => [m, { deck: [0], books: { 0: { m: 0, e: [] } }, pick: {} }])) : { BASE: await (await fetch('./books/BASE.json')).json() };
if (!NET) for (const m of ['RETAINER', 'DOG', 'SERVED', 'MUST_GO', 'HE_GRABS', 'COURT', 'PAPERS', 'HOUSE', 'SCORCHED']) fetch(`./books/${m}.json`).then(r => r.json()).then(j => { BKS[m] = j; });
let MODE = Q.get('mode') && ['RETAINER', 'DOG', 'SERVED', 'MUST_GO', 'HE_GRABS', 'COURT', 'PAPERS', 'HOUSE', 'SCORCHED'].includes(Q.get('mode')) ? Q.get('mode') : 'BASE';
const BK = BKS.BASE;
const T = {};
async function loadTex(name) {
  const r = await fetch(`./art/${name}.${(['scene','p_room','r_floor','r_court','r_house','p_court','p_house'].includes(name)) ? 'jpg' : 'webp'}`); if (!r.ok) throw new Error(name);
  T[name] = PIXI.Texture.from(await createImageBitmap(await r.blob()));
}
{
  const names = Object.keys(ART).filter(k => Array.isArray(ART[k]) && k !== 'stand_at'); let n = 0;
  const q = [...names]; await Promise.all(Array.from({ length: 6 }, async () => { while (q.length) { await loadTex(q.shift()); say(`Packing the cake ${Math.round(++n / names.length * 100)}%`); } }));
}
const ff = new FontFace('Rokkitt', 'url(./Rokkitt-ExtraBold.ttf)'); await ff.load(); document.fonts.add(ff);

// ---------- the app and its design-space root ----------
const app = new PIXI.Application();
await app.init({ resizeTo: window, background: '#f3d2b4', antialias: true, resolution: Math.min(window.devicePixelRatio || 1, 2), autoDensity: true, preference: 'webgl' });
document.getElementById('stage').appendChild(app.canvas);
const root = new PIXI.Container(); app.stage.addChild(root);
let BW = 2160, kb = BW / ART.bar_dark[0], barH = ART.bar_dark[1] * kb, K = 1;
const world = new PIXI.Container(), pw = new PIXI.Container(); root.addChild(world, pw);   // landscape and portrait scene graphs
const ui = new PIXI.Container(); root.addChild(ui);
function fit() {
  const w = app.screen.width, h = app.screen.height, s = Math.min(w / DW, h / DH);
  root.scale.set(s); root.position.set((w - DW * s) / 2, (h - DH * s) / 2);
  if (portrait && typeof roomBg !== 'undefined') fitRoom();
}
// phones wider than the game's own shape: the painted room is stretched to fill the screen instead of leaving bars
function fitRoom() { const t = roomBg.texture, vw = app.screen.width / root.scale.x, k = Math.max(850 / t.width, 1624 / t.height, vw / t.width); roomBg.scale.set(k); roomBg.position.set((850 - t.width * k) / 2, (1624 - t.height * k) / 2); }
app.renderer.on('resize', () => { const p = app.screen.width < app.screen.height; if (p !== portrait) applyLayout(p); else fit(); });

const spr = (name, ax = 0, ay = 0) => { const s = new PIXI.Sprite(T[name]); s.anchor.set(ax, ay); return s; };

// ---------- video layers: colour | matte (| front) side by side in one h264 file, laid over the scene by a small shader ----------
const VS = `in vec2 aPosition; in vec2 aUV; in vec2 aUV2; in vec2 aUV3; out vec2 vUV; out vec2 vUV2; out vec2 vUV3;
uniform mat3 uProjectionMatrix; uniform mat3 uWorldTransformMatrix; uniform mat3 uTransformMatrix;
void main() { mat3 m = uProjectionMatrix * uWorldTransformMatrix * uTransformMatrix; gl_Position = vec4((m * vec3(aPosition, 1.0)).xy, 0.0, 1.0); vUV = aUV; vUV2 = aUV2; vUV3 = aUV3; }`;
const FS = `in vec2 vUV; in vec2 vUV2; uniform sampler2D uTexture;
void main() { vec4 c = texture(uTexture, vUV); float a = texture(uTexture, vUV2).r; gl_FragColor = vec4(c.rgb * a, a); }`;
const glp = PIXI.GlProgram.from({ vertex: VS, fragment: FS });
const FSF = `in vec2 vUV; in vec2 vUV2; uniform sampler2D uTexture;
void main() { vec4 c = texture(uTexture, vUV); gl_FragColor = vec4(c.rgb, 1.0); }`;
const glpFull = PIXI.GlProgram.from({ vertex: VS, fragment: FSF });
const FST = `in vec2 vUV; in vec2 vUV2; in vec2 vUV3; uniform sampler2D uTexture; uniform sampler2D uBg;
void main() { vec4 c = texture(uTexture, vUV); vec3 d = abs(c.rgb - texture(uBg, vUV3).rgb); float df = smoothstep(${(+(Q.get('d0') ?? 0.09)).toFixed(3)}, ${(+(Q.get('d1') ?? 0.2)).toFixed(3)}, max(d.r, max(d.g, d.b))); float a = texture(uTexture, vUV2).r * df; gl_FragColor = vec4(c.rgb * a, a); }`;
const glpTight = PIXI.GlProgram.from({ vertex: VS, fragment: FST });
function layerMesh(tex, vw, vh, col, mat, rect, full, bgTex) {      // col, mat: [x, y, w, h] in video pixels; rect: [x, y, w, h] in scene pixels
  const u = (x, y) => [x / vw, y / vh], [cx, cy, cw, ch] = col, [mx, my] = mat, [rx, ry, rw, rh] = rect;
  const uv = [...u(cx, cy), ...u(cx + cw, cy), ...u(cx + cw, cy + ch), ...u(cx, cy + ch)];
  const uv2 = [...u(mx, my), ...u(mx + cw, my), ...u(mx + cw, my + ch), ...u(mx, my + ch)];
  const geometry = new PIXI.Geometry({ attributes: { aPosition: [rx, ry, rx + rw, ry, rx + rw, ry + rh, rx, ry + rh], aUV: uv, aUV2: uv2, aUV3: [0, 0, 1, 0, 1, 1, 0, 1] }, indexBuffer: [0, 1, 2, 0, 2, 3] });
  const shader = new PIXI.Shader({ glProgram: full === 'tight' ? glpTight : full ? glpFull : glp, resources: full === 'tight' ? { uTexture: tex.source, uSampler: tex.source.style, uBg: bgTex.source } : { uTexture: tex.source, uSampler: tex.source.style } });
  return new PIXI.Mesh({ geometry, shader });
}
function gridMesh(tex, vw, vh, col, mat, rect, NX = 18, NY = 60) {      // the same picture as layerMesh, on a grid that can be bent smoothly (no cut edges)
  const [cx, cy, cw, ch] = col, [mx, my] = mat, [rx, ry, rw, rh] = rect, pos = [], uv = [], uv2 = [], uv3 = [], idx = [];
  for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) { const a = i / NX, b = j / NY; pos.push(rx + a * rw, ry + b * rh); uv.push((cx + a * cw) / vw, (cy + b * ch) / vh); uv2.push((mx + a * cw) / vw, (my + b * ch) / vh); uv3.push(a, b); }
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const q = j * (NX + 1) + i; idx.push(q, q + 1, q + NX + 2, q, q + NX + 2, q + NX + 1); }
  const geometry = new PIXI.Geometry({ attributes: { aPosition: pos.slice(), aUV: uv, aUV2: uv2, aUV3: uv3 }, indexBuffer: idx });
  const mesh = new PIXI.Mesh({ geometry, shader: new PIXI.Shader({ glProgram: glp, resources: { uTexture: tex.source, uSampler: tex.source.style } }) }); mesh.base = pos; return mesh;
}
const VID = {};
async function loadVideo(n) {
  let bgT = null; 
  return new Promise(ok => {
    const v = document.createElement('video'); v.src = `./clips/${n}.mp4`; v.muted = true; v.playsInline = true; v.preload = 'auto'; v.setAttribute('playsinline', '');
    v.addEventListener('loadeddata', () => {
      const src = new PIXI.VideoSource({ resource: v, autoPlay: false, autoLoad: true, updateFPS: 0 });
      VID[n] = { v, tex: new PIXI.Texture({ source: src }), bg: bgT, f: -1, vw: v.videoWidth, vh: v.videoHeight, want: 0, shown: -1 }; v.addEventListener('seeked', () => { VID[n].shown = Math.round(v.currentTime * 24 - 0.5); }); ok();
    }, { once: true });
    v.addEventListener('error', () => { console.warn('video failed', n); ok(); }, { once: true }); v.load();
  });
}
{ let n = 0; const names = ['her_rest', 'cast_idle', 'her_cut', 'cast_full']; await Promise.all(names.map(async nm => { await loadVideo(nm); say(`Packing the cake ${Math.round(++n / names.length * 100)}%`); })); }
const S = CL.SC, HW = CL.HW, PH = CL.PH, GW = CL.GW, DWd = CL.DW, DBx = CL.DB;
const heR = [CL.HX0 + FX, 0, 702, 1109];                                       // her layer, scene px
const grR = [CL.GB[0] + FX, 0, CL.GB[1] - CL.GB[0], 1109];
const dgR = [DBx[0] + FX, DBx[2] - FY, DBx[1] - DBx[0], DBx[3] - DBx[2]];
const DK0 = (DBx[1] - DBx[0]) / 654, pileSpr = new PIXI.Container();
// the cash on the floor: a heap of 15 separate bundles. Every blade that goes through one of her toys knocks one bundle off the top of the heap; between rounds they drop back in.
const PBX = DBx[0] + FX + 327 * DK0, PBY = DBx[2] - FY + 712 * DK0, PILE = [];
{ const rows = [5, 4, 3, 2, 1]; let q = 0;
  for (const [c, n] of [[0, 'p_coin0'], [1, 'p_coin1']]) { const s = spr(n, 0.5, 1); s.scale.set(0.62); s.position.set(PBX + (c ? 365 : -372), PBY + 6); pileSpr.addChild(s); }
  rows.forEach((cnt, r) => { for (let i = 0; i < cnt; i++, q++) { const s = spr('p_stk' + ((q * 5 + r) % 6), 0.5, 1), fl = q % 2 ? -1 : 1; s.scale.set(0.46 * fl, 0.46); const x = PBX + (i - (cnt - 1) / 2) * 124 + ((q * 37) % 11 - 5), y = PBY - r * 36 + ((q * 53) % 7 - 3); s.position.set(x, y); pileSpr.addChild(s); PILE.push({ s, x, y, r, fl, dir: (q % 2 ? -1 : 1) }); } });
  PILE.reverse(); }          // PILE[0] = the top bundle: the first to go
let pileBase = 0, pileOff = 0, curRR = null, curTotal = 0, curMode = '', lastSc = 'base';
const castBodyP = new PIXI.Container(), castHeadP = new PIXI.Container(), eyeSpr = spr('p_eyes');       // him, in two pieces: the head can turn on its neck and roll its eyes
const HEAD = [1672 + 12 * 1.2467, 140 * 1.2488, 173 * 1.2467, 235 * 1.2488], NECK = [1672 + 95 * 1.2467, 345 * 1.2488];
{ const hm = new PIXI.Graphics().rect(...HEAD).fill(0xffffff), bm = new PIXI.Graphics().rect(...HEAD).fill(0xffffff);
  
  eyeSpr.position.set(1672 + 31.67 * 1.2467, (150 + 98.33 / 1) * 0 + 248.33 * 1.2488); eyeSpr.scale.set(1.2467 / 3, 1.2488 / 3); eyeSpr.alpha = 0; }
const dogStill = spr('p_dog'), DK = (DBx[1] - DBx[0]) / 654;       // the sitting dog at rest: ONE clean painted frame moved in code (breath, sway, a little bounce), so no video edge can flicker
dogStill.pivot.set(100, 198); dogStill.scale.set(DK); dogStill.position.set(DBx[0] + FX + (160 + 100) * DK, DBx[2] - FY + (505 + 198) * DK);
const castDogF = new PIXI.Container(), castDog = new PIXI.Container(), castGroom = new PIXI.Container(), castGroomP = new PIXI.Container(); castGroomP.addChild(castBodyP, castHeadP); castDogF.addChild(dogStill);
const layers = { herLow: new PIXI.Container(), herTop: new PIXI.Container(), front: new PIXI.Container() };
const meshes = {};
const LATE = ['cast_short', 'her_cheer', 'cast_triumph', 'cast_oneaway', 'her_sigh', 'cast_gloat'];     // streamed after the first screen is up
function buildMesh(n) {
  const V = VID[n]; if (!V || meshes[n]) return;
  const m = {};
  if (n.startsWith('her_')) {
    m.main = layerMesh(V.tex, V.vw, V.vh, [0, 0, HW, PH], [HW, 0, HW, PH], heR);
    m.top = layerMesh(V.tex, V.vw, V.vh, [0, 0, HW, PH], [HW, 0, HW, PH], heR);
    m.front = layerMesh(V.tex, V.vw, V.vh, [0, 0, HW, PH], [2 * HW, 0, HW, PH], heR);
    layers.herLow.addChild(m.main); layers.herTop.addChild(m.top); layers.front.addChild(m.front);
  } else {
    const dh = Math.round((DBx[3] - DBx[2]) * S);
    m.groom = layerMesh(V.tex, V.vw, V.vh, [0, 0, GW, PH], [GW, 0, GW, PH], grR);
    m.groomP = gridMesh(V.tex, V.vw, V.vh, [0, 0, GW, PH], [2 * GW + 2 * DWd, 0, GW, PH], grR);      // phone: his own outline
    m.dogF = layerMesh(V.tex, V.vw, V.vh, [2 * GW, 0, DWd, dh], [2 * GW + 2 * DWd + GW, 0, DWd, dh], dgR); castDogF.addChild(m.dogF);      // dog + cash from their own matte, over the clean painted cake
    castGroom.addChild(m.groom); castBodyP.addChild(m.groomP); castHeadP.addChild(eyeSpr);
  }
  for (const k of Object.values(m)) k.visible = false;
  meshes[n] = m;
}
for (const n of Object.keys(VID)) buildMesh(n);
const streamLate = () => LATE.reduce((p, n) => p.then(() => loadVideo(n)).then(() => buildMesh(n)), Promise.resolve());
function showVideo(group, name, frame) {              // group 'her' | 'cast': show one video's meshes, seek it to a frame
  for (const [n, m] of Object.entries(meshes)) if (n.startsWith(group)) { const on = n === name; for (const k of Object.values(m)) k.visible = on; }
  const V = VID[name]; if (!V) return; if (V.f !== frame) { V.f = frame; V.v.currentTime = (frame + 0.5) / 24; }
}

// ---------- the board ----------
const COLS = META.COLS, ROWS = META.ROWS;
const NAME = { H: 'house', C: 'car', R: 'ring', G: 'golf', B: 'bag', T: 'tv', P: 'champagne', D: 'dog', A: 'A', K: 'K', Q: 'Q', J: 'J', S: 'gavel' };
const SAW = new Set(['H', 'C', 'R', 'G', 'B', 'T', 'P']);
const cellX = c => (COLS[c][0] + COLS[c][1]) / 2 + FX, cellW = c => COLS[c][1] - COLS[c][0];
const cellBot = r => ROWS[r][1] - 5 - FY, cellH = r => ROWS[r][1] - ROWS[r][0];
const PITCH = 151;
const boardLayer = new PIXI.Container(), dimLayer = new PIXI.Container();
const reelMask = new PIXI.Graphics().rect(COLS[0][0] + FX - 10, ROWS[0][0] - FY - 6, COLS[4][1] - COLS[0][0] + 20, ROWS[3][1] - ROWS[0][0] + 18).fill(0xffffff);
boardLayer.addChild(reelMask); boardLayer.mask = reelMask;
const pool = [];                                                  // five columns x six sprites, plus two halves per cell
const cols = Array.from({ length: 5 }, () => { const c = new PIXI.Container(); boardLayer.addChild(c); return c; });
for (let c = 0; c < 5; c++) for (let i = 0; i < 6; i++) { const s = new PIXI.Sprite(); s.anchor.set(0.5, 1); cols[c].addChild(s); pool.push(s); }
const colBlur = Array.from({ length: 5 }, () => new PIXI.BlurFilter({ strengthX: 0, strengthY: 0, quality: 2 }));
const halves = Array.from({ length: 20 }, () => { const l = new PIXI.Sprite(), r = new PIXI.Sprite(); l.anchor.set(0, 1); r.anchor.set(1, 1); boardLayer.addChild(l, r); return [l, r]; });
function fitSym(s, name, c, r, k = 1) {
  const t = T['sym_' + name]; s.texture = t; const f = Math.min((cellH(r) - 10) / t.height, (cellW(c) - 18) / t.width) * k; s.scale.set(f);
}
const CHARS = Object.keys(NAME);
const rndSym = (c, n) => { const x = Math.sin((c + 1) * 91.7 + n * 12.9898) * 43758.5453; return CHARS[Math.floor((x - Math.floor(x)) * CHARS.length)] || 'A'; };

// ---------- numbers set in the hand-lettered digits ----------
const GN = { '.': 'dot', ',': 'comma', x: 'x', $: 'dollar' };
function numberText(ink = 'dg') {
  const c = new PIXI.Container(); c.txt = '';
  c.set = (text, cx, cy, h, maxw) => {
    text = String(text); if (SOCIAL) text = text.replace(/[$]/g, ''); c.removeChildren(); const ts = [...text].map(ch => T[`${ink}_${GN[ch] || ch}`]).filter(Boolean);
    const gh = T[`${ink}_0`].height; let k = h / gh; const gap = -0.04, width = k => ts.reduce((a, t) => a + Math.max(1, Math.round(t.width * k)), 0) + gap * h * (ts.length - 1);
    if (width(k) > maxw) k *= maxw / width(k); h = gh * k;
    let x = cx - width(k) / 2;
    [...text].forEach((ch, i) => {
      const t = T[`${ink}_${GN[ch] || ch}`]; if (!t) return; const s = new PIXI.Sprite(t); s.scale.set(k); const gw = Math.max(1, Math.round(t.width * k));
      s.x = x; s.y = (ch === '.' || ch === ',') ? cy + h / 2 - t.height * k : cy - t.height * k / 2; c.addChild(s); x += gw + gap * h;
    });
  };
  return c;
}

// ---------- the scene graph: one set of pieces, two arrangements (landscape / portrait) ----------
const bgL = spr('r_floor'); root.addChildAt(bgL, 0); const roomBg = spr('p_room'), cakeSpr = spr('p_cake'); cakeSpr.position.set(395 + FX - (cakeSpr.texture.width - 900) / 2, 0);     // the cake picture is wider than the old 900: the base tier now ends in rounded ends
const boardG = new PIXI.Container(); boardG.addChild(boardLayer, dimLayer);
function panel() { const p = new PIXI.NineSliceSprite({ texture: T.c_panel, leftWidth: 90, rightWidth: 90, topHeight: 90, bottomHeight: 90 }); return p; }
function panelSet(p, w, h, bw) { const k = bw / 90; p.width = w / k; p.height = h / k; p.scale.set(k); p.pivot.set(w / k / 2, h / k / 2); }
const chip = new PIXI.Container(), chipBg = panel(), chipN = numberText('dk'); panelSet(chipBg, 260, 108, 20); chip.addChild(chipBg, chipN); boardG.addChild(chip); chip.visible = false;
const herLowG = new PIXI.Container(), herTopG = new PIXI.Container();
const standS = spr('stand'); standS.position.set(META.art.stand_at[0] + FX, META.art.stand_at[1]); standS.visible = false;
const toyLayer = new PIXI.Container();
const toyS = new PIXI.Sprite(); toyS.anchor.set(0.5, 1); const toyL = new PIXI.Sprite(), toyR = new PIXI.Sprite(); toyL.anchor.set(0, 1); toyR.anchor.set(1, 1);
toyLayer.addChild(toyS, toyL, toyR);
const debris = Array.from({ length: 13 }, () => { const s = new PIXI.Sprite(); s.anchor.set(0.5); toyLayer.addChild(s); return s; });
const sparkS = new PIXI.Sprite(); sparkS.anchor.set(0.5); toyLayer.addChild(sparkS);
herLowG.addChild(layers.herLow, standS, toyLayer);
const topMask = new PIXI.Graphics().rect(430 + FX, 0, 1300, 1109).fill(0xffffff); layers.herTop.addChild(topMask); layers.herTop.mask = topMask;
herTopG.addChild(layers.herTop, layers.front); const front = layers.front;
const flagN = numberText('dk');
const cakeG = new PIXI.Container(), groomPG = new PIXI.Container(), herG = new PIXI.Container();
// the dog's matte keeps the landscape floor out of the phone room: only the cake and his pile are let through
const dogMask = new PIXI.Graphics().rect((+(Q.get('mx') ?? 590)) + FX, (+(Q.get('my') ?? 300)) - FY, (+(Q.get('mw') ?? 490)), 851 - ((+(Q.get('my') ?? 300)) - FY)).fill(0xffffff);   // above the lower panel the hop is cut out by the background difference; below it the matte layer owns the dog
const holeShape = g => g.ellipse(835 + FX, +(Q.get('hy') ?? 1035) - FY, +(Q.get('hx') ?? 300), +(Q.get('hr') ?? 125)).fill(0xffffff);
const holeInv = holeShape(new PIXI.Graphics()), holeF = holeShape(new PIXI.Graphics());   // the cake's painted dog and pile are cut out; the dog clip fills the hole, so no still dog shows through

const CAKE_AT = [-556.6, 150], GROOM_AT = [-276.9, 595.9], HER_AT = [-232.9, 595.9];
function arrange(p) {
  for (const c of [world, pw, cakeG, groomPG, herG]) c.removeChildren();
  if (!p) { herTopG.addChild(layers.herTop, front); world.addChild(cakeSpr, pileSpr, boardG, castDogF, flagN, herLowG, castGroomP, herTopG); }
  else {
    cakeG.addChild(cakeSpr, pileSpr, boardG, castDogF, flagN);
    if (castGroomP.parent !== groomPG) groomPG.addChild(castGroomP); herG.addChild(herLowG, front); pw.addChild(roomBg, cakeG, groomPG, herG);
    cakeG.scale.set(0.8); groomPG.scale.set(0.57); herG.scale.set(0.57); groomPG.position.set(...GROOM_AT); herG.position.set(...HER_AT); cakeG.position.set(...CAKE_AT);
  }
  world.visible = !p; pw.visible = p;
}

// ---------- the screen furniture (design space) ----------
const title = spr('title'); ui.addChild(title);
const badge = spr('badge'); ui.addChild(badge);
const billSign = spr('sign_0'); let billW = 350; ui.addChild(billSign);
const billN = numberText('dk'); ui.addChild(billN);
const winSign = spr('sign_1'); let winW = 400; ui.addChild(winSign);
const winN = numberText('dg'); ui.addChild(winN);
const bar = spr('bar_dark'); ui.addChild(bar);
const BX = u => bar.x + u * kb, BY = v => bar.y + v * kb;
const balN = numberText('dg'), betN = numberText('dk'); 
const bannerHost = new PIXI.Container(); ui.addChild(bannerHost);
const dimmer = new PIXI.Graphics(); dimmer.alpha = 0; dimmer.visible = false; ui.addChild(dimmer);
const bannerS = new PIXI.Sprite(); bannerS.anchor.set(0.5); bannerHost.addChild(bannerS); const bannerN = numberText('dk'); bannerHost.addChild(bannerN);
const off = { x: 0, y: 0 };

// the buttons: round plates painted into the bar; hit circles over them (bar pixels -> design)
// floating controls (no strip): discs, bet plaque and balance field cut from the painted bar, standing on the floor
const LAYC = {
  p: { disc: { menu: [66, 1522, 50], bonus: [176, 1522, 50], spin: [425, 1508, 86], turbo: [674, 1522, 50], auto: [784, 1522, 50] }, bet: { x: 625, y: 1378, w: 400 }, bal: { x: 190, y: 1378, w: 290 } },
  l: { disc: { menu: [150, 1312, 80], bonus: [330, 1312, 80], spin: [1280, 1300, 125], turbo: [2224, 1312, 80], auto: [2404, 1312, 80] }, bet: { x: 1830, y: 1318, w: 560 }, bal: { x: 770, y: 1322, w: 380 } } };
let CUR = LAYC.l, bpk = 1;
const BTN_L = {}, BTN_P = {};
const ctl = new PIXI.Container(); ui.addChild(ctl); const ctlS = {};
for (const k of ['menu', 'bonus', 'spin', 'turbo', 'auto']) { const sp = spr('c_' + k, .5, .5); ctl.addChild(sp); ctlS[k] = sp; }
const BODY = { spin: 479, menu: 286, bonus: 285, turbo: 286, auto: 285, bet: 951, balp: 638 };
const betPl = spr('c_bet', .5, .5); ctl.addChild(betPl);
const balFd = spr('c_balp', .5, .5); ctl.addChild(balFd);
const lbl = (t, sz) => { const x = new PIXI.Text({ text: t, style: { fontFamily: 'Rokkitt', fontWeight: '900', fontSize: sz, fill: 0xfff6e0, stroke: { color: 0xb02050, width: sz * 0.3, join: 'round' }, padding: sz * 0.4 } }); x.anchor.set(0.5); ctl.addChild(x); return x; };
const ctlL = { menu: lbl('MENU', 26), bonus: lbl('BONUS', 26), turbo: lbl('TURBO', 26), auto: lbl('AUTO', 26) }, balLb = lbl('BALANCE', 28), betLb = lbl('BET', 28);
if (!/^(USD|CAD|AUD|NZD|SGD|MXN|BRL|EUR|GBP|TRY|INR|PHP|NGN|JPY)$/.test(currency())) balLb.text = 'BALANCE ' + currency();
function placeControls(p) {
  CUR = p ? LAYC.p : LAYC.l; const { disc, bet: B, bal: F } = CUR; bpk = B.w / BODY.bet;
  for (const [k, [x, y, r]] of Object.entries(disc)) { const sp = ctlS[k]; sp.scale.set(2 * r / BODY[k]); sp.position.set(x, y); sp.baseK = sp.scale.x; const L = ctlL[k]; if (L) { L.style.fontSize = r * 0.42; L.style.stroke = { color: 0xb02050, width: r * 0.14, join: 'round' }; L.position.set(x, y + r * 1.0 + r * 0.38); } }
  betPl.scale.set(bpk); betPl.position.set(B.x, B.y); balFd.scale.set(F.w / BODY.balp); balFd.position.set(F.x, F.y);
  balLb.style.fontSize = F.w * 0.1; balLb.style.stroke = { color: 0xb02050, width: F.w * 0.026, join: 'round' }; balLb.position.set(F.x, F.y - F.w * (p ? 0.40 : 0.325)); betLb.style.fontSize = B.w * 0.09; betLb.style.stroke = { color: 0xb02050, width: B.w * 0.022, join: 'round' }; betLb.position.set(B.x, B.y - B.w * (p ? 0.27 : 0.205));
  const bt = {}; for (const [k, [x, y, r]] of Object.entries(disc)) bt[k] = [x, y, r * 1.1];
  bt.minus = [B.x - B.w * 0.5 + B.w * 0.133, B.y, B.w * 0.095]; bt.plus = [B.x - B.w * 0.5 + B.w * 0.896, B.y, B.w * 0.095];
  BTN = bt;
}
const pressT = {};
function ctlTick(t) {
  for (const [k, sp] of Object.entries(ctlS)) { const u = pressT[k] === undefined ? 9 : (performance.now() - pressT[k]) / 1000; let m = 1; if (u < 0.09) m = 1 - 0.1 * (u / 0.09); else if (u < 0.6) m = 0.9 + 0.1 * (1 - Math.exp(-(u - 0.09) * 20)) + 0.07 * Math.sin((u - 0.09) * 24) * Math.exp(-(u - 0.09) * 9); else m = 1;
    if ((k === 'turbo' && turbo) || (k === 'auto' && auto)) { m *= 1.05; sp.tint = 0xffe08a; } else sp.tint = 0xffffff; sp.scale.set(sp.baseK * m); }
  for (const [k, sp] of [['bet', betPl]]) { const u = pressT.bet === undefined ? 9 : (performance.now() - pressT.bet) / 1000; sp.scale.set(bpk * (u < 0.12 ? 1 + 0.03 * Math.sin(u / 0.12 * Math.PI) : 1)); }
}
const balP = numberText('dk'); ui.addChild(balN, betN, balP);
let BTN = {}, NUMS = null;
function applyLayout(p) {
  portrait = p; DW = p ? 850 : 2560; DH = p ? 1624 : 1440; arrange(p);
  const place = (sp, x, y, w) => { sp.scale.set(w / sp.texture.width); sp.position.set(x, y); };
  bar.visible = false; ctl.visible = true; balP.visible = true; balN.visible = false; bgL.visible = !p; if (REPLAY) { ctl.visible = false; balP.visible = false; }
  BW = DW; kb = 1; barH = p ? 0 : 307; bar.position.set(0, 0); placeControls(p);
  K = (DH - barH + 36) / 1109; if (!p) { K *= ZOOM; WX = DW / 2 - 1212 * K; WY = DH * ZOOMY - 544 * K; } else { WX = 0; WY = 0; } world.scale.set(K);
  if (p) { place(title, 215, 8, 420); place(badge, 10, 12, 176); billW = 188; place(billSign, 652, 150, billW); winW = 240; place(winSign, 305, 1000, winW); }
  else { place(title, 30, 24, 470); place(badge, 60, 520, 330); billW = 350; place(billSign, 2170, 30, billW); winW = 400; place(winSign, 2130, 830, winW); }
  NUMS = { bal: [CUR.bal.x, CUR.bal.y + CUR.bal.w * 0.0, CUR.bal.w * (p ? 0.17 : 0.16), CUR.bal.w * 0.78], bet: [CUR.bet.x, CUR.bet.y + CUR.bet.w * 0.01, CUR.bet.w * 0.13, CUR.bet.w * 0.42], banW: p ? 780 : 1040, banTop: p ? 300 : 30 };
  dimmer.clear().rect(0, 0, DW, DH).fill(0x1a0a10);
  if (typeof buildSplash === 'function') { buildSplash(p); }
  fit();
}

// ---------- money and state ----------
const fmt = v => money(v);
const BETS = AUTH ? AUTH.config.betLevels.map(v => v / API) : [0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100];
let lossN = 0, bet = AUTH ? (AUTH.config.defaultBetLevel || API) / API : REP ? amountParam() : 1, bi = Math.max(0, BETS.indexOf(bet)), balance = AUTH ? AUTH.balance.amount / API : 1000, turbo = false, shownBill = 1, shownWin = 0;
let clock = 0, round = null, deckPos = 0, seenCut = false, auto = 0;
const REPLAY = NET ? REPLAY_NET : Q.has('replay'); const PICKN = NET ? null : (Q.get('book') ?? Q.get('replay')); const pickFor = m => PICKN ? (BKS[m].pick[PICKN] ?? +PICKN) : null;

// ---------- one round -> acts ----------
const FPS = 24;
// her_cut frame indices: wind 0-22, hold 23-42, outro 43-54, rest 55-62. A chained cut raises the saw again (43-47), plunges (14-22) and holds (23-32).
const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
function buildBoard(ev, t0, ctx) {                                  // one board (a paid spin or one free spin) -> acts
  const rate = turbo ? 1.6 : 1, fd = 1 / FPS / rate;
  const R = { acts: [], t0, bet, bonus: ctx.bonus || null, n: ctx.n || 0, of: ctx.of || 0, baseTotal: ctx.total, preSplit: ctx.split || new Set() };
  let t = t0;
  const rev = ev.find(e => e.type === 'reveal'); R.board = rev.board;
  const stagger = turbo ? 0.07 : 0.2, spin = turbo ? 0.45 : 0.85, settle = 0.42;
  R.spin = { t0: t, stop: [0, 1, 2, 3, 4].map(c => t + spin + c * stagger), settle };
  t = R.spin.stop[4] + settle + 0.15; R.land = t;
  const cuts = ev.filter(e => e.type === 'cut'); const nS = [...R.board].filter(c => c === 'S').length;
  let bill = 1, wins = ev.filter(e => e.type === 'win'), splitCells = new Set(), wild = new Set(), lastToy = null;
  R.bills = [];
  let first = true, hitEndFrame = 0;
  for (const e of ev) {
    if (e.type === 'cut') {
      const chain = !first, last = e === cuts[cuts.length - 1]; const toy = NAME[e.asset];
      let frames, hit0;
      if (!chain) { frames = [...range(0, 22), ...range(23, last ? 42 : 32)]; hit0 = 23; }
      else { frames = [...range(43, 47), ...range(14, 22), ...range(23, last ? 42 : 32)]; hit0 = 14; }
      if (last) frames.push(...range(43, 62));
      const dur = frames.length * fd, full = !!e.full || (!seenCut && first);
      const act = { kind: 'cut', t0: t, t1: t + dur, fd, frames, hit0, toy, cells: e.cells, bill: e.bill, full, chain, tHit: t + (hit0 + 2) * fd, idx: first ? 0 : 1 };
      if (first) { act.cast = full ? 'cast_full' : 'cast_short'; } R.acts.push(act);
      R.bills.push({ t: act.tHit, v: e.bill }); for (const c of e.cells) splitCells.add(c);
      t = act.t1 - (last ? 0 : 0); first = false; seenCut = true;
    } else if (e.type === 'grab') {
      const act = { kind: 'grab', t0: t, t1: t + 0.6, cells: e.cells }; R.acts.push(act); t = act.t1;
    } else if (e.type === 'win') {
      const x = e.amount / 100, tier = x >= 75 ? 3 : x >= 20 ? 2 : x >= 5 ? 1 : 0, dur = (turbo ? 0.7 : 1.2) + tier * 0.9;
      const segT = turbo ? 0.42 : 0.85, lead = (e.lines.length > 1 ? e.lines.length : 1) * segT;       // each line shown on its own first, with its own amount
      const act = { kind: 'win', t0: t, t1: t + lead + dur + (tier ? 1.2 : 0.4), count: dur, lead, segT, prior: (e.total - e.amount) / 100 * bet, amount: e.amount, lines: e.lines, tier, x, total: e.total, bill: e.bill };
      R.acts.push(act); t = act.t1;
    }
  }
  R.cutActs = R.acts.filter(a => a.kind === 'cut');
  // the reaction after a big win: she crows, the dog hops; two summonses on the board: the dog hides
  const winAct = R.acts.find(a => a.kind === 'win');
  if (winAct && winAct.tier >= 2) { R.react = { kind: 'triumph', t0: winAct.t0 + winAct.lead + 0.2, t1: winAct.t0 + winAct.lead + 0.2 + 61 * fd * 2 }; t = Math.max(t, R.react.t1); }
  else if (winAct && !R.cutActs.length) { R.react = { kind: 'cheer', t0: winAct.t0 + winAct.lead * 0.5, t1: winAct.t0 + winAct.lead * 0.5 + 61 * fd * 2 }; t = Math.max(t, R.react.t1); }
  else if (nS === 2 && !turbo) { R.react = { kind: 'oneaway', t0: R.land, t1: R.land + 61 * 2 / FPS }; t = Math.max(t, R.react.t1); }
  else if (!winAct && !R.cutActs.length && !turbo && (lossN++ % 2 === 0)) { R.react = { kind: 'sigh', t0: R.land + 0.2, t1: R.land + 0.2 + 121 / FPS / 2 }; t = Math.max(t, R.react.t1); }
  R.end = t + 0.1; R.t1 = R.end;
  return R;
}
const COSTS = { BASE: 1, RETAINER: 2, DOG: 3, SERVED: 8, MUST_GO: 10, HE_GRABS: 12, COURT: 80, PAPERS: 115, HOUSE: 150, SCORCHED: 400 };
if (REP) { const m = [String(REP.mode || '').toUpperCase(), modeParam()].find(k => COSTS[k]); if (m) MODE = m; }
// one round = boards (the paid spin, then each free spin) with title cards, the scatter flip and the gavel between them
function buildRound(book) {
  const ev = book.e, mode = book.mode || 'BASE', fd = 1 / FPS / (turbo ? 1.6 : 1);
  const R = { id: book.id, mode, m: book.m, bet, cost: COSTS[mode], segs: [], over: [], bills: [{ t: 0, v: 1 }], t0: clock, total: book.m / 100 * bet };
  let t = clock, i = 0, ctx = { total: 0, bonus: null, split: new Set() }, bonus = null;
  const take = () => { const g = []; g.push(ev[i++]); while (i < ev.length && !['reveal', 'bonusTrigger', 'bonusStart', 'freeSpin', 'bonusEnd', 'papers', 'end'].includes(ev[i].type)) g.push(ev[i++]); return g; };
  while (i < ev.length) {
    const e = ev[i];
    if (e.type === 'papers') { R.over.push({ kind: 'papers', t0: t, t1: t + 2.2, picked: e.picked }); t += 2.2; i++; }
    else if (e.type === 'bonusTrigger') { R.over.push({ kind: 'flip', t0: t + 0.2, t1: t + 2.0, bonus: e.bonus }); t += 2.2; i++; }
    else if (e.type === 'bonusStart') {
      bonus = e.bonus; ctx.bonus = bonus; ctx.of = e.spins; ctx.split = new Set(e.split || []); i++;
      R.bills.push({ t, v: e.bill }); R.over.push({ kind: 'title', t0: t, t1: t + (turbo ? 2.2 : 3.4), bonus }); R.sceneAt = R.sceneAt || []; R.sceneAt.push({ t: t + 0.6, scene: bonus === 'COURT' ? 'court' : 'house' }); t += turbo ? 2.2 : 3.4;
    }
    else if (e.type === 'freeSpin') { ctx.n = e.n; i++; }
    else if (e.type === 'bonusEnd') { R.over.push({ kind: 'gavel', t0: t + 0.2, t1: t + 5.2, bonus: e.bonus, amount: e.amount, bill: e.bill }); R.sceneAt = R.sceneAt || []; R.sceneAt.push({ t: t + 5.0, scene: 'base' }); t += 5.4; i++; }
    else if (e.type === 'end') i++;
    else if (e.type === 'reveal') {
      const g = take(); const seg = buildBoard(g, t, ctx); R.segs.push(seg);
      for (const b of seg.bills) R.bills.push(b);
      const w = g.filter(x => x.type === 'win').pop(); if (w) ctx.total = w.total;
      if (bonus && bonus !== 'COURT') for (const x of g) if (x.type === 'cut') ctx.split = new Set([...ctx.split, x.asset]);
      t = seg.end;
    } else i++;
  }
  R.end = t + 0.1; R.cutActs = R.segs.flatMap(s => s.cutActs);
  return R;
}
const segAt = (R, t) => { if (!R) return null; let s = R.segs[0]; for (const x of R.segs) if (t >= x.t0) s = x; return s; };
// board cells -> what is shown at time t
function boardAt(R, t) {
  const cells = []; for (let i = 0; i < 20; i++) cells.push({ ch: R.board[i], mode: R.preSplit.has(R.board[i]) && t >= R.land - 0.2 ? 'split' : 'whole', k: 99 });
  for (const a of R.acts) {
    if (a.kind === 'cut' && t >= a.tHit) for (const c of a.cells) cells[c] = { ch: R.board[c], mode: 'split', k: Math.floor((t - a.tHit) * FPS) };
    if (a.kind === 'grab' && t >= a.t0 + 0.15) for (const c of a.cells) cells[c] = { ch: 'W', mode: 'wild', k: Math.floor((t - a.t0 - 0.15) * FPS) };
  }
  return cells;
}
const lineCells = (R, ln) => { const set = new Set(); const [sym, reels] = ln; for (let c = 0; c < reels; c++) for (let r = 0; r < 4; r++) { const i = c * 4 + r; if (R.board[i] === sym || (cellsWildOf(R).has(i) && c > 0)) set.add(i); } return set; };
// the win moment on the reels: which cells are lit, how long they have been lit, and which line's amount is showing
function winState(R, t) {
  const w = R.acts.find(a => a.kind === 'win'); if (!w || t < w.t0) return null; const u = t - w.t0;
  if (u < w.lead) { const k = Math.min(w.lines.length - 1, Math.floor(u / w.segT)); return { cells: lineCells(R, w.lines[k]), lu: u - k * w.segT, line: w.lines[k], k, w }; }
  return { cells: winCells(R), lu: u - w.lead + 0.3, line: null, w };
}
const popK = (lu, c) => { lu -= c * 0.035; if (lu < 0) return 1; if (lu < 0.08) return 1 - 0.07 * lu / 0.08; if (lu < 0.3) return 0.93 + 0.27 * Math.sin((lu - 0.08) / 0.22 * Math.PI / 2); return 1.06 + 0.14 * Math.exp(-(lu - 0.3) * 4.5) * Math.cos((lu - 0.3) * 14) + 0.015 * Math.sin(lu * 6 + c); };
// every picture wins in its own way: anticipation squash, launch, its own signature move, settle (lu = seconds lit, c = reel for the stagger)
const WINMOVE = {
  H: (u, w) => ({ sy: 1 - 0.1 * Math.sin(w * 2) , sx: 1 + 0.08 * Math.sin(w * 2), dy: -26 * Math.abs(Math.sin(u * 7)) * Math.exp(-u * 0.9), rot: 0.03 * Math.sin(u * 14) }),
  C: (u, w) => ({ dx: 10 * Math.sin(u * 55) * Math.exp(-u * 1.2), sx: 1 + 0.06 * Math.sin(u * 8), rot: -0.07 * Math.min(1, u * 5) * Math.exp(-u * 0.6) + 0.015 * Math.sin(u * 40) }),
  R: (u, w) => ({ sx: Math.cos(u * 7) * 0.35 + 0.65 + 0.35 * Math.exp(-u), dy: -14 * Math.sin(u * 5) ** 2, sy: 1 + 0.05 * Math.sin(u * 10) }),
  G: (u, w) => ({ rot: 0.34 * Math.sin(u * 9) * Math.exp(-u * 0.5), dy: -10 * Math.abs(Math.sin(u * 9)) }),
  B: (u, w) => ({ rot: 0.26 * Math.sin(u * 8) * Math.exp(-u * 0.45), dy: -8 * Math.abs(Math.sin(u * 8)) }),
  T: (u, w) => ({ sx: 1 + 0.05 * Math.sin(u * 34) * Math.exp(-u * 0.8), sy: 1 + 0.05 * Math.sin(u * 30 + 1) * Math.exp(-u * 0.8), dy: -6 * Math.abs(Math.sin(u * 6)), flash: 0.5 + 0.5 * Math.sin(u * 26) }),
  P: (u, w) => ({ rot: 0.22 * Math.sin(u * 12) * Math.exp(-u * 0.7) + 0.1 * Math.min(1, u * 3), dy: -34 * Math.abs(Math.sin(u * 6.5)) * Math.exp(-u * 0.5) }),
  D: (u, w) => ({ dy: -46 * Math.abs(Math.sin(u * 8)) * Math.exp(-u * 0.5), rot: 0.16 * Math.sin(u * 16), sy: 1 + 0.09 * Math.cos(u * 16) }),
  A: (u, w) => ({ rot: 0.12 * Math.sin(u * 9) * Math.exp(-u * 0.4), dy: -14 * Math.abs(Math.sin(u * 7)) }),
  K: (u, w) => ({ rot: -0.12 * Math.sin(u * 9) * Math.exp(-u * 0.4), dy: -14 * Math.abs(Math.sin(u * 7.5)) }),
  Q: (u, w) => ({ sx: 1 + 0.08 * Math.sin(u * 12), sy: 1 - 0.08 * Math.sin(u * 12), dy: -12 * Math.abs(Math.sin(u * 7)) }),
  J: (u, w) => ({ rot: 0.14 * Math.sin(u * 8.5 + 1) * Math.exp(-u * 0.4), dy: -14 * Math.abs(Math.sin(u * 7)) }),
  S: (u, w) => ({ rot: -0.3 * Math.max(0, Math.sin(u * 10)), dy: 0 }),
};
function winMove(ch, lu, c) { const u = Math.max(0, lu - c * 0.035 - 0.08), f = WINMOVE[ch]; if (!f) return {}; const fade = Math.min(1, u * 6); const m = f(u, u); const o = { sx: 1, sy: 1, dx: 0, dy: 0, rot: 0, flash: 0, ...m }; return { sx: 1 + (o.sx - 1) * fade, sy: 1 + (o.sy - 1) * fade, dx: o.dx * fade, dy: o.dy * fade, rot: o.rot * fade, flash: o.flash }; }
const winCells = R => { const w = R.acts.find(a => a.kind === 'win'); if (!w) return null; const set = new Set();
  for (const [sym, reels] of w.lines) for (let c = 0; c < reels; c++) for (let r = 0; r < 4; r++) { const ch = R.board[c * 4 + r], i = c * 4 + r; if (ch === sym || (cellsWildOf(R).has(i) && c > 0)) set.add(i); }
  return set; };
const cellsWildOf = R => { const s = new Set(); for (const a of R.acts) if (a.kind === 'grab') for (const c of a.cells) s.add(c); return s; };

// ---------- drawing ----------
const ease = (x, p = 3) => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), p);
const backOut = x => { x = Math.min(1, Math.max(0, x)); const c1 = 1.9, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
const HALF = { gap: [6, 26, 20, 22], tilt: [0, 9, 4, 6] };

const rowY = row => { const r = Math.floor(row), f = row - r, at = k => k < 0 ? cellBot(0) + k * PITCH : k > 3 ? cellBot(3) + (k - 3) * PITCH : cellBot(k); return at(r) + (at(r + 1) - at(r)) * f; };
const spinPos = (R, c, t) => {         // reel position in rows: constant speed, then it settles on a whole number with a small bounce
  const sp = R.spin, st = sp.stop[c], v = 18, run = Math.min(t - sp.t0, st - sp.t0), ramp = Math.min(1, run / 0.12);
  const dip = run < 0.2 ? -0.42 * Math.sin(Math.min(run / 0.2, 1) * Math.PI) : 0;     // anticipation: the reel is pulled back before it goes
  const p0 = v * (run - 0.06 * ramp) + dip;
  if (t < st) return { p: p0, spinning: true, vk: ramp };
  const end = Math.ceil(p0 + 4.3), u = (t - st) / sp.settle;
  return { p: p0 + (end - p0) * backOut(u), end, spinning: u < 1, settled: u >= 1, vk: Math.max(0, 1 - u * 2.4), u };
};
let ACTIVE = null;
function drawBoard(R, t) {
  const cells = R ? boardAt(R, t) : null;
  const WS = R && !(ACTIVE && (ACTIVE.kind === 'flip' || ACTIVE.kind === 'title' || ACTIVE.kind === 'papers')) ? winState(R, t) : null, wc = WS ? WS.cells : null, inWin = !!WS;
  const colAt = [true, true, true, true, true];
  for (let c = 0; c < 5; c++) {
    const sp = R && t >= R.spin.t0 ? spinPos(R, c, t) : null, at = !sp || sp.settled; colAt[c] = at;
    for (let i = 0; i < 6; i++) {
      const s = pool[c * 6 + i]; s.visible = true; s.alpha = 1; s.tint = 0xffffff; let ch, y, r0, pk = 1;
      if (at) {
        if (i >= 4) { s.visible = false; continue; }
        if (cells && cells[c * 4 + i].mode !== 'whole') { s.visible = false; continue; }
        ch = R ? R.board[c * 4 + i] : IDLE_BOARD[c * 4 + i]; y = cellBot(i); r0 = i;
        if (inWin && !wc.has(c * 4 + i)) { s.alpha = 0.42; s.tint = 0x998080; } else if (inWin) pk = popK(WS.lu, c);
      } else {
        const fl = Math.floor(sp.p), j = fl + 1 - i, row = sp.p - fl - 1 + i;
        ch = sp.end !== undefined && j >= sp.end - 3 && j <= sp.end ? R.board[c * 4 + (sp.end - j)] : rndSym(c, j);
        y = rowY(row); r0 = Math.max(0, Math.min(3, Math.round(row))); s.alpha = 0.97;
      }
      fitSym(s, NAME[ch], c, r0, pk); s.position.set(cellX(c), y - (pk - 1) * 60); s.rotation = 0; s.pivot.set(0, 0);
      if (!at) { const vk = sp.vk || 0, ul = sp.u === undefined ? 0 : sp.u;                         // speed stretch while turning, squash and rebound when the reel lands
        s.scale.y *= 1 + 0.34 * vk; s.scale.x *= 1 - 0.07 * vk;
        if (sp.u !== undefined && ul < 0.5) { const q = Math.sin(ul / 0.5 * Math.PI) * 0.09; s.scale.y *= 1 - q; s.scale.x *= 1 + q * 0.7; } }
      if (at && inWin && wc.has(c * 4 + i)) { const m = winMove(ch, WS.lu, c), bx = s.scale.x, by = s.scale.y; s.scale.set(bx * m.sx, by * m.sy); s.position.x += (m.dx || 0); s.position.y += (m.dy || 0); s.rotation = m.rot || 0; if (m.flash) s.tint = m.flash > 0.5 ? 0xffffff : 0xcfe0ff; }
    }
  }
  for (let c = 0; c < 5; c++) { const sp = R && t >= R.spin.t0 ? spinPos(R, c, t) : null, k = sp && !sp.settled ? sp.vk || 0 : 0;
    if (k > 0.05) { colBlur[c].strengthY = 14 * k; colBlur[c].strengthX = 0; cols[c].filters = [colBlur[c]]; } else if (cols[c].filters) cols[c].filters = null; }
  halves.forEach(h => { h[0].visible = h[1].visible = false; });
  if (!cells) return;
  for (let i = 0; i < 20; i++) {
    const cc = cells[i]; if (cc.mode === 'whole') continue; const c = Math.floor(i / 4), r = i % 4, h = halves[i]; if (!colAt[c]) continue;   // a reel still turning shows no sawn halves (they hung on over the spinning symbols)
    if (cc.mode === 'split') {
      const nm = NAME[cc.ch], L = T[`half_${nm}_l`], Rr = T[`half_${nm}_r`]; if (!L) continue; const k = Math.min(cc.k, 3);
      const s = Math.min((cellH(r) - 10) / L.height, (cellW(c) - 22) / (L.width + Rr.width)), gap = HALF.gap[k], tilt = HALF.tilt[k];
      const hp = inWin && wc.has(i) ? popK(WS.lu, c) : 1, pop = s * hp * (cc.k < 3 ? 1 + 0.1 * (1 - cc.k / 3) : 1), mid = cellX(c), by = cellBot(r), dim = inWin && !wc.has(i);
      h[0].texture = L; h[1].texture = Rr; h[0].scale.set(pop); h[1].scale.set(pop); h[0].anchor.set(0, 1); h[1].anchor.set(1, 1);
      h[0].position.set(mid - gap / 2 - L.width * s, by); h[0].rotation = -tilt * Math.PI / 180;
      h[1].position.set(mid + gap / 2 + Rr.width * s, by); h[1].rotation = tilt * Math.PI / 180;
      h[0].alpha = h[1].alpha = dim ? 0.42 : 1; h[0].tint = h[1].tint = dim ? 0x998080 : 0xffffff; h[0].visible = h[1].visible = true;
    } else {                                   // his turn: the halves become wild
      const w = T['sym_wild']; h[0].texture = w; h[0].anchor.set(0.5, 1); h[0].visible = true; h[1].visible = false; h[0].rotation = 0;
      const f = Math.min((cellH(r) - 10) / w.height, (cellW(c) - 14) / w.width) * (cc.k < 6 ? 0.9 + 0.3 * Math.sin(cc.k / 6 * Math.PI) : 1);
      h[0].scale.set(f); h[0].position.set(cellX(c), cellBot(r)); h[0].alpha = 1; h[0].tint = 0xffffff;
    }
  }
}
function drawChip(R, t) {                   // the amount of the line being shown, written on the reels over its symbols
  const WS = R && !(ACTIVE && (ACTIVE.kind === 'flip' || ACTIVE.kind === 'title' || ACTIVE.kind === 'papers')) ? winState(R, t) : null; if (!WS || !WS.line) { chip.visible = false; return; }
  let sx = 0, sy = 0, n = 0, maxc = 0; for (const i of WS.cells) { const c = Math.floor(i / 4), r = i % 4; sx += cellX(c); sy += cellBot(r) - cellH(r) / 2; n++; maxc = Math.max(maxc, c); }
  const u = Math.min(1, WS.lu / 0.22), k = 0.3 + 0.7 * (1 - Math.pow(1 - u, 3)) + 0.08 * Math.sin(u * Math.PI);
  const val = WS.line[3] * WS.w.bill / 100 * R.bet; chipN.set(fmt(val), 0, 2, 50, 200);
  chip.position.set(sx / n, sy / n); chip.scale.set(k * 1.0); chipBg.alpha = 0.97; chip.visible = true;
}
const IDLE_BOARD = 'HAHRKQTAPDQJRTBHDPJG';

function drawToy(R, t) {
  toyS.visible = toyL.visible = toyR.visible = false; sparkS.visible = false; debris.forEach(d => d.visible = false);
  standS.visible = false; flagN.visible = false;
  if (!R) return 0;
  // which cut act owns this moment? the last one that has started; its toy stays (halves, debris) until the next cut begins
  let act = null; for (const a of R.cutActs) if (t >= a.t0) act = a; if (!act) return 0;
  const k = Math.floor((t - act.t0) / act.fd), i = Math.min(k, act.frames.length - 1), hit = t >= act.t1 ? 90 + 0 : i - act.hit0;
  const nm = act.toy; const CX = META.CX, BYY = META.BY - FY, CUTX = META.CUTX + FX;
  const tex = T['toy_' + nm]; let hitNow = hit;
  // on a slow connection the saw video can be late: never split the toy before the frame where the blade goes through has really been shown
  if (!CAP && hitNow >= 0 && hitNow < 90 && t < act.t1 + 0.35 && VID.her_cut && VID.her_cut.shown >= 0 && VID.her_cut.shown < 23) hitNow = -1;
  if (hitNow < 0) {
    const jolt = (CL.cut[act.frames[i]].n >= 105) ? (CL.cut[act.frames[i]].n % 4 < 2 ? 3 : -3) : 0;
    toyS.texture = tex; toyS.position.set(CX + FX + jolt, BYY); toyS.visible = true;
    const fr = act.frames[i]; const nn = CL.cut[fr].n;
    if (nn >= 105 && CL.tip[nn] !== undefined && CL.tip[nn] > (BYY + FY - tex.height) + 6) { sparkS.texture = T['spark_' + (Math.floor(nn / 2) % 3)]; sparkS.position.set(CUTX, BYY - tex.height); sparkS.visible = true; }
  } else {
    const kk = Math.min(hitNow, 6), gap = [4, 14, 34, 50, 58, 62, 62][kk], tilt = [0, 2, 7, 11, 13, 14, 14][kk];
    const L = T['toyl_' + nm], Rr = T['toyr_' + nm];
    toyL.texture = L; toyR.texture = Rr; toyL.visible = toyR.visible = true;
    toyL.position.set(CUTX - gap / 2 - L.width, BYY); toyL.rotation = -tilt * Math.PI / 180;
    toyR.position.set(CUTX + gap / 2 + Rr.width, BYY); toyR.rotation = tilt * Math.PI / 180;
    if (hitNow < 6) { const kq = [0, 1, 2, 1, 2, 3][hitNow], jx = [0, 0, 0, 10, -8, 0][hitNow]; sparkS.texture = T['spark_' + kq]; sparkS.position.set(CUTX + 6 + jx, META.SPARK_Y - FY); sparkS.visible = true; }
    const D = DEB[nm]; D.forEach((p, q) => { const tt = hitNow - p.born; if (tt < 0) return; const st = p.states[Math.min(tt, p.states.length - 1)]; const ds = debris[q]; ds.texture = T[`deb_${nm}_${q}`]; ds.position.set(st[0] + FX, st[1] - FY); ds.rotation = -st[2] * Math.PI / 180; ds.visible = true; });
  }
  return hit;
}

const REV = [0, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 21, 21, 20, 18, 16, 14, 12, 10, 8, 6, 4, 2, 0];
function setHer(R, t) {
  let vid = 'her_rest', f = Math.floor(t * FPS) % 48, upFront = false, standOn = true, cast = 'cast_idle', cf = Math.floor(t * FPS) % 48;
  if (R) {
    for (const a of R.cutActs) if (t >= a.t0 && t < a.t1 + 1e-6) {
      const k = Math.min(Math.floor((t - a.t0) / a.fd), a.frames.length - 1); vid = 'her_cut'; f = a.frames[k]; standOn = false;
      upFront = CL.cut[f].n >= 73;
    }
    for (const a of R.cutActs) if (a.cast && t >= a.t0) { const k = Math.floor((t - a.t0) * FPS); if (k < 63) { cast = a.cast; cf = k; } }
    if (R.react && t >= R.react.t0 && t < R.react.t1) {
      const k = Math.min(60, Math.floor((t - R.react.t0) * FPS / 2));
      if (R.react.kind === 'cheer') { vid = 'her_cheer'; f = k; }
      else if (R.react.kind === 'sigh') { vid = 'her_sigh'; f = Math.min(120, Math.floor((t - R.react.t0) * FPS * 2)); cast = 'cast_gloat'; cf = f; }   // she sighs, he and the dog gloat
      else if (R.react.kind === 'triumph') { if (!R.cutActs.some(a => t >= a.t0 && t < a.t1)) { vid = 'her_cheer'; f = k; } cast = 'cast_triumph'; cf = k; }
      else cast = 'cast_oneaway', cf = k;
    }
  }
  // (no saw rev on spin press any more: a wind-up over an empty stand read as sawing nothing)
  if (ACTIVE && ACTIVE.kind === 'gavel') { const k = Math.min(60, Math.floor((t - ACTIVE.t0) * FPS / 2)); vid = 'her_cheer'; f = k; cast = 'cast_triumph'; cf = k; }
  showVideo('her', vid, f); showVideo('cast', cast, cf);
  const m = meshes[vid]; if (m) { m.front.visible = upFront; m.top.visible = !portrait; }
  const cm = meshes[cast]; if (cm) { cm.groom.visible = false; cm.groomP.visible = true; eyeSpr.visible = cast === 'cast_idle' || cast === 'cast_short'; if (cm.dogF) cm.dogF.visible = false; }
  dogStill.visible = false;          // no dog (Dave, 16 Dec): the cash pile on the floor is the prize
  { const ph = t * 2.3, bounce = Math.max(0, Math.sin(t * 2.0 + 0.5)); const hop = Math.pow(bounce, 6);          // breath all the time, a small happy bounce every ~3 s
    dogStill.scale.set(DK * (1 - 0.006 * Math.sin(ph) - 0.03 * hop), DK * (1 + 0.012 * Math.sin(ph) + 0.05 * hop)); dogStill.rotation = 0.012 * Math.sin(t * 0.9) + 0.02 * hop * Math.sin(t * 6);
    dogStill.y = DBx[2] - FY + (505 + 198) * DK - 7 * hop; }
  standS.visible = vid !== 'her_cut';
  groomLife(R, t);
}
// he is not a statue: he breathes and shifts his weight, and every blade that goes through a toy makes him flinch away from her (code motion on top of the clip)
const GPX = grR[0] + grR[2] * 0.5, GPY = 1010;
const smooth = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
function groomLife(R, t) {
  // planted: his feet and the plinth never move. He breathes (chest fills, shoulders and head rise, then a slower breath out), and only a blade or her win jolts him
  let rot = 0, sy = 1, sx = 1, dx = 0, dy = 0;
  if (R) for (const a of R.acts) if (a.kind === 'cut' && t >= a.tHit && t < a.tHit + 0.9) {
    const k = (t - a.tHit), e = Math.exp(-5.5 * k), w = Math.cos(k * 17);
    rot += 0.025 * e * w; dx += 5 * e * w; sy *= 1 - 0.02 * e * Math.abs(w); dy += 3 * e * Math.max(0, w);
  }
  if (R && R.react && t >= R.react.t0 && t < R.react.t1 && R.react.kind !== 'sigh') { const k = t - R.react.t0, e = Math.exp(-2 * k); rot += 0.015 * e * Math.sin(k * 11); dy -= 4 * e * Math.abs(Math.sin(k * 9)); }
  castGroomP.pivot.set(GPX, GPY); castGroomP.position.set(GPX + dx, GPY + dy); castGroomP.rotation = rot; castGroomP.scale.set(sx, sy);
  // the head: a slow glance now and then, "no, no, no" on every blade hit, a nod when she wins, and an eye roll about every seven seconds
  let hr = 0, hdy = 0;
  const per = t % 7.3; if (per > 3.6 && per < 6.2) hr += 0.045 * Math.sin((per - 3.6) / 2.6 * Math.PI);
  if (R) for (const a of R.acts) if (a.kind === 'cut' && t >= a.tHit + 0.1 && t < a.tHit + 1.5) { const k = t - a.tHit - 0.1; hr += 0.075 * Math.exp(-2.2 * k) * Math.sin(k * 19); }
  if (R && R.react && t >= R.react.t0 && t < R.react.t1 && R.react.kind !== 'sigh') { const k = t - R.react.t0; hdy += 6 * Math.exp(-2 * k) * Math.sin(k * 8); }
  const p = (t % 3.6) / 3.6, br = p < 0.4 ? smooth(p / 0.4) : 1 - smooth((p - 0.4) / 0.6), CX = NECK[0], NY0 = NECK[1];
  const bend = (x, y) => {
    const up = smooth((730 - y) / 210), chest = Math.exp(-Math.pow((y - 545) / 100, 2));
    let X = x + (x - CX) * 0.055 * br * chest, Y = y - 9 * br * up;
    const w = smooth((470 - y) / 60) * (1 - smooth((Math.abs(x - CX) - 105) / 70));
    if (w > 0) { const th = hr * w, c = Math.cos(th), sn = Math.sin(th), ox = X - CX, oy = Y - NY0; X = CX + ox * c - oy * sn; Y = NY0 + ox * sn + oy * c + hdy * w; }
    return [X, Y];
  };
  for (const [n, m] of Object.entries(meshes)) if (n.startsWith('cast') && m.groomP.visible) {
    const g = m.groomP, buf = g.geometry.getBuffer('aPosition'), d = buf.data;
    for (let i = 0; i < g.base.length; i += 2) { const [X, Y] = bend(g.base[i], g.base[i + 1]); d[i] = X; d[i + 1] = Y; }
    buf.update();
  }
  { const ex = 1672 + 31.67 * 1.2467, ey = 248.33 * 1.2488, [X, Y] = bend(ex, ey); eyeSpr.position.set(X, Y); eyeSpr.rotation = hr; }
  const q = (t + 1.4) % 7.3, roll = q < 1.5 ? Math.min(1, q / 0.18) * Math.min(1, (1.5 - q) / 0.3) : 0;
  eyeSpr.alpha = roll;
  if (typeof window !== 'undefined') window.__dbg = { roll, vis: eyeSpr.visible, hr };
}

function layoutNumbers() {
  const bs = billSign, bw = billW, bh = bs.texture.height * bs.scale.y;
  billN.set('x' + shownBill, bs.x + .5 * bw, bs.y + .575 * bh, .22 * bh, .5 * bw);
  const wh = winSign.texture.height * winSign.scale.y;
  winN.set(shownWin.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }), winSign.x + .5 * winW, winSign.y + .625 * wh, .17 * wh, .66 * winW);
  modalTick(); balP.set(fmt(balance), BX(NUMS.bal[0]), BY(NUMS.bal[1]), NUMS.bal[2] * kb, NUMS.bal[3] * kb); ctlTick(); betN.set(fmt(bet), BX(NUMS.bet[0]), BY(NUMS.bet[1]), NUMS.bet[2] * kb, NUMS.bet[3] * kb);
  flagN.set('x' + shownBill, 0, 0, 56, 90); flagN.position.set(1123, 104); flagN.rotation = -0.09;
}

function draw(t) {
  const RR = round, R = segAt(RR, t) && t >= segAt(RR, t).t0 - 0.0001 ? segAt(RR, t) : null; let sx = 0, sy = 0;
  // the jolt of the bite
  if (R) for (const a of R.cutActs) if (t >= a.t0 && t < a.t1) { const hit = Math.floor((t - a.t0) / a.fd) - a.hit0; const S4 = [[0, 4], [-3, -2], [2, 1], [-1, 0]]; if (hit >= 0 && hit < 4) { sx = S4[hit][0]; sy = S4[hit][1]; } }
  if (portrait) cakeG.position.set(CAKE_AT[0] + sx * 0.8, CAKE_AT[1] + sy * 0.8); else world.position.set(WX + sx * K, WY + sy * K);
  ACTIVE = RR ? RR.over.find(o => t >= o.t0 && t < o.t1) : null; drawBoard(R, t); drawChip(R, t); setHer(R, t); drawToy(R, t);
  flagN.visible = true;
  // the bill and the win readout
  let b = 1, w = shownWin;
  if (RR) { for (const x of RR.bills) if (t >= x.t) b = x.v; w = R ? R.baseTotal / 100 * RR.bet : 0; const wa = R && R.acts.find(a => a.kind === 'win'); if (wa && t >= wa.t0) w = wa.prior + (wa.amount / 100 * R.bet) * ease(Math.max(0, t - wa.t0 - wa.lead) / wa.count, 2.2); if (t >= RR.end - 0.12) w = RR.total; }
  shownBill = b; shownWin = w;
  if (RR) {          // the heap only ever loses bundles: one per blade, kept from spin to spin, and it is filled again only for a fresh round of another mode, a new scene, or once it is empty
    const tr = RR.segs.flatMap(g => g.acts.filter(a => a.kind === 'cut').map(a => a.tHit)).sort((x, y) => x - y);
    if (RR !== curRR) { if (curRR) pileBase += curTotal; curRR = RR; curTotal = tr.length; if (RR.mode !== curMode || pileBase >= PILE.length) pileBase = 0; curMode = RR.mode; pileOff = 0; lastSc = 'base'; }
    let sc = 'base'; if (RR.sceneAt) for (const x of RR.sceneAt) if (t >= x.t) sc = x.scene;
    let cuts = 0; for (const x of tr) if (t >= x) cuts++;
    if (sc !== lastSc) { lastSc = sc; pileOff = pileBase + cuts; }
    const gone = Math.max(0, Math.min(PILE.length, pileBase + cuts - pileOff));
    PILE.forEach((o, j) => { o.s.visible = j >= gone; });
  }
  layoutNumbers(); setScene(RR, t); drawOver(RR, t);
  // win banner
  bannerHost.visible = false; dimmer.visible = false;
  if (R) { const wa = R.acts.find(a => a.kind === 'win'); if (wa && wa.tier > 0 && !(RR.over.some(o => o.kind === 'flip' && t >= o.t0 - 0.2 && t < o.t1)) && t >= wa.t0 + wa.lead && t < wa.t1 + 0.0) {
    const nm = ['sweet', 'settlement', 'cleaned'][wa.tier - 1], tx = T['ban_' + nm], u = (t - wa.t0 - wa.lead) / 0.35, out = Math.min(1, (wa.t1 - t) / 0.3);
    bannerS.texture = tx; const base = NUMS.banW / tx.width, fy = [0.68, 0.78, 0.73][wa.tier - 1];
    bannerHost.scale.set(base * (0.4 + 0.6 * backOut(u))); bannerHost.alpha = Math.min(1, u * 2) * Math.min(1, out * 1.5);
    bannerHost.position.set(DW / 2, NUMS.banTop + tx.height * base / 2); bannerHost.visible = true;
    bannerN.set(money(wa.amount / 100 * R.bet), 0, (fy - .5) * tx.height, tx.height * .13, tx.width * .4);
  } }
}

// ---------- sound: CC0 Kenney effects and one CC0 swing loop (see art/ART_SOURCES.md), mixed on one master gain ----------
const AC = new (window.AudioContext || window.webkitAudioContext)(), SB = {}, MASTER = AC.createGain(), MUSIC = AC.createGain(); MASTER.connect(AC.destination); MUSIC.connect(MASTER); MUSIC.gain.value = 0.55;
let muted = false;
const GAIN = { click: .7, spin: .6, land: .5, line: .55, coins: .6, big: .8, bonus: .8, title: .6, flip: .6, gavel: .9, cut_full: 1, cut_bite: 1 };
const loadSnd = (n, url) => fetch(url).then(r => r.arrayBuffer()).then(b => AC.decodeAudioData(b)).then(d => { SB[n] = d; }).catch(() => {});
for (const n of ['cut_full', 'cut_bite']) loadSnd(n, `./clips/${n}.m4a`);
for (const n of ['click', 'spin', 'land', 'line', 'coins', 'big', 'bonus', 'title', 'flip', 'gavel', 'music']) loadSnd(n, `./audio/${n}.m4a`);
function playSnd(n, rate = 1, vol = 1) { if (CAP || muted || !SB[n] || AC.state !== 'running') return; const s = AC.createBufferSource(), g = AC.createGain(); s.buffer = SB[n]; s.playbackRate.value = rate; g.gain.value = (GAIN[n] ?? 1) * vol; s.connect(g); g.connect(MASTER); s.start(); }
let musicOn = false;
function startMusic() { if (musicOn || CAP || !SB.music || AC.state !== 'running') return; musicOn = true; const s = AC.createBufferSource(); s.buffer = SB.music; s.loop = true; s.connect(MUSIC); s.start(); }
const duck = sec => { const t = AC.currentTime; MUSIC.gain.cancelScheduledValues(t); MUSIC.gain.setTargetAtTime(0.18, t, 0.05); MUSIC.gain.setTargetAtTime(0.55, t + sec, 0.4); };
const wake = () => { if (AC.state !== 'running') AC.resume().then(startMusic); else startMusic(); };
window.addEventListener('pointerdown', wake); window.addEventListener('keydown', e => { wake(); if (e.key === 'm' || e.key === 'M') { muted = !muted; MASTER.gain.value = muted ? 0 : 1; } });
function sounds(a, b) {                 // clock went from a to b: start what begins in between
  if (!round) return; const rate = turbo ? 1.6 : 1, cr = t => a < t && b >= t;
  for (const c of round.cutActs) { if (c.chain) { const t = c.tHit - 2 * c.fd; if (cr(t)) playSnd('cut_bite', rate); } else if (cr(c.t0)) playSnd('cut_full', rate); }
  for (const sg of round.segs) {
    if (cr(sg.spin.t0)) playSnd('spin', rate);
    if (cr(sg.land)) playSnd('land', rate);
    const w = sg.acts.find(x => x.kind === 'win');
    if (w) { for (let i = 0; i < Math.max(1, w.lines.length); i++) if (cr(w.t0 + i * w.segT)) { playSnd('line', 1 + 0.06 * i, 1); if (i === 0) playSnd('coins', rate); }
      if (w.tier > 0 && cr(w.t0 + w.lead)) { playSnd('big', 1, .6 + .15 * w.tier); duck(2.5); } }
  }
  for (const o of round.over) { if (!cr(o.t0)) continue; if (o.kind === 'flip') playSnd('flip'); else if (o.kind === 'title') { playSnd('title'); playSnd('bonus'); duck(3); } else if (o.kind === 'papers') playSnd('flip'); else if (o.kind === 'gavel') { playSnd('gavel'); playSnd('big', 1, 1); duck(4); } }
}

// ---------- play ----------
// ---------- Engine's server: one round = play (stake taken, round opens) -> shown -> end-round (win paid) ----------
const NX = { busy: false, open: false };          // busy: a request is out; open: a round with a win is waiting for end-round
const COSTS_FROM_REP = () => (REP && REP.costMultiplier) || COSTS[MODE];
function note(head, text, buttons) { openModal({ kind: 'note', head, text, buttons: buttons || [['OK', 'close']] }); }
function startRound(book, paid) { round = buildRound(book); roundPaid = !paid; }
function closeRound(then) {
  rgs('/wallet/end-round', {}).then(r => { balance = r.balance.amount / API; NX.open = false; roundPaid = true; if (then) then(); })
    .catch(e => { if (e && e.code === 'NETWORK') { setTimeout(() => closeRound(then), 3000); return; } NX.open = false; roundPaid = true; if (then) then(); });
}
function spin() {
  if (round && clock < round.end) {                                              // pressing during a round skips ahead: to the next board or card, never past the end
    const pts = [...round.segs.map(x => x.t0), ...round.over.flatMap(o => [o.t0, o.t1]), round.end].filter(x => x > clock + 0.3).sort((p, q) => p - q);
    clock = Math.min(round.end, pts[0] ?? round.end); return; }
  settle();
  if (NX.busy || NX.open) return;
  if (REPLAY && REP) { startRound({ ...asBook(REP), mode: MODE }, false); return; }
  if (NET) {
    const m = MODE; if (balance < bet * COSTS[m] - 1e-9) { const w = words({ code: 'ERR_IPB' }); note(w[0], w[1]); return; }
    NX.busy = true;
    rgs('/wallet/play', { amount: Math.round(bet * API), mode: m }).then(r => {
      balance = r.balance.amount / API; const bk = asBook(r.round); NX.open = !!r.round.active; NX.busy = false;
      startRound({ ...bk, mode: m }, true); if (!NX.open) roundPaid = true;
    }).catch(e => { NX.busy = false; const w = words(e); note(w[0], w[1]); });
    return;
  }
  const B = BKS[MODE]; if (!B) return; if (!REPLAY && balance < bet * COSTS[MODE] - 1e-9) return;
  let id = pickFor(MODE) ?? B.deck[(deckPos++ + Math.floor(Math.random() * 5000)) % B.deck.length]; if (!B.books[id]) id = B.deck[0];
  const book = { ...B.books[id], id, mode: MODE }; if (!REPLAY) balance -= bet * COSTS[MODE]; startRound(book, true);
}
let roundPaid = true;
function settle() { if (round && !roundPaid) { if (NET) { if (!NX.closing) { NX.closing = true; closeRound(() => { NX.closing = false; }); } } else { balance += round.total; roundPaid = true; } } }
function tick(dt) {
  const a = clock; clock += dt; sounds(a, clock);
  if (round && !roundPaid && clock >= round.end) settle();
  if (REPLAY && round && clock >= round.end + 0.8 && !modal) openModal({ kind: 'replay', done: true });
  if (auto > 0 && (!round || clock >= round.end + 0.4) && balance >= bet * COSTS[MODE]) { auto--; spin(); }
}
function press(id) {
  if (modal) return;
  pressT[id === 'plus' || id === 'minus' ? 'bet' : id] = performance.now(); if (id !== 'spin') playSnd('click');
  if (id === 'spin') spin();
  else if (id === 'menu') { if (!round || clock >= round.end) openModal({ kind: 'rules', page: 0 }); }
  else if (id === 'bonus') { if (!round || clock >= round.end) openModal({ kind: 'menu' }); }
  else if (id === 'plus') { if (!round || clock >= round.end) { bi = Math.min(BETS.length - 1, bi + 1); bet = BETS[bi]; } }
  else if (id === 'minus') { if (!round || clock >= round.end) { bi = Math.max(0, bi - 1); bet = BETS[bi]; } }
  else if (id === 'turbo') turbo = !turbo;
  else if (id === 'auto') auto = auto ? 0 : 10;
}
// hit areas over the painted buttons
function hitTest(px, py) {
  const s = root.scale.x, x = (px - root.x) / s, y = (py - root.y) / s;
  for (const [id, [u, v, r]] of Object.entries(BTN)) { const cx = BX(u), cy = BY(v), rr = r * kb * 1.05; if ((x - cx) ** 2 + (y - cy) ** 2 < rr * rr) return id; }
  return null;
}
app.canvas.addEventListener('pointerdown', e => {
  if (modal) { const s = root.scale.x; if (performance.now() - modalT > 350) modalPress((e.clientX - root.x) / s, (e.clientY - root.y) / s); return; }
  const id = hitTest(e.clientX, e.clientY); if (id) press(id); });
window.addEventListener('keydown', e => { if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); press('spin'); } });

// ---------- bonus overlays: scatter flip, title card, free-spin plaque, the gavel ----------
const toD = (sx, sy) => portrait ? [CAKE_AT[0] + sx * 0.8, CAKE_AT[1] + sy * 0.8] : [WX + sx * K, WY + sy * K];
const scl = () => portrait ? 0.8 : K;
const ovr = new PIXI.Container(); ui.addChild(ovr);
const veil = new PIXI.Graphics(); veil.visible = false; ovr.addChild(veil);
const flipS = Array.from({ length: 5 }, () => { const sp = new PIXI.Sprite(); sp.anchor.set(0.5); sp.visible = false; ovr.addChild(sp); return sp; });
const titleG = new PIXI.Container(); ovr.addChild(titleG); const titleCard = new PIXI.Sprite(); titleCard.anchor.set(0.5); titleG.addChild(titleCard);
const titleTx = sTxtLate('', 40); titleG.addChild(titleTx);
const gavelG = new PIXI.Container(); ovr.addChild(gavelG); const gavelCard = new PIXI.Sprite(); gavelCard.anchor.set(0.5); gavelG.addChild(gavelCard);
const gavelTx = sTxtLate('', 40); const gavelChip = panel(); const gavelAmt = numberText('dk'); gavelG.addChild(gavelChip, gavelTx, gavelAmt);
const hud = new PIXI.Container(); ui.addChild(hud); const hudBg = panel(), hudTx = sTxtLate('', 30), hudN = numberText('dk'); hud.addChild(hudBg, hudTx, hudN);
function sTxtLate(text, size) { const t = new PIXI.Text({ text, style: { fontFamily: 'Rokkitt', fontWeight: '900', fontSize: size, fill: 0xfff1d0, align: 'center', stroke: { color: 0x4a1a10, width: Math.max(4, size / 6) }, lineHeight: size * 1.1, padding: size * 0.3 } }); t.anchor.set(0.5); return t; }
const modeTx = sTxtLate('', 30); ui.addChild(modeTx);
const SCENES = { court: ['r_court', 'p_court'], house: ['r_house', 'p_house'] };
function setScene(R, t) {
  let sc = 'base'; if (R && R.sceneAt) for (const x of R.sceneAt) if (t >= x.t) sc = x.scene;
  const names = SCENES[sc]; const l = names && T[names[0]] ? T[names[0]] : T.r_floor, p = names && T[names[1]] ? T[names[1]] : T.p_room;
  if (bgL.texture !== l) bgL.texture = l; if (!portrait) bgL.scale.set(2560 / bgL.texture.width); bgL.tint = +(Q.get('bgt') ?? 0xffffff);   // the hall sits quieter than the reels
  if (roomBg.texture !== p) { roomBg.texture = p; fitRoom(); }
  return sc;
}
function drawOver(R, t) {
  modeTx.visible = MODE !== 'BASE' && MODES.find(m => m[0] === MODE)[3] === 'spin'; if (modeTx.visible) { const nm = MODES.find(m => m[0] === MODE)[1]; modeTx.text = `${nm}  x${COSTS[MODE]}  =  ${dollars(COSTS[MODE] * bet)}`; modeTx.style.fontSize = portrait ? 22 : 34; modeTx.position.set(CUR.bet.x, CUR.bet.y - (portrait ? 112 : 150)); }
  veil.visible = false; titleG.visible = false; gavelG.visible = false; flipS.forEach(f => f.visible = false); hud.visible = false;
  if (!R) return;
  const act = R.over.find(o => t >= o.t0 && t < o.t1);
  const seg = segAt(R, t);
  // free spins plaque: spins played, and what the bonus does
  if (seg && seg.bonus && t >= seg.t0 && !(act && act.kind === 'title') && !(act && act.kind === 'gavel')) {
    hud.visible = true; const x = portrait ? 425 : 1620, y = portrait ? 1262 : 70; hud.position.set(x, y); panelSet(hudBg, portrait ? 240 : 360, portrait ? 80 : 110, portrait ? 14 : 20);
    hudTx.text = `${seg.bonus === 'COURT' ? 'COURT' : seg.bonus === 'HOUSE' ? 'HOUSE' : 'SCORCHED'}\nSPIN ${seg.n} OF ${seg.of}`; hudTx.style.fontSize = portrait ? 24 : 32; hudTx.style.lineHeight = (portrait ? 24 : 32) * 1.05; hudTx.style.fill = 0x5a2418; hudTx.style.stroke = { color: 0xfff1d0, width: 0 }; hudTx.position.set(0, 2); hudN.visible = false;
  }
  if (!act) return;
  const u = t - act.t0, k = 1 - Math.pow(1 - Math.min(1, u / 0.4), 3);
  if (act.kind === 'flip') {
    const S = []; const bs = segs_last(R, t); if (!bs) return; for (let i = 0; i < 20; i++) if (bs.board[i] === 'S') S.push(i);
    S.forEach((i, j) => { const sp = flipS[j]; if (!sp) return; const c = Math.floor(i / 4), r = i % 4, [dx, dy] = toD(cellX(c), cellBot(r) - cellH(r) / 2); const f = Math.min(1, Math.max(0, (u - j * 0.12) / 0.6));
      const face = f < 0.5 ? 'sym_gavel' : (act.bonus === 'COURT' ? 'card_court' : 'card_house'); sp.texture = T[face]; const w = f < 0.5 ? cellW(c) - 20 : cellW(c) * 1.2;
      const sxk = Math.abs(Math.cos(f * Math.PI)); sp.scale.set(w / sp.texture.width * scl() * Math.max(0.02, sxk), w / sp.texture.width * scl() * (1 + 0.12 * Math.sin(f * Math.PI))); sp.position.set(dx, dy); sp.visible = true; });
  } else if (act.kind === 'title') {
    veil.clear().rect(0, 0, DW, DH).fill(0x1a0a10); veil.alpha = 0.78 * Math.min(1, u / 0.3) * Math.min(1, (act.t1 - t) / 0.4); veil.visible = true;
    const tx = T[act.bonus === 'COURT' ? 'card_court' : act.bonus === 'HOUSE' ? 'card_house' : 'card_house']; titleCard.texture = tx;
    const w = portrait ? 760 : 1250; const sc2 = w / tx.width; titleG.visible = true; titleG.position.set(DW / 2, DH * (portrait ? 0.4 : 0.42));
    titleG.scale.set(backOut(Math.min(1, u / 0.55)) * 1 + 0.001); titleCard.scale.set(sc2); titleTx.position.set(0, tx.height * sc2 * 0.62);
    const lines = act.bonus === 'COURT' ? '6 FREE SPINS. SHE SAWS EVERY WINNER, EVERY SPIN.\nTHE BILL STARTS AT x1 AND NEVER RESETS.' : act.bonus === 'HOUSE' ? '10 FREE SPINS. THE HOUSE IS ALREADY SAWN: BILL x2.\nEVERY THING STAYS SPLIT. EACH IS SAWN ONCE.' : '12 FREE SPINS. EVERYTHING IS ALREADY SAWN: BILL x8.';
    titleTx.text = lines; titleTx.style.fontSize = portrait ? 30 : 46; titleTx.style.lineHeight = (portrait ? 30 : 46) * 1.2;
  } else if (act.kind === 'papers') {
    veil.clear().rect(0, 0, DW, DH).fill(0x1a0a10); veil.alpha = 0.62 * Math.min(1, u / 0.3); veil.visible = true;
    const fin = u > 1.5, step = Math.floor(u / (0.1 + 0.12 * u)), which = fin ? act.picked : (step % 2 ? 'COURT' : 'HOUSE');
    const tx = T[which === 'COURT' ? 'card_court' : 'card_house']; titleCard.texture = tx; const w = portrait ? 700 : 1100; titleG.visible = true; titleG.position.set(DW / 2, DH * (portrait ? 0.4 : 0.42));
    const pop = fin ? 1 + 0.06 * Math.sin(Math.min(1, (u - 1.5) / 0.3) * Math.PI) : 1 + 0.03 * Math.sin(u * 40);
    titleG.scale.set(backOut(Math.min(1, u / 0.4)) * pop); titleCard.scale.set(w / tx.width); titleTx.position.set(0, tx.height * (w / tx.width) * 0.62);
    titleTx.text = fin ? 'THE PAPERS ARE SERVED!' : 'COURT... OR HOUSE?'; titleTx.style.fontSize = portrait ? 34 : 54; titleTx.style.lineHeight = 60;
  } else if (act.kind === 'gavel') {
    veil.clear().rect(0, 0, DW, DH).fill(0x1a0a10); veil.alpha = 0.72 * Math.min(1, u / 0.4) * Math.min(1, (act.t1 - t) / 0.5); veil.visible = true;
    const tx = T.plaque_dog; gavelCard.texture = tx; const w = portrait ? 800 : 1200, sc2 = w / tx.width; gavelG.visible = true; gavelG.position.set(DW / 2, DH * (portrait ? 0.34 : 0.4));
    gavelG.scale.set(backOut(Math.min(1, u / 0.5)) * (u > 0.45 && u < 0.6 ? 1 + 0.05 * Math.sin((u - 0.45) / 0.15 * Math.PI) : 1)); gavelCard.scale.set(sc2);
    panelSet(gavelChip, w * 0.46, w * 0.2, w * 0.035); gavelChip.position.set(0, tx.height * sc2 * 0.56); gavelTx.text = u > 1.6 ? 'PRESS SPIN TO CONTINUE' : ''; gavelTx.style.fontSize = portrait ? 40 : 62; gavelTx.anchor.set(0.5); gavelTx.position.set(0, tx.height * sc2 * 0.56 + w * 0.19); gavelTx.alpha = 0.8 + 0.2 * Math.sin(u * 6);
    gavelAmt.set(money(act.amount / 100 * R.bet), 0, tx.height * sc2 * 0.56 + 2, w * 0.095, w * 0.36);
  }
}
const segs_last = (R, t) => { let s = null; for (const x of R.segs) if (x.t0 <= t) s = x; return s; };

// ---------- the mode menu (BONUS button): bet modes and bought bonuses, with a confirm step over 2x ----------
const MODES = [
  ['BASE', 'THE USUAL', 'one spin, as normal', 'spin'], ['RETAINER', 'RETAINER', 'bill starts at x3', 'spin'], ['DOG', 'DOG DAY', 'the dog counts as any symbol', 'spin'],
  ['SERVED', 'SERVED', 'a summons is guaranteed', 'spin'], ['MUST_GO', 'MUST GO', 'no card letters on the reels', 'spin'], ['HE_GRABS', 'HE GRABS', 'he takes the halves, every spin', 'spin'],
  ['COURT', 'COURT IS IN SESSION', '6 free spins, buy it now', 'buy'], ['PAPERS', 'PAPERS SERVED', 'court or house, a coin toss', 'buy'],
  ['HOUSE', 'SPLIT THE HOUSE', '10 free spins, bill x2', 'buy'], ['SCORCHED', 'SCORCHED EARTH', '12 free spins, bill x8', 'buy']];
const modalG = new PIXI.Container(); ui.addChild(modalG); modalG.visible = false;
let modal = null, modalHits = [], modalT = 0;
const dollars = v => money(v);
const DISCLAIMER = 'Malfunction voids all wins and plays. A consistent internet connection is required. In the event of a disconnection, reload the game to finish any uncompleted rounds. The expected return is calculated over many plays. The game display is not representative of any physical device and is for illustrative purposes only. Winnings are settled according to the amount received from the Remote Game Server and not from events within the web browser. TM and © 2026 Engine.';
const PAYS = {"H": [5, 10, 25], "C": [5, 10, 20], "R": [5, 5, 15], "G": [5, 5, 15], "B": [5, 5, 15], "T": [5, 5, 15], "P": [5, 5, 15], "D": [30, 100, 300], "A": [10, 20, 40], "K": [10, 20, 40], "Q": [10, 10, 30], "J": [10, 10, 30]};
const para = (g, t, x, y, w, size, fill = 0x5a2418, align = 'center') => { const o = mtx(t, size, fill, x, y, { wordWrap: true, wordWrapWidth: w, align, lineHeight: size * 1.18 }); o.anchor.set(0.5, 0); g.addChild(o); return o.height; };
const RULES = [
  { title: 'RULES', draw(g, c) {
      const rows = [['MODE', 'COST', 'RTP', 'MAX WIN'], ...MODES.map(m => [m[1], 'x' + COSTS[m[0]], '96.50%', '30,000x'])], rh = c.portrait ? 74 : 76, xs = c.portrait ? [-180, 110, 230, 335] : [-640, 110, 520, 800];
      rows.forEach((r, i) => r.forEach((t, j) => { const o = mtx(t, i === 0 ? c.fs * 0.9 : c.fs * (c.portrait ? 0.82 : 0.9), i === 0 ? 0xa01830 : 0x5a2418, xs[j], c.top + 40 + i * rh); if (j === 0) { o.anchor.set(0.5); if (o.width > (c.portrait ? 330 : 700)) o.scale.set((c.portrait ? 330 : 700) / o.width); } g.addChild(o); }));
      para(g, 'Every mode returns 96.50% of the bet over many plays. The most you can win is 30,000 times your base bet. A round ends when the maximum is reached.', 0, c.top + 40 + 11 * rh + 14, c.cw - 120, c.fs * 0.9); } },
  { title: 'HOW IT PLAYS', draw(g, c) { para(g, 'Five reels, four rows, 1,024 ways. Three or more of the same picture on reels next to each other, starting at the left, win.\n\nThen she saws. Every winning toy on the board is sawn in half. A sawn picture counts double, so it pays double the ways. The cake keeps a lawyers\' bill: it starts at x1 and goes up by one for every picture sawn, and the win is multiplied by it.\n\nWilds: when he grabs, he snatches the halves and they turn wild.\n\nLetters A K Q J are cards. The dog is the top paying picture and the dog tells you when something is about to happen.', 0, c.top + 10, c.cw - 130, c.fs * (c.portrait ? 1.02 : 1.28)); } },
  { title: 'PAYS', draw(g, c) {
      const list = [['house', 'H'], ['car', 'C'], ['ring', 'R'], ['golf', 'G'], ['bag', 'B'], ['tv', 'T'], ['champagne', 'P'], ['dog', 'D'], ['A', 'A'], ['K', 'K'], ['Q', 'Q'], ['J', 'J']], cols = c.portrait ? 2 : 3, cwid = (c.cw - 100) / cols, rh = c.portrait ? 150 : 205;
      list.forEach(([n, k], i) => { const x = -c.cw / 2 + 50 + (i % cols) * cwid + cwid / 2, y = c.top + 40 + Math.floor(i / cols) * rh + rh / 2 - 20, p = PAYS[k], t = T['sym_' + n]; const sp = new PIXI.Sprite(t); sp.anchor.set(0.5); sp.scale.set(Math.min((rh - 36) / t.height, 120 / t.width)); sp.position.set(x - cwid * 0.28, y); g.addChild(sp);
        g.addChild(mtx(`3: ${(p[0] / 100).toFixed(2)}   4: ${(p[1] / 100).toFixed(2)}   5: ${(p[2] / 100).toFixed(2)}`, c.fs * (c.portrait ? 0.7 : 0.8), 0x5a2418, x + cwid * 0.12, y)); });
      para(g, 'Pays are times your base bet, per way. A sawn picture counts as two.', 0, c.ch / 2 - (c.portrait ? 170 : 150), c.cw - 120, c.fs * 0.9, 0x7a4a30); } },
  { title: 'BONUSES', draw(g, c) { para(g, 'THREE OR MORE SUMMONS on one spin start a bonus.\n\nCOURT IS IN SESSION: 6 free spins. She saws every winner, every spin. The lawyers\' bill starts at x1 and never resets.\n\nSPLIT THE HOUSE: 10 free spins. The house is already sawn and the bill starts at x2. Every picture stays split and each is sawn once.\n\nFour or more summons always give Split the House. With three it is Court is in Session or Split the House.\n\nSCORCHED EARTH can only be bought: 12 free spins, everything already sawn, bill x8.\n\nThe bonus ends with the gavel: the dog gets everything.', 0, c.top + 10, c.cw - 130, c.fs * (c.portrait ? 0.98 : 1.15)); } },
  { title: 'FAIR PLAY', draw(g, c) { para(g, 'Every round\'s result is set before the reels move, and nothing carries over from one paid round to the next.\n\nPick a mode in the BONUS menu. Modes that play for more than x2 ask you to confirm first.\n\n' + DISCLAIMER, 0, c.top + 10, c.cw - 130, c.fs * (c.portrait ? 0.94 : 1.1)); } },
];
function openModal(m) { modal = m; modalT = performance.now(); buildModal(); }
function closeModal() { modal = null; modalG.visible = false; modalHits = []; }
function mtx(text, size, fill, x, y, extra = {}) { const t = new PIXI.Text({ text, style: { fontFamily: 'Rokkitt', fontWeight: '900', fontSize: size, fill, align: 'center', padding: size * 0.3, lineHeight: size * 1.1, ...extra } }); t.anchor.set(0.5); t.position.set(x, y); return t; }
function buildModal() {
  modalG.removeChildren(); modalHits = []; modalG.visible = true; modalG.tiles = [];
  const vl = new PIXI.Graphics().rect(0, 0, DW, DH).fill(0x1a0a10); vl.alpha = 0.84; modalG.addChild(vl);
  modalHits.push({ id: 'close', x: 0, y: 0, w: DW, h: DH });
  if (modal.kind === 'menu') {
    modalG.addChild(mtx('PICK YOUR LAWYER', portrait ? 52 : 80, 0xfff1d0, DW / 2, portrait ? 80 : 110, { stroke: { color: 0x4a1a10, width: 10 } }));
    const cols = portrait ? 2 : 5, tw = portrait ? 392 : 470, th = portrait ? 262 : 330, gx = portrait ? 12 : 26, gy = portrait ? 10 : 36;
    const x0 = (DW - (cols * tw + (cols - 1) * gx)) / 2, y0 = portrait ? 150 : 230;
    MODES.forEach(([id, name, desc, kind], i) => {
      const c = i % cols, r = Math.floor(i / cols), cx = x0 + c * (tw + gx) + tw / 2, cy = y0 + r * (th + gy) + th / 2, cost = COSTS[id], ok = balance >= cost * bet - 1e-9;
      const g = new PIXI.Container(); g.position.set(cx, cy); g.baseXY = [cx, cy]; g.delay = i * 0.035; modalG.addChild(g); modalG.tiles.push(g);
      const bg = panel(); panelSet(bg, tw, th, portrait ? 26 : 34); g.addChild(bg); if (!ok) bg.tint = 0x998080; if (id === MODE && kind === 'spin') bg.tint = 0xffe08a;
      g.addChild(mtx(name, portrait ? 30 : 44, 0x5a2418, 0, -th * 0.31, { wordWrap: true, wordWrapWidth: tw - 30 }));
      g.addChild(mtx(cost === 1 ? 'x1' : 'x' + cost, portrait ? 66 : 110, kind === 'buy' ? 0xa01830 : 0x5a2418, 0, -th * (portrait ? 0.06 : 0.02)));
      g.addChild(mtx(desc, portrait ? 22 : 34, 0x5a2418, 0, th * (portrait ? 0.19 : 0.25), { wordWrap: true, wordWrapWidth: tw - 36 }));
      g.addChild(mtx(kind === 'buy' ? dollars(cost * bet) : dollars(cost * bet) + ' a spin', portrait ? 24 : 32, 0x7a4a30, 0, th * (portrait ? 0.35 : 0.41)));
      if (ok) modalHits.unshift({ id: 'mode:' + id, x: cx - tw / 2, y: cy - th / 2, w: tw, h: th });
    });
    modalG.addChild(mtx('TAP A CARD. TAP ANYWHERE ELSE TO CLOSE', portrait ? 24 : 32, 0xffb43c, DW / 2, DH - (portrait ? 40 : 60)));
  } else if (modal.kind === 'note') {
    const cw = portrait ? 780 : 1300, ch = portrait ? 620 : 560, cx = DW / 2, cy = DH * 0.42;
    const g = new PIXI.Container(); g.position.set(cx, cy); g.baseXY = [cx, cy]; g.delay = 0; modalG.addChild(g); modalG.tiles.push(g);
    const bg = panel(); panelSet(bg, cw, ch, portrait ? 40 : 50); g.addChild(bg);
    g.addChild(mtx(modal.head, portrait ? 56 : 80, 0xa01830, 0, -ch * 0.28, { wordWrap: true, wordWrapWidth: cw - 80 }));
    g.addChild(mtx(modal.text, portrait ? 36 : 46, 0x5a2418, 0, ch * 0.02, { wordWrap: true, wordWrapWidth: cw - 120 }));
    const n = modal.buttons.length, bw = portrait ? 330 : 440, bh = portrait ? 110 : 130, gap = 30, by = cy + ch / 2 - bh * 0.95;
    modal.buttons.forEach(([label, id], i) => { const bx = cx + (i - (n - 1) / 2) * (bw + gap), b = panel(); panelSet(b, bw, bh, portrait ? 24 : 32); b.position.set(bx, by); modalG.addChild(b); modalG.addChild(mtx(label, portrait ? 40 : 54, 0xa01830, bx, by)); modalHits.unshift({ id: 'note:' + id, x: bx - bw / 2, y: by - bh / 2, w: bw, h: bh }); });
  } else if (modal.kind === 'replay') {
    const B = BKS[MODE], id = pickFor(MODE) ?? B.deck[0], bk = REP ? asBook(REP) : (B.books[id] || B.books[B.deck[0]]), cw = portrait ? 770 : 1300, ch = portrait ? 1000 : 880, cx = DW / 2, cy = DH * 0.44;
    const g = new PIXI.Container(); g.position.set(cx, cy); g.baseXY = [cx, cy]; g.delay = 0; modalG.addChild(g); modalG.tiles.push(g);
    const bg = panel(); panelSet(bg, cw, ch, portrait ? 40 : 50); g.addChild(bg);
    const rows = [['Mode', MODES.find(m => m[0] === MODE)[1]], ['Base Bet', dollars(bet)], ['Cost Multiplier', 'x' + (REP && REP.costMultiplier || COSTS[MODE])], ['Total Bet Cost', dollars(bet * (REP && REP.costMultiplier || COSTS[MODE]))], ['Payout Multiplier', (bk.m / 100).toFixed(2) + 'x'], ['Total Win', dollars(bk.m / 100 * bet)]];
    g.addChild(mtx(modal.done ? 'BET REPLAY: FINISHED' : 'BET REPLAY', portrait ? 52 : 70, 0xa01830, 0, -ch / 2 + (portrait ? 80 : 90)));
    const rh = portrait ? 92 : 88, y0 = -ch / 2 + (portrait ? 190 : 200);
    rows.forEach(([k, v], i) => { const k1 = mtx(k, portrait ? 34 : 44, 0x7a4a30, -cw * 0.42, y0 + i * rh); k1.anchor.set(0, 0.5); const v1 = mtx(v, portrait ? 38 : 50, 0x5a2418, cw * 0.42, y0 + i * rh); v1.anchor.set(1, 0.5); if (v1.width > cw * 0.45) v1.scale.set(cw * 0.45 / v1.width); g.addChild(k1, v1); });
    g.addChild(mtx('This is a replay of a previous round. No bets will be placed.', portrait ? 26 : 34, 0x7a4a30, 0, ch / 2 - (portrait ? 60 : 56), { wordWrap: true, wordWrapWidth: cw - 80 }));
    const bw = portrait ? 560 : 700, bh = portrait ? 150 : 170, by = cy + ch / 2 + bh / 2 + 50, b = panel(); panelSet(b, bw, bh, portrait ? 26 : 34); b.position.set(cx, by); modalG.addChild(b);
    modalG.addChild(mtx(modal.done ? 'PLAY AGAIN' : 'START REPLAY', portrait ? 58 : 76, 0xa01830, cx, by)); modalHits.unshift({ id: 'start', x: cx - bw / 2, y: by - bh / 2, w: bw, h: bh });
  } else if (modal.kind === 'rules') {
    const P = RULES[modal.page], cw = portrait ? 790 : 2000, ch = portrait ? 1330 : 1180, cx = DW / 2, cy = DH * (portrait ? 0.47 : 0.45);
    const g = new PIXI.Container(); g.position.set(cx, cy); g.baseXY = [cx, cy]; g.delay = 0; modalG.addChild(g); modalG.tiles.push(g);
    const bg = panel(); panelSet(bg, cw, ch, portrait ? 40 : 52); g.addChild(bg);
    const fs = portrait ? 25 : 40, top = -ch / 2 + (portrait ? 110 : 120);
    g.addChild(mtx(P.title, portrait ? 52 : 70, 0xa01830, 0, -ch / 2 + (portrait ? 80 : 90)));
    P.draw(g, { cw, ch, fs, top, portrait });
    g.addChild(mtx(`${modal.page + 1} / ${RULES.length}`, portrait ? 26 : 34, 0x7a4a30, 0, ch / 2 - (portrait ? 50 : 44)));
    const by = cy + ch / 2 + (portrait ? 80 : 86), bw = portrait ? 230 : 380, bh = portrait ? 100 : 120, bx = portrait ? 270 : 640;
    for (const [lbl, key, x] of [['BACK', 'prev', cx - bx], ['SOUND ' + (muted ? 'OFF' : 'ON'), 'sound', cx], ['NEXT', 'next', cx + bx], ['CLOSE', 'close', cx + (portrait ? 0 : 1000)]]) {
      if (key === 'close' && !portrait) continue; if (key === 'prev' && modal.page === 0) continue; if (key === 'next' && modal.page === RULES.length - 1) continue;
      const yy = key === 'close' && portrait ? by + bh + 14 : by, w2 = key === 'sound' ? bw * 1.05 : bw;
      const b = panel(); panelSet(b, w2, bh, portrait ? 20 : 26); b.position.set(x, yy); modalG.addChild(b); modalG.addChild(mtx(lbl, portrait ? 34 : 46, 0x5a2418, x, yy));
      modalHits.unshift({ id: key, x: x - w2 / 2, y: yy - bh / 2, w: w2, h: bh });
    }
    if (!portrait) { const b = panel(); panelSet(b, 300, bh, 24); b.position.set(cx + 1100, cy - ch / 2 + 20); }
  } else {
    const [id, name, , kind] = MODES.find(m => m[0] === modal.mode), cost = COSTS[id] * bet;
    const cw = portrait ? 740 : 1100, ch = portrait ? 520 : 600, cx = DW / 2, cy = DH * 0.45;
    const g = new PIXI.Container(); g.position.set(cx, cy); modalG.addChild(g); modalG.tiles.push(g); g.baseXY = [cx, cy]; g.delay = 0;
    const bg = panel(); panelSet(bg, cw, ch, portrait ? 44 : 56); g.addChild(bg);
    g.addChild(mtx(kind === 'buy' ? 'BUY THIS BONUS?' : 'PLAY THIS MODE?', portrait ? 38 : 54, 0x7a4a30, 0, -ch * 0.34));
    g.addChild(mtx(name, portrait ? 52 : 74, 0x5a2418, 0, -ch * 0.16, { wordWrap: true, wordWrapWidth: cw - 60 }));
    g.addChild(mtx(dollars(cost), portrait ? 96 : 130, 0xa01830, 0, ch * 0.08));
    g.addChild(mtx(kind === 'buy' ? 'taken from your balance now' : 'for every spin until you switch back', portrait ? 24 : 32, 0x7a4a30, 0, ch * 0.28));
    const by = cy + ch / 2 + (portrait ? 110 : 130), bx = portrait ? 190 : 330, bw = portrait ? 320 : 440, bh = portrait ? 130 : 170;
    for (const [lbl, key, sx] of [['CANCEL', 'cancel', -1], [kind === 'buy' ? 'BUY IT' : 'PLAY IT', 'confirm', 1]]) {
      const b = panel(); panelSet(b, bw, bh, portrait ? 22 : 30); b.position.set(cx + sx * bx, by); if (key === 'cancel') b.tint = 0xcfc4c4; modalG.addChild(b);
      modalG.addChild(mtx(lbl, portrait ? 44 : 60, key === 'confirm' ? 0xa01830 : 0x5a2418, cx + sx * bx, by));
      modalHits.unshift({ id: key, x: cx + sx * bx - bw / 2, y: by - bh / 2, w: bw, h: bh });
    }
  }
}
function modalTick() {
  if (!modal || !modalG.visible) return; const u = (performance.now() - modalT) / 1000;
  for (const g of modalG.tiles) { const k = backOut(Math.min(1, Math.max(0, (u - g.delay) / 0.35))); g.scale.set(k); g.alpha = Math.min(1, k * 1.5); }
}
function modalPress(x, y) {
  if (modal && modal.kind === 'note') { const h2 = modalHits.find(h => x >= h.x && x < h.x + h.w && y >= h.y && y < h.y + h.h); if (!h2 || h2.id === 'close' || !h2.id.startsWith('note:')) return; const a = h2.id.slice(5); closeModal();
    if (a === 'watch') { const o = NX.resume; NX.resume = null; if (o) { startRound({ ...asBook(o), mode: o.mode }, true); } } else if (a === 'skip') { NX.resume = null; NX.closing = true; closeRound(() => { NX.closing = false; }); } return; }
  if (modal && modal.kind === 'replay') { const h2 = modalHits.find(h => x >= h.x && x < h.x + h.w && y >= h.y && y < h.y + h.h); if (h2 && h2.id === 'start') { closeModal(); spin(); } return; }
  if (modal && modal.kind === 'rules') { const h2 = modalHits.find(h => x >= h.x && x < h.x + h.w && y >= h.y && y < h.y + h.h); if (h2 && h2.id !== 'close') { if (h2.id === 'next') modal.page++; else if (h2.id === 'prev') modal.page--; else if (h2.id === 'sound') { muted = !muted; MASTER.gain.value = muted ? 0 : 1; } buildModal(); return; } closeModal(); return; }
  const h = modalHits.find(h => x >= h.x && x < h.x + h.w && y >= h.y && y < h.y + h.h); if (!h) return;
  if (h.id === 'close' || h.id === 'cancel') { closeModal(); if (modal === null) return; }
  if (h.id.startsWith('mode:')) { const id = h.id.slice(5), kind = MODES.find(m => m[0] === id)[3]; if (COSTS[id] > 2) openModal({ kind: 'confirm', mode: id }); else { MODE = id; closeModal(); } return; }
  if (h.id === 'confirm') { const id = modal.mode, kind = MODES.find(m => m[0] === id)[3]; closeModal(); if (kind === 'spin') MODE = id; else { const keep = MODE; MODE = id; spin(); MODE = keep; } }
}

// ---------- the first-visit splash: three points ----------
const splash = new PIXI.Container(); ui.addChild(splash); splash.visible = false;
const sTxt = (text, size, fill, extra = {}) => new PIXI.Text({ text, style: { fontFamily: 'Rokkitt', fontWeight: '900', fontSize: size, fill, ...extra } });
function buildSplash(p) {
  splash.removeChildren(); splash.removeAllListeners();
  const veil = new PIXI.Graphics().rect(0, 0, DW, DH).fill(0x1a0a10); veil.alpha = 0.82; splash.addChild(veil);
  const head = sTxt('SHE CUTS IT IN HALF.\nYOU GET BOTH HALVES.', p ? 54 : 84, 0xfff1d0, { align: 'center', stroke: { color: 0x4a1a10, width: p ? 7 : 10 }, lineHeight: p ? 62 : 90 });
  head.anchor.set(0.5); head.position.set(DW / 2, p ? 190 : 200); splash.addChild(head);
  const items = [
    { pic: ['toy_house'], txt: 'A WIN, AND SHE SAWS\nONE OF YOUR PRIZES\nIN HALF' },
    { pic: ['half_house_l', 'half_house_r'], txt: 'EVERY ONE OF THEM\nSNAPS INTO TWO.\nBOTH COUNT' },
    { pic: ['sign_0'], txt: 'EACH CUT RAISES THE\nLAWYERS\u2019 BILL.\nIT MULTIPLIES THE WIN' }];
  items.forEach((it, i) => {
    const g = new PIXI.Container(); splash.addChild(g); g.position.set(p ? 150 : DW / 2 + (i - 1) * 830, p ? 470 + i * 330 : 760);
    const ph = p ? 230 : 420;
    const pics = it.pic.map(n => { const s = new PIXI.Sprite(T[n]); s.anchor.set(0.5, 1); const k = Math.min(ph / s.texture.height, (p ? 190 : 380) / s.texture.width * (it.pic.length > 1 ? 1.8 : 1)); s.scale.set(k); return s; });
    pics.forEach((s, j) => { s.x = (j - (pics.length - 1) / 2) * (p ? 100 : 190); s.y = p ? ph / 2 : 0; g.addChild(s); });
    const tx = sTxt(it.txt, p ? 30 : 44, 0xfff1d0, { align: p ? 'left' : 'center', lineHeight: p ? 38 : 54 });
    if (p) { tx.anchor.set(0, 0.5); tx.position.set(105, 0); } else { tx.anchor.set(0.5, 0); tx.y = 60; }
    g.addChild(tx);
    const nn = sTxt(String(i + 1), p ? 70 : 120, 0xffb43c); nn.anchor.set(0.5); if (p) nn.position.set(-120, 0); else nn.y = -ph - 70; g.addChild(nn);
  });
  const go = sTxt('TAP ANYWHERE TO PLAY', p ? 40 : 64, 0xffb43c); go.anchor.set(0.5); go.position.set(DW / 2, DH - (p ? 160 : 200)); splash.addChild(go); splash.go = go;
  splash.eventMode = 'static'; splash.on('pointerdown', () => { splash.visible = false; try { localStorage.setItem('td_seen', '1'); } catch (e) { /* private mode */ } });
}
app.ticker.add(() => { if (splash.go) splash.go.alpha = 0.65 + 0.35 * Math.sin(performance.now() / 300); });
applyLayout(app.screen.width < app.screen.height);
let seen = false; try { seen = localStorage.getItem('td_seen') === '1'; } catch (e) { /* private mode */ }
if (Q.has('splash') || (!seen && !CAP && !REPLAY)) splash.visible = true;

// ---------- go ----------
loadEl.remove(); streamLate();
let last = performance.now();
app.ticker.add(() => { const now = performance.now(), dt = Math.min(0.1, (now - last) / 1000); last = now; if (!CAP) tick(dt); draw(clock); if (REPLAY) betN.visible = false; });
window.TD = { get toyVis() { return !!(toyS.visible || toyL.visible || toyR.visible); }, texts() { const o = []; const w = n => { if (typeof n.text === 'string' && n.text && n.visible !== false) o.push(n.text); (n.children || []).forEach(w); }; w(app.stage); return o; }, rulesNext() { if (modal && modal.kind === 'rules') { modal.page = Math.min(RULES.length - 1, modal.page + 1); buildModal(); } }, closeModal, replayDone() { return !!(modal && modal.kind === 'replay' && modal.done); }, replayStart() { if (modal && modal.kind === 'replay' && !modal.done) { closeModal(); spin(); } }, get replayTotal() { return round ? round.total : 0; }, get net() { return { busy: NX.busy, open: NX.open, modal: modal && modal.kind, head: modal && modal.head, text: modal && modal.text, running: !!round && clock < round.end, bet, mode: MODE, cur: currency() }; }, hit(id) { const h = modalHits.find(h => h.id === 'note:' + id); if (h) modalPress(h.x + h.w / 2, h.y + h.h / 2); return !!h; }, get balance() { return balance; }, set mode(m) { MODE = m; }, g: { cakeG, groomPG, herG, castDog, castGroomP, herLowG, herTopG, layers, meshes, VID }, press, spin, get clock() { return clock; }, set clock(v) { clock = v; }, get round() { return round; }, set(v) { Object.assign(this, v); }, draw, CAPTURE: CAP, tick, setBet(b) { bet = b; bi = BETS.indexOf(b); }, splash };
if (AUTH && AUTH.round && AUTH.round.active) { const o = AUTH.round; NX.open = true; NX.resume = o; bet = (o.amount || API) / API; bi = Math.max(0, BETS.indexOf(bet)); if (COSTS[o.mode]) MODE = o.mode;
  const go2 = () => { if (!splash.visible && !modal) note('YOU LEFT THIS ROUND', 'A round with a win of ' + money((o.payoutMultiplier || 0) * bet) + ' was left open. Watch it, or skip to the result?', [['WATCH', 'watch'], ['SKIP', 'skip']]); else setTimeout(go2, 300); }; setTimeout(go2, 600); }
if (REPLAY && !CAP) { const go = () => { if (!splash.visible && !modal) openModal({ kind: 'replay' }); else if (splash.visible) setTimeout(go, 300); }; setTimeout(go, 400); }
