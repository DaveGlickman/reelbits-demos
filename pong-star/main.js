// PONG STAR playable base game (test build). Every round comes from rounds.json; the page only plays it.
// Time is counted in clip frames (24 a second). ?bar=a|b|c picks the bet bar, ?manual=1 is for recording.
const Q = new URLSearchParams(location.search), cv = document.getElementById('c'), g = cv.getContext('2d');
let M, R, IMG = {};
const load = (n, tries = 5) => new Promise((ok, no) => { const i = new Image(); i.onload = () => { IMG[n] = i; ok(); };
  i.onerror = () => tries ? setTimeout(() => load(n, tries - 1).then(ok, no), 150) : no(n); i.src = 'a/' + n + '.webp'; });
const lerp = (a, b, u) => a + (b - a) * u, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const money = v => NET.money(v);
const BETS = [.2, .5, 1, 2, 5, 10, 20, 50, 100];
const SYM = { J: ['J', '#5f7d8c'], Q: ['Q', '#7a6a93'], K: ['K', '#5d8a6a'], A: ['A', '#a0604e'], P: ['PIZZA', '#c4782f'], H: ['HEEL', '#b5283c'],
  T: ['TIE', '#2c4a7c'], Y: ['TROPHY', '#c99a22'], W: ['WILD', '#1f1a22'], B: ['BALL', '#f4efe6'] };

// ---------- sound: CC0 effects and two music beds through one limiter; music ducks under stings; M toggles mute ----------
const AU = { ctx: null, buf: {}, mute: localStorage.getItem('ps_mute') === '1', want: null, cur: null }, STING = new Set(['win_s', 'win_m', 'win_b', 'bonus', 'cheer']);
function auInit() {
  if (AU.ctx) { if (AU.ctx.state !== 'running') AU.ctx.resume(); return; } const C = window.AudioContext || window.webkitAudioContext; if (!C) return; AU.ctx = new C();
  const lim = AU.ctx.createDynamicsCompressor(); lim.threshold.value = -8; lim.knee.value = 6; lim.ratio.value = 12; lim.connect(AU.ctx.destination);
  AU.master = AU.ctx.createGain(); AU.master.gain.value = AU.mute ? 0 : 1; AU.master.connect(lim); AU.bus = AU.ctx.createGain(); AU.bus.gain.value = .5; AU.bus.connect(AU.master);
  ['click', 'tick', 'spin', 'rstop', 'bounce', 'cuphit', 'plop', 'splash', 'popper', 'clink', 'ding', 'coin', 'deliver', 'cheer', 'bonus', 'win_s', 'win_m', 'win_b', 'music_base', 'music_bonus', 'music_party', 'v_react3', 'v_cheek2'].forEach(async n => {
    try { AU.buf[n] = await AU.ctx.decodeAudioData(await (await fetch('audio/' + n + '.m4a')).arrayBuffer()); if (n === AU.want) music(n); } catch (e) {} });
}
function snd(n, vol = 1, rate = 1) {
  if (!AU.ctx || !AU.buf[n]) return; const src = AU.ctx.createBufferSource(), g = AU.ctx.createGain(); src.buffer = AU.buf[n]; src.playbackRate.value = rate; g.gain.value = vol; src.connect(g); g.connect(AU.master); src.start();
  if (STING.has(n)) { const t = AU.ctx.currentTime; AU.bus.gain.cancelScheduledValues(t); AU.bus.gain.setTargetAtTime(.16, t, .05); AU.bus.gain.setTargetAtTime(.5, t + AU.buf[n].duration * .8, .6); }
}
function music(n) {
  AU.want = n; if (!AU.ctx || !AU.buf[n] || AU.cur === n) return; const t = AU.ctx.currentTime, old = AU.node;
  if (old) { old.g.gain.setTargetAtTime(0, t, .5); setTimeout(() => { try { old.src.stop(); } catch (e) {} }, 2500); }
  const src = AU.ctx.createBufferSource(), g = AU.ctx.createGain(); src.buffer = AU.buf[n]; src.loop = true; g.gain.value = 0; g.gain.setTargetAtTime(1, t, .8); src.connect(g); g.connect(AU.bus); src.start(); AU.node = { src, g }; AU.cur = n;
}
function toggleMute() { AU.mute = !AU.mute; localStorage.setItem('ps_mute', AU.mute ? '1' : '0'); if (AU.master) AU.master.gain.setTargetAtTime(AU.mute ? 0 : 1, AU.ctx.currentTime, .05); }
const S = { t: 0, rules: {}, bal: NET.on ? 0 : 1000, bet: 2, win: 0, shown: 0, turbo: false, auto: false, spin: null, him: null, her: null, cupGone: false, spill: false,
  floor: [], loose: [], thrown: 0, cheers: 0, drinks: 0, misses: 0, rack: null, spills: [], restock: -99, throwRound: null, rest: null, card: null, info: false, idx: 0, popAt: -99, spinsDone: 0 };

// ---------- ball and cup paths (same numbers as the approved video) ----------
const fired = (p0, p1, u) => { u = 1.45 * u - .45 * u * u; return [p0[0] + (p1[0] - p0[0]) * u, p0[1] + (p1[1] - p0[1]) * (.8 * u + .2 * u * u)]; };
function arc(p0, p1, rise, u) { const dx = p1[0] - p0[0], dy = p1[1] - p0[1], vy = -2 * rise - 2 * Math.sqrt(Math.max(0, rise * (rise + dy)));
  return [p0[0] + dx * u, p0[1] + vy * u + (dy - vy) * u * u]; }
// a missed ball: onto the table, bounces along it at one depth, off the LEFT END, and on across the floor at that same depth
// (the floor in front of the table is hidden by the bet bar, so a ball must never leave by the front edge)
const MISS = [[14, [1384, 590], 0, 697], [20, [1161, 700], 95, 700], [14, [960, 704], 58, 704], [10, [800, 707], 22, 707], [8, [640, 709], 6, 709],
  [13, [402, 712], 0, 712], [12, [330, 985], 62, 985], [11, [258, 985], 62, 985], [8, [212, 985], 18, 985], [16, [112, 985], 0, 985]], MISS_FALL = 6;
function missBall(f) {
  let p = M.P0;
  for (let k = 0; k < M.miss.length; k++) {
    const [n, to, rise, ground] = M.miss[k];
    if (f < n) { let u = f / n; if (k === M.miss.length - 1) u = 1 - (1 - u) ** 2;
      const q = k === 0 ? fired(p, to, u) : arc(p, to, rise, u);
      return { p: q, ground: k === 0 && u < .6 ? null : k === MISS_FALL ? (u > .25 ? M.floor[0] : M.floor[1]) : ground }; }
    f -= n; p = to;
  }
  return { p, ground: M.floor[0] };
}
const FLOOR_C = 812 * 1080 / 941, FAR = .74;            // the floor behind the table is farther away: the cup gets smaller going down
const SPOTS = [[230, 0, 9], [430, -5, -12], [130, -2, -4], [530, 3, 7], [330, -7, -15], [630, -1, 3]];   // empties lie to the right of where loose balls go
function cupPath(f) {
  const c0 = M.c0, lie = (IMG.cup.width / 2 - 4) * FAR, vx = -19, vy = -8, gr = 2.4;
  const T = (-vy + Math.sqrt(vy * vy + 2 * gr * (FLOOR_C - lie - c0[1]))) / gr, land = [c0[0] + vx * T, FLOOR_C - lie];
  if (f < T) return { T, p: [c0[0] + vx * f, c0[1] + vy * f + .5 * gr * f * f], a: 105 + 345 * f / T, k: lerp(1, FAR, clamp((f / T - .35) / .65, 0, 1)) };
  const g2 = f - T;
  if (g2 < 9) { const u = g2 / 9; return { T, p: [land[0] - 36 * u, land[1] - 26 * 4 * u * (1 - u)], a: 90 + 14 * Math.sin(u * Math.PI), k: FAR }; }
  let u = Math.min(1, (g2 - 9) / 14); u = 1 - (1 - u) ** 2;
  return { T, p: [land[0] - 36 - 30 * u, land[1]], a: 90 + 6 * Math.sin(u * Math.PI * 3) * (1 - u), k: FAR };
}
function thrownCup(f, spot) {                                 // the same path, drifting to this cup's own spot while it is in the air
  const c = cupPath(f), [dx, dy, da] = SPOTS[spot], w = clamp(f / c.T, 0, 1);
  return { p: [c.p[0] + dx * w, c.p[1] + dy * w], a: c.a + da * w, k: c.k };
}

// ---------- characters: what each is doing, by frames since it started ----------
const tri = (o, peak) => { o = o % (2 * peak); return o <= peak ? o : 2 * peak - o; };
const idle = who => ({ who, idle: true, t0: S.t });
function himPose(a, o) {
  if (a.kind === 'throw') { if (a.sink) { if (o <= 72) return ['him_throw', o]; if (o <= 106) return ['him_throw', 72 + (o - 72) * 48 / 34]; }
    else { if (o <= 66) return ['him_throw', o]; if (o <= 92) return ['him_throw', 66 + (o - 66) * 54 / 26]; if (o <= 172) return ['him_miss', (o - 92) * 1.5]; } }
  if (a.kind === 'throw' && a.sink && a.then) { S.him = { kind: 'cheek', clip: a.then, t0: S.t }; return [a.then, 0]; }   // he gloats while she drinks
  if (a.kind === 'cheek' && reacting(a)) return [a.clip, reactFrame(a)];
  if (a.kind) S.him = idle('him');
  return ['him_idle', tri(S.t - S.him.t0, 60)];
}
// ---------- reactions: every clip starts and ends on the character's standing pose ----------
const RATE = 1.25;
const HER_BONUS = { 1: 'her_react1', 3: 'her_react2', 5: 'her_react3' };       // tipsier as the cups go, none twice in a bonus
const HER_BASE = ['her_react1', 'her_react2', 'her_react3'], HIM_CHEERS = ['him_cheek1', 'him_drink', 'him_cheek2'];
const nextCheer = () => HIM_CHEERS[S.cheers++ % HIM_CHEERS.length];
const reactFrame = a => (S.t - a.t0) * RATE;
const reacting = a => reactFrame(a) < M.clips[a.clip].length - 1;              // includes the wait before it starts
const busy = () => S.her.kind === 'drink' || (S.her.kind === 'react' && reacting(S.her)) || (S.him.kind === 'cheek' && reacting(S.him)) || (S.him.kind === 'throw' && !!S.him.then);
function setHer(next) {                                       // cut into a reaction without a jump: run the rest of it out first
  const a = S.her; if (a.kind === 'react' && reactFrame(a) > 0 && reacting(a)) next.prev = { clip: a.clip, f: reactFrame(a) };
  S.her = next;
}
const runOut = (p, u) => [p.clip, p.f + (M.clips[p.clip].length - 1 - p.f) * clamp(u, 0, 1)];
const PICK0 = () => M.REL + M.T_SINK + 13;
const ORDER = [5, 4, 2, 3, 1, 0];                           // front of the table first: her hand never has to get behind a nearer cup
const pickName = c => c === 5 ? 'her_pick' : 'her_pickc' + c;
const TOSS = (c = 5) => PICK0() + (c === 5 ? 87 : M.clips[pickName(c)].length);       // her drinking clip hands over to the throw clip
const nextCup = () => S.rack ? ORDER.find(i => S.rack.have.includes(i)) ?? 5 : 5;
const off = c => [M.cups[c][0] - M.cups[5][0], M.cups[c][1] - M.cups[5][1]];
const mouth = c => [M.MOUTH[0] + off(c)[0], M.MOUTH[1] + off(c)[1]];
function atCup(c, fn) { const k = M.cups[c][2] / M.cups[5][2]; g.save(); g.translate(M.cups[c][0], M.cups[c][1]); g.scale(k, k); g.translate(-M.cups[5][0], -M.cups[5][1]); fn(); g.restore(); }   // art painted for the front cup, moved to cup c
const herO = a => { const o = S.t - a.t0; const k = PICK0() + 28; return a.speed && o > k ? k + (o - k) * a.speed : o; };   // only once the splash is over
function herPose(a, o) {
  if (a.kind === 'drink') {
    if (a.settle !== undefined && o < PICK0()) return ['her_idle', a.settle * clamp((PICK0() - o) / 10, 0, 1)];
    if (o < PICK0()) return a.prev ? runOut(a.prev, o / PICK0()) : ['her_idle', tri(o, PICK0() / 2)];
    const c = a.cup ?? 5;
    if (o < TOSS(c)) return [pickName(c), o - PICK0()];
    const u = o - TOSS(c), f = u < 4 ? u : u <= 8 ? 40 + (u - 4) : M.CREL + (u - 8) * 1.4;
    if (f <= 120) return ['her_toss', f];
    if (a.then) { S.her = { kind: 'react', clip: a.then, t0: S.t }; return [a.then, 0]; }
  }
  if (a.kind === 'react') { if (reactFrame(a) < 0) return ['her_idle', Math.max(0, Math.min(a.t0 - S.t, a.wait - (a.t0 - S.t), 30))]; if (reacting(a)) return [a.clip, reactFrame(a)]; }
  if (a.kind === 'laugh') { if (o < 70) return a.prev ? runOut(a.prev, o / 40) : ['her_idle', tri(o, 35)]; if (o <= 190) return ['her_laugh', o - 70]; }
  if (a.kind) S.her = idle('her');
  return ['her_idle', tri(S.t - S.her.t0, 60)];
}

const hitOf = th => M.REL + (th.T || M.T_SINK);
function bouncePath(n, T, to) { const B = [1150, 690], cut = Math.round(T * .46);        // off the table and up into the cup
  return n <= cut ? fired(M.P0, B, n / cut) : arc(B, to, 150, (n - cut) / (T - cut)); }

