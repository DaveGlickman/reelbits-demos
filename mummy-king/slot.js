// Mummy King, Stage 4: the playable base game on the REAL books (math/library/ship). The scene is the approved still (title A, bar 2),
// exported by tools/s2b/still.py BGONLY; the coffin and him are page2's approved rig (frozen arm and lid hand), placed on the still's
// shut case. Every pose is a pure function of virtual time t: spins push key tracks at future times, render(t) draws them, so a capture
// is frame-exact and live play is the same code. Built by tools/s4/build_page.py from page2/slot.js + tools/s4/{head,app,game}.js.
import * as PIXI from './pixi.min.mjs';
const FORCEPOSE = null;
const QS0 = new URLSearchParams(location.search), qs = QS0.get('rgs_url') ? new URLSearchParams(QS0.has('capture') ? 'capture' : '') : QS0;   // on Engine's server none of our own test switches exist
const CAPTURE = qs.has('capture');
if (CAPTURE) document.body.classList.add('cap');
const R = await (await fetch('./assets/rig/rig.json')).json();
const RES = R.res || 1, AW = R.W, AH = R.H, D = R.deep;
const F = 1 / 60;


// =====================================================================================================================================
// Stage 6: Engine's game server (RGS), currency, social wording, safe storage, loading progress. Same flow as our published games.
// With rgs_url + sessionID in the address every round comes from the server; without them the local books play (demo, films, tests).
// Money from the server is in micro-units (x1,000,000).
// =====================================================================================================================================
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
// storage can be blocked inside a casino's frame: never let that stop the game
const SS = { m: {}, get(k) { try { return sessionStorage.getItem(k) ?? this.m[k] ?? null; } catch { return this.m[k] ?? null; } }, set(k, v) { this.m[k] = String(v); try { sessionStorage.setItem(k, v); } catch { /* blocked */ } } };
// the loading screen in index.html: its five medals light up as the pictures arrive
{ const load = PIXI.Assets.load.bind(PIXI.Assets); let done = 0; window.__loads = () => done; PIXI.Assets.load = async u => { const r = await load(u); done++; if (window.__progress) window.__progress(done / 318); return r; }; }
const fatal = msg => { if (window.__loadmsg) window.__loadmsg(msg); };

// social mode: Engine's restricted words are swapped wherever any text is set
let SOCIAL = QS0.get('social') === 'true'; const TEXTS = new Set(); window.__texts = () => [...TEXTS];
const SOC = [[/THIS IS A REPLAY OF A PREVIOUS ROUND\. NO BETS WILL BE PLACED\./g, 'THIS IS A REPLAY OF A PREVIOUS ROUND. NOTHING IS PLAYED FROM YOUR BALANCE.'], [/BET REPLAY/g, 'REPLAY'], [/BASE BET/g, 'PLAY AMOUNT'], [/TOTAL BET COST/g, 'TOTAL PLAY'], [/COST MULTIPLIER/g, 'PLAY MULTIPLIER'], [/PAYOUT MULTIPLIER/g, 'WIN MULTIPLIER'],
  [/BUYS PLAY ONE ROUND/g, 'THE OTHERS PLAY ONE ROUND'], [/HOW IT PAYS/g, 'HOW IT WINS'], [/CASH PRIZE/g, 'COIN PRIZE'], [/BOUGHT/g, 'CHOSEN'], [/\bBUYS\b/g, 'PICKS'], [/\bBUY\b/g, 'PICK'], [/\bBETS\b/g, 'PLAYS'], [/\bBET\b/g, 'PLAY'], [/\bPAYS\b/g, 'WINS'], [/\bPAYING\b/g, 'WINNING'], [/\bPAY\b/g, 'WIN'], [/\bPAID\b/g, 'WON'], [/\bCOSTS\b/g, 'IS'], [/\bCOST\b/g, 'PLAY'], [/\bCASH\b/g, 'COINS'], [/\bMONEY\b/g, 'COINS'], [/\bSTAKE\b/g, 'PLAY']];
const socM = new Map(), soc = s => { if (!SOCIAL || !s) return s; let r = socM.get(s); if (r === undefined) { r = s; for (const [a, b] of SOC) r = r.replace(a, b); if (socM.size > 4000) socM.clear(); socM.set(s, r); } return r; };
{ let P = PIXI.Text.prototype, d; while (P && !(d = Object.getOwnPropertyDescriptor(P, 'text'))) P = Object.getPrototypeOf(P);
  Object.defineProperty(PIXI.Text.prototype, 'text', { configurable: true, get: d.get, set(v) { v = soc(v == null ? '' : String(v)); if (TEXTS.size < 5000) TEXTS.add(v); d.set.call(this, v); } }); }

// currency: the sign where the game's own lettering has one, otherwise the code after the amount
let CUR = (QS0.get('currency') || 'USD').toUpperCase();
const CURT = { USD: ['$'], CAD: ['CA$'], AUD: ['A$'], NZD: ['NZ$'], EUR: ['€'], GBP: ['£'], BRL: ['R$'], MXN: ['MX$'], SGD: ['SG$'], JPY: ['¥', 0], CNY: ['CN¥'], KRW: ['', 0, 'KRW'], IDR: ['', 0, 'IDR'], VND: ['', 0, 'VND'], CLP: ['', 0, 'CLP'], XGC: ['', 2, 'GC'], XSC: ['', 2, 'SC'], SUSD: ['', 2, 'SC'], BTC: ['', 8, 'BTC'], ETH: ['', 6, 'ETH'], LTC: ['', 6, 'LTC'] };
const curOf = () => CURT[CUR] || ['', 2, CUR];
const moneyN = v => { const c = curOf(), dp = c[1] ?? 2; return (c[0] || '') + v.toLocaleString('en-US', { minimumFractionDigits: dp === 0 && Math.abs(v - Math.round(v)) > 1e-6 ? 2 : Math.min(dp, 2), maximumFractionDigits: dp === 0 ? 2 : dp }); };   // on the reels: no code, the cell is small
const money = v => { const c = curOf(); return moneyN(v) + (c[2] ? ' ' + c[2] : ''); };

// ---------- helpers ----------
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, u) => a + (b - a) * u;
const E = { io: u => u < .5 ? 2 * u * u : 1 - 2 * (1 - u) * (1 - u), out: u => 1 - (1 - u) * (1 - u), in: u => u * u, in3: u => u * u * u,
            out3: u => 1 - Math.pow(1 - u, 3), back: u => { const c = 1.9; return 1 + (c + 1) * Math.pow(u - 1, 3) + c * Math.pow(u - 1, 2); } };
const seg = (t, a, b) => clamp((t - a) / (b - a));
const sstep = (a, b, x) => { const u = clamp((x - a) / (b - a)); return u * u * (3 - 2 * u); };
const ring = (t, t0, amp, freq, decay) => t < t0 ? 0 : amp * Math.exp(-(t - t0) * decay) * Math.sin((t - t0) * freq * 2 * Math.PI);
const rings = (t, L, amp, f, d) => L.reduce((s, t0) => s + (t >= t0 && t - t0 < 3 ? ring(t, t0, amp, f, d) : 0), 0);
function keys(t, K) {                       // K: [[t, v, ease?]] ease applies to the segment that ENDS at that key
  if (t <= K[0][0]) return K[0][1];
  for (let i = 1; i < K.length; i++) if (t < K[i][0]) return lerp(K[i - 1][1], K[i][1], (K[i][2] || E.io)((t - K[i - 1][0]) / (K[i][0] - K[i - 1][0])));
  return K[K.length - 1][1];
}
const inside_ = (t, L) => L.some(([a, b]) => t >= a && t < b);
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const hash = (a, b, c) => { let h = (a * 73856093) ^ (b * 19349663) ^ (c * 83492791); h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

// ---------- the script: build key tracks for the whole run ----------
const TR = { fl: [[0, 'sleep']], fu: [[0, 'grunt']], mask: [[0, 'level']], hand: [[0, 'open']] };
const LIFT = [[0, 0]], GRAB = [[0, 0]], ASL = [[0, 1]], LID = [[0, 0]], POX = [[0, 0]], POY = [[0, 0]], ZOOM = [[0, 1]];
const HANDS = [], COBS = [], ZZZS = [], DUSTS = [], ROCKS = [], LANDS = [];
const KE = []; const JOLT = [], SNAPS = [], LETGO = [], COBRA = [], COINS_T = [], FOLLOW = [], THUMPS = [], LIDRING = [], SPINS = [], CAPS = [], EYEOK = [];
const st = (g, t, s) => TR[g].push([t, s]);
const kv = (A, t, v, e) => A.push([t, v, e]);
const LOW = ['A', 'K', 'Q', 'J', '10'];
function peek(t, k, look) { KE.push([t, 'wake', k]);                // wakes, lifts the arm, pinches the mask up, one eye open; returns the eye-open time
  kv(ASL, t, 1); kv(ASL, t + 0.1 * k, 0); st('fl', t, 'grunt'); JOLT.push([t, -7, 5, 11]);
  kv(LIFT, t, 0); kv(LIFT, t + 0.40 * k, 1);          // 2-arm3: slow start, elbow out first, arrives as it pinches (no hold at the chin)
  kv(GRAB, t + 0.22 * k, 0); kv(GRAB, t + 0.40 * k, 1); kv(GRAB, t + 0.56 * k, 0, E.out);
  st('hand', t + 0.40 * k, 'pinch'); st('mask', t + 0.50 * k, 'pinch');
  const te = t + 0.64 * k; st('fu', te, 'glare'); st('fl', te + 0.06 * k, 'glare');
  kv(POX, te, 15); kv(POY, te, 5); kv(POX, te + 0.24 * k, look, E.back); kv(POY, te + 0.24 * k, 2, E.back);
  EYEOK.push([te, 1e9]);
  return te;
}
function settle(t, k) { KE.push([t, 'settle', k]);                    // lets go of the mask (it snaps back), arm drops, back to sleep
  EYEOK[EYEOK.length - 1][1] = t;
  st('fu', t, 'grunt'); st('fl', t + 0.03, 'grunt'); st('hand', t, 'open'); st('mask', t, 'snap'); st('mask', t + 0.10, 'level');
  SNAPS.push(t + 0.17); LETGO.push(t); JOLT.push([t + 0.06, 7, 6, 12]);
  kv(LIFT, t + 0.08 * k, 1); kv(LIFT, t + 0.40 * k, 0, E.in); LANDS.push(t + 0.40 * k);   // short flick, then down the same route
  st('fl', t + 0.6 * k, 'sleep'); kv(ASL, t + 0.5 * k, 0); kv(ASL, t + 0.8 * k, 1);
  return t + 0.85 * k;
}
// the lid: 0 shut, 12 ajar (drawn), 45, 90 edge-on, 135, 180 open (all drawn)
const GAPX = 805, GAPTOP = 200, GAPBOT = 1360;             // the free edge's gap in scene space (where ZZZ, dust, hand and cobra come from)
function openLid(t, k, style) {                             // returns the time it is fully open
  if (style === 'creak') { kv(LID, t, 0); kv(LID, t + 0.16 * k, 12, E.out); kv(LID, t + 0.32 * k, 12); kv(LID, t + 0.70 * k, 180, E.out3);
    DUSTS.push([t + 0.05, GAPX, GAPBOT - 60, 0.5]); LIDRING.push([t + 0.70 * k, 5, 2.6, 5.5]); return t + 0.70 * k; }
  kv(LID, t, 0); kv(LID, t + 0.07, 12, E.in); kv(LID, t + 0.30 * k, 180, E.out3); LIDRING.push([t + 0.30 * k, 8, 3.2, 5]);   // bursts open
  DUSTS.push([t + 0.04, GAPX, GAPTOP + 120, 0.8], [t + 0.06, GAPX - 30, GAPBOT - 80, 0.7]); return t + 0.30 * k;
}
function closeLid(t, k, style) {                            // returns the time it is shut
  if (style === 'pull') { kv(LID, t, 180); kv(LID, t + 0.75 * k, 12, E.io); kv(LID, t + 0.95 * k, 0, E.in); THUMPS.push(t + 0.95 * k);
    DUSTS.push([t + 0.97 * k, GAPX, GAPBOT - 40, 0.55]); return t + 0.95 * k; }
  kv(LID, t, 180); kv(LID, t + 0.2, 0, E.in3); LIDRING.push([t + 0.2, -7, 6, 9]);                                              // SLAM
  DUSTS.push([t + 0.21, GAPX, GAPTOP + 60, 1.0], [t + 0.22, GAPX - 20, GAPBOT - 60, 1.0], [t + 0.24, 210, GAPBOT - 20, 0.8]); return t + 0.2;
}
function ajar(t, k, hold) { kv(LID, t, 0); kv(LID, t + 0.18 * k, 12, E.out); kv(LID, t + 0.18 * k + hold, 12); kv(LID, t + 0.30 * k + hold, 0, E.in);
  THUMPS.push(t + 0.30 * k + hold); DUSTS.push([t + 0.12 * k, GAPX, GAPTOP + 80, 0.45], [t + 0.31 * k + hold, GAPX, GAPBOT - 50, 0.5]); return t + 0.30 * k + hold; }
function hideReset(t) { KE.push([t, 'sleep', 1]);                                     // behind the shut lid: back to asleep (none of this shows)
  EYEOK[EYEOK.length - 1][1] = t; st('fu', t + 0.01, 'grunt'); st('fl', t + 0.01, 'sleep'); st('mask', t + 0.01, 'level'); st('hand', t + 0.01, 'open');
  kv(LIFT, t + 0.01, 1); kv(LIFT, t + 0.02, 0); kv(ASL, t + 0.01, 0); kv(ASL, t + 0.02, 1);
}
const FD = { fl: 1 / 30, fu: 1 / 30, mask: 1 / 40, hand: 1 / 60 };
function track(grp, t) {                    // -> [texture name, state it belongs to]
  const K = TR[grp]; let i = 0; while (i + 1 < K.length && t >= K[i + 1][0]) i++;
  const cur = K[i][1];
  if (i > 0) {
    const prev = K[i - 1][1], fr = R.morph[`${grp}:${prev}>${cur}`];
    if (fr) { const kk = Math.floor((t - K[i][0]) / FD[grp] + 1e-6); if (kk < fr.length) return [fr[kk], kk < fr.length / 2 ? prev : cur]; }
  }
  return [`${grp}_${cur}`, cur];
}


// ---------- app: the still's scene, orientation, textures ----------
const PORT = qs.has('port') || (!qs.has('land') && innerHeight > innerWidth * 1.1);
const SMALL = !PORT && (qs.has('small') || innerHeight < 340), LNAME = PORT ? 'port' : SMALL ? 'small' : 'land';   // the reviewers' 400x225 gets its own two-row bar
const FIN = 'sand';       // Dave 14 Dec: sandstone
const LW = PORT ? 425 : SMALL ? 400 : 1280, LH = PORT ? 812 : SMALL ? 225 : 720;
const LAY = await (await fetch(`./assets/scene/${LNAME}.json`)).json();
{ const ff = new FontFace('Lilita', 'url(./assets/ui/LilitaOne.ttf)'); await ff.load(); document.fonts.add(ff); }
const fitScale = () => Math.min(innerWidth / LW, innerHeight / LH);
const RESN = +(qs.get('res') || Math.min(SMALL ? 4 : 3, Math.max(SMALL || fitScale() < 0.9 ? 2 : 1, fitScale() * (devicePixelRatio || 1))));
PIXI.TextureSource.defaultOptions.autoGenerateMipmaps = true;   // smooth symbols when drawn small
const app = new PIXI.Application();
await app.init({ width: LW, height: LH, background: 0x2A1A0E, antialias: true, resolution: RESN, preference: 'webgl', autoStart: false });
document.getElementById('stage').prepend(app.canvas);
const fitCss = () => { const s = CAPTURE && !qs.has('full') ? 1 : fitScale(); app.canvas.style.width = LW * s + 'px'; app.canvas.style.height = LH * s + 'px'; };
fitCss(); addEventListener('resize', fitCss);
LAY.night = await (await fetch(`./assets/scene/${LNAME}_night.json`)).json();
const names = [...Object.keys(R.layers), ...Object.keys(R.props), ...Object.keys(D.layers), ...Object.keys(D.props), ...Object.values(R.morph).flat()];
const T = {};
const KINGI = await (await fetch('./assets/king/index.json')).json(), RIGKEEP = new Set([...Object.keys(R.props), ...Object.keys(D.layers), ...Object.keys(D.props)]);
await Promise.all([...new Set(names)].map(async n => { T[n] = RIGKEEP.has(n) ? await PIXI.Assets.load(`./assets/rig/${n}.webp`) : PIXI.Texture.EMPTY; }));   // the old cut-out king is not drawn any more (kingfilm.js)
const SYMMAP = await (await fetch('./assets/sym/map.json')).json();
const SYMN = [...Object.values(SYMMAP), ...[1, 2, 3, 4, 5].flatMap(d => ['sealed', 'opening', 'open'].map(s => `c${d}_${s}`)), 'seal_asleep', 'seal_waking', 'seal_glare'];
const U = {};
const NFIRE = 121, FDIR = PORT ? 'firep' : 'fire';      // phones: the flames alone, hung lower (tools/s6/portfire.py, porttorch.py)
await Promise.all([
  ...SYMN.map(async n => { U['sym_' + n] = await PIXI.Assets.load(`./assets/sym/${n}.webp`); }),
  ...['plate', LNAME, 'spin', 'spin_down', 'spin_off', 'spin_ic', 'spin_whole', 'auto_ic', 'turbo_on', 'auto_on', ...['menu', 'minus', 'plus', 'turbo', 'auto'].flatMap(n => [n, n + '_down', n + '_off'])].map(async n => { U['bar_' + (n === LNAME ? 'bg' : n)] = await PIXI.Assets.load(`./assets/bar/${FIN}/${n}.webp`); }),
  (async () => { U.plinth = await PIXI.Assets.load(`./assets/ui/plinth${LNAME === 'land' ? '' : '_s'}.webp`); })(),
  ...['win_big', ...[1, 2, 3, 4, 5].flatMap(i => ['lad_on' + i, 'lad_off' + i])].map(async n => { U[n] = await PIXI.Assets.load(`./assets/ui/${n}.webp`); }),
  ...([...Array(NFIRE)].map((_, i) => i).filter(i => CAPTURE || i % 6 === 0).map(async i => { U['fire' + i] = await PIXI.Assets.load(`./assets/${FDIR}/f${String(i).padStart(3, '0')}.webp`); })),
  ...['shrine0', 'shrine1', 'shrine2', 'shrine3', 'sarc', 'plaque', 'card', 'card_sel', 'btn', 'btn_down', 'btn_cream', 'sw_off', 'sw_on', 'x', 'info', 'left', 'right', 'title', ...[...Array(12)].map((_, i) => 'lamp' + i), ...['BASE', 'ANTE', 'SUPER_ANTE', 'EPIC_ANTE', 'KNOCK', 'BANG', 'THUMP', 'MYSTERY', 'SUPER_BONUS'].map(m => 'm_' + m)].map(async n => { U[n] = await PIXI.Assets.load(`./assets/s5/${n}.webp`); }),
  (async () => { U.night = await PIXI.Assets.load(`./assets/scene/${LNAME}_night.webp`); U.wall = await PIXI.Assets.load('./assets/scene/wall.webp'); })(),
  (async () => { U.bg = await PIXI.Assets.load(`./assets/scene/${LNAME}.webp`); })(),
  (async () => { U.sandbank = await PIXI.Assets.load(`./assets/scene/${LNAME}_sandbank.png`); })(),
]);
const cam = new PIXI.Container(); app.stage.addChild(cam);
const bgS = new PIXI.Sprite(U.bg); bgS.scale.set(LW / U.bg.width); cam.addChild(bgS);
// the HeyGen fire (QB cleared 14 Dec): both torch boxes, feathered into the painted wall, 24 fps seamless loop
const fireS = (LAY.torches || []).map((b, j) => { const s = new PIXI.Sprite(); s.position.set(b.x, b.y); s.width = b.w; s.height = b.h; s.j = j; cam.addChild(s); return s; });
const fireCut = tx => { const w = tx.width / 2; return [0, 1].map(j => new PIXI.Texture({ source: tx.source, frame: new PIXI.Rectangle(j * w, 0, w, tx.height) })); };
const fireTex = [...Array(NFIRE)].map((_, i) => fireCut(U['fire' + i] || U['fire' + (i - i % 6)]));
// after the first screen: the rest of the fire and the dust stream in while he plays (the first spin never waits for them)
// the soft sand haze (Dave picked B, 14 Dec): 29 see-through frames, one burst from a thin jet to the last grains
let HZ = [], DOG = 1; async function loadDust() { if (HZ.length) return; const j = await (await fetch('./assets/dust/index.json')).json(), L = await Promise.all([...Array(j.n)].map((_, i) => PIXI.Assets.load(`./assets/dust/${i}.webp`))); DOG = j.gl; HZ = L; }
if (CAPTURE) await loadDust();
// the stepping-out frames: only fetched for a round that climbs high enough to need them
const loadBadges = () => Promise.all(['win_huge', 'win_mega'].map(async n => { try { U[n] = await PIXI.Assets.load(`./assets/ui/${n}.webp`); } catch { /* the BIG badge stands in */ } }));   // streamed straight after the first screen
const loadKing = ns => Promise.all(ns.map(async n => { if (!U['king_' + n]) try { U['king_' + n] = await PIXI.Assets.load(`./assets/king/${n}.webp`); } catch { /* the frame before it stays up */ } }));
await loadKing([...new Set(['sleep', 'wake'].flatMap(c => KINGI.clips[c]))]);      // the settle is first in the stream: it can only be needed a whole spin later
let TANI = null, TANF = [], OUTI = null, OUTF = [], OUTP = null;
function loadOut() { return OUTP = OUTP || (async () => { try { const I = await (await fetch('./assets/out/index.json')).json(); await Promise.all(I.files.map(async n => { U['out_' + n] = await PIXI.Assets.load(`./assets/out/${n}.webp`); })); OUTF = I.files.map(n => 'out_' + n); OUTI = I; } catch { OUTP = null; }
  try { const I = await (await fetch('./assets/tan/index.json')).json(); await Promise.all(I.files.map(async n => { U['tan_' + n] = await PIXI.Assets.load(`./assets/tan/${n}.webp`); })); TANF = I.files.map(n => 'tan_' + n); TANI = I; } catch { /* he keeps his idles */ } })(); }
async function loadBug() { try { U.foot = await PIXI.Assets.load(`./assets/foot/${PORT ? 'port' : 'land'}.webp`); } catch {} try { const j = await (await fetch('./assets/bug/index.json')).json(), tx = await Promise.all([...Array(j.n)].map((_, i) => PIXI.Assets.load(`./assets/bug/b${i}.webp`))); U.bug = { fps: j.fps, walk: j.walk.map(i => tx[i]), feel: j.feel.map(i => tx[i]) }; } catch {} }
if (CAPTURE) { await loadBug(); await loadOut(); await loadBadges(); await loadKing(Object.values(KINGI.clips).flat()); }
async function stream() {
  await new Promise(r => setTimeout(r, 300)); try { await loadDust(); } catch { /* no haze until it is here */ } await loadKing([...new Set(KINGI.clips.settle)]);
  await loadKing([...new Set(Object.values(KINGI.clips).flat())]);
  await loadBadges();
  for (let i = 0; i < NFIRE; i++) if (!U['fire' + i]) { try { U['fire' + i] = await PIXI.Assets.load(`./assets/${FDIR}/f${String(i).padStart(3, '0')}.webp`); fireTex[i] = fireCut(U['fire' + i]); } catch {} }
  await loadBug();
  window.__streamed = true;
}
// the coffin and him: page2's world, scaled so its shut case (x 880-1205, foot y 665) stands on the still's case
const CF = LAY.coffin, RF = CF.f;
const world = new PIXI.Container(); world.scale.set(RF); world.position.set(CF.cx - 1042.5 * RF, CF.fy - 665 * RF); cam.addChild(world);

// ---------- the coffin and him (scene coordinates: the 1024x1536 art) ----------
const SCENE = 0.43;
const root = new PIXI.Container(); root.scale.set(SCENE); world.addChild(root);
const ROOTX = 768, ROOTY = 22;
function dsprite(name, parent) { const L = D.layers[name], s = new PIXI.Sprite(T[name]); s.scale.set(1 / RES); s.position.set(L.x, L.y); parent.addChild(s); return s; }
function sprite(name, parent, ox = 0, oy = 0) { const L = R.layers[name], s = new PIXI.Sprite(T[name]); s.scale.set(1 / RES); s.position.set(L.x - ox, L.y - oy); parent.addChild(s); return s; }
function swapper(parent, ox = 0, oy = 0) { const s = new PIXI.Sprite(); s.scale.set(1 / RES); parent.addChild(s); s.show = n => { const L = R.layers[n]; s.texture = T[n]; s.position.set(L.x - ox, L.y - oy); }; return s; }
function pivot(parent, p) { const c = new PIXI.Container(); c.position.set(p[0], p[1]); parent.addChild(c); c.home = p; return c; }
function meshOf(L, tex, parent, cols, rows) {
  const nv = (cols + 1) * (rows + 1), verts = new Float32Array(nv * 2), uvs = new Float32Array(nv * 2), idx = [], base = new Float32Array(nv * 2);
  for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) { const k = (j * (cols + 1) + i) * 2; uvs[k] = i / cols; uvs[k + 1] = j / rows; base[k] = L.x + L.w * i / cols; base[k + 1] = L.y + L.h * j / rows; }
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const a = j * (cols + 1) + i, b = a + 1, c = a + cols + 1, d = c + 1; idx.push(a, b, c, b, d, c); }
  verts.set(base);
  const m = new PIXI.MeshSimple({ texture: tex, vertices: verts, uvs, indices: new Uint32Array(idx) }); parent.addChild(m);
  m.deform = fn => { const buf = m.geometry.getBuffer('aPosition'), d = buf.data; for (let k = 0; k < nv * 2; k += 2) { const p = fn(base[k], base[k + 1]); d[k] = p[0]; d[k + 1] = p[1]; } buf.update(); };
  return m;
}
const DSEAM = D.seam;   // x every 8 rows
const seamX = y => { const f = clamp(y / 8, 0, DSEAM.length - 1), i = Math.floor(f); return lerp(DSEAM[i], DSEAM[Math.min(i + 1, DSEAM.length - 1)], f - i); };

