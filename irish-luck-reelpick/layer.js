


export const PICKS = [
  { key: 'r1', mode: 'REEL_1', name: 'REEL 1', line: 'MOST BONUSES. FEWEST BIG WINS.' },
  { key: 'r2', mode: 'REEL_2', name: 'REEL 2', line: 'MORE BONUSES. FEWER BIG WINS.' },
  { key: 'r3', mode: 'REEL_3', name: 'REEL 3', line: 'MORE BONUSES THAN REELS 4 TO 6.' },
  { key: 'r4', mode: 'REEL_4', name: 'REEL 4', line: 'MORE BIG WINS THAN REELS 1 TO 3.' },
  { key: 'r5', mode: 'REEL_5', name: 'REEL 5', line: 'MORE BIG WINS. FEWER BONUSES.' },
  { key: 'r6', mode: 'REEL_6', name: 'REEL 6', line: 'MOST BIG WINS. FEWEST BONUSES.' },
];
export const COLS = 6, MIN_SPIN = 0.3;
export const autoStop = (c, turbo) => (turbo ? 0.45 : 0.9) + (turbo ? 0.1 : 0.2) * c;   
export function stopTimes(tapAt, turbo = false) {   
  const out = Array.from({ length: COLS }, (_, c) => autoStop(c, turbo));
  if (tapAt != null) { const t = Math.max(MIN_SPIN, tapAt); for (let c = 0; c < COLS; c++) out[c] = Math.min(out[c], t + 0.06 * c); }
  return out;
}