// ---------- GAME ON: plays the rounds the maths recorded, one step per frame ----------
function* wait(n) { for (let i = 0; i < n; i++) yield; }
function* card(c, n = 96) { c.t0 = S.t; S.card = c; if (c.title === 'GAME ON' || c.title === 'LAST ORDERS') snd('bonus'); else if (/\d/.test(c.title)) { snd('win_b'); snd('cheer', .8); } else if (c.title === 'CAUGHT CHEATING') snd('clink'); for (let i = 0; i < n && S.card; i++) yield; S.card = null; }
const say = (text, col = '#ffd24a') => { S.say = { text, col, t0: S.t }; };
const sunkDone = () => S.throwRound && S.throwRound.drunk;
function penaltyDrink(carry) {                                // she drinks the next cup with no throw (two cups, or caught cheating)
  const cup = nextCup(), then = HER_BONUS[7 - S.rack.have.length] || carry;
  S.throwRound = { t0: S.t - (M.REL + M.T_SINK + 41), sink: true, paid: true, spilt: true, cup };
  const still = S.her.kind === undefined || S.her.idle ? tri(S.t - S.her.t0, 60) : 0;   // ease out of the idle loop first
  setHer({ kind: 'drink', t0: S.t - PICK0() + 10, settle: still, speed: 1.7, cup, then });
}
function* restock() { if (S.party && S.rack && !S.rack.have.length && S.g.cups > 0) { yield* wait(10); S.rack.have = [0, 1, 2, 3].slice(0, S.g.cups); S.rack.t0 = S.t; say('NEW RACK', '#fff6e2'); yield* wait(20); } }
function* gameOn(b, bet, party, last) {
  const strip = () => [0, 1, 2, 3, 4].map(() => Array.from({ length: 40 }, () => 'JQKAJQKAPHTY'[(Math.random() * 12) | 0]));
  S.party = !!party; S.last = !!last;
  yield* card(last ? { title: 'LAST ORDERS', sub: 'SIX CUPS. EIGHT SPINS. BIGGER CUPS.', small: 'A stronger Game On: more balls, better aim.' } : party ? { title: 'AFTER PARTY', sub: 'FOUR BALLS. TEN CUPS. TEN SPINS.', small: 'The roof terrace, 2 a.m. Bigger prizes.' } : { title: 'GAME ON', sub: 'THREE BALLS. SIX CUPS. EIGHT SPINS.', small: 'Down in the games bar. Every ball on the reels is a throw.' }, 120);
  music(party ? 'music_party' : 'music_bonus'); S.rack = { have: [0, 1, 2, 3, 4, 5] }; S.spills = []; S.floor = []; S.thrown = 0; S.spill = false; S.cupGone = false; S.throwRound = null; S.rest = null;
  S.win = 0; S.shown = 0; S.info = false; S.g = { left: party ? 10 : 8, mult: party ? 3 : 2, cups: party ? 10 : 6 };
  let credited = 0; const pay = v => { S.win += v; S.bal += v; S.popAt = S.t; credited += v; };
  for (const sp of b.spins) {
    const s = S.spin = { r: { board: sp.board, lines: sp.lines, linePay: 0 }, t0: S.t, stops: [10, 13, 16, 19, 22], strip: strip(), done: false, bonus: true, bet };
    S.g.left = sp.left; yield* wait(30);
    for (const th of sp.throws) {
      while (busy()) yield;
      if (!th.cups) { throwBall({ sink: false }); yield* wait(M.REL + 20); say(S.g.cups ? 'MISS' : '', '#fff6e2'); yield* wait(190 - M.REL - 20); continue; }
      const bounce = th.cups === 2;
      throwBall({ sink: true, T: bounce ? 26 : 0 }); S.throwRound.pay = th.pay * bet; credited += th.pay * bet;
      if (th.fire) say('ON FIRE'); if (bounce) say('BOUNCE SHOT: TWO CUPS');
      yield* wait(hitOf(S.throwRound)); S.g.cups -= 1;
      while (!sunkDone()) yield; yield* restock();
      if (bounce) { const carry = S.her.then; S.her.then = null; while (S.her.kind === 'drink') yield; penaltyDrink(carry); S.g.cups -= 1; while (!sunkDone()) yield; yield* restock(); }
      yield* wait(16);
    }
    if (sp.caught) { yield* card({ title: 'CAUGHT CHEATING', sub: 'PENALTY CUP  +' + money(sp.caught * bet), small: 'She tried it on. She drinks.' }, 60);
      while (busy()) yield; penaltyDrink(); pay(sp.caught * bet); S.g.cups -= 1; while (!sunkDone()) yield; yield* restock(); }
    S.g.mult = sp.mult; s.pay = sp.linePay * bet; s.done = true; s.doneAt = S.t;
    if (sp.linePay) pay(sp.linePay * bet);
    yield* wait(sp.linePay ? Math.min(lineInfo(s) && s.winLen, 110) : 14);
  }
  while (busy()) yield;
  if (b.prize) { S.him = { kind: 'cheek', clip: 'him_cheek2', t0: S.t }; while (busy()) yield;   // his champion's bow, then the card
    yield* card({ title: 'LAST CUP', sub: 'SHE IS OUT OF CUPS  +' + money(b.prize * bet), small: 'The last cup prize.' }, 110); pay(b.prize * bet); }
  S.bal += b.total * bet - credited; S.win = b.total * bet;                      // the book's total is the last word
  yield* card({ total: true, title: money(b.total * bet), sub: (party ? 'AFTER PARTY: ' + (10 - Math.max(0, S.g.cups)) + ' OF 10 CUPS' : (last ? 'LAST ORDERS: ' : 'GAME ON: ') + (6 - Math.max(0, S.g.cups)) + ' OF 6 CUPS'), small: '' }, 150);
  music('music_base'); S.party = false; S.last = false; S.g = null; S.rack = null; S.floor = []; S.spills = []; S.spill = false; S.cupGone = false; S.throwRound = null; S.restock = S.t;
  S.him = idle('him'); S.her = idle('her'); S.spin.done = true; S.spin.doneAt = S.t - 99;
}

// ---------- a round ----------
function press() {
  if (S.info) { S.info = false; return; }
  if (S.card) { S.card = null; return; }
  if (S.bonus) return;
  const s = S.spin;
  if (s && !s.done) { s.skip = true; return; }
  if (s && (s.quickAt || s.cardAt)) return;                    // the round has a throw or a title card still to come
  if (S.him.kind === 'throw' && S.t - S.him.t0 < M.REL + M.T_SINK) return;
  if ((S.live || S.awaiting) && !S.free) return;                            // the server's round is still being fetched or shown
  if (NET.on && !S.free) { netRound('BASE', 1); return; }
  const bet = BETS[S.bet]; if (S.bal < bet && !S.free) return;
  const r = S.queue && S.queue.length ? S.queue.shift() : R.rounds[(Math.random() * R.rounds.length) | 0];
  if (!S.free) S.bal -= bet; S.free = false; S.win = 0; S.shown = 0;
  S.spin = { r, t0: S.t, bet, stops: [0, 1, 2, 3, 4].map(c => 20 + c * 4), strip: [0, 1, 2, 3, 4].map(() => Array.from({ length: 40 }, () => 'JQKAJQKAPHTY'[(Math.random() * 12) | 0])), done: false, thrown: false, wild: !r.shot };
  if (r.balls >= 2) { const at = r.board.map((x, i) => x.includes('B') ? i : -1).filter(i => i >= 0)[1];       // two down: the rest hang on
    for (let c = at + 1, extra = 0; c < 5; c++) { extra += 14; S.spin.stops[c] += extra; S.spin.tease = S.spin.tease ?? c; } }
  if (r.shot) throwBall({ target: r.shot });
}
// ---------- the server's rounds: play -> show the whole round -> end-round (only a paying round stays open) ----------
async function netRound(mode, costX) {
  const b = S.bet; if (S.awaiting || S.live) return;
  if (S.bal < BETS[b] * costX - 1e-9) { S.auto = false; netFail({ code: 'ERR_IPB' }); return; }
  S.awaiting = true;
  try {
    const res = await NET.play(mode, BETS[b]), round = NET.roundOf(res.round.state);
    S.bet = b; S.bal = res.balance.amount / NET.API; S.awaiting = false; round.mode = mode; S.queue = [round]; S.free = true; if (res.round.active) S.live = { ready: true };
    press();
  } catch (e) { S.awaiting = false; netFail(e); }
}
function netFail(e) { S.auto = false; const [title, sub] = NET.words(e); S.err = { title, sub, fatal: title === 'SESSION ENDED' }; }
function netWatch() {                                          // once every part of the round has been shown, close it and take the server's balance
  const w = S.live; if (w && w.open && !S.gate && !S.card) { S.queue = [w.open]; w.open = null; w.ready = true; S.free = true; press(); }
  if (NET.on && S.free && S.queue.length) press();             // the round arrived while something was still playing: start it now
  const l = S.live, s = S.spin, th = S.throwRound; if (!l || !l.ready || l.ending || !s || !s.done || s.quickAt || s.cardAt || S.bonus || S.card || S.queue.length) return;
  if (th && th.spin === s && th.sink && !th.paid) return;
  l.ending = true;
  const close = n => NET.end().then(r => { S.bal = r.balance.amount / NET.API; S.live = null; }).catch(e => { if (n < 3) setTimeout(() => close(n + 1), 800 * (n + 1)); else netFail(e); });
  close(0);
}
function errCard() {
  const port = PORT, cx = port ? 540 : 960, cy = port ? 960 : 540; g.save(); g.fillStyle = 'rgba(18,6,12,.8)'; g.fillRect(0, 0, port ? 1080 : 1920, port ? 1920 : 1080);
  if (IMG.panel) { const pw = port ? 1040 : 1100, ph = pw * IMG.panel.height / IMG.panel.width; g.drawImage(IMG.panel, cx - pw / 2, cy - ph / 2, pw, ph); }
  text(S.err.title, cx, cy - 20, 64, '#ffd24a', 'center', '#1a0d12'); text(S.err.sub, cx, cy + 45, 32, '#fff3d6', 'center', '#1a0d12'); if (!S.err.fatal) text('TAP TO CARRY ON', cx, cy + 115, 30, '#e8d8c8', 'center', '#1a0d12'); g.restore();
}
function buyGameOn(cost, pool0, mode, costX) {
  if (NET.on) { snd('deliver'); netRound(mode, costX); return; }
  snd('deliver');                                       // the bought round is a pre-decided Game On round (drawn by weight from the bought mode's pool)
  const pool = pool0 || R.rounds.filter(r => r.bonus); S.bal -= cost; S.free = true; S.queue = [Object.assign({}, pool[(Math.random() * pool.length) | 0], pool === R.buy.LAST_ORDERS && { mode: 'LAST_ORDERS' })]; press();
}
function resetRack() {
  if (S.rack) { S.rest = null; return; } if (S.cupGone || S.spill) { S.cupGone = false; S.spill = false; S.restock = S.t; } S.rest = null; }
function throwBall({ sink, target, T }) {
  resetRack();
  S.him = { kind: 'throw', sink: !!sink, t0: S.t, then: sink ? nextCheer() : null };
  const cup = nextCup();
  S.throwRound = { t0: S.t, sink, target, T, spin: S.spin, cup, ball: true };
  if (!sink) S.loose.push({ kind: target ? 'shot' : 'miss', t0: S.t + M.REL, hit: target && cellXY(...target[0]) });   // stays in the world until it leaves the screen
  const then = S.rack ? HER_BONUS[7 - S.rack.have.length] : HER_BASE[S.drinks % HER_BASE.length];
  if (sink) { if (!S.rack) S.drinks++; setHer({ kind: 'drink', ball: true, cup, then, t0: S.t + ((T || M.T_SINK) - M.T_SINK), speed: S.rack && S.rack.have.length < 6 ? 1.7 : 0 }); }
  else if (!target) setHer(S.misses++ % 2 ? { kind: 'react', clip: 'her_react1', t0: S.t + M.REL + 24, wait: M.REL + 24 } : { kind: 'laugh', t0: S.t });   // a miss: she laughs, or gives him the look
  else if (!(S.her.kind === 'react' && reacting(S.her))) S.her = idle('her');
}
const cellXY = (c, r) => { const [x0, y0, x1, y1] = M.reels, w = (x1 - x0) / 5, h = (y1 - y0) / 3; return [x0 + c * w + w / 2, y0 + r * h + h / 2]; };
function finish(s) {                                          // the reels' part of the round is known and shown
  s.done = true; s.doneAt = S.t; const r = s.r;
  S.win = r.linePay * s.bet; S.bal += S.win; if (S.win) S.popAt = S.t;
  if (r.quick !== undefined) s.quickAt = S.t + (r.linePay ? 20 : 8);
  if (r.balls >= 3) s.cardAt = S.t + 24;
  if (r.linePay >= 8 && r.quick === undefined && !r.shot) S.him = { kind: 'cheek', clip: nextCheer(), t0: S.t };
  else if (r.quick === undefined && !r.shot && !busy()) {                                // every ordinary round gets a reaction from one of them
    const n = S.spinsDone++; if (r.linePay) { if (n % 2) S.him = { kind: 'cheek', clip: nextCheer(), t0: S.t }; else S.her = { kind: 'react', clip: ['her_react2', 'her_react3'][(n >> 1) % 2], t0: S.t, wait: 0 }; }
    else if (n % 2) S.her = { kind: 'react', clip: ['her_react1', 'her_react3'][(n >> 1) % 2], t0: S.t, wait: 0 };
    else S.him = { kind: 'cheek', clip: 'him_drink', t0: S.t }; }                                     // a dead spin: he takes a sip, so one of them acts on EVERY spin
}
function sounds() {
  const s = S.spin, th = S.throwRound;
  if (s && !s.sf) { s.sf = { stops: [0, 0, 0, 0, 0], balls: 0, win: 0 }; snd('spin', .8); }
  if (s && !s.done && s.sf) { const o = S.t - s.t0; for (let c = 0; c < 5; c++) if (!s.sf.stops[c] && o >= s.stops[c]) { s.sf.stops[c] = 1; snd('rstop', .8, 1 + c * .04);
      if (s.r.board[c].includes('B')) { snd('ding', .9, 1 + .15 * s.sf.balls); s.sf.balls++; } } }
  if (s && s.done && s.sf && !s.sf.win) { s.sf.win = 1; const lp = s.r.linePay; if (lp > 0) { snd(lp >= 25 ? 'win_b' : lp >= 8 ? 'win_m' : 'win_s'); if (lp >= 25) snd('cheer', .7); else for (let i = 0; i < Math.min(5, 1 + (s.r.lines || []).length); i++) setTimeout(() => snd('coin', .8, 1 + i * .1), 150 + i * 120); } }
  if (th) { const o = S.t - th.t0, HIT = hitOf(th);
    if (!th.s2 && o >= HIT) { th.s2 = 1; if (th.sink) { snd('plop'); snd('popper', .7); setTimeout(() => snd('splash', .7), 140); } else { snd('bounce'); setTimeout(() => snd('cuphit', .6), 90); } } }
}
const VOICE = { her_react3: 'v_react3', him_cheek2: 'v_cheek2' };      // the sound that came with those two clips (a giggle; a throw and a kiss); the other clips' audio is music, so they stay silent
function voices() {
  [['him', S.him], ['her', S.her]].forEach(([w, o]) => { if (!o || o.vz === true) return; const v = VOICE[o.clip]; o.vz = true; if (v) o.vAt = o.t0 + (o.wait || 0) + (v === 'v_react3' ? 9 : 0); if (v) o.vName = v; });
  [S.him, S.her].forEach(o => { if (o && o.vName && S.t >= o.vAt) { snd(o.vName, .9, RATE); o.vName = null; } });
}
function update() {
  netWatch(); replayWatch(); voices();
  sounds(); const s = S.spin;
  if (S.bonus) { if (S.bonus.next().done) S.bonus = null; }
  else if (s) {
    const o = S.t - s.t0, last = s.stops[4];
    if (!s.done && s.skip && o < last) s.t0 = S.t - last;
    const hold = s.r.shot ? Math.max(last + 6, s.r.shot.length ? M.REL + M.T_SINK + 4 : 0) : last + 6;
    if (!s.done && S.t - s.t0 >= (s.skip && !s.r.shot ? last : hold)) finish(s);
    if (s.done && s.quickAt && S.t >= s.quickAt) { s.quickAt = 0; throwBall({ sink: s.r.quick > 0 }); S.throwRound.pay = s.r.quick * s.bet; }
    if (s.done && s.cardAt && S.t >= s.cardAt && S.loaded) { s.cardAt = 0; S.auto = false; S.bonus = gameOn(s.r.bonus, s.bet, s.r.balls >= 4, s.r.mode === 'LAST_ORDERS'); }
    const held = s.quickAt || s.cardAt || (S.him.kind === 'throw' && S.t - S.him.t0 < M.REL + M.T_SINK + 24) || (S.him.kind === 'cheek' && reacting(S.him));
    if (S.auto && s.done && !held && !S.card && S.t - s.doneAt > (s.r.win ? Math.min(lineInfo(s) && s.winLen + 6, 150) : 10)) autoPress();
  } else if (S.auto) autoPress();
  const th = S.throwRound;
  if (th) {
    const o = S.t - th.t0, HIT = hitOf(th);
    if (th.sink && o >= HIT && !th.paid) { th.paid = true; S.win += th.pay || 0; S.bal += th.pay || 0; S.popAt = S.t; }
    if (th.sink && o >= HIT + 12 && !th.spilt) { th.spilt = true; if (S.rack) S.spills.push(th.cup); else S.spill = true; }
    if (S.rack && th.sink) {                                  // the cup leaves the rack when her hand has it
      const took = S.her.kind === 'drink' && herO(S.her) - PICK0() >= M.grab[th.cup];
      if (took && !th.took) { th.took = true; S.rack.have = S.rack.have.filter(i => i !== th.cup); }
      if (S.her.kind === 'drink' && herO(S.her) >= TOSS(th.cup) + 22) th.drunk = true;
    } else if (th.sink && S.her.kind === 'drink' && herO(S.her) - PICK0() >= M.grab[5] && !th.took) { th.took = true; S.cupGone = true; }
  }
  const her = S.her;                                           // the empty leaves her hand once, then lives on its own
  if (her.kind === 'drink' && !her.launched) { const toss = herO(her) - (TOSS(her.cup ?? 5) + 8);
    if (toss >= 0) { her.launched = true; const spot = S.thrown++ % SPOTS.length; S.floor = S.floor.slice(-11).concat({ spot, t0: S.t, f0: toss, rate: her.speed || 1 });
      if (her.ball) S.loose.push({ kind: 'drop', t0: S.t + 3, from: thrownCup(4, spot).p }); } }     // the ball falls out of the empty
  S.loose = S.loose.filter(e => { const b = looseBall(e); return !b || (b.p[0] > -40 && b.p[0] < 1960); });
  S.shown += (S.win - S.shown) * .25; if (Math.abs(S.win - S.shown) < .005) S.shown = S.win;
}

