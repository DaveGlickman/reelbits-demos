
export function initPanel({ S, $, money, soc, round, startAuto, hud, sound, replay }) {
  const P = $('panel'), NM = { BASE: 'NORMAL', LOOSE_SAFES: 'LOOSE BOXES', THE_VAULT: 'BANK VAULT', INSIDE_JOB: 'INSIDE JOB' }; let back = null;
  const K = [0, 1, 2, 3, 4, 5], KN = ['RUBY', 'EMERALD', 'GOLD BARS', 'PEARLS', 'WATCH', 'PADLOCK'];
  const pic = i => `<i class="pc" style="background-position:${i * 20}% 0"></i>`;
  const show = (title, body, foot = '') => { P.innerHTML = `<div class="card" role="dialog"><header><h2>${soc(title)}</h2><button class="x" aria-label="Close">CLOSE</button></header><div class="body">${body}</div>${foot ? `<footer>${foot}</footer>` : ''}</div>`; P.hidden = false; P.querySelector('.x').onclick = close; document.body.classList.add('open'); };
  const close = () => { if (replay) return; P.hidden = true; P.innerHTML = ''; document.body.classList.remove('open'); hud(); };
  P.addEventListener('click', e => { if (e.target === P) close(); });
  const w = (a, b) => (S.social ? b : a), BET = () => w('bet', 'play'), PAYS = () => w('pays', 'wins');
  function rules(page = 0) {
    const D = S.design, M = S.meta.modes, rows = Object.keys(M).map(k => `<tr><td>${NM[k]}</td><td>${M[k].cost}x ${BET()}</td><td>${M[k].rtp}%</td><td>${M[k].maxWin.toLocaleString('en-US')}x</td></tr>`).join('');
    const pages = [
      ['HOW IT WORKS', `<table><tr><th>MODE</th><th>${w('COST', 'PLAY')}</th><th>RTP</th><th>MAX WIN</th></tr>${rows}</table>
        <p><b>Swipe any two neighbours that make a line of 3 or more.</b> That swipe is your ${BET()}. The line you make breaks and new loot drops in.</p>
        <p>Every line that forms with newly dropped loot <b>${PAYS()}</b>. Your board stays for the next swipe.</p>
        <p>The result of each round is set by the game server when you swipe. Which match you choose does not change your chances or your prize.</p>`],
      ['LINES AND THE DIAL', `<div class="pay">${K.map((k, i) => `<div>${pic(i)}<b>${KN[i]}</b><span>3: ${D.value[i] * 3 / 10}x</span><span>4: ${D.value[i] * 4 / 10}x</span><span>5: ${D.value[i] * 5 / 10}x</span></div>`).join('')}</div><p>Shown as a multiple of your ${BET()}, before the dial. Each extra piece in a line adds the same again.</p>
        <p><b>THE DIAL</b> turns up with each winning drop of the same swipe: ${D.dial.map(v => 'x' + v).join(', ')}. It goes back to x1 on the next swipe.</p>`],
      ['THE DROP BOX', `<p>The raccoon may crank a strongbox loose from the vault. It drops down the column you swiped, smashes the loot below it and opens.</p><ul><li><b>${w('Cash', 'Coins')}:</b> an instant prize, up to 100x your ${BET()}.</li><li><b>A key:</b> opens the BANK VAULT.</li><li><b>Empty:</b> nothing this time.</li></ul>
        <p>Several boxes can drop in one swipe.</p>`],
      ['BANK VAULT', `<p>You get <b>8 swipes</b>. Boxes drop far more often. Each box adds <b>+1 to +25</b> to a multiplier that stays until the end, and it multiplies the dial.</p><p>A key in the vault gives one more swipe, up to 12 in total.</p>
        <p><b>LOOSE BOXES</b> (${M.LOOSE_SAFES.cost}x): boxes drop more often on every swipe.</p>${S.canBuy ? `<p><b>BANK VAULT</b> (${M.THE_VAULT.cost}x): go straight in.</p><p><b>INSIDE JOB</b> (${M.INSIDE_JOB.cost}x): go straight in with the multiplier already at x5.</p>` : ''}<p>If you do not swipe for 15 seconds in the vault, the game swipes for you.</p>`],
      ['BUTTONS AND INFO', `<ul><li><b>SWIPE:</b> drag a piece onto its neighbour, or tap one and then the other.</li><li>Tap the board while loot is falling to hurry it along.</li><li><b>- and +:</b> change your ${BET()}.</li><li><b>TURBO:</b> faster rounds.</li><li><b>AUTO:</b> plays several rounds in a row. Press STOP to end.</li><li><b>BONUS:</b> special modes.</li></ul>
        <p>A single round can win at most 25,000x your ${BET()}. If that is reached, the round ends there.</p><p>Shapes that cannot make a match are shaken up for free.</p>
        <p class="small">Malfunction voids all wins and plays. A consistent internet connection is required. In the event of a disconnection, reload the game to finish any uncompleted rounds. The expected return is calculated over many plays. The game display is not representative of any physical device and is for illustrative purposes only. Winnings are settled according to the amount received from the Remote Game Server and not from events within the web browser.</p>`]];
    const [t, b] = pages[page]; show(t, b, `<button id="pv" ${page ? '' : 'disabled'}>BACK</button><button id="sd">${sound() ? 'SOUND OFF' : 'SOUND ON'}</button><span>${page + 1} / ${pages.length}</span><button id="nx" ${page < pages.length - 1 ? '' : 'disabled'}>NEXT</button>`);
    $('pv').onclick = () => rules(page - 1); $('nx').onclick = () => rules(page + 1); $('sd').onclick = () => { sound(1); rules(page); };
  }
  function modes() {
    const M = S.meta.modes, on = S.mode === 'LOOSE_SAFES', cost = k => money(S.bet * M[k].cost);
    const card = (k, txt, btn, cls = '') => `<div class="mode ${k} ${cls}" data-k="${k}"><i></i><h3>${NM[k]}</h3><p>${txt}</p><b>${cost(k)}${k === 'LOOSE_SAFES' ? ' EACH SWIPE' : ''}</b><button>${btn}</button></div>`;
    show('BONUS MODES', `<div class="modes">${card('LOOSE_SAFES', 'Boxes drop more often on every swipe.', on ? 'TURN OFF' : 'TURN ON', on ? 'on' : '')}${S.canBuy ? card('THE_VAULT', '8 swipes. Every box adds to a multiplier that stays.', 'CHOOSE') + card('INSIDE_JOB', '8 swipes, starting with the multiplier at x5.', 'CHOOSE') : ''}</div>`);
    P.querySelectorAll('[data-k]').forEach(b => { b.onclick = () => { const k = b.dataset.k; if (k === 'LOOSE_SAFES') { S.mode = on ? 'BASE' : k; close(); } else confirm(k); }; });
  }
  function confirm(k) { show(NM[k], `<p class="big">${w('This costs', 'This plays for')}<br><b>${money(S.bet * S.meta.modes[k].cost)}</b></p><p class="mid">${S.meta.modes[k].cost} times your ${BET()} of ${money(S.bet)}. It starts at once.</p>`, `<button id="no">BACK</button><button id="yes" class="go">CONFIRM</button>`); $('no').onclick = modes; $('yes').onclick = () => { close(); round(null, k); }; }
  function auto() { show('AUTO', `<p class="mid">How many rounds in a row? Each is ${money(S.bet * S.meta.modes[S.mode].cost)}.</p><div class="nums">${[10, 25, 50, 100].map(n => `<button data-n="${n}">${n}</button>`).join('')}</div>`); let n0 = 0; P.querySelectorAll('[data-n]').forEach(b => { b.onclick = () => { n0 = +b.dataset.n; P.querySelectorAll('[data-n]').forEach(q => q.classList.toggle('on', q === b)); if (!$('st')) { P.querySelector('.card').insertAdjacentHTML('beforeend', '<footer><button id="st" class="go">START</button></footer>'); $('st').onclick = () => { close(); startAuto(n0); }; } }; }); }
  const notice = (t, s) => show(t, `<p class="mid">${soc(s)}</p>`);
  function replayPanel(mode, d, play) {
    const m = S.meta.modes[mode], line = (a, b) => `<tr><td>${a}</td><td>${b}</td></tr>`; document.body.classList.add('replay');
    const open = label => { show('BET REPLAY', `<table class="rep">${line('Mode', NM[mode])}${line(w('Base Bet', 'Base Play'), money(S.bet))}${line(w('Cost Multiplier', 'Play Multiplier'), m.cost + 'x')}${line(w('Total Bet Cost', 'Total Play'), money(S.bet * m.cost))}${line(w('Payout Multiplier', 'Win Multiplier'), d.payoutMultiplier + 'x')}${line('Total Win', money(d.payoutMultiplier * S.bet))}</table>`, `<button id="rp" class="go">${label}</button>`); P.querySelector('.x').remove(); $('rp').onclick = async () => { P.hidden = true; await play(); open('PLAY AGAIN'); }; };
    open('START REPLAY');
  }
  addEventListener('keydown', e => { if (e.code === 'Escape' && !P.hidden) close(); });
  return { rules, modes, auto, notice, replay: replayPanel };
}
