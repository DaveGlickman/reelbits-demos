// SUGAR HIGH front end (Stage 3: core loop). Plays pre-decided books: the screen only animates what the book says.
// Board, frame, meter and sloth are drawn in fixed local units and scaled as a whole, so a resize never breaks an animation.
import * as PIXI from './pixi.min.mjs';

const QS = new URLSearchParams(location.search);
const FONT = 'SugarHighHand';
const C = 200;                     // local cell size of the board
const COLS = 6, ROWS = 5, N = 30;
const LOW = 'FOBS';                // tiled low pays
const INK = 0x1a0d08, CREAM = 0xfff1d2, GOLD = 0xffcf2e, PINK = 0xff3d8b;

// ---------- app ----------
const app = new PIXI.Application();
await app.init({ resizeTo: window, background: '#1d1830', antialias: true, resolution: Math.min(window.devicePixelRatio || 1, 3), autoDensity: true });   // full 3x on iPhones (Dave 18 Dec: sharper)
document.body.appendChild(app.canvas);
await document.fonts.load(`40px ${FONT}`).catch(() => {});
const MAN = await (await fetch('./assets/manifest.json')).json();
const T = {};
await Promise.all(Object.entries(MAN).map(async ([k, v]) => { T[k] = await PIXI.Assets.load('./assets/' + v[2]); }));
// mipmaps: art drawn smaller than its file is shrunk smoothly instead of with crunchy, shimmering edges (Dave 18 Dec)
if (!QS.has('nomip')) for (const t of Object.values(T)) { const src = t.source; src.autoGenerateMipmaps = true; src.style.mipmapFilter = 'linear'; src.style.update?.(); src.updateMipmaps(); }

// ---------- tweens ----------
const E = {
  lin: p => p, out: p => 1 - (1 - p) ** 3, in: p => p * p * p, inOut: p => p < .5 ? 4 * p * p * p : 1 - (-2 * p + 2) ** 3 / 2,
  back: p => { const c1 = 1.9, c3 = c1 + 1; return 1 + c3 * (p - 1) ** 3 + c1 * (p - 1) ** 2; },
  bounce: p => { const n = 7.5625, d = 2.75; if (p < 1 / d) return n * p * p; if (p < 2 / d) return n * (p -= 1.5 / d) * p + .75; if (p < 2.5 / d) return n * (p -= 2.25 / d) * p + .9375; return n * (p -= 2.625 / d) * p + .984375; },
};
const ANIMS = new Set(); let SPEED = 1, TURBO = QS.has('turbo') || localStorage.getItem('sh_turbo') === '1';
function anim(ms, fn, ease = E.out, delay = 0) { return new Promise(res => ANIMS.add({ ms: Math.max(1, ms), t: -delay, fn, ease, res })); }
function to(o, props, ms, ease = E.out, delay = 0) {
  let from = null;
  return anim(ms, p => {
    if (o.destroyed) return;
    if (!from) { from = {}; for (const k in props) from[k] = k === 's' ? o.scale.x : o[k]; }
    for (const k in props) { const v = from[k] + (props[k] - from[k]) * p; if (k === 's') o.scale.set(v); else o[k] = v; }
  }, ease, delay);
}
const wait = ms => anim(ms, () => {}, E.lin);
let CLOCK = 0, LIVE = false; const SLOW = +(QS.get('slow') || 1);
app.ticker.add(tk => {
  CLOCK += tk.deltaMS / 1000;
  const dt = tk.deltaMS * SPEED * (TURBO ? 1.8 : 1) * SLOW;
  for (const a of [...ANIMS]) { a.t += dt; if (a.t < 0) continue; const p = Math.min(1, a.t / a.ms); a.fn(a.ease(p)); if (p >= 1) { ANIMS.delete(a); a.res(); } }
  if (LIVE) idle(tk.deltaMS / 1000);   // only once the scene exists (the RGS login can hold the start)
});

// ---------- helpers ----------
function spr(key, ax = .5, ay = .5) { const s = new PIXI.Sprite(T[key]); s.anchor.set(ax, ay); return s; }
function txt(s, size, fill = CREAM, sw = .16, stroke = INK) {
  const t = new PIXI.Text({ text: s, style: { fontFamily: FONT, fontSize: size, fill, stroke: { color: stroke, width: Math.max(2, size * sw), join: 'round' }, align: 'center', padding: Math.ceil(size * .3) } });
  t.anchor.set(.5); return t;
}
let BET = 1, BAL = 1000;
const BETS = [0.1, 0.2, 0.4, 0.6, 0.8, 1, 1.5, 2, 3, 4, 5, 8, 10, 15, 20, 25, 50, 100];
const COST = { BASE: 1, EXTRA_SUGAR: 1.5, FEAST_BUY: 100, DOUBLE_DIP: 250, WIRED: 500, TOTAL_MELTDOWN: 1000 };
const FIRST_BOARD = 'HBOOFFHPFOBFHSPBSPFFPSBFHOFGBS';   // a no-win BASE board shown before the first spin

// ---------- Engine RGS ----------
// With rgs_url + sessionID in the URL every round comes from Engine's RGS (money in micro-units, x1,000,000); without them (local play,
// reelbit.io demo, captures) the game deals from the local books. Same flow as Grill Sergeant / Don't Break Me.
const RGSH = (QS.get('rgs_url') || '').trim().replace(/^https?:\/\//i, '').replace(/\/+$/, ''), SID = QS.get('sessionID') || '', API = 1e6;
const REPLAY = !!RGSH && QS.get('replay') === 'true';    // Engine's Bet Replay: plays one past round, places no bet
const RGS_ON = !!RGSH && !!SID && !REPLAY;
const rgsUrl = p => `${/^(localhost|127\.0\.0\.1|192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(RGSH) ? 'http' : 'https'}://${RGSH}${p}`;
async function rgsPost(path, body) {
  let res; try { res = await fetch(rgsUrl(path), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ sessionID: SID, ...body }) }); }
  catch (e) { throw { code: 'NETWORK' }; }
  let d = null; try { d = await res.json(); } catch (e) { /* no body */ }
  if (!res.ok) throw { code: (d && (d.error || d.code)) || 'HTTP_' + res.status, status: res.status };
  return d;
}
let AUTH = null, AUTH_ERR = null, REPLAYB = null;
if (REPLAY) {
  const seg = k => encodeURIComponent(QS.get(k) || '');
  try { const r = await fetch(rgsUrl(`/bet/replay/${seg('game')}/${seg('version')}/${encodeURIComponent(QS.get('mode') || 'BASE')}/${seg('event')}`)); if (r.ok) REPLAYB = await r.json(); else AUTH_ERR = { code: 'HTTP_' + r.status }; }
  catch (e) { AUTH_ERR = { code: 'NETWORK' }; }
  if (REPLAYB) { REPLAYB.mode = REPLAYB.mode || QS.get('mode') || 'BASE'; BETS.splice(0, BETS.length, (+QS.get('amount') || API) / API); BET = BETS[0]; BAL = 0; }
}
if (RGS_ON) { try { AUTH = await rgsPost('/wallet/authenticate', { language: QS.get('lang') || 'en' }); } catch (e) { AUTH_ERR = e; } }
if (RGSH && !REPLAY && !SID) AUTH_ERR = { code: 'ERR_IS' };   // an RGS with no session never falls back to the local books
if (REPLAY && !REPLAYB && !AUTH_ERR) AUTH_ERR = { code: 'REPLAY' };
const FATAL = !!RGSH && !!AUTH_ERR;   // nothing can be played: the notice stays, the balance is hidden, the controls are off (Engine self-check 17 Dec)
// bet levels: the server's list, kept only where it sits inside minBet..maxBet and on the stepBet grid (Engine AI review 17 Dec)
if (AUTH) {
  const c = AUTH.config || {}, mn = c.minBet ?? 0, mx = c.maxBet ?? Infinity, st = c.stepBet || 0;
  let lv = (c.betLevels || []).filter(v => v >= mn && v <= mx && (!st || Math.abs(v / st - Math.round(v / st)) < 1e-9));
  if (!lv.length) lv = [mn || API];
  BETS.splice(0, BETS.length, ...lv.map(v => v / API));
  const d = (c.defaultBetLevel ?? API) / API; BET = BETS.includes(d) ? d : BETS.reduce((a, v) => Math.abs(v - d) < Math.abs(a - d) ? v : a, BETS[0]);
  BAL = ((AUTH.balance && AUTH.balance.amount) || 0) / API;
}
const nearestBetI = v => BETS.reduce((bi, x, i) => Math.abs(x - v) < Math.abs(BETS[bi] - v) ? i : bi, 0);
// a round the RGS still has open from an earlier visit: it is shown at its own bet and mode, then ended
let RESUME = AUTH && AUTH.round && AUTH.round.active !== false && Array.isArray(AUTH.round.state) && AUTH.round.state.length ? AUTH.round : null;
if (RESUME && RESUME.amount) BET = RESUME.amount / API;

// ---------- sound (ElevenLabs takes mastered by tools/sfx_master.py + mus_master.py) ----------
// buses: sfx / music / room ambience -> master. Round robin over 2-3 takes with pitch jitter; unlocked on the first tap.
const SFX = ['pop', 'pop_b', 'pop_c', 'drop', 'drop_b', 'drop_c', 'click', 'win', 'ring', 'bite', 'whoosh', 'wild', 'wild_b', 'scatter', 'scatter_b',
  'trigger', 'mult', 'fanfare', 'sticky', 'bonk', 'moth', 'squeak', 'nibble'];
const AU = { ctx: null, buf: {}, last: {}, cur: null, src: null, amb: null,
  sfxOn: localStorage.getItem('sh_sfx') !== '0' && !QS.has('mute'), musOn: localStorage.getItem('sh_mus') !== '0' && !QS.has('mute') };
function auInit() {
  if (AU.ctx) { if (AU.ctx.state !== 'running') AU.ctx.resume(); return; }
  const ctx = AU.ctx = new (window.AudioContext || window.webkitAudioContext)();
  AU.master = ctx.createGain(); AU.master.connect(ctx.destination);
  AU.fx = ctx.createGain(); AU.fx.connect(AU.master); AU.fx.gain.value = AU.sfxOn ? 1 : 0;
  AU.mus = ctx.createGain(); AU.mus.connect(AU.master); AU.mus.gain.value = AU.musOn ? .5 : 0;     // beds ~6 dB under the effects
  AU.ambG = ctx.createGain(); AU.ambG.connect(AU.master); AU.ambG.gain.value = AU.sfxOn ? .8 : 0;
  const get = async (k, path) => { try { AU.buf[k] = await ctx.decodeAudioData(await (await fetch(path)).arrayBuffer()); } catch (e) { console.warn('sound', k, e); } };
  get('m_base', './assets/music/base.m4a').then(() => music(STATE.bonus ? 'bonus' : 'base'));
  get('m_amb', './assets/music/amb.m4a').then(ambience);
  get('m_bonus', './assets/music/bonus.m4a').then(() => { if (STATE.bonus) music('bonus'); });
  SFX.forEach(k => get(k, `./assets/sfx/${k}.m4a`));
}
window.addEventListener('pointerdown', auInit); window.addEventListener('keydown', auInit);
function sfx(k, o = {}) {
  if (!AU.ctx || !AU.sfxOn) return;
  const vs = [k, k + '_b', k + '_c'].filter(v => AU.buf[v]); if (!vs.length) return;
  let v = vs[Math.floor(Math.random() * vs.length)]; if (vs.length > 1 && v === AU.last[k]) v = vs[(vs.indexOf(v) + 1) % vs.length]; AU.last[k] = v;
  const s = AU.ctx.createBufferSource(), g = AU.ctx.createGain(); s.buffer = AU.buf[v];
  const j = o.jit ?? .04; s.playbackRate.value = (o.rate || 1) * (1 + (Math.random() * 2 - 1) * j) * (SPEED > 1 ? 1.04 : 1);
  g.gain.value = o.vol ?? 1; s.connect(g); g.connect(AU.fx); s.start(AU.ctx.currentTime + (o.at || 0) / Math.max(1, SPEED));
}
function music(k) {
  if (!AU.ctx || AU.cur === k || !AU.buf['m_' + k]) return;
  const t = AU.ctx.currentTime, old = AU.src; AU.cur = k;
  if (old) { old.g.gain.setValueAtTime(old.g.gain.value, t); old.g.gain.linearRampToValueAtTime(0, t + 1.2); old.stop(t + 1.3); }
  const s = AU.ctx.createBufferSource(), g = AU.ctx.createGain(); s.buffer = AU.buf['m_' + k]; s.loop = true; s.g = g;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + 1.0); s.connect(g); g.connect(AU.mus); s.start(t); AU.src = s;
  if (AU.amb) AU.amb.g.gain.linearRampToValueAtTime(k === 'base' ? 1 : 0, t + 1.2);        // the night room is heard in the base game only
}
function ambience() {
  if (!AU.ctx || AU.amb || !AU.buf.m_amb) return;
  const s = AU.ctx.createBufferSource(), g = AU.ctx.createGain(); s.buffer = AU.buf.m_amb; s.loop = true; s.g = g; g.gain.value = AU.cur === 'bonus' ? 0 : 1;
  s.connect(g); g.connect(AU.ambG); s.start(); AU.amb = s;
}
function setSound(fx, mus) {
  AU.sfxOn = fx; AU.musOn = mus; localStorage.setItem('sh_sfx', fx ? '1' : '0'); localStorage.setItem('sh_mus', mus ? '1' : '0');
  if (AU.ctx) { const t = AU.ctx.currentTime; AU.fx.gain.setTargetAtTime(fx ? 1 : 0, t, .05); AU.ambG.gain.setTargetAtTime(fx ? .8 : 0, t, .05); AU.mus.gain.setTargetAtTime(mus ? .5 : 0, t, .05); }
}
// Money (Engine AI review 17 Dec: BTC shows 6 decimals; a sub-cent amount is never rounded away: decimals widen until exact, up to 6).
// The hand-lettered font has $, and (17 Dec) drawn euro and yen signs; other currencies show their code after the amount.
const CUR = ((AUTH && AUTH.balance && AUTH.balance.currency) || QS.get('currency') || 'USD').toUpperCase();   // live: the RGS says
const SOCIAL = QS.get('social') === 'true' || CUR === 'XGC' || CUR === 'XSC' || CUR === 'XEC' || !!(AUTH && AUTH.config && AUTH.config.jurisdiction && AUTH.config.jurisdiction.socialCasino);
const CUR_DP = { BTC: 6, ETH: 6, LTC: 6, BCH: 6, DOGE: 4, TRX: 4, XRP: 4, SOL: 4, JPY: 0, KRW: 0, IDR: 0, VND: 0, CLP: 0 };
const CUR_TAG = { USD: ['$', ''], CAD: ['CA$', ''], MXN: ['MX$', ''], EUR: ['\u20ac', ''], JPY: ['\u00a5', ''], XGC: ['', ' GC'], XSC: ['', ' SC'], XEC: ['', ' SC'] };
function money(v, count = false) {
  const base = CUR_DP[CUR] ?? 2; let d = base;
  if (!count) while (d < 6 && Math.abs(Math.round(v * 10 ** d) / 10 ** d - v) > 1e-9 * Math.max(1, Math.abs(v))) d++;
  const s = (Math.round(v * 10 ** d) / 10 ** d).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
  const [pre, post] = CUR_TAG[CUR] || ['', ' ' + CUR]; return pre + s + post;
}
const W_ = (n, s) => (SOCIAL ? s : n);   // normal / social wording (Engine's restricted-word list)
const amt = tenths => tenths / 10 * BET;     // book amounts are tenths of the base bet