const caseS = dsprite('case_h', root);
const shadowS = dsprite('his_shadow', root);
const himC = new PIXI.Container(); himC.scale.set(D.him[0]); himC.position.set(D.him[1], D.him[2]); root.addChild(himC);
const openM = dsprite('opening', root); himC.mask = openM;
const body = meshOf(R.layers.body, T.body, himC, 10, 16);
const head = new PIXI.Container(); himC.addChild(head);
const fl = swapper(head), fu = swapper(head);
const eyeC = new PIXI.Container(); head.addChild(eyeC);
const scl = { glare: sprite('sclera_glare', eyeC), wide: sprite('sclera_wide', eyeC) };
const PV = R.pivots, pupil = pivot(eyeC, PV.pupil); sprite('pupil', pupil, PV.pupil[0], PV.pupil[1]);
const cobra = pivot(head, PV.cobra); const cobS = sprite('cobra_sleep', cobra, PV.cobra[0], PV.cobra[1]), cobE = sprite('cobra_eye', cobra, PV.cobra[0], PV.cobra[1]);
const MC = [R.layers.mask_level.x + R.layers.mask_level.w / 2, R.layers.mask_level.y + R.layers.mask_level.h / 2];
const maskC = pivot(head, MC); const mask = swapper(maskC, MC[0], MC[1]);
// his raised arm: ONE arm, six drawn poses from shoulder to hand (rest, lift starting, halfway elbow out, three-quarters, pinching the mask,
// let go), played on twos as it travels; the poses were drawn joined to him (art/s2arm, tools/s2/cut_arm.py)
const SHO = [880, 600]; const armC = pivot(himC, SHO); const armS = swapper(armC, SHO[0], SHO[1]);
// 2-arm3: each new pose in two depths: the arm BEHIND his head layer (his own flap covers the upper arm), the hand in FRONT of it
const armB = pivot(himC, SHO); himC.setChildIndex(armB, himC.getChildIndex(head)); const bedS = swapper(armB, SHO[0], SHO[1]), armBS = swapper(armB, SHO[0], SHO[1]), flapC = pivot(himC, SHO), flapS = swapper(flapC, SHO[0], SHO[1]); himC.setChildIndex(flapC, himC.getChildIndex(head));   // arm6: his drawn flap over the behind part STAYS PUT (not moved with the arm)   // his approved flap over the behind part
// the lid: five drawn positions (shut, 45, edge-on, 135, open), each squeezed about the hinge seam toward its neighbours
const LIDS = [['shut_whole', 0], ['ajar_whole', 12], ['lid_45', 45], ['lid_edge', 90], ['lid_135', 135], ['lid_open', 180]].map(([n, a]) => ({ n, a, m: meshOf(D.layers[n], T[n], root, 6, 20) }));
// the shut coffin's actors: a hand out of the gap (pivot at the wrist in the gap), the cobra (pivot where its neck leaves the gap)
const GAPR = [[0, 780], [120, 787], [250, 835], [500, 845], [700, 830], [900, 797], [1200, 765], [1400, 743], [1536, 730]];   // right edge of the gap
const gapR = y => { for (let i = 1; i < GAPR.length; i++) if (y <= GAPR[i][0]) return lerp(GAPR[i - 1][1], GAPR[i][1], (y - GAPR[i - 1][0]) / (GAPR[i][0] - GAPR[i - 1][0])); return 730; };
const lhC = new PIXI.Container(); root.addChild(lhC); const lhS = new PIXI.Sprite(); lhS.scale.set(1 / RES); lhC.addChild(lhS);
const lhM = new PIXI.Graphics(); { const pts = [0, 0]; for (let y = 0; y <= 1536; y += 32) pts.push(gapR(y) + 6, y); pts.push(0, 1536); lhM.poly(pts).fill(0xffffff); } root.addChild(lhM); lhC.mask = lhM;
// arm9 (Dave 21:14, QB item 4): the hand comes from INSIDE the coffin, out through the dark gap and round the FRONT of the lid's edge.
// Lit hand on top of the lid (left of the lid's outer edge, which moves as he nudges the lid); in the gap his wrist and forearm carry on in
// the coffin's shadow (the drawing's shadow twin, darkened and hatched); only the CASE's gold lip on the right hides him.
const LIDE = [[480, 814.5], [520, 810], [560, 806], [600, 801.5], [640, 797.5], [680, 794.5], [720, 790], [760, 786], [800, 781.5], [840, 777.5], [880, 773], [920, 770], [960, 766], [1000, 761.5], [1040, 758.5], [1080, 754.5]];
const LIPE = [[480, 847.5], [520, 843], [560, 838.5], [600, 833.5], [640, 828.5], [680, 823], [720, 818.5], [760, 813], [800, 808.5], [840, 804.5], [880, 800], [920, 796], [960, 791.5], [1000, 787], [1040, 783], [1080, 778.5], [1120, 774.5]];
const tab = T_ => y => { if (y <= T_[0][0]) return T_[0][1]; for (let i = 1; i < T_.length; i++) if (y <= T_[i][0]) return lerp(T_[i - 1][1], T_[i][1], (y - T_[i - 1][0]) / (T_[i][0] - T_[i - 1][0])); return T_[T_.length - 1][1]; };
const lidE = tab(LIDE), lipE = tab(LIPE);
const lhDC = new PIXI.Container(); root.addChildAt(lhDC, root.getChildIndex(lhC)); const lhD = new PIXI.Sprite(); lhD.scale.set(1 / RES); lhDC.addChild(lhD);
const lhM2 = new PIXI.Graphics(); root.addChild(lhM2); lhDC.mask = lhM2;
// arm11 (Dave 21:52): he is inside the coffin; the case's own rim (cut from the ajar drawing, its ink outline included) lies over his forearm
const rimC = new PIXI.Sprite(T.lh_rimcover); rimC.scale.set(1 / RES); rimC.position.set(D.layers.lh_rimcover.x, D.layers.lh_rimcover.y); rimC.visible = false; root.addChild(rimC);
const lhMask = nudge => {
  const ed = y => { const sx = seamX(y); return sx + (lidE(y) - sx) * (1 - 0.022 * nudge); }, A = [0, 0], B = [];
  for (let y = 0; y <= 1536; y += 8) { const inR = y >= 440 && y <= 1120; A.push(inR ? ed(y) : gapR(y) + 6, y); if (inR) B.push(ed(y) - 1, y); }
  A.push(0, 1536); lhM.clear(); lhM.poly(A).fill(0xffffff);
  const Bp = [...B]; for (let y = 1120; y >= 440; y -= 8) Bp.push(lipE(y) + 14, y); lhM2.clear(); lhM2.poly(Bp).fill(0xffffff);
};
const lhShow = n => { const L = D.layers[n]; lhS.texture = T[n]; lhS.position.set(L.x, L.y); const Ld = D.layers[n + '_dk']; lhD.visible = lhS.visible && !!Ld; rimC.visible = lhD.visible; if (Ld) { lhD.texture = T[n + '_dk']; lhD.position.set(Ld.x, Ld.y); } };
// the hand's acting, as [time from entry, drawing] keys on twos: grip, drum the fingers twice, pat about, grip and tug the lid shut
function lidHand(u, k) {
  const F2 = 1 / 15, seq = [['grip', 0]], add = (n, d) => seq.push([n, seq[seq.length - 1][1] + d]);
  const tr = (a, b, hold) => { add(`lh_${a}_${b}_1`, F2); add(`lh_${a}_${b}_2`, F2); add(b, hold); };
  add('grip', 0.14 * k);
  tr('grip', 'drum', 0.06); tr('drum', 'grip', 0.04); tr('grip', 'drum', 0.06); tr('drum', 'grip', 0.04);
  tr('grip', 'pat', 0.16 * k); tr('pat', 'grip', 0.6);
  let n = 'grip'; for (const [m, t0] of seq) if (u >= t0) n = m; return n.startsWith('lh_') ? n : 'lh_' + n;
}
const cobP = pivot(root, [724, 330]); const cobOut = dsprite('shut_cobra', cobP); cobOut.position.x -= 724; cobOut.position.y -= 330;
const PROP = D.props, fxC = new PIXI.Container(); root.addChild(fxC);
const zS = [0, 1, 2].map(i => { const s = new PIXI.Sprite(T['zzz_' + i]); s.anchor.set(0.5); fxC.addChild(s); return s; });
const dS = [...Array(8)].map(() => { const s = new PIXI.Sprite(); s.anchor.set(0.5, 0.7); fxC.addChild(s); return s; });
const coinC = new PIXI.Container(); root.addChild(coinC);
const COINS = [[600, 0.00, 0.27, 0], [520, 0.09, 0.23, 2], [660, 0.20, 0.25, 1], [455, 0.29, 0.22, 3], [580, 0.36, 0.24, 1]].map(([x, dt, sc, ph]) => {
  const s = new PIXI.Sprite(T.coin_face); s.anchor.set(0.5); coinC.addChild(s); return { s, x, dt, sc, ph };
});
const COINF = [['coin_face', 1], ['coin_left', 1], ['coin_edge', 1], ['coin_right', 1], ['coin_face', 1], ['coin_right', -1], ['coin_edge', -1], ['coin_left', -1]];
const coinY = d => d < 0 ? -400 : -260 + 900 * d + 0.5 * 4200 * d * d;

// ---------- motion ----------
const SNORE = 1.0;
const breathAsleep = t => { const p = (t / SNORE) % 1; return p < 0.55 ? E.io(p / 0.55) : 1 - E.io((p - 0.55) / 0.45); };
function renderRig(tt) {
  const t = tt;

  const asl = keys(t, ASL), lift = keys(t, LIFT), grab = keys(t, GRAB);
  const b = lerp(0.35 + 0.25 * Math.sin(t * 2.6), breathAsleep(t), asl);
  const slump = asl;
  const jolt = JOLT.reduce((s, [t0, a, f, d]) => s + (t >= t0 && t - t0 < 2 ? ring(t, t0, a, f, d) : 0), 0);
  const au = R.layers.arm3_flap ? 0 : sstep(0.15, 0.7, lift);   // 2-arm3: the drawn poses carry the shoulder; his flap stays as drawn (and matches the flap over the arm)
  const Dm = (x, y) => {
    const wu = 1 - sstep(720, 1080, y);
    let dx = 0, dy = (-6 * b + 13 * slump + jolt) * wu;
    const rx = (x - 645) / 360, ry = (y - 960) / 330, r2 = rx * rx + ry * ry, wb = r2 < 1 ? (1 - r2) * (1 - r2) : 0;
    const sw = 0.045 * b + 0.022 * slump; dx += (x - 645) * sw * wb; dy += (y - 960) * sw * 0.7 * wb;
    const ws = Math.exp(-((x - 880) ** 2 + (y - 600) ** 2) / (2 * 90 * 90)), wl = Math.exp(-((x - 845) ** 2) / (2 * 45 * 45)) * sstep(430, 560, y) * (1 - sstep(700, 800, y));
    dy -= 9 * au * ws; dx += 3 * au * ws - 7 * au * wl; dy -= 4 * au * wl;     // shoulder up, the flap pushed in and up by the arm
    return [x + dx, y + dy];
  };
  body.deform(Dm);
  const hd = Dm(700, 380);
  head.pivot.set(700, 560); head.position.set(hd[0] - 700 + 700, hd[1] - 380 + 560);
  head.rotation = 0.02 * slump * asl - 0.012 * (1 - asl) + JOLT.reduce((s, [t0, a]) => s + (t >= t0 && t - t0 < 2 ? ring(t, t0, 0.0025 * a, 4, 9) : 0), 0);

  // face
  const [fln] = track('fl', t), [fun, fst] = track('fu', t), [mn, mst] = track('mask', t);
  fl.show(fln); fu.show(fun);
  const es = R.eye[fst];
  eyeC.visible = !!es && inside_(t, EYEOK) && mst === 'pinch';
  if (eyeC.visible) {
    scl.glare.visible = fst === 'glare'; scl.wide.visible = fst === 'wide'; pupil.mask = scl[fst];
    let ox = keys(t, POX), oy = keys(t, POY);
    for (const [a, z] of FOLLOW) if (t >= a && t < z + 0.2) {
      const cy = coinY(t - a), look = clamp((cy - 380) / 500, -1, 1), back = E.io(seg(t, z - 0.1, z + 0.1));
      ox = lerp(-8, ox, back); oy = lerp(look * (fst === 'wide' ? 13 : 7), oy, back);
    }
    ox += 0.7 * Math.sin(t * 31) * (Math.sin(t * 3.1) > 0.8 ? 1 : 0);
    pupil.position.set(es.pupil[0] + ox, es.pupil[1] + oy); pupil.scale.set(fst === 'glare' ? 0.93 : 1);
  }
  // cobra: sways with the snores; one eye open while something is happening
  const cobAwake = inside_(t, COBRA); cobS.visible = !cobAwake; cobE.visible = cobAwake;
  const c0 = COBRA.reduce((s, [a]) => t >= a ? a : s, -9), c1 = COBRA.reduce((s, [, z]) => t >= z ? z : s, -9);
  const sway = Math.sin(2 * Math.PI * (t / SNORE) / 2) * 0.075 * lerp(0.35, 1, asl);
  cobra.rotation = cobAwake ? -0.05 + ring(t, c0, 0.09, 5, 8) + 0.012 * Math.sin(t * 5) : sway + ring(t, c1, 0.07, 3, 5);
  const cq = cobAwake ? 1 + ring(t, c0, 0.10, 6, 12) : 1; cobra.scale.set(2 - cq, cq);
  // mask
  mask.show(mn);
  maskC.rotation = rings(t, SNAPS, 0.11, 7.5, 9) + 0.004 * Math.sin(t * 6.3) * b;
  maskC.position.set(MC[0], MC[1] + rings(t, SNAPS, 9, 7.5, 10));
  maskC.scale.set(1 + rings(t, SNAPS, 0.05, 7.5, 10), 1 - rings(t, SNAPS, 0.06, 7.5, 10));
  // arm
  // the arm: which drawn pose, from how far it has travelled (on twos at 30 fps because the lift is eased over 8-10 frames)
  const hst = track('hand', t)[1], letgo = LETGO.some(t0 => t >= t0 && t - t0 < 0.7);
  let pi = lift < 0.06 ? 0 : lift < 0.22 ? 1 : lift < 0.50 ? 2 : lift < 0.80 ? 3 : (letgo ? (hst === 'pinch' ? 4 : 5) : 4);   // 2-arm3: the key as the hand arrives
  if (letgo && lift < 0.30) pi = 0;                        // coming down: the hand lands on the belly along the way (no hang at the hip)
  const R0 = R.layers.arm3_rest_f || R.layers.arm3_rest_b ? 'arm3_rest' : 'arm_p0';   // 2-arm4: his rest arm redrawn on the key's flap
  const ARM3 = [R0, 'arm3_q1', 'arm3_q2', 'arm3_q3', 'arm3_key', 'arm3_open'];   // 2-arm3: Dave's accepted key + in-betweens drawn from it
  const an = (FORCEPOSE && FORCEPOSE !== 'rest') ? FORCEPOSE : FORCEPOSE === 'rest' ? R0 : ARM3[pi], hb = !!R.layers[an + '_b'], hf = !!R.layers[an + '_f'], nu = hb || hf;
  armBS.visible = hb; armS.visible = !nu || hf;
  flapS.visible = hb && !!R.layers.arm3_flap; if (flapS.visible) flapS.show('arm3_flap');
  bedS.visible = nu && !!R.layers.arm3_bed; if (bedS.visible) bedS.show('arm3_bed');
  if (hb) armBS.show(an + '_b');
  if (hf) armS.show(an + '_f'); else if (!nu) armS.show('arm_p' + pi);
  const so = Dm(SHO[0], SHO[1]), land = rings(t, LANDS, 3, 5, 9);
  armC.position.set(so[0], so[1] + (pi === 0 ? land : 0) + (pi >= 4 ? 6 * grab : 0));
  armC.rotation = (pi === 0 ? -0.010 * b * asl : 0) + (pi >= 4 ? rings(t, LETGO, -0.03, 4, 8) : 0);
  armB.position.copyFrom(armC.position); armB.rotation = armC.rotation;
  // lid
  let th = keys(t, LID) + LIDRING.reduce((s, [t0, a, f, d]) => s + (t >= t0 && t - t0 < 3 ? ring(t, t0, a, f, d) : 0), 0);
  th = clamp(th, 0, 186);
  const thump = THUMPS.reduce((s, t0) => s + (t >= t0 && t - t0 < 0.5 ? Math.exp(-(t - t0) * 14) * Math.sin(Math.min((t - t0) * 30, Math.PI)) : 0), 0);
  const whole = th < 28.5;                                      // shut or ajar: a whole drawing (case included), so the case and he are hidden
  caseS.visible = himC.visible = !whole; shadowS.visible = false;   // 1b fix 4: the frozen cast shadow is dropped; the hatched corners stay
  const aj = th >= 6 && th < 28.5;
  const hw = HANDS.find(([a, z]) => t >= a && t < z); lhS.visible = aj && !!hw; lhD.visible = false; rimC.visible = false; let nudge = 0;
  if (hw) {
    const [a, z, kk] = hw, u = t - a, v = z - t, inn = E.out3(clamp(u / 0.2)), out = E.in(clamp(v / 0.14));   // in over 6 frames, out over 4
    lhShow(lidHand(u, kk)); lhC.position.set(300 * (1 - Math.min(inn, out)) - 115 * Math.min(inn, out), 0); lhDC.position.copyFrom(lhC.position);   // out far enough at the peak that the bangle lies on the lid's edge
    nudge = Math.sin(Math.PI * clamp(u / 0.32)) - 1.2 * Math.sin(Math.PI * clamp((0.36 - v) / 0.3));   // pushed wider as it comes through, tugged as it grips
    lhMask(nudge);
  }
  let near = LIDS[0]; for (const L of LIDS) if (Math.abs(L.a - th) < Math.abs(near.a - th)) near = L;
  for (const L of LIDS) {
    L.m.visible = L === near; if (!L.m.visible) continue;
    const ca = Math.abs(Math.cos(L.a * Math.PI / 180)), f = L.a === 90 || L.a < 20 ? 1 : Math.min(1.15, Math.abs(Math.cos(th * Math.PI / 180)) / ca);
    const jump = L.a === 0 ? thump + shutBreath(t) : 0;
    if (L.a === 12) { L.m.deform((x, y) => { const sx = seamX(y), gr = gapR(y) - 4; return [x < gr ? sx + (x - sx) * (1 - 0.022 * nudge) : x, y]; }); continue; }
    L.m.deform((x, y) => { const sx = seamX(y), ff = (L.a < 90 ? x > sx : x < sx) ? f : 1; return [sx + (x - sx) * ff * (1 + 0.012 * jump), y - 7 * jump * (1 - y / AH)]; });
  }
  // the shut coffin's actors (only while the ajar drawing is up)
  const cw = COBS.find(([a, z]) => t >= a && t < z); cobP.visible = aj && !!cw;
  if (cw) { const u = t - cw[0], v = cw[1] - t, out = Math.min(E.back(clamp(u / 0.3)), E.in(clamp(v / 0.18)));
    cobP.scale.set(Math.max(0.02, out), Math.max(0.02, 0.6 + 0.4 * out)); cobP.rotation = -0.12 * (1 - out) + 0.06 * Math.sin(u * 4.2) + ring(t, cw[0] + 0.55, 0.05, 6, 7); }
  // ZZZ: three drawn letters rise from the top of the gap, each with its own sway; pop in, shrink away
  for (let i = 0; i < 3; i++) {
    const z = zS[i]; z.visible = false;
    for (const [zi, t0] of ZZZS.entries()) { const u = t - t0 - 0.38 * i, L = 1.4, pz = t - ZEND[zi]; if (u < 0 || u > L || pz > 0.1) continue;
      const w = [110, 150, 195][i] / (PROP['zzz_' + i][0] * RES), sc = w * Math.min(E.back(clamp(u / 0.2)), E.in(clamp((L - u) / 0.3)) * 0.4 + 0.6 * (u < L - 0.3 ? 1 : clamp((L - u) / 0.3)));
      z.visible = true; z.scale.set(sc); z.position.set(935 + 20 * Math.sin(u * 4.5 + i * 1.7) - 20 * u, 760 - 360 * u); z.rotation = -0.25 + 0.18 * Math.sin(u * 5 + i * 2); if (pz > 0) z.scale.set(z.scale.x * (1 + 2.5 * pz)); }
  }
  // dust puffs: the five drawn puff sizes played small to large, drifting up, then shrinking away
  let di = 0;
  for (const [t0, x, y, sz] of (qs.has('nodust') ? [] : DUSTS)) { const u = t - t0; if (u < 0 || u > 0.55 || di >= dS.length) continue;   // &nodust: the drawn dust (stage2_dust) replaces these
    const s = dS[di++], fr = Math.min(4, Math.floor(u / 0.06)); s.visible = true; s.texture = T['dust_' + fr];
    const w = 240 * sz / (PROP['dust_4'][0] * RES) * (u < 0.4 ? 1 : 1 - (u - 0.4) / 0.15);
    s.scale.set(Math.max(0.01, w)); s.position.set(x + 30 * u, y - 70 * u); }
  for (; di < dS.length; di++) dS[di].visible = false;
  // coins
  for (const q of COINS) {
    let vis = false;
    for (const ts of COINS_T) {
      const d = t - ts - q.dt, y = coinY(d); if (d < 0 || y > AH + 200) continue; vis = true;
      const fr = COINF[(Math.floor(d / (3 * F)) + q.ph * 2) % COINF.length];
      q.s.texture = T[fr[0]]; q.s.position.set(q.x + 14 * Math.sin(d * 5 + q.ph), y); q.s.scale.set(q.sc * fr[1] / RES, q.sc / RES); q.s.rotation = 0.25 * Math.sin(d * 9 + q.ph);
    }
    q.s.visible = vis;
  }
  // camera: the coffin shakes on the slam and the thumps; a small push-in on the bonus trigger
  const slam = LIDRING.reduce((s, [t0, a]) => s + (a < 0 && t >= t0 ? Math.exp(-(t - t0) * 11) * 9 : 0), 0);
  const shk = slam + thump * 5;
  root.pivot.set(512, 1500); root.rotation = ROCKS.reduce((s, [t0, a]) => s + (t >= t0 && t - t0 < 3 ? ring(t, t0, a, 1.9, 2.6) : 0), 0);
  root.position.set(ROOTX + 512 * SCENE + Math.sin(t * 97) * shk, ROOTY + 1500 * SCENE + Math.cos(t * 83) * shk * 0.8);
}
// =====================================================================================================================================
// The filmed king (14 Dec, Dave: "if it needs a new version of the king to make it work, go for it"): one drawing in the symbols' hand, every
// move filmed from it. He sits where the old cut-out king sat (same clip of the open case, same clock): the triggers, the lid, the dust and the sounds are unchanged.
// KE: [t, 'wake' | 'settle' | 'sleep', k]; the face tracks (wide, scowl) pick what he does while he holds the mask up.
// =====================================================================================================================================
const KI = KINGI, kingS = new PIXI.Sprite(); for (const c of [...himC.children]) c.renderable = false; himC.addChild(kingS); let kLast = null;
const KSEQ = (n, u, fps, loop) => { const C = KI.clips[n]; if (!C) return null; const i = Math.floor(u * fps); return i < C.length ? C[Math.max(0, i)] : loop ? C[i % C.length] : null; };
function kingFrame(t) {
  let e = null; for (const x of KE) if (t >= x[0] && (!e || x[0] >= e[0])) e = x;
  if (!e || e[1] === 'sleep') return KSEQ('sleep', e ? t - e[0] : t, 12, true);
  if (e[1] === 'settle') { const C = KI.clips.settle, d = 0.95 * e[2], u = t - e[0]; return u < d ? C[Math.floor(u / d * C.length)] : KSEQ('sleep', u - d, 12, true); }
  const d = 0.72 * e[2], u = t - e[0], W = KI.clips.wake; if (u < d) return W[Math.floor(u / d * W.length)];
  let a = null; for (const [ts, s] of TR.fu) if (ts > e[0] + 0.1 && t >= ts && (s === 'wide' || s === 'scowl') && (!a || ts >= a[0])) a = [ts, s];
  if (a) { const n = a[1] === 'wide' ? 'watch' : 'scowl', f = KSEQ(n, t - a[0], 12, false); return f || KSEQ('glare', t - a[0] - KI.clips[n].length / 12, 10, true); }
  return KSEQ('glare', u - d, 10, true);
}
function renderKing(t) {
  if (!himC.visible) return; const f = kingFrame(t); if (f && U['king_' + f]) kLast = U['king_' + f]; kingS.visible = !!kLast; if (!kLast) return;
  const jolt = JOLT.reduce((s, [t0, a, fr, d]) => s + (t >= t0 && t - t0 < 2 ? ring(t, t0, a, fr, d) : 0), 0), q = 1 - 0.004 * jolt;
  kingS.texture = kLast; kingS.scale.set(KI.w / kLast.width * (2 - q), KI.h / kLast.height * q); kingS.position.set(KI.x - KI.w * (1 - q) / 2, KI.y + KI.h * (1 - q));   // a jolt squashes him from the feet
}
// (dust: renderDust)   // the drawn puffs at the lid, in the colour of the sand

// ---------- the live beetle (14 Dec, reviewers: "background still"): a filmed walk cycle, crawling the bare wall and the ledge, stopping once to feel the air. Never over the reels, the king or the bar ----------
const bugC = new PIXI.Container(), bugH = new PIXI.Sprite(), bugB = new PIXI.Sprite(); for (const s of [bugH, bugB]) { s.anchor.set(0.5); bugC.addChild(s); }
bugH.tint = 0x1C0E06; bugH.alpha = 0.34; bugC.visible = false; cam.addChildAt(bugC, cam.getChildIndex(world));
const BUGR = PORT ? [[[-24, 610], [120, 607], [449, 612]], [[449, 196], [392, 150], [388, -30]]]
  : SMALL ? [[[-14, 152], [96, 151], [414, 153]], [[370, 178], [372, 96], [368, -14]]]
  : [[[1234, 650], [1240, 330], [1230, -44]], [[-44, 588], [560, 584], [1324, 590]], [[40, 650], [46, 250], [38, -44]]];