function autoPress() {                                         // only as many rounds as were asked for
  if (S.autoLeft <= 0) { S.auto = false; return; } if (S.awaiting) return; const before = S.spin; press(); if (S.spin !== before || S.awaiting) S.autoLeft--;
}

// ---------- drawing ----------
const put = l => l && g.drawImage(IMG[l[0]], l[1], l[2]);
// the standing poses are pictures; every other clip is video (vid.js)
function person(who, clip, i) {
  if (clip === who + '_idle') { VID.still(who); return put(M.clips[clip][i]); }
  if (!VID.draw(g, who, clip, i)) put(M.clips[who + '_idle'][0]);
}
function ball(p, r = M.BR) { g.drawImage(IMG.ball, p[0] - r, p[1] - r, r * 2, r * 2); }
function shadow(x, y, rx, ry, a) { g.save(); g.filter = 'blur(3px)'; g.fillStyle = `rgba(20,8,4,${a})`; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill(); g.restore(); }
let SOCIAL = new URLSearchParams(location.search).get('social') === 'true' || new URLSearchParams(location.search).get('social') === '1';
const SOC = [[/BUY A BONUS/g, 'PLAY A FEATURE'], [/BUY BONUS/g, 'FEATURES'], [/\(BUY\)/g, '(FEATURE)'], [/\bBUY\b/g, 'PLAY'], [/\bBuy a\b/g, 'Play a'], [/\bbuy\b/gi, 'play'], [/\bBET\b/g, 'PLAY'], [/Play money only/g, 'Social play only'], [/\bbet\b/g, 'play'], [/\bpays\b/g, 'awards'], [/\bpay\b/gi, 'AWARD'], [/\bPAYTABLE\b/g, 'AWARDS'], [/\bCOST\b/g, 'PRICE'], [/\bmoney\b/gi, 'coins'], [/\bBought\b/gi, 'chosen']];
const soc = t => SOCIAL ? SOC.reduce((a, [r, v]) => a.replace(r, v), String(t)) : t;
function text(s, x, y, size, col = '#fff', align = 'center', edge = '#1a0d12') {
  s = soc(s);
  g.font = `${size}px Anton`; g.textAlign = align; g.textBaseline = 'middle'; g.lineJoin = 'round';
  if (edge) { g.strokeStyle = edge; g.lineWidth = Math.max(4, size * .14); g.strokeText(s, x, y); }
  g.fillStyle = col; g.fillText(s, x, y);
}
const sizeFor = (s, size, maxW) => { g.font = `${size}px Anton`; const w = g.measureText(soc(s)).width; return w > maxW ? size * maxW / w : size; };   // the largest size up to `size` that fits
// money in a painted pill: centred on the digits' own height (the font's 'middle' sits low)
function inPill(s, x, cy, size) { g.font = `${size}px Anton`; g.textBaseline = 'middle'; const m = g.measureText('0123456789'); text(s, x, cy + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2, size, '#fff', 'center', null); }
function star(x, y, r, rot, a) {                              // a cel-shaded four-point glint: gold, inked, flies out and fades
  g.save(); g.translate(x, y); g.rotate(rot); g.globalAlpha = a; g.beginPath();
  for (let i = 0; i < 8; i++) { const q = i * Math.PI / 4, rr = i % 2 ? r * .34 : r; g.lineTo(Math.cos(q) * rr, Math.sin(q) * rr); }
  g.closePath(); g.fillStyle = '#ffe27a'; g.fill(); g.lineWidth = 3; g.lineJoin = 'round'; g.strokeStyle = INK; g.stroke(); g.restore();
}
function burst(cx, cy, lt, seed) {                              // three bursts per win, on the three hops
  [8, 24, 40].forEach((b, n) => { const age = lt - b; if (age < 0 || age > 15) return;
    for (let i = 0; i < 6; i++) { const q = (i / 6 + seed * .13 + n * .08) * Math.PI * 2, d = 38 + age * 4.2 + (i % 2) * 14;
      star(cx + Math.cos(q) * d, cy - 14 + Math.sin(q) * d * .8, 11 - age * .45 + (i % 3) * 2, q + age * .15, 1 - age / 15); } });
}
let SY = null;                                                // painted symbols: a tile + an animated object (a/sym.json), idle = frame 0, win = frames 0..60
function nine(im, x, y, w, h, bs, bd, bt = bs, bdt = bd) {         // stretch a frame to any size, corners kept
  const W = im.width, H = im.height, xs = [0, bs, W - bs, W], ys = [0, bt, H - bs, H], xd = [x, x + bd, x + w - bd, x + w], yd = [y, y + bdt, y + h - bd, y + h];
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) g.drawImage(im, xs[i], ys[j], xs[i + 1] - xs[i], ys[j + 1] - ys[j], xd[i], yd[j], xd[i + 1] - xd[i], yd[j + 1] - yd[j]); }
const TILEOF = { Y: 1, H: 5, P: 3, T: 4, W: 0, B: 2, A: 6, K: 6, Q: 6, J: 6 };
function tile(sym, x, y, w, h, k = 1, ph = 0) {
  if (sym === 'B') {                                           // the scatter ball is alive: it hops with squash and stretch, a bright glint rolls across it, and it pops when it lands on the reels
    const t = S.t / 24, pop = ph > 0 ? 1 + .16 * Math.sin(Math.min(ph, 20) / 20 * Math.PI) : 1, seed = x * .013 + y * .021, cyc = ((t * .7 + seed) % 1 + 1) % 1, hop = cyc < .45 ? Math.sin(cyc / .45 * Math.PI) : 0,
      land = cyc > .45 && cyc < .6 ? Math.sin((cyc - .45) / .15 * Math.PI) : 0, sx = 1 + .1 * land - .05 * hop, sy = 1 - .12 * land + .08 * hop, sz = 138 * pop;
    g.save(); g.translate(x, y + 30 - 16 * hop); g.scale(k, k); g.fillStyle = 'rgba(0,0,0,' + (.28 - .12 * hop) + ')'; g.beginPath(); g.ellipse(0, 46 + 16 * hop, 44 - 8 * hop, 9 - 2 * hop, 0, 0, 7); g.fill();
    g.translate(0, -30); g.scale(sx, sy); g.rotate(.06 * Math.sin(t * 1.6 + seed * 3)); g.drawImage(IMG.scatter, -sz / 2, -sz / 2, sz, sz);
    const gl = ((t * .45 + seed * 2) % 1 + 1) % 1; if (gl < .3) { const u = gl / .3; g.save(); g.beginPath(); g.arc(0, 0, sz * .44, 0, 7); g.clip(); g.globalCompositeOperation = 'lighter'; g.rotate(.7);
      const gx = -sz * .6 + u * sz * 1.2, gr = g.createLinearGradient(gx - 22, 0, gx + 22, 0); gr.addColorStop(0, 'rgba(255,250,220,0)'); gr.addColorStop(.5, 'rgba(255,250,220,.7)'); gr.addColorStop(1, 'rgba(255,250,220,0)'); g.fillStyle = gr; g.fillRect(gx - 24, -sz, 48, 2 * sz); g.restore(); }
    g.restore(); return; }
  const d = SY[sym]; g.save(); g.translate(x, y); g.scale(k, k);
  if (d.tile) g.drawImage(IMG[d.tile], -d.tw / 2, -d.tw / 2, d.tw, d.tw);
  const n = d.frames.length, i = ((Math.round(ph) % n) + n) % n, im = IMG[d.frames[i]] || IMG[d.frames[0]];
  const TW = d.tw || 200, hi = 'YTHPW'.includes(sym) && ph <= 0, t = S.t / 24, seed = x * .013 + y * .021;           // idle life: the high symbols breathe, a glint crosses their tile now and then, the wild glows
  if (hi) { const br = 1 + .02 * Math.sin(t * 2.2 + seed); g.translate(0, d.oy + d.h / 2 + 0); g.scale(br, br); g.translate(0, -(d.oy + d.h / 2)); }
  if (hi && sym === 'W') { g.save(); g.globalCompositeOperation = 'lighter'; const r = TW * (.55 + .04 * Math.sin(t * 3 + seed)), gr = g.createRadialGradient(0, 0, 10, 0, 0, r); gr.addColorStop(0, 'rgba(255,205,90,.38)'); gr.addColorStop(1, 'rgba(255,205,90,0)'); g.fillStyle = gr; g.fillRect(-r, -r, 2 * r, 2 * r); g.restore(); }
  g.drawImage(im, d.ox, d.oy, d.w, d.h);
  if (hi) { const cyc = (t * .32 + seed) % 1; if (cyc < .28) { const u = cyc / .28, hw = TW / 2 * .92; g.save(); g.beginPath(); g.roundRect(-hw, -hw, 2 * hw, 2 * hw, 18); g.clip(); g.globalCompositeOperation = 'lighter'; g.rotate(.6);
      const gx = -TW + u * 2 * TW, gr = g.createLinearGradient(gx - 36, 0, gx + 36, 0); gr.addColorStop(0, 'rgba(255,240,200,0)'); gr.addColorStop(.5, 'rgba(255,240,200,.55)'); gr.addColorStop(1, 'rgba(255,240,200,0)'); g.fillStyle = gr; g.fillRect(gx - 40, -TW, 80, 2 * TW); g.restore(); } }
  g.restore();
}
const FLASH = 56, LCOL = ['#d9382c', '#2e6fb7', '#e0a21b', '#3a8f55', '#8a45a8', '#e0702a'];
const PAYS = { J: [.3, .8, 2], Q: [.3, .8, 2], K: [.4, 1.2, 3], A: [.4, 1.2, 3], P: [.8, 2, 6], H: [1, 3, 9], T: [1.5, 4.5, 15], Y: [2, 8, 40], W: [2, 8, 40] };
function lineInfo(s) {                                        // every winning line of the round: its cells, its share of the win, how long the show lasts
  if (s.L) return s.L; const r = s.r, tot = s.pay ?? r.linePay * s.bet; s.L = [];
  r.lines.forEach((cells, i) => { let sym = null; cells.forEach(([c, row]) => { const b = r.board[c][row]; if (!sym && b !== 'W') sym = b; });
    let v = PAYS[sym || 'W'][cells.length - 3]; if (r.cap && cells.some(([c, row]) => c === r.cap[0] && row === r.cap[1])) v *= r.cap[2]; s.L.push({ cells, v, col: LCOL[i % LCOL.length] }); });
  const sum = s.L.reduce((a, l) => a + l.v, 0) || 1; s.L.forEach(l => { l.pay = tot * l.v / sum; });
  s.LT = s.L.length > 4 ? 40 : FLASH; s.winLen = FLASH + (s.L.length > 1 ? s.LT * s.L.length : 0); return s.L;
}
function payline(l, x0, y0, w, h, u, plaque, a = 1, ghost = 0) {   // ghost 0..1: once traced, the line steps back so the symbols' own animation reads
  const pts = l.cells.map(([c, r]) => [x0 + c * w + w / 2, y0 + r * h + h / 2]), t = S.t / 3;
  g.save(); g.globalAlpha = a * (1 - .72 * ghost); g.lineCap = 'round'; g.lineJoin = 'round';
  const upto = Math.max(1, u * (pts.length - 1)); g.beginPath(); g.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length && i <= Math.ceil(upto); i++) { const f = Math.min(1, upto - i + 1), q = pts[i - 1], p = pts[i], m = [lerp(q[0], p[0], f), lerp(q[1], p[1], f)];
    g.quadraticCurveTo((q[0] + m[0]) / 2, (q[1] + m[1]) / 2 + 5 * Math.sin(t + i), m[0], m[1]); }
  g.strokeStyle = '#1a0d12'; g.lineWidth = 19; g.stroke(); g.strokeStyle = '#fff3d6'; g.lineWidth = 13; g.stroke(); g.strokeStyle = l.col; g.lineWidth = 8; g.stroke();
  pts.forEach((p, i) => { if (i <= upto && !ghost) { g.fillStyle = '#1a0d12'; g.beginPath(); g.arc(p[0], p[1], 15, 0, 7); g.fill(); g.fillStyle = l.col; g.beginPath(); g.arc(p[0], p[1], 9, 0, 7); g.fill(); } });
  g.globalAlpha = a; if (plaque && u >= 1) { const e = pts[pts.length - 1], k = 1 + .12 * Math.max(0, 1 - (S.t - plaque) / 6), px = e[0] + w * .42, py = e[1];
    g.translate(px, py); g.scale(k, k); const wd = l.pay >= 100 ? 150 : 128; g.fillStyle = l.col; g.strokeStyle = INK; g.lineWidth = 5; g.beginPath(); g.roundRect(-wd / 2, -30, wd, 60, 16); g.fill(); g.stroke();
    g.strokeStyle = CREAM; g.lineWidth = 3; g.beginPath(); g.roundRect(-wd / 2 + 6, -24, wd - 12, 48, 11); g.stroke(); text('$' + l.pay.toFixed(2), 0, 3, 38, '#fff6e2'); }
  g.restore();
}
function reels() {
  const [x0, y0, x1, y1] = M.reels, w = (x1 - x0) / 5, h = (y1 - y0) / 3, s = S.spin;
  g.save(); g.beginPath(); g.rect(x0, y0, x1 - x0, y1 - y0); g.clip(); g.fillStyle = '#120c18'; g.fillRect(x0, y0, x1 - x0, y1 - y0);
  const win = new Set(); if (s && s.done) s.r.lines.forEach(l => l.forEach(([c, r]) => win.add(c + ',' + r)));
  let cur = null, e = 0, seg = 0; if (s && s.done && win.size) { const L = lineInfo(s); e = S.t - s.doneAt; if (L.length > 1 && e >= FLASH) { const i = Math.floor((e - FLASH) / s.LT); if (i < L.length) { cur = L[i]; seg = e - FLASH - i * s.LT; } } }
  const curSet = new Set(cur ? cur.cells.map(([c, r]) => c + ',' + r) : []), spd = 56 / (s && s.LT || FLASH);
  for (let c = 0; c < 5; c++) {
    const o = s ? S.t - s.t0 : 999, stop = s ? s.stops[c] : 0;
    for (let r = 0; r < 3; r++) { const lit = win.size && s.done && win.has(c + ',' + r) && (!cur || curSet.has(c + ',' + r));   // each cell sits on its own plate; winners light up
      const settled = s ? S.t - s.t0 >= s.stops[c] : true, sy = settled ? (s ? s.r.board[c][r] : 'QHAKTYPJQKHAQTJ'.slice(c * 3, c * 3 + 3)[r]) : 'A';
      if (!(s && o < stop)) nine(IMG['t' + (TILEOF[sy] ?? 6)], x0 + c * w + 4, y0 + r * h + 4, w - 8, h - 8, 44, Math.min(26, w * .13));
      if (lit) { const pl = .6 + .4 * Math.sin(S.t / 3.2 + c + r); g.save(); g.shadowColor = '#ffd24a'; g.shadowBlur = 26 * pl; g.strokeStyle = 'rgba(255,226,140,' + (.55 + .4 * pl) + ')'; g.lineWidth = 6;
        g.beginPath(); g.roundRect(x0 + c * w + 6, y0 + r * h + 6, w - 12, h - 12, 20); g.stroke(); g.shadowBlur = 0; g.globalCompositeOperation = 'lighter'; g.fillStyle = 'rgba(255,200,90,' + .1 * pl + ')'; g.beginPath(); g.roundRect(x0 + c * w + 12, y0 + r * h + 12, w - 24, h - 24, 14); g.fill(); g.restore(); }
      else if (win.size && s && s.done) { g.fillStyle = 'rgba(10,6,16,.5)'; g.beginPath(); g.roundRect(x0 + c * w + 6, y0 + r * h + 6, w - 12, h - 12, 20); g.fill(); } }
    const board = s ? s.r.board[c] : 'QHAKTYPJQKHAQTJ'.slice(c * 3, c * 3 + 3);
    if (s && s.tease !== undefined && c >= s.tease && o < stop && o >= s.stops[s.tease - 1]) { g.fillStyle = '#ffd24a'; g.fillRect(x0 + c * w, y0, w, y1 - y0); }
    if (o < stop) {
      const pos = o * .55 + c * 7, base = Math.floor(pos), fr = pos - base;
      g.save(); g.beginPath(); g.rect(x0 + c * w, y0, w, y1 - y0); g.clip();                     // spinning: each symbol travels on its own plate, never outside its reel
      for (let r = -1; r < 3; r++) { const sy2 = s.strip[c][((base - r) % 40 + 40) % 40]; nine(IMG['t' + (TILEOF[sy2] ?? 6)], x0 + c * w + 4, y0 + (r + fr) * h + 4, w - 8, h - 8, 44, Math.min(26, w * .13)); tile(sy2, x0 + c * w + w / 2, y0 + (r + fr) * h + h / 2, w, h); }
      g.restore();
    } else {
      const bounce = s && o < stop + 5 ? 16 * Math.sin((o - stop) / 5 * Math.PI) : 0;
      for (let r = 0; r < 3; r++) {
        let sym = board[r];
        const shot = s && s.r.shot ? s.r.shot.findIndex(([a, b]) => a === c && b === r) : -1;
        const hitAt = shot >= 0 ? s.t0 + M.REL + M.T_SINK + shot * 3 : null;
        if (hitAt !== null && sym === 'W' && S.t < hitAt) sym = 'JQKAPHTY'[(c * 3 + r) % 8];
        const key = c + ',' + r, on = win.has(key), pulse = hitAt !== null && S.t >= hitAt && S.t < hitAt + 8 ? 1.22 - (S.t - hitAt) * .027 : 1;
        let ph = 0, al = 1;
        if (s && sym === 'K' && o >= stop && o < stop + 57 && !win.size) ph = o - stop;                      // the disco ball glimmers as it lands
        if (win.size && s.done) { if (!on) al = .42; else if (cur) { if (curSet.has(key)) ph = Math.max(0, seg - 2 * cur.cells.findIndex(([a]) => a === c)) * spd; else al = .55; } else if (e < FLASH) ph = Math.max(0, e - c) * spd; }
        g.globalAlpha = al; const big = on && ph > 0 && ph < 56 ? 1 + (sym === 'J' ? .5 : sym === 'Q' ? .12 : .15) * Math.sin(ph / 56 * Math.PI) ** .7 : 1;   // a winning symbol swells up out of its block so the pop, steam and glints read
        tile(sym, x0 + c * w + w / 2, y0 + r * h + h / 2 + bounce, w, h, pulse * big * (PORT ? 1.22 : 1), ph); g.globalAlpha = 1;
        if (on && ph > 0 && ph < 56) burst(x0 + c * w + w / 2, y0 + r * h + h / 2, ph, c * 3 + r);
        if (s && s.done && s.r.cap && s.r.cap[0] === c && s.r.cap[1] === r) { const bx = x0 + c * w + w - 40, by = y0 + r * h + 38;
          g.fillStyle = '#c8202c'; g.beginPath(); g.arc(bx, by, 36, 0, 7); g.fill(); g.lineWidth = 6; g.strokeStyle = '#ffe9b0'; g.stroke(); text('x' + s.r.cap[2], bx, by + 2, 38); }
      }
    }
    if (c) { g.fillStyle = '#96785a'; g.fillRect(x0 + c * w - 2, y0, 4, y1 - y0); }
  }
  g.restore();
  if (s && s.done && win.size) { const L = lineInfo(s), one = L.length === 1;
    const ghost = t => clamp((t - 12) / 6, 0, 1);
    if (cur) payline(cur, x0, y0, w, h, Math.min(1, seg / 8), s.doneAt + FLASH + Math.floor((e - FLASH) / s.LT) * s.LT, 1, ghost(seg));
    else if (e < FLASH) L.forEach(l => payline(l, x0, y0, w, h, Math.min(1, e / 8), one ? s.doneAt : 0, one ? 1 : .8, ghost(e)));
    else if (one) payline(L[0], x0, y0, w, h, 1, s.doneAt, 1, 1); }
}
// ---------- Game On rack: separate cups, each stays where it is until she takes it ----------
function cupShadow(x, y, rx) { const [n, , oy] = M.cupfull, k = rx / M.cups[5][2]; shadow(x, y + (IMG[n].height + oy) * k - 6 * k, rx * .95, 9 * k, .38); }
function cupAt(x, y, rx, low) { const [n, ox, oy] = low ? M.cuplow : M.cupfull, k = rx / M.cups[5][2];
  cupShadow(x, y, rx); g.drawImage(IMG[n], x + ox * k, y + oy * k, IMG[n].width * k, IMG[n].height * k); }