// ---------- scene ----------
const bgC = new PIXI.Container(), world = new PIXI.Container(), ui = new PIXI.Container(), fly = new PIXI.Container(), over = new PIXI.Container();
app.stage.addChild(bgC, world, fly, ui, over);
const ROOMS = { night: spr('room_night'), warm: spr('room_warm'), gold: spr('room_gold') };
for (const k in ROOMS) { bgC.addChild(ROOMS[k]); ROOMS[k].alpha = k === 'night' ? 1 : 0; }
let ROOM = 'night';
async function setRoom(k, ms = 900) { if (k === ROOM) return; const a = ROOMS[k], b = ROOMS[ROOM]; bgC.addChild(a); a.alpha = 0; ROOM = k; await to(a, { alpha: 1 }, ms, E.inOut); b.alpha = 0; }
// bonus entry / exit: the new room opens out of a ring of spinning sweets (no cross-fade)
async function irisRoom(k, cx, cy, ms = 760) {
  if (k === ROOM) return; const a = ROOMS[k], b = ROOMS[ROOM]; ROOM = k;
  const W = L.W, H = L.H, R = Math.hypot(Math.max(cx, W - cx), Math.max(cy, H - cy)) * 1.08;
  const m = new PIXI.Graphics(); bgC.addChild(a); a.alpha = 1; bgC.addChild(m); a.mask = m;
  const ringC = new PIXI.Container(); fly.addChild(ringC); const n = 18, sw = Math.min(W, H) * .085, sp = [];
  for (let j = 0; j < n; j++) { const s = spr('sym_' + 'HGBWPFOS'[j % 8]); s.scale.set(sw / s.texture.height * (.8 + (j % 3) * .15)); ringC.addChild(s); sp.push(s); }
  sfx('whoosh', { vol: .9, rate: .8 });
  await anim(ms, p => { const r = Math.max(2, R * p); m.clear().circle(cx, cy, r).fill(0xffffff);
    sp.forEach((s, j) => { const a0 = j / n * Math.PI * 2 + p * 2.6; s.position.set(cx + Math.cos(a0) * r, cy + Math.sin(a0) * r); s.rotation = a0 + p * 7; }); }, E.inOut);
  a.mask = null; m.destroy(); ringC.destroy({ children: true }); b.alpha = 0;
}
function shake(ms = 380, amp = 10) { return anim(ms, p => { const d = (1 - p) * amp; world.x = (Math.random() * 2 - 1) * d; world.y = (Math.random() * 2 - 1) * d; }, E.lin).then(() => { world.x = 0; world.y = 0; }); }

// board = frame + grid (masked) + fx, all in local units (cell = 200)
const board = new PIXI.Container(); world.addChild(board);
const frameC = new PIXI.Container(); board.addChild(frameC);
(function buildFrame() {   // only the dark filler behind the tray; the chocolate bar frame is built after the tray (buildBarFrame)
  const W = COLS * C, H = ROWS * C;
  const inner = new PIXI.Sprite(T.frame_inner); inner.position.set(-10, -10); inner.width = W + 20; inner.height = H + 20; frameC.addChild(inner);
})();
// ---------- reel window: cream chocolate-box tray (Dave, 17 Dec: cream window + milk chocolate frame and bar) ----------
const TRAY = 0xf6e4bf;
(function buildTray() {
  const W = COLS * C, H = ROWS * C, TR = 40, g = new PIXI.Graphics().roundRect(-8, -8, W + 16, H + 16, TR).fill(TRAY); g.isTray = true; frameC.addChild(g);   // rounded to match the frame's rounded inner corners (Dave 18 Dec)
  for (let i = 0; i < N; i++) {
    if (T.tray_cup) { const s = spr('tray_cup'); s.isTray = true; s.width = s.height = C - 6; s.position.set((i % COLS + .5) * C, (Math.floor(i / COLS) + .5) * C); frameC.addChild(s); }
    else g.roundRect((i % COLS) * C + 8, Math.floor(i / COLS) * C + 8, C - 16, C - 16, 30).fill(0xedd3a0);
  }
})();
// ---------- reel frame: a giant milk chocolate bar (Dave 18 Dec picked option A of three). Pieces from art/tools/frame_options.py:
// 4 corners + 4 side bands, each band repeats a whole number of chocolate squares, so nothing is stretched at any screen size.
const FPAD = .7, FW = 6 + 2 * FPAD, FH = 5 + 2 * FPAD;   // board + frame, in cells (layout)
(function buildBarFrame() {
  const hb = [207, 215, 1046, 1039], P = { tl: [0, 0, 542, 562], tr: [884, 0, 1254, 562], bl: [0, 914, 372, 1254], br: [884, 914, 1254, 1254],
    top: [542, 0, 884, 219], bottom: [372, 1035, 717, 1254], left: [0, 562, 211, 914], right: [1042, 562, 1254, 914] };   // art/cut_milk/frameopt/bar/spec.json
  const W = COLS * C, H = ROWS * C, k = .64, HX0 = -6, HY0 = -6, HX1 = W + 6, HY1 = H + 6;
  const X = (x, side) => side === 'L' ? HX0 + (x - hb[0]) * k : HX1 + (x - hb[2]) * k, Y = (y, side) => side === 'T' ? HY0 + (y - hb[1]) * k : HY1 + (y - hb[3]) * k;
  const g = new PIXI.Container(); frameC.addChild(g);
  const tex = n => T['fb_' + n], sc = n => (P[n][2] - P[n][0]) / tex(n).width;   // the webp may be scaled from the cut
  const band = (n, horiz, x0, y0, len) => { const t = tex(n), kk = k * sc(n), tl = horiz ? t.width : t.height, m = Math.max(1, Math.round(len / (tl * kk))), sl = len / (m * tl);
    const ts = new PIXI.TilingSprite({ texture: t, width: horiz ? len : t.width * kk, height: horiz ? t.height * kk : len }); ts.tileScale.set(horiz ? sl : kk, horiz ? kk : sl); ts.position.set(x0, y0); g.addChild(ts); };
  const xl = X(P.tl[2], 'L'), xr = X(P.tr[0], 'R'), xbl = X(P.bl[2], 'L'), xbr = X(P.br[0], 'R'), yt = Y(P.tl[3], 'T'), yb = Y(P.bl[1], 'B'), ytr = Y(P.tr[3], 'T'), ybr = Y(P.br[1], 'B');
  band('top', true, xl, Y(P.top[1], 'T'), xr - xl); band('bottom', true, xbl, Y(P.bottom[1], 'B'), xbr - xbl);
  band('left', false, X(P.left[0], 'L'), yt, yb - yt); band('right', false, X(P.right[0], 'R'), ytr, ybr - ytr);
  for (const [n, sx, sy] of [['tl', 'L', 'T'], ['tr', 'R', 'T'], ['bl', 'L', 'B'], ['br', 'R', 'B']]) { const s = new PIXI.Sprite(tex(n)); s.scale.set(k * sc(n)); s.position.set(X(P[n][0], sx), Y(P[n][1], sy)); g.addChild(s); }
})();
const gridC = new PIXI.Container(); board.addChild(gridC);
const gmask = new PIXI.Graphics().roundRect(-4, -4, COLS * C + 8, ROWS * C + 8, 36).fill(0xffffff); board.addChild(gmask); gridC.mask = gmask;
const fxC = new PIXI.Container(); board.addChild(fxC);
const cellX = i => (i % COLS + .5) * C, cellY = i => (Math.floor(i / COLS) + .5) * C;

// meter (local units = meter texture pixels at the built size)
const meterC = new PIXI.Container(); world.addChild(meterC);
const meterS = spr('meter', 0, 0); meterC.addChild(meterS);
const MK = MAN.meter[1] / 1532;                  // built meter vs the measured 600x1532 cut
const SOCK = [[299, 1230], [298, 1016], [300, 805], [298, 595], [298, 384]].map(([x, y]) => [x * MK, y * MK]);
const rings = SOCK.map(([x, y], i) => { const r = spr('ring_' + (i + 1)); r.position.set(x, y); r.width = r.height = 205 * MK; r.visible = false; r.base = r.scale.x; meterC.addChild(r); return r; });
const meterWord = txt('SUGAR', 64 * MK * 1.25, CREAM, .2); meterWord.position.set(300 * MK, 214 * MK); meterC.addChild(meterWord);
const WORD_K = meterWord.scale.x;
function setMeterWord(w) { meterWord.text = w; meterWord.scale.set(WORD_K); const mw = 330 * MK; if (meterWord.width > mw) meterWord.scale.set(WORD_K * mw / meterWord.width); }   // fits the sign (Dave 17 Dec)
// bonus spins plaque: the painted cream panel (nine-sliced so its frame keeps its shape) covers the top two sockets, so SPINS and the
// count never sit on the empty socket rings (Dave 17 Dec: "feast and spins dont fit properly")
// FREE SPINS counter: a plaque centred on the chocolate frame's top band, like BALANCE / WIN (Dave 18 Dec: "put it on top of the reels")
const SPW = 360, SPH = 132;   // board units (cell = 200)
const spinsPlate = new PIXI.Container(); spinsPlate.position.set(COLS * C / 2, -74); spinsPlate.visible = false; board.addChild(spinsPlate);
{ const bg = new PIXI.Sprite(T.bar_plaque_1); bg.anchor.set(.5); bg.width = SPW; bg.height = SPH; spinsPlate.addChild(bg); }
const spinsLbl = txt('FREE SPINS', SPH * .24, 0x7a3c16, 0); spinsLbl.style.stroke = { width: 0 }; spinsLbl.position.set(0, -SPH * .21); spinsPlate.addChild(spinsLbl);
const spinsTxt = txt('', SPH * .5, 0x3b1608, 0); spinsTxt.style.stroke = { width: 0 }; spinsTxt.position.set(0, SPH * .1); spinsPlate.addChild(spinsTxt);
function fitSpins() { spinsTxt.scale.set(1); const mw = SPW * .8; if (spinsTxt.width > mw) spinsTxt.scale.set(mw / spinsTxt.width); }

// sloth (local units = his texture pixels, anchor bottom centre)
const slothC = new PIXI.Container(); world.addChild(slothC);
const chairS = spr('sloth_chair', .5, 1); slothC.addChild(chairS);   // still armchair; only he breathes (Dave 17 Dec)
const SH = MAN.sloth_open[1], SW = MAN.sloth_open[0], SK = SH / 1303;
// he breathes as a bent mesh: chest, arms and head rise and widen about his waist; from the lap down (legs, feet) nothing moves
// (Dave 18 Dec: "his legs shouldnt go bigger and smaller too")
const slothS = new PIXI.MeshPlane({ texture: T.sloth_open, verticesX: 14, verticesY: 28 }); slothS.position.set(-SW / 2, -SH); slothC.addChild(slothS);
const BREATH = (() => { const p = slothS.geometry.positions, base = Float32Array.from(p), wt = new Float32Array(p.length / 2);
  for (let i = 0; i < wt.length; i++) { const f = base[i * 2 + 1] / SH, t = Math.min(1, Math.max(0, (.6 - f) / .18)); wt[i] = t * t * (3 - 2 * t); }
  return { base, wt }; })();
function breathe(b) {
  const g = slothS.geometry, p = g.positions, { base, wt } = BREATH, yw = SH * .6, cx = SW * .47;
  for (let i = 0; i < wt.length; i++) { const w = wt[i] * b; p[i * 2] = base[i * 2] + (base[i * 2] - cx) * w * .005; p[i * 2 + 1] = base[i * 2 + 1] + (base[i * 2 + 1] - yw) * w * .014; }
  g.getBuffer('aPosition').update();
}
const MOUTH = [470 * SK - SW / 2, 500 * SK - SH];   // mouth in slothC local coords
let FACE = 'open', blinkT = 2.5, faceHold = 0;
function face(k, hold = 0) { FACE = k; faceHold = hold; slothS.texture = T['sloth_' + k]; }
// ---------- living room 1: the moth (ChatGPT pose sheet art/cut/moth, 12 poses). Flits round the lamp, bumps the shade,
// lands on the sloth's head or armrest, fans its wings, rubs its antennae; any win sends it back up. ----------
const mothC = new PIXI.Container(); const mothS = spr('moth_01'); mothC.addChild(mothS);
const MO = { st: 'orbit', t: 0, x: -999, y: -999, vx: 0, next: 6 + Math.random() * 6, fr: 0, ph: Math.random() * 9, pose: 1, dur: 0, perch: 0, pt: 0, flip: 1, bank: 0 };
const PERCH = [[505 * SK - SW / 2, 40 * SK - SH], [868 * SK - SW / 2, 662 * SK - SH]];
function lampPt() { return world.toLocal(ROOMS.night.toGlobal(new PIXI.Point(1280 - 768, 290 - 512))); }
function perchPt(k) { const b = 1 + Math.sin(CLOCK * 1.7) * .009; return world.toLocal(slothC.toGlobal(new PIXI.Point(PERCH[k][0], PERCH[k][1] * b))); }
function mothScare() { if (MO.st === 'perch' || MO.st === 'go') { sfx('moth', { vol: .8 }); MO.st = 'orbit'; MO.t = 0; MO.next = 10 + Math.random() * 10; } }
function mothTick(dt) {
  if (!L.W) return;
  const size = SH * slothC.scale.y * .17; mothS.height = size; mothS.width = size * Math.sign(mothS.scale.x || 1) * MO.flip;
  let c = lampPt(); if (L.port || c.x < size * 2 || c.x > L.W - size * 2 || c.y < size || c.y > L.H * .6) { const h = perchPt(0); c = { x: h.x - size * 1.2, y: h.y - size * 1.6 }; }
  MO.t += dt; MO.fr += dt; let tx, ty, fly = true, k = 3;
  if (MO.st === 'orbit') {
    tx = c.x + Math.sin(CLOCK * 1.25 + MO.ph) * size * 1.7 + Math.sin(CLOCK * 3.3) * size * .35;
    ty = c.y - size * .2 + Math.cos(CLOCK * 1.9 + MO.ph) * size * .8 + Math.sin(CLOCK * 4.7) * size * .25;
    if ((MO.next -= dt) <= 0) { MO.t = 0; if (Math.random() < .35) MO.st = 'bump'; else { sfx('moth', { vol: .6 }); MO.st = 'go'; MO.perch = Math.random() < .7 ? 0 : 1; } }
  } else if (MO.st === 'bump') {
    if (MO.t < .55) { tx = c.x; ty = c.y; k = 6; MO.bonked = 0; }
    else if (!MO.bonked) { MO.bonked = 1; sfx('bonk'); }
    else { fly = false; MO.pose = 8; tx = c.x + size * .3 * MO.flip; ty = c.y + size * (.4 + (MO.t - .55) * .8); k = 5;
      if (MO.t > 1.5) { MO.st = 'orbit'; MO.next = 8 + Math.random() * 8; } }
  } else if (MO.st === 'go') {
    const p = perchPt(MO.perch); tx = p.x; ty = p.y - size * .3; k = 2.2;
    if (Math.hypot(tx - MO.x, ty - MO.y) < size * .12) { MO.st = 'perch'; MO.t = 0; MO.dur = 7 + Math.random() * 6; MO.pose = 10; MO.pt = .35; }
  } else {                                                    // perched: fold, fan, rub antennae
    const p = perchPt(MO.perch); tx = p.x; ty = p.y - size * .3; k = 30; fly = false;
    if ((MO.pt -= dt) <= 0) { const r = Math.random(); MO.pose = MO.pose === 11 ? 10 : r < .45 ? 9 : r < .7 ? 10 : r < .88 ? 11 : 12; MO.pt = MO.pose === 12 ? 1.6 : MO.pose === 11 ? .5 : .9 + Math.random() * 1.4; }
    if (MO.t > MO.dur) { MO.st = 'orbit'; MO.next = 12 + Math.random() * 12; }
  }
  if (MO.x < -900) { MO.x = tx; MO.y = ty; }
  const nx = MO.x + (tx - MO.x) * Math.min(1, dt * k), vx = (nx - MO.x) / Math.max(dt, 1e-3); MO.y += (ty - MO.y) * Math.min(1, dt * k); MO.x = nx;
  if (fly) {
    const dir = vx > size * .15 ? 1 : vx < -size * .15 ? -1 : MO.flip; if (dir !== MO.flip) { MO.flip = dir; MO.bank = .14; }
    if ((MO.bank -= dt) > 0) MO.pose = 7; else if (Math.abs(vx) < size * .25) MO.pose = 5 + (Math.floor(MO.fr * 14) % 2); else MO.pose = 1 + (Math.floor(MO.fr * 16) % 4);
  }
  const key = 'moth_' + String(MO.pose).padStart(2, '0'); if (mothS.texture !== T[key]) mothS.texture = T[key];
  mothS.width = size * (MO.pose >= 5 && MO.pose !== 7 && MO.pose !== 8 ? 1 : MO.flip); mothS.height = size;
  mothC.position.set(MO.x, MO.y + (fly ? Math.sin(MO.fr * 9) * size * .06 : 0));
}