const BUGS = PORT ? { h: 38, v: 78 } : SMALL ? { h: 21, v: 44 } : { h: 62, v: 122 }, BUGW = 1.15, BUGGAP = 4.5;      // height, speed, how long he stops, rest between visits
// when the window is not the game's shape there is plain wall round the scene: his routes run on to the edge of the WINDOW, and the part outside the scene is drawn by a small twin behind it (Dave, 14 Dec: 'he disapears under the lighter stones')
let BUGQ = BUGR, BUGL = [], BUGT = 1; const bugD = document.getElementById('bug'), outD = document.getElementById('out'), bugX = bugD.getContext('2d'); let bugTx = null;
function bugRoutes() {
  const s = CAPTURE && !qs.has('full') ? 1 : fitScale(), px = CAPTURE && !qs.has('full') ? 0 : Math.max(0, (innerWidth / s - LW) / 2), py = px === 0 && CAPTURE && !qs.has('full') ? 0 : Math.max(0, (innerHeight / s - LH) / 2);
  const ext = ([x, y]) => [x < 0 ? x - px : x > LW ? x + px : x, y < 0 ? y - py : y];      // the bar covers the bottom, so he still starts there behind it
  BUGQ = BUGR.map(q => q.map(ext));
  BUGL = BUGQ.map(q => { const a = Math.hypot(q[1][0] - q[0][0], q[1][1] - q[0][1]) / BUGS.v, b = Math.hypot(q[2][0] - q[1][0], q[2][1] - q[1][1]) / BUGS.v; return [a, b, a + b + BUGW + BUGGAP]; }); BUGT = BUGL.reduce((s, l) => s + l[2], 0);
}
bugRoutes(); addEventListener('resize', bugRoutes);
// after the camera is set: the twin sits exactly where he is, and only shows past the edge of the scene because the scene's own canvas is in front of it
function renderBugOut(t) {
  outD.className = isNight(t) && !SLABS.some(([a, z]) => t >= a && t < z) ? 'on' : ''; const r = app.canvas.getBoundingClientRect(), s = r.width / LW, Z = cam.scale.x, x = cam.position.x + Z * bugC.x, y = cam.position.y + Z * bugC.y, m = BUGS.h;
  if (!bugC.visible || (x > m && x < LW - m && y > m && y < LH - m)) { bugD.style.visibility = 'hidden'; return; }
  const tx = bugB.texture; if (tx !== bugTx) { bugTx = tx; bugD.width = tx.source.pixelWidth; bugD.height = tx.source.pixelHeight; bugX.drawImage(tx.source.resource, 0, 0); }
  const k = bugB.scale.x * Z * s * tx.width / bugD.width, o = BUGS.h * 0.07 * Z * s / k, c = Math.cos(-bugC.rotation), q = Math.sin(-bugC.rotation);
  bugD.style.visibility = 'visible'; bugD.style.filter = `drop-shadow(${o * (c - q)}px ${o * (q + c)}px 0 rgba(28,14,6,.34))`;
  bugD.style.transform = `translate(${r.left + x * s - bugD.width / 2}px,${r.top + y * s - bugD.height / 2}px) rotate(${bugC.rotation}rad) scale(${k})`;
}
function renderBug(t) {
  bugC.visible = false; const B = U.bug; if (!B || t < 2) return;
  let u = (t - 2) % BUGT, i = 0; while (u >= BUGL[i][2]) u -= BUGL[i++][2];
  const [a, b] = BUGL[i], q = BUGQ[i]; if (u > a + BUGW + b) return;
  const still = u >= a && u < a + BUGW, leg = u < a ? 0 : 1, f = leg ? clamp((u - a - BUGW) / b) : u / a, p = q[leg], z = q[leg + 1];
  const ang = (m) => Math.atan2(q[m + 1][1] - q[m][1], q[m + 1][0] - q[m][0]) + Math.PI / 2; let d = ang(1) - ang(0); d = Math.atan2(Math.sin(d), Math.cos(d));
  const turn = still ? E.io((u - a) / BUGW) : leg, mv = still ? 0 : leg ? u - BUGW : u;
  const tx = still ? B.feel[Math.min(B.feel.length - 1, Math.floor((u - a) / BUGW * B.feel.length))] : B.walk[Math.floor(mv * B.fps) % B.walk.length];
  bugC.visible = true; bugC.position.set(lerp(p[0], z[0], still ? 0 : f), lerp(p[1], z[1], still ? 0 : f)); bugC.rotation = ang(0) + d * turn + (still ? 0 : 0.05 * Math.sin(mv * 2.1));
  const k = BUGS.h / tx.height; for (const s of [bugH, bugB]) { s.texture = tx; s.scale.set(k); }
  const o = BUGS.h * 0.07, r = -bugC.rotation; bugH.position.set(o * Math.cos(r) - o * Math.sin(r), o * Math.sin(r) + o * Math.cos(r));
}


// =====================================================================================================================================
// Stage 4 game layer: sand bank + dust mound over the rig, the reels on the real books, nested coffins, the bar, sound, the drive loop.
// =====================================================================================================================================
const sbS = new PIXI.Sprite(U.sandbank); { const B = LAY.sandbank; sbS.position.set(B.x, B.y); sbS.width = B.w; sbS.height = B.h; } cam.addChild(sbS);
// dust: the soft sand haze, low across the alcove mouth. One clock for every size of it: the big burst, the stamps of his feet, the crack of the lid, an empty coffin on the reels
const DW = (CF.alc[1] - CF.alc[0]) * (PORT ? 1.12 : 1.8), DFOOT = (PORT ? 22 : 40) * CF.s, DLEN = 2.2;
const dustS = new PIXI.Sprite(); dustS.visible = false; cam.addChild(dustS); let DPOS = [CF.cx, CF.fy];      // DPOS: where it lies (bonus.js moves it to his feet)
const hazeAt = p => Math.min(28, Math.floor(p < 0.04 ? p / 0.04 * 2 : 2 + (p - 0.04) / 0.96 * 27));
function haze(s, p, x, y, w, from = 0) { const L = HZ; if (!L.length || p < 0 || p >= 1) { s.visible = false; return; } const tx = L[from ? Math.min(28, Math.floor(from + p * (29 - from))) : hazeAt(p)], k = w / 640; s.visible = true; s.texture = tx; s.tint = 0xFFFFFF; s.rotation = 0; s.alpha = 1; s.anchor.set(0.5, DOG); s.position.set(x, y); s.scale.set(k, k * 1.25); }
const BIGDUST = [];                                   // [t0, 'full' | 'short']
const dlen = d => d[1] === 'full' ? DLEN : DLEN * 0.75;
function bigDust(t, cut) { const last = BIGDUST[BIGDUST.length - 1]; if (last && t < last[0] + dlen(last)) return; BIGDUST.push([t, cut]); sfx(t, 'dust'); }
function renderDust(t) {
  let on = null; for (const d of BIGDUST) if (t >= d[0] && t < d[0] + dlen(d)) on = d;
  if (on) haze(dustS, (t - on[0]) / dlen(on), DPOS[0], DPOS[1] + DFOOT, DW * 1.366); else dustS.visible = false;
  // a small wisp at the foot of the lid when it taps or shuts, in the rig's own space; the big burst stands in for it while it blows
  let i = 0, lt = -9; for (const s of dS) s.visible = false;
  if (!isNight(t) && (!on || t > on[0] + 1.2)) for (const [t0, , , sz] of DUSTS) { if (Math.abs(t0 - lt) < 0.15) continue; lt = t0; const u = (t - t0) / 0.9; if (u >= 0 && u < 1 && i < dS.length) haze(dS[i++], u, GAPX - 110, GAPBOT + 75, 1300 * sz, 5); }
}

// ---------- sound: timeline cues; live plays them, capture logs them for the video's mixed track ----------
const SFXQ = []; let SND = null, actx = null, MG = null, musicOn = false;
function sfx(t, name, vol = 1, dur = 0) { SFXQ.push([t, name, vol, dur]); }
async function loadSound() {
  try { SND = await (await fetch('./assets/audio/sounds.json')).json(); } catch { SND = null; return; }
  actx = new (window.AudioContext || window.webkitAudioContext)(); MG = actx.createGain(); MG.gain.value = MU.off ? 0 : 1; MG.connect(actx.destination);
  await Promise.all(Object.entries(SND).map(async ([k, v]) => { try { v.buf = await actx.decodeAudioData(await (await fetch('./assets/audio/' + v.file)).arrayBuffer()); } catch { v.buf = null; } }));
}
function play(name, vol = 1, dur = 0) {
  if (!SND || !actx || !SND[name] || !SND[name].buf) return null;
  const s = actx.createBufferSource(), g = actx.createGain(); s.buffer = SND[name].buf; s.loop = !!SND[name].loop; g.gain.value = (SND[name].vol ?? 1) * vol;
  s.connect(g).connect(MG); s.start(); s.g = g; if (dur) { g.gain.setValueAtTime(g.gain.value, actx.currentTime + dur - 0.06); g.gain.linearRampToValueAtTime(0, actx.currentTime + dur); s.stop(actx.currentTime + dur + 0.02); } return s;
}
// base music: two different tunes take turns, so it never loops on 30 seconds
let MUS = null, musKind = 'base'; const MUSQ = [];                 // MUSQ: [t, kind], for the film's sound track too
function music(i = 0) { const n = musKind === 'bonus' ? 'music_bonus' : ['music_base', 'music_base2'][i % 2], s = play(n); if (!s) { if (i < 2) music(i + 1); return; } MUS = s; s.loop = false; s.onended = () => { if (MUS === s) music(i + 1); }; }
function musicTo(kind) { MUSQ.push([NOWT, kind]); if (musKind === kind) return; musKind = kind; if (!musicOn || !actx) return; const o = MUS; MUS = null; if (o) { o.g.gain.setValueAtTime(o.g.gain.value, actx.currentTime); o.g.gain.linearRampToValueAtTime(0, actx.currentTime + 0.6); o.stop(actx.currentTime + 0.65); } music(0); }
let sfxDone = 0;
function runSfx(t) { while (sfxDone < SFXQ.length && SFXQ[sfxDone][0] <= t) { const [, n, v, d] = SFXQ[sfxDone++]; if (!CAPTURE) play(n, v, d); } SFXQ.sort((a, b) => a[0] - b[0]); }
const pickSnd = (base, n, i) => base + (1 + (i % n));

// ---------- books (local copy of the RGS books; the RGS client replaces this at Stage 6, as the pig does) ----------
const MODE = qs.get('mode') || 'BASE', BK = {};               // each mode's books load when the mode is chosen
async function loadBooks(k) { if (NET) BK[k] = {}; if (BK[k]) return BK[k]; const b = await (await fetch(`./assets/books/${k}.json`)).json(); b.T = b.books.reduce((q, x) => q + BigInt(x.weight), 0n); return BK[k] = b; }
let rs = +(qs.get('seed') || (CAPTURE ? 11 : Date.now() % 2147483647)) || 7; const brnd = () => (rs = (rs * 48271) % 2147483647) / 2147483647;
const FORCE = (qs.get('books') || '').split(',').filter(Boolean).map(Number); let forceI = 0;
function pickBook(k) {
  const B_ = BK[k]; if (forceI < FORCE.length) { const id = FORCE[forceI++]; return B_.books.find(b => b.id === id); }
  let r = BigInt(Math.floor(brnd() * 2 ** 31)) * B_.T / 2147483648n;
  for (const b of B_.books) { r -= BigInt(b.weight); if (r < 0n) return b; }
  return B_.books[B_.books.length - 1];
}
const multOf = k => k.endsWith('_LV') ? [1, 2, 3, 4, 5] : [1, 2, 3, 5, 10];

// ---------- money + bar state ----------
const BETS = [0.1, 0.2, 0.4, 0.6, 1, 2, 4, 6, 10, 20, 50, 100];
let JUR = {}, AUTH = null, REPB = null;
try { const r = await NETP; if (REPLAY) REPB = r; else AUTH = r; } catch (e) { fatal(REPLAY ? 'REPLAY NOT FOUND' : netWord(e)); console.warn('server: ' + ((e && e.code) || e)); await new Promise(() => {}); }      // the notice stays up; nothing further runs
if (AUTH) { JUR = (AUTH.config && AUTH.config.jurisdiction) || {}; CUR = ((AUTH.balance && AUTH.balance.currency) || CUR).toUpperCase(); const bl = AUTH.config && AUTH.config.betLevels; if (bl && bl.length) BETS.splice(0, 99, ...bl.map(v => v / API)); }
if (JUR.socialCasino) SOCIAL = true;
const DEFI = AUTH && AUTH.config && AUTH.config.betLevels ? Math.max(0, AUTH.config.betLevels.indexOf(AUTH.config.defaultBetLevel)) : 4;
let BAL0 = AUTH ? AUTH.balance.amount / API : CAPTURE ? 1000 : +(SS.get('mk_bal') || 1000);
const G = { key: CAPTURE || REPLAY ? MODE : SS.get('mk_mode') || MODE, want: null, bal: BAL0, betI: Math.min(BETS.length - 1, CAPTURE ? DEFI : +(SS.get('mk_bet') ?? DEFI)), turbo: qs.has('turbo'), auto: 0, autoR: false, busy: 0, rigFree: 0.4, spinN: 0, dead: 0, peek: 0, idleNext: 5, lastEnd: 0 };
const bet = () => BETS[G.betI];
if (!NET && !BK[G.key]) await loadBooks(G.key);

// ---------- reels ----------
const RL = LAY.reels, CW = RL.w / 5, CH = RL.h / 4;
const reelC = new PIXI.Container(); cam.addChild(reelC);
const SYMG = 0.97, WINY = LAY.window || { y: RL.y, h: RL.h };     // symbols fill the cell (three cold reviewers, 14 Dec: too small)
const reelM = new PIXI.Graphics().rect(RL.x - 2, WINY.y, RL.w + 4, WINY.h).fill(0xffffff); cam.addChild(reelM); reelC.mask = reelM;
const tagC = new PIXI.Container(); cam.addChild(tagC);       // tags, prize amounts, flying pays: above the reels, unmasked
const symT = n => U['sym_' + n];
function fitTo(s, tex, g = 0.95, w = CW, h = CH) { s.texture = tex; const k = Math.min(w * g / tex.width, h * g / tex.height); s.scale.set(k); return k; }
const COLS = [...Array(5)].map(() => [...Array(5)].map(() => { const s = new PIXI.Sprite(symT('scarab')); s.anchor.set(0.5); reelC.addChild(s); return s; }));
const INNER = [...Array(20)].map(() => { const s = new PIXI.Sprite(); s.anchor.set(0.5); s.visible = false; reelC.addChild(s); return s; });
const PUFF = [...Array(20)].map(() => { const s = new PIXI.Sprite(); s.anchor.set(0.5, 0.75); s.visible = false; reelC.addChild(s); return s; });
const TXT = (px, fill = 0x46160C, stroke = 0, sc = 0x2A180E) => new PIXI.Text({ text: '', style: { fontFamily: 'Lilita', fontSize: px, fill, ...(stroke ? { stroke: { color: sc, width: px * (sc === 0x2A180E ? 0.22 : 0.3), join: 'round' } } : {}) } });
const COINV = [...Array(20)].map(() => { const t = TXT(CH * 0.27, 0x6E1408, 1, 0xFFF3CF); t.anchor.set(0.5); t.visible = false; reelC.addChild(t); return t; });
const TAGS = [...Array(20)].map(() => { const c = new PIXI.Container(), p = new PIXI.Sprite(U.bar_plate), t = TXT(CH * 0.2, 0xFFF4D6); p.anchor.set(0.5); t.anchor.set(0.5); c.addChild(p, t); c.p = p; c.t = t; c.visible = false; tagC.addChild(c); return c; });
const FLY = [...Array(24)].map(() => { const t = TXT(CH * 0.42, 0x6E1408, 1, 0xFFF3CF); t.anchor.set(0.5); t.visible = false; tagC.addChild(t); return t; });
const cellXY = i => [RL.x + (Math.floor(i / 4) + 0.5) * CW, RL.y + (i % 4 + 0.5) * CH];
const FILL = 'MJABSLHPWBSLHPJA';
const RSP = [];
let shownBoard = 'BJAPSLHMWBJAPSLHMWBA'.slice(0, 20);
function layerDur(S) { return S.turbo ? 0.2 : 0.35; }

// one round on the reels, scheduled from its book event; returns the spin record with every time it needs
function scheduleSpin(ev, t0, opt = {}) {
  const turbo = G.turbo, k = turbo ? 0.62 : 1, Dl = turbo ? 0.2 : 0.35;
  const stops = [0, 1, 2, 3, 4].map(c => t0 + (turbo ? 0.30 + 0.06 * c : 0.62 + 0.14 * c));
  // he is still finishing his last act: the reels run on a little so he is free when they land (capped, so play never drags)
  const wait = clamp(G.rigFree - 0.1 - stops[4], 0, turbo ? 0.7 : 1.4);
  for (let c = 0; c < 5; c++) stops[c] += wait;
  const ls = stops[4];
  const S = { t0, stops, ls, k, turbo, Dl, board: ev.board, prev: shownBoard, ev, mult: opt.mult || multOf('BASE'), x: opt.x || 1, fs: !!opt.fs, pays: [], idx: RSP.length };
  shownBoard = ev.board;
  for (let c = 0; c < 5; c++) sfx(stops[c], 'reelstop' + (c + 1), 0.8); sfx(t0, 'reelspin', 0.5, stops[4] - t0);
  if (t0 >= G.rigFree - 0.05) {                     // the shut case is never still while the reels run: it rocks as they start, the hard stops knock it
    ROCKS.push([t0 + 0.05, 0.018]); THUMPS.push(stops[1] + 0.02, stops[3] + 0.02);
  }
  // coffins open in turn: 0.35 s per layer, 0.1 s stagger (turbo: all at once, 0.2 s)
  let t = ls + (turbo ? 0.08 : 0.18);
  S.cof = (ev.coffins || []).map(([cell, depth, end, value, x, pay], j) => {
    const st = turbo ? t : t + 0.1 * j, L = [...Array(depth)].map((_, i) => st + i * Dl);
    return { cell, depth, end, value, x, pay, L, tRev: L[depth - 1] + 0.45 * Dl };
  });
  // M6 ONE AWAY: two Seals out and coffins still shut -> those coffins wait, rattling, while he watches; then the bonus or the SLAM
  const sr = S.cof.filter(c => c.end === 'S').map(c => c.tRev).sort((a, b) => a - b);
  if (!S.fs && sr.length >= 2 && S.cof.some(c => c.L[c.depth - 1] > sr[1])) {
    const ts2 = sr[1], HOLD = turbo ? 0.55 : 1.1; S.antic = [ts2 + 0.1, ts2 + 0.1 + HOLD];
    for (const c of S.cof) { c.L = c.L.map(v => v > ts2 ? v + HOLD : v); c.tRev = c.L[c.depth - 1] + 0.45 * Dl; c.wait = c.L.some(v => v > ts2) ; }
    sfx(ts2 + 0.1, 'creak', 0.6);
  }
  for (const c of S.cof) {
    c.tEnd = c.L[c.depth - 1] + Dl;
    for (let i = 0; i < c.depth; i++) sfx(c.L[i] + 0.28 * Dl, 'open' + Math.min(5, i + 1), 0.9);
    if (c.end === 'P') sfx(c.tRev, 'coin', 0.8); if (c.end === 'S') sfx(c.tRev, 'twang', 0.9); if (c.end === 'D') sfx(c.tRev, 'moth', 0.7);
  }
  S.tC = Math.max(ls, ...S.cof.map(c => c.tEnd)) + 0.05;
  // pays fly to WIN: coffin prizes one after another (tag multiplies where it sits, then the ONE amount flies), then the lines
  S.tStep = 0; const sl = S.cof.filter(c => c.end === 'S').map(c => c.tRev); S.tStep = sl.length ? Math.max(...sl) + 0.3 * k : S.tC;      // the ladder moves once the Seal has been seen
  const up = S.fs && ev.step > ev.stepBefore, first = up ? S.tStep + (ev.step === 5 ? 3.5 : 0.9 * k) + 0.9 * k * (ev.step - ev.stepBefore - 1) : 0;   // he climbs first, then the pays count at the new multiplier
  let tp = Math.max(S.tC, first);
  const unit = (S.bet = opt.bet || bet()) / 10;
  for (const c of S.cof) if (c.end === 'P') { const tf = Math.max(c.tRev + 0.35 * k, tp); S.pays.push({ from: cellXY(c.cell), t: tf, amt: c.pay * unit * S.x, label: c }); tp = tf + 0.3 * k; }
  S.tLines = Math.max(tp, S.tC) + 0.05;
  S.lines = ev.lines || [];
  if (S.lines.length) { const amt = ev.linePay * unit * S.x; S.pays.push({ from: [RL.x + RL.w / 2, RL.y + RL.h / 2], t: S.tLines + 0.55 * k, amt, lines: true }); sfx(S.tLines, 'coin', 0.9); }
  const lastPay = S.pays.length ? Math.max(...S.pays.map(p => p.t)) + 0.45 * k : S.tC;
  S.win = ev.win * unit; const xb = ev.win / 10;                    // ev.win already carries the ladder x (free spins); in base bets
  const TB = tiersOf(opt.price || 1); S.tier = xb >= TB[2] ? 3 : xb >= TB[1] ? 2 : xb >= TB[0] ? 1 : 0;
  S.tBig = lastPay; S.bigDur = S.tier ? [0, 2.2, 3.0, 4.0][S.tier] * (turbo ? 0.5 : 1) : 0;
  if (S.tier) { sfx(S.tBig, ['', 'win_big', 'win_huge', 'win_mega'][S.tier]); sfx(S.tBig + 0.1, 'rollup', 0.8, S.bigDur); }
  S.tDone = S.tBig + S.bigDur + (S.tier ? 0.3 : 0.05);
  S.seals = S.cof.filter(c => c.end === 'S').map(c => c.tRev).sort((a, b) => a - b);
  RSP.push(S);
  return S;
}

// the coffin and him act on the round. Dave 14 Dec 09:51: THE FULL DOOR IS A REWARD. Three levels, each with its own dust and sound:
//   peek  (often)  the lid stays nearly shut: the hand, the cobra or a thump at the gap; the small drawn flick; small quiet sounds
//   crack (near miss, one away)  the lid held ajar while he watches, then the SLAM; small dust
//   full  (rare)   he is seen head to foot: a win of FULLX or more, a coffin 4 or 5 deep, the bonus, a ladder step; the full burst; big sounds
const FULLX = 4;                                            // 10x would open it 1 spin in 44; 4x gives 1 in 25 on the real books
const DEADK = ['snore', 'thump', 'snore', 'scratch', 'snore', 'thump', 'snore', 'snore', 'thump', 'snore', 'cobra', 'snore', 'thump', 'snore', 'snore', 'thump'];     // mostly he sleeps
const PEEKK = ['hand', 'thump', 'cobra', 'hand', 'snore', 'hand', 'thump', 'cobra', 'thump'];
const LIVEK = { hand: 1, cobra: 1 };
function small(d, a, k) {                                   // one small act at the gap from a; returns when the lid is shut again
  if (d === 'hand' || d === 'scratch') { HANDS.push([a + 0.10 * k, a + 1.35 * k, k]); sfx(a + 0.12 * k, 'tap', 1); return ajar(a, k, 1.31 * k); }
  if (d === 'cobra') { ROCKS.push([a, 0.02]); COBS.push([a + 0.16 * k, a + 1.10 * k]); sfx(a + 0.2 * k, 'tss', 1); return ajar(a, k, 0.95 * k); }
  if (d === 'thump') { THUMPS.push(a, a + 0.2 * k); ROCKS.push([a + 0.02, 0.03]); sfx(a, 'thud', 0.35); sfx(a + 0.2 * k, 'thud', 0.3); sfx(a + 0.3 * k, 'grunt', 0.25); return a + 0.7 * k; }
  ZZZS.push(a + 0.10 * k); sfx(a, pickSnd('snore', 3, G.dead), 0.6); return ajar(a, k, 0.55 * k) + 0.1 * k;     // snore
}
function shutFrom(t, k) {                                   // the SLAM from ajar
  kv(LID, t, 12); kv(LID, t + 0.07, 0, E.in); LIDRING.push([t + 0.07, -7, 6, 9]); DUSTS.push([t + 0.08, GAPX, GAPTOP + 60, 0.8], [t + 0.09, GAPX - 20, GAPBOT - 60, 0.8]); return t + 0.07;
}
function burst(t, k, fromAjar) {                            // the FULL door: dust, creak, crack and his voice
  if (fromAjar) { kv(LID, t, 12); kv(LID, t + 0.24 * k, 180, E.out3); LIDRING.push([t + 0.24 * k, 8, 3.2, 5]); } else openLid(t, k, 'burst');
  bigDust(t + 0.02, S_FULL(k)); sfx(t, 'creak', 1); sfx(t + 0.05, 'open1', 1); sfx(t + 0.3 * k, 'huff', 0.9); return t + (fromAjar ? 0.24 : 0.30) * k;
}
const S_FULL = k => k < 1 ? 'short' : 'full';
function dustShut(t) { const d = BIGDUST[BIGDUST.length - 1]; if (d && t < d[0] + 4.2) d[2] = t; }     // the lid is shut: what is left breaks up at once
function act(S) {
  const k = S.k, ev = S.ev, nS = S.fs ? 0 : (ev.seals || 0), xb = ev.win / 10, deepest = Math.max(0, ...S.cof.map(c => c.depth));
  const prevF = S.fs && RSP.length > 1 ? RSP[RSP.length - 2] : null, step = !!(prevF && prevF.fs && S.x > prevF.x);
  const kind = nS >= 3 ? 'bonus' : xb >= FULLX || deepest >= 4 || step ? 'full' : nS === 2 ? 'near' : xb >= 1 ? 'win' : ev.win > 0 ? 'small' : S.cof.length && S.cof.every(c => c.end === 'D') ? 'dust' : S.cof.length ? 'coffin' : 'dead';
  S.kind = kind; S.level = 'none'; let end;
  S.lag = 0; const at = t => { S.lag = Math.max(S.lag, G.rigFree - t); return Math.max(t, G.rigFree); };
  if (kind === 'dead') {
    const d = DEADK[G.dead++ % DEADK.length]; if (d !== 'scratch' && d !== 'cobra') { THUMPS.push(S.ls + 0.02); sfx(S.ls + 0.02, 'thud', 0.25); }      // the hand and the snake are the smallest beats: no bass under them
    S.actor = d; S.level = d === 'scratch' || d === 'cobra' ? 'peek' : 'none'; end = small(d, at(S.ls) + 0.2 * k, k);
  } else if (kind === 'coffin' || kind === 'dust' || kind === 'small' || kind === 'win') {
    const d0 = PEEKK[G.peek++ % PEEKK.length], d = kind === 'win' && !LIVEK[d0] ? 'hand' : d0, a = at(kind === 'win' || kind === 'small' ? (S.pays.length ? S.pays[0].t - 0.1 : S.tC) : S.cof[0].L[0]);
    S.actor = d; S.level = LIVEK[d] ? 'peek' : 'none'; end = small(d, a, k); if (kind === 'dust') sfx(S.tC, 'grunt', 0.3);
  } else if (kind === 'near') {                             // the lid cracks on the second Seal (or for the one-away hold), he watches, SLAM
    const t1 = at(S.antic ? S.antic[0] - 0.05 : S.seals[1] - 0.05), hold = Math.max(t1 + 0.9 * k, S.antic ? S.antic[1] + 0.2 : 0, S.tDone - 0.1);
    S.level = 'crack'; kv(LID, t1, 0); kv(LID, t1 + 0.12 * k, 12, E.out); kv(LID, hold, 12); sfx(t1, 'creak', 0.6);
    COBS.push([t1 + 0.14 * k, hold - 0.05]); HANDS.push([t1 + 0.22 * k, hold + 0.02, k]); DUSTS.push([t1 + 0.1, GAPX, GAPTOP + 80, 0.5]); LIDRING.push([t1 + 0.12 * k, 2, 2.2, 1.5]);
    const s1 = shutFrom(hold, k); sfx(s1, 'slam', 0.8); sfx(s1 + 0.1, 'grunt', 0.6);
    THUMPS.push(s1 + 0.38 * k, s1 + 0.62 * k); for (const q of [0.38, 0.62]) sfx(s1 + q * k, 'thud', 0.5);
    end = s1 + 0.85 * k;
  } else if (kind === 'full') {
    const deepC = S.cof.filter(c => c.depth >= 4).map(c => c.L[3]), tw = at(deepC.length ? Math.min(...deepC) : S.pays.length ? S.pays[0].t - 0.15 : S.ls + 0.1);
    S.level = 'full'; const op = burst(tw, k, false), te = peek(op - 0.05 * k, k, -10), pays = S.pays.length > 0;
    let tsc = Math.max(te + 1.5 * k, S.tDone - 0.5 * k);
    if (pays) {                                             // coins he cannot help watching
      const tcoin = Math.max(te + 0.12 * k, S.pays[0].t); COINS_T.push(tcoin); FOLLOW.push([tcoin, tcoin + 1.03 * k]); sfx(tcoin, 'coin');
      st('fu', tcoin + 0.24 * k, 'wide'); st('fl', tcoin + 0.28 * k, 'wide');
      for (let i = 1; i < S.tier + 1; i++) { COINS_T.push(tcoin + 0.7 * i * k); FOLLOW.push([tcoin + 0.7 * i * k, tcoin + (0.7 * i + 1.0) * k]); }
      tsc = Math.max(tsc, tcoin + 1.03 * k);
    }
    st('fu', tsc, 'scowl'); st('fl', tsc, 'scowl'); JOLT.push([tsc, -5, 5, 10]); COBRA.push([te + 0.4 * k, tsc + 0.4 * k]); sfx(tsc, 'grunt');
    end = closeLid(tsc + 0.35 * k, k, 'slam'); sfx(end, 'slam'); hideReset(end); dustShut(end); THUMPS.push(end + 0.35 * k); sfx(end + 0.35 * k, 'thud', 0.6); end += 0.55 * k;
  } else {                                                  // bonus: cracked and watching from the second Seal, the third bursts the door
    const t1 = at(S.antic ? S.antic[0] - 0.05 : S.seals[1] - 0.05), t3 = Math.max(S.seals[2], t1 + 0.35 * k);
    S.level = 'full'; kv(LID, t1, 0); kv(LID, t1 + 0.12 * k, 12, E.out); sfx(t1, 'creak', 0.6); COBS.push([t1 + 0.1, t3]);
    sfx(t3, 'bonus_hit', 1); const op = burst(t3, k, true), te = peek(op, k, -14);
    COBRA.push([te + 0.1 * k, te + 2.2 * k]); JOLT.push([te, -12, 5, 8]); const tw = te + 0.5 * k; st('fu', tw, 'wide'); st('fl', tw + 0.02, 'wide');
    kv(ZOOM, t3, 1); kv(ZOOM, t3 + 0.5 * k, 1.06, E.out3); kv(ZOOM, t3 + 1.8 * k, 1.06); kv(ZOOM, t3 + 2.3 * k, 1);
    S.bonusT = t3; S.tDone = Math.max(S.tDone, te + 1.8 * k); end = closeLid(settle(te + 1.7 * k, k) - 0.3, k, 'pull'); dustShut(end); sfx(end, 'thud');
  }
  // ZZZ end times for the new letters (they stop when the lid opens or he wakes)
  for (let zi = ZEND.length; zi < ZZZS.length; zi++) { const t0 = ZZZS[zi]; let z = 1e9; for (let t = t0; t < t0 + 4; t += 1 / 60) if (keys(t, LID) >= 28.5 || keys(t, ASL) < 0.5) { z = t; break; } ZEND.push(z); }
  G.rigFree = end + 0.05;
}
const ZEND = [];
// asleep behind the shut lid: it lifts and drops with each slow snore (Dave's 'mostly shut' coffin is never a still picture)
const SNOREP = 2.6;
function shutBreath(t) { const p = (t / SNOREP) % 1; return 0.9 * (p < 0.4 ? E.io(p / 0.4) : 1 - E.io((p - 0.4) / 0.6)); }
function idleBeat(t) {                                      // nobody spinning: the shut coffin still acts, a different beat each time
  G.rigFree = small(['snore', 'hand', 'snore', 'cobra', 'snore', 'thump'][G.dead++ % 6], t, 1) + 0.1;
  for (let zi = ZEND.length; zi < ZZZS.length; zi++) { const t0 = ZZZS[zi]; let z = 1e9; for (let tt = t0; tt < t0 + 4; tt += 1 / 60) if (keys(tt, LID) >= 28.5) { z = tt; break; } ZEND.push(z); }
}

