

export const REELS = 5;
export const MIN_SPIN = 0.35;                 
export const autoStop = (c, turbo) => (turbo ? 0.55 : 1.1) + (turbo ? 0.18 : 0.42) * c;   

export function stopTimes(taps, turbo = false, tapsOn = true) {
  const out = Array.from({ length: REELS }, (_, c) => autoStop(c, turbo));
  if (!tapsOn) return out;
  for (const k of taps || []) if (k && k.reel >= 0 && k.reel < REELS) out[k.reel] = Math.min(out[k.reel], Math.max(MIN_SPIN, k.t));
  return out;
}

export function landedBoard(ev) { const b = ev.find((e) => e.type === 'board'); return b ? b.cells.slice() : null; }