// ---------- living room 2: the mouse (ChatGPT pose sheet art/cut/mouse, 12 poses). Lives behind the armchair. After a win it sneaks out
// for a crumb; after a big win it steals a whole chunk; a new spin while it is out makes it jump and bolt. ----------
const mouseC = new PIXI.Container(); const mouseS = spr('mouse_01', .5, .82); mouseC.addChild(mouseS); mouseC.visible = false;
const MS = { steps: [], i: 0, t: 0, x: 0, fr: 0, idleT: 35 + Math.random() * 25 };
const HOLE = [330 * SK - SW / 2, -26 * SK], EDGE = [20 * SK - SW / 2, -26 * SK];
function mousePt(p) { return world.toLocal(slothC.toGlobal(new PIXI.Point(p[0], p[1]))); }
function mouseGo(kind) {
  if (MS.steps.length) return;
  const run = { cyc: [2, 3, 4, 5], fps: 15 };
  const out = kind === 'chunk' ? [{ pose: 6, dur: .8 }, { pose: 11, dur: 2, squash: 1 }, { pose: 12, dur: .1 }, { ...run, cyc: [12], fps: 1, home: 1, hop: 1, flip: 1 }]
    : kind === 'crumb' ? [{ pose: 6, dur: .6 }, { pose: 7, dur: .5 }, { pose: 8, dur: 1.4, nib: 1 }, { pose: 9, dur: .9, squash: 1 }, { ...run, home: 1, flip: 1 }]
    : [{ pose: 6, dur: 1.1 }, { ...run, home: 1, flip: 1 }];             // idle visit: sniff and go home
  MS.steps = [{ pose: 1, dur: .9, at: 'edge', flip: -1 }, { ...run, to: kind === 'idle' ? 1.6 : 3.2, flip: -1 }, ...out]; MS.i = 0; MS.t = 0; MS.x = null; mouseC.visible = true;
}
function mouseScare() { if (!MS.steps.length || MS.steps[MS.i].home) return; sfx('squeak', { rate: 1.15 }); MS.steps = [{ pose: 10, dur: .4, jump: 1 }, { cyc: [2, 3, 4, 5], fps: 18, home: 1, flip: 1, fast: 1 }]; MS.i = 0; MS.t = 0; }
function mouseTick(dt) {
  if (!MS.steps.length) { if (!STATE.busy && !over.children.length && (MS.idleT -= dt) <= 0) { MS.idleT = 40 + Math.random() * 30; mouseGo('idle'); } return; }
  const size = SH * slothC.scale.y * .23, st = MS.steps[MS.i], edge = mousePt(EDGE), hole = mousePt(HOLE);
  if (MS.x === null) MS.x = edge.x + size * .25;
  MS.t += dt; MS.fr += dt; let pose = st.pose, dy = 0, sx = 1, sy = 1;
  if (st.cyc) {
    pose = st.cyc[Math.floor(MS.fr * st.fps) % st.cyc.length];
    const sp = size * (st.fast ? 6 : 3.6) * (st.home ? 1 : -1); MS.x += sp * dt; dy = -Math.abs(Math.sin(MS.fr * (st.hop ? 9 : 15))) * size * (st.hop ? .12 : .05);
    const goal = st.home ? hole.x : Math.max(size, edge.x - size * st.to * (L.port ? .6 : 1));
    if (st.home ? MS.x >= goal : MS.x <= goal) { MS.x = goal; MS.i++; MS.t = 0; }
  } else if (MS.t >= st.dur) { MS.i++; MS.t = 0; }
  if (st !== MS.lastSt) { MS.lastSt = st; if (st.nib) sfx('nibble'); else if (st.pose === 1) sfx('squeak', { vol: .7 }); else if (st.squash && st.pose === 11) sfx('nibble', { rate: .8 }); }
  if (st.nib) dy = -Math.abs(Math.sin(MS.t * 14)) * size * .03;
  if (st.squash) { const q = Math.sin(MS.t * 9) * Math.exp(-MS.t * 2.5) * .08; sx = 1 + q; sy = 1 - q; }
  if (st.jump) dy = -Math.sin(Math.min(1, MS.t / st.dur) * Math.PI) * size * .5;
  if (MS.i >= MS.steps.length) { MS.steps = []; mouseC.visible = false; return; }
  const key = 'mouse_' + String(pose).padStart(2, '0'); if (mouseS.texture !== T[key]) mouseS.texture = T[key];
  const f = (st.flip ?? MS.steps.find(z => z.flip)?.flip ?? 1) * (pose === 11 ? 1 : 1);
  mouseS.height = size * sy; mouseS.width = size * sx * (pose === 11 ? 1 : f);
  mouseC.position.set(MS.x, edge.y + dy);
}

function idle(dt) {
  const b = Math.sin(CLOCK * 1.7);
  breathe(b);                                                         // breathing (upper body only)
  if (faceHold > 0) { faceHold -= dt; if (faceHold <= 0) face(STATE.bonus ? 'wired' : 'open'); }
  else if ((blinkT -= dt) <= 0) {
    if (slothS.texture === T.sloth_blink) { face(STATE.bonus ? 'wired' : 'open'); blinkT = 2 + Math.random() * 4; }
    else { slothS.texture = T.sloth_blink; blinkT = .13; }
  }
  for (const c of STATE.cells) if (c && c.sticky && !c.spent) c.inner.rotation = Math.sin(CLOCK * 3 + c.i) * .04;
  if (badge.visible) badgeS.rotation = Math.sin(CLOCK * 1.3) * .05;
  if (LIVE) { mothTick(dt); mouseTick(dt); }
}

const logo = spr('logo'); world.addChild(logo);
const badge = new PIXI.Container(); const badgeS = spr('ui_badge'); const badgeT = txt('x1', 170, GOLD, .12); badge.addChild(badgeS, badgeT); badge.visible = false; meterC.addChild(badge);
badge.position.set(300 * MK, 1123 * MK); /* covers the bottom two sockets */ badge.scale.set(430 * MK / MAN.ui_badge[0]); badge.base = badge.scale.x;

// ---------- bet bar ----------
const bar = new PIXI.Container(); ui.addChild(bar);
const STH = T.bar_strip_tile.height;   // bar texture height (178 painted, 356 after the x4 upscale)
const strip = new PIXI.TilingSprite({ texture: T.bar_strip_tile, width: 100, height: STH }); bar.addChild(strip);
function plaque(key, label) {
  const c = new PIXI.Container(); c.bg = new PIXI.Sprite(T[key]); c.bg.anchor.set(.5); c.lab = txt(label, 20, 0x7a3c16, 0); c.val = txt('0.00', 30, 0x3b1608, 0);
  c.lab.style.stroke = { width: 0 }; c.val.style.stroke = { width: 0 }; c.addChild(c.bg, c.lab, c.val); bar.addChild(c); return c;
}
function button(key, label, fn) {
  const c = new PIXI.Container(); c.s = spr(key); c.addChild(c.s);
  if (label) { c.l = txt(label, 14, CREAM, .25); c.addChild(c.l); }
  c.eventMode = 'static'; c.cursor = 'pointer';
  c.on('pointerdown', () => { c.s.scale.set(c.s.scale.x * .9); sfx('click', { rate: key === 'bar_spin' ? .85 : 1 }); }); c.on('pointerup', () => layout()); c.on('pointerupoutside', () => layout());
  c.on('pointertap', fn); bar.addChild(c); return c;
}
const P = { bal: plaque('bar_plaque_2', 'BALANCE'), bet: plaque('bar_plaque_3', W_('BET', 'PLAY')), win: plaque('bar_plaque_1', 'WIN') };
const B = {
  menu: button('bar_menu', 'MENU', () => openMenu()),
  info: button('bar_info', 'INFO', () => openInfo()),
  minus: button('bar_minus', '', () => stepBet(-1)),
  plus: button('bar_plus', '', () => stepBet(1)),
  turbo: button('bar_turbo', 'TURBO', () => setTurbo(!TURBO)),
  spin: button('bar_spin', '', () => onSpin()),
  auto: button('bar_auto', 'AUTO', () => { if (AUTO) { AUTO = 0; showBar(); } else openAuto(); }),   // running: press = STOP
};
let AUTO = 0;
function setTurbo(on) { TURBO = on; localStorage.setItem('sh_turbo', on ? '1' : '0'); showBar(); }   // kept across reloads (guideline 107)
function stepBet(d) { if (FATAL) { fatalNote(); return; } if (STATE.busy || REPLAYB) return; if (RESUME) { resumeNote(); return; } let i = BETS.indexOf(BET); if (i < 0) i = nearestBetI(BET); BET = BETS[Math.max(0, Math.min(BETS.length - 1, i + d))]; showBar(); }
function showBar(win) {
  P.bal.val.text = money(BAL); P.bet.val.text = money(BET * MODE.cost); if (win !== undefined) P.win.val.text = money(win);
  B.turbo.s.tint = TURBO ? 0xff8a7a : 0xffffff; B.auto.s.tint = AUTO ? 0xff8a7a : 0xffffff;   // on: the cream button turns raspberry if (B.auto.l) B.auto.l.text = AUTO ? `STOP ${AUTO}` : 'AUTO';
  B.spin.alpha = 1; B.spin.s.tint = STATE.busy ? 0xd9c9c4 : 0xffffff;   // solid, only a touch darker while spinning (Dave 18 Dec) B.minus.alpha = B.plus.alpha = STATE.busy ? .5 : 1;
  if (REPLAYB || FATAL) { B.minus.visible = B.plus.visible = B.auto.visible = false; if (typeof buyBtn !== 'undefined') buyBtn.visible = false; P.bal.val.text = '-'; }
  if (FATAL) { B.spin.alpha = .4; P.bet.val.text = P.win.val.text = '-'; }
  fitVals();
}
// label + value as one block centred in the plaque's cream window (the cream spans about 18%..82% of the plaque's height)
function plaqueText(p, ph) { p.lab.style.fontSize = ph * .23; p.val.style.fontSize = ph * .47; p.lab.position.set(0, -ph * .21); p.val.position.set(0, ph * .1); }   // big values (Dave 18 Dec: hard to read)
// long currencies (BTC, MXN, social coins): the value shrinks to fit its plaque instead of spilling over
function fitVals() { for (const k in P) { const p = P[k], v = p.val; v.scale.set(1); const room = p.bg.width * .86; if (v.width > room) v.scale.set(room / v.width); } }