// a whole round. With a bonus the round stays open: tools/s5/bonus.js plays the cards and schedules the free spins one by one.
const ROUNDS = []; const OPEN_ = 1e12; let PEND = null;
// ---------- Stage 6: the round's path through Engine's server ----------
const NX = { wait: false, open: false, q: null, resume: null, re: false, cur: null, rep: null };
function balNow(t) { let b = BAL0; for (const r of ROUNDS) { if (t >= r.t0) b -= r.cost; if (t >= r.tEnd) b += r.pay; } return b; }
function setBal(v) { BAL0 += v - balNow(NOWT); G.bal = v; }      // the server's figure is always the last word
const asBook = r => ({ id: r.betID || r.id || 0, payoutMultiplier: Math.round((r.payoutMultiplier || 0) * 1e8) / 1e6, events: r.state || [] });
function netFail(e) { NX.wait = false; G.auto = 0; G.want = null; if (e && e.code !== 'ERR_IPB') NX.re = true; notice(netWord(e), e && e.code === 'NETWORK' ? 'PRESS SPIN TO TRY AGAIN' : /EXPIRED/.test(netWord(e)) ? 'RELOAD THE GAME' : '', 3.5); }
function ask(key) { const b = bet(); NX.wait = true;
  return rgsCall('/wallet/play', { amount: Math.round(b * API), mode: key }).then(r => { NX.wait = false; NX.open = !!r.round.active; NX.q = [key, { book: asBook(r.round), bet: b, open: NX.open, bal: r.balance && r.balance.amount / API }]; }); }
// every spin and every bought bonus goes through here; false = nothing started
function go(t, key = G.key) {
  if (REPLAY) { startRound(t, NX.rep.key, { book: NX.rep.book, bet: NX.rep.bet, free: true }); return true; }
  if (!NET) { startRound(t, key); return true; }
  if (NX.wait || NX.open || NX.q) return false;
  if (NX.re) { NX.wait = true; rgsCall('/wallet/authenticate', { language: 'en' }).then(a => { NX.wait = false; NX.re = false; setBal(a.balance.amount / API); if (a.round && a.round.active) waitResume(a.round); else return ask(key); }).catch(netFail); return true; }
  ask(key).catch(netFail); return true;
}
function waitResume(r) { NX.resume = r; // Engine keeps an unfinished round on the account, across devices: say which one it is, and put the bet back to what it was (check 187)
  const b = (r.amount || API) / API, m = MODES.find(m => r.mode === m.k || r.mode === m.k + '_LV'); let i = 0; BETS.forEach((v, j) => { if (Math.abs(v - b) < Math.abs(BETS[i] - b)) i = j; }); G.betI = i;
  NX.say = [m && m.buy ? 'YOU LEFT A BONUS UNFINISHED' : 'YOU LEFT A ROUND UNFINISHED', `${m && m.k !== 'BASE' ? m.n + ', ' : ''}BET ${money(b)}, FROM YOUR LAST VISIT`]; NX.sayT = 0; }
// SKIP: the server closes the round and pays it; the notice says what it paid
function skipResume(t) { const r = NX.resume; NX.resume = null; NX.open = true; NX.wait = false; sfx(t, 'slam', 0.5); endRound(); notice(`YOUR LAST ROUND WON ${money((r.payout !== undefined ? r.payout : (r.payoutMultiplier || 0) * (r.amount || 0)) / API)}`, 'READY FOR A NEW SPIN', 3); }
function playResume(t) { const r = NX.resume; NX.resume = null; noticeOff(t); const key = MODES.some(m => r.mode === m.k || r.mode === m.k + '_LV') ? r.mode : 'BASE'; if (!mOf(key).buy) G.key = key; NX.open = true; NX.wait = false; startRound(t, key, { book: asBook(r), bet: (r.amount || API) / API, free: true, open: true }); }
function endRound() {
  rgsCall('/wallet/end-round', {}).then(r => { setBal(r.balance.amount / API); NX.open = false; NX.cur = null; })
    .catch(e => { if (e && e.code === 'NETWORK') { notice('CONNECTION LOST', 'TRYING AGAIN', 2.6); setTimeout(endRound, 3000); } else { NX.open = false; NX.cur = null; netFail(e); } });
}
function tickNet(t) {
  if (NX.q && t >= G.busy) { const [k, x] = NX.q; NX.q = null; startRound(t, k, x); if (!x.open && x.bal !== undefined) setBal(x.bal - NX.cur.pay); }
  if (NX.cur && NX.cur.open && t >= NX.cur.tEnd) { NX.cur.open = false; endRound(); }
  if (REPLAY && NX.cur && !NX.cur.done && t >= NX.cur.tEnd + 0.9) { NX.cur.done = true; REP.on = 'again'; REP.t = t; sfx(t, 'grind', 0.5); }
}

// win badges: 10x / 30x / 100x the bet on a paid spin or a bonus he won; on a bought bonus they are measured against the price paid (1x / 3x / 10x of it). Under the price: no badge
const tiersOf = p => p >= 10 ? [p, 3 * p, 10 * p] : [10, 30, 100];
function startRound(t, key = G.key, x = {}) {          // x: a round from the server { book, bet, free, open }
  const book = x.book || pickBook(key), b = x.bet ?? bet(), cost = x.free ? 0 : b * costOf(key), evs = book.events, R0 = { t0: t, book, key, bet: b, cost, spins: [], pay: book.payoutMultiplier / 100 * b }; G.bal -= cost; G.spinN++; ROUNDS.push(R0);
  const sp = evs.find(e => e.type === 'spin'), bon = evs.find(e => e.type === 'bonus'); let tt = t;
  if (sp) { const S = scheduleSpin(sp, t, { mult: multOf(key), bet: b, price: costOf(key) }); act(S); R0.spins.push(S); tt = S.tDone; }
  if (bon) { R0.tEnd = OPEN_; G.busy = OPEN_; PEND = [sp ? Math.max(tt, G.rigFree) + 0.35 : t + 0.05, R0, evs]; if (evs.some(e => e.type === 'freeSpin' && e.step >= 4)) loadOut(); } else { R0.tEnd = tt; G.busy = tt; G.bal += R0.pay; }
  if (JUR.minimumRoundDuration && !bon) { G.busy = Math.max(G.busy, t + JUR.minimumRoundDuration / 1000); }
  if (NET) { NX.cur = R0; R0.open = !!x.open; }
  sfx(tt, 'click', 0.01); return R0;
}
const canSpin = t => !NX.wait && !NX.open && !NX.q && !NX.resume && !RU.on && !AU.on && t >= G.busy && !PEND && !menuShown(t) && !G.want && G.bal >= bet() * costOf(G.key) - 1e-9;
function setMode(k) { G.want = [k, 0]; loadBooks(k).then(() => { G.key = k; if (!CAPTURE) SS.set('mk_mode', k); G.want = null; }).catch(() => { G.want = null; }); }
function buyMode(k) { G.auto = 0; G.want = [k, 1]; loadBooks(k).catch(() => { G.want = null; }); }

// ---------- reels render ----------
function coffinFrame(co, t, S, i, x, y) {
  const s = COLS[Math.floor(i / 4)][i % 4], inn = INNER[i], tag = TAGS[i], cv = COINV[i], pf = PUFF[i], Dl = S.Dl;
  inn.visible = false; tag.visible = false; cv.visible = false; pf.visible = false;
  let L = -1; for (let j = 0; j < co.depth; j++) if (t >= co.L[j]) L = j;
  if (L < 0) {                                              // sealed, a rattle as its turn comes
    fitTo(s, symT('c1_sealed'), SYMG); const r = clamp((t - (co.L[0] - 0.16)) / 0.16); s.rotation = r > 0 && r < 1 ? 0.06 * Math.sin(r * 30) : 0; if (S.antic && t >= S.antic[0] && t < S.antic[1]) { const w = t - S.antic[0]; s.rotation = 0.07 * Math.sin(w * 34) * (0.5 + 0.5 * Math.sin(w * 5)); s.scale.set(s.scale.x * (1 + 0.05 * Math.abs(Math.sin(w * 9)))); } return;
  }
  const u = (t - co.L[L]) / Dl, d = L + 1, last = L === co.depth - 1;
  s.rotation = u < 0.28 ? 0.05 * Math.sin(u * 60) * (1 - u / 0.28) : 0;
  if (S.antic && co.wait && t >= S.antic[0] && t < S.antic[1] && u > 1) { const w = t - S.antic[0]; s.rotation = 0.07 * Math.sin(w * 34) * (0.5 + 0.5 * Math.sin(w * 5)); s.scale.set(s.scale.x * (1 + 0.04 * Math.abs(Math.sin(w * 9)))); }
  const g = SYMG;
  if (u < 0.28) fitTo(s, symT(`c${d}_sealed`), g);
  else if (u < 0.45) fitTo(s, symT(`c${d}_opening`), g);
  else if (!last && u < 1) {                                // open; the next, smaller coffin rises out of it to fill the cell
    fitTo(s, symT(`c${d}_open`), g); const v = clamp((u - 0.45) / 0.55);
    const k0 = fitTo(inn, symT(`c${d + 1}_sealed`), SYMG); inn.scale.set(k0 * lerp(0.42, 1, E.back(v))); inn.position.set(x, y + (1 - v) * CH * 0.06); inn.visible = true;
  } else {                                                  // final layer open: what was inside
    fitTo(s, symT(`c${d}_open`), g); const v = clamp((u - 0.45) / 0.4), age = t - co.tRev;
    if (co.end === 'P') {
      const k0 = Math.min(CW * 0.5 / T.coin_face.width, CH * 0.5 / T.coin_face.height); inn.texture = T.coin_face; inn.scale.set(k0 * E.back(v)); inn.position.set(x, y + CH * 0.02); inn.visible = true;
      cv.visible = v > 0.5; cv.text = moneyN(co.value * S.bet / 10 * S.x); cv.style.fontSize = CH * 0.27; while (cv.width > CW * 0.94 / Math.max(0.01, cv.scale.x || 1) && cv.style.fontSize > 6) cv.style.fontSize *= 0.94; cv.position.set(x, y + CH * 0.24); cv.scale.set(clamp((v - 0.5) * 2));
      const pay = S.pays.find(p => p.label === co); if (pay && t >= pay.t - 0.35) cv.visible = false;      // the flying figure takes over: never two of the same amount
    } else if (co.end === 'S') {
      const nth = S.seals.indexOf(co.tRev);
      const face = age < 0.25 ? 'seal_waking' : (nth >= 1 ? 'seal_glare' : 'seal_waking');
      const k0 = fitTo(inn, symT(face), 0.8); inn.scale.set(k0 * (E.back(v) + 0.08 * Math.exp(-age * 5) * Math.sin(age * 20))); inn.position.set(x, y); inn.visible = true;
    } else {                                                // dust: empty, a puff out of the open case
      haze(pf, (t - co.tRev) / 0.9, x, y + CH * 0.46, CW * 1.35, 7);      // the same haze, cell size
    }
  }
  if (d >= 2 || (last && co.x > 1)) {                       // ONE running tag: x at this depth; the final one multiplies the prize
    const xx = last && u >= 0.45 ? co.x : S.mult[Math.min(4, L)]; if (xx > 1) {
      tag.visible = true; tag.t.text = 'x' + xx; tag.t.style.fontSize = CH * 0.3; tag.p.width = CW * 0.56; tag.p.height = CH * 0.37;
      const pop = 1 + 0.25 * Math.exp(-(t - co.L[L]) * 9); tag.scale.set(pop); tag.position.set(x + CW * 0.2, y - CH * 0.3);
      const pay = S.pays.find(p => p.label === co); if (pay && t >= pay.t) tag.visible = false;
    }
  }
}
function renderReels(t) {
  let i = -1; for (let j = 0; j < RSP.length; j++) if (t >= RSP[j].t0) i = j;
  const S = i >= 0 ? RSP[i] : null;
  for (const q of FLY) q.visible = false;
  reelC.tint = 0xFFFFFF;
  for (let c = 0; c < 5; c++) {
    const col = COLS[c], x = RL.x + (c + 0.5) * CW;
    if (!S || t >= S.stops[c]) {
      const B = S ? S.board : shownBoard, sp = S ? S.stops[c] : -9, bounce = CH * 0.14 * Math.exp(-(t - sp) * 10) * Math.sin(Math.min((t - sp) * 14, Math.PI));
      col[4].visible = false;
      for (let r = 0; r < 4; r++) {
        const s = col[r], cell = c * 4 + r, L = B[cell], y = RL.y + (r + 0.5) * CH + (t - sp < 0.4 ? bounce : 0);
        for (const z of [s, INNER[cell], TAGS[cell]]) { z.tint = 0xFFFFFF; z.alpha = 1; }      // a big win fades the losers: every cell starts clean again, coffins and tags too
        s.visible = true; s.rotation = 0; s.position.set(x, y);
        INNER[cell].visible = TAGS[cell].visible = COINV[cell].visible = PUFF[cell].visible = false;
        const co = S && S.cof.find(q => q.cell === cell);
        if (co) { coffinFrame(co, t, S, cell, x, y); continue; }
        fitTo(s, symT(L === 'C' ? 'c1_sealed' : SYMMAP[L]), SYMG);
        if (S && S.lines.length && t > S.tLines && t < S.tLines + 1.2 * S.k && !S.lines.some(([li, , cnt]) => LINES[li].slice(0, cnt).some((row, rc) => rc === c && row === r))) s.alpha = 0.42;   // M5: losers fade into the board, never go muddy
        if (S && S.lines.length && t > S.tLines && t < S.tLines + 1.2 * S.k) {        // winning symbols bounce
          const hit = S.lines.some(([li, , cnt]) => LINES[li].slice(0, cnt).some((row, rc) => rc === c && row === r));
          if (hit) { const u = t - S.tLines; s.scale.set(s.scale.x * (1 + 0.16 * Math.abs(Math.sin(u * 9)) * Math.exp(-u * 1.5))); }
        }
      }
    } else {                                                // spinning: a kick up, then the strip streams down
      const u = t - S.t0, v = S.turbo ? 3400 : 2600, off = u < 0.08 ? -14 * Math.sin(u / 0.08 * Math.PI) : (u - 0.08) * v * Math.min(1, (u - 0.08) / 0.1 + 0.3);
      const base = Math.floor(off / CH), fr = off - base * CH;
      for (let r = 0; r < 5; r++) {
        const s = col[r], h = hash(i, c, base - r + 1), L = h < 0.07 ? 'C' : FILL[Math.floor(h * 997) % FILL.length];
        s.visible = true; s.rotation = 0; s.alpha = 1; s.tint = 0xFFFFFF; fitTo(s, symT(L === 'C' ? 'c1_sealed' : SYMMAP[L]), SYMG); s.position.set(x, RL.y + (r - 0.5) * CH + fr);
      }
      for (let r = 0; r < 4; r++) { const cell = c * 4 + r; INNER[cell].visible = TAGS[cell].visible = COINV[cell].visible = PUFF[cell].visible = false; }
    }
  }
  if (!S) return;
  // the ONE amount flies to WIN
  let fi = 0;
  for (const p of S.pays) {
    const u = (t - p.t) / (0.45 * S.k); if (u < -0.35 / S.k || u > 1 || fi >= FLY.length) continue;
    const q = FLY[fi++]; q.visible = true; q.text = moneyN(p.amt); q.style.fontSize = (p.lines ? 0.52 : 0.42) * CH;
    const [x0, y0] = p.from, [x1, y1] = S.fs ? [(WINPOS[0] - OB[0]) / KB, (WINPOS[1] - OB[1]) / KB] : WINPOS;
    q.alpha = u > 0 ? 1 - clamp((u - 0.35) / 0.4) : 1;      // gone before it reaches the ledge: the WIN box says it
    if (u < 0) { const a = 1 + u / (0.35 / S.k); q.position.set(x0, y0 - CH * 0.1); q.scale.set(E.back(clamp(a))); }
    else { const w = E.io(u); q.position.set(lerp(x0, x1, w), lerp(y0, y1, w) - Math.sin(w * Math.PI) * 60); q.scale.set(1 - 0.4 * w); }
  }
}
let LINES = [];

// ---------- big win: reels dim, the drawn badge, the count-up (M3b) ----------
const bigC = new PIXI.Container(); cam.addChild(bigC); const bigB = new PIXI.Sprite(); bigB.anchor.set(0.5); const bigT = TXT(RL.h * 0.2, 0xFACE5C, 1); bigT.anchor.set(0.5); const RAIN = [...Array(70)].map((_, i) => { const s = new PIXI.Sprite(T.coin_face); s.anchor.set(0.5); s.visible = false; s.h = [1, 2, 3, 4].map(q => hash(i, q, 77)); bigC.addChild(s); return s; });
bigC.addChild(bigB, bigT);
// coins pour down the whole tomb, ring off the ledge once and drop behind the bar: 12 for BIG, 34 for HUGE, 70 for MEGA
function renderRain(u, S, tn) {
  const top = (0 - cam.position.y) / cam.scale.y - 30, fl = LAY.barY - CH * 0.12;
  RAIN.forEach((s, i) => {
    const on = i < 12 ? 0 : i < 34 ? 0.33 * S.bigDur : 0.66 * S.bigDur, need = i < 12 ? 1 : i < 34 ? 2 : 3, P = 1.5 + 0.5 * s.h[0], a = u - on - s.h[1] * P; s.visible = false; if (tn < need || a < 0) return;
    const n = Math.floor(a / P), v = a - n * P; if (on + s.h[1] * P + n * P > S.bigDur - 0.5) return;
    const tf = 0.62 + 0.2 * s.h[2], H = fl - top, x = LW * ((s.h[3] + n * 0.37) % 1), q = (v - tf) / 0.42; s.visible = true;
    const y = v < tf ? top + H * (v / tf) ** 2 : q < 1 ? fl - H * 0.13 * 4 * q * (1 - q) : fl + (v - tf - 0.42) ** 2 * H * 3; if (y > LAY.barY + CH * 0.5) { s.visible = false; return; }
    const f = COINF[Math.floor(u * (12 + 6 * s.h[2]) + i) % 8]; s.texture = T[f[0]]; const k = CH * (0.4 + 0.18 * s.h[2]) / T.coin_face.height; s.scale.set(k * f[1], k); s.position.set(x + (v > tf ? (v - tf) * 60 * (s.h[0] - 0.5) : 0), y); s.rotation = 0.5 * Math.sin(u * 5 + i);
  });
}
function renderBig(t) {
  bigC.visible = false; let S = null; for (const s of RSP) if (s.tier && t >= s.tBig && t < s.tBig + s.bigDur + 0.3) S = s; if (!S) return;
  const u = t - S.tBig, f = clamp(u / S.bigDur); bigC.visible = true;
  if (!S.lit) { S.lit = new Set(S.lines.flatMap(([li, , cnt]) => LINES[li].slice(0, cnt).map((row, c) => c * 4 + row))); for (const p of S.pays) if (p.label && p.label.cell !== undefined) S.lit.add(p.label.cell); }
  for (let cell = 0; cell < 20; cell++) { const w = S.lit.has(cell), s = COLS[cell >> 2][cell % 4], tn = w ? 1 : 0.3; s.alpha = INNER[cell].alpha = tn; TAGS[cell].alpha = w ? 1 : 0; if (w) { const q = 1 + 0.07 * Math.max(0, Math.sin(u * 7 - (cell >> 2) * 0.7)); s.scale.set(s.scale.x * q, s.scale.y * q); } }   // what won stays lit and beats left to right
  const tier = f < 0.5 && S.tier > 1 ? (f < 0.25 && S.tier > 2 ? 1 : Math.max(1, S.tier - 1)) : S.tier;   // promoted as the count passes 10x / 30x / 100x
  const tierNow = Math.min(S.tier, 1 + (f > 0.33 && S.tier >= 2) + (f > 0.66 && S.tier >= 3));
  const nm = ['', 'win_big', 'win_huge', 'win_mega'][tierNow]; bigB.texture = U[nm] || U.win_big;
  const w = RL.w * [0, 0.62, 0.8, 0.92][tierNow], h = RL.h * 0.46, k0 = Math.min(w / bigB.texture.width, h / bigB.texture.height);
  const since = u - (tierNow === 1 ? 0 : tierNow === 2 ? 0.33 * S.bigDur : 0.66 * S.bigDur);
  bigB.scale.set(k0 * (E.back(clamp(since / 0.3)) + 0.03 * Math.sin(u * 6)));
  bigB.position.set(RL.x + RL.w / 2, RL.y + RL.h * 0.36); renderRain(u, S, tierNow);
  bigT.text = money(S.win * E.out(f)); bigT.position.set(RL.x + RL.w / 2, RL.y + RL.h * 0.36 + h / 2 + RL.h * 0.19); bigT.scale.set(1 + 0.05 * Math.sin(u * 9));
  if (u > S.bigDur) bigC.alpha = 1 - (u - S.bigDur) / 0.3; else bigC.alpha = 1;
}

