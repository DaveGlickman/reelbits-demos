// The Sergeant on a mesh rig: ONE cut-out of the master drawing, skinned to 17 bones, acted in code with anticipation, overshoot,
// settle and follow-through (hat, whistle, dog tags and belly are spring-driven). Drop-in for stage1/sergeant.js: same calls
// (react, interrupt, when, update, root, rest/vid tint, log), but a reaction starts AT ONCE and blends from the pose he is in.
// Faces: drawn expressions (edits of the master) laid over the head on a mesh that follows the head and jaw bones.
import * as PIXI from './pixi.min.mjs';

export const CLIPS = { nod: 1.1, jig: 2.3, march: 2.3, idle: 4, idle2: 3.2, fallin: 1.9, flare: 1.6, cheer: 2.1, salute: 2.3, grumble: 1.9, bigwin: 2.9 };
export const POINT = 0.5;   // fallin: the moment the tongs land on the point

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const E = {
  lin: t => t, io: t => t * t * (3 - 2 * t), in: t => t * t, out: t => 1 - (1 - t) * (1 - t), out3: t => 1 - Math.pow(1 - t, 3),
  back: t => { const s = 2.2, u = t - 1; return 1 + u * u * ((s + 1) * u + s); },
  spring: t => 1 - Math.exp(-6 * t) * Math.cos(12 * t),
};
// keyframes [[t, v, ease], ...]
function K(t, ks) {
  if (t <= ks[0][0]) return ks[0][1];
  for (let i = 1; i < ks.length; i++) { const [t1, v1, e] = ks[i]; if (t <= t1) { const [t0, v0] = ks[i - 1]; return v0 + (v1 - v0) * E[e || 'io']((t - t0) / (t1 - t0)); } }
  return ks[ks.length - 1][1];
}
const S2 = Math.PI * 2;
// affine [a,b,c,d,tx,ty]
const mul = (m, n) => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];
const local = (px, py, p) => { const c = Math.cos(p.r), s = Math.sin(p.r);
  // T(p + offset) * R * S * T(-p)
  const a = c * p.sx, b = s * p.sx, cc = -s * p.sy, d = c * p.sy;
  return [a, b, cc, d, px + p.x - (a * px + cc * py), py + p.y - (b * px + d * py)]; };

