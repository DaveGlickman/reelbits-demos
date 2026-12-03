// SPILL Stage 0b physics: 1-3 big fruit roll down the street and each ends in exactly one way:
// basket 0/1/2 ('p0','p1','p2'), 'cart' (scooped, carried, tipped into the 10x basket), 'splat' (stopped in the puddle), 'cat'.
// planck-det, fixed 60 Hz, world changed only between steps, no Math.sin/cos/random.
import * as planck from './planck-det.mjs';
export const DT = 1 / 60, G = 30, REL0 = +(globalThis.SPILL_REL0 || 8), MIN_GAP = 55, MAX_STEPS = 60 * 16; // REL0: half a second on the whole street first
const V = planck.Vec2;

export function surfaceAt(L, x, yAbove) {
  let best = null;
  for (const ch of L.chains) for (let i = 0; i < ch.length - 1; i++) { const a = ch[i], b = ch[i + 1], lo = Math.min(a[0], b[0]), hi = Math.max(a[0], b[0]); if (x < lo || x > hi || hi - lo < 1e-6) continue; const y = a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); if (y >= yAbove - 0.05 && (best === null || y < best)) best = y; }
  for (const aw of L.awnings) { const [a, b] = [aw.a, aw.b]; if (x >= a[0] && x <= b[0]) { const y = a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); if (y >= yAbove - 0.05 && (best === null || y < best)) best = y; } }
  return best;
}