// ---------- the bet bar (Dave 14 Dec 13:01): one carved piece per layout, buttons with drawn pressed / off / on states, values in their own recessed plates ----------
const barC = new PIXI.Container(); barC.sortableChildren = true; app.stage.addChild(barC);   // the bar never moves with the camera
{ const b = new PIXI.Sprite(U.bar_bg); b.position.set(0, LAY.barY); b.width = LW; b.height = LH - LAY.barY; b.eventMode = 'static'; barC.addChild(b); }
const BVAL = 0xFFF4D6, BLAB = 0xF2BE4E, WLAB = FIN === 'sand' ? 0x3A1A0C : 0xF2BE4E;
const KN = {}, PL = {}; let WINPOS = [LW / 2, LH - 40];
for (const it of LAY.bar) {
  if (it.k === 'knob') {
    const tx = U['bar_' + it.n], s = new PIXI.Sprite(tx); s.anchor.set(0.5); const k0 = 2 * it.r / tx.height; s.scale.set(k0); s.k0 = k0; s.position.set(it.x, it.y);
    s.eventMode = 'static'; s.cursor = 'pointer'; s.hitArea = new PIXI.Circle(0, 0, tx.height * 0.55);
    if (U['bar_' + it.n + '_ic']) { s.ic = new PIXI.Sprite(U['bar_' + it.n + '_ic']); s.ic.anchor.set(0.5); s.addChild(s.ic); }          // the arrows turn inside the dome; the bezel never does
    s.on('pointerdown', () => { s.down = true; press(it.n); }); s.on('pointerup', () => s.down = false); s.on('pointerupoutside', () => s.down = false);
    s.zIndex = 2; barC.addChild(s); KN[it.n] = s;
  } else if (it.k === 'plate') {
    const c = new PIXI.Container(); c.position.set(it.x, it.y); const v = TXT(it.v, BVAL); v.anchor.set(0.5); v.position.set(it.vx ? it.vx : it.left ? it.w * 0.6 : it.w / 2, it.left ? it.h * 0.52 : it.h * 0.64); c.addChild(v); c.v = v; c.it = it;
    { const l = TXT(it.lpx, BLAB); l.text = it.label; if (it.left) { l.anchor.set(0, 0.5); l.position.set(it.in ? it.in[0] : it.h * 0.52, it.h * 0.53); } else { l.anchor.set(0.5); l.position.set(it.w / 2, it.h * 0.27); } c.addChild(l); c.l = l; }
    barC.addChild(c); PL[it.label] = c; if (it.label === 'WIN') WINPOS = [it.x + it.w / 2, it.y + it.h / 2];
  } else if (it.k === 'word') { const l = TXT(it.px, WLAB); l.text = it.t; l.anchor.set(0.5); l.position.set(it.x, it.y); barC.addChild(l); KN['w_' + it.t] = l; }
}
function setVal(lbl, txt) { const c = PL[lbl]; if (!c) return; c.v.text = txt; c.v.style.fontSize = c.it.v; let mx = c.it.vw || c.it.w * 0.8; if (c.it.left) { const a = c.l.x + c.l.width + c.it.h * 0.25, b = c.it.in ? c.it.in[1] : c.it.w - c.it.h * 0.4; mx = b - a; c.v.x = (a + b) / 2; } while (c.v.width > mx && c.v.style.fontSize > 6) c.v.style.fontSize *= 0.94; }
let pressQ = [];
let sndLoading = false;
function press(n) { pressQ.push(n); if (!sndLoading && !CAPTURE) { sndLoading = true; loadSound().then(() => { if (actx && !musicOn) { musicOn = true; music(); play('torch'); } }); } }
let NOWT = 0;
function handlePress(n, t) {
  NOWT = t;
  sfx(t, 'click', 0.6);
  if (n === 'splash') { if (SPL.out < 0) { SPL.out = t; sfx(t, 'grind', 0.7); if (!CAPTURE) SS.set('mk_seen', 1); } return; }
  if (panelPress(n, t) || menuPress(n, t)) return;
  if (n === 'spin') { if (G.auto) { G.auto = 0; return; } if (tapC.visible) { skipCard(); return; } if (canSpin(t)) { NX.press = false; go(t); } else if (NX.open && t >= G.busy) NX.press = true; else if (!NX.wait && t >= G.busy && G.bal < bet() * costOf(G.key) - 1e-9) notice('NOT ENOUGH BALANCE', G.key === 'BASE' ? '' : 'TRY THE BASE GAME', 1.8); }
  if (n === 'plus' && t >= G.busy) G.betI = Math.min(BETS.length - 1, G.betI + 1);
  if (n === 'minus' && t >= G.busy) G.betI = Math.max(0, G.betI - 1);
  if (n === 'turbo' && !JUR.disabledTurbo) G.turbo = !G.turbo;
  if (n === 'auto' && !JUR.disabledAutoplay) { if (G.auto) G.auto = 0; else if (canSpin(t)) { AU.on = true; AU.t = t; sfx(t, 'grind', 0.4); sfx(t + 0.2, 'thud', 0.5); } }
}
function renderBar(t) {
  let R0 = null; for (const r of ROUNDS) if (t >= r.t0) R0 = r;
  // balance: the bet leaves at the press; the round's pay lands when the round is done
  let bal = BAL0; for (const r of ROUNDS) { if (t >= r.t0) bal -= r.cost; if (t >= r.tEnd) bal += r.pay; }
  setVal('BALANCE', money(bal)); setVal('BET', money(bet() * costOf(G.key))); { const a = soc(G.key === 'BASE' ? 'BET' : nameOf(G.key)), l = PL.BET.l; if (l && l.text !== a) { l.text = a; l.style.fontSize = PL.BET.it.lpx; const mx = PL.BET.it.in ? (PL.BET.it.in[1] - PL.BET.it.in[0]) * 0.46 : (PL.BET.it.vw || PL.BET.it.w) * 1.05; while (l.width > mx && l.style.fontSize > 5) l.style.fontSize *= 0.95; } }
  if (PL.WIN.l) { const a = R0 && R0.bonus && isNight(t) ? 'BONUS WIN' : 'WIN'; if (PL.WIN.l.text !== a) PL.WIN.l.text = a; }
  let w = 0;
  if (R0) for (const S of R0.spins) for (const p of S.pays) if (t >= p.t + 0.45 * S.k) w += p.amt;
  if (R0 && t >= R0.tEnd) w = R0.pay;
  const inBig = RSP.some(S => S.tier && t >= S.tBig && t < S.tBig + S.bigDur); if (inBig) w = 0;   // the count-up is the one figure; the plate waits
  if (R0 && !inBig) for (const S of R0.spins) if (S.tier && t >= S.tBig + S.bigDur) w = Math.max(w, S.fs ? w : S.win);
  if (cardC.visible && cTot.visible) w = 0;                                                      // the end plaque is the one figure
  setVal('WIN', R0 && (w > 0) ? money(w) : '');
  const busy = R0 && t < G.busy || NX.wait || NX.open, spinning = R0 && t < R0.tEnd && !tapC.visible;
  for (const [n, s] of Object.entries(KN)) {
    if (n.startsWith('w_')) continue;
    const off = (n === 'plus' && (busy || G.betI >= BETS.length - 1)) || (n === 'minus' && (busy || G.betI <= 0)) || (n === 'turbo' && JUR.disabledTurbo) || (n === 'auto' && JUR.disabledAutoplay), on = n === 'turbo' ? G.turbo : n === 'auto' ? autoOn() : false;
    s.texture = U['bar_' + n + (off ? '_off' : on ? '_on' : s.down ? '_down' : '')] || U['bar_' + n]; s.scale.set(s.k0 * (s.down && on ? 0.94 : 1));
    if (s.ic) { s.ic.visible = n === 'spin' || on; s.ic.rotation = n === 'spin' ? (spinning ? (t - R0.t0) * 9 : NX.wait ? t * 9 : 0) : t * 3; s.ic.alpha = n === 'spin' && s.down ? 0.8 : 1; s.ic.scale.set(s.down ? 0.93 : 1); }
  }
  if (KN.w_AUTO) KN.w_AUTO.text = G.auto ? String(G.auto) : 'AUTO';
  if (REPLAY) for (const q of [...Object.values(KN), PL.BALANCE, PL.BET]) q.visible = false;      // a replay never shows a betting control
}
// free spins: a carved plinth the pillars stand on (Dave 14 Dec: "weirdly aligned, make it fit"): exactly as wide as the frame, from the pillars' feet down into the bar, no gaps.
// SPINS LEFT | five equal bays, medal and multiplier centred in each | NEXT. Phone and 400x225: the same stone, edge to edge, without the lotus ends so the figures stay big.
const fsC = new PIXI.Container(); app.stage.addChild(fsC);
const FB = PORT ? { x: 0, y: 585, w: 425, h: 56, L: 76, R: 66, lab: 'SPINS', lp: 12, sp: 25, mr: 24, mp: 14, np: 13 }
  : SMALL ? { x: 0, y: 139.3, w: 400, h: 28, L: 70, R: 84, lab: 'SPINS', lp: 10, sp: 15, mr: 15, mp: 12, np: 11 }
  : { x: LAY.frame.x, y: LAY.frame.bot - 1, w: LAY.frame.w, h: 82, L: 134, R: 92, lab: 'SPINS LEFT', lp: 15.5, sp: 31, mr: 34, mp: 20, np: 17 };
const FI = PORT || SMALL ? [13, 16, 94] : [148, 47, 127];      // the recess inside the drawing: left edge, top, bottom (px)
fsC.position.set(FB.x, FB.y); const FMED = [], FMUL = [], FTICK = []; let FSPIN, FNEXT, FADD, FLAB, FK, FX0, FX1, FCY, FCW;
{ const tx = U.plinth, cap = FI[0] + 14; FK = FB.h / tx.height; const p = new PIXI.NineSliceSprite({ texture: tx, leftWidth: cap, rightWidth: cap, topHeight: 4, bottomHeight: 4 }); p.scale.set(FK); p.width = FB.w / FK; p.height = tx.height; fsC.addChild(p);
  FX0 = FI[0] * FK; FX1 = FB.w - FX0; FCY = (FI[1] + FI[2]) / 2 * FK; FCW = (FX1 - FX0 - FB.L - FB.R) / 5;
  FLAB = TXT(FB.lp, BLAB); FLAB.text = FB.lab; FSPIN = TXT(FB.sp, BVAL); for (const q of [FLAB, FSPIN]) { q.anchor.set(0, 0.5); q.y = FCY; fsC.addChild(q); }
  for (let i = 1; i < 7; i++) { const g = new PIXI.Graphics(), x = FX0 + FB.L + (i - 1) * FCW, a = (FI[1] + 9) * FK, z = (FI[2] - 9) * FK; g.moveTo(x, a).lineTo(x, z).stroke({ width: Math.max(1, 3 * FK), color: 0x8A5A1E }); fsC.addChild(g); }      // a carved line between the bays
  for (let i = 0; i < 5; i++) { const m = new PIXI.Sprite(U['lad_off' + (i + 1)]); m.anchor.set(0.5); const v = TXT(FB.mp, 0xF6EACE); v.anchor.set(0, 0.5); const q = FB.mr / 50, g = new PIXI.Graphics().moveTo(-9 * q, 0).lineTo(-3 * q, 7 * q).lineTo(10 * q, -8 * q); g.stroke({ width: 10 * q, color: 0x2A180E, cap: 'round', join: 'round' }).moveTo(-9 * q, 0).lineTo(-3 * q, 7 * q).lineTo(10 * q, -8 * q).stroke({ width: 5 * q, color: 0xFACE5C, cap: 'round', join: 'round' }); FMED.push(m); FMUL.push(v); FTICK.push(g); fsC.addChild(m, v, g); }
  FNEXT = TXT(FB.np, BLAB); FADD = TXT(FB.np * 0.82, 0xF6EACE); for (const q of [FNEXT, FADD]) { q.anchor.set(0.5); q.x = FX1 - FB.R / 2; fsC.addChild(q); } FADD.y = FCY + FB.np * 0.56; FADD.visible = !SMALL; }
function renderFs(t) {
  let F = null; for (const s of RSP) if (s.fs && t >= s.t0) F = s;
  const R0 = ROUNDS.find(r => t >= r.t0 && t < r.tEnd); fsC.visible = !!(R0 && R0.bonus && isNight(t)); if (!fsC.visible) return; if (F && F.t0 < R0.t0 || F && !R0.spins.includes(F)) F = null;
  const e = F ? F.ev : { left: R0.bonus.spins, step: R0.bonus.step, stepBefore: R0.bonus.step }, up = e.step > e.stepBefore, shown = !up || t >= F.tStep, step = shown ? e.step : e.stepBefore, Ld = R0.bonus.ladder, add = R0.bonus.add;   // the step and its extra spins show once the Seal is out
  FSPIN.text = String(e.left - (shown ? 0 : e.added || 0));
  for (let i = 0; i < 5; i++) { const on = i < step, cur = i === step - 1, m = FMED[i], pop = cur && up && shown ? (SMALL ? 0.15 : 0.22) * Math.exp(-(t - F.tStep) * 5) : 0, br = cur ? 0.03 * Math.sin(t * 4) : 0;
    m.texture = U[(on ? 'lad_on' : 'lad_off') + (i + 1)]; m.tint = cur ? 0xFFFFFF : on ? 0xB8A890 : 0x9A8E80; m.scale.set(FB.mr * (cur ? 1.1 : 0.9) * (1 + pop + br) / m.texture.width); FTICK[i].visible = on && !cur;   // done steps are ticked, the one that counts now is the biggest figure on the ladder
    const v = FMUL[i], vs = (cur ? 1.06 : 0.92) * (1 + pop); v.text = 'x' + Ld[i + 1]; v.style.fill = cur ? 0xFFD84A : on ? 0xD6BC90 : 0xB09E84; v.scale.set(vs);
    const mw = FB.mr * (cur ? 1.1 : 0.9), gap = FB.mr * 0.1, x = FX0 + FB.L + (i + 0.5) * FCW - (mw + gap + v.width / (1 + pop)) / 2; m.position.set(x + mw / 2, FCY); v.position.set(x + mw + gap, FCY); FTICK[i].position.set(x + mw * 0.56, FCY + mw * 0.2); }
  const top = step >= 5, two = top ? PORT : !SMALL; FNEXT.text = top ? (PORT ? 'TOP' : 'TOP STEP') : SMALL ? `NEXT x${Ld[step + 1]} +${add}` : 'NEXT x' + Ld[step + 1]; FADD.text = top ? (PORT ? 'STEP' : '') : `+${add} SPINS`; FNEXT.y = FCY - (two ? FB.np * 0.5 : 0);
  const lw = FLAB.width + FB.sp * 0.32 + FSPIN.width; FLAB.x = FX0 + (FB.L - lw) / 2; FSPIN.x = FLAB.x + lw - FSPIN.width;
}

// =====================================================================================================================================
// Stage 5: the bonus in its own scene. Two stone slabs grind shut over the tomb, the title card lands on them (M4), they open on the burial
// chamber. The ladder: 1 the sarcophagus lid grinds off, 2 the gilded shrine opens, 3 the blue lid bursts (he is asleep), 4 the mask comes up,
// 5 he steps out. Steps are taken only when the book says so. Spins are scheduled one at a time, so turbo works inside the bonus.
// =====================================================================================================================================
const NB = LAY.night, KB = NB.kb || 1, OB = NB.off || [0, 0];
const nine = (tex, w, h, cap, ch) => { const k = ch / cap, p = new PIXI.NineSliceSprite({ texture: tex, leftWidth: cap, rightWidth: cap, topHeight: cap, bottomHeight: cap }); p.scale.set(k); p.width = w / k; p.height = h / k; return p; };
const lab = (px, fill, parent, x, y, stroke = 0, ax = 0.5) => { const t = TXT(px, fill, stroke); t.anchor.set(ax, 0.5); t.position.set(x, y); parent.addChild(t); t.px = px; return t; };
function say(t, s, max) { s = soc(s); if (t.text === s && t.mx === max) return; t.text = s; t.mx = max; t.style.fontSize = t.px; while (max && t.width / Math.max(0.01, Math.abs(t.scale.x)) > max && t.style.fontSize > 5) t.style.fontSize *= 0.95; }
const DARK = 0x46160C, RED = 0x961E0E, CREAM = 0xF6EACE, GOLD = 0xFACE5C;

// ---- the chamber and the shells ----
const bgN = new PIXI.Sprite(U.night); bgN.k = LW / U.night.width; bgN.scale.set(bgN.k); bgN.visible = false; app.stage.addChildAt(bgN, 0);   // under the camera: never zoomed
const shellC = new PIXI.Container(); cam.addChildAt(shellC, cam.getChildIndex(world)); shellC.visible = false;
const mkShell = n => { const s = new PIXI.Sprite(U[n]); s.anchor.set(0.5, 1); shellC.addChild(s); return s; };
const shrS = [0, 1, 2, 3].map(i => mkShell('shrine' + i)), sarS = mkShell('sarc');
const sarM = new PIXI.Graphics().rect(NB.clip[0], -40, NB.clip[1] - NB.clip[0], LH + 80).fill(0xffffff); cam.addChild(sarM); sarS.mask = sarM;   // it slides away behind the arch
const lampS = new PIXI.Sprite(); lampS.anchor.set(0.5, 1); shellC.addChild(lampS);
const outS = new PIXI.Sprite(); outS.visible = false; root.addChild(outS); const OUTT = [0.98, 1.35, 1.86, 2.22, 2.75], OUTL = [0.86, 1.14], OUTIN = 8 / 16;       // the five stomps; his first stride; the clip frame where his arms drop and he is in front of the case
const outM = dsprite('opening', root); outM.pivot.set(outM.texture.width / 2, outM.texture.height / 2); outM.x += outM.width / 2; outM.y += outM.height / 2; outM.k0 = outM.scale.x;   // the doorway: the rim and the lid are in front of him until he is through it
// the coffin stands on the floor (Dave 14 Dec: 'its basically floating'): it lands further forward, on its own shadow, with sand thrown up round its foot
const GD = (PORT ? 20 : 11) * CF.s, HOPT = 0.34, floorG = new PIXI.Graphics(); for (const [r, a] of [[1, 0.22], [0.92, 0.28], [0.84, 0.34], [0.74, 0.36]]) floorG.ellipse(0, 0, 250 * r, 30 * r).fill({ color: 0x120A06, alpha: a }); cam.addChildAt(floorG, cam.getChildIndex(world)); floorG.visible = false;
// the floor it lands on (tools/s6/footfloor.py): cracked flagstones, contact shadow, a scatter of sand, painted into this very scene. It belongs to the floor and never moves
const FOOT = PORT ? [83.64, 212.92, 250.04, 43.75] : [110 + 3 / 3, 200 + 947 / 3, 954 / 3, 137 / 3], FTK = PORT ? 1 / KB : NB.h / 365.5529;
const footS = new PIXI.Sprite(); cam.addChildAt(footS, cam.getChildIndex(floorG)); footS.visible = false;
const puffN = [...Array(6)].map(() => { const s = new PIXI.Sprite(); s.anchor.set(0.5); s.visible = false; s.tint = 0xE9C98F; cam.addChild(s); return s; });
const NIGHTS = [], SHAKES = [], PUFFS = [], STEPS = [], DOORP = [];        // [t0,t1] | [t,amp] | [t,x,y,size] | [t,step,anim] | [t0,t1]
// out of his case he never stands still: he taps a foot, checks a wrist with no watch on it, and turns to glare at the reels when they give him nothing
const IDLE = { tap: [8, 29], wrist: [29, 47], glare: [47, 68] }, CALM = [0, 1, 2, 3, 4, 5, 6, 7], IDLES = []; let idleI = 0;   // [t0, kind], frames of the idle clip at 12 fps
const idleEnd = () => IDLES.length ? IDLES[IDLES.length - 1][0] + (IDLE[IDLES[IDLES.length - 1][1]][1] - IDLE[IDLES[IDLES.length - 1][1]][0]) / 12 : 0;
function idle(t, kind) { t = Math.max(t, idleEnd() + 0.25); if (t > NOWT + 4) return; IDLES.push([t, kind]); if (kind === 'tap') for (let i = 0; i < 5; i++) sfx(t + 0.33 + i * 0.335, 'click', 0.5); if (kind === 'glare') sfx(t + 0.25, 'grunt', 0.45); if (kind === 'wrist') sfx(t + 1.15, 'huff', 0.5); }
// a big win costs him a fortune: he stamps on the spot through the whole count-up, and on the two bigger badges he lunges at the reels
const TANS = [], TSEQ = (() => { const r = (a, z) => Array.from({ length: z - a }, (_, i) => a + i); return [null, [...r(0, 25), ...r(57, 61)], [...r(0, 25), ...r(47, 61)], [...r(0, 25), ...r(47, 57), ...r(33, 61)]]; })();   // BIG: three jumps. HUGE: three and the lunge. MEGA: three, shakes his fist, two more, the lunge. A landing every 0.5-0.7 s
function tantrum(t, tier) {
  if (!TANI) return; const q = TSEQ[tier], f = TANI.fps; TANS.push([t, q]); sfx(t, 'grunt', 0.7); let n = 0;
  q.forEach((v, i) => { if (TANI.lands.includes(v)) { const a = t + i / f; SHAKES.push([a, 0.45 + 0.05 * Math.min(n, 5)]); sfx(a, 'thud', 0.6); puffAt(a, n % 2 ? 1 : -1, 0.55); n++; } if (v === 47) { sfx(t + i / f, 'grunt2', 0.8); SHAKES.push([t + i / f, 0.8]); } });
}
const tanAt = t => { for (const [a, q] of TANS) { const f = Math.floor((t - a) * TANI.fps); if (f >= 0 && f < q.length) return q[f]; } return -1; };
const idleAt = (t, u) => { for (let i = IDLES.length - 1; i >= 0; i--) { const [a, k] = IDLES[i], f = Math.floor((t - a) * 12); if (f >= 0) { const q = IDLE[k]; if (f < q[1] - q[0]) return q[0] + f; break; } } return CALM[Math.floor(u * 8) % 8]; };
const isNight = t => NIGHTS.some(([a, z]) => t >= a && t < z);
const SH = NB.h, SW_ = SH * 384 / 635, WK = NB.wk;                           // shrine on screen; the coffin inside it at WK of its base size
const puffAt = (t, side, sz = 0.7) => PUFFS.push([t, NB.cx + side * SW_ * 0.42, NB.fy - SH * 0.05, sz]);
function shake(t, a) { SHAKES.push([t, a]); puffAt(t, -1, 0.5 * a + 0.2); puffAt(t + 0.03, 1, 0.5 * a + 0.2); }
// one ladder step from t; returns when he is done moving
function takeStep(n, t, k) {
  STEPS.push([t, n, 1]); sfx(t, 'twang', 0.5);
  if (n === 1) { sfx(t, 'grind', 1); sfx(t + 0.75 * k, 'slam', 0.6); bigDust(t + 0.15 * k, S_FULL(k)); shake(t, 0.6); return t + 1.1 * k; }
  if (n === 2) { sfx(t, 'creak', 0.9); sfx(t + 0.2 * k, 'open2', 1); bigDust(t + 0.2 * k, S_FULL(k)); shake(t, 0.5); return t + 0.9 * k; }
  if (n === 3) { SHAKES.push([t + HOPT, 0.8]); puffAt(t + HOPT, -1, 0.8); puffAt(t + HOPT, 1, 0.8); sfx(t + HOPT - 0.02, 'slam', 0.9); const o = burst(t + 0.28 * k, k, false); JOLT.push([o, -8, 5, 8]); return Math.max(o + 0.7 * k, t + 1.1 * k); }
  if (n === 4) { const te = peek(t + 0.05, k, -12); sfx(t, 'grunt2', 0.9); COBRA.push([te, 1e9]); st('fu', te + 0.3 * k, 'scowl'); st('fl', te + 0.32 * k, 'scowl'); JOLT.push([te + 0.3 * k, -6, 5, 10]); bigDust(t + 0.1, S_FULL(k)); return te + 0.8 * k; }
  bigDust(t + OUTT[4] + 0.02, 'short'); sfx(t + 0.1, 'huff', 1); OUTT.forEach((o, i) => { sfx(t + o, i === 4 ? 'slam' : 'thud', i === 4 ? 1 : 0.8 + 0.05 * i); SHAKES.push([t + o, [0.9, 0.5, 0.6, 0.7, 1.3][i]]); }); sfx(t + OUTT[4] + 0.35, 'grunt', 1); return t + OUTT[4] + 0.9;
}
// what he does on a free spin that is not a step: it depends on how far up the ladder he is
let nN = 0;
function nightAct(F, B) {
  const k = F.k, e = F.ev, s0 = e.stepBefore, win = e.win > 0, i = nN++; F.kind = 'fs'; F.level = e.step > s0 ? 'full' : 'none'; F.lag = 0; let end = F.ls;
  const at = t => Math.max(t, G.rigFree);
  if (s0 <= 1) {                                            // shut away: muffled, the stone or the doors jump
    const a = at(win ? (F.pays.length ? F.pays[0].t : F.tStep) : F.ls + 0.05); if (a > F.tStep + 1.2) { /* busy */ } else if (win || i % 2 === 0) { shake(a, win ? 0.9 : 0.45); sfx(a, 'thud', win ? 0.6 : 0.3); if (win) sfx(a + 0.2, 'grunt', 0.3); }
    else if (s0 === 1) { DOORP.push([a, a + 0.9 * k]); sfx(a, 'creak', 0.3); sfx(a + 0.3 * k, 'hiss', 0.4); end = a + 0.9 * k; } else { sfx(a, pickSnd('snore', 3, i), 0.45); shake(a + 0.1, 0.25); }
  } else if (s0 === 2) { if (e.step === s0) end = small(win ? ['hand', 'cobra'][i % 2] : ['snore', 'thump', 'snore', 'hand'][i % 4], at(win && F.pays.length ? F.pays[0].t - 0.1 : F.ls + 0.1), k); }
  else if (s0 === 3) { if (win) { const a = F.pays.length ? F.pays[0].t : F.tStep; JOLT.push([a, -7, 5, 8]); sfx(a, 'grunt', 0.5); COINS_T.push(a); } else sfx(F.ls, pickSnd('snore', 4, i), 0.55); }
  else if (s0 === 4) { if (win) { const a = F.pays.length ? F.pays[0].t : F.tStep; for (let j = 0; j <= Math.min(3, F.tier); j++) { COINS_T.push(a + 0.7 * j * k); } if (e.step === s0) FOLLOW.push([a, a + 0.9 * k]); sfx(a, 'grunt2', 0.5); JOLT.push([a + 0.5 * k, -5, 5, 10]); } }
  else if (win) { const a = F.pays.length ? F.pays[0].t : F.tStep; SHAKES.push([a, 0.35]); sfx(a, 'huff', 0.5); for (let j = 0; j <= Math.min(3, F.tier); j++) COINS_T.push(a + 0.6 * j); if (!F.tier) idle(F.ls, ['wrist', 'tap'][idleI++ % 2]); }
  else if (e.step === s0) idle(i % 3 === 2 ? F.ls - 0.6 * k : F.ls - 0.1, i % 3 === 2 ? ['tap', 'wrist'][idleI++ % 2] : 'glare');
  if (e.step > s0) { let t = Math.max(F.tStep, end); for (let n = s0 + 1; n <= e.step; n++) t = takeStep(n, t, k) + 0.05; end = t; F.tDone = Math.max(F.tDone, t); }
  if (e.step >= 5 && F.tier) tantrum(Math.max(F.tBig, e.step > s0 ? end : 0), F.turbo ? 1 : F.tier);
  G.rigFree = Math.max(G.rigFree, end) + 0.02;
}

// ---- the round's own clock: spin -> slabs shut -> (mystery) -> card -> free spins -> slabs shut -> total -> slabs open ----
let B = null; const BONS = [], SLABS = [];                   // SLABS: [tShut, tOpen]
const SLT = 0.55, AUTOCARD = 3.2;
function beginBonus(R0, evs, t) {
  B = { R0, bon: evs.find(e => e.type === 'bonus'), fs: evs.filter(e => e.type === 'freeSpin'), end: evs.find(e => e.type === 'bonusEnd'), mys: evs.find(e => e.type === 'mystery'), i: 0, st: 'card', t0: t, tGo: 1e9, tEnd: 1e9, tOut: 1e9, go: false };
  B.tMys = B.mys ? t + SLT + 0.15 : 1e9; B.tCard = t + SLT + 0.1 + (B.mys ? MYST : 0); SLABS.push([t, 1e9]); sfx(t, 'grind', 1); sfx(t + SLT - 0.04, 'slam', 1); sfx(B.tCard + 0.22, 'thud', 1);
  if (B.mys) mystSounds(B.tMys);
  B.step = B.bon.step; NIGHTS.push([t + SLT, 1e9]); STEPS.push([t + SLT, B.step, 0]); BONS.push(B); R0.bonus = B.bon;
}
function tickBonus(t) {
  if (!B) return;
  if (B.st === 'card') { if (t < B.tCard + 0.6) { B.go = false; return; } if (B.go || (autoOn() && t > B.tCard + AUTOCARD)) { B.go = false; B.st = 'fs'; B.tGo = t; SLABS[SLABS.length - 1][1] = t + 0.2; sfx(t + 0.2, 'grind', 0.9); B.next = t + 1.0; G.rigFree = Math.max(G.rigFree, t + 0.6); musicTo('bonus'); } return; }
  if (B.st === 'fs') {
    B.go = false; if (t < B.next) return;
    if (B.i < B.fs.length) { const e = B.fs[B.i++], F = scheduleSpin(e, t, { fs: true, x: e.x, price: B.bon.bought ? B.R0.cost / B.R0.bet || costOf(B.R0.key) : 1 }); B.R0.spins.push(F); nightAct(F, B); B.next = Math.max(F.tDone, e.step > e.stepBefore ? G.rigFree : 0) + (F.turbo ? 0.08 : 0.18); return; }
    B.st = 'end'; B.tEnd = t + 0.5; SLABS.push([B.tEnd, 1e9]); sfx(B.tEnd, 'grind', 1); sfx(B.tEnd + SLT - 0.04, 'slam', 1); sfx(B.tEnd + SLT + 0.35, 'thud', 1);
    const r = t2 => t2; B.tCount = B.tEnd + SLT + 0.5; B.cntDur = B.end.pay >= 10 ? Math.min(3.2, 1 + B.end.pay / 10 / 120) : 0.3; if (B.end.pay > 0) { sfx(B.tCount, 'rollup', 0.8, B.cntDur); const x = B.end.pay / 10, TB = tiersOf(B.bon.bought ? costOf(B.R0.key) : 1); sfx(B.tCount + B.cntDur, x >= TB[2] ? 'win_mega' : x >= TB[1] ? 'win_huge' : x >= TB[0] ? 'win_big' : 'thud', 0.9); } return;
  }
  if (B.st === 'end') {
    if (t < B.tCount + B.cntDur + 0.3) { B.go = false; return; }
    if (B.go || (autoOn() && t > B.tCount + B.cntDur + AUTOCARD)) {
      const u = Math.max(t, G.rigFree), step = B.fs.length ? B.fs[B.fs.length - 1].step : B.step; B.st = 'out'; B.tOut = t; SLABS[SLABS.length - 1][1] = t + 0.25; sfx(t + 0.25, 'grind', 0.9);
      NIGHTS[NIGHTS.length - 1][1] = t + 0.22; resetRig(u, step); B.R0.tEnd = Math.max(u, t + 0.9); G.busy = B.R0.tEnd; G.bal += B.R0.pay; G.rigFree = B.R0.tEnd + 0.1; musicTo('base'); B = null;
    }
  }
}
function resetRig(t, step) {                                // behind the shut slabs: lid shut, mask down, asleep
  if (step >= 3) { kv(LID, t, 180); kv(LID, t + 0.01, 0); }
  if (step >= 4) { for (const c of COBRA) if (c[1] > 1e8) c[1] = t; hideReset(t); kv(GRAB, t + 0.01, 0); }
}
function skipCard() { if (B) B.go = true; }