// ------------------------------------------------------------------ the acting
// Each action returns bone offsets for local time u (seconds) and the face to show. Offsets: r (radians, + = clockwise on screen),
// x/y (px), sx/sy (scale). Idle motion is added underneath every action, scaled by 'calm' (0 = idle off, 1 = full).
const ACT = {
  fallin(u) { // "FALL IN!": wind up, lean in and stab the tongs at the grill, hold with a tremble, settle back
    const tr = u > 0.5 && u < 1.05 ? Math.sin(u * 95) * 0.012 : 0;
    return { calm: 0.35, face: u < 0.22 ? 'neutral' : u < 1.25 ? 'shout' : 'neutral',
      root: { sy: K(u, [[0, 1], [0.22, 0.955, 'out'], [0.42, 1.035, 'out'], [0.7, 1.0], [1.9, 1]]), sx: K(u, [[0, 1], [0.22, 1.035, 'out'], [0.42, 0.98, 'out'], [0.7, 1]]) },
      chest: { r: K(u, [[0, 0], [0.22, 0.08, 'out'], [0.45, -0.1, 'out3'], [1.05, -0.08], [1.6, 0, 'back']]), sx: K(u, [[0, 1], [0.22, 1.03], [0.5, 1], [1.9, 1]]) },
      head: { r: K(u, [[0, 0], [0.22, 0.09, 'out'], [0.44, -0.07, 'out3'], [0.6, -0.04], [1.1, -0.05], [1.6, 0, 'back']]) + tr, y: K(u, [[0, 0], [0.22, 6], [0.45, -6], [1.6, 0, 'back']]) },
      armN: { r: K(u, [[0, 0], [0.22, -0.2, 'out'], [0.5, 0.4, 'out3'], [1.05, 0.36], [1.65, 0, 'back']]) + tr },
      handN: { r: K(u, [[0, 0], [0.22, 0.18, 'out'], [0.52, -0.55, 'back'], [1.05, -0.5], [1.65, 0, 'back']]) + tr * 1.5 },
      armF: { r: K(u, [[0, 0], [0.22, -0.08], [0.5, 0.08, 'out'], [1.6, 0, 'io']]) },
    };
  },
  flare(u) { // FLARE-UP: a start of fright, a hop with the tongs up and the far arm flung out, a heavy landing, then he rounds on it
    return { calm: 0.25, face: u < 0.08 ? 'neutral' : u < 1.15 ? 'wow' : 'neutral',
      root: { y: K(u, [[0, 0], [0.08, 0], [0.3, -62, 'out'], [0.46, 0, 'in'], [1.6, 0]]),
        sy: K(u, [[0, 1], [0.08, 0.93, 'out'], [0.2, 1.07, 'out'], [0.4, 1.0], [0.47, 0.9, 'out'], [0.75, 1.02, 'out'], [1.0, 1]]),
        sx: K(u, [[0, 1], [0.08, 1.05], [0.2, 0.96], [0.4, 1], [0.47, 1.07, 'out'], [0.75, 0.99], [1.0, 1]]) },
      chest: { r: K(u, [[0, 0], [0.2, 0.05], [0.47, -0.02], [0.9, 0.03], [1.5, 0, 'back']]) },
      head: { r: K(u, [[0, 0], [0.12, -0.08, 'out'], [0.5, 0.05], [0.9, -0.03], [1.5, 0, 'back']]), y: K(u, [[0, 0], [0.12, -10], [0.47, 8, 'out'], [0.8, 0, 'back']]) },
      armN: { r: K(u, [[0, 0], [0.1, -0.1], [0.28, 0.3, 'out'], [0.6, 0.25], [1.0, 0.06], [1.5, 0, 'back']]) },
      handN: { r: K(u, [[0, 0], [0.1, -0.08], [0.28, 0.65, 'out'], [0.7, 0.5], [1.5, 0, 'back']]) + (u > 0.3 && u < 0.9 ? Math.sin(u * 40) * 0.06 : 0) },
      armF: { r: K(u, [[0, 0], [0.1, 0.04], [0.3, -0.2, 'out'], [0.6, -0.15], [1.05, -0.02], [1.5, 0, 'back']]) },
      foreF: { r: K(u, [[0, 0.0], [0.3, -0.126, 'out'], [0.65, -0.081], [1.4, 0.0, 'back']]) },
      pawF: { r: K(u, [[0, 0], [0.3, -0.4, 'out'], [0.6, 0.25], [0.9, -0.15], [1.4, 0, 'back']]) },
      tail: { r: K(u, [[0, 0], [0.2, -0.5, 'out'], [0.8, -0.3], [1.5, 0, 'back']]) },
    };
  },
  cheer(u) { // a win: he punches the tongs up three times, bouncing on his heels, laughing; far paw shakes; tail going like mad
    const b = u < 1.3 ? Math.abs(Math.sin(u * Math.PI / 0.4)) : 0;
    const pump = u > 0.12 && u < 1.35 ? Math.sin((u - 0.12) * Math.PI / 0.4) : 0;
    return { calm: 0.4, face: u < 0.12 ? 'neutral' : u < 1.7 ? 'laugh' : 'neutral', wag: 3,
      root: { y: -b * 30 * (u < 0.8 ? 1 : 0.6), sy: 1 + 0.035 * (b - 0.5) * (u < 1.3 ? 1 : 0), sx: 1 - 0.025 * (b - 0.5) * (u < 1.3 ? 1 : 0) },
      chest: { r: K(u, [[0, 0], [0.12, 0.04], [0.35, -0.03], [1.6, 0, 'back']]) },
      head: { r: K(u, [[0, 0], [0.12, 0.07, 'out'], [0.4, -0.05], [0.8, 0.04], [1.2, -0.03], [1.9, 0, 'back']]), y: -b * 4 },
      armN: { r: K(u, [[0, 0], [0.12, -0.12, 'out'], [0.3, 0.28, 'out3'], [1.35, 0.28], [1.85, 0, 'back']]) + 0.07 * Math.max(0, pump) },
      handN: { r: K(u, [[0, 0], [0.12, -0.1], [0.3, 0.6, 'out'], [1.35, 0.6], [1.85, 0, 'back']]) + 0.22 * Math.max(0, pump) },
      armF: { r: K(u, [[0, 0], [0.12, 0.05], [0.35, -0.14, 'out'], [1.4, -0.12], [1.9, 0, 'back']]) },
      foreF: { r: K(u, [[0, 0.0], [0.35, -0.09, 'out'], [1.4, -0.081], [1.9, 0.0, 'back']]) },
      pawF: { r: K(u, [[0, 0], [0.35, -0.25, 'out'], [1.4, -0.2], [1.9, 0, 'back']]) + (u > 0.35 && u < 1.4 ? Math.sin(u * 30) * 0.12 : 0) },
    };
  },
  salute(u) { // bonus trigger: ATTEN-TION! He draws up tall, chest out, clicks his heels (a small hop) and snaps the tongs up like a sabre
    return { calm: 0.2, face: u < 0.3 ? 'neutral' : u < 1.1 ? 'shout' : u < 1.9 ? 'neutral' : 'neutral',
      root: { y: K(u, [[0, 0], [0.3, 0], [0.42, -30, 'out'], [0.54, 0, 'in'], [2.3, 0]]),
        sy: K(u, [[0, 1], [0.28, 0.95, 'out'], [0.42, 1.05, 'out'], [0.55, 0.97, 'out'], [0.75, 1.03, 'out'], [1.7, 1.03], [2.2, 1, 'back']]),
        sx: K(u, [[0, 1], [0.28, 1.03], [0.42, 0.97], [0.55, 1.03], [0.75, 0.985], [1.7, 0.985], [2.2, 1, 'back']]) },
      chest: { sx: K(u, [[0, 1], [0.6, 1.045, 'back'], [1.8, 1.04], [2.2, 1]]), r: K(u, [[0, 0], [0.28, 0.04], [0.6, -0.015], [2.2, 0]]) },
      head: { r: K(u, [[0, 0], [0.28, 0.06], [0.6, -0.06, 'back'], [1.8, -0.05], [2.2, 0, 'back']]), y: K(u, [[0, 0], [0.6, -8, 'back'], [1.8, -7], [2.2, 0]]) },
      armN: { r: K(u, [[0, 0], [0.28, -0.1, 'out'], [0.55, 0.3, 'back'], [1.8, 0.28], [2.25, 0, 'back']]) },
      handN: { r: K(u, [[0, 0], [0.28, -0.1], [0.55, 0.78, 'back'], [1.8, 0.74], [2.25, 0, 'back']]) },
      armF: { r: K(u, [[0, 0], [0.5, 0.08, 'back'], [1.8, 0.07], [2.2, 0]]) },
      tail: { r: K(u, [[0, 0], [0.5, -0.28, 'back'], [1.8, -0.24], [2.2, 0, 'back']]) },
    };
  },
  grumble(u) { // a near miss (two bells): he slumps, shakes his head in disgust, swats the air, tail drops
    const sh = u > 0.25 && u < 1.25 ? Math.sin((u - 0.25) * S2 * 3.2) * 0.07 * (1 - (u - 0.25)) : 0;
    return { calm: 0.5, face: u < 0.15 ? 'neutral' : u < 1.6 ? 'scowl' : 'neutral',
      root: { sy: K(u, [[0, 1], [0.2, 0.965, 'out'], [1.4, 0.975], [1.9, 1, 'io']]) },
      chest: { r: K(u, [[0, 0], [0.2, 0.035, 'out'], [1.4, 0.03], [1.9, 0]]), sy: K(u, [[0, 1], [0.2, 0.975], [1.4, 0.98], [1.9, 1]]) },
      head: { r: sh * 1.3 + K(u, [[0, 0], [0.2, 0.07], [1.4, 0.06], [1.9, 0, 'back']]), y: K(u, [[0, 0], [0.2, 13, 'out'], [1.4, 10], [1.9, 0, 'back']]) },
      armF: { r: K(u, [[0, 0], [0.45, 0.04], [0.65, -0.16, 'out'], [0.9, 0.05, 'in'], [1.6, 0, 'io']]) },
      foreF: { r: K(u, [[0, 0.0], [0.65, -0.099, 'out'], [0.95, 0.018], [1.6, 0.0]]) },
      pawF: { r: K(u, [[0, 0], [0.62, 0.1], [0.72, -0.4, 'out'], [1.0, 0.1], [1.6, 0]]) },
      handN: { r: K(u, [[0, 0], [0.3, 0.1], [1.4, 0.08], [1.8, 0]]) },
      tail: { r: K(u, [[0, 0], [0.3, 0.45, 'out'], [1.4, 0.4], [1.9, 0, 'back']]) },
    };
  },
  bigwin(u) { // a big win: jaw drops, then a huge leap with both arms up, the hat flies, a heavy landing and a laughing bounce
    return { calm: 0.15, face: u < 0.12 ? 'neutral' : u < 0.45 ? 'wow' : u < 2.4 ? 'laugh' : 'neutral', wag: 3.5, hatKick: [0.5, 1],
      root: { y: K(u, [[0, 0], [0.45, 0], [0.75, -96, 'out'], [1.02, 0, 'in'], [1.35, -34, 'out'], [1.55, 0, 'in'], [1.78, -12, 'out'], [1.92, 0, 'in'], [2.9, 0]]),
        sy: K(u, [[0, 1], [0.12, 0.97], [0.45, 0.9, 'out'], [0.6, 1.08, 'out'], [0.95, 1.0], [1.04, 0.88, 'out'], [1.3, 1.03], [1.57, 0.95], [1.8, 1, 'back']]),
        sx: K(u, [[0, 1], [0.45, 1.06, 'out'], [0.6, 0.95, 'out'], [0.95, 1.0], [1.04, 1.08, 'out'], [1.3, 0.98], [1.57, 1.03], [1.8, 1, 'back']]) },
      chest: { r: K(u, [[0, 0], [0.45, 0.05], [0.7, -0.03], [1.04, 0.04], [1.6, 0, 'back']]) },
      head: { r: K(u, [[0, 0], [0.12, -0.08, 'out'], [0.45, 0.06], [0.7, -0.07], [1.04, 0.06], [1.4, -0.04], [2.0, 0.03], [2.7, 0, 'back']]),
        y: K(u, [[0, 0], [0.12, -8], [0.45, 6], [0.7, -10], [1.04, 10, 'out'], [1.5, 0, 'back']]) },
      armN: { r: K(u, [[0, 0], [0.45, -0.12], [0.72, 0.34, 'out3'], [1.2, 0.3], [1.8, 0.2], [2.6, 0, 'back']]) },
      handN: { r: K(u, [[0, 0], [0.45, -0.1], [0.72, 0.8, 'out'], [1.2, 0.7], [1.8, 0.55], [2.6, 0, 'back']]) + (u > 1.1 && u < 2.2 ? Math.sin((u - 1.1) * 22) * 0.18 * (2.2 - u) : 0) },
      armF: { r: K(u, [[0, 0], [0.45, 0.08], [0.72, -0.22, 'out3'], [1.2, -0.18], [1.8, -0.12], [2.6, 0, 'back']]) },
      foreF: { r: K(u, [[0, 0.0], [0.72, -0.135, 'out3'], [1.2, -0.113], [1.8, -0.09], [2.6, 0.0, 'back']]) },
      pawF: { r: K(u, [[0, 0], [0.72, -0.45, 'out'], [1.8, -0.3], [2.6, 0, 'back']]) + (u > 0.8 && u < 2.0 ? Math.sin(u * 28) * 0.12 : 0) },
      belly: { sx: 1 + (u > 1.02 && u < 1.8 ? Math.sin((u - 1.02) * 34) * 0.03 * (1.8 - u) : 0), sy: 1 + (u > 1.02 && u < 1.8 ? -Math.sin((u - 1.02) * 34) * 0.025 * (1.8 - u) : 0) },
    };
  },
  idle2(u) { // a look at the grill: he glances left, clicks the tongs twice, gives a satisfied little nod
    const click = (a) => (u > a && u < a + 0.16) ? Math.sin((u - a) / 0.16 * Math.PI) * 0.16 : 0;
    return { calm: 1, face: u > 0.25 && u < 2.3 ? 'look' : 'neutral',
      head: { r: K(u, [[0, 0], [0.4, -0.05, 'back'], [2.2, -0.04], [2.5, 0.025, 'out'], [2.75, -0.01], [3.2, 0, 'io']]), y: K(u, [[0, 0], [2.5, 4], [3.2, 0]]) },
      chest: { r: K(u, [[0, 0], [0.5, -0.02], [2.3, -0.015], [3.2, 0]]) },
      handN: { r: click(0.9) + click(1.25) + K(u, [[0, 0], [0.6, -0.08], [1.6, -0.08], [2.2, 0]]) },
      armN: { r: K(u, [[0, 0], [0.6, -0.08], [1.6, -0.08], [2.2, 0, 'back']]) },
    };
  },
  nod(u) { // a small win: a pleased grin, a quick double click of the tongs, a bob on his heels
    const click = (a) => (u > a && u < a + 0.14) ? Math.sin((u - a) / 0.14 * Math.PI) * 0.22 : 0;
    return { calm: 0.6, face: u > 0.06 && u < 0.85 ? 'laugh' : 'neutral', wag: 2.5,
      root: { y: K(u, [[0, 0], [0.1, 0], [0.24, -14, 'out'], [0.36, 0, 'in'], [1.1, 0]]), sy: K(u, [[0, 1], [0.1, 0.96, 'out'], [0.24, 1.03], [0.38, 0.97, 'out'], [0.6, 1, 'back']]) },
      head: { r: K(u, [[0, 0], [0.12, 0.06, 'out'], [0.36, -0.05], [0.7, 0.02], [1.1, 0, 'back']]), y: K(u, [[0, 0], [0.12, 5], [0.36, -4], [1.1, 0]]) },
      armN: { r: K(u, [[0, 0], [0.15, 0.12, 'out'], [0.8, 0.1], [1.1, 0, 'back']]) },
      handN: { r: click(0.22) + click(0.42) + K(u, [[0, 0], [0.15, 0.25, 'out'], [0.8, 0.2], [1.1, 0, 'back']]) },
    };
  },
  jig(u) { // a win in the bonus: a hopping side-to-side jig, tongs twirling like a baton, belly bouncing, laughing
    const on = u > 0.1 && u < 2.0, ph = (u - 0.1) * Math.PI / 0.3, env = on ? Math.min(1, (u - 0.1) / 0.15, (2.0 - u) / 0.25) : 0;
    const hop = Math.abs(Math.sin(ph)) * env, side = Math.sin(ph / 2) * env;
    return { calm: 0.3, face: u < 0.1 ? 'neutral' : u < 2.1 ? 'laugh' : 'neutral', wag: 3.5,
      root: { y: -hop * 26, x: side * 20, r: side * 0.05, sy: 1 + 0.04 * (0.5 - hop) * env, sx: 1 - 0.03 * (0.5 - hop) * env },
      chest: { r: -side * 0.05 },
      head: { r: side * 0.09 + 0.03 * Math.sin(ph * 2) * env, y: hop * 5 },
      legL: { y: -Math.max(0, Math.sin(ph / 2)) * 14 * env }, legR: { y: -Math.max(0, -Math.sin(ph / 2)) * 14 * env },
      armN: { r: 0.22 * env + 0.06 * Math.sin(ph) * env },
      handN: { r: (0.45 + 0.3 * Math.sin(u * 14)) * env },
      armF: { r: (-0.14 + 0.06 * Math.sin(ph)) * env }, foreF: { r: -0.07 * env },
      pawF: { r: (-0.25 + Math.sin(u * 26) * 0.15) * env },
      belly: { sx: 1 + 0.03 * Math.sin(ph * 2) * env, sy: 1 - 0.025 * Math.sin(ph * 2) * env },
    };
  },
  march(u) { // the bonus starts: he marches on the spot, knees high, swinging the tongs like a drum-major, bellowing the count
    const on = u > 0.15 && u < 2.0, ph = (u - 0.15) * Math.PI / 0.28, env = on ? Math.min(1, (u - 0.15) / 0.15, (2.0 - u) / 0.25) : 0;
    const step = Math.sin(ph) * env;
    return { calm: 0.2, face: u < 0.15 ? 'neutral' : u < 1.2 ? 'shout' : u < 2.1 ? 'laugh' : 'neutral', wag: 2.5,
      root: { y: -Math.abs(step) * 10, sy: 1 + 0.03 * Math.abs(step) },
      legL: { y: -Math.max(0, step) * 26 }, legR: { y: -Math.max(0, -step) * 26 },
      hips: { r: step * 0.02 }, chest: { r: -step * 0.03 + K(u, [[0, 0], [0.15, -0.03], [2.0, -0.03], [2.3, 0]]), sx: 1 + 0.02 * env },
      head: { r: step * 0.04, y: -Math.abs(step) * 4 },
      armN: { r: (0.18 + 0.12 * step) * env }, handN: { r: (0.35 - 0.25 * step) * env },
      armF: { r: -0.1 * step }, pawF: { r: 0.15 * step },
    };
  },
  idle() { return { calm: 1, face: 'neutral' }; },
};

