// The BONUS menu (every way to play, with a CONFIRM step over 2x) and the MENU screen (rules, pays, sound). Real text on the game's own painted pieces.
import { soc, socDom, isSocial } from './net.js';
const $ = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; };
const A = n => `./assets/${n}.webp`;
// keep: SPIN goes on playing it until it is changed; the rest are played once
const MODE = {
  BASE: { name: 'Bad Fortune', pic: 's_G', text: 'The game as she deals it.', keep: 1 },
  CROSS_HER_PALM: { name: 'Cross Her Palm', pic: 'u_13', text: 'More 13s land, so the bonuses come more often.', keep: 1 },
  TEMPT_FATE: { name: 'Tempt Fate', pic: 's_F', text: 'More fortune cards on every spin.', keep: 1 },
  DEAL_ME_IN: { name: 'Deal Me In', pic: 'card_cat', text: 'One spin with at least two cards.' },
  STORM_WARNING: { name: 'Storm Warning', pic: 'card_bolt', text: 'One spin with three lightning cards side by side.' },
  FRIDAY: { name: 'Friday the 13th', pic: 's_W', text: '13 free spins. Lightning stays on the reels.' },
  POT_LUCK: { name: 'Pot Luck', pic: 'u_q', text: 'One of the two bonuses. She picks.' },
  SEVEN_YEARS: { name: "Seven Years' Bad Luck", pic: 'card_piano', text: '7 free spins. Lightning and piano reels stay.' },
  LAST_CARD: { name: 'The Last Card', pic: 'card_coins', text: 'One card. Nothing, a big win, or the top prize.' },
  WORST_LUCK: { name: 'Worst Luck', pic: 'card_mirror', text: "Seven Years' Bad Luck, starting with a storm on the reels." },
};
for (const k of ['BASE', 'CROSS_HER_PALM', 'TEMPT_FATE', 'DEAL_ME_IN', 'FRIDAY']) MODE[k + '_LV'] = { ...MODE[k], name: MODE[k].name + ' Gentle', text: MODE[k].text + ' Smaller swings.', gentle: 1 };
const ORDER = ['BASE', 'CROSS_HER_PALM', 'TEMPT_FATE', 'DEAL_ME_IN', 'STORM_WARNING', 'FRIDAY', 'POT_LUCK', 'SEVEN_YEARS', 'LAST_CARD', 'WORST_LUCK'];
const GENTLE = ['BASE_LV', 'CROSS_HER_PALM_LV', 'TEMPT_FATE_LV', 'DEAL_ME_IN_LV', 'FRIDAY_LV'];
let G, box, gentle = false;
const cost = m => G.bet() * G.RULES.modes[m].cost, X = n => n.toLocaleString('en-US') + 'x';
function show(title, body, cls = '') { box.innerHTML = ''; const p = $('div', 'panel ' + cls), h = $('div', 'head'), c = $('button', 'close', 'X'); c.setAttribute('aria-label', 'Close'); c.onclick = close;
  h.append($('h1', '', title), c); p.append(h, body); socDom(p); box.append(p); box.style.display = 'flex'; Menus.open = true; upAt = performance.now(); return p; }