// the camera goes to him while he climbs out (the one time in the bonus), and back before the win is counted
function pushIn(t) { const q = ladderAt(t); if (!q || !q[2] || q[1] < 5) return 0; const u = t - q[0], top = PORT ? 0.12 : 0.38; return top * (u < 0.7 ? E.io(clamp(u / 0.7)) : u < 3.35 ? 1 + 0.05 * OUTT.reduce((a, o, i) => a + ring(t, q[0] + o, i === 4 ? 1.5 : 0.7, 4, 7), 0) : 1 - E.io(clamp((u - 3.35) / 0.55))); }
// ---- render: which scene, the shells, the coffin's place, the stepping-out clip ----
const ladderAt = t => { let a = null; for (const q of STEPS) if (t >= q[0]) a = q; return a; };
function renderNight(t) {
  const N = isNight(t); bgN.visible = N; bgS.visible = !N; for (const f of fireS) f.visible = !N; sbS.visible = !N; shellC.visible = N;
  root.visible = true; outS.visible = false; world.visible = true; outM.visible = false;
  for (const p of puffN) p.visible = false; floorG.visible = footS.visible = false;
  if (!N) { world.scale.set(RF); world.position.set(CF.cx - 1042.5 * RF, CF.fy - 665 * RF); DPOS = [CF.cx, CF.fy]; return; }
  DPOS = [NB.cx, NB.fy + (ladderAt(t)[1] >= 3 ? GD : 0) + (ladderAt(t)[1] >= 5 ? -GD + SH * (PORT ? 0.08 : 0.05) : 0)];      // once he is out, the dust lies at his feet, in front of the case
  const [ts, n, an] = ladderAt(t), u = an ? t - ts : 99, shk = SHAKES.reduce((s, [a, m]) => s + (t >= a && t - a < 0.6 ? m * Math.exp(-(t - a) * 9) * Math.sin((t - a) * 70) : 0), 0), hop = SHAKES.reduce((s, [a, m]) => s + (t >= a && t - a < 0.2 ? m * Math.sin((t - a) / 0.2 * Math.PI) : 0), 0);
  // 1 the sarcophagus: rattles shut, then its whole stone front grinds off to the right behind the arch
  sarS.visible = n === 0 || (n === 1 && u < 0.95); { const v = n === 1 ? E.in(clamp((u - 0.12) / 0.75)) : 0, hs = SH * 1.02; sarS.scale.set(hs / U.sarc.height); sarS.position.set(NB.cx + shk * SH * 0.012 + v * (NB.clip[1] - NB.cx + SW_ * 0.6), NB.fy + 2 - hop * SH * 0.012); sarS.rotation = 0.006 * shk + (n === 1 ? 0.012 * Math.sin(u * 60) * (1 - v) + 0.03 * v : 0); }
  // 2 the shrine behind it: shut, crack, half, open (four drawn frames)
  let fr = n === 0 ? 0 : n === 1 ? 0 : n === 2 ? (u < 0.16 ? 1 : u < 0.28 ? 2 : 3) : 3; if (n === 1 && DOORP.some(([a, z]) => t >= a && t < z)) fr = 1;
  shrS.forEach((s, i) => { s.visible = i === fr && n >= 1 || (n === 0 && i === 0 && false); s.scale.set(SH / s.texture.height); const q = n === 2 && u < 0.6 ? 1 + 0.03 * Math.sin(u * 22) * Math.exp(-u * 6) : 1; s.scale.x *= q; s.position.set(NB.cx + (n === 1 ? shk * SH * 0.01 : 0), NB.fy - (n === 1 ? hop * SH * 0.008 : 0)); s.tint = n >= 3 ? 0xB4A48C : 0xFFFFFF; });
  // 3 the coffin: standing in the shrine, then forward onto the floor at its full size as the lid bursts
  world.visible = n >= 2 && (n > 2 || fr === 3 || fr === 2);
  const f = n < 3 ? 0 : n === 3 ? E.back(clamp(u / 0.34)) : 1, k = RF * lerp(WK, NB.fk || 1, f), hopY = n === 3 && u < HOPT ? Math.sin(Math.PI * u / HOPT) * 30 * CF.s : 0, fy = NB.fy - lerp(SH * 0.137, -6 * CF.s - GD, f) - hopY, cx = NB.cx + lerp(0, NB.dx || 0, f);
  world.scale.set(k); world.position.set(cx - 1042.5 * k + (n >= 5 ? shk * 2 : 0), fy - 665 * k + (n >= 5 ? shk * 2 : 0)); const deep = n >= 3;
  if (deep) { const on = clamp(u / HOPT), ld = n === 3 ? clamp((u - HOPT + 0.03) / 0.2) : 1;
    floorG.visible = true; floorG.position.set(cx - 34 * CF.s, NB.fy + 6 * CF.s + GD - 2 * CF.s); floorG.scale.set(CF.s * lerp(0.6, 1, on) * (1 - hopY / (90 * CF.s))); floorG.alpha = on;
footS.visible = ld > 0 && !!U.foot; if (footS.visible) { const z = PORT ? [(FOOT[0] - OB[0]) / KB, (FOOT[1] - OB[1]) / KB] : [NB.cx + (FOOT[0] - 306.7212) * FTK, NB.fy + (FOOT[1] - 532.1923) * FTK]; footS.texture = U.foot; footS.position.set(z[0], z[1]); footS.width = FOOT[2] * FTK; footS.height = FOOT[3] * FTK; footS.alpha = ld; }
    floorG.alpha = on * (1 - ld); }
  // 5 he steps out: the clip, in the coffin's own space, then the fuming loop
  outS.visible = n >= 5 && !!OUTI;
  if (outS.visible) {
    // he starts exactly where he stood in the case and gets bigger with each of the five stomps, his feet coming forward onto the floor
    const I = OUTI, N1 = I.n / I.fps, v = clamp((u - OUTL[0]) / (OUTL[1] - OUTL[0])), gr = OUTT.reduce((s, o, i) => s + 0.2 * E.io(clamp((u - (i ? lerp(OUTT[i - 1], o, 0.3) : OUTL[0] - 0.1)) / (o - (i ? lerp(OUTT[i - 1], o, 0.3) : OUTL[0] - 0.1)))), 0), g = 1 + (PORT ? -0.12 : 0.15) * gr, H = D.him[0];
    const put = (q, tex) => { const A = q.a, sc = H * g * lerp(1, q.z, gr), FX = D.him[1] + lerp(A[0], 649, gr) * H, FY = D.him[2] + lerp(A[1], 1650, gr) * H + ((PORT ? 50 : 34) - GD / RF) * gr; outS.texture = tex; outS.scale.set(sc * q.w / tex.width); outS.position.set(FX + (q.x - A[0]) * sc, FY + (q.y - A[1]) * sc); };
    const tf = u > N1 ? tanAt(t) : -1; himC.visible = false;
    if (tf >= 0) put(TANI, U[TANF[tf]]); else put(I, U[OUTF[u < N1 ? Math.floor(u * I.fps) : I.n + idleAt(t, u - N1) % (OUTF.length - I.n)]]);
    const inside = u < OUTIN; outS.mask = inside ? outM : null; outM.visible = inside;      // behind the rim only while he still stands inside holding the mask; from the moment his arms drop he is wholly in FRONT of the case (Dave, 14 Dec: 'he walks through the door')
  }
  // the oil lamp burns (drawn flame frames)
  lampS.texture = U['lamp' + Math.floor(t * 12) % 12]; lampS.scale.set(NB.lamp[2] / U.lamp0.height); lampS.position.set(NB.lamp[0], NB.lamp[1]);
  let pi = 0, lw = -9;                   // the wisp when the lid taps: on the floor at the foot of whatever he stands in, never across the coffin (Dave, 14 Dec)
  for (const [a, , , sz] of DUSTS) { if (Math.abs(a - lw) < 0.15) continue; lw = a; const v = (t - a) / 0.9; if (v >= 0 && v < 1 && pi < puffN.length) haze(puffN[pi++], v, NB.cx, NB.fy + SH * 0.05 + (n >= 3 ? GD : 0), SW_ * 1.5 * sz, 7); }
  for (const [a, x, y, sz] of PUFFS) { const v = (t - a) / 0.75; if (v < 0 || v >= 1 || pi >= puffN.length) continue; haze(puffN[pi++], v, x, y + SH * 0.05, SW_ * 0.95 * sz, 7); }
}

// ---- the slabs, the cards on them ----
const slabC = new PIXI.Container(); app.stage.addChildAt(slabC, app.stage.getChildIndex(barC)); app.stage.addChildAt(fsC, app.stage.getChildIndex(slabC));
const slabH = [-1, 1].map(sd => { const c = new PIXI.Container(), w = LW / 2 + 12, tl = new PIXI.TilingSprite({ texture: U.wall, width: w, height: LH + 20 }), ts = (PORT ? 425 : SMALL ? 170 : 520) / U.wall.width; tl.tileScale.set(ts); tl.position.set(sd < 0 ? -w : 0, -10); if (sd > 0) tl.tilePosition.set(37, 61 * ts); tl.tint = 0xD9C4A4; c.addChild(tl);
  const e = new PIXI.Graphics(), W_ = LH / 130; e.rect(sd < 0 ? -W_ * 2.6 : 0, -10, W_ * 2.6, LH + 20).fill(0xA9794A); e.rect(sd < 0 ? -W_ * 0.7 : 0, -10, W_ * 0.7, LH + 20).fill(0x2A180E); e.rect(sd < 0 ? -W_ * 2.9 : W_ * 2.5, -10, W_ * 0.4, LH + 20).fill(0x2A180E); c.addChild(e); slabC.addChild(c); c.sd = sd; return c; });
function slabAt(t) { let v = 0; for (const [a, z] of SLABS) if (t >= a) v = t < z ? E.in(clamp((t - a) / SLT)) : 1 - E.io(clamp((t - z) / 0.6)); return v; }
function renderSlabs(t) {
  const v = slabAt(t); slabC.visible = v > 0.001; if (!slabC.visible) return; let hit = 0; for (const [a] of SLABS) if (t >= a + SLT && t < a + SLT + 0.4) hit = Math.exp(-(t - a - SLT) * 10) * Math.sin((t - a - SLT) * 80) * LH / 150;
  for (const c of slabH) c.position.set(LW / 2 + c.sd * (1 - v) * (LW / 2 + 14), hit + (v < 1 ? Math.sin(t * 90) * LH / 700 : 0));
}
const CW_ = PORT ? 405 : SMALL ? 268 : 760, CH_ = PORT ? 372 : SMALL ? 118 : 436, CX = LW / 2, CY = PORT ? 330 : SMALL ? 60 : 296, u_ = CH_ / 436, pxs = PORT ? 1.02 : SMALL ? 0.42 : 1;
const cardC = new PIXI.Container(); app.stage.addChild(cardC); cardC.visible = false;
{ const p = nine(U.plaque, CW_, CH_, 150 * U.plaque.width / 781, PORT ? 61 : SMALL ? 30 : 104); p.position.set(-CW_ / 2, -CH_ / 2); cardC.addChild(p); }
const cT = lab(62 * (PORT ? 0.74 : SMALL ? 0.38 : 1), GOLD, cardC, 0, -CH_ * (SMALL ? 0.315 : 0.265), 1), cS = lab(44 * (PORT ? 0.78 : pxs), RED, cardC, 0, CH_ * (SMALL ? 0.24 : 0.2)), cN = lab(23 * (PORT ? 0.74 : SMALL ? 0.46 : 1), 0x6E3416, cardC, 0, CH_ * (PORT ? 0.3 : SMALL ? 0.365 : 0.315));
const cMed = [...Array(5)].map((_, i) => { const m = new PIXI.Sprite(U['lad_on' + (i + 1)]), d = PORT ? 58 : SMALL ? 34 : 98; m.anchor.set(0.5); m.k = d / m.texture.width; m.position.set((i - 2) * d * 1.12, -CH_ * 0.06); cardC.addChild(m); m.x_ = lab(d * 0.27, DARK, cardC, (i - 2) * d * 1.12, -CH_ * 0.06 + d * 0.66); return m; });
const cTot = lab(SMALL ? 32 : PORT ? 69 : 84, GOLD, cardC, 0, CH_ * (SMALL ? 0.235 : PORT ? 0.18 : 0.215), 1);
const goC = lab(PORT ? 24 : SMALL ? 10 : 30, CREAM, app.stage, CX, CY + CH_ / 2 + (PORT ? 30 : SMALL ? 8 : 26), 1); goC.visible = false;
const tapC = new PIXI.Graphics().rect(0, 0, LW, LH).fill({ color: 0, alpha: 0.001 }); tapC.eventMode = 'static'; tapC.cursor = 'pointer'; tapC.visible = false; tapC.on('pointerdown', skipCard); app.stage.addChild(tapC);
function drop(t, t0) { const u = t - t0; return u < 0 ? null : { y: -(1 - E.in(clamp(u / 0.22))) * LH * 0.9, r: ring(t, t0 + 0.22, 0.03, 3, 6), s: 1 + ring(t, t0 + 0.22, 0.04, 4, 8) }; }
function renderCards(t) {
  cardC.visible = goC.visible = tapC.visible = false; let Q = null; for (const q of BONS) if (t >= q.t0 && t < q.tOut + 0.5) Q = q; renderMyst(t, Q); if (!Q) return;
  const first = t < Q.tGo + 0.4, t0 = first ? Q.tCard : Q.tEnd + SLT + 0.12, out = first ? Q.tGo : Q.tOut; if (!first && t < Q.tEnd) return;
  const d = drop(t, t0); if (!d) return; const lv = E.in(clamp((t - out) / 0.28)); if (lv >= 1) return;
  cardC.visible = true; cardC.position.set(CX, CY + d.y - lv * LH); cardC.rotation = d.r; cardC.scale.set(d.s);
  const L = Q.bon.ladder, bought = (Q.mys ? Q.mys.picked : Q.bon.bought || '').replace(/_LV$/, ''), step = first ? Q.bon.step : (Q.fs.length ? Q.fs[Q.fs.length - 1].step : Q.bon.step);
  cMed.forEach((m, i) => { const on = i < step, pop = E.back(clamp((t - t0 - 0.3 - i * 0.08) / 0.2)); m.texture = U[(on || first ? 'lad_on' : 'lad_off') + (i + 1)]; const sm = SMALL && !first; m.x_.visible = !sm; m.scale.set(m.k * pop * (sm ? 0.8 : SMALL ? 0.86 : first && on ? 1.12 : 1)); say(m.x_, 'x' + L[i + 1]); m.x_.scale.set(pop); m.x_.style.fill = on ? RED : DARK; m.y = -CH_ * (first ? (SMALL ? 0.11 : 0.06) : sm ? 0.05 : 0.1); m.x_.y = m.y + m.k * m.texture.width * 0.66; });
  if (first) {
    say(cT, Q.bon.super ? 'SUPER BONUS' : bought && bought !== 'SUPER_BONUS' ? bought : 'WAKE THE KING', CW_ * 0.74); cT.style.fill = GOLD; cS.visible = cN.visible = true; cTot.visible = false;
    say(cS, `${Q.bon.spins} FREE SPINS${step ? '  AT x' + L[step] : ''}`, CW_ * 0.74); say(cN, step ? `${step === 1 ? 'THE FIRST LID IS' : 'THE FIRST TWO ARE'} ALREADY OPEN. EVERY SEAL OPENS THE NEXT: +${Q.bon.add} SPINS` : `EVERY SEAL OPENS THE NEXT LID: BIGGER MULTIPLIER, +${Q.bon.add} SPINS`, CW_ * 0.76);
  } else {
    cS.visible = cN.visible = false; cTot.visible = true; const v = E.out(clamp((t - Q.tCount) / Q.cntDur)), w0 = Q.R0.spins[0] && !Q.R0.spins[0].fs ? Q.R0.spins[0].win || 0 : 0, amt = w0 + (Q.R0.pay - w0) * v;      // the whole round's total, the same figure the plate shows
    say(cT, step >= 5 ? "NOW HE'S UP!" : Q.end.pay ? 'BONUS WIN' : 'BACK TO SLEEP', CW_ * 0.74); say(cTot, money(amt), CW_ * 0.78); cTot.scale.set(1 + (v < 1 ? 0.03 * Math.sin(t * 22) : ring(t, Q.tCount + Q.cntDur, 0.1, 3, 5)));
  }
  const ready = first ? t > t0 + 0.6 : t > Q.tCount + Q.cntDur + 0.3; if (ready && lv === 0) { goC.visible = true; goC.text = first ? 'PRESS TO START' : 'PRESS TO CONTINUE'; goC.scale.set(1 + 0.03 * Math.sin(t * 5)); tapC.visible = true; }
}

// ---- Mystery: three shut coffins on the slab; the rattle jumps from one to the next, slows, and the chosen one bursts open ----
const MYST = 4.6, MK = ['KNOCK', 'BANG', 'THUMP'], mysC = new PIXI.Container(); app.stage.addChild(mysC); mysC.visible = false;
const MH = [0, 0.14, 0.28, 0.43, 0.6, 0.8, 1.04, 1.34, 1.7];            // when the rattle jumps; the last one lands on the pick
const mT = lab(PORT ? 36 : SMALL ? 18 : 56, GOLD, mysC, CX, PORT ? 120 : SMALL ? 14 : 70, 1);
const mCof = MK.map((n, i) => { const w = PORT ? 132 : SMALL ? 84 : 270, c = new PIXI.Container(); c.position.set(CX + (i - 1) * w * 1.03, PORT ? 360 : SMALL ? 82 : 330); const b = new PIXI.Sprite(symT('c1_sealed')), m = new PIXI.Sprite(U['m_' + n]); b.anchor.set(0.5); m.anchor.set(0.5); m.visible = false; c.addChild(b, m); mysC.addChild(c); c.w = w; c.b = b; c.m = m; c.l = lab(w * 0.2, CREAM, c, 0, w * 0.64, 1); c.l.text = n; return c; });
function mystSounds(t0) { MH.forEach((h, i) => sfx(t0 + 0.5 + h, i === MH.length - 1 ? 'thud' : 'click', 1)); sfx(t0 + 2.75, 'creak', 1); sfx(t0 + 2.8, 'open1', 1); sfx(t0 + 2.85, 'bonus_hit', 0.8); }
function renderMyst(t, Q) {
  mysC.visible = !!(Q && Q.mys && t >= Q.tMys && t < Q.tCard + 0.25); if (!mysC.visible) return; const u = t - Q.tMys, pk = MK.indexOf(Q.mys.picked.replace(/_LV$/, '')), o = u - 2.75; mysC.alpha = 1;
  say(mT, o > 0 ? MK[pk] + '!' : 'WHO IS IT?', LW * 0.9); mT.scale.set(o > 0 ? E.back(clamp(o / 0.25)) : 1);
  let h = -1; MH.forEach((q, i) => { if (u - 0.5 >= q) h = i; }); const cur = h < 0 ? -1 : ((pk - (MH.length - 1 - h)) % 3 + 3) % 3;
  mCof.forEach((c, i) => { const inn = E.back(clamp((u - i * 0.1) / 0.3)), me = i === cur, age = h < 0 ? 0 : u - 0.5 - MH[h], win = i === pk && o > 0; c.scale.set(inn * (win ? 1 + 0.14 * E.back(clamp(o / 0.3)) : me ? 1.07 : 1)); c.rotation = me && o < 0 ? 0.08 * Math.sin(age * 40) * Math.exp(-age * (h === MH.length - 1 ? 1.2 : 6)) : 0;
    c.b.texture = symT(win ? (o < 0.14 ? 'c1_opening' : 'c1_open') : 'c1_sealed'); const k = c.w * 0.98 / Math.max(c.b.texture.width, c.b.texture.height); c.b.scale.set(k); c.b.tint = win || (o < 0 && (me || h < 0)) ? 0xFFFFFF : o > 0 ? 0x7A6A58 : 0xC8B8A0; c.l.alpha = o > 0 && !win ? 0.45 : 1;
    c.m.visible = win && o > 0.14; if (c.m.visible) { const v = E.back(clamp((o - 0.14) / 0.35)); c.m.scale.set(c.w * 0.86 / Math.max(c.m.texture.width, c.m.texture.height) * Math.max(0.01, v)); c.m.y = -c.w * 0.04 * v; c.b.visible = v < 0.55; } else c.b.visible = true; const gone = clamp((t - Q.tCard + 0.05) / 0.2); if (gone > 0) c.scale.set(Math.max(0.001, c.scale.x * (1 - E.in(gone)))); });
  if (t > Q.tCard - 0.05) mT.scale.set(Math.max(0.001, 1 - clamp((t - Q.tCard + 0.05) / 0.15)));
}
// =====================================================================================================================================
// Stage 5: the mode menu (nine stone cards, each with its own GENTLE switch), the confirm step, and the first-visit splash.
// =====================================================================================================================================
const MODES = [
  { k: 'BASE', n: 'BASE', c: 1, d: 'THE GAME AS IT COMES', top: 3265 }, { k: 'ANTE', n: 'ANTE', c: 3, d: 'MORE COFFINS, MORE BONUSES', top: 3764 },
  { k: 'SUPER_ANTE', n: 'SUPER ANTE', c: 6, d: 'EVERY COFFIN OPENS TWICE OR MORE', top: 3146 }, { k: 'EPIC_ANTE', n: 'EPIC ANTE', c: 20, d: 'DEEPER COFFINS ON EVERY SPIN', top: 3647 },
  { k: 'KNOCK', n: 'KNOCK', c: 75, buy: 1, d: '10 FREE SPINS, EVERY LID SHUT', g: '8 FREE SPINS, EVERY LID SHUT', top: 1947 }, { k: 'BANG', n: 'BANG', c: 150, buy: 1, d: '14 FREE SPINS, STONE LID OFF', g: '8 FREE SPINS, STONE LID OFF', top: 2837 },
  { k: 'THUMP', n: 'THUMP', c: 400, buy: 1, d: '12 FREE SPINS, SHRINE OPEN', top: 3149 }, { k: 'MYSTERY', n: 'MYSTERY', c: 300, buy: 1, d: 'KNOCK 17%, BANG 18%, THUMP 65%', g: 'KNOCK 10%, BANG 27%, THUMP 63%', top: 3159 },
  { k: 'SUPER_BONUS', n: 'SUPER BONUS', c: 1000, buy: 1, d: '10 SPINS, EVERY COFFIN OPENS TWICE OR MORE', top: 3422, cg: 500 }];
const mOf = k => MODES.find(m => m.k === k.replace(/_LV$/, '')), costOf = k => { const m = mOf(k); return k.endsWith('_LV') && m.cg ? m.cg : m.c; }, topOf = k => k.endsWith('_LV') ? mOf(k).top : 30000;
const nameOf = k => mOf(k).n + (k.endsWith('_LV') ? ' GENTLE' : ''), num = v => v.toLocaleString('en-US');
const M = { open: -9, close: -8, conf: null, ct: -9, cz: -8, page: 0, gentle: {}, sw: {}, hit: {}, poor: -9 };
for (const m of MODES) M.gentle[m.k] = false;