export async function makeSergeant({ base = './rig/', capture = false, faces = true } = {}) {
  const rig = await (await fetch(base + 'rig.json')).json();
  const root = new PIXI.Container();
  const texShadow = await PIXI.Assets.load('./rig/shadow_rgba.png').catch(() => null);
  const shadow = texShadow ? new PIXI.Sprite(texShadow) : new PIXI.Container(); root.addChild(shadow);
  // the painted dirt scuffs at his feet: on the ground, so they stay put when he leaves it
  const texGround = await PIXI.Assets.load(base + 'ground.webp').catch(() => null);
  const ground = texGround ? new PIXI.Sprite(texGround) : new PIXI.Container(); root.addChild(ground);
  if (texGround && rig.ground) { ground.scale.set(0.5); ground.position.set(rig.ground[0], rig.ground[1]); }
  const body = new PIXI.Container(); root.addChild(body);
  const bones = rig.bones.map(b => ({ ...b }));
  bones.forEach(b => { b.pi = b.parent ? bones.findIndex(o => o.name === b.parent) : -1; });
  const bi = Object.fromEntries(bones.map((b, i) => [b.name, i]));
  const [BW, BH] = rig.box;
  const meshes = [];
  for (const M of rig.meshes) {
    const tex = await PIXI.Assets.load(base + 'tex_' + M.tex + '.webp');
    const n = M.verts.length / 2;
    const rest = new Float32Array(M.verts);
    const wI = new Int16Array(n * 4).fill(-1), wV = new Float32Array(n * 4);
    M.weights.forEach((ws, v) => { const sm = ws.reduce((a, q) => a + q[1], 0) || 1; ws.forEach(([b, w], k) => { wI[v * 4 + k] = b; wV[v * 4 + k] = w / sm; }); });
    const mesh = new PIXI.MeshSimple({ texture: tex, vertices: new Float32Array(rest), uvs: new Float32Array(M.uvs), indices: new Uint32Array(M.idx) });
    body.addChild(mesh); meshes.push({ M, n, rest, wI, wV, mesh });
  }
  // faces: same grid as the face region of the body, textured with the drawn expression (aligned to the master)
  const FACE = {}; const faceMesh = { cur: 'neutral' };
  if (faces && rig.face) {
    const F = rig.face; const n = F.verts.length / 2;
    const rest = new Float32Array(F.verts), wI = new Int16Array(n * 4).fill(-1), wV = new Float32Array(n * 4);
    F.weights.forEach((ws, v) => { const sm = ws.reduce((a, q) => a + q[1], 0) || 1; ws.forEach(([b, w], k) => { wI[v * 4 + k] = b; wV[v * 4 + k] = w / sm; }); });
    for (const nm of F.names) for (const k of ['', '_1', '_2']) FACE[nm + k] = await PIXI.Assets.load(base + 'face_' + nm + k + '.webp').catch(() => null);
    const mesh = new PIXI.MeshSimple({ texture: Object.values(FACE).find(Boolean) || PIXI.Texture.EMPTY, vertices: new Float32Array(rest), uvs: new Float32Array(F.uvs), indices: new Uint32Array(F.idx) });
    // the faces sit right over the body, under the far arm and the tongs hand (the tongs pass in front of his jowls)
    mesh.visible = false; body.addChildAt(mesh, body.children.indexOf(meshes.find(m => m.M.name === 'body').mesh) + 1); Object.assign(faceMesh, { n, rest, wI, wV, mesh, frames: F.frames || {} });
  }
  // tint proxy (the game dims him with S.rest.tint / S.vid.tint)
  const tintable = { set tint(v) { meshes.forEach(m => { m.mesh.tint = v; }); if (faceMesh.mesh) faceMesh.mesh.tint = v; shadow.tint = v; ground.tint = v; }, get tint() { return meshes[0].mesh.tint; } };

  // ---------------- timeline: an action starts now and blends in from the pose he is in
  let acts = [];   // { clip, g, pieces:[{g,l,rate}] }
  const log = [];
  const lenOf = c => CLIPS[c];
  const localAt = (a, g) => { let p = a.pieces[0]; for (const q of a.pieces) if (q.g <= g) p = q; return p.l + (g - p.g) * p.rate; };
  let nextIdle2 = 9;   // idle variation every 9-13 s of quiet
  const S = {
    root, rest: tintable, vid: tintable, shadow, log, ext: 'rig', bones, bi,
    get current() { return acts[acts.length - 1]; },
    react(clip, g, opts = {}) {
      if (!ACT[clip]) return g;
      const a = { clip, g, pieces: [{ g, l: 0, rate: opts.rate || 1 }] };
      if (opts.speedAfter) a.pieces.push({ g: g + opts.speedAfter.at / (opts.rate || 1), l: opts.speedAfter.at, rate: opts.speedAfter.rate });
      acts = acts.filter(o => g - o.g < 3); acts.push(a); log.push([+g.toFixed(3), clip, opts.rate || 1]);
      return g;
    },
    interrupt() {},
    when(clip, g) { return g; },
    endOf: () => 0,
    localNow: g => (acts.length ? localAt(acts[acts.length - 1], g) : 0),
    pose: null,
    update(g) { draw(g); },
    // audit: worst triangle stretch over the visible drawing right now (1 = rest). Returns [maxGrow, minShrink, meshName, triIndex, cx, cy]
    stretch() {
      let worst = [1, 1, '', -1, 0, 0];
      for (const o of meshes) { const V = o.mesh.geometry.getBuffer('aPosition').data, R0 = o.rest, I = o.M.idx;
        for (const k of (o.M.solid || [])) { const a = I[k * 3], b = I[k * 3 + 1], c = I[k * 3 + 2];
          const ar = (P, i, j, l) => Math.abs((P[j * 2] - P[i * 2]) * (P[l * 2 + 1] - P[i * 2 + 1]) - (P[l * 2] - P[i * 2]) * (P[j * 2 + 1] - P[i * 2 + 1]));
          const r = ar(V, a, b, c) / Math.max(ar(R0, a, b, c), 1e-6);
          // edge stretch too (a sliver can keep its area)
          const el = (P, i, j) => Math.hypot(P[j * 2] - P[i * 2], P[j * 2 + 1] - P[i * 2 + 1]);
          const e = Math.max(el(V, a, b) / el(R0, a, b), el(V, b, c) / el(R0, b, c), el(V, a, c) / el(R0, a, c));
          const m = Math.max(r, e);
          if (m > worst[0]) worst = [m, worst[1], o.M.name, k, (R0[a * 2] + R0[b * 2] + R0[c * 2]) / 3, (R0[a * 2 + 1] + R0[b * 2 + 1] + R0[c * 2 + 1]) / 3];
          if (r < worst[1]) worst[1] = r; } }
      return worst;
    },
  };

  // ---------------- springs for follow-through (fixed 1/240 s steps; deterministic for capture)
  const sp = { t: 0, hatR: 0, hatRv: 0, hatY: 0, hatYv: 0, whR: 0, whRv: 0, tgR: 0, tgRv: 0, last: null };
  function springs(g, drive) {
    if (g < sp.t - 1e-6 || g - sp.t > 3) Object.assign(sp, { t: Math.max(0, g - 1), hatR: 0, hatRv: 0, hatY: 0, hatYv: 0, whR: 0, whRv: 0, tgR: 0, tgRv: 0, last: null });
    const dt = 1 / 240;
    while (sp.t + dt <= g + 1e-9) {
      sp.t += dt; const d = drive(sp.t);
      if (sp.last) {
        const ax = (d.cx - sp.last.cx) / dt, ay = (d.cy - sp.last.cy) / dt, ar = (d.hr - sp.last.hr) / dt;
        sp.vx = sp.vx === undefined ? ax : sp.vx; const accX = (ax - sp.vx) / dt; sp.vx = ax;
        sp.vy = sp.vy === undefined ? ay : sp.vy; const accY = (ay - sp.vy) / dt; sp.vy = ay;
        // hat: lags the head's turn, bounces on vertical jolts
        sp.hatRv += (-120 * sp.hatR - 9 * sp.hatRv - ar * 4) * dt; sp.hatR += sp.hatRv * dt;
        sp.hatYv += (-260 * sp.hatY - 14 * sp.hatYv + clamp(accY, -6000, 6000) * 0.9) * dt; sp.hatY += sp.hatYv * dt;
        // whistle and tags: pendulums driven by the chest's sideways and vertical acceleration
        sp.whRv += (-70 * Math.sin(sp.whR) - 3.2 * sp.whRv - clamp(accX, -8000, 8000) * 0.0011 + d.lean * 0) * dt; sp.whR += sp.whRv * dt;
        sp.tgRv += (-95 * Math.sin(sp.tgR) - 3.6 * sp.tgRv - clamp(accX, -8000, 8000) * 0.0009) * dt; sp.tgR += sp.tgRv * dt;
      }
      sp.last = d;
    }
  }

  // ---------------- pose at time g
  const ZERO = () => ({ r: 0, x: 0, y: 0, sx: 1, sy: 1 });
  function poseAt(g) {
    const P = bones.map(ZERO); let calm = 1, face = 'neutral', wag = 1, hatKick = null;
    // actions: the newest plays; the one before blends out over 0.16 s
    const live = acts.filter(a => localAt(a, g) < lenOf(a.clip) && a.g <= g);
    const top = live[live.length - 1];
    let mix = [];
    if (top) { mix.push([top, 1]); const prev = live[live.length - 2]; const bw = clamp((g - top.g) / 0.16); if (prev && bw < 1) { mix[0][1] = E.io(bw); mix.push([prev, 1 - E.io(bw)]); } }
    // idle variation when quiet
    if (!top) {
      const quiet = acts.length ? g - Math.max(...acts.map(a => a.g + lenOf(a.clip) / a.pieces[0].rate)) : g;
      const ph = ((quiet - 1.6) % 7.5 + 7.5) % 7.5; if (quiet > 1.6 && ph < CLIPS.idle2) mix.push([{ clip: 'idle2', virtual: ph }, 1]);
    }
    let cw = 0;
    for (const [a, w] of mix) {
      const u = a.virtual !== undefined ? a.virtual : localAt(a, g);
      const o = ACT[a.clip](u);
      // ease the whole action out over its last 0.2 s is built into each curve (they return to 0); blend weight w
      for (const [k, v] of Object.entries(o)) {
        if (!(k in bi)) continue; const p = P[bi[k]];
        if (v.r) p.r += v.r * w; if (v.x) p.x += v.x * w; if (v.y) p.y += v.y * w;
        if (v.sx) p.sx *= 1 + (v.sx - 1) * w; if (v.sy) p.sy *= 1 + (v.sy - 1) * w;
      }
      calm = calm * (1 - w) + (o.calm ?? 1) * w; cw += w;
      if (w >= 0.5) { face = o.face || 'neutral'; wag = o.wag || 1; hatKick = o.hatKick ? [a, o.hatKick] : null; }
    }
    // idle underneath: breath, sway with overlap, tail, small hand and paw drift (never a held frame)
    // (12 Dec late, panel: "holds still between actions") about twice the old idle, plus a weight shift side to side
    const id = 0.35 + 0.65 * calm, br = Math.sin(g * S2 / 2.6);
    P[bi.chest].sy *= 1 + 0.02 * br * id; P[bi.chest].sx *= 1 + 0.01 * br * id;
    P[bi.belly].sx *= 1 + 0.028 * Math.sin(g * S2 / 2.6 - 0.5) * id; P[bi.belly].sy *= 1 + 0.02 * Math.sin(g * S2 / 2.6 - 0.5) * id;
    P[bi.head].y += -4.5 * br * id;
    const ws = Math.sin(g * S2 / 4.2);   // weight shift: hips lead, chest and head follow a beat later
    P[bi.hips].r += 0.026 * ws * id; P[bi.chest].r += -0.016 * Math.sin(g * S2 / 4.2 - 0.7) * id;
    P[bi.head].r += 0.03 * Math.sin(g * S2 / 4.2 - 1.4) * id + 0.012 * Math.sin(g * S2 / 1.9) * id;
    { const per = 0.85 / wag, amp = 0.6 + 0.4 * wag;
      P[bi.tail].r += (0.16 * Math.sin(g * S2 / per) + 0.05 * Math.sin(g * S2 / 2.3)) * amp;
      // the brush follows through: same swing a quarter-beat later, plus the curl of whatever the action does with the tail
      if (bi.tailTip !== undefined) P[bi.tailTip].r += 0.55 * P[bi.tail].r + 0.2 * Math.sin(g * S2 / per - 1.3) * amp; }
    P[bi.handN].r += 0.06 * Math.sin(g * S2 / 2.7) * id + 0.05 * Math.max(0, Math.sin(g * S2 / 1.35)) ** 6 * id; P[bi.armN].r += 0.024 * Math.sin(g * S2 / 4.1 + 0.4) * id;   // + a tongs tap
    P[bi.armF].r += 0.03 * Math.sin(g * S2 / 3.3 + 1) * id; P[bi.pawF].r += 0.08 * Math.sin(g * S2 / 2.1 + 0.3) * id;
    P[bi.jaw].y += 0.8 * Math.sin(g * S2 / 3.1 + 0.4) * id;
    // blink (only when the eyes-closed drawing exists and nothing else is showing)
    const bl = (g % 3.7) < 0.13 && face === 'neutral';
    if (bl) face = 'blink';
    return { P, face, hatKick };
  }

  // forward kinematics; returns world matrices
  function fk(P) {
    const Wm = new Array(bones.length);
    bones.forEach((b, i) => { const l = local(b.x, b.y, P[i]); Wm[i] = b.pi < 0 ? l : mul(Wm[b.pi], l); });
    return Wm;
  }
  function skin(o, Wm) {
    const { n, rest, wI, wV } = o; const V = o.mesh.geometry.getBuffer('aPosition').data;
    for (let v = 0; v < n; v++) {
      const x = rest[v * 2], y = rest[v * 2 + 1]; let X = 0, Y = 0;
      for (let k = 0; k < 4; k++) { const b = wI[v * 4 + k]; if (b < 0) break; const w = wV[v * 4 + k], m = Wm[b];
        X += w * (m[0] * x + m[2] * y + m[4]); Y += w * (m[1] * x + m[3] * y + m[5]); }
      V[v * 2] = X; V[v * 2 + 1] = Y;
    }
    o.mesh.geometry.getBuffer('aPosition').update();
  }

  function draw(g) {
    // drive for the springs: chest centre and head angle with the hat and pendulums at rest
    springs(g, t => { const { P } = poseAt(t); const Wm = fk(P); const c = Wm[bi.chest];
      return { cx: c[0] * 452 + c[2] * 408 + c[4], cy: c[1] * 452 + c[3] * 408 + c[5], hr: P[bi.head].r, lean: P[bi.chest].r }; });
    const { P, face, hatKick } = poseAt(g);
    P[bi.hat].r += clamp(sp.hatR, -0.25, 0.25); P[bi.hat].y += clamp(sp.hatY, -9, 9);
    if (hatKick) { const [a] = hatKick; const u = localAt(a, g); P[bi.hat].y += K(u, [[0, 0], [0.62, 0], [0.82, -16, 'out'], [1.05, 0, 'in'], [1.15, 3], [1.3, 0, 'back']]); P[bi.hat].r += K(u, [[0, 0], [0.62, 0], [0.82, -0.12, 'out'], [1.05, 0.03], [1.3, 0, 'back']]); }
    P[bi.whistle].r += clamp(sp.whR, -0.6, 0.6); P[bi.tags].r += clamp(sp.tgR, -0.5, 0.5);
    const Wm = fk(P); S.pose = P;
    for (const o of meshes) skin(o, Wm);
    if (faceMesh.mesh) {
      // a face change runs through two warped in-between drawings (1/24 s each), in and out: no snap, no fade
      const ft = 1 / 24; let shown = face;
      let prev = face, tc = null;
      for (let k = 1; k <= 6; k++) { const f = poseAt(g - k * ft / 2).face; if (f !== face) { prev = f; tc = g - (k - 1) * ft / 2; break; } }
      if (tc !== null) { const dt = g - tc;
        if (face !== 'neutral' && dt < 2 * ft) shown = face + (dt < ft ? '_1' : '_2');
        else if (face === 'neutral' && prev !== 'neutral' && dt < 2 * ft) shown = prev + (dt < ft ? '_2' : '_1'); }
      const tex = FACE[shown];
      if (shown !== 'neutral' && tex) { faceMesh.mesh.texture = tex; faceMesh.mesh.visible = true; skin(faceMesh, Wm); }
      else faceMesh.mesh.visible = false;
    }
    // shadow: under the feet, shrinks and fades as he leaves the ground
    // it stays on the ground, follows him sideways, and only shrinks and lightens a little while he is in the air (never a pale gap)
    const lift = clamp(-P[bi.root].y / 100); const ss = 1 - 0.18 * lift;
    shadow.alpha = 1 - 0.25 * lift; shadow.scale.set(P[bi.root].sx * ss, ss);
    shadow.position.set(BW / 2 * (1 - shadow.scale.x) + P[bi.root].x, 1000 * (1 - shadow.scale.y));
  }
  draw(0);
  return S;
}