function splashCup(c, hit) {                                  // hit = frames since the ball went in: the whole painted cup, as animated
  if (hit >= M.splash.length) return cupAt(M.cups[c][0], M.cups[c][1], M.cups[c][2], true);
  cupShadow(...M.cups[c].slice(0, 3)); atCup(c, () => put(M.splash[hit]));
}
function rackCups() {                                         // back to front
  const th = S.throwRound, hit = th && th.sink && th.ball ? Math.round(S.t - th.t0 - hitOf(th)) : -1;
  S.rack.have.slice().sort((a, b) => M.cups[a][1] - M.cups[b][1]).forEach(i => {
    if (th && th.cup === i && hit >= 0) splashCup(i, hit);
    else cupAt(M.cups[i][0], M.cups[i][1], M.cups[i][2]);
  });
}
function ballState() {                                        // the ball on its way into a cup
  const th = S.throwRound; if (!th || !th.sink) return null;
  const o = S.t - th.t0, HIT = hitOf(th), f = o - M.REL, into = mouth(th.cup);
  if (f < 0 || o >= HIT) return null;
  if (th.T) return { p: bouncePath(f, th.T, into), ground: M.floor[1], f, path: n => bouncePath(n, th.T, into) };
  return { p: fired(M.P0, into, f / M.T_SINK), ground: f / M.T_SINK > .6 ? M.floor[1] : null, f, path: n => fired(M.P0, into, n / M.T_SINK) };
}
// every other ball: flies, lands, then rolls until it is off the screen. layer: back (behind the table), mid (behind the characters), front
function looseBall(e) {
  const f = S.t - e.t0; if (f < 0) return null;
  if (e.kind === 'miss') {
    const N = M.miss.reduce((n, m) => n + m[0], 0);
    if (f < N) { const m = missBall(f); return { p: m.p, ground: m.ground, f, layer: f < M.miss[0][0] ? 'front' : 'mid', path: n => missBall(n).p }; }
    const end = M.miss[M.miss.length - 1][1]; return { p: [end[0] - 7 * (f - N), end[1]], ground: M.floor[0], f, layer: 'mid' };
  }
  if (e.kind === 'shot') {                                    // into the TV, then down behind the table, farther back than the empties
    if (f < M.T_SINK) return { p: fired(M.P0, e.hit, f / M.T_SINK), ground: null, f, layer: 'front', path: n => fired(M.P0, e.hit, n / M.T_SINK) };
    const y = FLOOR_C - 75, x = e.hit[0] - 90, u = (f - M.T_SINK) / 22;
    return u < 1 ? { p: arc(e.hit, [x, y], 70, u), ground: null, f, layer: 'back' } : { p: [x - 9 * (f - M.T_SINK - 22), y], ground: y, f, layer: 'back' };
  }
  const [x0, y0] = e.from, low = FLOOR_C - 16, T = (7 + Math.sqrt(49 + 4.8 * (low - y0))) / 2.4;       // out of the thrown cup, back to the left: it drops BEHIND the table with the cup, hops on the far floor and rolls away
  if (f < T) return { p: [x0 - 3 * f, y0 - 7 * f + 1.2 * f * f], ground: null, f, layer: 'floor' };
  const g2 = f - T, hop = (from, len, h) => g2 >= from && g2 < from + len ? h * 4 * ((g2 - from) / len) * (1 - (g2 - from) / len) : 0;
  return { p: [x0 - 3 * T - 9 * g2, low - hop(0, 14, 40) - hop(14, 8, 12)], ground: low, f, layer: 'floor' };
}
function drawBall(bs) {
  if (bs.ground) { const k = clamp(1 - Math.max(0, bs.ground - bs.p[1]) / 330, 0, 1); shadow(bs.p[0], bs.ground + M.BR, 7 + 11 * k, 2 + 4 * k, .2 + .42 * k); }
  if (bs.f === 0) return;
  if (bs.path && bs.f > 1) { const was = bs.path(bs.f - 1), dx = was[0] - bs.p[0], dy = was[1] - bs.p[1];
    if (Math.hypot(dx, dy) > 40) for (let k = 30; k > 0; k--) { const q = k / 30; g.fillStyle = `rgba(255,246,235,${.13 * (1 - q) + .012})`;
      g.beginPath(); g.arc(bs.p[0] + dx * q * .75, bs.p[1] + dy * q * .75, (M.BR - 3) * (1 - .55 * q), 0, 7); g.fill(); } }
  ball(bs.p, M.BR + 6 * Math.max(0, 1 - bs.f / 6));
}
const BALLS_IN = [[.08, .0, 1.0], [.9, .9, .8], [.2, 1.7, .6], [.8, 2.6, 1.1], [.5, 3.4, .5]];   // where, when and how big the loose balls fall
function gateCard(prog, fade = 1) {                             // the entrance: the party room, the pair, the logo dropping in; a tap starts (and unlocks sound)
  const W = PORT ? 1080 : 1920, H = PORT ? 1920 : 1080, bg = IMG[PORT ? 'sp_bg_p' : 'sp_bg_l'], cast = IMG.sp_cast, logo = IMG.sp_logo;
  const T = performance.now() / 1000; if (!S.gate0 && bg && cast && logo) S.gate0 = T; const t = S.gate0 ? T - S.gate0 : 0;
  const back = u => { u = clamp(u, 0, 1) - 1; return 1 + u * u * (2.7 * u + 1.7); }, out = u => 1 - (1 - clamp(u, 0, 1)) ** 3;   // overshoot and ease
  g.save(); g.globalAlpha = fade; g.fillStyle = '#150a12'; g.fillRect(0, 0, W, H);
  if (!bg || !cast || !logo) { g.restore(); return; }
  const z = 1.035 + .025 * Math.sin(t * .35); g.drawImage(bg, W / 2 - W * z / 2, H / 2 - H * z / 2, W * z, H * z);
  g.save(); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 3; i++) { const x = W * (.2 + .3 * i), y = H * .05, r = W * (PORT ? .42 : .24), a = .1 + .07 * Math.sin(t * 2.2 + i * 2.1), l = g.createRadialGradient(x, y, 0, x, y, r);
    l.addColorStop(0, `rgba(255,190,90,${a})`); l.addColorStop(1, 'rgba(255,190,90,0)'); g.fillStyle = l; g.fillRect(x - r, 0, r * 2, y + r); } g.restore();   // the string lights breathe
  const cw = PORT ? 1150 : 1000, ch = cw * cast.height / cast.width, cx = PORT ? W / 2 : 1385, up = back((t - .05) / .7), br = 1 + .006 * Math.sin(t * 2.4);
  g.save(); g.translate(cx, H + 14 + (1 - up) * ch * .6); g.scale(1, br); g.globalAlpha = fade * clamp(t * 4, 0, 1); g.drawImage(cast, -cw / 2, -ch, cw, ch); g.restore();
  const shade = g.createLinearGradient(0, H - 420, 0, H); shade.addColorStop(0, 'rgba(12,3,10,0)'); shade.addColorStop(1, 'rgba(12,3,10,.85)'); g.fillStyle = shade; g.fillRect(0, H - 420, W, 420);
  const lw = PORT ? 850 : 850, lh = lw * logo.height / logo.width, lx = PORT ? W / 2 : 480, ly = PORT ? 48 : 120, d = back((t - .35) / .65);
  g.save(); g.translate(lx, ly + lh / 2 - (1 - d) * (ly + lh + 80)); g.rotate(Math.sin(t * 1.5) * .014); const p = 1 + .012 * Math.sin(t * 3); g.scale(p, p); g.globalAlpha = fade * clamp((t - .35) * 6, 0, 1);
  g.drawImage(logo, -lw / 2, -lh / 2, lw, lh);
  const sh = ((t - 1.3) % 3) / .8; if (sh >= 0 && sh <= 1) {      // a gleam runs across the lettering
    const c = S.gleam || (S.gleam = document.createElement('canvas')); if (c.width !== logo.width) { c.width = logo.width; c.height = logo.height; }
    const q = c.getContext('2d'), x = -c.width * .4 + sh * c.width * 1.8; q.globalCompositeOperation = 'source-over'; q.clearRect(0, 0, c.width, c.height); q.drawImage(logo, 0, 0); q.globalCompositeOperation = 'source-in';
    const l = q.createLinearGradient(x - 110, 0, x + 110, 90); l.addColorStop(0, 'rgba(255,255,255,0)'); l.addColorStop(.5, 'rgba(255,255,245,.75)'); l.addColorStop(1, 'rgba(255,255,255,0)'); q.fillStyle = l; q.fillRect(0, 0, c.width, c.height);
    g.globalCompositeOperation = 'lighter'; g.drawImage(c, -lw / 2, -lh / 2, lw, lh); g.globalCompositeOperation = 'source-over'; }
  g.restore();
  if (t > 1) [[-.47, -.34, 0], [.46, -.42, .9], [.4, .12, 1.8], [-.42, .2, 2.5]].forEach(([dx, dy, o]) => { const u = ((t - 1 + o) % 3.2) / .7; if (u < 1) star(lx + dx * lw, ly + lh / 2 + dy * lh, 34 * Math.sin(u * Math.PI), u * 1.6, fade); });
  if (IMG.ball) BALLS_IN.forEach(([x, at, k]) => { const u = (t - at) % 4.6; if (u < 0 || t < at) return; const r = 40 * k, floor = H - 260, fall = Math.sqrt(2 * (floor + 80) / 2600);   // balls drop, bounce twice and roll off
    let y, v = u - fall; if (v < 0) y = -80 + 1300 * u * u; else { let h = 300 * k, hop = 2 * Math.sqrt(2 * h / 2600); while (v > hop && h > 20) { v -= hop; h *= .45; hop = 2 * Math.sqrt(2 * h / 2600); } y = floor - (h > 20 ? h - 1300 * (v - hop / 2) ** 2 : 0); }
    g.save(); g.globalAlpha = fade * clamp((3.6 - u) / .5, 0, 1); g.translate(x * W + Math.max(0, u - fall) * 90 * (x < .5 ? -1 : 1), y); g.rotate(u * 5); g.drawImage(IMG.ball, -r, -r, r * 2, r * 2); g.restore(); });
  const bx = PORT ? W / 2 : 480, by = PORT ? 1760 : 930, bw = 620;
  if (prog < 1) { if (IMG.b_pill) { g.save(); const h = 84, im = IMG.b_pill, c0 = im.height * .5, c1 = c0 * h / im.height; g.drawImage(im, 0, 0, c0, im.height, bx - bw / 2, by - h / 2, c1, h); g.drawImage(im, c0, 0, im.width - c0 * 2, im.height, bx - bw / 2 + c1 - 1, by - h / 2, bw - c1 * 2 + 2, h); g.drawImage(im, im.width - c0, 0, c0, im.height, bx + bw / 2 - c1, by - h / 2, c1, h);
      g.fillStyle = '#ffd24a'; g.beginPath(); g.roundRect(bx - bw / 2 + 34, by - 14, Math.max(28, (bw - 68) * prog), 28, 14); g.fill(); g.restore(); } }
  else if (IMG.ui_red) { const k = 1 + .045 * Math.sin(t * 5); g.save(); g.translate(bx, by); g.scale(k, k); plate('ui_red', 'TAP TO PLAY', -bw / 2, -68, bw, 136, 72); g.restore(); }
  text(NET.on ? '18+. Please play responsibly.' : 'Test build. Play money only. 18+', bx, H - 34, 30, '#f2e2d2', 'center', INK); g.restore();
}

