

export const MIN_SPIN = 0.3;
export const autoStop = (c, turbo) => (turbo ? 0.45 : 0.8) + (turbo ? 0.2 : 0.36) * c    ;
export function stopTimes(n, taps, turbo = false) {
  const out = Array.from({ length: n }, (_, c) => autoStop(c, turbo));
  for (const k of taps || []) if (k && k.col >= 0 && k.col < n) out[k.col] = Math.min(out[k.col], Math.max(MIN_SPIN, k.t));
  if (taps && taps.some((k) => k.all)) { const t = Math.max(MIN_SPIN, Math.max(...taps.filter((k) => k.all).map((k) => k.t))); for (let c = 0; c < n; c++) out[c] = Math.min(out[c], t + 0.08 * c); }
  return out;
}