// ---------- layout ----------
let L = {};
function cover(s, W, H) { const k = Math.max(W / s.texture.width, H / s.texture.height); s.scale.set(k); s.position.set(W / 2, H / 2); }
function layout() {
  const W = app.screen.width, H = app.screen.height, port = H > W * 1.05;
  for (const k in ROOMS) cover(ROOMS[k], W, H);
  // bar first: it keeps a readable minimum height, the game fits in what is left
  let barH, gameH;
  const bw = (s, h) => { const k = h / s.texture.height; s.scale.set(k); return s.texture.width * k; };
  if (!port) {
    barH = Math.max(Math.min(34, W / 16.5), Math.min(H * .125, W / 15)); gameH = H - barH;   // never wider than the screen (400x225: Dave 18 Dec)   // taller: readable on a laptop (Dave 18 Dec)
    strip.height = STH; strip.tileScale.set(1); strip.width = W / (barH / STH); strip.scale.set(barH / STH); strip.position.set(0, H - barH);
    const cy = H - barH / 2, ph = barH * .86, bh = barH * .6;
    let x = barH * .3;
    const ib = (b) => { const w = bw(b.s, bh); b.position.set(x + w / 2, b.l ? cy - barH * .08 : cy); if (b.l) { b.l.style.fontSize = barH * .17; b.l.position.set(0, barH * .37); } x += w + barH * .18; };   // button + label centred on the bar; -/+ centred on the plaques (Dave 18 Dec)
    const pl = (p, w) => { p.bg.width = w; p.bg.height = ph; p.position.set(x + w / 2, cy); plaqueText(p, ph); x += w + barH * .14; };
    ib(B.menu); ib(B.info); pl(P.bal, barH * 2.9); ib(B.minus); pl(P.bet, barH * 2.0); ib(B.plus);
    const wx = x;
    const sw = bw(B.spin.s, barH * 1.5);
    let rx = W - barH * .35;
    B.auto.position.set(rx - bw(B.auto.s, bh) / 2, cy - barH * .08); rx -= bw(B.auto.s, bh) + barH * .2;
    B.spin.position.set(rx - sw / 2, H - barH * .78); rx -= sw + barH * .2;
    const tw = bw(B.turbo.s, bh); B.turbo.position.set(rx - tw / 2, cy - barH * .08); rx -= tw;
    // WIN: centred on the screen when there is room, otherwise fitted between the bet buttons and turbo (400x225 reviewer size)
    const room = rx - barH * .18 - (wx + barH * .06), ww = Math.min(barH * 3.2, room);
    x = Math.max(wx + barH * .06, Math.min(W / 2 - ww / 2, rx - barH * .18 - ww)); pl(P.win, ww);
    for (const b of [B.auto, B.turbo]) if (b.l) { b.l.style.fontSize = barH * .17; b.l.position.set(0, barH * .37); }
    // game: [logo / meter] [board] [sloth]
    const c = Math.min((gameH * .965) / (FH + .16), W / (13.6 + FW - 6.84)), lc = c / C;
    const totalW = c * (2.05 + .3 + FW + .1 + 4.1), left = (W - totalW) / 2;
    const top = (gameH - c * FH) / 2 + c * FPAD;
    board.scale.set(lc); board.position.set(left + c * (2.05 + .3 + FPAD), top);
    const lw = c * 2.3; logo.scale.set(lw / logo.texture.width); logo.position.set(left + c * 1.05, Math.max(logo.height / 2 + 4, top - c * .1));
    const mh = Math.min(c * 4.55, gameH - (logo.y + logo.height * .5) - c * .3); meterC.scale.set(mh / meterS.texture.height); meterC.rotation = 0;
    meterC.position.set(left + c * 1.05 - meterS.texture.width * meterC.scale.x / 2, gameH - mh - c * .2);
    for (const r of rings) r.rotation = 0; meterWord.rotation = badge.rotation = 0; setMeterWord(meterWord.text);
    const sh = Math.min(gameH * .74, c * 5.5); slothC.scale.set(sh / SH);
    slothC.position.set(Math.min(left + totalW - c * 1.9, W - SW * slothC.scale.x * .5), gameH + barH * .05);
  } else {
    // PHONE (Dave 18 Dec): the bar holds only SPIN, BET and the small buttons; BALANCE + WIN sit on top of the reels; the sloth sits on the
    // frame between them and the sugar meter stands upright beside him (no sideways meter).
    // bar = one clean row (MENU INFO | SPIN | TURBO AUTO); - BET + sits above the SPIN button (Dave 18 Dec)
    const u = Math.max(30, Math.min(W / 8.2, H * .075)); barH = u * 1.55;
    strip.tileScale.set(1); strip.height = STH; strip.scale.set(barH / STH); strip.width = W / (barH / STH); strip.position.set(0, H - barH);
    const cy = H - barH / 2, bh = u * .72, sb = u * 1.6;
    bw(B.spin.s, sb); B.spin.position.set(W / 2, cy - u * .14);
    const lab = b => { if (b.l) { b.l.style.fontSize = u * .24; b.l.position.set(0, bh * .66); } };
    const put = (b, x) => { bw(b.s, bh); b.position.set(x, cy - u * .12); lab(b); };
    put(B.menu, W * .09); put(B.info, W * .24); put(B.turbo, W * .76); put(B.auto, W * .91);
    const bph = u * .86, bpw = Math.min(W * .4, u * 3.3), yb = cy - u * .14 - sb / 2 - u * .06 - bph / 2;
    P.bet.bg.width = bpw; P.bet.bg.height = bph; P.bet.position.set(W / 2, yb); plaqueText(P.bet, bph);
    bw(B.minus.s, u * .78); bw(B.plus.s, u * .78); B.minus.position.set(W / 2 - bpw / 2 - u * .52, yb); B.plus.position.set(W / 2 + bpw / 2 + u * .52, yb);
    gameH = yb - bph / 2 - u * .08;
    // game: [meter | sloth | logo + buy] standing on the frame, BALANCE / WIN on the frame's top band, the board below
    const c = Math.min(W * .97 / FW, (gameH * .985) / (FH + 4.3)), lc = c / C;
    const boardTop = gameH - c * FH - c * .04, fl = (W - c * FW) / 2, fr = W - fl;
    board.scale.set(lc); board.position.set((W - c * 6) / 2, boardTop + c * FPAD);
    // BALANCE / WIN fit inside the chocolate border's top band, clear of the gold-foil corner and nearer the middle (Dave 18 Dec)
    const ph = c * .66, pw = Math.min(W * .28, c * 2.0), py = boardTop + c * .345;   // the middle stays free for the FREE SPINS plaque
    for (const [pp, x] of [[P.bal, fl + c * .55 + pw / 2], [P.win, fr - c * .55 - pw / 2]]) { pp.bg.width = pw; pp.bg.height = ph; pp.position.set(x, py); plaqueText(pp, ph); }
    const room = py - ph / 2;                                   // everything above the plaques
    const sh = Math.min(room * .97, W * .5 * SH / SW); slothC.scale.set(sh / SH); slothC.position.set(W / 2, boardTop + c * .2);   // chair legs on the frame
    const slothL = W / 2 - SW * slothC.scale.x * .5;
    const mh = Math.min(room * .94, (slothL - fl) / (meterS.texture.width / meterS.texture.height) * .9); meterC.scale.set(mh / meterS.texture.height); meterC.rotation = 0;
    const mw = meterS.texture.width * meterC.scale.x; meterC.position.set((fl + slothL) / 2 - mw / 2, room - mh - c * .03);
    for (const r of rings) r.rotation = 0; meterWord.rotation = badge.rotation = 0; setMeterWord(meterWord.text);
    const slothR = W / 2 + SW * slothC.scale.x * .5, rw = fr - slothR;
    const lw = Math.min(rw * .98, W * .3); logo.scale.set(lw / logo.texture.width); logo.position.set((slothR + fr) / 2, logo.height / 2 + Math.max(4, room * .02));
    L.portBuy = { x: (slothR + fr) / 2, top: logo.y + logo.height / 2 + 4, bottom: room - 4, w: rw };
  }
  L = { ...L, W, H, port, barH, gameH };
  fitVals();
  if (window.SH) placeBuyBtn();
}
window.addEventListener('resize', () => requestAnimationFrame(layout));

// ---------- grid cells ----------
const STATE = { cells: Array(N).fill(null), busy: false, bonus: null, ring: 0, celebrated: false };
let ROUNDWIN = 0;
function makeCell(sym, i) {
  const c = new PIXI.Container(); c.inner = spr('sym_' + sym); const t = c.inner.texture, k = (LOW.includes(sym) ? 192 : sym === 'X' ? 186 : 196) / Math.max(t.width, t.height);
  c.inner.scale.set(k); c.addChild(c.inner); c.sym = sym; c.i = i; c.position.set(cellX(i), cellY(i)); gridC.addChild(c); return c;
}
const MAXSTICKY = 9;
function markSticky(c) {
  if (!c || c.tile) return; c.sticky = true; sfx('sticky', { vol: .9 });
  c.tile = new PIXI.Graphics().roundRect(-97, -97, 194, 194, 34).fill(GOLD).stroke({ width: 9, color: INK });
  c.addChildAt(c.tile, 0); c.tile.scale.set(0); anim(320, p => c.tile.scale.set(p), E.back);
}
function setSpent(c, on) { if (!c) return; c.spent = on; c.inner.tint = on ? 0xd0c4b0 : 0xffffff; c.inner.alpha = on ? .7 : 1; if (c.tile) c.tile.alpha = on ? .3 : 1; if (on) c.inner.rotation = 0; }
function setCell(i, c) { STATE.cells[i] = c; if (c) c.i = i; }
function boardStr() { return STATE.cells.map(c => c ? c.sym : '.').join(''); }

// crumbs: small flat chocolate bits with an ink edge (particles are code; Dave: effects in code)
const CRUMB = { F: 0xf3e2b8, O: 0xf28a1e, B: 0x7a3c16, S: 0x8a4a22, P: 0x9ccc3a, H: 0xd8243a, G: 0xf7c21c, W: 0xffd23a, X: 0xa13bd6 };
function crumbs(x, y, sym, n = 7, spread = 1) {
  for (let j = 0; j < n; j++) {
    const g = new PIXI.Graphics(), s = 10 + Math.random() * 16;
    g.roundRect(-s / 2, -s / 2, s, s * (.6 + Math.random() * .5), 4).fill(CRUMB[sym] ?? 0x7a3c16).stroke({ width: 4, color: INK });
    g.position.set(x, y); g.rotation = Math.random() * 6; fxC.addChild(g);
    const vx = (Math.random() - .5) * 900 * spread, vy = -(300 + Math.random() * 700) * spread, vr = (Math.random() - .5) * 12;
    anim(650 + Math.random() * 300, p => { const t = p * .9; g.x = x + vx * t; g.y = y + vy * t + 1700 * t * t; g.rotation += vr * .016; g.alpha = 1 - p * p; }, E.lin).then(() => g.destroy());
  }
}

// ---------- event players ----------
async function dropIn(boardS, sticky) {
  const old = STATE.cells.slice(), outs = [];
  const held = i => sticky && sticky.has(i) && old[i] && old[i].sticky;
  old.forEach((c, i) => { if (!c || held(i)) return; outs.push(to(c, { y: c.y + ROWS * C + C }, 300, E.in, (i % COLS) * 30 + (ROWS - 1 - Math.floor(i / COLS)) * 10).then(() => c.destroy())); setCell(i, null); });
  await wait(old.some(Boolean) ? 170 : 0);
  const ins = [];
  for (let i = 0; i < N; i++) {
    if (held(i)) { setCell(i, old[i]); continue; }
    const c = makeCell(boardS[i], i), ty = c.y; c.y = ty - ROWS * C - C * .6; setCell(i, c);
    const d = (i % COLS) * 55 + (ROWS - 1 - Math.floor(i / COLS)) * 28;
    ins.push(to(c, { y: ty }, 430, E.back, d));
  }
  for (let q = 0; q < COLS; q++) sfx('drop', { at: (q * 55 + 300) / 1000, vol: .8, rate: .95 + q * .02 });
  if ([...boardS].includes('W')) sfx('wild', { at: .55, vol: .8 });
  await Promise.all([...ins, ...outs]);
  for (let i = 0; i < N; i++) if (STATE.cells[i].sym !== boardS[i]) console.warn('board mismatch at spin', i, boardS);
  const sc = [...boardS].map((s, i) => s === 'X' ? i : -1).filter(i => i >= 0);
  sc.forEach((i, k) => sfx('scatter', { at: k * .12, rate: 2 ** (k * 2 / 12), jit: 0, vol: .9 }));
  if (sc.length) await Promise.all(sc.map(i => to(STATE.cells[i], { s: 1.18 }, 120).then(() => to(STATE.cells[i], { s: 1 }, 200, E.back))));
}

async function tumble(t) {
  const win = new Set(); t.clusters.forEach(c => c.cells.forEach(i => win.add(i))); mothScare();
  // win and dim states
  STATE.cells.forEach((c, i) => { if (!c) return; if (win.has(i)) { gridC.addChild(c); to(c, { s: 1.16 }, 240, E.back); } else to(c, { alpha: .32 }, 200); });
  // each cluster's win floats over it
  const placed = [];
  for (const cl of t.clusters) {
    let cx = cl.cells.reduce((a, i) => a + cellX(i), 0) / cl.cells.length, cy = cl.cells.reduce((a, i) => a + cellY(i), 0) / cl.cells.length;
    // labels never sit on each other: step down (or up near the bottom) until clear of earlier ones
    const dir = cy > ROWS * C / 2 ? -1 : 1;
    for (let k = 0; k < 8 && placed.some(([x, y]) => Math.abs(x - cx) < 330 && Math.abs(y - cy) < 120); k++) cy += dir * 125;
    placed.push([cx, cy]);
    const lab = txt(money(amt(cl.win)), 96, cl.mult > 1 ? GOLD : CREAM, .16); lab.position.set(cx, cy); lab.scale.set(0); fxC.addChild(lab);
    to(lab, { s: 1 }, 260, E.back).then(() => to(lab, { y: cy - 70 }, 700, E.out)).then(() => to(lab, { alpha: 0 }, 220)).then(() => lab.destroy());
  }
  const wiggle = anim(560, p => { for (const i of win) { const c = STATE.cells[i]; if (c) c.inner.rotation = Math.sin(p * 18) * .07 * (1 - p); } }, E.lin);
  showBar(amt(t.roundWin));
  await wiggle; await wait(90);
  if (t.ring) lightRing(t.ring);
  // burst
  sfx('pop', { rate: 2 ** (Math.min(t.step || 0, 7) / 12) }); if (t.clusters.some(c => c.mult > 1)) sfx('mult', { vol: .5, at: .05 });
  const rem = new Set(t.removed);
  for (const i of rem) { const c = STATE.cells[i]; if (!c) continue; crumbs(c.x, c.y, c.sym); to(c, { s: 1.4, alpha: 0 }, 180, E.out).then(() => c.destroy()); setCell(i, null); }
  for (const i of t.spent || []) setSpent(STATE.cells[i], true);
  STATE.cells.forEach(c => { if (c && !rem.has(c.i)) { to(c, { alpha: 1 }, 160); to(c, { s: 1 }, 160); c.inner.rotation = 0; } });
  if (t.maxWin) { await wait(200); return; }
  await wait(150);
  // fall: survivors drop, new cells come in from the top (gold sticky wilds hold their square)
  const st = STATE.bonus && STATE.bonus.sticky, falls = [];
  for (let q = 0; q < COLS; q++) {
    const slots = []; for (let r = ROWS - 1; r >= 0; r--) { const i = r * COLS + q; if (!(st && st.has(i))) slots.push(i); }
    const keep = slots.map(i => STATE.cells[i]).filter(Boolean), add = [...t.drop[q]].reverse();
    slots.forEach(i => setCell(i, null));
    slots.forEach((i, k) => {
      let c;
      if (k < keep.length) c = keep[k];
      else { const j = k - keep.length; c = makeCell(add[j], i); c.y = -(j + .5) * C - C * .4; }   // j = 0 is the lowest new cell, just above the grid
      setCell(i, c);
      if (c.y !== cellY(i)) falls.push(to(c, { y: cellY(i) }, 380, E.bounce, q * 35));
    });
  }
  if (falls.length) for (let q = 0; q < COLS; q++) sfx('drop', { at: (q * 35 + 250) / 1000, vol: .55 });
  await Promise.all(falls);
  if (st) for (let i = 0; i < N && st.size < MAXSTICKY; i++) { const c = STATE.cells[i]; if (c && c.sym === 'W' && !st.has(i)) { st.add(i); markSticky(c); } }
  // the sloth's wilds (ring 3 / 4)
  if (t.ringWilds && t.ringWilds.length) await slothWilds(t.ringWilds);
  if (t.multAfter) await bumpMult(t.multAfter);
  if (boardStr() !== t.board) console.warn('board mismatch after step', t.step, boardStr(), t.board);
}