// ---------- Bet Replay: ?replay=1&mode=BASE|GAME_ON|LAST_ORDERS|AFTER_PARTY&bet=1&id=N plays one stored book round, with Engine's replay panel before and after ----------
const RPN = { BASE: 'BASE GAME', GAME_ON: 'GAME ON', LAST_ORDERS: 'LAST ORDERS', AFTER_PARTY: 'AFTER PARTY' };
function replayInit() {
  const mode = Q.get('mode') && RPN[Q.get('mode')] ? Q.get('mode') : 'BASE', bet = +(Q.get('bet') || 1), pool = mode === 'BASE' ? R.rounds : R.buy[mode], id = (+(Q.get('id') || 0)) % pool.length, rd = Object.assign({}, pool[id], { mode });
  const cost = mode === 'BASE' ? 1 : R.prices[mode], pay = Math.round(((rd.win || 0) + (rd.bonus ? rd.bonus.total : 0)) * 100) / 100;
  S.rp = { mode, bet, cost, round: rd, pay, phase: 'panel', again: false }; S.bet = Math.max(0, BETS.indexOf(bet));
}
function netReplay(r) {                                       // Engine's replay: the same panel, fed by the server's stored round
  const p = NET.replayParams; S.rp = { mode: RPN[p.mode] ? p.mode : 'BASE', bet: p.amount, cost: r.costMultiplier || 1, round: Object.assign(NET.roundOf(r.state), { mode: RPN[p.mode] ? p.mode : 'BASE' }), pay: r.payoutMultiplier, phase: 'panel', again: false };
  if (!BETS.includes(p.amount)) { BETS.push(p.amount); BETS.sort((a, c) => a - c); } S.bet = BETS.indexOf(p.amount); S.bal = 0;
}
function replayCard() {
  const k = PORT ? .72 : 1, r = S.rp; g.save(); g.fillStyle = 'rgba(18,6,12,.78)'; g.fillRect(0, 0, PORT ? 1080 : 1920, PORT ? 1920 : 1080); g.translate(PORT ? 540 : 960, PORT ? 960 : 540); g.scale(k, k);
  const T = (t, x, y, sz, c, al = 'center') => { g.font = sz + 'px Anton, Impact, sans-serif'; g.textAlign = al; g.textBaseline = 'alphabetic'; g.lineJoin = 'round'; g.lineWidth = sz / 9; g.strokeStyle = '#1a0a12'; t = soc(t); g.strokeText(t, x, y); g.fillStyle = c; g.fillText(t, x, y); };
  if (IMG.panel) { const pw = 1500, ph = pw * IMG.panel.height / IMG.panel.width; g.drawImage(IMG.panel, -pw / 2, -ph / 2 - 20, pw, ph); }
  T(SOCIAL ? 'REPLAY' : 'BET REPLAY', 0, -150, 84, '#ffd24a');
  const L = SOCIAL ? ['MODE', 'PLAY AMOUNT', 'PLAY MULTIPLIER', 'TOTAL PLAY', 'WIN MULTIPLIER', 'TOTAL WIN'] : ['MODE', 'BASE BET', 'COST MULTIPLIER', 'TOTAL BET COST', 'PAYOUT MULTIPLIER', 'TOTAL WIN'];
  const rows = [RPN[r.mode], money(r.bet), r.cost + 'x', money(r.bet * r.cost), r.pay + 'x', money(r.bet * r.pay)].map((v, i) => [L[i], v]);
  rows.forEach(([a, b], i) => { const y = -88 + i * 44; T(a, -430, y, 34, '#e8d8c8', 'left'); T(b, 430, y, 38, i === 5 ? '#ffd24a' : '#fff3d6', 'right'); });
  g.fillStyle = '#c8202c'; g.strokeStyle = '#1a0d12'; g.lineWidth = 6; g.beginPath(); g.roundRect(-190, 190, 380, 76, 24); g.fill(); g.stroke(); T(r.again ? 'PLAY AGAIN' : 'START REPLAY', 0, 246, 46, '#fff3d6'); T(SOCIAL ? 'This is a replay of a previous round.' : 'This is a replay of a previous round. No bets will be placed.', 0, 312, 28, '#e8d8c8'); g.restore();
}
function replayTap(x, y) {
  const k = PORT ? .72 : 1, lx = (x - (PORT ? 540 : 960)) / k, ly = (y - (PORT ? 960 : 540)) / k, r = S.rp;
  if (r.phase === 'playing' || !(lx > -190 && lx < 190 && ly > 190 && ly < 266)) return;
  r.phase = 'playing'; r.t0 = S.t; r.again = true; S.free = true; S.queue = [JSON.parse(JSON.stringify(r.round))]; press();
}
function replayWatch() { const r = S.rp; if (r && (S.rack || S.g)) r.sawB = true; if (r && r.phase === 'playing' && S.t - r.t0 > 40 && (!r.round.bonus || r.sawB) && (!S.spin || S.spin.done) && !S.g && !S.rack && !S.card && !S.bonus && !S.queue.length) r.phase = 'panel'; }
function draw() { window.syncUI && syncUI(); if (!S.him) { gateCard(S.prog || 0); if (S.err) errCard(); return; } if (S.gate) { gateCard(1); if (S.err) errCard(); return; } drawMain(); if (S.gateOff) { const f = 1 - (performance.now() - S.gateOff) / 350; if (f > 0) gateCard(1, f); else S.gateOff = 0; } if (S.rp && S.rp.phase === 'panel' && !S.gate) replayCard(); if (S.err) errCard(); }
function drawMain() {
  if (!PORT) { drawScene(); hud(); callouts(); return; }
  g.fillStyle = '#1a0a12'; g.fillRect(0, 0, 1080, 1920);
  const RP = [50, 52, 1030, 858], M0 = M.reels;                                   // big reels, inside the frame's opening (y 52..858): cells 196 x 268
  M.reels = RP; reels(); nine(IMG[FR()], 10, 12, 1060, 886, 52, 40, 52, 40); M.reels = M0;
  g.save(); g.translate(-36, 912); g.scale(.6, .6); g.beginPath(); g.rect(60, 0, 1800, 1080); g.clip(); drawScene(); g.restore();   // the room, with the small win screen
  floorP();
  g.save(); g.translate(-420, 215); callouts(true); g.restore();
  hud(); portraitOverlays();
}
function roomTV() {                                              // phone: the painted TV in the room is the win screen: the picture lights up ON its glass (no box over the art)
  const [x0, y0, x1, y1] = [512, 35, 1495, 533], cx = (x0 + x1) / 2, s = S.spin, [sx, sy, ex, ey] = S.party ? [494, 62, 1482, 522] : [486, 28, 1514, 532], sw = ex - sx, sh = ey - sy;
  g.save(); g.beginPath(); g.rect(sx, sy, sw, sh); g.clip();
  const hue = S.party ? '70,200,235' : S.rack ? '225,70,150' : '95,105,235', lit = .26 + .015 * Math.sin(S.t / 5) + (S.win > 0 ? .1 * Math.max(0, 1 - (S.t - S.popAt) / 20) : 0);   // the picture's backlight, in each room's colour; it breathes, and jumps on a win
  g.globalCompositeOperation = 'screen'; const bl = g.createRadialGradient(cx, sy + sh * .45, 30, cx, sy + sh * .45, sw * .62); bl.addColorStop(0, `rgba(${hue},${lit})`); bl.addColorStop(1, `rgba(${hue},0)`); g.fillStyle = bl; g.fillRect(sx, sy, sw, sh);
  g.globalCompositeOperation = 'source-over'; g.shadowColor = `rgba(${hue},.95)`; g.shadowBlur = 26;
  tvPicture(x0, y0, cx, s); g.shadowBlur = 0; g.shadowColor = 'transparent';
  g.fillStyle = 'rgba(0,0,0,.17)'; for (let y = sy; y < ey; y += 7) g.fillRect(sx, y, sw, 2);                      // the screen's fine lines
  const roll = sy + ((S.t * 3) % (sh + 260)) - 130, rl = g.createLinearGradient(0, roll, 0, roll + 130); rl.addColorStop(0, 'rgba(255,255,255,0)'); rl.addColorStop(.5, 'rgba(210,220,255,.045)'); rl.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = rl; g.fillRect(sx, roll, sw, 130);
  const gl = g.createLinearGradient(sx, sy, sx + sw * .55, ey); gl.addColorStop(0, 'rgba(255,255,255,.13)'); gl.addColorStop(.34, 'rgba(255,255,255,.05)'); gl.addColorStop(.35, 'rgba(255,255,255,0)'); gl.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gl; g.fillRect(sx, sy, sw, sh);   // the room's reflection on the glass
  g.lineWidth = 34; g.strokeStyle = 'rgba(0,0,0,.45)'; g.shadowColor = '#000'; g.shadowBlur = 30; g.strokeRect(sx - 17, sy - 17, sw + 34, sh + 34); g.restore(); }      // the bezel's shadow falls onto the picture
function tvPicture(x0, y0, cx, s) {
  if (S.g) { const pr = [['SPINS', S.g.left, '#fff6e2'], ['LINES', 'x' + curMult(), '#fff6e2'], ['CUPS', Math.max(0, S.g.cups), '#fff6e2'], [S.party ? 'AFTER PARTY WIN' : S.last ? 'LAST ORDERS WIN' : 'GAME ON WIN', money(S.shown), '#ffd24a']];
    pr.forEach(([l, v, c], i) => { const lad = S.rack, px = lad ? x0 + 425 + (i % 2) * 380 : x0 + 250 + (i % 2) * 500, py = y0 + 120 + Math.floor(i / 2) * 200; text(l, px, py, lad ? 46 : 60, GOLD, 'center', null); text(v, px, py + 100, lad ? (i === 3 ? 90 : 104) : (i === 3 ? 104 : 116), c, 'center', null); }); return; }
  const k = 1 + .12 * Math.max(0, 1 - (S.t - S.popAt) / 7), v = S.win > 0 ? money(S.shown) : money(0);
  text('WIN', cx, y0 + 58, 56, GOLD, 'center', null); g.save(); g.translate(cx, y0 + 192); g.scale(k, k); text(v, 0, 0, sizeFor(v, 150, 820), S.win > 0 ? '#ffd24a' : '#9a95a8', 'center', null); g.restore();
  const balls = s && s.done ? s.r.balls || 0 : s ? s.r.board.reduce((n, col, c) => n + (S.t - s.t0 >= s.stops[c] && col.includes('B') ? 1 : 0), 0) : 0;
  text('BALLS', cx, y0 + 308, 52, GOLD, 'center', null);                        // stacked like the bonus screens: each label over its own thing, nothing sharing a line
  for (let b = 0; b < 3; b++) { g.globalAlpha = b < balls ? 1 : .28; g.drawImage(IMG.ball, cx - 154 + b * 112, y0 + 342, 84, 84); } g.globalAlpha = 1;
  text(balls >= 3 ? 'GAME ON!' : '3 BALLS = GAME ON', cx, y0 + 468, 46, balls >= 3 ? '#ffd24a' : '#d4cee0', 'center', null); }
function floorP() {                                            // phone: the floor carries on under the bar (no flat band): the floor colour is sampled from the room's last rows, then planks and warm light pools are laid over it
  if (S.rack || IMG.floor_main) {                                // every room: their own painted floor carries on in perspective (tools/floor_ext.py), darkening under the buttons
    const fl = IMG[!S.rack ? 'floor_main' : S.party ? 'floor_roof' : 'floor_go']; if (fl) { if (!S.rack) g.drawImage(fl, 0, 72, 1080, 360, 0, 1560, 1080, 360); else g.drawImage(fl, 0, 1560); }
    g.save(); g.beginPath(); g.rect(0, 1560, 1080, 360); g.clip(); g.translate(-36, 912); g.scale(.6, .6); mood(1680); g.restore();   // the room's own lighting carries on down
    const d = g.createLinearGradient(0, 1560, 0, 1920); d.addColorStop(0, 'rgba(10,2,8,0)'); d.addColorStop(1, 'rgba(10,2,8,.55)'); g.fillStyle = d; g.fillRect(0, 1560, 1080, 360); return; }
  const H = 360, d = g.getImageData(0, 1538, 90, 18).data; let r = 0, gg = 0, b = 0; for (let i = 0; i < d.length; i += 4) { r += d[i]; gg += d[i + 1]; b += d[i + 2]; } const n = d.length / 4;
  g.save(); g.beginPath(); g.rect(0, 1560, 1080, H); g.clip();
  const gr = g.createLinearGradient(0, 1560, 0, 1920); gr.addColorStop(0, `rgb(${r / n | 0},${gg / n | 0},${b / n | 0})`); gr.addColorStop(1, `rgb(${r / n * .38 | 0},${gg / n * .38 | 0},${b / n * .38 | 0})`); g.fillStyle = gr; g.fillRect(0, 1560, 1080, H);
  for (let i = 0, y = 1560; y < 1920; i++) { const h = 20 + i * 7; g.fillStyle = 'rgba(8,2,4,.38)'; g.fillRect(0, y, 1080, 3); g.fillStyle = 'rgba(255,170,90,.06)'; g.fillRect(0, y + 3, 1080, 2); y += h; }
  for (const [x, w] of [[300, 220], [800, 260]]) { const rg = g.createRadialGradient(x, 1585, 4, x, 1585, w); rg.addColorStop(0, 'rgba(255,170,80,.3)'); rg.addColorStop(1, 'rgba(255,170,80,0)'); g.fillStyle = rg; g.fillRect(x - w, 1560, w * 2, 220); }
  g.restore(); }
