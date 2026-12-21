// painted pop-up boards: mode menu + confirm, rules, auto count, errors, replay
import { sprite, put, nine, fitImg } from './draw.js';
import { shape, dot, INK } from './art/ink.js';
import { fish, FISH_IDS } from './art/fish.js';
import { frame, LURES, LURE_IDS } from './art/frames.js';
import { money, say } from './money.js';

const rr = (x, y, w, h, r) => `M ${x + r} ${y} L ${x + w - r} ${y} C ${x + w} ${y} ${x + w} ${y} ${x + w} ${y + r} L ${x + w} ${y + h - r} C ${x + w} ${y + h} ${x + w} ${y + h} ${x + w - r} ${y + h} L ${x + r} ${y + h} C ${x} ${y + h} ${x} ${y + h} ${x} ${y + h - r} L ${x} ${y + r} C ${x} ${y} ${x} ${y} ${x + r} ${y} Z`;
const TONES = { wood: ['#6b4c31', '#4a3421'], paper: ['#efe2c2', '#cbb98f'], gold: ['#e2ad3c', '#a9791d'], slate: ['#56707a', '#3a4e56'], dark: ['#241a12', '#160f0a'], grey: ['#6f665a', '#544d44'], green: ['#4f8a5b', '#35603f'] };
// painted boards of any size
export function board(ctx, x, y, w, h, tone) {
  const c = Math.min(h * 0.42, 16);
  if (tone === 'wood') nine(ctx, 'tray', x - 4, y - 4, w + 8, h + 8, 150, Math.min(46, h * 0.22));
  else if (tone === 'paper') nine(ctx, 'card', x, y, w, h, 70, c);
  else if (tone === 'dark' || tone === 'slate') nine(ctx, 'window', x, y, w, h, 60, c);
  else if (tone === 'gold') nine(ctx, 'btn', x, y, w, h, 70, Math.min(h * 0.32, 20));
  else if (tone === 'grey') nine(ctx, 'squareOff', x, y, w, h, 60, c);
  else nine(ctx, 'square', x, y, w, h, 60, c);
}
export function text(ctx, str, x, y, size, fill = '#f3e7cf', o = {}) {
  str = say(str); ctx.save(); ctx.font = `${size}px LureInk`; ctx.textAlign = o.align || 'center'; ctx.textBaseline = 'alphabetic';
  if (o.max) { const w = ctx.measureText(str).width; if (w > o.max) ctx.font = `${size * o.max / w}px LureInk`; }
  if (o.out) { ctx.lineJoin = 'round'; ctx.strokeStyle = INK; ctx.lineWidth = o.out; ctx.strokeText(str, x, y); }
  ctx.fillStyle = fill; ctx.fillText(str, x, y); ctx.restore();
}
function wrap(ctx, str, size, w) {
  ctx.font = `${size}px LureInk`; const out = []; let line = '';
  for (const word of say(str).split(' ')) { const t = line ? line + ' ' + word : word; if (ctx.measureText(t).width > w && line) { out.push(line); line = word; } else line = t; }
  if (line) out.push(line); return out;
}

const MODEINFO = {
  LIVE_BAIT: { name: 'LIVE BAIT', cost: 2, about: 'More bait tins, more fish bites. Stays on until switched off.' },
  BIG_CATCH: { name: 'BIG CATCH', cost: 75, about: 'Straight into a fish fight. You choose the water.' },
  MONSTER_CATCH: { name: 'MONSTER CATCH', cost: 250, about: 'More casts, a steeper multiplier, bigger fish. You choose the water.' },
};
const BUYS = ['BIG_CATCH', 'MONSTER_CATCH'], WATERS = ['CALM', 'STANDARD', 'ROUGH'];
// the water is part of the bet: each one is its own bet mode with its own results table (all return 96.50%)
export const waterMode = (base, water) => (water === 'CALM' || water === 'ROUGH' ? `${base}_${water}` : base);
export const baseOf = (m) => m.replace(/_(CALM|ROUGH)$/, '');
export const waterOf = (m) => (/_CALM$/.test(m) ? 'CALM' : /_ROUGH$/.test(m) ? 'ROUGH' : 'STANDARD');
export const isBuy = (m) => BUYS.includes(baseOf(m));
// shown on the confirm pop-up: [top win, how often a fight returns its cost or more, one line]
export const WATER_FACT = {
  BIG_CATCH: { CALM: [5000, 'Smaller top win and steadier fights, with more small and mid-size wins.'], STANDARD: [25000, 'The original fight.'], ROUGH: [25000, 'Steeper multiplier, bigger chance at the top fish, fewer mid-size wins.'] },
  MONSTER_CATCH: { CALM: [8000, 'Smaller top win and steadier fights, with more small and mid-size wins.'], STANDARD: [25000, 'The original fight.'], ROUGH: [25000, 'Much steeper multiplier and a bigger chance at the top fish.'] },
};
export const modeName = (m) => { const b = MODEINFO[baseOf(m)]; return b ? (waterOf(m) === 'STANDARD' ? b.name : `${b.name}  ${waterOf(m)}`) : 'BASE GAME'; };