function lightRing(n) {
  for (let k = 0; k < 5; k++) rings[k].visible = k < n;
  const r = rings[n - 1]; r.scale.set(r.base * 1.9); r.alpha = 0;
  to(r, { alpha: 1 }, 120); anim(380, p => r.scale.set(r.base * (1.9 - .9 * p)), E.back);
  const g = r.getGlobalPosition(), gw = r.getBounds().width / 1.9;
  for (let j = 0; j < 8; j++) { const s = spr('ring_' + n); s.width = s.height = gw * .22; s.position.copyFrom(g); fly.addChild(s); const a = j / 8 * 6.28, d = gw * .95; to(s, { x: g.x + Math.cos(a) * d, y: g.y + Math.sin(a) * d, alpha: 0 }, 450).then(() => s.destroy()); }
  sfx('ring', { rate: 2 ** ((n - 1) * 2 / 12), jit: 0 });
  if (n >= 3) { face('bite', .9); hop(); sfx('bite', { at: .1 }); }
  STATE.ring = n;
}
function hop() { const y0 = slothS.y; anim(360, p => { slothS.y = y0 - Math.sin(p * Math.PI) * 26; }, E.lin).then(() => slothS.y = y0); }

async function slothWilds(cells) {
  face('bite', 1.2); hop(); sfx('bite'); await wait(250);
  const from = slothC.toGlobal(new PIXI.Point(MOUTH[0], MOUTH[1]));
  await Promise.all(cells.map((i, j) => (async () => {
    await wait(j * 160);
    const tgt = gridC.toGlobal(new PIXI.Point(cellX(i), cellY(i))), sz = board.scale.x * 196;
    const w = spr('sym_W'); w.scale.set(sz / Math.max(w.texture.width, w.texture.height) * .4); fly.addChild(w); w.position.copyFrom(from);
    const k0 = w.scale.x, k1 = k0 / .4; sfx('whoosh', { rate: 1 + j * .05 });
    await anim(520, p => { w.x = from.x + (tgt.x - from.x) * p; w.y = from.y + (tgt.y - from.y) * p - Math.sin(p * Math.PI) * sz * 1.6; w.rotation = (1 - p) * 4; w.scale.set(k0 + (k1 - k0) * p); }, E.inOut);
    w.destroy(); const old = STATE.cells[i]; if (old) { crumbs(old.x, old.y, old.sym, 5); old.destroy(); }
    sfx('wild', { vol: .9 }); const c = makeCell('W', i); setCell(i, c); c.scale.set(1.35); to(c, { s: 1 }, 260, E.back);
  })()));
}

async function bumpMult(m) { sfx('mult', { rate: Math.min(1.5, 1 + Math.log2(m) * .04), jit: .01 }); badgeT.text = 'x' + m; const k = badge.base; await anim(320, p => badge.scale.set(k * (1 + .3 * Math.sin(p * Math.PI))), E.lin); badge.scale.set(k); }

function clearRings() { rings.forEach(r => r.visible = false); STATE.ring = 0; }

// bonus scenes (Stage 4 adds the full entry / exit)
const SCENE = { FEAST: ['warm', 'buy_feast', 'MIDNIGHT FEAST'], DIP: ['warm', 'buy_dip', 'DOUBLE DIP'], WIRED: ['warm', 'buy_wired', 'WIRED'], MELTDOWN: ['gold', 'buy_meltdown', 'TOTAL MELTDOWN'], GRAND: ['gold', 'ui_grand', 'GRAND FEAST'] };
function overlayCard(key, line, ms, where = 'below') {
  const W = L.W, H = L.H, dim = new PIXI.Graphics().rect(0, 0, W, H).fill({ color: 0x0b0614, alpha: .55 }); dim.alpha = 0; over.addChild(dim);
  const card = spr(key); const k = Math.min(H * .62 / card.texture.height, W * .7 / card.texture.width); card.scale.set(0); card.position.set(W / 2, H * .44); over.addChild(card);
  const ch = card.texture.height * k, cw = card.texture.width * k;
  const t = where === 'below' ? txt(line, Math.min(H * .07, W * .08), GOLD, .16) : txt(line, where === 'band' ? ch * .055 : ch * .16, 0x3b1608, 0);
  if (where !== 'below') t.style.stroke = { width: 0 };
  t.position.set(W / 2, where === 'band' ? H * .44 + ch * .375 : where === 'inside' ? H * .44 + ch * .05 : H * .44 + ch / 2 + H * .06);
  if (where !== 'below') { const m = Math.min(1, cw * .78 / t.width); t.scale.set(m); }
  t.alpha = 0; over.addChild(t);
  to(dim, { alpha: 1 }, 250); anim(520, p => card.scale.set(k * p), E.back); to(t, { alpha: 1 }, 300, E.out, 350);
  return wait(ms).then(async () => { await Promise.all([to(card, { alpha: 0, s: k * 1.15 }, 260), to(t, { alpha: 0 }, 200), to(dim, { alpha: 0 }, 300)]); dim.destroy(); card.destroy(); t.destroy(); });
}

const EV = {
  async spin(e) {
    if (e.n > 0) SPEED = 1;   // every free spin starts at normal speed again
    if (e.n === 0) clearRings();
    if (STATE.bonus) { STATE.bonus.left = Math.max(0, STATE.bonus.left - 1); spinsTxt.text = String(STATE.bonus.left); fitSpins(); STATE.cells.forEach(c => { if (c && c.spent) setSpent(c, false); }); }
    if (e.mult) badgeT.text = 'x' + e.mult;
    const st = e.sticky ? new Set(e.sticky) : null;
    if (STATE.bonus) STATE.bonus.sticky = st;
    await dropIn(e.board, st);
    if (st) for (const i of st) markSticky(STATE.cells[i]);
  },
  tumble,
  async spinEnd(e) {
    showBar(amt(e.roundWin));
    if (e.trigger) {
      face('wired', 3); hop(); sfx('trigger');
      const sc = e.scCells || [];
      await Promise.all(sc.map(i => anim(900, p => STATE.cells[i] && STATE.cells[i].scale.set(1 + .25 * Math.abs(Math.sin(p * Math.PI * 3))), E.lin)));
      if (e.ring >= 5) await anim(700, p => rings.forEach(r => r.scale.set(r.base * (1 + .2 * Math.abs(Math.sin(p * Math.PI * 2))))), E.lin);
    }
    if (STATE.bonus) { spinsTxt.text = String(e.spinsLeft ?? STATE.bonus.left); fitSpins(); STATE.bonus.left = e.spinsLeft ?? STATE.bonus.left; }
    if (e.win && !STATE.bonus) sfx('win', { vol: .7 });
    await wait(e.win ? 250 : 120);
  },
  async retrigger(e) { sfx('trigger', { vol: .8 }); STATE.bonus.left = e.spinsLeft; spinsTxt.text = String(e.spinsLeft); fitSpins(); face('bite', 1); hop(); await overlayCard('sym_X', `+${e.add} SPINS`, 1000); },
  async bonusStart(e) {
    const [room, card] = SCENE[e.bonus], W = L.W, H = L.H, band = card.startsWith('buy_'), big = e.bonus === 'GRAND' || e.bonus === 'MELTDOWN';
    STATE.bonus = { name: e.bonus, left: e.spins, sticky: null };
    // anticipation: the sloth jolts awake, the room shakes
    face('wired', 6); hop(); sfx('trigger'); await shake(big ? 520 : 380, Math.min(W, H) * (big ? .016 : .01));
    const dim = new PIXI.Graphics().rect(0, 0, W, H).fill({ color: 0x0b0614, alpha: .55 }); dim.alpha = 0; over.addChild(dim); to(dim, { alpha: 1 }, 260);
    const c = spr(card), k = Math.min(H * .6 / c.texture.height, W * .68 / c.texture.width), ch = c.texture.height * k, cw = c.texture.width * k, cy = H * .42;
    c.scale.set(k * .86, k * 1.16); c.position.set(W / 2, -ch * .6); over.addChild(c);
    // drop in, stretched; squash on landing, then settle with overshoot
    await anim(340, p => { c.y = -ch * .6 + (cy + ch * .6) * p; }, E.in);
    sfx('bonk', { vol: .9 }); sfx('fanfare', { vol: .8 }); shake(300, Math.min(W, H) * .012);
    for (let j = 0; j < 14; j++) { const g = spr(['sym_G', 'sym_W', 'sym_H', 'sym_X'][j % 4]); g.scale.set(H * .065 / g.texture.height); g.position.set(W / 2 + (Math.random() - .5) * cw * .8, cy + ch * .3); fly.addChild(g);
      const vx = (Math.random() - .5) * W * .8, vy = -H * (.35 + Math.random() * .45); anim(1000, p => { g.x += vx * .016; g.y = cy + ch * .3 + vy * p + H * 1.1 * p * p; g.rotation = p * 7; }, E.lin).then(() => g.destroy()); }
    await anim(460, p => { const q = Math.sin(p * Math.PI * 2.5) * (1 - p); c.scale.set(k * (1 + .16 * q), k * (1 - .16 * q)); c.rotation = q * .05; }, E.lin); c.scale.set(k); c.rotation = 0;
    // the line: spins, then the starting multiplier counting up
    const line = m => `${e.spins} SPINS  x${m}`;
    const t = band ? txt(line(1), ch * .055, 0x3b1608, 0) : txt(line(1), Math.min(H * .07, W * .08), GOLD, .16);
    if (band) t.style.stroke = { width: 0 }; t.position.set(W / 2, band ? cy + ch * .375 : cy + ch / 2 + H * .06); over.addChild(t);
    const fit = () => { t.scale.set(1); if (t.width > cw * .78) t.scale.set(cw * .78 / t.width); }; fit(); t.alpha = 0; await to(t, { alpha: 1 }, 220);
    if (e.mult > 1) { let last = 1; await anim(Math.min(1100, 260 + e.mult * 30), p => { const m = Math.max(1, Math.round(e.mult * p)); if (m !== last) { last = m; t.text = line(m); fit(); if (m % Math.max(1, Math.round(e.mult / 8)) === 0) sfx('mult', { vol: .6, rate: 1 + p * .4 }); } }, E.out); t.text = line(e.mult); fit(); }
    await anim(240, p => t.scale.set(t.scale.x * (1 + .012 * Math.sin(p * Math.PI))), E.lin);
    // behind the card, the bonus room opens out of a ring of sweets
    music('bonus'); await irisRoom(room, W / 2, cy, 760);
    clearRings(); rings.forEach(r => r.visible = false); setMeterWord('FEAST');
    // card shrinks into the meter: the spins and the multiplier land there
    const bp = meterC.toGlobal(badge.position), spp = spinsPlate.toGlobal(spinsTxt.position), x0 = c.x, y0 = c.y;
    to(dim, { alpha: 0 }, 420); to(t, { alpha: 0 }, 200); sfx('whoosh', { rate: 1.2 });
    await anim(480, p => { c.x = x0 + (bp.x - x0) * p; c.y = y0 + (bp.y - y0) * p - Math.sin(p * Math.PI) * H * .12; c.scale.set(k * (1 - .9 * p)); c.rotation = p * -.6; }, E.in);
    c.destroy(); t.destroy(); dim.destroy();
    badgeT.text = 'x' + e.mult; badge.visible = true; badge.scale.set(0); sfx('mult', { rate: 1.2 }); anim(450, p => badge.scale.set(badge.base * p), E.back);
    spinsTxt.text = String(e.spins); fitSpins(); spinsTxt.visible = spinsLbl.visible = spinsPlate.visible = true; spinsPlate.scale.set(0); anim(420, p => spinsPlate.scale.set(p), E.back, 90);
    for (let j = 0; j < 8; j++) { const g = spr(['sym_G', 'sym_H'][j % 2]); g.scale.set(L.H * .04 / g.texture.height); g.position.copyFrom(spp); fly.addChild(g); const an = j / 8 * Math.PI * 2, d = L.H * .13;
      anim(520, p => { g.x = spp.x + Math.cos(an) * d * p; g.y = spp.y + Math.sin(an) * d * p; g.alpha = 1 - p * p; g.rotation = p * 5; }, E.out).then(() => g.destroy()); }
    face('bite', 1.2); await wait(520);
  },
  async bonusEnd(e) {
    const [, card, name] = SCENE[e.bonus];
    await wait(300); face('bite', 1); sfx('nibble');
    await Promise.all([to(badge, { s: badge.base * 1.3 }, 160).then(() => to(badge, { s: 0 }, 240, E.in)), anim(300, p => spinsPlate.scale.set(1 - p), E.in)]);
    badge.visible = false; badge.scale.set(badge.base); spinsPlate.visible = false; spinsPlate.scale.set(1); setMeterWord('SUGAR');
    await tier(ROUNDWIN, name, card); STATE.celebrated = true;   // the round's one win readout
    STATE.bonus = null; face('blink', .6);
    music('base'); await irisRoom('night', L.W / 2, L.H * .45, 820); face('open');
  },
  async end(e) { if (!STATE.celebrated) await tier(amt(e.win)); STATE.celebrated = false; if (STATE.cells.some(c => !c)) await dropIn(FIRST_BOARD, null); /* a max-win round stops mid-tumble: refill so no empty cups are left */ const x = amt(e.win) / (BET * ROUNDMODE.cost); if (x >= 5) mouseGo('chunk'); else if (x > 0 && Math.random() < .6) mouseGo('crumb'); },
};

// win tiers by win / total cost (spins) : NICE 10x, BIG 30x, MEGA 100x, SUGAR OVERLOAD 500x of the base bet; buys by multiples of their price
async function tier(win, title = null, card = null) {
  const x = win / BET, cost = ROUNDMODE.cost, r = cost > 2 ? win / (BET * cost) : x;
  const lv = cost > 2 ? (r >= 25 ? 'rush' : r >= 8 ? 'mega' : r >= 3 ? 'big' : r >= 1.5 ? 'nice' : null) : (x >= 500 ? 'rush' : x >= 100 ? 'mega' : x >= 30 ? 'big' : x >= 10 ? 'nice' : null);
  if (!lv && !title) return;
  const W = L.W, H = L.H, dim = new PIXI.Graphics().rect(0, 0, W, H).fill({ color: 0x0b0614, alpha: .5 }); dim.alpha = 0; over.addChild(dim);
  const s = spr(lv ? 'tiers_' + lv : card), k = Math.min(H * (lv ? .5 : .46) / s.texture.height, W * .8 / s.texture.width); s.position.set(W / 2, H * .42); s.scale.set(0); over.addChild(s);
  const inBand = !lv && card && card.startsWith('buy_'), sh = s.texture.height * k;   // a buy card has its own painted band for the number
  const v = inBand ? txt('0.00', sh * .07, 0x3b1608, 0) : txt('0.00', Math.min(H * .1, W * .1), GOLD, .14); if (inBand) v.style.stroke = { width: 0 };
  v.position.set(W / 2, inBand ? H * .42 + sh * .375 : H * .42 + sh * .55 + H * .04); over.addChild(v);
  let hd = null; if (title && lv) { hd = txt(title, Math.min(H * .08, W * .085), CREAM, .18); hd.position.set(W / 2, Math.max(H * .07, H * .42 - s.texture.height * k * .55 - H * .02)); hd.alpha = 0; over.addChild(hd); to(hd, { alpha: 1 }, 260, E.out, 300); }
  face('wired', 4); hop(); sfx(lv === 'nice' ? 'win' : 'fanfare', { jit: 0 });
  to(dim, { alpha: 1 }, 220); await anim(520, p => { s.scale.set(k * p); s.rotation = (1 - p) * -.25; }, E.back);
  const dur = { nice: 1300, big: 2200, mega: 3000, rush: 4000 }[lv] || 1400;
  const g = s.getGlobalPosition(); const burst = setInterval(() => { for (let j = 0; j < 3; j++) { const c = spr(['sym_G', 'sym_W', 'sym_H'][j]); c.scale.set(H * .07 / c.texture.height); c.position.copyFrom(g); fly.addChild(c); const vx = (Math.random() - .5) * W * .9, vy = -H * (.4 + Math.random() * .5); anim(1100, p => { c.x = g.x + vx * p; c.y = g.y + vy * p + H * 1.2 * p * p; c.rotation = p * 6; }, E.lin).then(() => c.destroy()); } }, 140);
  const vfit = () => { if (!inBand) return; v.scale.set(1); const mw = s.texture.width * k * .7; if (v.width > mw) v.scale.set(mw / v.width); };
  await anim(dur, p => { v.text = money(win * p, true); vfit(); s.scale.set(k * (1 + .03 * Math.sin(p * 30))); }, E.out);
  clearInterval(burst); v.text = money(win); vfit();
  await wait(700);
  await Promise.all([to(s, { alpha: 0, s: k * 1.12 }, 250), to(v, { alpha: 0 }, 250), hd ? to(hd, { alpha: 0 }, 200) : 0, to(dim, { alpha: 0 }, 300)]); dim.destroy(); s.destroy(); v.destroy(); if (hd) hd.destroy();
}