const menuC = new PIXI.Container(); app.stage.addChild(menuC); menuC.visible = false;
{ const tl = new PIXI.TilingSprite({ texture: U.wall, width: LW, height: LH + 20 }); tl.tileScale.set((PORT ? 425 : SMALL ? 170 : 520) / U.wall.width); tl.y = -10; tl.tint = 0xB79C78; tl.eventMode = 'static'; menuC.addChild(tl); }
const tap = (c, f) => { c.eventMode = 'static'; c.cursor = 'pointer'; c.on('pointerdown', () => { c.down = true; f(); }); c.on('pointerup', () => c.down = false); c.on('pointerupoutside', () => c.down = false); return c; };
const mTitle = lab(PORT ? 25 : SMALL ? 16 : 46, GOLD, menuC, PORT ? 212 : LW / 2, PORT ? 32 : SMALL ? 14 : 38, 1), mSub = lab(PORT ? 13 : SMALL ? 8.5 : 19, CREAM, menuC, PORT ? 212 : LW / 2, PORT ? 58 : SMALL ? 28 : 72, 1);
mTitle.text = 'HOW DO YOU WAKE HIM?'; say(mSub, PORT ? 'ANTES STAY ON. BUYS PLAY ONE ROUND.' : 'ANTES STAY ON UNTIL YOU CHANGE THEM. BUYS PLAY ONE ROUND, THEN YOU ARE BACK WHERE YOU WERE.', LW * (SMALL ? 0.76 : 0.9));
const icon = (n, x, y, d, p, f) => { const s = new PIXI.Sprite(U[n]); s.anchor.set(0.5); s.k = d / U[n].width; s.scale.set(s.k); s.position.set(x, y); p.addChild(s); tap(s, f); return s; };
const mX = icon('x', PORT ? 397 : SMALL ? 384 : 1234, PORT ? 30 : SMALL ? 17 : 44, PORT ? 40 : SMALL ? 25 : 60, menuC, () => pressQ.push('menuX'));
const cards = [], CS = PORT ? { w: 132, h: 232, g: 5, cap: 26 } : SMALL ? { w: 74, h: 180, g: 3, cap: 13 } : { w: 224, h: 296, g: 12, cap: 40 };
MODES.forEach((m, i) => {
  const c = new PIXI.Container(), { w, h, g } = CS; let x, y, vis = [0, 1];
  if (PORT) { x = LW / 2 + (i % 3 - 1) * (w + g); y = 190 + Math.floor(i / 3) * (h + g + 3); }
  else if (SMALL) { const b = i >= 4, n = b ? 5 : 4, j = b ? i - 4 : i; x = LW / 2 + (j - (n - 1) / 2) * (w + g); y = 130; vis = [b ? 1 : 0]; }
  else { const b = i >= 4, n = b ? 5 : 4, j = b ? i - 4 : i; x = LW / 2 + (j - (n - 1) / 2) * (w + g); y = b ? 555 : 246; }
  c.position.set(x, y); c.m = m; c.vis = vis; c.i = i; menuC.addChild(c);
  const body = new PIXI.Container(); c.addChild(body); c.body = body; c.bg = [0, 1].map(q => { const p = nine(U[q ? 'card_sel' : 'card'], w, h, 70, CS.cap); p.position.set(-w / 2, -h / 2); body.addChild(p); return p; });
  const iw = w * (PORT ? 0.71 : 0.76), L = (px, f, yy, mx) => { const t = lab(px, f, body, 0, yy * h); t.mw = mx || iw; return t; };
  const P = PORT ? { n: 17, d: 9.6, c: 15, t: 11, ny: -0.385, py: -0.19, ph: 0.25, dy: 0.015, cy: 0.17, ty: 0.255, sy: 0.365 } : SMALL ? { n: 11, d: 7, c: 10.5, t: 8, ny: -0.395, py: -0.2, ph: 0.25, dy: 0.02, cy: 0.18, ty: 0.26, sy: 0.375 } : { n: 26, d: 15.5, c: 25, t: 17, ny: -0.355, py: -0.155, ph: 0.29, dy: 0.068, cy: 0.18, ty: 0.262, sy: 0.365 };
  c.n = L(P.n, RED, P.ny); say(c.n, m.n, iw); c.p = new PIXI.Sprite(U['m_' + m.k]); c.p.anchor.set(0.5); c.p.k = Math.min(iw * 0.94 / c.p.texture.width, h * P.ph / c.p.texture.height); c.p.y = P.py * h; body.addChild(c.p);
  c.d = L(P.d, DARK, P.dy); c.d.style.align = 'center'; c.d.style.wordWrap = true; c.d.style.wordWrapWidth = iw * 1.02; c.d.style.lineHeight = P.d * 1.12; c.d.text = m.d;
  c.c = L(P.c, RED, P.cy); c.t = L(P.t, DARK, P.ty);
  const swC = new PIXI.Container(); swC.y = P.sy * h; c.addChild(swC); c.s = new PIXI.Sprite(U.sw_off); c.s.anchor.set(0.5); const sh = PORT ? 20 : SMALL ? 13 : 27; c.s.scale.set(sh / U.sw_off.height); const gl = lab(PORT ? 11 : SMALL ? 7.5 : 16, DARK, swC, 0, 0, 0, 1); gl.text = 'GENTLE'; const tw = gl.width + sh * 0.25 + c.s.width; gl.x = -tw / 2 + gl.width; c.s.x = tw / 2 - c.s.width / 2; swC.addChild(c.s);
  swC.hitArea = new PIXI.Rectangle(-w / 2, -sh * 0.75, w, sh * 1.6); tap(swC, () => pressQ.push('gentle:' + m.k)); c.sw = swC;
  body.hitArea = new PIXI.Rectangle(-w / 2, -h / 2, w, h * (0.5 + P.sy) - sh * 0.8); tap(body, () => pressQ.push('card:' + m.k)); cards.push(c);
});
const mL = SMALL ? icon('left', 14, 130, 24, menuC, () => pressQ.push('page')) : null, mR = SMALL ? icon('right', 386, 130, 24, menuC, () => pressQ.push('page')) : null;

// the confirm step: nothing is charged and nothing starts before YES
const confC = new PIXI.Container(); app.stage.addChild(confC); confC.visible = false;
{ const s = new PIXI.Graphics().rect(0, 0, LW, LH).fill({ color: 0x1A0E06, alpha: 0.66 }); s.eventMode = 'static'; confC.addChild(s); }
const CF_ = PORT ? { w: 408, h: 430, cap: 64 } : SMALL ? { w: 330, h: 196, cap: 36 } : { w: 760, h: 452, cap: 98 }, conf = new PIXI.Container(); conf.position.set(LW / 2, PORT ? 400 : SMALL ? 112 : 350); confC.addChild(conf);
{ const p = nine(U.plaque, CF_.w, CF_.h, 150 * U.plaque.width / 781, CF_.cap); p.position.set(-CF_.w / 2, -CF_.h / 2); conf.addChild(p); }
const cfP = new PIXI.Sprite(U.m_KNOCK); cfP.anchor.set(0.5); conf.addChild(cfP);
const cfB = PORT ? { px: 0, py: -78, ph: 120, x: 0, y: [-168, 16, 48, 76, 101], s: [32, 27, 16, 14, 14], mw: 300, by: 158, bw: 150, bh: 66 } : SMALL ? { px: -88, py: -18, ph: 84, x: 50, y: [-62, -33, -9, 9, 25], s: [20, 17, 11, 9.5, 9.5], mw: 190, by: 60, bw: 98, bh: 40 } : { px: -205, py: -38, ph: 220, x: 128, y: [-142, -72, -18, 22, 56], s: [46, 42, 25, 21, 20], mw: 384, by: 142, bw: 210, bh: 88 };
cfP.position.set(cfB.px, cfB.py); const cfT = cfB.s.map((px, i) => lab(px, [RED, DARK, RED, DARK, DARK][i], conf, cfB.x, cfB.y[i]));
const button = (txt, n, x, act) => { const c = new PIXI.Container(), up = new PIXI.Sprite(U[n]), dn = new PIXI.Sprite(U.btn_down); for (const s of [up, dn]) { s.anchor.set(0.5); s.width = cfB.bw; s.height = cfB.bh; c.addChild(s); } dn.visible = false; const t = lab(cfB.bh * 0.4, n === 'btn' ? GOLD : DARK, c, 0, 0, n === 'btn' ? 1 : 0); t.text = txt; c.position.set(x, cfB.by); conf.addChild(c); c.up = up; c.dn = dn; tap(c, () => pressQ.push(act)); return c; };
const bNo = button('BACK', 'btn_cream', -cfB.bw * 0.62, 'no'), bYes = button('CONFIRM', 'btn', cfB.bw * 0.62, 'yes');

const keyOf = k => k + (M.gentle[k] ? '_LV' : ''), menuUp = () => M.open > M.close, menuShown = t => menuUp() || t < M.close + 0.3;
function menuPress(n, t) {                                   // true when the menu used the press
  if (n === 'menu') { if (t >= G.busy && !menuUp()) { M.open = t; M.page = mOf(G.key).buy ? 1 : 0; for (const m of MODES) M.gentle[m.k] = G.key.endsWith('_LV'); sfx(t, 'grind', 0.5); sfx(t + 0.25, 'thud', 0.5); } return true; }
  if (!menuUp()) return false;
  if (M.conf) {
    if (n === 'no') { M.cz = t; M.conf = null; sfx(t, 'click'); }
    if (n === 'yes' && mOf(M.conf).buy && JUR.disabledBuyFeature) { M.cz = t; M.conf = null; notice('NOT AVAILABLE HERE', '', 1.8); return true; }
    if (n === 'yes') { const k = M.conf, m = mOf(k), tot = bet() * costOf(k); if (m.buy && G.bal < tot - 1e-9) { M.poor = t; sfx(t, 'grunt', 0.8); return true; } sfx(t, 'slam', 0.6); M.cz = t; M.conf = null; M.close = t + 0.05; if (m.buy) buyMode(k); else setMode(k); }
    return true;
  }
  if (n === 'menuX') { M.close = t; sfx(t, 'grind', 0.4); }
  if (n === 'page') { M.page = 1 - M.page; sfx(t, 'click'); }
  if (n.startsWith('gentle:')) { const k = n.slice(7); M.gentle[k] = !M.gentle[k]; M.sw[k] = t; sfx(t, 'click', 1); }
  if (n.startsWith('card:')) { const k = keyOf(n.slice(5)); M.hit[n.slice(5)] = t; sfx(t, 'thud', 0.5); if (costOf(k) > 2) { M.conf = k; M.ct = t + 0.12; loadBooks(k).catch(() => {}); sfx(t + 0.3, 'thud', 0.8); } else { setMode(k); M.close = t + 0.25; } }
  return true;
}
function renderMenu(t) {
  const up = menuUp(), u = up ? t - M.open : 1, o = up ? 0 : clamp((t - M.close) / 0.3); menuC.visible = menuShown(t) && M.open > 0; confC.visible = false; if (!menuC.visible) return;
  const drop_ = up ? (u < 0.28 ? -(1 - E.in(clamp(u / 0.28))) * LH : 6 * Math.exp(-(u - 0.28) * 10) * Math.sin((u - 0.28) * 50)) : -E.in(o) * LH * 1.05; menuC.y = drop_;
  cards.forEach(c => {
    c.visible = c.vis.includes(M.page) || !SMALL; const k = c.m.k, g = M.gentle[k], key = keyOf(k), sel = G.key.replace(/_LV$/, '') === k, pop = up ? E.back(clamp((u - 0.2 - 0.035 * c.i) / 0.28)) : 1, hit = M.hit[k] !== undefined ? t - M.hit[k] : 9, s = pop * (hit < 0.2 ? 1 - 0.06 * Math.sin(hit / 0.2 * Math.PI) : 1);
    c.scale.set(Math.max(0.01, s)); c.rotation = M.sw[k] !== undefined ? ring(t, M.sw[k], 0.03, 3, 6) : 0; c.bg[0].visible = !sel; c.bg[1].visible = sel; c.p.scale.set(c.p.k * (1 + 0.025 * Math.sin(t * 2.2 + c.i * 1.3))); c.p.rotation = 0.03 * Math.sin(t * 1.6 + c.i * 2.1);
    say(c.c, `${num(costOf(key))}x BET`, CS.w * (PORT ? 0.71 : 0.76)); say(c.t, `TOP WIN ${num(topOf(key))}x`, CS.w * (PORT ? 0.71 : 0.76)); c.s.texture = g ? U.sw_on : U.sw_off; const dd = g && c.m.g || c.m.d; if (c.d.text !== dd) c.d.text = dd; });
  for (const s of [mX, mL, mR]) if (s) s.scale.set(s.k * (s.down ? 0.88 : 1));
  const cz = t - M.cz, showing = M.conf || (cz < 0.2 && M.cz > 0 && M.last); if (M.conf) M.last = M.conf; if (!showing || (M.conf && t < M.ct)) return;
  const k = M.last, m = mOf(k), v = M.conf ? clamp((t - M.ct) / 0.2) : 1 - clamp(cz / 0.2); confC.visible = true; confC.alpha = Math.min(1, v * 2); conf.y = (PORT ? 400 : SMALL ? 112 : 350) - (1 - E.in(v)) * LH * 0.8; conf.rotation = M.conf ? ring(t, M.ct + 0.2, 0.025, 3, 6) : 0; conf.x = LW / 2 + (t - M.poor < 0.5 ? 10 * Math.sin((t - M.poor) * 50) * Math.exp(-(t - M.poor) * 7) : 0);
  cfP.texture = U['m_' + m.k]; cfP.scale.set(cfB.ph / Math.max(cfP.texture.height, cfP.texture.width * 0.8) * (1 + 0.03 * Math.sin(t * 2.4)));
  const tot = bet() * costOf(k), poor = m.buy && G.bal < tot - 1e-9; say(cfT[0], nameOf(k), cfB.mw); say(cfT[1], money(tot) + (m.buy ? '' : ' A SPIN'), cfB.mw); say(cfT[2], `${num(costOf(k))}x YOUR ${money(bet())} BET`, cfB.mw); say(cfT[3], `TOP WIN ${num(topOf(k))}x BET.  RTP 96.50%`, cfB.mw); say(cfT[4], poor ? 'NOT ENOUGH IN YOUR BALANCE' : m.buy ? 'PLAYS ONE BONUS, THEN BACK TO YOUR GAME' : 'STAYS ON UNTIL YOU CHANGE IT', cfB.mw); cfT[4].style.fill = poor ? RED : DARK;
  for (const b of [bNo, bYes]) { b.scale.set(b.down ? 0.95 : 1); b.dn.visible = !!b.down && b === bYes; b.up.visible = !b.dn.visible; } bYes.alpha = poor ? 0.45 : 1;
}

// ---- the splash: three things with a picture each ----
const splC = new PIXI.Container(); app.stage.addChild(splC); let SPL = { on: CAPTURE ? qs.has('splash') : !REPLAY && !SS.get('mk_seen'), out: -1 }; splC.visible = SPL.on;
const spS = [];
{ const tl = new PIXI.TilingSprite({ texture: U.wall, width: LW, height: LH }); tl.tileScale.set((PORT ? 425 : SMALL ? 170 : 520) / U.wall.width); tl.tint = 0xD9C4A4; splC.addChild(tl); splC.bg = tl;
  const ti = new PIXI.Sprite(U.title); ti.anchor.set(0.5); ti.k = (PORT ? 330 : SMALL ? 180 : 560) / U.title.width; ti.scale.set(ti.k); ti.position.set(LW / 2, PORT ? 70 : SMALL ? 24 : 78); splC.addChild(ti); spS.ti = ti;
  const D3 = [['sym_c1_open', 'COFFINS OPEN', 'COINS, A SEAL OR DUST. THE DEEPER, THE BIGGER.'], ['lad_on5', 'WAKE THE KING', '3 SEALS START FREE SPINS. FIVE LIDS, UP TO x30.'], ['m_SUPER_BONUS', 'TOP WIN 30,000x', 'UP TO 30,000 TIMES YOUR BET ON ONE ROUND.']];
  const w = PORT ? 376 : SMALL ? 122 : 356, h = PORT ? 176 : SMALL ? 138 : 400; D3.forEach(([pic, a, b], i) => { const c = new PIXI.Container(); c.position.set(PORT ? LW / 2 : LW / 2 + (i - 1) * (w + (SMALL ? 6 : 26)), PORT ? 218 + i * 190 : SMALL ? 120 : 368); splC.addChild(c); spS.push(c);
    const p = nine(U.card, w, h, 70, PORT ? 34 : SMALL ? 20 : 52); p.position.set(-w / 2, -h / 2); c.addChild(p); const im = new PIXI.Sprite(U[pic]); im.anchor.set(0.5); const q = PORT ? 118 : SMALL ? 60 : 180; im.k = q / Math.max(U[pic].width, U[pic].height); im.position.set(PORT ? -w * 0.3 : 0, PORT ? 0 : -h * 0.17); c.addChild(im); c.im = im;
    const tx = PORT ? w * 0.16 : 0, mw = PORT ? w * 0.52 : w * 0.8, A = lab(PORT ? 22 : SMALL ? 12 : 32, RED, c, tx, PORT ? -h * 0.2 : h * 0.17); say(A, a, mw); const Bt = lab(PORT ? 15 : SMALL ? 8.2 : 20, DARK, c, tx, PORT ? h * 0.12 : h * 0.31); Bt.style.align = 'center'; Bt.style.wordWrap = true; Bt.style.wordWrapWidth = mw; Bt.text = b; }); 
  const g = lab(PORT ? 26 : SMALL ? 13 : 34, CREAM, splC, LW / 2, PORT ? 748 : SMALL ? 206 : 628, 1); g.text = 'PRESS TO PLAY'; spS.go = g; splC.eventMode = 'static'; splC.cursor = 'pointer'; splC.on('pointerdown', () => press('splash')); }
function renderSplash(t) {
  if (!splC.visible) return; if (SPL.out >= 0 && t > SPL.out + 0.5) { splC.visible = false; return; } const o = SPL.out >= 0 ? E.in(clamp((t - SPL.out) / 0.4)) : 0; splC.y = -o * LH * 1.05;
  spS.ti.scale.set(spS.ti.k * (1 + 0.012 * Math.sin(t * 1.8))); spS.forEach((c, i) => { c.scale.set(Math.max(0.01, E.back(clamp((t - 0.15 - 0.16 * i) / 0.32)))); c.im.scale.set(c.im.k * (1 + 0.035 * Math.sin(t * 2.3 + i * 2))); c.im.rotation = 0.05 * Math.sin(t * 1.7 + i * 1.9); }); spS.go.scale.set(1 + 0.04 * Math.sin(t * 5));
}
// =====================================================================================================================================
// Stage 6 panels: the rules (opens on the mode table), auto spins, Bet Replay, the notice plate, sound switch. All on the painted kit.
// =====================================================================================================================================
// the notice: one painted plate over the reels, for things the player has to know
const ntC = new PIXI.Container(); app.stage.addChild(ntC); ntC.visible = false; const NT = { t: -9, end: -9 };
{ const w = PORT ? 360 : SMALL ? 230 : 640, h = PORT ? 108 : SMALL ? 56 : 150, p = nine(U.card, w, h, 70, PORT ? 24 : SMALL ? 14 : 36); p.position.set(-w / 2, -h / 2); ntC.addChild(p); ntC.a = lab(PORT ? 24 : SMALL ? 14 : 40, RED, ntC, 0, -h * 0.13); ntC.b = lab(PORT ? 17 : SMALL ? 10 : 25, DARK, ntC, 0, h * 0.2); ntC.w = w; ntC.h = h; ntC.position.set(PORT || SMALL ? LW / 2 : RL.x + RL.w / 2, PORT ? 450 : SMALL ? 80 : 330); }
function notice(a, b = '', dur = 2) { NT.t = Math.max(lastT, 0.3); NT.end = NT.t + dur; say(ntC.a, a, ntC.w * 0.84); say(ntC.b, b, ntC.w * 0.84); ntC.a.y = b ? -ntC.h * 0.13 : 0; sfx(lastT, 'thud', 0.5); }
function noticeOff(t) { NT.end = Math.min(NT.end, t); }
function renderNotice(t) { const u = t - NT.t, o = clamp((t - NT.end) / 0.18); ntC.visible = u >= 0 && o < 1 && NT.t > 0 && !splC.visible; if (ntC.visible) { ntC.scale.set(Math.max(0.01, E.back(clamp(u / 0.28)) * (1 - E.in(o)))); ntC.rotation = ring(t, NT.t + 0.2, 0.025, 3, 6); } }

// ---- auto spins: how many, chosen on a panel; one press on AUTO never starts a run of spins by itself ----
const auC = new PIXI.Container(); app.stage.addChild(auC); auC.visible = false; const AU = { on: false, t: -9, z: -9 }, AUN = [10, 25, 50, 100];
{ const s = new PIXI.Graphics().rect(0, 0, LW, LH).fill({ color: 0x1A0E06, alpha: 0.66 }); s.eventMode = 'static'; auC.addChild(s); const c = new PIXI.Container(); c.position.set(LW / 2, PORT ? 400 : SMALL ? 112 : 350); auC.addChild(c); auC.c = c;
  const w = PORT ? 396 : SMALL ? 310 : 700, h = PORT ? 350 : SMALL ? 186 : 420, p = nine(U.plaque, w, h, 150 * U.plaque.width / 781, PORT ? 58 : SMALL ? 32 : 90); p.position.set(-w / 2, -h / 2); c.addChild(p);
  const ti = lab(PORT ? 34 : SMALL ? 19 : 48, RED, c, 0, -h * 0.33); ti.text = 'AUTO SPINS'; const su = lab(PORT ? 16 : SMALL ? 9.5 : 23, DARK, c, 0, -h * 0.2); say(su, 'PRESS SPIN OR AUTO TO STOP AT ANY TIME', w * 0.76); const li = auC.line = lab(PORT ? 16 : SMALL ? 9.5 : 23, RED, c, 0, h * 0.2); auC.lw = w * 0.76;
  const bw = PORT ? 76 : SMALL ? 58 : 132, bh = PORT ? 58 : SMALL ? 34 : 76; AUN.forEach((n, i) => { const b = new PIXI.Container(), u = new PIXI.Sprite(U.btn); u.anchor.set(0.5); u.width = bw; u.height = bh; b.addChild(u); const t = lab(bh * 0.42, GOLD, b, 0, 0, 1); t.text = String(n); b.position.set((i - 1.5) * bw * 1.08, 0); c.addChild(b); tap(b, () => pressQ.push('auto:' + n)); (auC.bs = auC.bs || []).push(b); });
  const n = new PIXI.Container(), u = new PIXI.Sprite(U.btn_cream); u.anchor.set(0.5); u.width = bw * 1.5; u.height = bh * 0.9; n.addChild(u); const t = lab(bh * 0.36, DARK, n, 0, 0); t.text = 'BACK'; n.position.set(0, h * 0.345); c.addChild(n); tap(n, () => pressQ.push('autoX')); auC.bs.push(n); }
function renderAuto(t) { const v = AU.on ? clamp((t - AU.t) / 0.2) : 1 - clamp((t - AU.z) / 0.16); auC.visible = v > 0 && AU.t > 0; if (!auC.visible) return; auC.alpha = Math.min(1, v * 2); auC.c.y = (PORT ? 400 : SMALL ? 112 : 350) - (1 - E.in(v)) * LH * 0.8; auC.c.rotation = AU.on ? ring(t, AU.t + 0.2, 0.02, 3, 6) : 0; say(auC.line, `EACH SPIN COSTS ${money(bet() * costOf(G.key))}`, auC.lw); for (const b of auC.bs) b.scale.set(b.down ? 0.94 : 1); }

// ---- the rules ----
const DIS = 'MALFUNCTION VOIDS ALL WINS AND PLAYS. A CONSISTENT INTERNET CONNECTION IS REQUIRED. IN THE EVENT OF A DISCONNECTION, RELOAD THE GAME TO FINISH ANY UNCOMPLETED ROUNDS. THE EXPECTED RETURN IS CALCULATED OVER MANY PLAYS. THE GAME DISPLAY IS NOT REPRESENTATIVE OF ANY PHYSICAL DEVICE AND IS FOR ILLUSTRATIVE PURPOSES ONLY. WINNINGS ARE SETTLED ACCORDING TO THE AMOUNT RECEIVED FROM THE REMOTE GAME SERVER AND NOT FROM EVENTS WITHIN THE WEB BROWSER. TM AND © 2026 ENGINE.';
const modeTab = lv => [['MODE', 'COST', 'RTP', 'MAX WIN'], ...MODES.map(m => { const k = m.k + (lv ? '_LV' : ''); return [m.n, num(costOf(k)) + 'x', '96.50%', num(topOf(k)) + 'x']; })];
const PAYT = { M: [3, 10, 50], J: [1.5, 5, 20], A: [1.2, 4, 12.5], B: [1, 3, 10], S: [0.8, 2, 7.5], L: [0.6, 2, 6], H: [0.5, 1.5, 5], P: [0.5, 1.5, 5] };   // design.json pay, in bets
const RULES = [
  { ti: 'THE MODES', rows: modeTab(0), foot: 'COST AND MAX WIN ARE TIMES YOUR BASE BET' },
  { ti: 'GENTLE MODES', rows: modeTab(1), foot: 'SMALLER SWINGS: LOWER TOP WINS AND SMALLER MULTIPLIERS' },
  { ti: 'HOW IT PAYS', pays: 1, foot: 'TIMES YOUR BASE BET, FOR 3, 4 OR 5 ON A LINE FROM THE LEFT' },
  { ti: '20 LINES', lines: 1, foot: 'LINES PAY LEFT TO RIGHT FROM THE FIRST REEL. ONLY THE BEST WIN ON EACH LINE COUNTS' },
  { ti: 'COFFINS', feats: [[['sym_c1_sealed', 'sym_c1_open'], 'EVERY COFFIN OPENS. INSIDE IS A CASH PRIZE, A SEAL, DUST, OR ANOTHER COFFIN.'], [['sym_c2_sealed', 'sym_c3_sealed', 'sym_c4_sealed', 'sym_c5_sealed'], 'EACH COFFIN DEEPER RAISES ITS PRIZE: x2, x3, x5, x10. GENTLE: x2, x3, x4, x5.'], [['sym_wild'], 'WILD: STANDS IN FOR EVERY LINE SYMBOL. REELS 2, 3 AND 4 ONLY.']] },
  { ti: 'WAKE THE KING', feats: [[['sym_seal_asleep'], '3 SEALS START 8 FREE SPINS, 4 SEALS 10. 5 OR MORE START THE SUPER BONUS: AT LEAST 14 SPINS, WITH TWO LIDS ALREADY OPEN.'], [['lad_on1', 'lad_on2', 'lad_on3', 'lad_on4', 'lad_on5'], 'EACH SEAL IN THE BONUS OPENS THE NEXT LID: A BIGGER MULTIPLIER FOR THE REST OF THE BONUS, AND 2 MORE SPINS.'], [['lad_on5'], 'THE FIVE STEPS: x2 x3 x5 x8 x30. BOUGHT SUPER BONUS: x15 AT THE TOP. GENTLE: x2 x3 x5 x7 x10.']] },
  { ti: 'WHAT EACH MODE DOES', feats: [[['m_ANTE', 'm_SUPER_ANTE', 'm_EPIC_ANTE'], 'ANTE: MORE COFFINS. SUPER ANTE: EVERY COFFIN OPENS TWICE OR MORE. EPIC ANTE: A COFFIN 3 OR MORE DEEP ON EVERY SPIN.'], [['m_KNOCK', 'm_BANG', 'm_THUMP'], 'THESE BUY THE BONUS. KNOCK: 10 SPINS. BANG: 14, ONE LID OPEN. THUMP: 12, TWO LIDS OPEN. GENTLE: 8, 8 AND 12.'], [['m_MYSTERY', 'm_SUPER_BONUS'], 'MYSTERY BUYS ONE OF THOSE THREE AT RANDOM. SUPER BONUS: 10 SPINS, TWO LIDS OPEN, EVERY COFFIN OPENS TWICE OR MORE.']] },
  { ti: 'THE BUTTONS', feats: [[['bar_spin_whole'], 'SPIN, OR THE SPACE BAR. DURING AUTO SPINS IT STOPS THEM.'], [['bar_minus', 'bar_plus'], 'CHANGE YOUR BET.'], [['bar_turbo', 'bar_auto'], 'TURBO: FASTER SPINS. AUTO: CHOOSE HOW MANY SPINS TO RUN.'], [['bar_menu'], 'MODES, SOUND AND THESE RULES.']] },
  { ti: 'GOOD TO KNOW', body: 'RTP IS 96.50% IN EVERY MODE. MAX WIN IS 30,000x YOUR BASE BET IN THE FULL MODES; EACH GENTLE MODE HAS ITS OWN, SHOWN IN ITS TABLE. A ROUND STOPS WHEN IT REACHES THE MAX WIN. LINE WINS AND COFFIN PRIZES ARE ADDED TOGETHER. IN THE BONUS BOTH ARE MULTIPLIED BY THE STEP YOU ARE ON. MODES OVER 2x YOUR BET ASK YOU TO CONFIRM FIRST.' },
  { ti: 'DISCLAIMER', body: DIS }];