export function rulePages(maxX) {
  return [
    { title: 'MODES', table: [['MODE', 'COST', 'RTP', 'MAX WIN'], ['BASE GAME', '1x', '96.50%', `${maxX}x`], ['LIVE BAIT', '2x', '96.50%', `${maxX}x`], ['BIG CATCH', '75x', '96.50%', `${maxX}x`], ['BIG CATCH CALM', '75x', '96.50%', `${WATER_FACT.BIG_CATCH.CALM[0]}x`], ['BIG CATCH ROUGH', '75x', '96.50%', `${WATER_FACT.BIG_CATCH.ROUGH[0]}x`], ['MONSTER CATCH', '250x', '96.50%', `${maxX}x`], ['MONSTER CATCH CALM', '250x', '96.50%', `${WATER_FACT.MONSTER_CATCH.CALM[0]}x`], ['MONSTER CATCH ROUGH', '250x', '96.50%', `${WATER_FACT.MONSTER_CATCH.ROUGH[0]}x`]],
      lines: ['Cost and max win are multiples of the base bet.', 'Big Catch and Monster Catch come in three waters. Calm, Standard and Rough all return 96.50%: they differ in how often and how big the wins are. You choose the water before you pay, and it never changes after.'] },
    { title: 'HOW A CAST PAYS', lines: ['Tap CAST (or press the space bar). The line goes out and the lures land on the lake; the board plays itself. There is nothing to move.', 'The result is set when you bet. Nothing you do on the board changes it.', 'Three or more of the same lure in a line pay. They pop, more drop in, and chains carry on.',
      'In a paid cast, a line of exactly three on the first drop pays nothing. Longer lines, and every line in the chain after it, pay.', 'The bait tin stands in for any lure.'] },
    { title: 'LURES', lures: true, lines: ['Pays for 3, 4, 5 and 6 in a line, as multiples of the base bet, before line tension.'] },
    { title: 'LINE TENSION', lines: ['Every lure cleared tightens the line. At 8, 16, 24 and 36 lures the multiplier steps to x2, x3, x5 and x8 for the next drop.', 'A cleared bait tin adds 2 extra.',
      'Clear enough lures in one cast and a fish takes the bait: 22 in the base game, 25 with Live Bait.'] },
    { title: 'THE FISH FIGHT', lines: ['You get 8 casts to bring the fish to the net (10 in Monster Catch). Calm water gives more casts, Rough water fewer. Every line pulls it closer, longer lines pull harder.', 'The multiplier climbs as the fish nears the net.',
      'Land it and you also win the catch. Lines already paid are kept if it gets away.', 'The odds of each fish differ between a fight won by casting, Big Catch and Monster Catch.'] },
    { title: 'DISCLAIMER', lines: ['Malfunction voids all wins and plays.', 'A consistent internet connection is required. In the event of a disconnection, reload the game to finish any uncompleted rounds.',
      'The expected return is calculated over many plays. The game display is not representative of any physical device and is for illustrative purposes only.', 'Winnings are settled according to the amount received from the Remote Game Server and not from events within the web browser.', 'TM and \u00a9 2026 Engine.'] },
  ];
}