// ---------- books ----------
const BOOKS = {};
async function books(mode) { if (BOOKS[mode]) return BOOKS[mode]; const b = await (await fetch(`./books/${mode}.json`)).json(); b.T = BigInt(b.totalWeight); b.books.forEach(x => x.w = BigInt(x.weight)); return BOOKS[mode] = b; }
function pick(b) {
  const want = (window.SH && window.SH.nextBook) || QS.get('book'); if (window.SH) window.SH.nextBook = null;
  if (want) { const f = b.books.find(x => String(x.id) === String(want)); if (f) return f; }
  if (QS.get('minwin')) { const m = +QS.get('minwin') * 100, f = b.books.filter(x => x.payoutMultiplier >= m); return f[Math.floor(Math.random() * f.length)]; }
  const r = BigInt(Math.floor(Math.random() * 2 ** 52)) * b.T / (2n ** 52n); let acc = 0n;
  for (const x of b.books) { acc += x.w; if (r < acc) return x; } return b.books[b.books.length - 1];
}
let MODE = { key: COST[QS.get('mode')] && !RGS_ON && !(REPLAYB && QS.get('mode') !== 'EXTRA_SUGAR') ? QS.get('mode') : 'BASE', cost: 1 }, ROUNDMODE = MODE;
MODE.cost = COST[MODE.key];


// ---------- bonus buy menu + EXTRA SUGAR ----------
const BUYS = [['FEAST_BUY', 'buy_feast', 'MIDNIGHT FEAST', 100], ['DOUBLE_DIP', 'buy_dip', 'DOUBLE DIP', 250], ['WIRED', 'buy_wired', 'WIRED', 500], ['TOTAL_MELTDOWN', 'buy_meltdown', 'TOTAL MELTDOWN', 1000]];
let ANTE = MODE.key === 'EXTRA_SUGAR', NEXTBUY = null;
const buyBtn = new PIXI.Container(); buyBtn.card = spr('buy_feast'); buyBtn.lab = txt(W_('BONUS BUY', 'FEATURES'), 60, GOLD, .2); buyBtn.lab.position.set(0, MAN.buy_feast[1] * .5 + 30);
buyBtn.addChild(buyBtn.card, buyBtn.lab); buyBtn.eventMode = 'static'; buyBtn.cursor = 'pointer'; buyBtn.on('pointertap', () => { sfx('click'); openBuy(); }); world.addChild(buyBtn);
function placeBuyBtn() {
  const pb = L.port && L.portBuy;
  const h = pb ? Math.min(pb.bottom - pb.top, pb.w * .95 * (MAN.buy_feast[1] + 110) / MAN.buy_feast[0]) : L.gameH * .25; buyBtn.scale.set(h / (MAN.buy_feast[1] + 110));
  buyBtn.position.set(pb ? pb.x : L.W - MAN.buy_feast[0] * buyBtn.scale.x * .75, pb ? pb.top + h * .45 : h * .52 + 8);
  buyBtn.rotation = .06;
}
function plaqueBtn(label, w, h, fn, tint = 0xffffff) {
  const c = new PIXI.Container(), b = new PIXI.Sprite(T.bar_plaque_3); b.anchor.set(.5); b.width = w; b.height = h; b.tint = tint;
  const t = txt(label, h * .42, 0x3b1608, 0); t.style.stroke = { width: 0 }; c.addChild(b, t); c.eventMode = 'static'; c.cursor = 'pointer';
  c.on('pointerdown', () => { c.scale.set(.93); sfx('click'); }); c.on('pointerup', () => c.scale.set(1)); c.on('pointerupoutside', () => c.scale.set(1)); c.on('pointertap', fn); return c;
}
async function openBuy() {
  if (FATAL) { fatalNote(); return; }
  if (REPLAYB) return;
  if (RESUME) { resumeNote(); return; }
  if (STATE.busy || over.children.length) return;
  const W = L.W, H = L.H, root = new PIXI.Container(); over.addChild(root);
  const dim = new PIXI.Graphics().rect(0, 0, W, H).fill({ color: 0x0b0614, alpha: .6 }); dim.eventMode = 'static'; root.addChild(dim);
  const box = new PIXI.Container(); root.addChild(box);
  const pw = Math.min(W * .94, H * (L.port ? .62 : 1.7)), ph = L.port ? Math.min(H * .86, pw * 1.75) : Math.min(H * .9, pw * .56);
  const pan = new PIXI.Sprite(T.ui_panel); pan.anchor.set(.5); pan.width = pw; pan.height = ph; box.addChild(pan);
  const ix = pw * .8, iy = ph * .74, y0 = -ph / 2 + ph * .14, AR = MAN.buy_feast[0] / MAN.buy_feast[1];
  const title = txt(W_('BONUS BUY', 'FEATURE ROUNDS'), iy * .085, GOLD, .16); title.position.set(0, y0 + iy * .03); box.addChild(title);
  const close = spr('ui_close'); close.width = close.height = Math.min(pw, ph) * .11; close.position.set(pw / 2 - close.width * .9, -ph / 2 + close.height * .95); close.eventMode = 'static'; close.cursor = 'pointer'; box.addChild(close);
  const done = () => { to(root, { alpha: 0 }, 180).then(() => root.destroy({ children: true })); };
  close.on('pointertap', () => { sfx('click'); done(); });
  const cols = L.port ? 2 : 4;
  let chh = L.port ? iy * .35 : iy * .66, cw = chh * AR; const maxw = ix / (cols + (cols - 1) * .12); if (cw > maxw) { cw = maxw; chh = cw / AR; }
  BUYS.forEach(([key, art, name, cost], j) => {
    const c = new PIXI.Container(), s = spr(art); s.width = cw; s.height = chh; c.addChild(s);
    const pr = txt(`${cost}x  ${money(cost * BET)}`, chh * .052, 0x3b1608, 0); pr.style.stroke = { width: 0 }; pr.position.set(0, chh * .375); pr.scale.set(Math.min(1, cw * .78 / pr.width)); c.addChild(pr);
    const col = j % cols, row = Math.floor(j / cols);
    c.position.set((col - (cols - 1) / 2) * cw * 1.12, y0 + iy * .1 + chh / 2 + row * chh * 1.05);
    c.eventMode = 'static'; c.cursor = 'pointer';
    c.on('pointerover', () => to(c, { s: 1.04 }, 120)); c.on('pointerout', () => to(c, { s: 1 }, 120));
    c.on('pointertap', () => { sfx('click'); confirmBuy(key, name, cost, root, done); });
    box.addChild(c); c.scale.set(0); anim(380, p => c.scale.set(p), E.back, 80 + j * 70);
  });
  // EXTRA SUGAR switch row along the bottom of the cream area
  const sy = y0 + iy * (L.port ? .87 : .845), sh = iy * (L.port ? .085 : .1);
  const sw = spr(ANTE ? 'ui_switch_on' : 'ui_switch_off'); sw.height = sh; sw.scale.x = sw.scale.y; sw.anchor.set(1, .5); box.addChild(sw);
  const st = txt('EXTRA SUGAR', sh * .5, 0x3b1608, 0); st.style.stroke = { width: 0 }; st.anchor.set(0, .5); box.addChild(st);
  const sd = txt(W_('1.5x BET - BONUS 2x AS OFTEN', '1.5x PLAY - BONUS 2x AS OFTEN'), sh * .3, 0x7a3c16, 0); sd.style.stroke = { width: 0 }; sd.anchor.set(0, .5); box.addChild(sd);
  const rowW = sw.width + sh * .3 + Math.max(st.width, sd.width), sx = -rowW / 2 + sw.width;
  sw.position.set(sx, sy); st.position.set(sx + sh * .3, sy - sh * .2); sd.position.set(sx + sh * .3, sy + sh * .3);
  const flip = async () => { sfx('sticky', { vol: .6, rate: 1.2 }); ANTE = !ANTE; sw.texture = T[ANTE ? 'ui_switch_on' : 'ui_switch_off']; await setMode(ANTE ? 'EXTRA_SUGAR' : 'BASE'); };
  sw.eventMode = 'static'; sw.cursor = 'pointer'; sw.on('pointertap', flip); st.eventMode = 'static'; st.on('pointertap', flip);
  box.position.set(W / 2, H / 2); box.scale.set(.85); box.alpha = 0; to(box, { s: 1, alpha: 1 }, 260, E.back);
}
function confirmBuy(key, name, cost, root, done) {
  const W = L.W, H = L.H, c = new PIXI.Container(); root.addChild(c);
  const sh = new PIXI.Graphics().rect(0, 0, W, H).fill({ color: 0x0b0614, alpha: .5 }); sh.eventMode = 'static'; c.addChild(sh);
  const pw = Math.min(W * .8, H * 1.1), ph = pw * .5, pan = new PIXI.Sprite(T.ui_panel); pan.anchor.set(.5); pan.width = pw; pan.height = ph; pan.position.set(W / 2, H / 2); c.addChild(pan);
  const q = txt(`${W_('BUY', 'PLAY')} ${name}\nFOR ${money(cost * BET)}?`, ph * .12, 0x3b1608, 0); q.style.stroke = { width: 0 }; q.position.set(W / 2, H / 2 - ph * .08); c.addChild(q);
  const yes = plaqueBtn(W_('BUY', 'PLAY'), pw * .26, ph * .2, async () => { done(); NEXTBUY = key; if (!RGS_ON) await books(key); onSpin(); }, 0xffd0dc);
  const no = plaqueBtn('CANCEL', pw * .26, ph * .2, () => c.destroy({ children: true }));
  yes.position.set(W / 2 - pw * .17, H / 2 + ph * .24); no.position.set(W / 2 + pw * .17, H / 2 + ph * .24); c.addChild(yes, no);
  c.alpha = 0; to(c, { alpha: 1 }, 160);
}

// ---------- info / rules (opens with the Mode | Cost | RTP | Max win table: Engine review fixes 2 and 3; RTP always shown) ----------
const PAYS = { G: [40, 50, 60, 80, 160, 300, 800, 2000], H: [30, 40, 50, 60, 100, 200, 500, 1500], P: [20, 25, 30, 40, 80, 160, 300, 1000],
  S: [16, 20, 25, 30, 50, 100, 200, 600], B: [12, 16, 20, 25, 40, 80, 160, 500], O: [10, 12, 16, 20, 30, 60, 120, 400], F: [8, 10, 12, 16, 25, 50, 100, 300] };
const BANDS = ['5', '6', '7', '8', '9-10', '11-13', '14-17', '18+'];   // rules.mjs band() with minCluster 5
const MODES_T = [['BASE SPIN', '1x', '20,000x'], ['EXTRA SUGAR', '1.5x', '20,000x'], ['MIDNIGHT FEAST', '100x', '2,500x'],
  ['DOUBLE DIP', '250x', '5,000x'], ['WIRED', '500x', '20,000x'], ['TOTAL MELTDOWN', '1000x', '20,000x']];