const ruC = new PIXI.Container(); app.stage.addChild(ruC); ruC.visible = false; const RU = { on: false, p: 0, t: -9, z: -9, pt: -9 }, ruP = [];
{ const tl = new PIXI.TilingSprite({ texture: U.wall, width: LW, height: LH + 20 }); tl.tileScale.set((PORT ? 425 : SMALL ? 170 : 520) / U.wall.width); tl.y = -10; tl.tint = 0xB79C78; tl.eventMode = 'static'; ruC.addChild(tl);
  const bx = PORT ? { x: 8, y: 62, w: 409, h: 678, cap: 40 } : SMALL ? { x: 30, y: 24, w: 340, h: 196, cap: 20 } : { x: 130, y: 78, w: 1020, h: 620, cap: 60 }, p = nine(U.card, bx.w, bx.h, 70, bx.cap); p.position.set(bx.x, bx.y); ruC.addChild(p); ruC.bx = bx;
  ruC.ti = lab(PORT ? 30 : SMALL ? 16 : 46, GOLD, ruC, LW / 2, PORT ? 32 : SMALL ? 13 : 42, 1); ruC.pg = lab(PORT ? 20 : SMALL ? 9 : 22, CREAM, ruC, PORT ? LW / 2 : SMALL ? 384 : 1216, PORT ? 776 : SMALL ? 205 : 678, 1); }
const ruX = icon('x', PORT ? 397 : SMALL ? 384 : 1234, PORT ? 30 : SMALL ? 17 : 44, PORT ? 40 : SMALL ? 25 : 60, ruC, () => pressQ.push('rulesX')), ruL = icon('left', PORT ? 60 : SMALL ? 14 : 64, PORT ? 776 : SMALL ? 120 : 388, PORT ? 50 : SMALL ? 24 : 76, ruC, () => pressQ.push('rules-')), ruR = icon('right', PORT ? 365 : SMALL ? 386 : 1216, PORT ? 776 : SMALL ? 120 : 388, PORT ? 50 : SMALL ? 24 : 76, ruC, () => pressQ.push('rules+'));
function wrapT(px, fill, parent, x, y, w, h, s, al = 'left') { const t = lab(px, fill, parent, x, y, 0, al === 'left' ? 0 : 0.5); t.style.align = al; t.style.wordWrap = true; t.style.wordWrapWidth = w; t.style.lineHeight = px * 1.25; t.text = s; let q = px; while (t.height > h && q > 5) { q *= 0.96; t.style.fontSize = q; t.style.lineHeight = q * 1.25; } return t; }
function rulePage(i) {                                        // each page is built the first time it is opened
  if (ruP[i]) return ruP[i]; const P = RULES[i], c = new PIXI.Container(), b = ruC.bx, m = b.cap * 0.95, x0 = b.x + m, y0 = b.y + m, w = b.w - 2 * m, ftH = P.foot ? (PORT ? 46 : SMALL ? 14 : 38) : 0, h = b.h - 2 * m - ftH, f1 = PORT ? 18 : SMALL ? 10 : 27; ruC.addChild(c);
  if (P.foot) wrapT(PORT ? 14 : SMALL ? 8.5 : 20, 0x6E3416, c, b.x + b.w / 2, y0 + h + ftH / 2 + (SMALL ? 2 : 4), w, ftH, P.foot, 'center');
  if (P.rows) { const cx = PORT ? [0, 0.53, 0.74, 1] : [0.02, 0.5, 0.71, 0.98], rh = h / P.rows.length; P.rows.forEach((r, j) => r.forEach((s, q) => { const t = lab(j ? Math.min(f1, rh * 0.62) : Math.min(f1 * 0.85, rh * 0.55), j ? (q === 3 ? RED : DARK) : 0x8A4A20, c, x0 + cx[q] * w, y0 + rh * (j + 0.5), 0, q === 0 ? 0 : 1); say(t, s, w * (q === 0 ? 0.4 : q === 3 ? 0.25 : 0.2)); })); }
  else if (P.pays) { const K = Object.entries(PAYT), n2 = PORT ? 1 : 2, per = Math.ceil(K.length / n2), cw = w / n2, rh = h / (per + 0.7); for (let g = 0; g < n2; g++) ['3', '4', '5'].forEach((s, q) => { lab(f1, RED, c, x0 + g * cw + cw * (0.42 + q * 0.2), y0 + rh * 0.35).text = s; });
    K.forEach(([k, v], j) => { const g = Math.floor(j / per), y = y0 + rh * (j % per + 1.2), s = new PIXI.Sprite(symT(SYMMAP[k])); s.anchor.set(0.5); s.scale.set(Math.min(rh * 0.9 / s.texture.height, cw * 0.22 / s.texture.width)); s.position.set(x0 + g * cw + cw * 0.15, y); c.addChild(s); v.forEach((n, q) => { lab(f1, DARK, c, x0 + g * cw + cw * (0.42 + q * 0.2), y).text = n + 'x'; }); }); }
  else if (P.lines) { const nc = PORT ? 4 : 5, nr = 20 / nc, cw = w / nc, rh = h / nr, u = Math.min(cw * 0.15, rh * 0.18); LINES.forEach((L, j) => { const gx = x0 + cw * (j % nc + 0.5), gy = y0 + rh * (Math.floor(j / nc) + 0.5), g = new PIXI.Graphics(); for (let a = 0; a < 5; a++) for (let r = 0; r < 4; r++) g.roundRect(gx + (a - 2.5) * u + u * 0.08 + u * 0.4, gy + (r - 2) * u + u * 0.08, u * 0.84, u * 0.84, u * 0.18).fill(L[a] === r ? 0xA8240F : 0xD9BE86); c.addChild(g); lab(u * 1.15, DARK, c, gx - u * 3, gy).text = String(j + 1); }); }
  else if (P.feats) { const rh = h / P.feats.length; P.feats.forEach(([ic, s], j) => { const y = y0 + rh * (j + 0.5), iw = w * (PORT ? 1 : 0.34), ih = PORT ? rh * 0.42 : rh * 0.8, n = ic.length, d = Math.min(ih, iw / n * 0.96); ic.forEach((q, a) => { const z = new PIXI.Sprite(U[q]); z.anchor.set(0.5); z.scale.set(d / Math.max(z.texture.width, z.texture.height)); z.position.set(PORT ? x0 + w / 2 + (a - (n - 1) / 2) * d * 1.05 : x0 + iw / 2 + (a - (n - 1) / 2) * d * 1.02, PORT ? y - rh * 0.24 : y); c.addChild(z); });
    if (PORT) wrapT(f1, DARK, c, x0 + w / 2, y + rh * 0.23, w, rh * 0.46, s, 'center'); else wrapT(f1, DARK, c, x0 + iw + w * 0.03, y, w * 0.62, rh * 0.92, s); }); }
  else wrapT(PORT ? 19 : SMALL ? 10.5 : 27, DARK, c, b.x + b.w / 2, y0 + h / 2, w * 0.98, h, P.body, 'center');
  return ruP[i] = c; }
function renderRules(t) { const v = RU.on ? clamp((t - RU.t) / 0.28) : 1 - clamp((t - RU.z) / 0.25); ruC.visible = v > 0 && RU.t > 0; if (!ruC.visible) return; ruC.y = -(1 - E.in(v)) * LH * 1.05; const P = rulePage(RU.p); ruP.forEach(p => { if (p) p.visible = p === P; }); P.alpha = clamp((t - RU.pt) / 0.12); say(ruC.ti, RULES[RU.p].ti, LW * 0.7); say(ruC.pg, `${RU.p + 1} / ${RULES.length}`, 200); for (const s of [ruX, ruL, ruR]) s.scale.set(s.k * (s.down ? 0.88 : 1)); }

// ---- in the menu's top strip: the rules, and the sound switch ----
const mI = icon('info', PORT ? 27 : SMALL ? 17 : 52, PORT ? 30 : SMALL ? 17 : 44, PORT ? 40 : SMALL ? 25 : 60, menuC, () => pressQ.push('rules')); const MU = { off: SS.get('mk_mute') === '1' };
const muC = new PIXI.Container(); menuC.addChild(muC); { const h = PORT ? 17 : SMALL ? 12 : 27, l = lab(PORT ? 12 : SMALL ? 7.5 : 18, CREAM, muC, 0, 0, 1, 0); l.text = 'SOUND'; const s = muC.s = new PIXI.Sprite(U.sw_on); s.anchor.set(0, 0.5); s.scale.set(h / U.sw_on.height); s.x = l.width + h * 0.25; muC.addChild(s); muC.position.set(PORT ? (LW - s.x - s.width) / 2 : SMALL ? 34 : 92, PORT ? 801 : SMALL ? 14 : 44); muC.hitArea = new PIXI.Rectangle(-6, -h, s.x + s.width + 12, h * 2); tap(muC, () => pressQ.push('mute')); }
function setMute(v) { MU.off = v; SS.set('mk_mute', v ? 1 : 0); if (MG) MG.gain.value = v ? 0 : 1; }

// ---- Bet Replay (Engine's layout): what was played, START REPLAY, a compact copy while it runs, the same panel again with PLAY AGAIN ----
const REP = { on: REPLAY ? 'start' : '', t: 0.1, z: -9 }, reC = new PIXI.Container(), reS = new PIXI.Container(); app.stage.addChild(reS, reC); reC.visible = reS.visible = false;
function buildReplay() {
  const k = NX.rep.key, b = NX.rep.bet, cm = NX.rep.cm, pm = NX.rep.book.payoutMultiplier / 100, f = v => v.toLocaleString('en-US', { maximumFractionDigits: 2 }) + 'x';
  const sh = new PIXI.Graphics().rect(0, 0, LW, LH).fill({ color: 0x1A0E06, alpha: 0.66 }); sh.eventMode = 'static'; reC.addChild(sh); const c = reC.c = new PIXI.Container(); c.position.set(LW / 2, PORT ? 400 : LH / 2); reC.addChild(c);
  const w = PORT ? 410 : SMALL ? 380 : 800, h = PORT ? 560 : SMALL ? 218 : 620, p = nine(U.plaque, w, h, 150 * U.plaque.width / 781, PORT ? 60 : SMALL ? 26 : 92); p.position.set(-w / 2, -h / 2); c.addChild(p);
  const ti = lab(PORT ? 36 : SMALL ? 19 : 52, RED, c, 0, -h * 0.385); ti.text = 'BET REPLAY';
  const rows = [['MODE', nameOf(k)], ['BASE BET', money(b)], ['COST MULTIPLIER', f(cm)], ['TOTAL BET COST', money(b * cm)], ['PAYOUT MULTIPLIER', f(pm)], ['TOTAL WIN', money(b * pm)]], y0 = -h * 0.3, rh = h * 0.093, fs = PORT ? 20 : SMALL ? 11.5 : 29, iw = w * (PORT ? 0.8 : 0.76);
  rows.forEach(([a, v], i) => { const y = y0 + rh * (i + 0.5), A = lab(fs, 0x6E3416, c, -iw / 2, y, 0, 0); say(A, a, iw * 0.5); const V = lab(fs * (i === 5 ? 1.15 : 1), i === 5 ? RED : DARK, c, iw / 2, y, 0, 1); say(V, v, iw * 0.48); });
  const no = lab(PORT ? 14 : SMALL ? 8.5 : 19, DARK, c, 0, h * 0.295); no.style.wordWrap = true; no.style.wordWrapWidth = iw; no.style.align = 'center'; no.text = 'THIS IS A REPLAY OF A PREVIOUS ROUND. NO BETS WILL BE PLACED.';
  const bt = reC.b = new PIXI.Container(), u = new PIXI.Sprite(U.btn); u.anchor.set(0.5); u.width = PORT ? 250 : SMALL ? 130 : 330; u.height = PORT ? 66 : SMALL ? 30 : 80; bt.addChild(u); bt.t = lab(PORT ? 25 : SMALL ? 13 : 33, GOLD, bt, 0, 0, 1); bt.position.set(0, h * 0.395); c.addChild(bt); tap(bt, () => pressQ.push('replay'));
  // the compact copy, where the balance and the bet were
  const R = PORT ? [12, 686, 401, 108] : SMALL ? [8, 184, 384, 36] : [40, 636, 620, 76], q = nine(U.card, R[2], R[3], 70, PORT ? 22 : SMALL ? 10 : 22); q.position.set(R[0], R[1]); reS.addChild(q);
  const A = lab(PORT ? 20 : SMALL ? 11 : 24, RED, reS, R[0] + R[2] / 2, R[1] + R[3] * 0.33), Bq = lab(PORT ? 17 : SMALL ? 10 : 21, DARK, reS, R[0] + R[2] / 2, R[1] + R[3] * 0.68); say(A, 'REPLAY: ' + nameOf(k), R[2] * 0.84); say(Bq, `${money(b)} x ${num(cm)} = ${money(b * cm)}     WIN ${f(pm)}`, R[2] * 0.86);
}
function renderReplay(t) { if (!REPLAY) return; if (splC.visible) { REP.t = t; return; } const v = REP.on ? clamp((t - REP.t) / 0.22) : 1 - clamp((t - REP.z) / 0.18); reC.visible = v > 0; if (reC.visible) { reC.alpha = Math.min(1, v * 2); reC.c.y = (PORT ? 400 : LH / 2) - (1 - E.in(v)) * LH; if (REP.on) reC.b.t.text = REP.on === 'start' ? 'START REPLAY' : 'PLAY AGAIN'; reC.b.scale.set(reC.b.down ? 0.95 : 1 + 0.015 * Math.sin(t * 4)); } reS.visible = !REP.on; }

// ---- the round you left last time: a clear choice, never a bonus out of nowhere ----
const rsC = new PIXI.Container(); app.stage.addChild(rsC); rsC.visible = false;
{ const s = new PIXI.Graphics().rect(0, 0, LW, LH).fill({ color: 0x1A0E06, alpha: 0.66 }); s.eventMode = 'static'; rsC.addChild(s); const c = rsC.c = new PIXI.Container(); rsC.addChild(c);
  const w = PORT ? 404 : SMALL ? 316 : 740, h = PORT ? 320 : SMALL ? 166 : 380, p = nine(U.plaque, w, h, 150 * U.plaque.width / 781, PORT ? 58 : SMALL ? 32 : 90); p.position.set(-w / 2, -h / 2); c.addChild(p); rsC.w = w * 0.78;
  rsC.a = lab(PORT ? 30 : SMALL ? 17 : 44, RED, c, 0, -h * 0.26); rsC.b = lab(PORT ? 17 : SMALL ? 10.5 : 25, DARK, c, 0, -h * 0.07);
  const bw = w * 0.36, bh = PORT ? 66 : SMALL ? 36 : 86; rsC.bs = [['SKIP TO RESULT', 'btn_cream', -1, 'skipround'], ['WATCH IT', 'btn', 1, 'watch']].map(([x, n, d, act]) => { const b = new PIXI.Container(), u = new PIXI.Sprite(U[n]); u.anchor.set(0.5); u.width = bw; u.height = bh; b.addChild(u); const l = lab(bh * 0.36, n === 'btn' ? GOLD : DARK, b, 0, 0, n === 'btn' ? 1 : 0); say(l, x, bw * 0.78); b.position.set(d * bw * 0.56, h * 0.2); c.addChild(b); tap(b, () => pressQ.push(act)); return b; }); }
function renderResume(t) { const on = !!NX.resume && !splC.visible; if (!on) { rsC.visible = false; return; } if (!NX.sayT) { NX.sayT = t; say(rsC.a, NX.say[0], rsC.w); say(rsC.b, NX.say[1], rsC.w); sfx(t, 'thud', 0.5); } const v = clamp((t - NX.sayT) / 0.28); rsC.visible = true; rsC.alpha = Math.min(1, v * 2); rsC.c.position.set(LW / 2, (PORT ? 400 : SMALL ? 112 : 350) - (1 - E.in(v)) * LH * 0.8); for (const b of rsC.bs) b.scale.set(b.down ? 0.95 : 1); }

// every press the new panels use; true = handled
function panelPress(n, t) {
  if (n === 'mute') { setMute(!MU.off); return true; }
  if (REPLAY) { if (n === 'replay' && REP.on) { REP.on = ''; REP.z = t; go(t + 0.25); } if (n === 'spin' && tapC.visible) skipCard(); return true; }
  if (n === 'rules') { RU.on = true; RU.t = RU.pt = t; RU.p = 0; sfx(t, 'grind', 0.5); return true; }
  if (RU.on) { if (n === 'rulesX') { RU.on = false; RU.z = t; sfx(t, 'grind', 0.4); } if (n === 'rules+' || n === 'rules-') { RU.p = (RU.p + (n === 'rules+' ? 1 : RULES.length - 1)) % RULES.length; RU.pt = t; } return true; }
  if (AU.on) { if (n === 'autoX' || n.startsWith('auto:')) { AU.on = false; AU.z = t; } if (n.startsWith('auto:')) { G.auto = +n.slice(5); sfx(t, 'slam', 0.5); } return true; }
  if (NX.resume) { if (!rsC.visible) return true; if (n === 'spin' || n === 'watch') playResume(t); if (n === 'skipround') skipResume(t); return true; }
  return false;
}
addEventListener('keydown', e => { if (e.code !== 'Space') return; e.preventDefault(); if (e.repeat || JUR.disabledSpacebar) return; if (splC.visible) press('splash'); else if (REPLAY && REP.on) press('replay'); else if (!menuUp()) press('spin'); });
if (REPLAY) { const R = REPB || {}, q0 = (QS0.get('mode') || '').toUpperCase(), ok = k => MODES.some(m => k === m.k || k === m.k + '_LV'), k = ok((R.mode || '').toUpperCase()) ? R.mode.toUpperCase() : ok(q0) ? q0 : 'BASE', a = +(QS0.get('amount') || 0); NX.rep = { key: k, bet: a > 0 ? a / API : 1, cm: R.costMultiplier || costOf(k), book: asBook(R) }; G.key = k; buildReplay(); }

// ---------- drive ----------
LINES = (await (await fetch('./assets/lines.json')).json());
let lastT = 0;
function update(t) {
  NOWT = t;
  for (const n of pressQ.splice(0)) handlePress(n, t);
  if (PEND && t >= PEND[0]) { const p = PEND; PEND = null; beginBonus(p[1], p[2], t); }
  tickBonus(t); tickNet(t); if (G.want && BK[G.want[0]] && G.want[1] && t >= G.busy && !menuShown(t)) { const k = G.want[0]; if (NX.wait || NX.open || NX.q || NX.resume) return; G.want = null; if (G.bal < bet() * costOf(k) - 1e-9) notice('NOT ENOUGH BALANCE'); else go(t, k); }
  if (NX.press && canSpin(t)) { NX.press = false; go(t); }
  if (t >= G.busy) G.autoR = false;
  if (G.auto && t >= G.busy + 0.25) { if (canSpin(t)) { go(t); G.auto--; G.autoR = true; } else if (!NX.open && G.bal < bet() * costOf(G.key) - 1e-9) { G.auto = 0; notice('NOT ENOUGH BALANCE', '', 1.8); } }
  if (CAPTURE && AUTON > 0 && t >= Math.max(G.busy, 0.8) + (G.spinN ? 0.35 : 0) && G.spinN < AUTON && canSpin(t)) startRound(t);
  if (SCRIPT.length && t >= SCRIPT[0][0]) press(SCRIPT.shift()[1]);
  if (!G.auto && !PEND && t > Math.max(G.busy, G.rigFree) + 1.5 && t > G.idleNext) { idleBeat(t); G.idleNext = G.rigFree + 1.5 + 2 * brnd(); }
  runSfx(t); lastT = t;
}
const SCRIPT = (qs.get('press') || '').split(',').filter(Boolean).map(q => { const [a, b] = q.split('@'); return [+b, a]; });   // film: name@seconds
const AUTON = +(qs.get('auto') || 0); const autoOn = () => G.auto > 0 || G.autoR || REPLAY || G.sim || (CAPTURE && (qs.has('cards') || (AUTON > 0 && G.spinN <= AUTON)));
if (qs.has('turbo') || (!CAPTURE && !REPLAY && SS.get('mk_turbo') === '1')) G.turbo = true;
const TURBOAT = +(qs.get('turboat') || 0);
function render(t) {
  if (TURBOAT && G.spinN >= TURBOAT) G.turbo = true;
  update(t);
  renderRig(t); renderKing(t);
  for (const f of fireS) { const b = LAY.torches[f.j]; f.texture = fireTex[Math.floor(t * 24) % NFIRE][f.j]; f.width = b.w; f.height = b.h; }
  renderNight(t); renderDust(t); renderBug(t); renderReels(t); renderBig(t); renderFs(t); renderSlabs(t); renderCards(t); renderBar(t); renderMenu(t); renderRules(t); renderAuto(t); renderNotice(t); renderResume(t); renderReplay(t); renderSplash(t);
  const N = isNight(t), Z = N ? KB : keys(t, ZOOM); cam.scale.set(Z); if (N) { cam.position.set(OB[0], OB[1]); const z = pushIn(t), q = LH * (PORT ? 0.185 : SMALL ? 0.46 : 0.51), cx = NB.cx * KB + OB[0] + (PORT ? 0 : LW * 0.1 * Math.min(1, z * 3)), px = cx * -z, py = q * -z; cam.scale.set(KB * (1 + z)); cam.position.set(OB[0] * (1 + z) + px, OB[1] * (1 + z) + py); bgN.scale.set(bgN.k * (1 + z)); bgN.position.set(px, py); fsC.alpha = 1 - clamp(z * 12); } else cam.position.set(CF.cx * (1 - Z), (CF.fy - CF.ch * 0.5) * (1 - Z));
  renderBugOut(t); app.render();
}
// Stage 4 measures, over the base game played so far: the share of time the coffin is moving or open; spins on which he is seen
window.__measure = (t1 = lastT) => {
  const thAt = t => clamp(keys(t, LID) + LIDRING.reduce((s, [t0, a, f, d]) => s + (t >= t0 && t - t0 < 3 ? ring(t, t0, a, f, d) : 0), 0), 0, 186);
  const live = t => HANDS.some(([a, z]) => t >= a && t < z) || COBS.some(([a, z]) => t >= a && t < z) || ZZZS.some(t0 => t >= t0 && t < t0 + 2.2)
    || DUSTS.some(([t0]) => t >= t0 && t < t0 + 0.55) || ROCKS.some(([t0]) => t >= t0 && t < t0 + 1.5) || THUMPS.some(t0 => t >= t0 && t < t0 + 0.4) || BIGDUST.some(([t0]) => t >= t0 && t < t0 + 2);
  let mv = 0, mvb = 0, n = 0; const still = []; const base = RSP.filter(s => !s.fs), seen = base.map(() => false);
  for (let t = 0.8; t < t1; t += 1 / 30) {
    if (isNight(t)) continue;   // base game only
    const th = thAt(t); n++; const mvg = Math.abs(thAt(t + 1 / 30) - th) > 0.05 || live(t) || th >= 28.5; if (mvg) mv++; if (mvg || th < 6) mvb++; if (!mvg) { const L = still[still.length - 1]; if (L && Math.abs(L[1] - t) < 0.05) L[1] = t + 1 / 30; else still.push([t, t + 1 / 30]); }
    let i = -1; for (let j = 0; j < base.length; j++) if (t >= base[j].t0) i = j; if (i >= 0 && th >= 28.5) seen[i] = true;
  }
  const kinds = {}; for (const s of base) kinds[s.kind] = (kinds[s.kind] || 0) + 1;
  return { still: still.filter(([a, b]) => b - a > 0.25).map(([a, b]) => [+a.toFixed(2), +b.toFixed(2)]), moving: +(mv / Math.max(1, n)).toFixed(3), movingWithSnoreLift: +(mvb / Math.max(1, n)).toFixed(3), seen: seen.filter(Boolean).length, spins: base.length, kinds, t: +t1.toFixed(1) };
};
window.__render = render; window.__sfx = () => SFXQ.filter(q => q[0] <= lastT); window.__mus = () => MUSQ; window.__rounds = () => ROUNDS.map(r => ({ id: r.book.id, t0: +r.t0.toFixed(2), tEnd: +r.tEnd.toFixed(2), pay: r.pay, key: r.key, kind: r.spins[0] ? r.spins[0].kind : 'buy', actor: r.spins[0] && r.spins[0].actor, lag: +(r.spins[0] ? r.spins[0].lag || 0 : 0).toFixed(2) }));
// the three rates on random books, scheduled exactly as in play but without drawing: window.__sim(1000)
window.__sim = N => { let t = 1; const c = {}, kinds = {}, dust = []; let bonus = 0, fsFull = 0, fsN = 0, lag = 0, pay = 0; const b0 = BIGDUST.length; for (let i = 0; i < N; i++) { const R0 = startRound(t), S = R0.spins[0]; G.sim = true; while (PEND || B) { t += 0.1; if (PEND && t >= PEND[0]) { const p = PEND; PEND = null; beginBonus(p[1], p[2], t); } tickBonus(t); } c[S.level] = (c[S.level] || 0) + 1; kinds[S.kind] = (kinds[S.kind] || 0) + 1; lag = Math.max(lag, S.lag); pay += R0.pay / R0.bet; if (R0.bonus) { bonus++; for (const f of R0.spins.slice(1)) { fsN++; if (f.level === 'full') fsFull++; } } t = G.busy + 0.35; } lastT = t; return { spins: N, level: c, kinds, bonus, fsN, fsFull, maxLag: +lag.toFixed(2), minutes: +(t / 60).toFixed(1) }; };
window.__cells = () => COLS.flatMap((col, c) => col.slice(0, 4).map((q, r) => { const i = c * 4 + r, B = [q, INNER[i]].filter(z => z.visible && z.width > 1).map(z => { const b = z.getBounds(); return [b.x, b.y, b.x + b.width, b.y + b.height]; }); return { cell: [RL.x + c * CW, RL.y + r * CH, RL.x + (c + 1) * CW, RL.y + (r + 1) * CH], b: [Math.min(...B.map(v => v[0])), Math.min(...B.map(v => v[1])), Math.max(...B.map(v => v[2])), Math.max(...B.map(v => v[3]))] }; }));
window.__press = n => press(n); window.__dbg = () => ({ PIXI, app, cam, world, root, himC, G, T, U, kv, peek, openLid, LID, RSP, ROUNDS, M, cards, bYes, bNo, splC, tapC, menuC, confC, mX, mR, KN, isNight, bet, round: () => B, t: () => lastT });
window.__ready = true; if (window.__loaded) window.__loaded(); if (!CAPTURE) stream();
if (AUTH && AUTH.round && AUTH.round.active) waitResume(AUTH.round);
// the window changes shape: the same layout just rescales; a different layout (phone upright / small / wide) loads once the round is over, balance kept
const wantLayout = () => innerHeight > innerWidth * 1.1 ? 'port' : innerHeight < 340 ? 'small' : 'land';
if (!CAPTURE && !qs.has('port') && !qs.has('land') && !qs.has('small')) setInterval(() => { if (wantLayout() !== LNAME && lastT >= G.busy && !PEND && !NX.wait && !NX.open && !NX.q) { SS.set('mk_bal', G.bal.toFixed(2)); SS.set('mk_bet', G.betI); SS.set('mk_turbo', G.turbo ? 1 : 0); location.reload(); } }, 400);
if (!CAPTURE) {
  const t0 = performance.now(); const loop = () => { render((performance.now() - t0) / 1000); requestAnimationFrame(loop); }; loop();
} else render(0);