// draws the open pop-up and returns its clickable rectangles [{id, x, y, w, h}]
export function drawPanel(ctx, L, P, info, px) {
  const hits = [], w = Math.min(L.w - 16, 460), h = Math.min(L.h - 10, P.kind === 'confirm' && isBuy(P.mode) ? 390 : P.kind === 'confirm' || P.kind === 'error' || P.kind === 'auto' || P.kind === 'replay' ? 250 : 560);
  const x = (L.w - w) / 2, y = (L.h - h) / 2, k = Math.min(1, h / 560, w / 400);
  ctx.save(); ctx.fillStyle = 'rgba(15,20,24,.55)'; ctx.fillRect(-2000, -2000, 6000, 6000); ctx.restore();
  board(ctx, x, y, w, h, 'wood', px, true);
  const btn = (id, label, bx, by, bw, bh, tone = 'slate') => { board(ctx, bx, by, bw, bh, tone, px); text(ctx, label, bx + bw / 2, by + bh * 0.66, Math.min(22, bh * 0.46), '#fbf1da', { max: bw - 12, out: 4 }); hits.push({ id, x: bx, y: by, w: bw, h: bh }); };
  if (P.kind === 'modes') {
    const t = Math.max(18, 40 * k); text(ctx, 'GAME MODES', x + w / 2, y + t * 1.15, t, '#f2c14e', { out: t * 0.14 });
    const top = y + t * 1.5, ch = (h - t * 1.5 - 14 - Math.max(34, 46 * k)) / 3;
    ['LIVE_BAIT', 'BIG_CATCH', 'MONSTER_CATCH'].forEach((id, i) => {
      const m = MODEINFO[id], cy = top + i * ch, bw = Math.min(118, w * 0.3);
      board(ctx, x + 12, cy + 3, w - 24, ch - 6, 'paper', px);
      const is = Math.min(ch * 0.8, 74);
      fitImg(ctx, id === 'LIVE_BAIT' ? 'bait' : id === 'BIG_CATCH' ? 'bass' : 'catfish', x + 22 + is / 2, cy + ch / 2, is, is);
      const tx = x + 30 + is, tw = w - 24 - is - bw - 40, fs = Math.min(17, ch * 0.16);
      text(ctx, m.name, tx, cy + fs * 2, fs * 1.35, '#24190e', { align: 'left', max: tw });
      wrap(ctx, m.about, fs * 0.86, tw).slice(0, 4).forEach((l, j) => text(ctx, l, tx, cy + fs * 3.3 + j * fs, fs * 0.86, '#4a3624', { align: 'left' }));
      text(ctx, `${m.cost}x  ${money(info.bet * m.cost)}`, x + w - 22 - bw / 2, cy + ch * 0.34, fs, '#24190e', { max: bw });
      btn('mode:' + id, id === 'LIVE_BAIT' ? (info.live ? 'ON' : 'OFF') : 'START', x + w - 22 - bw, cy + ch * 0.46, bw, Math.min(48, ch * 0.4), id === 'LIVE_BAIT' ? (info.live ? 'green' : 'grey') : 'gold');
    });
    btn('close', 'CLOSE', x + w / 2 - 70, y + h - Math.max(34, 46 * k) - 8, 140, Math.max(34, 46 * k));
  } else if (P.kind === 'confirm') {
    const m = MODEINFO[baseOf(P.mode)], buy = isBuy(P.mode), wa = P.water || 'STANDARD', fact = buy ? WATER_FACT[baseOf(P.mode)][wa] : null;
    text(ctx, m.name, x + w / 2, y + (buy ? h * 0.135 : 52), buy ? Math.max(18, 34 * Math.min(1, h / 390)) : 34, '#f2c14e', { out: 5, max: w - 40 });
    if (buy) {
      const q = Math.min(1, h / 390), f = (n) => Math.max(9, n * q);
      text(ctx, 'CHOOSE YOUR WATER', x + w / 2, y + h * 0.235, f(18), '#c6b391', { max: w - 100 });
      const sw = (w - 56) / 3, sh = Math.max(26, h * 0.125);
      WATERS.forEach((n, i) => btn('water:' + n, n, x + 20 + i * (sw + 8), y + h * 0.26, sw, sh, n === wa ? 'gold' : 'grey'));
      text(ctx, `TOP WIN ${fact[0].toLocaleString('en-US')}x`, x + w / 2, y + h * 0.5, f(21), '#f3e7cf', { max: w - 100 });
      wrap(ctx, fact[1], f(15), w - 110).slice(0, 3).forEach((l, i) => text(ctx, l, x + w / 2, y + h * 0.58 + i * f(18), f(15), '#c6b391', { max: w - 100 }));
      text(ctx, `START FOR ${money(info.bet * m.cost)}?`, x + w / 2, y + h * 0.765, f(22), '#f3e7cf', { max: w - 110 });
      const bh = Math.max(30, h * 0.14);
      btn('back', 'BACK', x + 20, y + h - bh - 14, w / 2 - 30, bh); btn('go:' + waterMode(baseOf(P.mode), wa), 'CONFIRM', x + w / 2 + 10, y + h - bh - 14, w / 2 - 30, bh, 'gold');
    } else {
      text(ctx, `START FOR ${money(info.bet * m.cost)}?`, x + w / 2, y + 100, 24, '#f3e7cf', { max: w - 40 });
      text(ctx, `${m.cost}x the bet of ${money(info.bet)}`, x + w / 2, y + 130, 16, '#c6b391', { max: w - 40 });
      btn('back', 'BACK', x + 20, y + h - 74, w / 2 - 30, 54); btn('go:' + P.mode, 'CONFIRM', x + w / 2 + 10, y + h - 74, w / 2 - 30, 54, 'gold');
    }
  } else if (P.kind === 'auto') {
    text(ctx, 'AUTO CAST', x + w / 2, y + 46, 30, '#f2c14e', { out: 4 });
    const bw = (w - 60) / 2;
    [10, 25, 50, 100].forEach((n, i) => btn('auto:' + n, `${n} CASTS`, x + 20 + (i % 2) * (bw + 20), y + 66 + Math.floor(i / 2) * 58, bw, 48, 'gold'));
    btn('close', 'CANCEL', x + w / 2 - 70, y + h - 56, 140, 44);
  } else if (P.kind === 'info') {
    const pg = info.pages[P.page], t = Math.max(15, 32 * k), fs = Math.max(8.4, 17 * k);
    text(ctx, pg.title, x + w / 2, y + t * 1.3, t, '#f2c14e', { out: t * 0.14, max: w - 30 });
    let yy = y + t * 1.9;
    if (pg.table) {
      const cw = [0.4, 0.16, 0.2, 0.24], rh = fs * 1.9;
      board(ctx, x + 12, yy, w - 24, rh * pg.table.length + 10, 'dark', px);
      pg.table.forEach((row, r) => { let cx = x + 28; row.forEach((c, i) => { const cwid = (w - 56) * cw[i]; text(ctx, c, cx + cwid / 2, yy + 8 + rh * r + fs, fs * 0.92, r ? '#f3e7cf' : '#f2c14e', { max: cwid - 6 }); cx += cwid; }); });
      yy += rh * pg.table.length + 24;
    }
    for (const line of pg.lines) { for (const l of wrap(ctx, line, fs, w - 40)) { yy += fs * 1.18; text(ctx, l, x + w / 2, yy, fs); } yy += fs * 0.55; }
    if (pg.lures) {
      const rh = Math.min(48, (y + h - 66 - yy) / 6);
      LURE_IDS.forEach((id, i) => { const ry = yy + i * rh; fitImg(ctx, id, x + 24 + rh / 2, ry + rh / 2, rh * 1.05, rh * 1.05);
        text(ctx, LURES[id].name, x + 30 + rh, ry + rh * 0.68, fs, '#f3e7cf', { align: 'left', max: w * 0.34 });
        text(ctx, info.pay[i].map((v) => `${v / 10 * info.ks}x`.replace(/(\.\d\d)\d+x/, '$1x')).join('  '), x + w - 20, ry + rh * 0.68, fs, '#f2c14e', { align: 'right', max: w * 0.45 }); });
    }
    const by = y + h - 56, bw = (w - 56) / 3;
    btn('page:-1', 'BACK', x + 18, by, bw, 44); btn('close', 'CLOSE', x + 28 + bw, by, bw, 44, 'gold'); btn('page:1', `NEXT ${P.page + 1}/${info.pages.length}`, x + 38 + bw * 2, by, bw, 44);
  } else if (P.kind === 'error') {
    text(ctx, P.title, x + w / 2, y + 60, 28, '#f2c14e', { out: 4, max: w - 30 });
    wrap(ctx, P.body, 18, w - 50).forEach((l, i) => text(ctx, l, x + w / 2, y + 104 + i * 24, 18));
    if (P.close) btn('close', 'OK', x + w / 2 - 70, y + h - 64, 140, 48, 'gold');
  } else if (P.kind === 'replay') {
    text(ctx, 'BET REPLAY', x + w / 2, y + 38, 26, '#f2c14e', { out: 4 });
    P.rows.forEach(([a, b], i) => { text(ctx, a, x + 24, y + 66 + i * 22, 15, '#c6b391', { align: 'left' }); text(ctx, b, x + w - 24, y + 66 + i * 22, 15, '#f3e7cf', { align: 'right', max: w * 0.45 }); });
    btn('replay', P.done ? 'PLAY AGAIN' : 'START REPLAY', x + w / 2 - 90, y + h - 58, 180, 46, 'gold');
  }
  return hits;
}
export { FISH_IDS };
