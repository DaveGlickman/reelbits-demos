// The 6-second sequence. pose(t) returns every rig parameter at time t (seconds, 0..6, loops).
import { key, clamp, sstep, lerp, E } from './rig.js';

export const DUR = 6.0;
export const T = {
  idle: 0, spot: 1.0, gape: 1.3, eat: 1.55, snap: 2.75, chew: 2.85, gulp: 3.55, grow: 3.85, sat: 4.35, burp: 5.35, end: 6.0,
};
export const PIGS = 9;
export const pigStart = i => T.eat - 0.36 + i * 0.125;   // launch time; each flies 0.42 s then 0.16 s down the throat
export const PIG_FLY = 0.42, PIG_IN = 0.16;

const S = Math.sin, PI2 = Math.PI * 2;

export function pose(t, opt = {}) {
  const food = opt.food !== false;
  const P = {};
  const breathe = S(t / DUR * PI2 * 3);              // 3 breaths per loop, loops exactly
  const sway = S(t / DUR * PI2 * 2);

  // ---- hips / crouch / rock ----
  const crouch = key(t, [[1.0, 0], [1.22, -6, 'out'], [1.42, 24, 'back'], [2.6, 20], [2.85, 8, 'out'], [3.6, 4], [3.9, 10, 'in'], [4.15, -10, 'out'], [4.5, 4, 'io'], [4.9, 0], [5.4, 6], [5.55, -4, 'out'], [6.0, 0, 'io']]);
  const rock = key(t, [[3.85, 0], [4.1, -5, 'out'], [4.45, 1.5, 'io'], [4.8, -1, 'io'], [5.2, 0], [5.4, -2], [5.6, 1, 'out'], [6.0, 0]]);
  P.hips = { ty: crouch, tx: rock * 2.2, rot: rock * 0.6 };

  // ---- chest: breathing + lean in + rock back ----
  const lean = key(t, [[1.0, 0], [1.28, 6, 'out'], [1.42, -4, 'back'], [2.7, -3], [2.9, 2, 'out'], [3.55, 0], [3.9, -1, 'io'], [4.15, -7, 'out'], [4.6, -2.5, 'io'], [5.3, -3], [5.6, 1, 'out'], [6.0, 0, 'io']]);
  P.chest = { rot: lean + sway * 0.6, sy: 1 + breathe * 0.012, sx: 1 - breathe * 0.004 };

  // ---- neck / head ----
  const headBack = key(t, [[0.9, 0], [1.28, 5, 'out'], [1.36, 7, 'io'], [1.55, -25, 'back'], [2.7, -22], [2.8, 4, 'out'], [2.95, 0, 'io'], [3.55, 1], [3.7, -20, 'back'], [3.92, -17, 'io'], [4.0, -6, 'io'], [4.2, 2, 'io'], [4.5, 0], [5.35, 0], [5.48, -10, 'out'], [5.7, 2, 'io'], [6.0, 0, 'io']]);
  // small bob each time a pig goes in
  let bob = 0;
  if (food) for (let i = 0; i < PIGS; i++) { const ti = pigStart(i) + PIG_FLY; const u = (t - ti) / 0.16; if (u > 0 && u < 1) bob += S(u * Math.PI) * 3.2; }
  const chewPhase = clamp((t - T.chew) / (T.gulp - T.chew));
  const chewing = t > T.chew && t < T.gulp ? 1 : 0;
  const chewOsc = chewing * S(chewPhase * PI2 * 3.5);
  const idleHead = S(t / DUR * PI2 * 2 + 1) * 1.2;
  P.neck = { rot: headBack * 0.3 + idleHead * 0.4 };
  // chew: each bite opens the jaw, the lower face swings side to side, the cheeks alternate, the head bobs, the knot bounces
  // painted drawings: chewR (~5 frames) - face (~1.5) - chewL (~5) - face (~1.5), 3.5 cycles; the head bobs on every bite
  // two chew cycles: chewR ~7 frames, plain ~3 (cheeks already swelling toward the next drawing), chewL ~7, plain ~3
  // FLUID CHEW (pass 4): the face bends continuously into each chewing drawing's shape (dense morph), and the drawing swap
  // happens half way, where both have the same outline, so there is no jump; past the peak it overshoots a touch and settles
  const NC = 2;
  const cph = chewPhase * PI2 * NC;
  const cyc = (chewPhase * NC) % 1;
  // ramp in/out of the chew so the first bite grows from the plain face
  const env = chewing * Math.min(1, chewPhase / 0.08, (1 - chewPhase) / 0.06);
  const sn = Math.sin(cph);
  const sh = sn * env * 1.06;   // +R / -L: a plain smooth swing so each bend takes ~7 frames
  const sR = Math.max(0, sh), sL = Math.max(0, -sh);
  if (chewing) {
    P.chewDraw = sR >= 0.5 ? 'R' : sL >= 0.5 ? 'L' : null;
    const mN = { R: sR, L: sL };
    P.morph = { faceN: mN, cheekClosed: mN, jawClosed: mN, fang: mN, lidL: mN, lidR: mN, chewR: { N: 1 - sR }, chewL: { N: 1 - sL } };
  }
  const bite = chewing ? Math.abs(sh) / 1.06 : 0;                    // head dips with each full cheek
  const side = chewing ? sh / 1.06 : 0;
  P.head = { rot: headBack * 0.7 + bob + bite * 4 + idleHead * 0.6, tx: side * 4, ty: bite * 7 };

  // ---- jaw ----
  let jaw = key(t, [[1.0, 0], [1.06, 7, 'out'], [1.22, 6], [1.3, 0, 'in'], [1.36, -1, 'out'], [1.53, 47, 'out3'], [1.62, 43, 'io'], [2.62, 43], [2.72, 30, 'in'], [2.77, -2, 'in'], [2.83, 0.5, 'out']]);
  if (t > 1.62 && t < 2.62 && food) {                 // working the jaw while the pigs pour in
    let w = 0; for (let i = 0; i < PIGS; i++) { const ti = pigStart(i) + PIG_FLY; const u = (t - ti) / 0.14; if (u > 0 && u < 1) w += S(u * Math.PI) * 4; }
    jaw -= w;
  }
  if (t >= 2.83 && t < T.gulp) jaw = 0;   // chew: the painted drawings and the morph do the mouth
  if (t >= T.gulp) jaw = key(t, [[3.55, 0], [3.7, 0], [5.36, 0], [5.42, 13, 'out'], [5.62, 9], [5.75, 0, 'in'], [5.8, 0.6, 'out'], [6.0, 0]]);
  P.jaw = { rot: jaw, tx: 0, ty: 0 };

  // ---- cheeks, lump, belly ----
  const cheek = key(t, [[2.74, 1], [2.8, 1.3, 'out'], [2.95, 1.12, 'io'], [3.45, 1.1], [3.62, 1.03, 'io'], [3.72, 1, 'io'], [5.38, 1], [5.44, 1.16, 'out'], [5.62, 1, 'io']]);
  P.cheek = cheek;
  if (chewing) {
    P.chewShift = { dx: 0, dy: 3 };
    P.knot = { dx: side * 4, dy: bite * 8 };
  }
  if (t > 3.6 && t < 4.22) { const u = (t - 3.6) / 0.62; P.lump = { u: E.io(u), a: 1.0 * Math.pow(S(u * Math.PI), 0.45) }; }
  let belly = key(t, [[3.85, 1], [3.97, 0.98, 'in'], [4.2, 1.2, 'out'], [4.36, 1.15, 'io'], [4.5, 1.165, 'io'], [5.38, 1.16], [5.52, 1.03, 'in'], [5.68, 1.05, 'io'], [5.85, 0.995, 'io'], [6.0, 1, 'io']]);
  // pats: jiggle
  const pats = [4.6];
  for (const tp of pats) { const u = (t - tp) / 0.3; if (u > 0 && u < 1) belly += -0.025 * Math.exp(-4 * u) * Math.cos(u * 18); }
  P.belly = belly + breathe * 0.006;

  // ---- eyes ----
  const blink = (t0, d = 0.1) => { const u = (t - t0) / d; return u > 0 && u < 1 ? S(u * Math.PI) : 0; };
  let lid = Math.max(blink(0.55), blink(4.6, 0.16) * 0);
  const squeeze = key(t, [[2.75, 0], [2.8, 1, 'out'], [3.56, 1], [3.61, 0, 'io'], [5.4, 0], [5.46, 1, 'out'], [5.68, 1], [5.73, 0, 'io']]);
  const content = key(t, [[4.55, 0], [4.6, 1, 'io'], [5.46, 1], [5.5, 0, 'io']]); // eyes shut in bliss while rubbing
  lid = Math.max(lid, squeeze, content);
  P.lidL = lid; P.lidR = lid;
  P.eyeW = key(t, [[1.0, 1], [1.08, 1.16, 'back'], [1.32, 1.12], [1.45, 1, 'io'], [3.68, 1], [3.75, 1.1, 'out'], [3.95, 1, 'io']]);
  P.brow = key(t, [[1.0, 0], [1.08, 8, 'back'], [1.3, 6], [1.45, 0, 'io'], [5.4, 0], [5.48, -4, 'out'], [5.75, 0, 'io']]);

  // ---- tongue: lick a tooth (spots food), lick the lips (satisfied) ----
  const lick1 = key(t, [[1.04, 0], [1.1, 1, 'out'], [1.24, 0.9], [1.3, 0, 'in']]);
  const lick2 = key(t, [[5.0, 0], [5.06, 0.75, 'out'], [5.2, 0.7], [5.28, 0, 'in']]);
  if (lick1 > 0.01) P.tongue = { out: lick1, dir: key(t, [[1.06, 10], [1.24, -30]]), curl: -0.5, x: 830, y: 236 };
  else if (lick2 > 0.01) P.tongue = { out: lick2, dir: key(t, [[5.04, 12], [5.24, -22, 'io']]), curl: key(t, [[5.04, -0.3], [5.24, -0.7]]), x: 832, y: 234 };
  if (P.tongue) { P.jaw.rot = Math.max(P.jaw.rot, 3 * Math.max(lick1, lick2)); }

  // ---- ears ----
  const flick = (t0, a) => { const u = (t - t0) / 0.32; return u > 0 && u < 1 ? a * Math.exp(-3 * u) * S(u * 14) : 0; };
  P.earL = { rot: flick(0.25, -9) + key(t, [[1.0, 0], [1.1, 6, 'back'], [1.45, 0, 'io']]) + flick(5.4, 8) + sway * 0.8 };
  P.earR = { rot: flick(0.3, -6) + key(t, [[1.0, 0], [1.1, 5, 'back'], [1.45, 0, 'io']]) + flick(2.78, 7) + sway * 0.6 };

  // ---- arms ----
  // far arm (picture left): opens wider on the gape, small idle drift
  const armOpen = key(t, [[1.3, 0], [1.52, 1, 'back'], [2.7, 1], [2.95, 0.2, 'io'], [3.85, 0.2], [4.15, -0.5, 'out'], [4.5, 0, 'io']]);
  P.armL1 = { rot: armOpen * 12 + sway * 1.5 + breathe * 0.8 };
  P.armL2 = { rot: armOpen * 6 + S(t / DUR * PI2 * 2 + 0.6) * 2 };
  P.armL3 = { rot: armOpen * 10 + S(t / DUR * PI2 * 2 + 1.2) * 3 };
  // near arm (picture right): pats the belly twice in the satisfied beat
  // near arm: four painted drawings in turn, each moving while it is up (in-betweens on 3s):
  // out (palm open) -> M1 (down his side, paw turning in) -> M2 (elbow out, paw half way up) -> pat (back of paw on the belly)
  const IN1 = 4.36, IN2 = 4.425, PAT0 = 4.49, PAT1 = 5.31, OUT2 = 5.37, OUT1 = 5.43;
  const sw = key(t, [[4.22, 0], [4.29, -0.12, 'out'], [IN1, 0.65, 'in'], [OUT1, 0.65], [5.53, -0.1, 'out'], [5.66, 0.04, 'io'], [5.8, 0, 'io']]);
  const swE = key(t, [[4.29, 0], [IN1, 0.5, 'in'], [OUT1, 0.5], [5.5, 0, 'out']]);
  P.armR1 = { rot: -armOpen * 10 + sw * 42 - sway * 1.2 - breathe * 0.8 };
  P.armR2 = { rot: -armOpen * 5 + swE * 40 };
  P.armR3 = { rot: -armOpen * 8 + swE * 25 };
  const u01 = (a, b) => clamp((t - a) / (b - a));
  if (t >= IN1 && t < IN2) { P.armDraw = 'M1'; P.armM = { rot: lerp(-6, 6, u01(IN1, IN2)) }; }
  else if (t >= IN2 && t < PAT0) { P.armDraw = 'M2'; P.armM = { rot: lerp(-5, 5, u01(IN2, PAT0)) }; }
  else if (t >= PAT1 && t < OUT2) { P.armDraw = 'M2'; P.armM = { rot: lerp(5, -5, u01(PAT1, OUT2)) }; }
  else if (t >= OUT2 && t < OUT1) { P.armDraw = 'M1'; P.armM = { rot: lerp(6, -6, u01(OUT2, OUT1)) }; }
  if (t >= PAT0 && t < PAT1) {
    P.patArm = true; P.armDraw = 'pat';
    // lands still moving up onto the belly, overshoots and settles; lifts off the same way
    const land = key(t, [[PAT0, 0.14], [4.56, -0.06, 'out'], [4.66, 0, 'io'], [5.22, 0], [PAT1, 0.14, 'in']]);
    // circular rub; the elbow swings out and back with each turn while the paw stays on the belly
    const rubAmt = key(t, [[4.62, 0], [4.75, 1, 'io'], [5.1, 1], [5.22, 0, 'io']]);
    const ph = (t - 4.62) * Math.PI * 2 * 3.2;
    const elbow = rubAmt * Math.sin(ph) * 9;
    P.armP1 = { rot: 40 * land + elbow };
    P.armP2 = { rot: -70 * land - elbow * 0.75 + rubAmt * Math.cos(ph) * 6 };
    // the paw drags the belly fur with it
    P.rub = { dx: rubAmt * Math.cos(ph) * 9, dy: rubAmt * Math.sin(ph) * 6 };
  }
  // ---- tail: idle sway, faster wag when satisfied ----
  const wagAmt = key(t, [[4.4, 0], [4.6, 1, 'io'], [5.8, 1], [6.0, 0, 'io']]);
  const idleT = 1 - wagAmt;
  for (let k = 1; k <= 4; k++) {
    const ph = t / DUR * PI2 * 2 - k * 0.7, wph = (t - 4.4) * PI2 * 3.2 - k * 0.8;
    P['tail' + k] = { rot: idleT * S(ph) * (2 + k * 1.2) + wagAmt * S(wph) * (4 + k * 2.2) + key(t, [[3.85, 0], [4.1, 4, 'out'], [4.5, 0, 'io']]) * k * 0.5 };
  }
  return P;
}

// pig i at time t: returns null or {phase:'fly'|'in', ...}; positions are computed by the caller with the head transform
export function pigState(t, i) {
  const t0 = pigStart(i);
  const u = (t - t0) / PIG_FLY;
  if (u < 0) return null;
  if (u <= 1) return { phase: 'fly', u };
  const v = (t - t0 - PIG_FLY) / PIG_IN;
  if (v <= 1) return { phase: 'in', u: v };
  return null;
}