export function createRun3(L, kinds, params, opts = {}) {
  const n = kinds.length, pits = L.pits.map((p) => ({ ...p, n: 0 })), C = L.cart;
  const world = new planck.World({ gravity: V(0, G) });
  const ground = world.createBody();
  for (const ch of L.chains) { const wall = ch.every((p) => p[0] === ch[0][0]); ground.createFixture(planck.Chain(ch.map((p) => V(p[0], p[1])), false), { friction: wall ? 0 : 0.8, restitution: wall ? (L.wallRest || 0.1) : 0.1 }).setUserData(wall ? 'wall' : 'ground'); }
  for (const a of L.awnings) ground.createFixture(planck.Edge(V(...a.a), V(...a.b)), { friction: 0.25, restitution: a.rest }).setUserData('awning');
  const cart = null;
  const st = { L, step: 0, done: false, world, cart, pits, fruits: [], events: [], lastEnd: -1,
    cat: { state: opts.cat ? 'ready' : 'asleep', step: -1, fruit: -1 }, cs: { mode: 'home', step: 0, load: [] } };
  for (let k = 0; k < n; k++) st.fruits.push({ k, kind: kinds[k], r: L.r, body: null, state: 'wait', out: null, endStep: -1, relStep: opts.gap ? REL0 + k * opts.gap : k === 0 ? REL0 : 1e9, p: params[k], hit: 0, hitStep: -1 });
  // opts.gap (Stage 2-B bonus waves): every fruit leaves on a fixed beat, several in flight at once
  world.on('post-solve', (c, imp) => { const nI = imp.normalImpulses[0] || 0; for (const fx of [c.getFixtureA(), c.getFixtureB()]) { const f = fx.getBody().getUserData(); if (f && f.k !== undefined && nI > f._hit) f._hit = nI; } });
  const end = (f, out, extra) => { if (f.out) return; f.out = out; f.endStep = st.step; st.lastEnd = st.step; st.events.push({ step: st.step, type: out, k: f.k, ...(extra || {}) }); };
  const grounded = (b) => { for (let ce = b.getContactList(); ce; ce = ce.next) { const c = ce.contact; if (!c.isTouching()) continue; const o = c.getFixtureA().getBody() === b ? c.getFixtureB() : c.getFixtureA(); if (o.getUserData() === 'ground') return true; } return false; };

  st.tick = () => {
    if (st.done) return;
    // Stage 0d: the next fruit leaves once the one before has ENDED (0.3 s later; 1.2 s after a cart catch, so the hoist is seen alone)
    for (let k = 1; k < n; k++) { const f = st.fruits[k], pv = st.fruits[k - 1]; if (f.relStep === 1e9 && pv.state !== 'wait' && pv.out && (opts.overlap ? true : st.step - pv.endStep >= 0)) f.relStep = Math.max(st.step + (pv.out === 'cart' ? 118 : pv.out === 'cat' ? 48 : 38), pv.relStep + MIN_GAP); } // Stage 1: a basket landing stays on screen 0.6 s
    for (const f of st.fruits) if (f.state === 'wait' && st.step >= f.relStep) {
      const b = world.createBody({ type: 'dynamic', position: V(L.spawn[0], L.spawn[1]), bullet: true, angularDamping: 0.05, linearDamping: 0.02 });
      b.createFixture(planck.Circle(f.r), { density: 1, friction: 0.7, restitution: 0.3 });
      f._hit = 0; b.setUserData(f); b.setLinearVelocity(V(f.p.vx, f.p.vy || 0)); b.setAngularVelocity(f.p.w || 0);
      f.body = b; f.state = 'free'; st.events.push({ step: st.step, type: 'release', k: f.k });
    }
    const cs = st.cs;
    world.step(DT, 8, 3); st.step++;

    for (const f of st.fruits) {
      if (f.state !== 'free') continue;
      const b = f.body, p = b.getPosition(), v = b.getLinearVelocity(), sp = Math.abs(v.x) + Math.abs(v.y);
      f.hit = f._hit; if (f._hit > 0.5) f.hitStep = st.step; f._hit = 0;
      const g = grounded(b);
      let pitDone = false;
      pits.forEach((pt, i) => { if (!pitDone && p.x > pt.x0 + f.r * 0.4 && p.x < pt.x1 - f.r * 0.4 && (p.y > Math.max(pt.yTop, pt.yFar) - f.r * 0.2 || (sp < 0.2 && p.y > Math.min(pt.yTop, pt.yFar) - f.r - 0.1))) { pitDone = true; if (!f.out) { f.pit = i; end(f, pt.cart ? 'cart' : 'p' + pt.id, { pit: i, x: p.x, y: p.y }); } } });
      if (pitDone) { if (st.step - f.endStep > 30 || sp < 0.3) { const pt = pits[f.pit], s = pt.n++; f.restP = [(pt.x0 + pt.x1) / 2 + (s % 2 ? 0.25 : -0.25) * (s > 0 ? 1 : 0), pt.yFloor - f.r - Math.floor(s / 2) * 0.5 - (s ? 0.25 : 0)]; f.restA = b.getAngle(); b.setActive(false); f.state = 'basket'; } continue; }
      if (f.out) continue;
      const pu = L.puddle, inP = g && p.x > pu.x0 && p.x < pu.x1 && p.y > pu.yMin && p.y < pu.yMax;
      if (inP && sp < 2.6) b.setLinearDamping(4.0); else if (!inP) b.setLinearDamping(0.02);
      if (inP !== !!f.inP) { f.inP = inP; if (inP) st.events.push({ step: st.step, type: 'splash', k: f.k, x: p.x, y: p.y + f.r }); }
      if (inP && Math.abs(v.x) < 0.8 && st.step - f.relStep > 20) { end(f, 'splat', { x: p.x, y: p.y + f.r }); b.setActive(false); f.state = 'gone'; continue; }
      const ca = L.cat;
      if (st.cat.state !== 'asleep' && !f.swiped && p.x > ca.x0 - 0.4 && p.x < ca.x1 && p.y > ca.yMin - 1.2 && p.y < ca.yMax && !(st.cat.state === 'ready' && g && p.x > ca.x0)) { if (p.x > ca.x0 - 0.1) { f.swiped = true; st.events.push({ step: st.step, type: 'swipe', k: f.k, x: p.x, y: p.y }); } }
      if (st.cat.state === 'ready' && g && p.x > ca.x0 && p.x < ca.x1 && p.y > ca.yMin && p.y < ca.yMax) { st.cat = { state: 'grab', step: st.step, fruit: f.k, x: p.x, y: p.y }; end(f, 'cat', { x: p.x, y: p.y }); b.setActive(false); f.state = 'gone'; continue; }
      const tr = pits.find((q) => q.cart); if (tr && !f.cartNear && p.x > tr.x0 + 0.2 && p.x < tr.x1 - 0.2 && p.y < tr.yTop) { f.cartNear = true; st.events.push({ step: st.step, type: 'cartjump', k: f.k }); }
    }
    const allOut = st.fruits.every((f) => f.out);
    if ((allOut && st.step - st.lastEnd > 12) || st.step >= MAX_STEPS) { st.done = true; for (const f of st.fruits) if (!f.out) end(f, 'lost'); }
  };
  // what the player saw the street do this spill (for the 'street acts on half of spills' check)
  st.acts = () => { const t = new Set(st.events.map((e) => e.type)); return { cat: t.has('cat') || t.has('swipe'), cart: t.has('cart') || t.has('cartjump'), puddle: t.has('splat') || t.has('splash') }; };
  st.result = () => st.fruits.map((f) => f.out);
  st.run = () => { while (!st.done) st.tick(); return st.result(); };
  return st;
}
export const VAL = { p0: 0.5, p1: 2, cart: 10, splat: 0, cat: 0 };

function prng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
// Greedy steering: fruit by fruit, find a release (fling speed, lift, spin) so the real run ends as the book says; then verify.
export function steer3(L, kinds, want, seed = 1, tries = 260, awake, gap) {
  const R = prng(seed * 7919 + 5), cand = () => ({ vx: 0.2 + 6.5 * R(), vy: -3 * R(), w: -18 + 36 * R() }), cat = awake !== undefined ? awake : want.includes('cat'), n = want.length;
  for (let attempt = 0; attempt < 8; attempt++) {
    const params = want.map(() => cand()); let ok = true;
    for (let k = 0; k < n && ok; k++) { let found = false; for (let t = 0; t < tries; t++) { const p = t === 0 ? params[k] : cand(); const trial = params.slice(); trial[k] = p; const res = createRun3(L, kinds, trial, { cat, gap }).run(); let good = true; for (let j = 0; j <= k; j++) if (res[j] !== want[j]) good = false; if (good) { params[k] = p; found = true; break; } } if (!found) ok = false; }
    if (ok && createRun3(L, kinds, params, { cat, gap }).run().every((o, j) => o === want[j])) return { params, attempt };
  }
  return null;
}
