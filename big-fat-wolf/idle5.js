// BIG FAT WOLF: a seamless 5 s idle (key still loop). Every cycle divides 5 s, so frame 0 and frame 5 s match.
import { clamp } from './rig.js';
const S = Math.sin, PI = Math.PI, PI2 = Math.PI * 2, L = 5;
const blink = t => { for (const b of [1.15, 3.9]) { const u = (t - b) / 0.11; if (u > 0 && u < 1) return S(u * PI); } return 0; };
export function poseIdle(t, sz = 2, look = 0) {
  t = ((t % L) + L) % L;
  const P = { sz };
  const breathe = S(t / (L / 2) * PI2), sway = S(t / L * PI2);
  const heavy = clamp(sz - 2) * 0.6;
  const hipsTx = S(t / L * PI2 + 0.4) * 3 * heavy;
  P.head = { rot: sway * 1.4 + look * 3 + S(t / L * PI2 * 2 + 1) * 0.6, tx: 0, ty: 0 };
  P.neck = { rot: sway * 0.6 };
  P.chest = { rot: sway * 0.7 + S(t / L * PI2 + 1) * 1.2 * heavy, sy: 1 + breathe * 0.014, sx: 1 - breathe * 0.004 };
  P.hips = { ty: 0, tx: hipsTx, rot: hipsTx * 0.2 };
  P.jaw = { rot: 0, tx: 0, ty: 0 };
  const lid = blink(t);
  P.lidL = lid; P.lidR = lid; P.eyeW = 1; P.brow = S(t / L * PI2 * 2) * 0.6;
  P.belly = 1 + breathe * 0.01; P.cheek = 1; P.inhale = 0;
  P.earL = { rot: sway * 1.2 + Math.max(0, S((t - 2.6) / 0.5 * PI)) * ((t > 2.6 && t < 3.1) ? 9 : 0) };
  P.earR = { rot: sway * 0.8 };
  P.armL1 = { rot: sway * 1.5 + breathe * 0.8 }; P.armL2 = { rot: S(t / L * PI2 + 0.6) * 2 }; P.armL3 = { rot: S(t / L * PI2 + 1.2) * 3 };
  P.armR1 = { rot: -sway * 1.2 - breathe * 0.8 }; P.armR2 = { rot: S(t / L * PI2 + 0.9) * 2 }; P.armR3 = { rot: S(t / L * PI2 + 1.5) * 3 };
  for (let k = 1; k <= 4; k++) P['tail' + k] = { rot: S(t / (L / 2) * PI2 - k * 0.7) * (2 + k * 1.2) };
  return P;
}
