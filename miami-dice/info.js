// MIAMI DICE, Stage 6: the menu, the rules, settings, the autoplay confirm and Bet Replay, all on the painted phone and plaque.
export function makeInfo(X) {
  const { PIXI, app, U, TXT, B, load, box, money, sfx, MODES, JUR, G } = X;
  const root = new PIXI.Container(); app.stage.addChild(root);
  let cur = null;           // the screen that is up: { draw, sticky }

  const FLOOR = { CHOP_SHOP: 15, THE_GETAWAY: 20, FREEWAY: 10, HIGH_ROLLER: 25, CHOP_SHOP_GENTLE: 20, THE_GETAWAY_GENTLE: 30, FREEWAY_GENTLE: 40, HIGH_ROLLER_GENTLE: 100 };
  const NAMES = { BASE: 'MIAMI DICE', HOT_STREAK: 'HOT STREAK', CHOP_SHOP: 'PARTS RUN', THE_GETAWAY: 'THE GETAWAY', FREEWAY: 'BEAT THE RAID', HIGH_ROLLER: 'HIGH ROLLER' };
  const name = m => NAMES[m] || (NAMES[m.replace('_GENTLE', '')] || m) + (m.endsWith('_GENTLE') ? ' GENTLE' : '');
  const fx = v => (+v).toLocaleString('en-US', { maximumFractionDigits: 2 }) + 'x';
  const DIS = 'MALFUNCTION VOIDS ALL WINS AND PLAYS. A CONSISTENT INTERNET CONNECTION IS REQUIRED. IN THE EVENT OF A DISCONNECTION, RELOAD THE GAME TO FINISH ANY UNCOMPLETED ROUNDS. THE EXPECTED RETURN IS CALCULATED OVER MANY PLAYS. THE GAME DISPLAY IS NOT REPRESENTATIVE OF ANY PHYSICAL DEVICE AND IS FOR ILLUSTRATIVE PURPOSES ONLY. WINNINGS ARE SETTLED ACCORDING TO THE AMOUNT RECEIVED FROM THE REMOTE GAME SERVER AND NOT FROM EVENTS WITHIN THE WEB BROWSER. TM AND © 2026 ENGINE.';

  // ---------- the frame: the phone, upright on a tall screen and on its side on a wide one ----------
  function view() {
    const lay = X.lay(), [DW, DH] = lay === 'L' ? [1600, 900] : lay === 'C' ? [800, 450] : [900, 1600];
    const W = app.screen.width, H = app.screen.height, k = Math.min(W / DW, H / DH), ox = (W - DW * k) / 2, oy = (H - DH * k) / 2;
    return { lay, P: lay === 'P', DW, DH, k, ox, oy };
  }
  const txt = (parent, s, px, x, y, fill = 0xffffff) => { const t = TXT(px, fill); t.text = s; t.position.set(x, y); t.resolution = (app.renderer.resolution || 1) * 1.5; parent.addChild(t); return t; };
  const fit = (t, w) => { if (t.width > w) t.scale.set(t.scale.x * w / t.width); return t; };
  const art = (parent, tex, x, y, w, h) => { const s = new PIXI.Sprite(tex); s.anchor.set(0.5); s.position.set(x, y); s.scale.set(w / tex.width, (h ?? w * tex.height / tex.width) / tex.height); parent.addChild(s); return s; };
  const fitArt = (parent, tex, x, y, w, h) => { const k = Math.min(w / tex.width, h / tex.height); return art(parent, tex, x, y, tex.width * k, tex.height * k); };
  function hit(parent, x, y, w, h, f) { const g = new PIXI.Graphics().rect(x - w / 2, y - h / 2, w, h).fill({ color: 0xffffff, alpha: 0.001 }); g.eventMode = 'static'; g.cursor = 'pointer'; g.on('pointertap', () => { sfx('click', 0.6); f(); }); parent.addChild(g); return g; }
  // a button on the painted frame: (x, y) is the middle of its window, ih the window's height; the label stays inside it
  function btn(parent, label, x, y, w, ih, f, fill = 0xffffff) { const b = box(parent, x, y, w, ih); fit(txt(parent, label, b.h * 0.7, x, y, fill), b.w * 0.92); hit(parent, x, y, w, b.h + (136 + 57) * b.k, f); return b; }

  function wipe() { root.removeChildren().forEach(o => o.destroy({ children: true })); }
  function close() { wipe(); cur = null; }
  async function open(draw, sticky = false) { await load(); cur = { draw, sticky }; redraw(); }
  function redraw() {
    if (!cur) return; wipe(); const V = view(), c = new PIXI.Container(); c.position.set(V.ox, V.oy); c.scale.set(V.k); root.addChild(c);
    const dim = new PIXI.Graphics().rect(-V.ox / V.k, -V.oy / V.k, app.screen.width / V.k, app.screen.height / V.k).fill({ color: 0x0a0418, alpha: 0.86 }); dim.eventMode = 'static'; c.addChild(dim);
    let S;
    if (V.P) { const ph = V.DH * 0.975, pw = ph * B.phone.width / B.phone.height; art(c, B.phone, V.DW / 2, V.DH / 2, pw, ph); S = { x: V.DW / 2 - pw * 0.315, y: V.DH / 2 - ph * 0.322, w: pw * 0.63, h: ph * 0.685, f: 31 }; }
    else { const w = V.DW * 0.99, h = V.DH * 0.985, s = art(c, B.phone, V.DW / 2, V.DH / 2, h, w); s.rotation = -Math.PI / 2; S = { x: V.DW * 0.19, y: V.DH * 0.175, w: V.DW * 0.655, h: V.DH * 0.65, f: V.DH * 0.054 }; }
    cur.draw(c, S, V);
  }
  const closeX = (c, S) => { const s = art(c, U.ui_minus, S.x + S.w - S.f * 0.8, S.y + S.f * 0.85, S.f * 1.6); s.rotation = Math.PI / 4; hit(c, s.x, s.y, S.f * 2.6, S.f * 2.6, close); };
  const heading = (c, S, s) => fit(txt(c, s, S.f * 1.35, S.x + S.w / 2, S.y + S.f * 0.85, 0xffe066), S.w - S.f * 4.4);

  // ---------- menu ----------
  const menu = () => open((c, S, V) => {
    heading(c, S, 'MENU'); closeX(c, S);
    const bw = V.P ? Math.min(S.w, S.f * 17) : S.f * 11, bh = S.f * (V.P ? 1.7 : 1.25);
    [['HOW TO PLAY', () => rules(0)], ['SETTINGS', settings], ['BACK TO THE GAME', close]].forEach(([l, f], i) => btn(c, l, S.x + S.w / 2, S.y + S.h * (V.P ? 0.3 + i * 0.24 : 0.34 + i * 0.265), bw, bh, f));
  });

  // ---------- settings ----------
  const settings = () => open((c, S) => {
    heading(c, S, 'SETTINGS'); closeX(c, S);
    const rows = [['SOUND EFFECTS', () => X.snd.fx, v => X.setSound(v, X.snd.mu)], ['MUSIC', () => X.snd.mu, v => X.setSound(X.snd.fx, v)],
      ...(JUR.disabledTurbo ? [] : [['TURBO', () => G.turbo, () => X.toggleTurbo()]])];
    rows.forEach(([n, get, set], i) => { const y = S.y + S.h * (0.27 + i * 0.19), t = txt(c, n, S.f * 1.15, S.x, y); t.anchor.set(0, 0.5); fit(t, S.w * 0.55);
      btn(c, get() ? 'ON' : 'OFF', S.x + S.w * 0.79, y, S.w * 0.42, S.f * 1.5, () => { set(!get()); redraw(); }, get() ? 0x8ff7ff : 0xff7a8a); });
    btn(c, 'BACK', S.x + S.w / 2, S.y + S.h - S.f * 1.2, S.f * 10, S.f * 1.5, () => menu());
  });

  // ---------- rules ----------
  const sym = L => U['s' + L + '0'];
  function pages(P) {
    const table = ms => ({ cols: [0.42, 0.16, 0.18, 0.24], rows: [['MODE', 'COST', 'RTP', 'MAX WIN'], ...ms.filter(m => !(JUR.disabledBuyFeature && MODES[m].cost > 2)).map(m => [name(m), fx(MODES[m].cost), '96.50%', fx(MODES[m].cap)])] });
    const main = ['BASE', 'HOT_STREAK', 'CHOP_SHOP', 'THE_GETAWAY', 'FREEWAY', 'HIGH_ROLLER'];
    const gentle = ['CHOP_SHOP_GENTLE', 'THE_GETAWAY_GENTLE', 'FREEWAY_GENTLE', 'HIGH_ROLLER_GENTLE'];
    const pay = 'ABCDefghi'.split('').map(L => [L, ((X.pay || {})[L] || []).map(v => fx(Math.max(1, Math.round(v * X.payScale)) / 10))]);
    const out = [
      { t: 'THE MODES', table: table(main), foot: 'COST AND MAX WIN ARE TIMES THE BASE BET. MODES OVER 2x ASK YOU TO CONFIRM FIRST.' },
      ...(JUR.disabledBuyFeature ? [] : [{ t: 'GENTLE MODES', table: table(gentle), foot: 'EACH BONUS CAN BE PLAYED WILD OR GENTLE. GENTLE HAS SMALLER SWINGS AND A BIGGER MINIMUM WIN.' }]),
      { t: 'HOW TO WIN', rows: ['THE REELS ARE 6 ACROSS AND 5 DOWN. THERE ARE NO LINES.', '8 OR MORE OF THE SAME SYMBOL, ANYWHERE, IS A WIN.', 'WINNING SYMBOLS LEAVE, NEW ONES DROP IN, AND CAN WIN AGAIN.', 'HOT STREAK DOUBLES EVERY SPIN WIN AND DOUBLES THE BONUS CHANCE. IT STAYS ON UNTIL YOU TURN IT OFF.'] },
      { t: 'SYMBOL WINS', pay, foot: '8 TO 9, 10 TO 11, AND 12 OR MORE OF A KIND. TIMES THE BASE BET.' },
      { t: 'HEAT', rows: ['EVERY WINNING DROP IN A SPIN ADDS 1 HEAT.', 'HEAT 1: A PATROL CAR CLEARS A ROW OF LOOT.', 'HEAT 2: THE CHOPPER DROPS A PAIR OF DICE.', 'HEAT 3: A ROADBLOCK TURNS ONE KIND OF LOOT INTO A CREW MEMBER.', 'HEAT 4: EVERY DICE PAIR ROLLS AGAIN AND KEEPS THE HIGHER.', 'HEAT 5: THE GETAWAY STARTS.'] },
      { t: 'DICE', icon: U.d6, rows: ['A DICE PAIR IS WORTH ITS TWO DICE ADDED UP.', 'A DOUBLE COUNTS TWICE: DOUBLE SIXES ARE x24.', 'AT THE END OF A SPIN, THE SPIN WIN IS MULTIPLIED BY ALL THE DICE ON THE REELS ADDED TOGETHER.'] },
      { t: 'BONUS ROUNDS', icon: sym('S'), rows: ['4 POLICE BADGES: PARTS RUN.', '5 POLICE BADGES, OR HEAT 5: THE GETAWAY.', '6 OR MORE POLICE BADGES: BEAT THE RAID.', 'ONE BONUS AT MOST FROM A SPIN. THE HIGHEST ONE IS PLAYED.', ...(JUR.disabledBuyFeature ? [] : ['A BONUS CAN ALSO BE STARTED FROM THE BONUS MENU.'])] },
      { t: 'PARTS RUN', icon: B.car1, rows: ['YOU START WITH 4 PARTS AND 3 TRIES. FILL A LIFT WITH 4 PARTS TO BUILD A CAR. NEW PARTS RESET YOUR TRIES.', 'EVERY FINISHED CAR ROLLS A PAIR OF DICE. NITRO ROLLS THEM ALL AGAIN AND KEEPS THE HIGHER. A TOW TRUCK COUNTS THE PARTS IN THE LIFTS AGAIN.', 'WIN = PARTS TOTAL x ALL CAR DICE.', `MINIMUM WIN ${FLOOR.CHOP_SHOP}x (GENTLE ${FLOOR.CHOP_SHOP_GENTLE}x).`] },
      { t: 'THE GETAWAY', icon: B.q_cash, rows: ['EVERY LIFT OF THE CUP SHOWS THE BLACK DIE OR TWO RED DICE. THE BLACK DIE IS CASH, A KEY, A POLICE BADGE OR NOTHING. RED DICE GROW YOUR MULTIPLIER.', 'A KEY IS A SAFE HOUSE: THE NEXT LIFTS CANNOT BRING THE POLICE.', 'YOU HAVE 3 LIVES. EACH POLICE BADGE TAKES ONE.', 'HEAT RISES EVERY 5 LIFTS: MORE POLICE, BIGGER CASH AND DICE. A CAR WASH KEY TURNS IT DOWN.', 'WIN = CASH x ALL THE DICE.', `MINIMUM WIN ${FLOOR.THE_GETAWAY}x (GENTLE ${FLOOR.THE_GETAWAY_GENTLE}x).`] },
      { t: 'BEAT THE RAID', icon: B.cash3, rows: ['EVERY ROLL ADDS THE DICE TO YOUR MULTIPLIER. DOUBLES COUNT TWICE.', 'IT ENDS WHEN THE POLICE RAID, OR AT THE MAX WIN.', 'THE PRIZE IS DRAWN AT RANDOM AT THE START.', 'WIN = PRIZE x MULTIPLIER.', `MINIMUM WIN ${FLOOR.FREEWAY}x (GENTLE ${FLOOR.FREEWAY_GENTLE}x).`, `HIGH ROLLER PLAYS IT WITH BIGGER PRIZES: MINIMUM ${FLOOR.HIGH_ROLLER}x (GENTLE ${FLOOR.HIGH_ROLLER_GENTLE}x).`] },
      { t: 'THE BUTTONS', icons: [[U.ui_spin, 'SPIN, OR THE SPACE BAR. PRESS AGAIN TO SPEED UP.'], [U.ui_minus, 'MINUS AND PLUS CHANGE THE BET.'], ...(JUR.disabledBuyFeature ? [] : [[U.ui_bonus_dice, 'BONUS MENU: CHOOSE A MODE.']]),
        ...(JUR.disabledTurbo ? [] : [[U.ui_turbo, 'TURBO: FASTER ROUNDS.']]), ...(JUR.disabledAutoplay ? [] : [[U.ui_auto, 'AUTO: 10 SPINS IN A ROW. PRESS SPIN TO STOP.']]), [U.ui_menu, 'MENU: RULES, AND SWITCHES FOR SOUND EFFECTS, MUSIC AND TURBO. THE SPEAKER MUTES ALL SOUND.'], [U.ui_minus, 'THE X CLOSES A PANEL.'], [U.ui_spin, 'IN A BONUS ROUND, TAP THE SCREEN TO SPEED IT UP.']] },
      { t: 'GOOD TO KNOW', rows: ['THE RTP (RETURN TO PLAYER) IS 96.50% IN EVERY MODE.', 'A ROUND STOPS AS SOON AS IT REACHES THE MAX WIN FOR ITS MODE.', 'EACH PRICE AND MAX WIN IS TIMES THE BASE BET. MODES OVER 2x ASK YOU TO CONFIRM FIRST.', 'EVERY ROUND IS DECIDED BY THE GAME SERVER BEFORE IT IS SHOWN.', 'IF YOU LEAVE IN THE MIDDLE OF A ROUND, IT IS FINISHED THE NEXT TIME YOU OPEN THE GAME.', `BETS FROM ${money(X.BETS[0])} TO ${money(X.BETS[X.BETS.length - 1])}.`] },
      { t: 'DISCLAIMER', rows: [DIS] },
    ];
    if (P) return out;
    // a wide screen is short, and on a small one long pages would shrink to nothing: they run over two pages instead
    const split = (list, max, chars) => { const all = []; let g = [], n = 0; for (const it of list) { const l = (Array.isArray(it) ? it[1] : it).length; if (g.length && (g.length >= max || n + l > chars)) { all.push(g); g = []; n = 0; } g.push(it); n += l; } if (g.length) all.push(g); return all; };
    return out.flatMap(R => R.rows ? split(R.rows, 3, 210).map((rows, j) => ({ ...R, rows, icon: j ? null : R.icon }))
      : R.icons ? split(R.icons, 3, 999).map(icons => ({ ...R, icons }))
      : R.pay ? [{ ...R, pay: R.pay.slice(0, 4) }, { ...R, pay: R.pay.slice(4) }]
      : R.table ? [{ ...R, foot: R.t === 'GENTLE MODES' ? R.foot : null }] : [R]);
  }
  function wrapped(c, s, px, x, y, w, fill, align = 'left') {
    const t = txt(c, '', px, x, y, fill); t.anchor.set(align === 'center' ? 0.5 : 0, 0); t.style.align = align; t.style.wordWrap = true; t.style.wordWrapWidth = w; t.style.lineHeight = px * 1.18; t.style.stroke = { color: 0x1c0b26, width: Math.max(2, px / 7), join: 'round' }; t.text = s; return t;
  }
  // lay a list of paragraphs into a box, shrinking the lettering until they all fit
  function flow(c, items, S, x, y, w, h) {
    let px = S.f;
    for (;;) {
      const g = new PIXI.Container(); c.addChild(g); let yy = 0;
      for (const it of items) { const [icon, s] = Array.isArray(it) ? it : [null, it]; const iw = icon ? px * 2.6 : 0;
        const t = wrapped(g, s, px, iw ? iw + px * 0.6 : w / 2, yy, iw ? w - iw - px * 0.6 : w, 0xffffff, iw ? 'left' : 'center');
        const rh = Math.max(t.height, iw ? px * 2.1 : 0); if (icon) { fitArt(g, icon, iw / 2, yy + rh / 2, iw, px * 2.1); t.y = yy + (rh - t.height) / 2; } yy += rh + px * 0.55; }
      if (yy <= h || px < S.f * 0.45) { g.position.set(x, y + Math.max(0, (h - yy) / 2)); return; }
      g.destroy({ children: true }); px *= 0.94;
    }
  }
  const rules = i => open((c, S, V) => {
    const all = pages(V.P), n = all.length; i = (i + n) % n; const R = all[i];
    heading(c, S, R.t); closeX(c, S);
    const bw = Math.min(S.f * 7.5, S.w * 0.36), nk = bw / 1200, nh = S.f * (V.P ? 1.45 : 1.15), by = S.y + S.h - nh / 2 - 57 * nk;
    let top = S.y + S.f * 1.9, bottom = by - nh / 2 - 100 * nk - S.f * 0.2;
    const cx = S.x + S.w / 2;
    if (R.icon && V.P) { const ih = S.f * (V.P ? 5 : 2.6); fitArt(c, R.icon, cx, top + ih / 2, S.w * 0.4, ih); top += ih + S.f * 0.4; }
    if (R.foot) { const t = wrapped(c, R.foot, S.f * 0.78, cx, 0, S.w, 0xd9c4ff, 'center'); t.y = bottom - t.height; bottom = t.y - S.f * 0.4; }
    if (R.rows) flow(c, R.rows, S, S.x, top, S.w, bottom - top);
    if (R.icons) flow(c, R.icons, S, S.x, top, S.w, bottom - top);
    if (R.table) { const rows = R.table.rows, rh = Math.min((bottom - top) / rows.length, S.f * (V.P ? 3 : 1.7));
      rows.forEach((row, j) => { let x = S.x; const y = top + rh * (j + 0.5); if (j && j % 2) c.addChild(new PIXI.Graphics().roundRect(S.x - 8, y - rh / 2, S.w + 16, rh, 8).fill({ color: 0xffffff, alpha: 0.07 }));
        row.forEach((cell, k) => { const w = R.table.cols[k] * S.w, t = txt(c, cell, Math.min(S.f * (j ? 1 : 0.85), rh * 0.76), k ? x + w / 2 : x, y, j ? (k === 3 ? 0xffe066 : 0xffffff) : 0x8ff7ff); t.anchor.set(k ? 0.5 : 0, 0.5); fit(t, w - 8); x += w; }); }); }
    if (R.pay) { const cols = V.P ? 3 : R.pay.length, rows = Math.ceil(R.pay.length / cols), cw = S.w / cols, rh = (bottom - top) / rows;
      R.pay.forEach(([L, v], j) => { const x = S.x + cw * (j % cols + 0.5), y = top + rh * Math.floor(j / cols), line = Math.min(S.f * (V.P ? 0.74 : 1), rh * 0.16), ih = Math.min(rh - line * 3.6, cw * (V.P ? 0.62 : 0.8));
        fitArt(c, sym(L), x, y + ih / 2, cw * 0.8, ih); v.slice().reverse().forEach((s, r) => fit(txt(c, `${['12+', '10+', '8+'][r]}  ${s}`, line, x, y + ih + line * (0.7 + r), r ? 0xffffff : 0xffe066), cw * 0.95)); }); }
    btn(c, 'BACK', S.x + bw / 2, by, bw, nh, () => rules(i - 1)); btn(c, 'NEXT', S.x + S.w - bw / 2, by, bw, nh, () => rules(i + 1));
    txt(c, `${i + 1} / ${n}`, S.f * 0.9, cx, by, 0xd9c4ff);
    cur.page = i;
  });

  // ---------- autoplay: say what it will spend before it starts ----------
  const autoAsk = (n, stake, go) => open((c, S) => {
    heading(c, S, 'AUTO SPIN'); closeX(c, S);
    flow(c, [`${n} SPINS AT ${money(stake)} A SPIN.`, `UP TO ${money(n * stake)} IN TOTAL.`, 'PRESS SPIN AT ANY TIME TO STOP.'], { f: S.f * 1.25 }, S.x, S.y + S.h * 0.2, S.w, S.h * 0.45);
    const bw = S.w * 0.48, y = S.y + S.h * 0.82;
    btn(c, 'CANCEL', S.x + bw / 2, y, bw, S.f * 1.7, close); btn(c, 'START', S.x + S.w - bw / 2, y, bw, S.f * 1.7, () => { close(); go(); }, 0x8ff7ff);
  });

  // ---------- Bet Replay: what was played, START REPLAY, and the same panel again with PLAY AGAIN ----------
  const replay = (R, again, go) => open((c, S, V) => {
    heading(c, S, X.social() ? 'REPLAY' : 'BET REPLAY');
    const rows = [['MODE', name(R.mode)], ['BASE BET', money(R.bet)], ['COST MULTIPLIER', fx(R.cm)], ['TOTAL BET COST', money(R.bet * R.cm)], ['PAYOUT MULTIPLIER', fx(R.pm)], ['TOTAL WIN', money(R.bet * R.pm)]];
    const top = S.y + S.f * 1.9, rh = (S.h - S.f * (V.P ? 7.8 : 6.7)) / rows.length;
    wrapped(c, X.social() ? 'THIS IS A REPLAY OF A PREVIOUS ROUND. NOTHING WILL BE PLAYED FROM YOUR BALANCE.' : 'THIS IS A REPLAY OF A PREVIOUS ROUND. NO BETS WILL BE PLACED.', S.f * 0.72, S.x + S.w / 2, S.y + S.h - S.f * (V.P ? 5.6 : 4.7), S.w, 0xd9c4ff, 'center');
    rows.forEach(([a, b], i) => { const y = top + rh * (i + 0.5); if (i % 2 === 0) c.addChild(new PIXI.Graphics().roundRect(S.x - 8, y - rh / 2, S.w + 16, rh, 8).fill({ color: 0xffffff, alpha: 0.07 }));
      const ta = txt(c, a, Math.min(S.f, rh * 0.66), S.x, y, 0x8ff7ff); ta.anchor.set(0, 0.5); fit(ta, S.w * 0.52); const tb = txt(c, b, Math.min(S.f * 1.1, rh * 0.72), S.x + S.w, y, i === 5 ? 0xffe066 : 0xffffff); tb.anchor.set(1, 0.5); fit(tb, S.w * 0.45); });
    const run = () => { close(); mini(R); go(); };
    btn(c, again ? 'PLAY AGAIN' : 'START REPLAY', S.x + S.w / 2, S.y + S.h - S.f * 1.2, Math.min(S.w, S.f * 14), S.f * 1.6, run, 0x8ff7ff);
    window.__replayGo = run;
  }, true);

  // the small copy of the panel, in the top left corner while the round plays
  const tag = new PIXI.Container(); app.stage.addChildAt(tag, app.stage.getChildIndex(root)); let tagR = null;
  function mini(R) {
    tagR = R; tag.removeChildren().forEach(o => o.destroy({ children: true })); const V = view(), c = new PIXI.Container(); c.position.set(V.ox, V.oy); c.scale.set(V.k); tag.addChild(c);
    const [x, y, w, h] = V.lay === 'L' ? [180, 828, 290, 108] : V.lay === 'C' ? [80, 414, 140, 54] : [118, 68, 206, 88];
    const b = box(c, x, y, w, h); [name(R.mode), `BASE BET ${money(R.bet)}`, `TOTAL BET COST ${money(R.bet * R.cm)}`].forEach((s, i) => fit(txt(c, s, b.h * 0.27, x, y + (i - 1) * b.h * 0.31, i ? 0xffffff : 0xffe066), b.w * 0.92));
  }
  addEventListener('resize', () => setTimeout(() => tagR && mini(tagR), 130));

  // ---------- an unfinished round ----------
  const notice = (head, line) => new Promise(res => open((c, S) => {
    heading(c, S, head);
    flow(c, [line], { f: S.f * 1.3 }, S.x, S.y + S.h * 0.25, S.w, S.h * 0.4);
    btn(c, 'CONTINUE', S.x + S.w / 2, S.y + S.h * 0.82, Math.min(S.w, S.f * 13), S.f * 1.7, () => { close(); res(); }, 0x8ff7ff);
  }, true));

  addEventListener('resize', () => setTimeout(redraw, 120));
  return { menu, settings, rules, autoAsk, replay, notice, close, isOpen: () => !!cur, page: () => cur && cur.page };
}