const FR = () => !S.rack ? 'reelfr2' : S.party ? (IMG.reelfr3 ? 'reelfr3' : 'reelfr2') : (IMG.reelfr4 ? 'reelfr4' : 'reelfr2');      // each room has its own screen frame: walnut (living room), marquee bulbs (basement), steel and neon (rooftop)
function drawScene() {
  const t = S.t, th = S.throwRound, o = th ? t - th.t0 : -1, HIT = th ? hitOf(th) : 0;
  g.drawImage(IMG[S.rack ? (S.party && IMG.bg_p ? 'bg_p' : M.bg_e) : M.bg], 0, 0); if (PORT && !S.rack && IMG.floor_main) g.drawImage(IMG.floor_main, 60, 960, 1800, 720); if (PORT) roomTV(); else { reels(); ticker(); nine(IMG[FR()], 462, 0, 1076, 572, 52, 36, 52, 36); } ladder(0);       // the screen sits in the same walnut-and-brass frame as the phone reels
  const bs = ballState(), balls = S.loose.map(looseBall).filter(Boolean), layer = n => balls.filter(x => x.layer === n).forEach(drawBall);
  layer('back');
  S.floor.forEach(e => { const c = thrownCup(e.f0 + (t - e.t0) * e.rate, e.spot);
    if (c.p[1] > FLOOR_C - 150) shadow(c.p[0], FLOOR_C - 2, 46 * c.k, 7 * c.k, .5 * clamp(1 - (FLOOR_C - c.p[1]) / 150, 0, 1));
    g.save(); g.translate(...c.p); g.rotate(-c.a * Math.PI / 180); g.scale(c.k, c.k); g.drawImage(IMG.cup, -IMG.cup.width / 2, -IMG.cup.height / 2); g.restore(); });
  layer('floor');                                              // her dropped ball: on the far floor, in front of the empties, behind the table
  put(S.rack ? (S.party && IMG.table_p ? ['table_p', M.table_e[1], M.table_e[2]] : M.table_e) : M.table);
  if (S.rack) rackCups();
  else {
    put(M.five);
    const splashing = th && th.sink && o >= HIT && o < HIT + 41;
    if (splashing) splashCup(5, Math.round(o - HIT));
    else if (!S.cupGone) { const u = clamp((t - S.restock) / 9, 0, 1); g.save(); g.translate(0, -(1 - u * u) * 70); cupAt(...M.cups[5].slice(0, 3), th && th.sink && th.ball && o >= HIT); g.restore(); }
  }
  M.balloons.forEach(([n, cx, top, ph, knot, w, h]) => { const s = t / 24, a = 4.2 * Math.sin(s * 2 * Math.PI / 3.1 + ph) * Math.PI / 180;
    g.save(); g.translate(cx + 3 * Math.sin(s * 2 * Math.PI / 4.3 + ph), top + h - 4 + 9 * Math.sin(s * 2 * Math.PI / 2.4 + ph)); g.rotate(-a); g.drawImage(IMG[n], -knot, -h + 4); g.restore(); });
  layer('mid');
  const [hc, hf] = himPose(S.him, t - S.him.t0); person('him', hc, clamp(Math.round(hf), 0, M.clips[hc].length - 1));
  const [rc, rf] = herPose(S.her, herO(S.her)), ri = clamp(Math.round(rf), 0, M.clips[rc].length - 1);
  person('her', rc, ri);
  if (bs) drawBall(bs);
  layer('front'); mood(); ladder(1);
}
const LADDER = { on: [2, 2, 3, 4, 5, 7, 12], party: [3, 4, 6, 8, 10, 14, 18, 25, 30, 40, 60], last: [2, 3, 4, 5, 7, 10, 16] };
const rungs = () => S.party ? LADDER.party : S.last ? LADDER.last : LADDER.on;
function curMult() { const L = rungs(), tot = S.party ? 10 : 6; return S.rack ? L[Math.min(L.length - 1, tot - Math.max(0, S.g.cups))] : S.g.mult; }
function ladder(fx) {                                          // fx=0: the rungs; fx=1: the level-up flash and callout (on top)                                            // the growing layer: every cup sunk lifts the line multiplier one rung. Landscape: a column up the TV's left side (him side). Phone: a 7-rung window inside the TV, big, that scrolls with the climb
  if (!S.g || !S.rack) return; const L = rungs(), tot = S.party ? 10 : 6, sunk = Math.min(L.length - 1, tot - Math.max(0, S.g.cups));
  if (S.ladSunk !== sunk) { if (S.ladSunk !== undefined && sunk > S.ladSunk && sunk > 0) { S.lvl = { t: S.t, m: L[sunk] }; snd('ding', .9, 1 + .035 * sunk); } S.ladSunk = sunk; S.ladAt = S.t; }
  const n = L.length, gap = 4, w = PORT ? 150 : Math.min(54, (590 - (n - 1) * 3) / n), vis = PORT ? Math.min(n, 7) : n, h = PORT ? 58 : 42, x = PORT ? 534 : 590, yb = PORT ? 515 : 612;
  const lo = PORT ? clamp(sunk - 2, 0, n - vis) : 0, hi = lo + vis - 1;                  // phone window: two rungs below the current one where possible
  if (!fx) { g.save(); if (!PORT) { g.fillStyle = 'rgba(10,4,16,.62)'; g.beginPath(); g.roundRect(x - 10, yb - h - 8, n * (w + 3) + 17, h + 16, 14); g.fill(); }
  for (let i = lo; i <= hi; i++) { const m = L[i], j = i - lo, y = PORT ? yb - (j + 1) * h - j * gap : yb - h, on = i <= sunk, cur = i === sunk, nxt = i === sunk + 1, pop = cur ? Math.max(0, 1 - (S.t - S.ladAt) / 14) : 0, k = 1 + .18 * pop + (cur ? .035 * Math.sin(S.t / 5) : 0);
    g.save(); g.translate((PORT ? x : x + j * (w + 3)) + w / 2, y + h / 2); g.scale(k, k);
    g.fillStyle = on ? (cur ? '#ffd24a' : '#b3202c') : (nxt ? 'rgba(255,243,214,.30)' : 'rgba(255,243,214,.16)'); g.strokeStyle = on ? '#fff3d6' : (nxt ? '#ffd24a' : 'rgba(255,243,214,.5)'); g.lineWidth = cur ? 5 : 3; g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, 11); g.fill(); g.stroke();
    if (cur) { g.shadowColor = '#ffd24a'; g.shadowBlur = 24; g.stroke(); g.shadowBlur = 0; }
    text('x' + m, 0, 2, Math.round(h * (cur ? .84 : .74)), cur ? '#1a0a12' : (on ? '#fff3d6' : (nxt ? '#ffe9a0' : '#e8dcc8')), 'center', cur ? null : INK); g.restore(); }
  if (PORT) { g.fillStyle = '#ffd24a'; if (hi < n - 1) { g.beginPath(); g.moveTo(x + w / 2 - 14, yb - vis * (h + gap) + 1); g.lineTo(x + w / 2 + 14, yb - vis * (h + gap) + 1); g.lineTo(x + w / 2, yb - vis * (h + gap) - 15); g.fill(); } }
  g.restore(); return; }
  if (S.lvl) { const u = (S.t - S.lvl.t) / 42; if (u >= 1) S.lvl = null; else {                  // level-up: a quick flash and "LINES x14!" pops over the table, then fades
      const pop = u < .18 ? u / .18 * 1.25 : u < .3 ? 1.25 - (u - .18) / .12 * .25 : 1, fade = u < .7 ? 1 : 1 - (u - .7) / .3;
      g.globalAlpha = .16 * Math.max(0, 1 - u * 3); g.fillStyle = '#fff3d6'; g.fillRect(-400, -500, 2720, 2080);
      g.globalAlpha = fade; g.save(); g.translate(700, 735 - 20 * u); g.scale(pop, pop); text('LINES x' + S.lvl.m + '!', 0, 0, 96, '#ffd24a', 'center', INK); g.restore(); g.globalAlpha = 1; } }
  g.restore();
}
function mood(H = 1080) {                                              // lighting: soft vignette always; in the bonus the room goes late-night with a warm pool of light on the table
  const bonus = !!S.rack, k = bonus ? 1 : 0;
  const v = g.createRadialGradient(960, 520, 380, 960, 540, 1250); v.addColorStop(0, 'rgba(10,0,10,0)'); v.addColorStop(1, 'rgba(10,0,14,' + (.34 + .2 * k) + ')'); g.fillStyle = v; g.fillRect(0, 0, 1920, H);
  if (bonus) { g.fillStyle = S.party ? 'rgba(4,14,48,' + .18 * k + ')' : 'rgba(20,2,40,' + .18 * k + ')'; g.fillRect(0, 0, 1920, H); g.save(); g.globalCompositeOperation = 'lighter';
    const l = g.createRadialGradient(1000, 700, 40, 1000, 700, 520); l.addColorStop(0, 'rgba(255,190,90,' + (.42 * k + .04 * Math.sin(S.t / 9)) + ')'); l.addColorStop(1, 'rgba(255,190,90,0)'); g.fillStyle = l; g.fillRect(300, 300, 1400, H - 300); g.restore(); }
}
function callouts(tvOnly) {
  const s = S.spin, th = S.throwRound;
  if (S.say && S.t - S.say.t0 < 44) { const o = S.t - S.say.t0; g.save(); g.translate(960, 130); const k = Math.min(1, .6 + o * .08); g.scale(k, k); text(S.say.text, 0, 0, 96, S.say.col); g.restore(); }
  if (th && th.sink && th.pay) { const o = S.t - th.t0 - hitOf(th); if (o >= 0 && o < 48) text('SINK! +' + money(th.pay), 1090, 735 - Math.min(o, 8) * 6, 54, '#ffd24a', 'center', INK); }
  if (s && s.done && s.r.linePay >= 8) { const o = S.t - s.doneAt, lp = s.r.linePay;    // three win tiers, each its own colour, size and burst
    const T = lp >= 100 ? { n: 'MEGA WIN', c: '#ff6fb8', w: 860, sz: 130, st: 14 } : lp >= 25 ? { n: 'BIG WIN', c: '#8dff9c', w: 750, sz: 120, st: 10 } : { n: 'NICE WIN', c: '#fff3d6', w: 640, sz: 106, st: 6 };
    if (o < 84 && IMG.panel) { const k = o < 6 ? .5 + o * .09 : 1.04 - Math.min(.04, (o - 6) * .01), fade = o > 74 ? (84 - o) / 10 : 1, ph = T.w * IMG.panel.height / IMG.panel.width;   // below the reels, so the winning symbols stay in view
      g.save(); g.globalAlpha = fade; g.translate(960, PORT ? 915 : 738); g.scale(k, k);
      for (let i = 0; i < T.st; i++) { const a = i / T.st * 6.283 + o * .01, d = 150 + Math.min(o, 20) * 9; star(Math.cos(a) * d * 1.9, Math.sin(a) * d * .75, 16 + (i % 3) * 8, a, Math.max(0, 1 - o / 70)); }
      g.drawImage(IMG.panel, -T.w / 2, -ph / 2, T.w, ph);
      text(T.n, 0, -ph * .07, T.sz, T.c, 'center', INK); text(money(Math.min(S.shown, lp * s.bet)), 0, ph * .21, T.sz * .82, '#ffd24a', 'center', INK); g.restore(); } }
  if (!tvOnly) overlays();
}
function portraitOverlays() { if (S.card || S.info || S.buy) { g.fillStyle = 'rgba(18,6,12,.6)'; g.fillRect(0, 0, 1080, 1920); } g.save(); g.translate(540, 960); g.scale(1.1, 1.1); g.translate(-960, -540); overlays(); buyMenu(); g.restore(); }
function overlays() {
  if (S.card) { const c = S.card, o = S.t - (c.t0 ?? S.t), k = o < 8 ? .6 + o * .05 : 1 + .012 * Math.sin(o / 6), pw = PORT ? 900 : 1100, ph = pw * IMG.panel.height / IMG.panel.width, total = !!c.total;
    g.fillStyle = 'rgba(18,6,12,.78)'; g.fillRect(-400, -500, 2720, 2080); g.save(); g.translate(960, 540); g.scale(k, k);
    if (total) for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283 + o * .012, d = pw * .42 + (o % 40) * 2; star(Math.cos(a) * d, Math.sin(a) * d * .6, 18 + (i % 3) * 8, a, .6); }
    g.drawImage(IMG.panel, -pw / 2, -ph / 2, pw, ph); const cy = -ph * .02;
    if (total) { text('TOTAL WIN', 0, cy - 105, 70, GOLD); text(c.title, 0, cy + 14, sizeFor(c.title, 148, pw * .72), '#ffd24a'); text(c.sub, 0, cy + 124, sizeFor(c.sub, PORT ? 44 : 50, pw * .62), '#fff3d6'); }   // three rows, each clear of the next
    else { text(c.title, 0, cy - 20, sizeFor(c.title, 150, pw * .8), '#ffd24a'); text(c.sub, 0, cy + (PORT ? 72 : 80), sizeFor(c.sub, PORT ? 44 : 52, pw * .72), '#fff3d6'); text(c.small, 0, cy + (PORT ? 126 : 150), sizeFor(c.small || '', 34, pw * .68), '#e8d8c8'); }
    g.globalAlpha = .6 + .4 * Math.sin(o / 8); text('PRESS TO CONTINUE', 0, ph / 2 - (PORT ? 92 : 108), 40, '#fff3d6'); g.restore(); }
}