let upAt = 0;
function close() { G.Sound.play('click', 0); box.style.display = 'none'; box.innerHTML = ''; setTimeout(() => { Menus.open = false; }, 60); }
function hide() { box.style.display = 'none'; box.innerHTML = ''; Menus.open = false; }
const btn = (label, fn, cls = '') => { const b = $('button', 'btn ' + cls, label); b.onclick = () => { G.Sound.play('click', 0); fn(); }; return b; };
export const Menus = {
  MODE, open: false,
  init(g) { G = g; box = $('div', 'menus'); document.body.append(box); for (const e of ['pointerdown', 'pointerup', 'wheel', 'touchmove']) box.addEventListener(e, v => v.stopPropagation());
    // One touch, one press: a phone sends a late click after every tap, and it used to land on the menu the tap had just opened. A press counts
    // only if the finger went down on this same panel, a moment after it appeared. (detail 0 = keyboard, always allowed.)
    let from = null; box.addEventListener('pointerdown', () => { from = performance.now() - upAt > 350 ? box.firstChild : null; }, true);
    box.addEventListener('click', v => { if (v.detail && from !== box.firstChild) { v.stopPropagation(); v.preventDefault(); } from = null; }, true); },
  bonus() {
    const b = $('div', 'body'), tabs = $('div', 'tabs'); tabs.append(btn('Full swing', () => { gentle = false; Menus.bonus(); }, gentle ? '' : 'on'), btn('Gentle', () => { gentle = true; Menus.bonus(); }, gentle ? 'on' : '')); b.append(tabs);
    const g = $('div', 'grid'); for (const m of (gentle ? GENTLE : ORDER).filter(m => !G.noBuy || MODE[m].keep)) { const d = MODE[m], on = G.mode() === m, t = $('button', 'tile' + (on ? ' on' : ''));
      t.innerHTML = `<img src="${A(d.pic)}" alt=""><span class="nm">${d.name.replace(' Gentle', '')}</span><span class="tx">${d.text}</span><span class="pr">${G.money(cost(m))}</span><span class="ac">${on ? 'PLAYING' : d.keep ? 'PLAY' : 'BUY'}</span>`;
      t.onclick = () => { G.Sound.play('card_lift', 0); if (on) close(); else if (G.RULES.modes[m].cost > 2) Menus.confirm(m); else { G.setMode(m); close(); } }; g.append(t); }
    b.append(g); show('How bad do you want it?', b);
  },
  confirm(m) {
    const d = MODE[m], r = G.RULES.modes[m], b = $('div', 'body ask');
    b.innerHTML = `<img src="${A(d.pic)}" alt=""><h2>${d.name}</h2><p>${d.text}</p><p class="big">${G.money(cost(m))}</p><p>${d.keep ? 'For every spin until you change it' : 'Played once'}. That is ${r.cost}x your ${G.money(G.bet())} bet.<br>Top prize ${X(r.max)} the bet. RTP ${r.rtp}%.</p>${m === 'LAST_CARD' ? `<p class="warn">About 2 in 3 cards are blank and pay nothing.</p>` : ''}`;
    const row = $('div', 'row'); row.append(btn('Cancel', () => Menus.bonus()), btn(d.keep ? 'Confirm' : 'Confirm and buy', () => { close(); Menus.open = false; d.keep ? G.setMode(m) : G.buy(m); }, 'red')); b.append(row); show('Sure about this?', b, 'small');
  },
  // one message and one button; with fn the button does something as it closes
  note(title, text, label = 'OK', fn) { const b = $('div', 'body ask', `<p>${text}</p>`); b.append(btn(label, () => { hide(); if (fn) fn(); }, 'red')); const p = show(title, b, 'small'); if (fn) p.querySelector('.close').remove(); },
  // a round left part-way last time: which one it was, then watch the rest or go straight to its result
  back(m, bet, watch, skip) { const d = MODE[m], b = $('div', 'body ask', `<img src="${A(d.pic)}" alt=""><h2>${m === 'BASE' ? 'A spin' : d.name}</h2><p>You left this round before it ended, on a ${G.money(bet)} bet.<br>It costs nothing more to finish.</p>`), r = $('div', 'row');
    r.append(btn('Skip to the result', () => { hide(); skip(); }), btn('Watch it', () => { hide(); watch(); }, 'red')); b.append(r); show('Welcome back', b, 'small').querySelector('.close').remove(); },
  auto(run, each) { const b = $('div', 'body ask', `<p>How many spins? Each one costs ${G.money(each)}.<br>Press AUTO to stop at any time.</p>`), r = $('div', 'row'); for (const n of [10, 25, 50, 100]) r.append(btn(String(n), () => { hide(); run(n); }, 'red')); b.append(r); show('Auto', b, 'small'); },
  replay(v, again, fn) { const x = n => n.toLocaleString('en-US', { maximumFractionDigits: 2 }) + 'x', pm = v.book.payoutMultiplier / 100, b = $('div', 'body rules rep');
    b.innerHTML = `<section class="sheet"><table>${[['Mode', MODE[v.mode].name], ['Base Bet', G.money(v.bet)], ['Cost Multiplier', x(v.cost)], ['Total Bet Cost', G.money(v.bet * v.cost)], ['Payout Multiplier', x(pm)], ['Total Win', G.money(v.bet * pm)]].map(([a, c]) => `<tr><td>${a}</td><td>${c}</td></tr>`).join('')}</table><p>This is a replay of a previous round. No bets will be placed.</p></section>`;
    const r = $('div', 'row'); r.append(btn(again ? 'PLAY AGAIN' : 'START REPLAY', () => { hide(); fn(); }, 'red big')); b.append(r); document.querySelector('.strip')?.remove(); show('Bet Replay', b, 'small').querySelector('.close').remove(); },
  replayStrip(v) { document.querySelector('.strip')?.remove(); const s = $('div', 'strip', `<b>Replay: ${MODE[v.mode].name}</b><span>${G.money(v.bet)} x ${v.cost.toLocaleString('en-US')} = ${G.money(v.bet * v.cost)}</span>`); socDom(s); document.body.append(s); },
  poor() { const b = $('div', 'body ask', '<p>Your balance does not cover that one.</p>'); b.append(btn('OK', close, 'red')); show('Not enough', b, 'small'); },
  rules() {
    const R = G.RULES, b = $('div', 'body rules'), name = { G: 'Lucky coin', O: 'Horseshoe', V: 'Four-leaf clover', L: 'Ladybird', B: 'Wishbone', C: 'Club', S: 'Spade', H: 'Heart', D: 'Diamond' };
    const snd = $('div', 'tabs'); for (const [k, n] of [['music', 'Music'], ['sfx', 'Sounds']]) snd.append(btn(`${n}: ${G.Sound.muted(k) ? 'off' : 'on'}`, () => { G.Sound.toggle(k); Menus.rules(); }, G.Sound.muted(k) ? '' : 'on')); b.append(snd);
    const img = (p, c = '') => `<img class="${c}" src="${A(p)}" alt="">`, sheet = (t, h, c = '') => `<section class="sheet ${c}"><h3>${t}</h3>${h}</section>`;
    const row = m => `<tr><td>${img(MODE[m].pic)}<span>${MODE[m].name}</span></td><td>${X(R.modes[m].cost)}</td><td>${R.modes[m].rtp}%</td><td>${X(R.modes[m].max)}</td></tr>`;
    const card = (p, n, t) => `<div class="cd">${img(p)}<p><b>${n}</b>${t}</p></div>`;
    const S7 = R.sevenDecks ? sheet("The two Seven Years' decks", `<p>Win this bonus on the reels and the deck is wilder: lightning jumps more often, and the biggest wins come up more often. Buy it, or draw it in Pot Luck, and the deck is steadier: more pianos, so it returns its price more often and the biggest wins are rarer. Both give 7 free spins and both can pay the top prize.</p><table><tr><th>Deck</th><th>Lightning jumps</th><th>Card weights: lightning / cat / piano / mirror / ladder</th></tr>${R.sevenDecks.rows.map(q => `<tr>${q.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</table>`, 'wide') : '';
    b.append($('div', 'sheets', sheet('Ways to play', `<table class="modes"><tr><th>Mode</th><th>Cost (x bet)</th><th>RTP</th><th>Top prize (x bet)</th></tr>${[...ORDER, ...GENTLE].map(row).join('')}</table>
<p>Gentle modes pay smaller top prizes and swing less. Every prize is worked out on your bet, not on the mode's cost. Modes marked BUY are played once.</p>`, 'wide')
+ sheet('What pays', `<p>5 reels, 4 rows, 40 fixed lines. Three or more of the same symbol on a line, starting from the left reel, pays. Only the longest run on each line pays. Wilds stand in for every symbol except the 13.</p>
<div class="pays">${'GOVLBCSHD'.split('').map(l => `<div>${img('s_' + l)}<b>${name[l]}</b><dl>${[5, 4, 3].map((n, i) => `<dt>${n}</dt><dd>${R.pay[l][2 - i] / 10}x</dd>`).join('')}</dl></div>`).join('')}</div><p>The small number is how many land in a row. Pays are multiples of your bet, for each line.</p>`, 'wide')
+ sheet('Fortune cards', `<p>When a card lands face down she turns it over. Every card leaves a wild where it lay, then does its worst:</p>
${card('card_bolt', 'Lightning', 'The square becomes a wild worth x2, x3, x5 or x10. It can jump to a square beside it, which becomes a wild worth x2.')}
${card('card_piano', 'Piano', 'A grand piano flattens the reel. The whole reel turns wild.')}
${card('card_cat', 'Black cat', 'The cat walks along the row. Every square it steps on turns wild.')}
${card('card_mirror', 'Broken mirror', 'Bonus only. The reel is copied onto the reel beside it. Wilds and cards already there stay.')}
${card('card_ladder', 'Ladder', 'Bonus only. Every lightning value climbs one rung: x2 to x3, x3 to x5, x5 to x10.')}
${card('card_noroom', 'No room', "Seven Years' Bad Luck only. When every square is already wild there is nowhere for a card to land, so that spin deals none.")}`)
+ sheet('Storms', `<div class="pic">${img('s_W')}${img('u_x15')}${img('s_W')}</div><p>Lightning squares that touch, side by side or one above the other, join into one storm. Their values are multiplied together: x3 beside x5 is x15. A line that wins through a storm is multiplied by it once. If a line runs through two separate storms, their values are added. One storm can only grow so big:</p><table><tr><th>Where</th><th>Biggest storm</th><th>Gentle</th></tr>${[['Paid spins', 'BASE', 'gBASE'], ['Storm Warning spin', 'STORM_WARNING'], ['Friday the 13th', 'FRIDAY', 'gFRIDAY'], ["Seven Years' Bad Luck", 'SEVEN', 'gSEVEN'], ['Worst Luck', 'WORST']].map(([n, a, g]) => `<tr><td>${n}</td><td>x${R.storm[a].toLocaleString('en-US')}</td><td>${g ? 'x' + R.storm[g] : ''}</td></tr>`).join('')}</table>`)
+ sheet('Friday the 13th', `<div class="pic">${img('u_13')}${img('u_13')}${img('u_13')}</div><p>Three 13s on reels 1, 3 and 5 start 13 free spins. Every free spin deals at least one card. Lightning stays on the reels for the whole bonus. No 13s land in the bonus.</p>`)
+ sheet("Seven Years' Bad Luck", `<div class="pic">${img('u_13')}${img('u_13')}${img('u_13')}${img('u_13')}</div><p>Four or more 13s start 7 free spins. Lightning stays, and every reel a piano flattens stays wild. Every free spin deals at least one card, unless every square is already wild. No 13s land in the bonus.</p>`)
+ S7
+ sheet('Worst Luck and Pot Luck', `<p>Worst Luck is Seven Years' Bad Luck with a storm already on the reels. Pot Luck plays one of the two bonuses, picked at random.</p>`)
+ sheet('The Last Card', `<p>She turns one card. About 2 in 3 cards are blank and pay nothing.</p><table><tr><th>Card</th><th>Pays (x bet)</th><th>Chance</th></tr>${R.deck.map(d => `<tr><td>${{ BLANK: 'Nothing', BIG: 'Big', BIGGER: 'Bigger', TOP: 'Top prize' }[d.card]}</td><td>${X(d.pay)}</td><td>${(d.chance * 100 / R.deck.reduce((a, q) => a + q.chance, 0)).toFixed(2)}%</td></tr>`).join('')}</table>`)
+ sheet('Top prize', `<p>When a round reaches its mode's top prize, the round ends and pays it.</p>`)
+ sheet('Buttons', `<div class="keys">${[['bt_spin', 'SPIN plays a round. Press it again to skip to the result. The space bar also spins.'], ['bt_minus', 'Lowers the bet.'], ['bt_plus', 'Raises the bet.'], ['bt_turbo', 'TURBO plays faster.'], ['bt_auto', 'AUTO plays a number of spins you choose. Press it again to stop.'], ['bt_bonus', 'BONUS opens every way to play.']].map(([p, t]) => `<div>${img(p)}<p>${t}</p></div>`).join('')}</div>`)
+ sheet('Fair play', `<p>Every round's result is set before the reels move, and nothing carries over from one paid round to the next.</p><p>Malfunction voids all wins and plays. A consistent internet connection is required. In the event of a disconnection, reload the game to finish any uncompleted rounds. The expected return is calculated over many plays. The game display is not representative of any physical device and is for illustrative purposes only. Winnings are settled according to the amount received from the Remote Game Server and not from events within the web browser. TM and © 2026 Engine.</p>`, 'wide')));
    show('The small print', b, 'ruled'); box.querySelector('h1').innerHTML = `<img src="${A('logo')}" alt="Bad Fortune"><span>The small print</span>`; socDom(box);
  },
};