const DISCLAIMER = 'MALFUNCTION VOIDS ALL WINS AND PLAYS. A CONSISTENT INTERNET CONNECTION IS REQUIRED. IN THE EVENT OF A DISCONNECTION, RELOAD THE GAME TO FINISH ANY UNCOMPLETED ROUNDS. THE EXPECTED RETURN IS CALCULATED OVER MANY PLAYS. THE GAME DISPLAY IS NOT REPRESENTATIVE OF ANY PHYSICAL DEVICE AND IS FOR ILLUSTRATIVE PURPOSES ONLY. WINNINGS ARE SETTLED ACCORDING TO THE AMOUNT RECEIVED FROM THE REMOTE GAME SERVER AND NOT FROM EVENTS WITHIN THE WEB BROWSER. TM AND © 2026 ENGINE.';
// Every claim below was checked against math/rules.mjs + design.json (17 Dec): bands, wild rules, the meter (paid spins only), each bonus's
// start / climb / spins, retrigger (+5 spins, 30 at most, climb +1, GRAND +5), multiplier cap x1000, the per-mode cap, the ante rate (1 in 158 v 307).
const BUYONLY = W_('BUY ONLY', 'FEATURE ONLY'), BETW = W_('BET', 'PLAY AMOUNT');
const INFO_PAGES = [
  { title: 'GAME MODES', kind: 'modes' },
  { title: W_('PAYTABLE', 'SYMBOL WINS'), kind: 'pays' },
  { title: 'WILDS, SCATTERS, SUGAR', kind: 'feats', rows: [
    ['sym_W', 'WILD: THE GOLD BAR. IT JOINS ANY CHOCOLATE CLUSTER IT TOUCHES (IT CAN BE IN TWO AT ONCE). WILDS ON THEIR OWN DO NOT WIN.'],
    ['sym_X', 'SCATTER: THE SUGAR ORB. IT NEVER TUMBLES AWAY. AT THE END OF A SPIN, 3 ON THE BOARD START MIDNIGHT FEAST, 4 START DOUBLE DIP, 5 OR MORE START GRAND FEAST.'],
    ['ring_5', 'SUGAR METER (BASE GAME SPINS): EVERY WINNING TUMBLE LIGHTS A RING. RING 3: THE SLOTH THROWS 1 WILD ONTO THE BOARD, RING 4: 2 WILDS, RING 5: MIDNIGHT FEAST. IT EMPTIES AT THE START OF EVERY SPIN.']] },
  { title: 'THE BONUSES', kind: 'text', lines: [
    'MIDNIGHT FEAST: 10 SPINS. THE MULTIPLIER STARTS AT x1. EACH WINNING TUMBLE IS MULTIPLIED, THEN THE MULTIPLIER GOES UP BY 1. IT NEVER RESETS IN THE BONUS.',
    'DOUBLE DIP: 10 SPINS, STARTS AT x2, UP BY 2.   GRAND FEAST: 10 SPINS, STARTS AT x30, UP BY 12.',
    `WIRED (${BUYONLY}): 10 SPINS AS MIDNIGHT FEAST. THE FIRST 9 WILDS TO LAND TURN GOLD AND STAY FOR THE WHOLE BONUS. A GOLD WILD CAN BE IN ONE WIN PER SPIN.`,
    `TOTAL MELTDOWN (${BUYONLY}): 7 SPINS, STARTS AT x10, UP BY 3.`,
    '3 OR MORE SCATTERS ON A BONUS SPIN ADD 5 SPINS (30 SPINS AT MOST) AND THE CLIMB GROWS BY 1 (GRAND FEAST: BY 5). THE MULTIPLIER GOES UP TO x1000.'] },
  { title: 'CONTROLS', kind: 'text', lines: [
    'SPIN: PLAYS ONE SPIN. PRESS IT AGAIN, OR THE SPACE BAR, DURING A SPIN TO FINISH IT QUICKLY.',
    `- AND +: CHANGE THE ${BETW}. BALANCE, ${BETW} AND WIN ARE SHOWN ON THE BAR.`,
    'TURBO: FASTER SPINS. AUTO: CHOOSE 10, 25, 50 OR 100 SPINS, CHECK THE TOTAL, THEN START. PRESS STOP TO END AUTOPLAY.',
    `${W_('BONUS BUY', 'FEATURES')}: THE FOUR ${W_('BONUS BUYS', 'FEATURE ROUNDS')} AND THE EXTRA SUGAR SWITCH. EACH ONE ASKS YOU TO CONFIRM FIRST.`,
    'MENU: ALL SOUND ON OR OFF (EFFECTS AND MUSIC), MUSIC ON OR OFF, TURBO ON OR OFF, AND THESE RULES. INFO: THESE RULES. BACK AND NEXT TURN THE PAGES; X CLOSES A PANEL.'] },
  { title: 'GENERAL', kind: 'text', lines: [
    `CLUSTERS OF 5 OR MORE TOUCHING CHOCOLATES OF ONE KIND (UP, DOWN, LEFT, RIGHT) ${W_('PAY', 'WIN')}. WINNERS POP, THE REST FALL AND NEW ONES TUMBLE IN.`,
    `EXTRA SUGAR: 1.5x THE ${BETW}. THE BONUS COMES ABOUT TWICE AS OFTEN (ABOUT 1 IN 149 SPINS INSTEAD OF 1 IN 299).`,
    `RTP IS 96.50% IN EVERY MODE. MAX WINS ARE IN THE GAME MODES TABLE, AS A MULTIPLE OF THE BASE ${BETW}. A ROUND STOPS AT ITS MODE'S MAX WIN.`.replace("'", ''), DISCLAIMER], small: 3 },
];
function openInfo(page = 0) {
  if (over.children.length) return;
  const W = L.W, H = L.H, root = new PIXI.Container(); over.addChild(root);
  const dim = new PIXI.Graphics().rect(0, 0, W, H).fill({ color: 0x0b0614, alpha: .6 }); dim.eventMode = 'static'; root.addChild(dim);
  const box = new PIXI.Container(); root.addChild(box);
  const pw = Math.min(W * .94, H * (L.port ? .62 : 1.7)), ph = L.port ? Math.min(H * .86, pw * 1.75) : Math.min(H * .9, pw * .56);
  const pan = new PIXI.Sprite(T.ui_panel); pan.anchor.set(.5); pan.width = pw; pan.height = ph; box.addChild(pan);
  const ix = pw * .8, iy = ph * .74, y0 = -ph / 2 + ph * .14, U = Math.min(ix * (L.port ? .062 : .05), iy * (L.port ? .05 : .07));
  const close = spr('ui_close'); close.width = close.height = Math.min(pw, ph) * .11; close.position.set(pw / 2 - close.width * .9, -ph / 2 + close.height * .95); close.eventMode = 'static'; close.cursor = 'pointer'; box.addChild(close);
  const done = () => { to(root, { alpha: 0 }, 160).then(() => root.destroy({ children: true })); };
  close.on('pointertap', () => { sfx('click'); done(); });
  const body = new PIXI.Container(); box.addChild(body);
  const ink = (str, size, col = 0x3b1608, wrap = 0, align = 'center') => { const t = txt(str, size, col, 0); t.style.stroke = { width: 0 }; if (wrap) { t.style.wordWrap = true; t.style.wordWrapWidth = wrap; t.style.align = align; t.style.lineHeight = size * 1.12; } return t; };
  const pageTxt = ink('', U * .8, 0x7a3c16);
  const draw = () => {
    body.removeChildren().forEach(c => c.destroy({ children: true }));
    const P = INFO_PAGES[page], title = txt(P.title, U * 1.25, GOLD, .16); if (title.width > ix * .9) title.scale.set(ix * .9 / title.width); title.position.set(0, y0 + iy * .085); body.addChild(title);
    let y = y0 + iy * .2;
    if (P.kind === 'modes') {
      const cx = L.port ? [-ix * .27, ix * .05, ix * .22, ix * .41] : [-ix * .3, ix * .02, ix * .2, ix * .38], cmax = L.port ? [ix * .43, ix * .12, ix * .16, ix * .16] : [ix * .4, ix * .2, ix * .2, ix * .2], rh = Math.min(iy * .088, U * 1.6), fs = U * (L.port ? .8 : .9);
      ['MODE', W_('COST', 'PLAYS AT'), 'RTP', 'MAX WIN'].forEach((h, k) => { const t = ink(h, fs * .85, 0x7a3c16); t.position.set(cx[k], y); body.addChild(t); });
      const g = new PIXI.Graphics(); body.addChild(g);
      MODES_T.forEach(([n, c, m], r) => {
        const yy = y + (r + 1) * rh; if (r % 2 === 0) g.roundRect(-ix * .5, yy - rh * .46, ix, rh * .92, rh * .3).fill({ color: 0xead2a4, alpha: .7 });
        [n, c, '96.50%', m].forEach((v, k) => { const t = ink(v, fs); t.position.set(cx[k], yy); if (t.width > cmax[k]) t.scale.set(cmax[k] / t.width); body.addChild(t); });
      });
      const note = ink(W_('MAX WIN IS A MULTIPLE OF THE BASE BET. A BOUGHT MODE COSTS ITS MULTIPLE x THE BET.', 'MAX WIN IS A MULTIPLE OF THE BASE PLAY AMOUNT. A FEATURE ROUND PLAYS AT ITS MULTIPLE x THE PLAY AMOUNT.'), U * .62, 0x7a3c16, ix);
      note.position.set(0, y + 7.2 * rh); body.addChild(note);
    } else if (P.kind === 'pays') {
      // all 8 cluster bands for all 7 symbols, as multiples of the bet; on a phone the bands split into two stacked tables
      const keys = 'GHPSBOF', halves = L.port ? 2 : 1, per = BANDS.length / halves, nc = per + 1, cw = ix / nc;
      const rh = Math.min(cw * .9, iy * .7 / (halves * 8.4 + 1.6)), fs = Math.min(U * .78, cw * .3, rh * .62);
      const hd = ink('CLUSTER SIZE', fs * .8, 0x7a3c16); hd.position.set(cw * .5, y); body.addChild(hd); y += rh * .7;
      const g = new PIXI.Graphics(); body.addChild(g);
      for (let h = 0; h < halves; h++) {
        const bs = BANDS.slice(h * per, (h + 1) * per);
        bs.forEach((lab, j) => { const t = ink(lab, fs, 0x7a3c16); t.position.set(-ix / 2 + cw * (j + 1.5), y); body.addChild(t); });
        [...keys].forEach((k, r) => {
          const yy = y + rh * (r + 1.1); if (r % 2 === 0) g.roundRect(-ix * .5, yy - rh * .46, ix, rh * .92, rh * .3).fill({ color: 0xead2a4, alpha: .7 });
          const ic = spr('sym_' + k); ic.width = ic.height = rh * .9; ic.position.set(-ix / 2 + cw * .5, yy); body.addChild(ic);
          bs.forEach((_, j) => { const v = PAYS[k][h * per + j] / 10, t = ink(`${v.toLocaleString('en-US')}x`, fs); t.position.set(-ix / 2 + cw * (j + 1.5), yy); if (t.width > cw * .94) t.scale.set(cw * .94 / t.width); body.addChild(t); });
        });
        y += rh * 8.3;
      }
      const nt = ink(W_(`WINS ARE MULTIPLES OF THE BET. AT ${money(BET)}, 1x IS ${money(BET)}. IN A BONUS EACH WIN IS ALSO MULTIPLIED.`, `WINS ARE MULTIPLES OF THE PLAY AMOUNT. AT ${money(BET)}, 1x IS ${money(BET)}. IN A BONUS EACH WIN IS ALSO MULTIPLIED.`), U * .6, 0x7a3c16, ix);
      nt.anchor.set(.5, 0); nt.position.set(0, y - rh * .1); body.addChild(nt);
    } else if (P.kind === 'feats') {
      const rhh = iy * .24, isz = Math.min(rhh * .72, ix * .16);
      P.rows.forEach(([key, line], r) => {
        const cy = y + rhh * (r + .4); const ic = spr(key); ic.width = ic.height = isz; ic.position.set(-ix * .5 + isz * .55, cy); body.addChild(ic);
        const t = ink(line, U * .78, 0x3b1608, ix - isz * 1.3, 'left'); t.anchor.set(0, .5); t.position.set(-ix * .5 + isz * 1.2, cy); if (t.height > rhh * .95) t.scale.set(rhh * .95 / t.height); body.addChild(t);
      });
    } else {
      P.lines.forEach((line, k) => {
        const small = P.small === k, t = ink(line, U * (small ? .5 : .72), small ? 0x7a3c16 : 0x3b1608, ix, 'center'); t.anchor.set(.5, 0); t.position.set(0, y); body.addChild(t); y += t.height + U * .35;
      });
      const top = y0 + iy * .2, lim = y0 + iy * .9; if (y > lim) body.children.slice(1).forEach(c => { const k = (lim - top) / (y - top); c.scale.set(c.scale.x * k); c.y = top + (c.y - top) * k; });
    }
    pageTxt.text = `${page + 1} / ${INFO_PAGES.length}`;
  };
  const by = y0 + iy * 1.0, bh = Math.min(iy * .1, U * 1.6);
  const prev = plaqueBtn('BACK', bh * 2.6, bh, () => { page = (page + INFO_PAGES.length - 1) % INFO_PAGES.length; draw(); });
  const next = plaqueBtn('NEXT', bh * 2.6, bh, () => { page = (page + 1) % INFO_PAGES.length; draw(); });
  prev.position.set(-ix * .3, by); next.position.set(ix * .3, by); pageTxt.position.set(0, by); box.addChild(prev, next, pageTxt);
  draw();
  box.position.set(W / 2, H / 2); box.scale.set(.85); box.alpha = 0; to(box, { s: 1, alpha: 1 }, 240, E.back);
}
// ---------- autoplay: choose the count, see the cost, then START (Engine AI review 17 Dec, guideline 104) ----------
function openAuto() {
  if (FATAL) { fatalNote(); return; }
  if (REPLAYB) return;
  if (RESUME) { resumeNote(); return; }
  if (over.children.length || STATE.busy) return;
  const W = L.W, H = L.H, root = new PIXI.Container(); over.addChild(root);
  const dim = new PIXI.Graphics().rect(0, 0, W, H).fill({ color: 0x0b0614, alpha: .6 }); dim.eventMode = 'static'; root.addChild(dim);
  const box = new PIXI.Container(); root.addChild(box);
  const pw = Math.min(W * .92, H * (L.port ? .6 : 1.05)), ph = pw * (L.port ? 1.0 : .7);
  const pan = new PIXI.Sprite(T.ui_panel); pan.anchor.set(.5); pan.width = pw; pan.height = ph; box.addChild(pan);
  const iy = ph * .74, ix = pw * .78, y0 = -ph / 2 + ph * .14, bh = iy * .14;
  const title = txt('AUTOPLAY', bh * .9, GOLD, .16); title.position.set(0, y0 + iy * .07); box.addChild(title);
  const close = spr('ui_close'); close.width = close.height = Math.min(pw, ph) * .12; close.position.set(pw / 2 - close.width * .9, -ph / 2 + close.height * .95); close.eventMode = 'static'; close.cursor = 'pointer'; box.addChild(close);
  const done = () => { to(root, { alpha: 0 }, 160).then(() => root.destroy({ children: true })); };
  close.on('pointertap', () => { sfx('click'); done(); });
  const ink = (str, size, col) => { const t = txt(str, size, col, 0); t.style.stroke = { width: 0 }; t.style.wordWrap = true; t.style.wordWrapWidth = ix; t.style.align = 'center'; return t; };
  const note = ink(W_('PICK HOW MANY SPINS TO PLAY AT THE BET SHOWN. PRESS STOP ON THE BAR AT ANY TIME.', 'PICK HOW MANY SPINS TO PLAY AT THE PLAY AMOUNT SHOWN. PRESS STOP ON THE BAR AT ANY TIME.'), bh * .34, 0x7a3c16);
  note.position.set(0, y0 + iy * .21); box.addChild(note);
  let n = 0; const counts = [10, 25, 50, 100], cbs = [];
  const each = BET * MODE.cost, sum = ink('', bh * .4, 0x3b1608); sum.position.set(0, y0 + iy * .64); box.addChild(sum);
  const go = plaqueBtn('START', pw * .3, bh * 1.05, () => { if (!n) return; done(); AUTO = n; showBar(); onSpin(); }, 0xffd0dc);
  const no = plaqueBtn('CANCEL', pw * .3, bh * 1.05, done);
  const pick = k => { n = k; cbs.forEach(([c, v]) => { c.children[0].tint = v === k ? 0xffe36b : 0xffffff; }); go.alpha = 1;
    sum.text = `${k} SPINS AT ${money(each)}, ${money(each * k)} IN TOTAL`; if (sum.width > ix) sum.scale.set(ix / (sum.width / sum.scale.x)); };
  counts.forEach((k, j) => { const b = plaqueBtn(String(k), ix * .22, bh, () => pick(k)); b.position.set((j - 1.5) * ix * .26, y0 + iy * .45); box.addChild(b); cbs.push([b, k]); });
  sum.text = 'CHOOSE A NUMBER OF SPINS'; go.alpha = .5;
  go.position.set(-pw * .18, y0 + iy * .88); no.position.set(pw * .18, y0 + iy * .88); box.addChild(go, no);
  box.position.set(W / 2, H / 2); box.scale.set(.85); box.alpha = 0; to(box, { s: 1, alpha: 1 }, 240, E.back);
}
function openMenu() {
  if (over.children.length) return;
  const W = L.W, H = L.H, root = new PIXI.Container(); over.addChild(root);
  const dim = new PIXI.Graphics().rect(0, 0, W, H).fill({ color: 0x0b0614, alpha: .6 }); dim.eventMode = 'static'; root.addChild(dim);
  const box = new PIXI.Container(); root.addChild(box);
  const pw = Math.min(W * .9, H * (L.port ? .55 : .95)), ph = pw * (L.port ? 1.05 : .78);
  const pan = new PIXI.Sprite(T.ui_panel); pan.anchor.set(.5); pan.width = pw; pan.height = ph; box.addChild(pan);
  const iy = ph * .74, y0 = -ph / 2 + ph * .14, bh = iy * .15, bw = pw * .56;
  const title = txt('MENU', bh * .85, GOLD, .16); title.position.set(0, y0 + iy * .07); box.addChild(title);
  const close = spr('ui_close'); close.width = close.height = Math.min(pw, ph) * .12; close.position.set(pw / 2 - close.width * .9, -ph / 2 + close.height * .95); close.eventMode = 'static'; close.cursor = 'pointer'; box.addChild(close);
  const done = () => { to(root, { alpha: 0 }, 160).then(() => root.destroy({ children: true })); };
  close.on('pointertap', () => { sfx('click'); done(); }); dim.on('pointertap', done);
  const rows = [
    [() => `ALL SOUND  ${AU.sfxOn || AU.musOn ? 'ON' : 'OFF'}`, () => { const on = !(AU.sfxOn || AU.musOn); setSound(on, on); }, () => AU.sfxOn || AU.musOn],
    [() => `MUSIC  ${AU.musOn ? 'ON' : 'OFF'}`, () => setSound(AU.sfxOn, !AU.musOn), () => AU.musOn],
    [() => `TURBO  ${TURBO ? 'ON' : 'OFF'}`, () => setTurbo(!TURBO), () => TURBO],
    [() => 'RULES', () => { root.destroy({ children: true }); openInfo(); }, () => true]];
  const btns = [], sync = () => btns.forEach(([b, lab, on]) => { if (b.destroyed) return; b.children[1].text = lab(); b.children[0].tint = on() ? 0xffffff : 0xc9b79a; });
  rows.forEach(([lab, fn, on], r) => {
    const b = plaqueBtn(lab(), bw, bh, () => { fn(); sync(); }); btns.push([b, lab, on]);   // ALL SOUND also changes the MUSIC row
    b.children[0].tint = on() ? 0xffffff : 0xc9b79a; b.position.set(0, y0 + iy * (.3 + r * .225)); box.addChild(b);
  });
  box.position.set(W / 2, H / 2); box.scale.set(.85); box.alpha = 0; to(box, { s: 1, alpha: 1 }, 240, E.back);
}
async function setMode(key) { MODE = { key, cost: COST[key] }; showBar(); }

