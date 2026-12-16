// The rules and Auto panels: real scrolling text (readable on any screen) in the painted frame. Opened and closed by S.info / S.autoPick.
const DISCLAIMER = 'Malfunction voids all wins and plays. A consistent internet connection is required. In the event of a disconnection, reload the game to finish any uncompleted rounds. The expected return is calculated over many plays. The game display is not representative of any physical device and is for illustrative purposes only. Winnings are settled according to the amount received from the Remote Game Server and not from events within the web browser. TM and © 2026 Engine.';
const PANELCSS = `#ov{position:fixed;inset:0;z-index:5;background:rgba(14,4,10,.86);display:flex;align-items:center;justify-content:center;font-family:Anton;color:#fff3d6;letter-spacing:.02em}
#ov .fr{position:relative;box-sizing:border-box;width:min(94vw,860px);max-height:calc(100% - 4vmin);display:flex;flex-direction:column;border-style:solid;border-width:clamp(22px,6vmin,46px);border-image:url(a/ui_frame.webp) 62 62 62 62 fill stretch;margin-top:clamp(8px,3vmin,28px)}
#ov .crest{position:absolute;left:50%;transform:translateX(-50%);top:calc(-1 * clamp(30px,9vmin,68px));width:clamp(100px,24vmin,230px);pointer-events:none}
#ov .sc{overflow-y:auto;-webkit-overflow-scrolling:touch;touch-action:pan-y;min-height:0;padding:0 4px;font-size:clamp(14px,2.3vmin,19px);line-height:1.45}
#ov h1,#ov h2{color:#ffd24a;text-align:center;margin:.5em 0 .35em;font-weight:400;line-height:1.15} #ov h1{font-size:1.9em} #ov h2{font-size:1.35em}
#ov p{margin:.45em 0} #ov table{width:100%;border-collapse:collapse} #ov th{color:#ffd98a;font-weight:400} #ov th,#ov td{padding:.2em .25em;text-align:center;border-bottom:1px solid rgba(255,214,120,.3)} #ov td:first-child,#ov th:first-child{text-align:left}
#ov .syms{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px} #ov .sym{display:flex;align-items:center;gap:8px} #ov .sym canvas{position:static;transform:none;width:56px;height:68px;flex:none} #ov .sym div{line-height:1.25}
#ov .lines{display:grid;grid-template-columns:repeat(auto-fit,minmax(78px,1fr));gap:8px;text-align:center;font-size:.85em} #ov .ln{display:grid;grid-template-columns:repeat(5,1fr);gap:2px} #ov .ln i{aspect-ratio:1;background:rgba(255,243,214,.18);border-radius:2px} #ov .ln i.on{background:#ffd24a}
#ov button{font-family:Anton;color:#fff3d6;font-size:clamp(16px,3.4vmin,28px);border:0;cursor:pointer;background:url(a/ui_red.webp) center/100% 100%;min-height:2.6em;padding:0 1em;text-shadow:0 2px 0 #1a0d12;letter-spacing:.04em}
#ov button.alt{background-image:url(a/ui_navy.webp)} #ov .row{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin-top:8px} #ov .row button{flex:1 1 90px}
@media (max-height:320px){#ov .fr{border-width:16px;width:96vw} #ov .crest{display:none} #ov button{min-height:1.9em;font-size:14px} #ov h1{font-size:1.35em;margin:.1em 0} #ov p{margin:.25em 0} #ov .row{margin-top:2px;gap:4px}}`;
function rulesHTML() {
  const rows = [['BASE GAME', '1x bet', '96.50%', '50,000x'], ...BUYS.map(o => [o.name + ' (BUY)', o.cost + 'x bet', '96.50%', '50,000x'])];
  const lineCells = [[1,1,1,1,1],[0,0,0,0,0],[2,2,2,2,2],[0,1,2,1,0],[2,1,0,1,2],[0,0,1,2,2],[2,2,1,0,0],[1,0,0,0,1],[1,2,2,2,1],[0,1,1,1,0],[2,1,1,1,2],[1,0,1,2,1],[1,2,1,0,1],[0,1,0,1,0],[2,1,2,1,2],[1,1,0,1,1],[1,1,2,1,1],[0,2,0,2,0],[2,0,2,0,2],[0,0,2,0,0]];
  const NAME = { Y: 'Trophy', W: 'Cup (wild)', T: 'Tie', H: 'Shoe', P: 'Pizza', A: 'Boombox', K: 'Disco ball', Q: 'Party popper', J: 'Champagne' };
  return `<h1>GAME RULES</h1>
<table><tr><th>MODE</th><th>COST</th><th>RTP</th><th>MAX WIN</th></tr>${rows.map(r => '<tr>' + r.map(v => '<td>' + v + '</td>').join('') + '</tr>').join('')}</table>
<p>No round can win more than 50,000x your bet. When a round reaches it, the round ends at that amount.</p>
<h2>WINS</h2>
<p>5 reels, 3 rows, 20 lines, all always in play. Three or more matching symbols on a line, starting from the left reel, pay. Each line pays its biggest win once; wins on different lines are added together. All amounts below are multiples of your bet, per line.</p>
<p>The CUP is wild: it stands in for any symbol except the ball. A line of cups pays as the trophy does. A ball on a line ends that line.</p>
<div class="syms">${['Y', 'W', 'T', 'H', 'P', 'A', 'K', 'Q', 'J'].map(k => `<div class="sym"><canvas width="112" height="136" data-sym="${k}"></canvas><div>${NAME[k]}<br>5: ${PAYS[k][2]}x<br>4: ${PAYS[k][1]}x<br>3: ${PAYS[k][0]}x</div></div>`).join('')}</div>
<h2>THE 20 LINES</h2>
<div class="lines">${lineCells.map((l, i) => `<div><div class="ln">${[0, 1, 2].map(r => l.map(v => `<i class="${v === r ? 'on' : ''}"></i>`).join('')).join('')}</div>${i + 1}</div>`).join('')}</div>
<h2>AT THE TABLE (BASE GAME)</h2>
<p>BALL: at most one lands on each reel. Three balls start GAME ON. Four or five balls start AFTER PARTY.</p>
<p>QUICK SHOT: with exactly one ball, he may take a shot. A sunk cup pays 1x, 2x, 3x, 5x or 10x your bet.</p>
<p>PRACTICE SHOT: he may hit up to three squares, which turn wild before wins are counted.</p>
<p>BOTTLE CAP: may land on a winning square and multiply the line wins through it by 2x, 3x or 5x.</p>
<h2>GAME ON</h2>
<p>Six cups and eight spins. Every ball that lands on the reels is a throw at her cups. Each sunk cup pays in turn: 2x, 3x, 4x, 5x, 7x, 10x your bet. A bounce shot sinks two cups. After three sinks in a row he is on fire and cannot miss. She may be caught cheating: a penalty cup, which pays that cup's value.</p>
<p>Line wins during the bonus are multiplied by the multiplier bar: 2x, 2x, 3x, 4x, 5x, 7x, 12x after 0 to 6 cups.</p>
<p>LAST CUP: clear all the cups for a prize of 25x to 50,000x your bet. The bonus ends when the cups or the spins run out.</p>
<h2>LAST ORDERS (BOUGHT ONLY)</h2>
<p>A stronger Game On: six cups, eight spins, more balls and better aim. Cups pay 10.5x, 14x, 17.5x, 21x, 31.5x, 45.5x. Line multipliers 2x, 3x, 4x, 5x, 7x, 10x, 16x. Last cup prize 30x to 50,000x.</p>
<h2>AFTER PARTY</h2>
<p>The rooftop: ten cups and ten spins, with the same throwing rules. Cups pay 18x, 18x, 22x, 27x, 32x, 40x, 50x, 68x, 90x, 158x. A new rack is set when one is emptied. Line multipliers climb 3x, 4x, 6x, 8x, 10x, 14x, 18x, 25x, 30x, 40x, 60x. Last cup prize 100x to 50,000x.</p>
<h2>BUY BONUS</h2>
<p>The beer glass button opens the bought modes. Pick one, check the cost, then press CONFIRM. Nothing is charged before you confirm.</p>
<h2>CONTROLS</h2>
<p>SPIN (round arrow) or the space bar starts a round; press it again to stop the reels early. The minus and plus buttons change your bet. AUTO asks how many rounds to play; press it again to stop. Auto also stops when a bonus starts. TURBO speeds everything up. SOUND (or the M key) turns sound off and on. INFO (under MENU on a phone) opens these rules. BALANCE shows your funds and the TV shows the win of the round.</p>
<p>Every result is decided by the game server before the round is shown; the animation plays that result out. If a round is interrupted, it is shown again from the start when you return.</p>
<h2>GENERAL DISCLAIMER</h2>
<p>${DISCLAIMER}</p>`;
}
function panel(inner, foot) {
  if (!document.getElementById('ovcss')) { const s = document.createElement('style'); s.id = 'ovcss'; s.textContent = PANELCSS; document.head.appendChild(s); }
  const ov = document.createElement('div'); ov.id = 'ov'; ov.innerHTML = `<div class="fr"><img class="crest" src="a/ui_crest.webp" alt=""><div class="sc">${inner}</div><div class="row">${foot}</div></div>`;
  const w = document.createTreeWalker(ov, NodeFilter.SHOW_TEXT); for (let n = w.nextNode(); n; n = w.nextNode()) n.nodeValue = soc(n.nodeValue);   // social wording
  document.body.appendChild(ov); return ov;
}
let ovKind = null;
function syncUI() {
  const want = S.info ? 'info' : S.autoPick ? 'auto' : null; if (want === ovKind) return;
  const old = document.getElementById('ov'); if (old) old.remove(); ovKind = want;
  if (want === 'info') {
    const ov = panel(rulesHTML(), '<button data-x="close">CLOSE</button>');
    ov.querySelectorAll('canvas[data-sym]').forEach(c => { const sy = c.dataset.sym, q = c.getContext('2d'), d = SY[sy], im = IMG[d.frames[0]], t = IMG['t' + (TILEOF[sy] ?? 6)];
      q.drawImage(t, 0, 0, 112, 136); const k = .62; q.translate(56, 68); q.scale(k, k); q.drawImage(im, d.ox, d.oy, d.w, d.h); });
    ov.querySelector('[data-x]').onclick = () => { S.info = false; syncUI(); };
  } else if (want === 'auto') {
    const ov = panel('<h1>AUTO PLAY</h1><p style="text-align:center">How many rounds? Each one is played at your current bet. Press AUTO again to stop.</p>',
      [10, 25, 50, 100].map(n => `<button data-n="${n}">${n}</button>`).join('') + '<button class="alt" data-n="0" style="flex-basis:100%">CANCEL</button>');
    ov.querySelectorAll('[data-n]').forEach(b => b.onclick = () => { const n = +b.dataset.n; S.autoPick = false; if (n) { S.autoLeft = n; S.auto = true; } syncUI(); });
  }
}