// ---------- the controls: floating on the scene (no strip), like the organic top games; WIN and the ball count live on the TV ----------
const HOTL = { buy: [790, 1000, 38], menu: [50, 1010, 25], minus: [902, 1010, 22], plus: [1122, 1010, 22], spin: [1250, 1000, 48], auto: [1350, 1010, 22], turbo: [1418, 1010, 22], snd: [1484, 1010, 22] };
const HOTP = { more: [100, 1650, 40], buy: [980, 1645, 48], spin: [540, 1815, 92], minus: [688, 1818, 30], plus: [962, 1818, 30], menu: [200, 1575, 46], auto: [420, 1575, 46], turbo: [640, 1575, 46], snd: [860, 1575, 46] };   // phone: no bar panel; balance | spin | bet in one thin row, menu above balance and buy above bet
const HOTS = { menu: [75, 962, 42], buy: [650, 950, 62], minus: [805, 966, 40], plus: [1105, 966, 40], spin: [1320, 944, 80], auto: [1520, 966, 42], turbo: [1635, 966, 42], snd: [1750, 966, 42] };   // small windows (under ~820 px wide): the same painted pieces, laid out bigger
const MORE4 = ['menu', 'auto', 'turbo', 'snd'];
let HOT = HOTL, PORT = false, SMALL = false;
let pressed = null, pressedAt = -99;
const VOFF = 7, CREAM = '#fff3d6', INK = '#1a0d12', GOLD = '#ffd98a';
function pill(x, y, w, h) {                                         // painted capsule, 3-slice so the rim never stretches
  const im = IMG.b_pill, cw = im.height * .5, k = h / im.height, c = cw * k;
  g.drawImage(im, 0, 0, cw, im.height, x - w / 2, y - h / 2, c, h); g.drawImage(im, im.width - cw, 0, cw, im.height, x + w / 2 - c, y - h / 2, c, h);
  g.drawImage(im, cw, 0, im.width - 2 * cw, im.height, x - w / 2 + c - 1, y - h / 2, w - 2 * c + 2, h);
}
function disc(n, draw, label, on, ink) {
  const [x, y, r] = HOT[n], down = pressed === n && S.t - pressedAt < 5, big = n === 'spin', busy_ = big && S.spin && !S.spin.done, im = IMG[big ? 'b_white' : 'b_navy'], d = r * 2 + 14;
  g.save(); g.translate(x, y + (down ? 4 : 0)); const k = down ? .92 : big && !busy_ ? 1 + .018 * Math.sin(S.t / 12) : 1; g.scale(k, k);
  g.fillStyle = 'rgba(10,4,8,.45)'; g.beginPath(); g.ellipse(0, r * .3 + 8, r * .98, r * .85, 0, 0, 7); g.fill();
  g.drawImage(im, -d / 2, -d / 2, d, d * im.height / im.width);
  if (on) { g.fillStyle = 'rgba(255,230,110,.28)'; g.beginPath(); g.arc(0, 0, r - 8, 0, 7); g.fill(); g.lineWidth = 4; g.strokeStyle = '#fff08a'; g.stroke(); }
  g.strokeStyle = g.fillStyle = big ? '#c8202c' : on ? '#fff08a' : ink || CREAM; g.lineWidth = big ? 11 : 6; g.lineCap = g.lineJoin = 'round'; const ik = r / (big ? 64 : 30); g.scale(ik, ik); draw(r); g.restore();
  if (label) text(label, x, y + r + (PORT ? 40 : SMALL ? 32 : 20), PORT ? 34 : SMALL ? 40 : 20, CREAM, 'center', INK);
}
// a replay shows no betting controls at all: only a small copy of its summary
function replayMini() {
  const r = S.rp, y = PORT ? 1760 : 975, w = PORT ? 1000 : 1040, x = PORT ? 540 : 960, size = PORT ? 34 : 30;
  pill(x, y, w, PORT ? 150 : 100);
  text((SOCIAL ? 'REPLAY' : 'BET REPLAY') + '  |  ' + RPN[r.mode] + '  |  ' + money(r.bet) + ' x ' + r.cost, x, y - (PORT ? 18 : 10), size, GOLD, 'center', INK);
  text('TOTAL WIN ' + money(r.bet * r.pay) + '  (' + r.pay + 'x)', x, y + (PORT ? 32 : 24), size, '#fff3d6', 'center', INK);
}
function hud() {
  if (S.rp) return replayMini();
  if (PORT) return hudP();
  if (SMALL) return hudS();
  const veil = g.createLinearGradient(0, 880, 0, 1080); veil.addColorStop(0, 'rgba(12,4,8,0)'); veil.addColorStop(1, 'rgba(12,4,8,.55)'); g.fillStyle = veil; g.fillRect(0, 880, 1920, 200);
  const spinning = S.spin && !S.spin.done;
  pill(590, 1010, 200, 68); text('BALANCE', 590, 962, 22, GOLD, 'center', INK); inPill(money(S.bal), 590, 1010 - 1, 34);
  pill(1012, 1010, 130, 68); text('BET', 1012, 962, 22, GOLD, 'center', INK); inPill(money(BETS[S.bet]), 1012, 1010 - 1, 34);
  disc('menu', () => { g.beginPath(); g.arc(0, -13, 5, 0, 7); g.fill(); g.fillRect(-4.5, -4, 9, 20); }, 'INFO');
  disc('minus', () => { g.lineWidth = 7; g.beginPath(); g.moveTo(-14, 0); g.lineTo(14, 0); g.stroke(); }, null, false, '#ff6a5c');
  disc('plus', () => { g.lineWidth = 7; g.beginPath(); g.moveTo(-14, 0); g.lineTo(14, 0); g.moveTo(0, -14); g.lineTo(0, 14); g.stroke(); }, null, false, '#6cf59a');
  disc('spin', r => { if (spinning) g.fillRect(-18, -18, 36, 36); else { g.beginPath(); g.arc(0, 0, 30, -.15, 4.75); g.stroke(); g.beginPath(); g.moveTo(14, -52); g.lineTo(46, -24); g.lineTo(6, -16); g.closePath(); g.fill(); } });
  disc('auto', () => { g.lineWidth = 5; g.beginPath(); g.arc(0, 0, 13, .5, 3.1); g.stroke(); g.beginPath(); g.arc(0, 0, 13, 3.65, 6.25); g.stroke();
    g.beginPath(); g.moveTo(5, -14); g.lineTo(18, -5); g.lineTo(5, -1); g.fill(); g.beginPath(); g.moveTo(-5, 14); g.lineTo(-18, 5); g.lineTo(-5, 1); g.fill(); }, S.auto ? 'STOP ' + S.autoLeft : 'AUTO', S.auto);
  disc('turbo', () => { g.beginPath(); g.moveTo(5, -19); g.lineTo(-12, 3); g.lineTo(-1, 3); g.lineTo(-5, 19); g.lineTo(12, -3); g.lineTo(1, -3); g.closePath(); g.fill(); }, 'TURBO', S.turbo);
  disc('snd', () => { g.beginPath(); g.moveTo(-16, -7); g.lineTo(-7, -7); g.lineTo(5, -16); g.lineTo(5, 16); g.lineTo(-7, 7); g.lineTo(-16, 7); g.closePath(); g.fill(); g.lineWidth = 4; if (AU.mute) { g.strokeStyle = '#ff6a5c'; g.beginPath(); g.moveTo(10, -10); g.lineTo(22, 10); g.moveTo(22, -10); g.lineTo(10, 10); g.stroke(); } else { g.beginPath(); g.arc(6, 0, 9, -.9, .9); g.stroke(); g.beginPath(); g.arc(6, 0, 16, -.9, .9); g.stroke(); } }, 'SOUND');
  buyBtn();
  buyMenu();
}
function hudS() {
  const veil = g.createLinearGradient(0, 800, 0, 1080); veil.addColorStop(0, 'rgba(12,4,8,0)'); veil.addColorStop(1, 'rgba(12,4,8,.7)'); g.fillStyle = veil; g.fillRect(0, 800, 1920, 280);
  const spinning = S.spin && !S.spin.done;
  pill(335, 966, 380, 124); text('BALANCE', 335, 901, 40, GOLD, 'center', INK); inPill(money(S.bal), 335, 966 - 1, 64);
  pill(955, 966, 250, 124); text('BET', 955, 901, 40, GOLD, 'center', INK); inPill(money(BETS[S.bet]), 955, 966 - 1, 64);
  hudButtons(spinning); buyMenu();
}
function hudP() {
  const spinning = S.spin && !S.spin.done;                    // no bar behind it at all: the pieces sit straight on the picture
  pill(240, 1818, 340, 84); text('BALANCE', 240, 1762, 30, GOLD, 'center', INK); inPill(money(S.bal), 240, 1818 - 1, 50);
  pill(825, 1818, 150, 84); text('BET', 825, 1762, 30, GOLD, 'center', INK); inPill(money(BETS[S.bet]), 825, 1818 - 1, 46);
  hudButtons(spinning);
}
function hudButtons(spinning) {
  if (PORT) {                                                  // phone bar: balance, bet, spin and buy; the rest opens from one menu button
    disc('more', () => { g.lineWidth = 8; for (const yy of [-12, 0, 12]) { g.beginPath(); g.moveTo(-14, yy); g.lineTo(14, yy); g.stroke(); } }, 'MENU', S.more);
    disc('minus', () => { g.lineWidth = 7; g.beginPath(); g.moveTo(-14, 0); g.lineTo(14, 0); g.stroke(); }, null, false, '#ff6a5c');
    disc('plus', () => { g.lineWidth = 7; g.beginPath(); g.moveTo(-14, 0); g.lineTo(14, 0); g.moveTo(0, -14); g.lineTo(0, 14); g.stroke(); }, null, false, '#6cf59a');
    disc('spin', r => { if (spinning) g.fillRect(-18, -18, 36, 36); else { g.beginPath(); g.arc(0, 0, 30, -.15, 4.75); g.stroke(); g.beginPath(); g.moveTo(14, -52); g.lineTo(46, -24); g.lineTo(6, -16); g.closePath(); g.fill(); } });
    buyBtn();
    if (S.more) { g.fillStyle = 'rgba(26,10,18,.94)'; g.beginPath(); g.roundRect(60, 1490, 960, 176, 28); g.fill(); g.strokeStyle = '#c9a45a'; g.lineWidth = 4; g.stroke();
      disc('menu', () => { g.beginPath(); g.arc(0, -13, 5, 0, 7); g.fill(); g.fillRect(-4.5, -4, 9, 20); }, 'INFO');
      disc('auto', () => { g.lineWidth = 5; g.beginPath(); g.arc(0, 0, 13, .5, 3.1); g.stroke(); g.beginPath(); g.arc(0, 0, 13, 3.65, 6.25); g.stroke(); g.beginPath(); g.moveTo(5, -14); g.lineTo(18, -5); g.lineTo(5, -1); g.fill(); g.beginPath(); g.moveTo(-5, 14); g.lineTo(-18, 5); g.lineTo(-5, 1); g.fill(); }, S.auto ? 'STOP ' + S.autoLeft : 'AUTO', S.auto);
      disc('turbo', () => { g.beginPath(); g.moveTo(5, -19); g.lineTo(-12, 3); g.lineTo(-1, 3); g.lineTo(-5, 19); g.lineTo(12, -3); g.lineTo(1, -3); g.closePath(); g.fill(); }, 'TURBO', S.turbo);
      disc('snd', () => { g.beginPath(); g.moveTo(-16, -7); g.lineTo(-7, -7); g.lineTo(5, -16); g.lineTo(5, 16); g.lineTo(-7, 7); g.lineTo(-16, 7); g.closePath(); g.fill(); g.lineWidth = 4; if (AU.mute) { g.strokeStyle = '#ff6a5c'; g.beginPath(); g.moveTo(10, -10); g.lineTo(22, 10); g.moveTo(22, -10); g.lineTo(10, 10); g.stroke(); } else { g.beginPath(); g.arc(6, 0, 9, -.9, .9); g.stroke(); } }, 'SOUND'); }
    return; }
  disc('menu', () => { g.beginPath(); g.arc(0, -13, 5, 0, 7); g.fill(); g.fillRect(-4.5, -4, 9, 20); }, 'INFO');
  disc('minus', () => { g.lineWidth = 7; g.beginPath(); g.moveTo(-14, 0); g.lineTo(14, 0); g.stroke(); }, null, false, '#ff6a5c');
  disc('plus', () => { g.lineWidth = 7; g.beginPath(); g.moveTo(-14, 0); g.lineTo(14, 0); g.moveTo(0, -14); g.lineTo(0, 14); g.stroke(); }, null, false, '#6cf59a');
  disc('spin', r => { if (spinning) g.fillRect(-18, -18, 36, 36); else { g.beginPath(); g.arc(0, 0, 30, -.15, 4.75); g.stroke(); g.beginPath(); g.moveTo(14, -52); g.lineTo(46, -24); g.lineTo(6, -16); g.closePath(); g.fill(); } });
  disc('auto', () => { g.lineWidth = 5; g.beginPath(); g.arc(0, 0, 13, .5, 3.1); g.stroke(); g.beginPath(); g.arc(0, 0, 13, 3.65, 6.25); g.stroke();
    g.beginPath(); g.moveTo(5, -14); g.lineTo(18, -5); g.lineTo(5, -1); g.fill(); g.beginPath(); g.moveTo(-5, 14); g.lineTo(-18, 5); g.lineTo(-5, 1); g.fill(); }, S.auto ? 'STOP ' + S.autoLeft : 'AUTO', S.auto);
  disc('turbo', () => { g.beginPath(); g.moveTo(5, -19); g.lineTo(-12, 3); g.lineTo(-1, 3); g.lineTo(-5, 19); g.lineTo(12, -3); g.lineTo(1, -3); g.closePath(); g.fill(); }, 'TURBO', S.turbo);
  disc('snd', () => { g.beginPath(); g.moveTo(-16, -7); g.lineTo(-7, -7); g.lineTo(5, -16); g.lineTo(5, 16); g.lineTo(-7, 7); g.lineTo(-16, 7); g.closePath(); g.fill(); g.lineWidth = 4; if (AU.mute) { g.strokeStyle = '#ff6a5c'; g.beginPath(); g.moveTo(10, -10); g.lineTo(22, 10); g.moveTo(22, -10); g.lineTo(10, 10); g.stroke(); } else { g.beginPath(); g.arc(6, 0, 9, -.9, .9); g.stroke(); g.beginPath(); g.arc(6, 0, 16, -.9, .9); g.stroke(); } }, 'SOUND');
  buyBtn();
}
function buyBtn() {
  const [x, y, r] = HOT.buy, down = pressed === 'buy' && S.t - pressedAt < 5, d = r * 2 + 14, bob = Math.sin(S.t / 18) * 2.5, ph = 112 * r / 52, pw = ph * IMG.pint.width / IMG.pint.height;
  g.save(); g.translate(x, y + (down ? 4 : 0)); const k = down ? .93 : 1; g.scale(k, k);
  g.fillStyle = 'rgba(10,4,8,.45)'; g.beginPath(); g.ellipse(0, r * .3 + 8, r * .98, r * .85, 0, 0, 7); g.fill();
  g.drawImage(IMG.b_gold, -d / 2, -d / 2, d, d * IMG.b_gold.height / IMG.b_gold.width);
  g.save(); g.translate(0, -6 * r / 52 + bob); g.rotate(-.08 + Math.sin(S.t / 30) * .03); g.drawImage(IMG.pint, -pw / 2, -ph / 2, pw, ph); g.restore(); g.restore();
  text('BUY BONUS', x, y + r + (PORT ? 42 : SMALL ? 32 : 22), PORT ? 34 : SMALL ? 40 : 20, GOLD, 'center', INK);
}
const BUYS = [{ id: 'on', name: 'GAME ON', key: 'GAME_ON', cost: 45, tag: '3 balls: the cup bonus' }, { id: 'plus', name: 'LAST ORDERS', key: 'LAST_ORDERS', cost: 188, tag: 'a stronger Game On' },
  { id: 'after', name: 'AFTER PARTY', key: 'AFTER_PARTY', cost: 415, tag: 'the rooftop bonus' }];