// painted notice on the panel: errors, connection, a resumed round. ms = 0 keeps it until tapped or replaced.
let NOTE = null;
function notice(line, line2 = '', ms = 2600) {
  if (NOTE && !NOTE.destroyed) NOTE.destroy({ children: true });
  const W = L.W, H = L.H, c = new PIXI.Container(); NOTE = c; over.addChild(c);
  const pw = Math.min(W * .86, H * .95), ph = pw * 433 / 800 * .62;
  const pan = new PIXI.Sprite(T.ui_panel); pan.anchor.set(.5); pan.width = pw; pan.height = ph; c.addChild(pan);
  const a = txt(line, ph * .17, GOLD, .16); a.position.set(0, line2 ? -ph * .1 : 0); c.addChild(a);
  if (a.width > pw * .8) a.scale.set(pw * .8 / a.width);
  if (line2) { const b = txt(line2, ph * .12, 0x7a3c16, 0); b.style.stroke = { width: 0 }; b.position.set(0, ph * .14); c.addChild(b); if (b.width > pw * .8) b.scale.set(pw * .8 / b.width); }
  c.position.set(W / 2, H * .42); c.scale.set(.85); c.alpha = 0; to(c, { s: 1, alpha: 1 }, 220, E.back);
  c.eventMode = 'static'; c.cursor = 'pointer';
  const gone = () => { if (c.destroyed) return; to(c, { alpha: 0 }, 180).then(() => { if (!c.destroyed) c.destroy({ children: true }); if (NOTE === c) NOTE = null; }); };
  c.on('pointertap', gone); if (ms) setTimeout(gone, ms);
  return c;
}
const resumeNote = () => notice('YOUR LAST ROUND IS WAITING', 'PRESS SPIN TO FINISH IT', 0);
function fatalNote() {
  const c = (AUTH_ERR && AUTH_ERR.code) || '';
  const [a, b] = REPLAY ? [W_('THIS REPLAY COULD NOT BE LOADED', 'THIS REPLAY COULD NOT BE LOADED'), 'PLEASE CLOSE IT AND TRY AGAIN']
    : c === 'NETWORK' ? ['CONNECTION LOST', 'PLEASE RELOAD THE GAME'] : c === 'ERR_LOC' ? ['NOT AVAILABLE HERE', ''] : /ERR_IS|ERR_ATE|HTTP_401|HTTP_403/.test(c) ? ['SESSION EXPIRED', 'PLEASE RELOAD THE GAME'] : ['SOMETHING WENT WRONG', 'PLEASE RELOAD THE GAME'];
  if (NOTE && !NOTE.destroyed && NOTE.fatal) return;
  const n = notice(a, b, 0); n.fatal = true; n.removeAllListeners('pointertap'); n.cursor = 'default';
}
function rgsFail(e) {
  if (FATAL) { fatalNote(); return; }
  AUTO = 0; showBar(); const c = (e && e.code) || '';
  const [a, b] = c === 'ERR_IPB' ? ['NOT ENOUGH BALANCE', ''] : c === 'NETWORK' ? ['CONNECTION LOST', 'CHECK YOUR CONNECTION AND TRY AGAIN']
    : /ERR_IS|ERR_ATE|HTTP_401|HTTP_403/.test(c) ? ['SESSION EXPIRED', 'PLEASE RELOAD THE GAME'] : c === 'ERR_GLE' ? [W_('BET LIMIT REACHED', 'LIMIT REACHED'), '']
    : c === 'ERR_LOC' ? ['NOT AVAILABLE HERE', ''] : ['SOMETHING WENT WRONG', 'PLEASE TRY AGAIN'];
  notice(a, b, /SESSION|AVAILABLE/.test(a) ? 0 : 3400);
}
async function rgsEnd() {   // settle a paying round; a dropped connection is retried, the win is never lost
  for (let i = 0; i < 8; i++) {
    try { const r = await rgsPost('/wallet/end-round', {}); if (r && r.balance) BAL = r.balance.amount / API; return true; }
    catch (e) { if (e.code !== 'NETWORK') { rgsFail(e); return false; } notice('CONNECTION LOST', 'TRYING AGAIN...', 2200); await new Promise(r => setTimeout(r, 2500)); }
  }
  rgsFail({ code: 'NETWORK' }); return false;
}

let REPLAY_GO = null;
const MODE_NAME = { BASE: 'BASE GAME', EXTRA_SUGAR: 'EXTRA SUGAR', FEAST_BUY: 'MIDNIGHT FEAST', DOUBLE_DIP: 'DOUBLE DIP', WIRED: 'WIRED', TOTAL_MELTDOWN: 'TOTAL MELTDOWN' };
function openReplay(again = false) {   // Engine's Bet Replay panel: what was played, what it cost, what it paid
  if (over.children.length) return;
  const R0 = REPLAYB, mk = R0.mode, cm = R0.costMultiplier || COST[mk] || 1, pm = +R0.payoutMultiplier || 0, base = BET;
  const W = L.W, H = L.H, root = new PIXI.Container(); over.addChild(root);
  const dim = new PIXI.Graphics().rect(0, 0, W, H).fill({ color: 0x0b0614, alpha: .6 }); dim.eventMode = 'static'; root.addChild(dim);
  const box = new PIXI.Container(); root.addChild(box);
  const pw = Math.min(W * .94, H * (L.port ? .62 : 1.15)), ph = pw * (L.port ? 1.15 : .72);
  const pan = new PIXI.Sprite(T.ui_panel); pan.anchor.set(.5); pan.width = pw; pan.height = ph; box.addChild(pan);
  const iy = ph * .76, ix = pw * .76, y0 = -ph / 2 + ph * .13, bh = iy * .11;
  const title = txt(W_('BET REPLAY', 'REPLAY'), bh * 1.05, GOLD, .16); title.position.set(0, y0 + iy * .05); box.addChild(title);
  const ink = (str, size, col) => { const t = txt(str, size, col, 0); t.style.stroke = { width: 0 }; return t; };
  const rows = [['MODE', MODE_NAME[mk] || mk], [W_('BASE BET', 'PLAY AMOUNT'), money(base)], [W_('COST MULTIPLIER', 'PLAY MULTIPLIER'), cm + 'x'],
    [W_('TOTAL BET COST', 'TOTAL PLAY'), money(base * cm)], [W_('PAYOUT MULTIPLIER', 'WIN MULTIPLIER'), pm.toLocaleString('en-US', { maximumFractionDigits: 2 }) + 'x'], ['TOTAL WIN', money(base * pm)]];
  const rh = iy * .6 / rows.length;
  rows.forEach(([a, b], j) => {
    const y = y0 + iy * .17 + rh * (j + .5), ta = ink(a, rh * .42, 0x7a3c16), tb = ink(b, rh * .5, j === 5 ? 0xb8341b : 0x3b1608);
    ta.anchor.set(0, .5); tb.anchor.set(1, .5); ta.position.set(-ix / 2, y); tb.position.set(ix / 2, y);
    if (ta.width > ix * .5) ta.scale.set(ix * .5 / ta.width); if (tb.width > ix * .46) tb.scale.set(ix * .46 / tb.width); box.addChild(ta, tb);
  });
  const note = ink(W_('THIS IS A REPLAY OF A PREVIOUS ROUND. NO BETS WILL BE PLACED.', 'THIS IS A REPLAY OF A PREVIOUS ROUND.'), bh * .36, 0x7a3c16);
  note.position.set(0, y0 + iy * .82); if (note.width > ix) note.scale.set(ix / note.width); box.addChild(note);
  const start = () => { if (root.destroyed) return; root.destroy({ children: true }); onSpin(); }; REPLAY_GO = start;
  const go = plaqueBtn(again ? 'PLAY AGAIN' : 'START REPLAY', pw * (L.port ? .56 : .38), bh * 1.1, start, 0xffd0dc);
  if (go.children[1].width > go.children[0].width * .84) go.children[1].scale.set(go.children[0].width * .84 / go.children[1].width);
  go.position.set(0, y0 + iy * .97); box.addChild(go);
  box.position.set(W / 2, H / 2); box.scale.set(.85); box.alpha = 0; to(box, { s: 1, alpha: 1 }, 240, E.back);
}

let SPIN_T0 = 0;
async function onSpin() {
  if (STATE.busy) { if (performance.now() - SPIN_T0 > 700) SPEED = 4; return; }   // tap again = quick finish of THIS spin only (Dave 18 Dec: WIRED ran in turbo); a stray tap right after BUY is ignored
  if (AUTH_ERR) { rgsFail(AUTH_ERR); return; }
  if (REPLAYB) {   // a replay: the round from the RGS, no bet, no balance change; the panel comes back at the end
    if (over.children.length) return;
    ROUNDMODE = { key: REPLAYB.mode, cost: REPLAYB.costMultiplier || COST[REPLAYB.mode] || 1 }; STATE.busy = true; SPEED = 1; showBar(0);
    ROUNDWIN = amt(((REPLAYB.state || []).at(-1) || {}).win || 0); STATE.celebrated = false;
    try { for (const e of REPLAYB.state || []) await EV[e.type](e); } catch (err) { console.error(err); }
    STATE.busy = false; SPEED = 1; showBar(); setTimeout(() => openReplay(true), 700); return;
  }
  const R = RESUME; RESUME = null;
  if (R) { AUTO = 0; NEXTBUY = null; BET = (R.amount || BET * API) / API; if (NOTE) { NOTE.destroy({ children: true }); NOTE = null; } }   // a resumed round keeps its own bet
  const mk = R ? (COST[R.mode] ? R.mode : 'BASE') : NEXTBUY || MODE.key; NEXTBUY = null;
  const M = mk === MODE.key ? MODE : { key: mk, cost: COST[mk] };
  const cost = BET * M.cost; if (!R && BAL < cost - 1e-9) { AUTO = 0; showBar(); notice('NOT ENOUGH BALANCE', '', 2400); return; }
  ROUNDMODE = M;
  STATE.busy = true; SPEED = 1; SPIN_T0 = performance.now();
  let b, open = false;
  if (R) { b = { id: R.betID, events: R.state }; open = true; }
  else if (RGS_ON) {   // the RGS decides the round and takes the bet; a paying round stays open until it has been shown
    showBar();
    try { const r = await rgsPost('/wallet/play', { amount: Math.round(BET * API), mode: mk });
      b = { id: r.round.betID, payoutMultiplier: r.round.payoutMultiplier, events: r.round.state }; open = !!r.round.active; if (r.balance) BAL = r.balance.amount / API; }
    catch (e) { STATE.busy = false; showBar(); rgsFail(e); return; }
  } else { BAL -= cost; b = pick(await books(mk)); }
  showBar(0); mouseScare(); window.SH.last = b;
  ROUNDWIN = amt(b.events[b.events.length - 1].win || 0); STATE.celebrated = false;
  try { for (const e of b.events) await EV[e.type](e); }
  catch (err) { console.error(err); }
  const won = amt(b.events[b.events.length - 1].win);
  if (RGS_ON) { if (open) { const ok = await rgsEnd(); if (!ok) AUTO = 0; } } else BAL += won;
  STATE.busy = false; SPEED = 1;
  if (R && !BETS.includes(BET)) BET = BETS[nearestBetI(BET)];
  if (AUTO > 0) AUTO--; showBar();
  if (AUTO > 0) setTimeout(onSpin, 350);
}
window.addEventListener('keydown', e => { if (e.code !== 'Space') return; e.preventDefault(); if (e.repeat) return;
  if (!STATE.busy && over.children.some(c => c !== NOTE)) return;   // a panel (rules, buy confirm, autoplay, replay) is open: space does nothing
  onSpin(); });

// ---------- start ----------
world.addChildAt(mouseC, world.getChildIndex(slothC)); world.addChild(mothC); layout(); LIVE = true;
await dropIn(FIRST_BOARD, null);
showBar(0);
placeBuyBtn();
window.SH = { parts: () => ({ B, P, buyBtn, board, logo, meterC, slothC, spinsPlate }), STATE, layout, onSpin, openReplay, REPLAY, startReplay: () => REPLAY_GO && REPLAY_GO(), RGS_ON, BETS, get BAL() { return BAL; }, get BET() { return BET; }, CUR, openBuy, openAuto, openInfo, openMenu, AU, sfx, get last() { return this._l; }, set last(v) { this._l = v; }, app, ready: true };
if (REPLAYB) openReplay(false); else if (RESUME) resumeNote(); else if (FATAL) fatalNote();
if (QS.has('autospin') && !RGSH) { AUTO = +QS.get('autospin') || 5; onSpin(); }
if (QS.has('mouse')) setTimeout(() => mouseGo(QS.get('mouse')), 300);
if (QS.has('info')) openInfo(+QS.get('info') || 0);
if (QS.has('menu')) openMenu();
if (QS.has('openbuy')) { await openBuy(); if (QS.get('openbuy') === 'confirm') setTimeout(() => confirmBuy('WIRED', 'WIRED', 500, over.children[0], () => {}), 500); }
