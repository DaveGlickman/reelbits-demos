// MENU (rules, pays, sound) and BONUS (every way to play, with a CONFIRM step over 2x), auto spin, notices and Bet Replay.
// Real text on the game's own painted plaque; every word goes through the social-casino wording (net.js).
import { soc, socDom, money } from './net.js';
const $ = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; };
const A = n => `./assets/${n}.webp`;
// keep: SPIN goes on playing it until it is changed; the others are played once
export const MODE = {
  BASE: { name: 'Fowl Mouth', pic: 's1', keep: 1, text: 'The room as it is.' },
  TOP_UP: { name: 'Top Up', pic: 'jar', keep: 1, text: "The jar starts a quarter full. Smash it for the full Vicar's Tea." },
  DOUBLE_DUTCH: { name: 'Double Trouble', pic: 'ov_x2', keep: 1, text: 'Two squares sworn at already, and two swears for every win.' },
  STRONG_WORDS: { name: 'Strong Language', pic: 'ov_bubble', keep: 1, text: 'Three squares sworn at already, three swears a win, x3 and up.' },
  LAST_DROP: { name: 'Last Drop', pic: 'coin0', text: "One spin, jar three quarters full, six squares sworn at. Smash it for 30x and the Vicar's Tea." },
  VICARS_TEA: { name: "Vicar's Tea", pic: 's0', text: '8 free spins. Squares and jar stay for the whole bonus.' },
  TEA_AND_CAKE: { name: 'Tea and Sympathy', pic: 's3', text: "Vicar's Tea with 10 spins, six squares sworn at and a bigger jar." },
  LIVE_ON_AIR: { name: 'Live on Air', pic: 'ov_x5', text: '10 free spins. Four swears a win, x3 and up.' },
  WATERSHED: { name: 'After the Watershed', pic: 's10', text: 'Live on Air with 11 spins and five squares sworn at.' },
};
const SYM = ['Teapot', 'Teacup', 'Hand bell', 'Sponge cake', 'Scone', 'Spectacles', 'A', 'K', 'Q', 'J'];
let G, box;
const X = n => n.toLocaleString('en-US') + 'x', cost = m => G.bet() * G.R.modes[m].cost;
function show(title, body, cls = '') {
  box.innerHTML = ''; const p = $('div', 'panel ' + cls), h = $('div', 'head'), c = $('button', 'close', 'X'); c.setAttribute('aria-label', 'Close'); c.onclick = close;
  h.append($('h1', '', title), c); p.append(h, body); socDom(p); box.append(p); box.style.display = 'flex'; Menus.open = true; return p;
}
function hide() { box.style.display = 'none'; box.innerHTML = ''; Menus.open = false; }
function close() { G.click(); hide(); }
const btn = (label, fn, cls = '') => { const b = $('button', 'btn ' + cls, label); b.onclick = () => { G.click(); fn(); }; return b; };
const ask = (title, html, buttons) => { const b = $('div', 'body ask', html), r = $('div', 'row'); r.append(...buttons); b.append(r); return show(title, b, 'small'); };
export const Menus = {
  open: false,
  init(g) { G = g; box = $('div', 'menus'); document.body.append(box); for (const e of ['pointerdown', 'pointerup', 'wheel', 'touchmove']) box.addEventListener(e, v => v.stopPropagation()); },
  hide,
  bonus() {
    const b = $('div', 'body'), g = $('div', 'grid');
    for (const [m, d] of Object.entries(MODE)) {
      if (G.noBuy && m !== 'BASE') continue;
      const on = G.mode() === m, t = $('button', 'tile' + (on ? ' on' : ''));
      t.innerHTML = `<img src="${A(d.pic)}" alt=""><span class="nm">${d.name}</span><span class="tx">${d.text}</span><span class="pr">${money(cost(m))}</span><span class="ac">${on ? 'PLAYING' : d.keep ? 'PLAY' : 'BUY'}</span>`;
      t.onclick = () => { G.click(); if (on) hide(); else if (G.R.modes[m].cost > 2 || !d.keep) Menus.confirm(m); else { G.setMode(m); hide(); } };
      g.append(t);
    }
    b.append(g); show('Choose your poison', b);
  },
  confirm(m) {
    const d = MODE[m], r = G.R.modes[m];
    ask('Sure about this?', `<img src="${A(d.pic)}" alt=""><h2>${d.name}</h2><p>${d.text}</p><p class="big">${money(cost(m))}</p><p>${d.keep ? 'For every spin until you change it' : 'Played once'}. That is ${r.cost}x your ${money(G.bet())} bet.<br>Top prize ${X(r.max)} the bet. RTP ${r.rtp}%.</p>`,
      [btn('Cancel', () => Menus.bonus()), btn(d.keep ? 'Confirm' : 'Confirm and buy', () => { hide(); d.keep ? G.setMode(m) : G.buy(m); }, 'red')]);
  },
  note(title, text, label = 'OK', fn) { const p = ask(title, `<p>${text}</p>`, [btn(label, () => { hide(); if (fn) fn(); }, 'red')]); if (fn) p.querySelector('.close').remove(); },
  auto(run, each) { ask('Auto spin', `<p>How many spins? Each one costs ${money(each)}.<br>Press AUTO to stop at any time.</p>`, [10, 25, 50, 100].map(n => btn(String(n), () => { hide(); run(n); }, 'red'))); },
  replay(v, again, fn) {
    const x = n => n.toLocaleString('en-US', { maximumFractionDigits: 2 }) + 'x', pm = v.book.payoutMultiplier / 100;
    const p = ask('Bet Replay', `<table class="rep">${[['Mode', MODE[v.mode].name], ['Base Bet', money(v.bet)], ['Cost Multiplier', x(v.cost)], ['Total Bet Cost', money(v.bet * v.cost)], ['Payout Multiplier', x(pm)], ['Total Win', money(v.bet * pm)]].map(([a, c]) => `<tr><td>${a}</td><td>${c}</td></tr>`).join('')}</table><p>This is a replay of a previous round. No bets will be placed.</p>`,
      [btn(again ? 'PLAY AGAIN' : 'START REPLAY', () => { hide(); fn(); }, 'red big')]);
    document.querySelector('.strip')?.remove(); p.querySelector('.close').remove();
  },
  replayStrip(v) { document.querySelector('.strip')?.remove(); const s = $('div', 'strip', `<b>Replay: ${MODE[v.mode].name}</b> <span>${money(v.bet)} x ${v.cost.toLocaleString('en-US')} = ${money(v.bet * v.cost)}</span>`); socDom(s); document.body.append(s); },
  rules() {
    const R = G.R, b = $('div', 'body rules');
    const sheet = (t, h) => `<section><h3>${t}</h3>${h}</section>`, img = (p, c = '') => `<img class="${c}" src="${A(p)}" alt="">`;
    const snd = $('div', 'row'); snd.append(btn(`Sound: ${G.muted() ? 'off' : 'on'}`, () => { G.mute(); Menus.rules(); }, G.muted() ? '' : 'red'));
    b.append(snd, $('div', 'sheets',
      sheet('Ways to play', `<table class="modes"><tr><th>Mode</th><th>Cost (x bet)</th><th>RTP</th><th>Top prize (x bet)</th></tr>${Object.entries(MODE).map(([m, d]) => `<tr><td>${img(d.pic)}<span>${d.name}</span></td><td>${X(R.modes[m].cost)}</td><td>${R.modes[m].rtp}%</td><td>${X(R.modes[m].max)}</td></tr>`).join('')}</table><p>Every prize is worked out on your bet, not on what the mode costs. A round ends when it reaches the top prize, and pays it.</p>`)
      + sheet('What pays', `<p>5 reels, 4 rows, 1,024 ways. Three or more of the same symbol on neighbouring reels, starting from the left, pays for every way it can be made. The WILD parrot (reels 2 to 5) stands in for every symbol.</p><table><tr><th>Symbol</th><th>3 reels</th><th>4 reels</th><th>5 reels</th></tr>${R.pay.map((p, i) => `<tr><td>${img('s' + i)}<span>${SYM[i]}</span></td>${p.map(v => `<td>${v / 100}x</td>`).join('')}</tr>`).join('')}</table><p>Pays are multiples of your bet, for each way. Winners smash and new china drops into their places, and the spin goes on while there is a new win.</p>`)
      + sheet('He swears, you get paid', `<p>Every win makes the parrot swear, and his swear lands on one of the winning squares as a multiplier: x2, x3, x5 or x10. The square keeps it for the rest of the spin. Sworn at again, it climbs the ladder: ${R.ladder.map(v => 'x' + v).join(', ')}.</p><p>A winning way is multiplied by all the sworn squares it runs through, added together. Each line's amount is rounded to the nearest tenth of the bet, and no winning line pays less than 0.3x.</p>`)
      + sheet('The swear jar', `<p>Each smashed square drops a coin in the jar. In a paid spin the jar holds ${R.modes.BASE.cap} coins and starts empty. At a quarter, half and three quarters full, every sworn square climbs one step.</p><p>Fill it in one paid spin and it smashes: you win ${R.jarPrize}x the bet and a short bonus of ${R.quick} free spins starts, Vicar's Tea most of the time and now and then Live on Air. In Top Up a smashed jar starts the full ${R.tea.spins}-spin Vicar's Tea. In Last Drop it pays ${R.lastPrize}x and then the full Vicar's Tea. The jar never carries over from one paid spin to the next.</p>`)
      + sheet("Vicar's Tea", `<p>${R.tea.spins} free spins. Sworn squares and the coins in the jar stay from spin to spin, and every win draws ${R.tea.volley} swears. The jar holds ${R.tea.cap} coins (${R.modes.TEA_AND_CAKE.cap} in Tea and Sympathy). Fill it and it smashes: the values on all the sworn squares are added up and paid as that many times the bet, and the bonus ends.</p>`)
      + sheet('Live on Air', `<p>${R.live.spins} free spins (${R.modes.WATERSHED.spins} in After the Watershed). The same rules as Vicar's Tea, but every win draws ${R.live.volley} swears, each worth x3 or more, and the jar holds ${R.live.cap} coins.</p>`)
      + sheet('Buttons', `<p><b>SPIN</b> plays a round; press it again to hurry. The space bar also spins. <b>- and +</b> change the bet. <b>TURBO</b> plays faster. <b>AUTO</b> plays a number of spins you choose; press it again to stop. <b>BONUS</b> opens every way to play. <b>MENU</b> opens this page.</p>`)
      + sheet('Fair play', `<p>Every round's result is set before the reels move.</p><p>Malfunction voids all wins and plays. A consistent internet connection is required. In the event of a disconnection, reload the game to finish any uncompleted rounds. The expected return is calculated over many plays. The game display is not representative of any physical device and is for illustrative purposes only. Winnings are settled according to the amount received from the Remote Game Server and not from events within the web browser. TM and © 2026 Engine.</p><p>The parrot's language is bleeped.</p>`)));
    show('The small print', b);
  },
};