function buyPools() { BUYS.forEach(o => { o.pool = R.buy[o.key]; o.cost = R.prices[o.key]; }); }     // pools are drawn by weight from the weighted books (math/export_web.py); the prices are the books' own
// ---------- the buy screens: painted cards and buttons (tools/cut_ui.py), no drawn boxes ----------
const UIPIC = { on: 'ui_cups', plus: 'ui_bell', after: 'ui_roof' };
function frameCard(x, y, w, h) {                               // the painted card at any size: corners and the crest keep their shape, only plain gold and velvet stretch
  const im = IMG.ui_card, sx = [0, 68, 74, 320, 326, 393], sy = [0, 125, 500, 584], dx = [0, 68, w / 2 - 123, w / 2 + 123, w - 67, w], dy = [0, 125, h - 84, h];
  for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) g.drawImage(im, sx[i], sy[j], sx[i + 1] - sx[i], sy[j + 1] - sy[j], x + dx[i] - .5, y + dy[j] - .5, dx[i + 1] - dx[i] + 1, dy[j + 1] - dy[j] + 1);
  g.drawImage(im, 46, 100, 301, 390, x + 46, y + 100, w - 92, h - 189);      // one piece of velvet over the middle, so no stretched bands
}
function plate(name, label, x, y, w, h, size) {                // a painted button: the round ends keep their shape
  const im = IMG[name], W = im.width, H = im.height, cap = H * .58, k = h / H;
  g.drawImage(im, 0, 0, cap, H, x, y, cap * k, h); g.drawImage(im, cap, 0, W - cap * 2, H, x + cap * k - .5, y, w - cap * k * 2 + 1, h); g.drawImage(im, W - cap, 0, cap, H, x + w - cap * k, y, cap * k, h);
  text(label, x + w / 2, y + h / 2 - size * .06, size, '#fff3d6', 'center', INK);
}
function emblem(id, cx, cy, w, i) { const im = IMG[UIPIC[id]], h = w * im.height / im.width, bob = Math.sin(S.t * .09 + i * 2.1) * 6; g.drawImage(im, cx - w / 2, cy - h / 2 + bob, w, h); }
function buyMenu() {
  if (!S.buy) return; const b = S.buy, cx = 960, cy = 540; if (b.t0 === undefined || b.was !== (b.pick || 0)) { b.t0 = S.t; b.was = b.pick || 0; }
  const rise = i => { const u = clamp((S.t - b.t0 - i * 2) / 7, 0, 1); g.globalAlpha = u; return (1 - u) * (1 - u) * 90 - Math.sin(u * Math.PI) * 14; };
  g.save(); g.fillStyle = 'rgba(12,4,8,.8)'; g.fillRect(-400, -500, 2720, 2080);
  if (!b.pick) {
    const cw = PORT ? 940 : 460, ch = PORT ? 450 : 760, top = PORT ? -45 : 170;
    text('BUY A BONUS', cx, PORT ? -135 : 112, PORT ? 92 : 86, GOLD, 'center', INK);
    BUYS.forEach((o, i) => { const x = PORT ? cx - cw / 2 : cx - 740 + i * (cw + 50), y = PORT ? top + i * (ch + 25) : top; b['r' + i] = [x, y, cw, ch];
      g.save(); g.translate(0, rise(i)); if (o.off) g.globalAlpha *= .5; frameCard(x, y, cw, ch);
      const price = money(o.cost * BETS[S.bet]), tx = PORT ? x + 665 : x + cw / 2, ty = PORT ? y + 68 : y + 345, [d1, d2, d3, d4] = PORT ? [142, 204, 242, 262] : [148, 214, 254, 282];
      emblem(o.id, PORT ? x + 215 : tx, PORT ? y + 250 : y + 240, PORT ? 330 : 345, i);
      text(o.name, tx, ty + 62, PORT ? 68 : 62, GOLD, 'center', INK); text(price, tx, ty + d1, Math.min(96, Math.round(820 / Math.max(1, price.length))), '#fff3d6', 'center', INK);
      text(o.cost + 'x BET', tx, ty + d2, 34, '#ffc9a8', 'center', INK); text(o.off ? 'COMING SOON' : o.tag, tx, ty + d3, 32, '#fff3d6', 'center', INK);
      if (!o.off) plate('ui_red', 'BUY', tx - 160, ty + d4, 320, PORT ? 90 : 100, 56);
      g.restore(); });
    b.close = PORT ? [cx + 420, -235, 55] : [cx + 830, 100, 55]; const [qx, qy] = b.close; g.globalAlpha = 1; g.drawImage(IMG.ui_x, qx - 55, qy - 55, 110, 110);
  } else {
    const o = BUYS[b.pick - 1], cost = o.cost * BETS[S.bet], price = money(cost), y = PORT ? 90 : 100, can = S.bal >= cost;
    g.save(); g.translate(0, rise(0)); frameCard(cx - 330, y, 660, 910);
    text('CONFIRM', cx, y + 140, 62, GOLD, 'center', INK); emblem(o.id, cx, y + 330, 350, 0); text('BUY ' + o.name, cx, y + 525, 58, '#fff3d6', 'center', INK);
    text(price, cx, y + 625, Math.min(118, Math.round(1100 / price.length)), GOLD, 'center', INK); text(can ? o.cost + 'x your bet of ' + money(BETS[S.bet]) : 'NOT ENOUGH BALANCE', cx, y + 707, 36, can ? '#ffc9a8' : '#ffd24a', 'center', INK);
    b.no = [cx - 280, y + 750, 270, 100]; b.yes = [cx + 10, y + 750, 270, 100];
    plate('ui_navy', 'CANCEL', ...b.no, 50); if (!can) g.globalAlpha *= .45; plate('ui_red', 'CONFIRM', ...b.yes, 50); g.restore();
  }
  g.restore();
}
const inR = (x, y, r) => r && x > r[0] && x < r[0] + r[2] && y > r[1] && y < r[1] + r[3];
// the TV's own lower third: WIN on the left, the ball count beside it (three balls = GAME ON); in the bonus: spins, cups, game win
function ticker() {
  const x0 = M.reels[0] + 4, x1 = M.reels[2] - 4, y0 = M.reels[3] + 6, f = SMALL ? 1.25 : 1, h = 56 * f, s = S.spin, by = y0 + 40 * f;
  g.save(); g.fillStyle = '#161c30'; g.beginPath(); g.roundRect(x0, y0, x1 - x0, h, 10); g.fill(); g.lineWidth = 3; g.strokeStyle = '#c9a45a'; g.stroke();
  g.font = (32 * f) + 'px Anton'; const w = t => g.measureText(t).width;
  const pair = (x, label, val, col = '#fff6e2') => { g.font = (28 * f) + 'px Anton'; const lw = w(label + ' '); text(label, x, by, 28 * f, GOLD, 'left', null); g.font = (42 * f) + 'px Anton'; text(val, x + lw + 8, by + 2, 42 * f, col, 'left', null); return lw + 8 + w(val); };
  if (S.g) { let x = x0 + 22; x += pair(x, 'SPINS', S.g.left) + 28; x += pair(x, 'LINES', 'x' + curMult()) + 28; x += pair(x, 'CUPS', Math.max(0, S.g.cups)) + 28; pair(x, (S.party ? 'AFTER PARTY WIN' : S.last ? 'LAST ORDERS WIN' : 'GAME ON WIN'), money(S.shown), '#ffd24a'); }
  else {
    const k = 1 + .14 * Math.max(0, 1 - (S.t - S.popAt) / 7), v = S.win > 0 ? money(S.shown) : money(0);
    g.save(); g.translate(x0 + 26, by); g.scale(k, k); g.font = (30 * f) + 'px Anton'; text('WIN', 0, 0, 30 * f, GOLD, 'left', null); text(v, 82 * f, 2, 46 * f, S.win > 0 ? '#ffd24a' : '#9a95a8', 'left', null); g.restore();
    const balls = s && s.done ? s.r.balls || 0 : s ? s.r.board.reduce((n, col, c) => n + (S.t - s.t0 >= s.stops[c] && col.includes('B') ? 1 : 0), 0) : 0;
    const bx = x0 + 440 * (SMALL ? 1.05 : 1); text('BALLS', bx, by, 28 * f, GOLD, 'left', null);
    for (let b = 0; b < 3; b++) { g.globalAlpha = b < balls ? 1 : .28; g.drawImage(IMG.ball, bx + 100 * f + b * 46 * f, y0 + 8, 40 * f, 40 * f); }
    g.globalAlpha = 1; if (!SMALL || balls >= 3) text(balls >= 3 ? 'GAME ON!' : '3 BALLS = GAME ON', x1 - 22, by, 28 * f, balls >= 3 ? '#ffd24a' : '#d4cee0', 'right', null);
  }
  g.restore();
}
function tap(x, y) {
  if (S.err) { if (!S.err.fatal) S.err = null; return; }
  if (S.rp) { replayTap(x, y); return; }
  if (S.awaiting) return;
  if (PORT && (S.buy || S.card || S.info)) { x = (x - 540) / 1.1 + 960; y = (y - 960) / 1.1 + 540; }
  if (S.buy) { const b = S.buy;
    if (!b.pick) { if (b.close && Math.hypot(x - b.close[0], y - b.close[1]) < 50) S.buy = null; else BUYS.forEach((o, i) => { if (!o.off && inR(x, y, b['r' + i])) b.pick = i + 1; }); }
    else if (inR(x, y, b.no)) b.pick = 0;
    else if (inR(x, y, b.yes)) { const o = BUYS[b.pick - 1], cost = o.cost * BETS[S.bet]; if (S.bal >= cost) { S.buy = null; buyGameOn(cost, o.pool, o.key, o.cost); } }
    return; }
  if (S.info) { S.info = false; return; }
  if (S.autoPick) return;
  if (S.card) { press(); return; }
  if (PORT && S.more && !Object.entries(HOT).some(([n, [bx, by, r]]) => (MORE4.includes(n) || n === 'more') && Math.hypot(x - bx, y - by) < r + 14)) S.more = false;
  for (const [n, [bx, by, r]] of Object.entries(HOT)) if ((!PORT || S.more || !MORE4.includes(n)) && Math.hypot(x - bx, y - by) < r + 14) {
    if ((n === 'turbo' && S.rules.disabledTurbo) || (n === 'auto' && S.rules.disabledAutoplay) || (n === 'buy' && S.rules.disabledBuyFeature)) return;
    pressed = n; pressedAt = S.t;
    if (n === 'more') { S.more = !S.more; snd('click'); return; }
    if (PORT && (n === 'menu' || n === 'snd')) S.more = false;
    if (n !== 'spin') snd('click'); if (n === 'snd') { toggleMute(); return; }
    if (n === 'spin') press(); else if (n === 'buy') { if (!S.spin || S.spin.done) S.buy = {}; } else if (n === 'menu') { S.info = true; } else if (n === 'turbo') S.turbo = !S.turbo; else if (n === 'auto') { if (S.auto) S.auto = false; else S.autoPick = true; }
    else if (!S.spin || S.spin.done) S.bet = clamp(S.bet + (n === 'plus' ? 1 : -1), 0, BETS.length - 1);
    return;
  }
}
cv.addEventListener('pointerdown', e => { auInit(); music(S.rack ? (S.party ? 'music_party' : 'music_bonus') : 'music_base'); if (S.gate) { S.gate = false; S.gateOff = performance.now(); return; } music(S.rack ? (S.party ? 'music_party' : 'music_bonus') : 'music_base'); const b = cv.getBoundingClientRect(); tap((e.clientX - b.left) * cv.width / b.width, (e.clientY - b.top) * cv.height / b.height); });
function fit() {                                                    // landscape: 1920x1080; a tall phone window: 1080x1920 with its own layout
  const W = Math.min(innerWidth, document.documentElement.clientWidth || 1e9), H = innerHeight, port = Q.get('port') ? Q.get('port') === '1' : W / H < .8;
  PORT = port; SMALL = !port && Math.min(W, H * 16 / 9) < 820; HOT = port ? HOTP : SMALL ? HOTS : HOTL; cv.width = port ? 1080 : 1920; cv.height = port ? 1920 : 1080;
  const k = port ? Math.min(W / 1080, H / 1920) : Math.min(W / 1920, H / 1080); cv.style.width = cv.width * k + 'px'; cv.style.height = cv.height * k + 'px';
  if (M) draw();
}
addEventListener('keydown', e => { if (e.key === 'm' || e.key === 'M') toggleMute(); });
addEventListener('resize', fit); addEventListener('orientationchange', () => setTimeout(fit, 200)); fit(); setTimeout(fit, 400);
addEventListener('keydown', e => {
  if (e.code === 'Space') { e.preventDefault(); if (!S.rp && !S.err && !S.rules.disabledSpacebar) press(); }
  const k = { Digit1: 'sink', Digit2: 'miss', Digit3: 'shot', Digit4: 'cap', Digit5: 'big', Digit6: 'game_on', Digit7: 'tease' }[e.code];     // test keys: the next spin is that kind
  if (k && !NET.on) { S.queue = [R.demo[k]]; press(); }
});
window.play = k => { if (k === 'rerack') { S.rack = { have: [0, 1, 2, 3, 4, 5] }; return; } S.queue = [R.demo[k]]; press(); };
window.step = (n = 1) => { for (let i = 0; i < n; i++) { S.t += 1; update(); } draw(); };
window.tap = tap; window.state = S; window.press = press; window.redraw = draw;
window.poseNow = () => [herPose(S.her, herO(S.her)), himPose(S.him, S.t - S.him.t0)];
window.looseNow = () => S.loose.map(e => { const b = looseBall(e); return b && { id: e.kind + ':' + e.t0, x: b.p[0], y: b.p[1] }; }).filter(Boolean);
window.floorNow = () => S.floor.map(e => { const f = e.f0 + (S.t - e.t0) * e.rate, c = thrownCup(f, e.spot); return { id: e.spot + ':' + e.t0, rest: f > cupPath(f).T + 24, x: c.p[0], y: c.p[1], a: c.a }; });

(async () => {
  [M, R, SY] = await Promise.all(['a/meta.json', 'rounds.json', 'a/sym.json'].map(u => fetch(u).then(x => x.json())));
  buyPools();
  const names = new Set([M.bg, M.table[0], M.five[0], M.bg_e, M.table_e[0], M.cupfull[0], M.cuplow[0], M.spill[0], 'ball', 'pint', 'b_navy', 'b_white', 'b_pill', 'b_gold', 't0', 't1', 't2', 't3', 't4', 't5', 't6', 'reelfr2', 'scatter', 'panel', 'cup', ...M.splash.map(l => l[0]), ...M.balloons.map(b => b[0])]);
  Object.values(SY).forEach(d => { if (d.tile) names.add(d.tile); names.add(d.frames[0]); });
  const later = new Set(['bg_p', 'pstart', 'table_p', 'reelfr3', 'reelfr4', 'floor_go', 'floor_roof']); names.add('floor_main'); ['ui_card', 'ui_cups', 'ui_bell', 'ui_roof', 'ui_red', 'ui_navy', 'ui_x', 'ui_frame', 'ui_crest'].forEach(n => names.add(n)); Object.values(SY).forEach(d => d.frames.forEach(f => names.has(f) || later.add(f))); ['her_idle', 'him_idle'].forEach(k => M.clips[k].slice(0, 61).forEach(l => names.add(l[0])));
  const pull = async list => { const q = [...list].reverse(); await Promise.all(Array.from({ length: 6 }, async () => { while (q.length) await load(q.pop()); })); };
  await document.fonts.load('40px Anton'); S.gate = !Q.get('manual') && !Q.get('nogate') && !Q.get('replay'); let got = 0; const tot = names.size;
  names.add(PORT ? 'sp_bg_l' : 'sp_bg_p'); await Promise.all([PORT ? 'sp_bg_p' : 'sp_bg_l', 'sp_cast', 'sp_logo', 'ball', 'b_pill', 'ui_red'].map(n => load(n))); await load('panel');
  let booting = true; const tick = () => { if (!booting) return; got = [...names].filter(n => IMG[n]).length; S.prog = Math.min(.95, got / tot); draw(); requestAnimationFrame(tick); }; tick();
  await pull(names); booting = false;
  const FL = 918 - M.BR; M.reels = [512, 35, 1495, 471]; M.miss.forEach(m => { m[1][1] = Math.min(m[1][1], FL); m[3] = Math.min(m[3], FL); }); M.floor = M.floor.map(y => Math.min(y, FL)); M.miss = MISS; M.floor[0] = 985;
  let auth = null, rep = null;
  if (NET.on) try { if (NET.replaying) rep = await NET.replay(); else auth = await NET.auth(); } catch (e) { netFail(e); S.err.fatal = true; draw(); return; }
  if (auth) {
    NET.setCurrency(auth.balance.currency); S.rules = (auth.config && auth.config.jurisdiction) || {}; if (S.rules.socialCasino) SOCIAL = true;
    const levels = (auth.config.betLevels || []).map(v => v / NET.API); if (levels.length) BETS.splice(0, BETS.length, ...levels);
    const open = auth.round && auth.round.active ? auth.round : null, want = (open ? open.amount : auth.config.defaultBetLevel) / NET.API;
    S.bet = Math.max(0, BETS.indexOf(want)); S.bal = auth.balance.amount / NET.API;
  }
  S.him = idle('him'); S.her = idle('her'); if (rep) netReplay(rep); else if (Q.get('replay') && !NET.on) replayInit(); draw();
  // the first screen is up; the Game On clips stream in behind it (Game On waits at its title card if they are not all here yet)
  const videos = async () => { for (const k of Object.keys(M.clips)) if (!k.endsWith('_idle')) await VID.load(k); };
  await VID.init();
  window.rest = Promise.all([videos(), pull(later)]).then(() => { S.loaded = true; });
  if (Q.get('manual')) await window.rest;
  window.ready = true;
  const open = auth && auth.round && auth.round.active ? auth.round : null;          // a round left open by a reload: show it, then close it
  if (open) try {                                                                 // say so first: nobody should be dropped into a bonus
    S.live = { ready: false, open: Object.assign(NET.roundOf(open.state), { mode: String(open.mode || '').toUpperCase() }) };
    const name = { GAME_ON: 'GAME ON', LAST_ORDERS: 'LAST ORDERS', AFTER_PARTY: 'AFTER PARTY' }[String(open.mode || '').toUpperCase()] || 'LAST SPIN';
    S.card = { title: 'WELCOME BACK', sub: 'YOUR ' + name + ' IS WAITING', small: 'You left before it finished.' };
  } catch (e) { netFail(e); }
  if (Q.get('manual')) return;
  let prev = performance.now(), acc = 0;
  const loop = now => { acc += Math.min(250, now - prev) * .024 * (S.turbo ? 1.9 : 1); prev = now; let n = Math.floor(acc); acc -= n; if (n) window.step(n); requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
})();
