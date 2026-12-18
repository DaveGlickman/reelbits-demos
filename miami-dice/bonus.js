// MIAMI DICE, Stage 5: the three bonus rounds (PARTS RUN, THE GETAWAY, FREEWAY) and the phone menu that offers them.
// Every value shown comes from the book (math/BOOK_FORMAT.md); amounts there are tenths of the base bet.
export function makeBonus(X) {
  const { PIXI, app, U, TXT, money, tween, wait, sfx, loop, now, every, outC, outBack, inQ, G, barC } = X;
  const root = new PIXI.Container(); app.stage.addChildAt(root, app.stage.getChildIndex(barC)); root.visible = false;
  const top = new PIXI.Container(); app.stage.addChild(top);          // the menu sits over everything
  const PSN = X.PORT ? 'port' : 'land';
  const names = [`gar_${PSN}`, `tb_${PSN}`, `tg_${PSN}`, 'phone', 'plaque', 'roadblock', 'wheel', 'engine', 'pipes', 'seat', 'spoiler', 'nitro', 'tow', 'crate', 'car1', 'car2', 'car3', 'car4',
    'p_cup', 'cash1', 'cash2', 'cash3', 'cash4', 'chip', 'chip_off', 'q_cash', 'q_badge', 'q_key', 'q_blank', 'q_t0', 'q_t1', 'q_t2', 'q_t3', 'dl_idle', 'dl_shake', 'dl_slam', 'dl_lift', 'dl_cheer', 'dl_raid'];
  const B = {}; let loading = null;
  const load = () => loading || (loading = Promise.all(names.map(async n => { B[n] = await PIXI.Assets.load(`./assets/bonus/${n}.webp`); })));

  // ---------- the stage a scene draws on: design units, same transform as the bar ----------
  let V = null, live = new Set();
  every(t => { for (const f of live) f(t); });
  function view() {
    const lay = X.lay(), [DW, DH] = lay === 'L' ? [1600, 900] : lay === 'C' ? [800, 450] : [900, 1600];
    const W = app.screen.width, H = app.screen.height, k = Math.min(W / DW, H / DH), ox = (W - DW * k) / 2, oy = (H - DH * k) / 2;
    return { lay, DW, DH, k, ox, oy, x0: -ox / k, y0: -oy / k, w: W / k, h: H / k, play: lay === 'L' ? 790 : lay === 'C' ? 378 : 1450, u: lay === 'C' ? 0.5 : 1 };
  }
  function place(c) { c.position.set(V.ox, V.oy); c.scale.set(V.k); }
  const spr = (tex, x, y, w, parent, ay = 0.5) => { const s = new PIXI.Sprite(tex); s.anchor.set(0.5, ay); s.position.set(x, y); s.k = w / tex.width; s.scale.set(s.k); parent.addChild(s); return s; };
  const txt = (s, px, x, y, parent, fill = 0xffffff) => { const t = TXT(px, fill); t.text = s; t.position.set(x, y); parent.addChild(t); return t; };
  const fit = (t, w) => { t.scale.set(1); if (t.width > w) t.scale.set(w / t.width); };
  const pop = (o, k = o.k ?? 1, d = 0.28) => tween(d * X.sp(), u => o.scale.set(k * (u >= 1 ? 1 : 0.5 + 0.5 * outBack(u))));
  const bump = (o, a = 0.18) => { const sx = o.scale.x, sy = o.scale.y; return tween(0.25 * X.sp(), u => { const q = 1 + a * Math.sin(u * Math.PI); o.scale.set(sx * q, sy * q); }).then(() => o.scale.set(sx, sy)); };
  const pause = s => wait(G.skip ? s * 0.4 : s);
  function boom(x, y, w, parent) { if (!U.bst0) return; const s = spr(U.bst0, x, y, w, parent); s.rotation = Math.random() * 6; tween(0.5 * X.sp(), u => { s.texture = U['bst' + Math.min(15, Math.floor(u * 16))]; }).then(() => s.destroy()); }
  function dicePair(x, y, size, parent) {
    const c = new PIXI.Container(); c.position.set(x, y); parent.addChild(c);
    const f = [0, 1].map(i => spr(U.d1, (i ? 1 : -1) * size * 0.52, i ? size * 0.08 : -size * 0.08, size, c));
    c.roll = (d1, d2) => { sfx('dice_roll', 0.8); return tween((G.skip ? 0.25 : 0.55) * X.sp(), u => f.forEach((s, i) => { s.texture = U['d' + (u < 0.82 ? 1 + Math.floor(u * 17 + i * 3) % 6 : [d1, d2][i])]; s.rotation = (1 - outC(Math.min(1, u / 0.82))) * (i ? -7 : 7); s.y = (i ? 1 : -1) * size * 0.08 - Math.sin(Math.min(1, u / 0.82) * Math.PI) * size * 0.7; })); };
    return c;
  }
  // The painted frame at any depth: only its plain middle rows stretch, so the dice, palms and trim keep their shape.
  // (cx, cy) is the middle of the dark window, w the whole frame's width, ih the window's height. Text goes in the window.
  function box(parent, cx, cy, w, ih) {
    const k = w / 1200, H = Math.max(300, ih / k + 193), s = new PIXI.NineSliceSprite({ texture: B.plaque, leftWidth: 599, rightWidth: 599, topHeight: 190, bottomHeight: 100 });
    s.width = 1200; s.height = H; s.pivot.set(600, (136 + H - 57) / 2); s.position.set(cx, cy); s.scale.set(k); parent.addChild(s);
    const h = (H - 193) * k; return { s, k, w: 900 * k, h, up: h / 2 + 136 * k, down: h / 2 + 57 * k };
  }
  // a heading and lines, wrapped and stacked inside the window; `extra` leaves room under them (the big total)
  function plaque(head, lines, y, parent, w = 0, o = {}) {
    const c = new PIXI.Container(); parent.addChild(c); c.position.set(V.DW / 2, y);
    const W = w || (V.lay === 'P' ? 890 : V.lay === 'C' ? 640 : 1160), inW = W * 0.73;
    const hp = W * (o.hp || 0.066), lp = W * (o.lp || (V.lay === 'L' ? 0.029 : 0.038)), extra = o.extra || 0;
    const mk = (s, px, fill) => { const t = TXT(px, fill); t.style.align = 'center'; if (!o.live) { t.style.wordWrap = true; t.style.wordWrapWidth = inW; } t.text = s; return t; };
    const items = [mk(head, hp, 0xffe066), ...lines.map(l => mk(l, lp, 0xffffff))];
    const gap = lp * 0.12, total = items.reduce((q, t) => q + t.height + gap, -gap) + extra;
    const b = box(c, 0, 0, W, total + lp * 0.6);
    let yy = -total / 2;
    items.forEach((t, i) => { t.y = yy + t.height / 2; yy += t.height + gap; c.addChild(t); fit(t, inW); if (i) c['l' + (i - 1)] = t; });
    c.head = items[0]; c.extraY = yy - gap + extra / 2; c.ph = b.h; c.up = b.up; c.down = b.down; c.inW = inW; c.fit = t => fit(t, inW); return c;
  }
  async function intro(kind, scene) {
    const S = {
      CHOP: ['PARTS RUN', ['Fill a lift with 4 parts to build a car.', 'Parts total x the car dice. New parts reset your tries.'], B.car1, 420],
      GETAWAY: ['THE GETAWAY', ['Black die: cash, a key or the police. Red dice grow your multiplier.', 'Cash x dice total. Three police badges and it is over.'], B.q_cash, 260],
      RAID: ['BEAT THE RAID', ['Every roll adds to your multiplier. Doubles count twice.', 'Prize x multiplier, until the police raid.'], B.cash3, 260],
      HIGH: ['HIGH ROLLER', ['The gold table, the big prizes. Doubles count twice.', 'Prize x multiplier, until the police raid.'], B.cash4, 320],
    }[kind];
    const c = new PIXI.Container(); scene.addChild(c);
    const mid = V.play * 0.5, P = V.lay === 'P';
    const p = plaque(S[0], S[1], mid + 70 * V.u, c), car = spr(S[2], V.DW / 2, 0, S[3] * V.u, c);
    car.y = Math.max(V.y0 + car.height * 0.52, p.y - p.up - car.height * 0.42);
    sfx('trigger', 0.9); sfx(kind === 'CHOP' ? 'car' : 'dice_shake', 0.8);
    await tween(0.45 * X.sp(), u => { p.scale.set(outBack(u)); car.x = V.DW / 2 + (1 - outC(u)) * V.w; });
    G.skip = false; const t0 = now(); while (now() - t0 < 2.4 * X.sp() && !G.skip) await wait(0.1); G.skip = false;
    await tween(0.3 * X.sp(), u => { c.alpha = 1 - u; car.x = V.DW / 2 - inQ(u) * V.w; }); c.destroy({ children: true });
  }
  async function outro(scene, head, sum, win, b) {
    const c = new PIXI.Container(); scene.addChild(c);
    const px = V.lay === 'P' ? 96 : V.lay === 'C' ? 70 : 112, p = plaque(head, [sum], V.play * 0.46, c, 0, { extra: px * 1.15 });
    const big = txt(money(0), px, 0, p.extraY, p, 0xffe066);
    sfx(win >= 500 ? 'win_mega' : 'win_big', 0.9); loop('rollup', true, 0.5); await pop(p, 1);
    G.skip = false; await tween((G.skip ? 0.4 : 1.6) * X.sp(), u => { big.text = money(win / 10 * b * u, win / 10 * b); p.fit(big); });
    loop('rollup', false); sfx('total', 0.8); X.countTo(win / 10 * b, 0.5); await pause(1.6);
    c.destroy({ children: true });
  }
  const bgCover = (tex, parent) => { const k = Math.max(V.w / tex.width, V.h / tex.height), s = new PIXI.Sprite(tex); s.scale.set(k); s.position.set(V.x0 + (V.w - tex.width * k) / 2, V.y0 + (V.h - tex.height * k) / 2); parent.addChild(s);
    return { s, k, at: (px, py) => [s.x + px * k, s.y + py * k] }; };

  // ---------- PARTS RUN ----------
  async function partsRun(evs, b, scene) {
    const bg = bgCover(B['gar_' + PSN], scene), u = V.u, m = v => money(v / 10 * b);
    const iw = B['gar_' + PSN].width, ih = B['gar_' + PSN].height;
    // platform centres as fractions of the painting
    const LIFTS = V.lay === 'P' ? [[0.5, 0.345], [0.5, 0.575], [0.5, 0.855]] : [[0.232, 0.73], [0.5, 0.73], [0.768, 0.73]];
    const lifts = LIFTS.map(([fx, fy]) => { const [x, y] = bg.at(fx * iw, fy * ih); return V.lay === 'P' ? [x, Math.min(y, V.play - 120)] : [x, Math.min(y, V.play - 80 * u)]; });
    const size = (V.lay === 'P' ? 165 : 172) * u, gap = size * (V.lay === 'P' ? 1.12 : 1.02);
    const layer = new PIXI.Container(), carL = new PIXI.Container(), fx = new PIXI.Container(); scene.addChild(layer, carL, fx);
    const bayPos = i => { const [x, y] = lifts[Math.floor(i / 4)], j = i % 4; return V.lay === 'P' ? [x + (j - 1.5) * gap, y - size * 0.62] : [x + (j % 2 ? 0.55 : -0.55) * gap, y - size * (j < 2 ? 1.95 : 0.85)]; };
    const ghosts = [...Array(12)].map((_, i) => { const [x, y] = bayPos(i), s = spr(B.crate, x, y, size * 0.8, layer); s.alpha = 0.28; return s; });
    const bays = Array(12).fill(null), cars = [];
    const art = v => B[v >= 100 ? 'engine' : v >= 20 ? 'seat' : v >= 10 ? 'spoiler' : v >= 5 ? 'nitro' : v >= 3 ? 'pipes' : v >= 2 ? 'wheel' : 'crate'];
    const hud = plaque('PARTS RUN', ['PARTS'], V.lay === 'P' ? 170 : 108 * u, scene, V.lay === 'P' ? 870 : 800 * u, { hp: 0.08, lp: 0.048, live: true }); hud.y = Math.max(hud.y, hud.up);
    let pot = 0, tries = 3, mult = 0;
    const show = () => { hud.l0.text = `PARTS ${m(pot)}${mult ? '  x ' + mult : ''}   TRIES ${tries}`; hud.fit(hud.l0); };
    async function addPart([i, v], d = 0) {
      await wait(d); const [x, y] = bayPos(i), c = new PIXI.Container(); c.position.set(x, y); layer.addChild(c);
      spr(art(v), 0, -size * 0.08, size * 0.82, c); const t = txt(m(v), size * 0.25, 0, size * 0.36, c, 0xffe066); fit(t, size * 0.98);
      ghosts[i].visible = false; bays[i] = c;
      await tween(0.3 * X.sp(), q => { c.y = y - (1 - inQ(q)) * V.DH * 0.4; }); sfx('reelstop' + (1 + i % 5), 0.6); boom(x, y, size * 1.3, fx); await bump(c, 0.14);
    }
    for (const e of evs) {
      if (e.type === 'csStart') { pot = e.pot; tries = e.tries; show(); await Promise.all(e.parts.map((p, i) => addPart(p, i * 0.15))); await pause(0.3); }
      else if (e.type === 'csTry') { sfx('dice_shake', 0.5); tries = e.tries; if (!e.parts.length) { ghosts.filter(g => g.visible).forEach(g => bump(g, 0.2)); show(); await pause(0.45); }
        else { await Promise.all(e.parts.map((p, i) => addPart(p, i * 0.12))); pot = e.pot; show(); bump(hud, 0.06); await pause(0.3); } }
      else if (e.type === 'csTow') { sfx('car', 0.9); const y = V.play - 60 * u, s = spr(B.tow, V.x0 - 300, y, 420 * u, fx, 1); const L = plaque('TOW TRUCK!', ['Your parts count again.'], V.play * 0.42, fx, V.lay === 'P' ? 780 : 760 * u, { lp: 0.045 }); pop(L, 1);
        await tween(1.3 * X.sp(), q => { s.x = V.x0 - 300 + (V.w + 600) * q; s.y = y + Math.sin(q * 60) * 3; }); pot = e.pot; show(); bays.filter(Boolean).forEach(c => bump(c)); sfx('win_line', 0.7); await pause(0.4); s.destroy(); L.destroy(); }
      else if (e.type === 'csCar') { const l = e.lift, [x, y] = lifts[l];
        const ps = bays.slice(l * 4, l * 4 + 4).filter(Boolean), cy = V.lay === 'P' ? y - size * 0.4 : y - size * 0.55;
        await tween(0.35 * X.sp(), q => ps.forEach(c => { c.x += (x - c.x) * q * 0.5; c.y += (cy - c.y) * q * 0.5; c.alpha = 1 - q; }));
        boom(x, cy, size * 4, fx); sfx('win_nice', 0.8);
        const car = spr(B['car' + (1 + (l + e.value) % 4)], x, cy, (V.lay === 'P' ? 520 : 460) * u, carL); await pop(car);
        const dp = dicePair(x, cy - (V.lay === 'P' ? 110 : 190) * u, 74 * u, fx); await dp.roll(e.d1, e.d2);
        const t = txt('x' + e.value, 72 * u, x + (V.lay === 'P' ? 190 * u : 0), cy + (V.lay === 'P' ? -60 : 60) * u, fx, 0xffe066); pop(t, 1);
        cars[cars.length] = { car, dp, t }; mult = e.x; show(); bump(hud, 0.08); await pause(0.7); }
      else if (e.type === 'csNitro') { const n = spr(B.nitro, V.DW / 2, V.play * 0.5, 190 * u, fx); sfx('siren', 0.5); const L = txt('NITRO!', 90 * u, V.DW / 2, V.play * 0.5 + 170 * u, fx, 0xff7ad0); await pop(n);
        for (let i = 0; i < e.rolls.length; i++) { const R = e.rolls[i], C = cars[R.car]; if (!C) continue; boom(C.car.x, C.car.y, 360 * u, fx); await C.dp.roll(R.d1, R.d2); if (R.kept) { C.t.text = 'x' + R.value; bump(C.t, 0.4); sfx('win_line', 0.7, 1.3); } await pause(0.2); }
        mult = e.x; show(); n.destroy(); L.destroy(); await pause(0.4); }
      else if (e.type === 'csEnd') { await pause(0.5); await outro(scene, e.floor ? 'MINIMUM WIN' : 'PARTS RUN PAYS', e.floor ? 'the shop tops you up' : `${m(e.pot)} parts  x ${e.x}`, e.win, b); }
    }
  }

  // ---------- the dice table: BEAT THE RAID, HIGH ROLLER and THE GETAWAY ----------
  // The camera never moves. The alligator shakes, slams and lifts the cup; what the book says is under it lands on the felt.
  function table(scene, gold) {
    const u = V.u, P = V.lay === 'P', tex = B[(gold ? 'tg_' : 'tb_') + PSN], bg = bgCover(tex, scene);
    const rim = bg.at(0, tex.height * (P ? 0.437 : 0.535))[1];          // the far edge of the table: the dealer stands behind it
    const feltY = f => rim + (V.play - rim) * f;
    const dealL = new PIXI.Container(), itemL = new PIXI.Container(), fx = new PIXI.Container(); scene.addChild(dealL, itemL, fx);
    const dh = Math.min(P ? 700 : 500 * u, rim - (P ? 40 : 8 * u)), dk = dh / B.dl_idle.height;
    const d = new PIXI.Sprite(B.dl_idle); d.anchor.set(0.5, 1); d.position.set(V.DW / 2, rim + 10 * u); d.scale.set(dk); dealL.addChild(d);
    let amp = 0, hit = -9, wob = -9;
    const tick = t => { const sq = Math.max(0, 1 - (t - hit) / 0.22), s2 = Math.sin(sq * Math.PI) * 0.05;
      d.scale.set(dk * (1 + s2), dk * (1 - s2 + 0.008 * Math.sin(t * 2.2))); d.rotation = amp * Math.sin(t * 38) + 0.006 * Math.sin(t * 1.3); d.x = V.DW / 2 + amp * 260 * Math.sin(t * 31) * u;
      scene.y = t - wob < 0.25 ? Math.sin((t - wob) * 80) * 9 * u * (1 - (t - wob) / 0.25) : 0; };
    live.add(tick);
    const pose = n => { d.texture = B['dl_' + n]; hit = now(); };
    let fast = 1;
    const T = s => s * fast * X.sp() * (G.skip ? 0.35 : 1), rest = s => wait(T(s));
    const cup = async () => { pose('shake'); amp = 0.035; sfx('dice_shake', 0.55); await rest(0.34); amp = 0; pose('slam'); wob = now(); sfx('reelstop1', 0.9, 0.7); await rest(0.17); pose('lift'); };
    const clear = () => itemL.removeChildren().forEach(o => o.destroy({ children: true }));
    const dice = async (d1, d2, x, y) => { const c = dicePair(x, y, (P ? 215 : 150) * u, itemL); await c.roll(d1, d2); return c; };
    const picture = (face, x, y) => { sfx('dice_roll', 0.8); const size = (P ? 260 : 180) * u, s = spr(B.q_t0, x, y, size, itemL);
      return tween((G.skip ? 0.25 : 0.55) * X.sp(), q => { if (s.destroyed) return; const r = Math.min(1, q / 0.82); s.texture = B[q < 0.82 ? 'q_t' + Math.floor(q * 14) % 4 : 'q_' + face]; s.scale.set(size / s.texture.width); s.rotation = (1 - outC(r)) * 6; s.y = y - Math.sin(r * Math.PI) * size * (P ? 0.3 : 0.7); }); };
    const say = (str, y, px, fill = 0xffe066, life = 0.8) => { const t = txt(str, px, V.DW / 2, y, fx, fill), k = Math.min(1, V.DW * 0.9 / t.width);
      tween(Math.max(0.1, T(life)), q => { if (t.destroyed) return; t.scale.set(k * (q < 0.2 ? Math.max(0.2, outBack(q / 0.2)) : 1)); t.y = y - q * 40 * u; t.alpha = q > 0.75 ? (1 - q) / 0.25 : 1; }).then(() => { if (!t.destroyed) t.destroy(); }); };
    const raid = () => { sfx('siren', 0.9); const wash = new PIXI.Graphics().rect(V.x0, V.y0, V.w, V.h).fill(0xffffff); wash.blendMode = 'add'; wash.alpha = 0; fx.addChildAt(wash, 0);
      tween(1.6 * X.sp(), q => { if (wash.destroyed) return; wash.tint = Math.floor(q * 12) % 2 ? 0xff2244 : 0x2255ff; wash.alpha = 0.26 * (1 - q); }).then(() => wash.destroy()); };
    const hud = () => { const p = plaque('0', P ? ['0'] : ['0', '0'], P ? V.play - 110 : rim * 0.45, scene, P ? 870 : V.lay === 'C' ? 290 : 540 * u, P ? { hp: 0.08, lp: 0.042, live: true } : { hp: 0.12, lp: 0.07, live: true }); if (!P) { p.x = V.lay === 'C' ? 148 : 275 * u; p.y = Math.max(p.y, p.up); } return p; };
    const popY = feltY(P ? 0.68 : 0.8);
    return { P, u, popY, feltY, pose, cup, clear, dice, picture, say, raid, rest, hud, fx, setFast: f => { fast = f; }, thump: () => { wob = now(); }, done: () => { live.delete(tick); scene.y = 0; } };
  }

  // BEAT THE RAID and HIGH ROLLER: every roll adds to the multiplier
  async function raidTable(evs, b, scene, gold) {
    const m = v => money(v / 10 * b), A = table(scene, gold), { u, P, popY } = A;
    const hud = A.hud(); let prize = 0, mult = 1, rolls = 0;
    const show = () => { hud.head.text = `${m(prize)}  x ${mult}`; hud.fit(hud.head); two(P ? `PRIZE x MULTIPLIER = ${m(prize * mult)}` : 'PRIZE x MULTIPLIER', m(prize * mult)); };
    const two = (a, b) => { hud.l0.text = a; hud.fit(hud.l0); if (!P) { hud.l1.text = b; hud.fit(hud.l1); } };
    const pileX = V.DW / 2 + (P ? 260 : 470 * u), pileY = A.feltY(P ? 0.54 : 0.45), pw = P ? 200 : 158 * u;
    const pile = spr(B.cash1, pileX, pileY, pw, A.fx); let lvl = 1;
    const grow = () => { const want = mult >= 60 ? 4 : mult >= 30 ? 3 : mult >= 12 ? 2 : 1; if (want === lvl) return; lvl = want; pile.texture = B['cash' + want]; const w = pw * (1 + 0.3 * (want - 1)); pile.k = w / pile.texture.width; pop(pile, pile.k); boom(pileX, pileY, w * 1.7, A.fx); sfx('win_nice', 0.6); };
    for (const e of evs) {
      if (e.type === 'fwStart') { prize = e.prize; show(); pop(pile); bump(hud, 0.1); await A.rest(0.6); }
      else if (e.type === 'fwStretch') {
        rolls++; A.setFast(rolls <= 3 ? 1 : rolls <= 10 ? 0.7 : 0.52); A.clear(); await A.cup();
        const y = A.feltY(P ? 0.34 : 0.42); await A.dice(e.d1, e.d2, V.DW / 2, y);
        const dbl = e.d1 === e.d2; A.say((dbl ? 'DOUBLES!  +' : '+') + e.value, popY, (dbl ? 92 : 74) * u, dbl ? 0xff7ad0 : 0x8ff7ff);
        if (dbl) { boom(V.DW / 2, y, 420 * u, A.fx); sfx('win_line', 0.8, 1.2); A.pose('cheer'); }
        mult = e.speed; show(); bump(hud, 0.07); grow(); await A.rest(dbl ? 0.75 : 0.45); A.pose('idle'); await A.rest(0.14); }
      else if (e.type === 'fwEnd') {
        mult = e.speed; show(); grow(); A.clear(); A.setFast(1);
        if (e.hit === 'crash') { A.thump(); sfx('reelstop3', 1, 0.5);
          A.pose('raid'); A.raid(); A.say('RAIDED!', A.feltY(P ? 0.16 : -0.3), 120 * u, 0xff5b6e, 1.7); sfx('win_big', 0.7, 0.6); await wait(1.9 * X.sp()); }
        else { A.pose('cheer'); sfx('win_mega', 0.9); A.say(e.hit === 'max' ? 'MAX WIN!' : 'CLEAN SWEEP!', A.feltY(P ? 0.2 : -0.3), 120 * u, 0xffe066, 1.8); boom(pileX, pileY, 500 * u, A.fx); await wait(1.9 * X.sp()); }
        hud.visible = false; await outro(scene, e.hit === 'crash' ? 'YOU KEEP' : 'THE TABLE PAYS', `${m(prize)} prize  x ${mult}`, e.win, b);
      }
    }
    A.done();
  }

  // THE GETAWAY: each block of the book is one lift of the cup
  async function getaway(evs, b, scene) {
    const m = v => money(v / 10 * b), A = table(scene, false), { u, P, popY } = A;
    const hud = A.hud(); let bag = 0, dice = 0, routes = 3, heat = 0, safe = 0, n = 0;
    const lives = [0, 1, 2].map(i => spr(B.chip, V.DW / 2 - (P ? 370 : 520 * u) + i * (P ? 100 : 90 * u), A.feltY(P ? 0.14 : 0.55), (P ? 100 : 84) * u, A.fx));
    const show = () => { hud.head.text = `${m(bag)}  x ${dice}`; hud.fit(hud.head); const st = `LIVES ${routes}      HEAT ${heat}${safe ? '      SAFE ' + safe : ''}`; hud.l0.text = P ? `CASH x DICE      ${st}` : 'CASH x DICE'; hud.fit(hud.l0); if (!P) { hud.l1.text = st; hud.fit(hud.l1); }
      lives.forEach((c, i) => { const tx = B[i < routes ? 'chip' : 'chip_off']; if (c.texture !== tx) { c.texture = tx; bump(c, 0.45); boom(c.x, c.y, 160 * u, A.fx); } }); };
    const at = () => A.feltY(P ? 0.42 : 0.42), w = k => (P ? 1.7 : 1) * k * u;
    for (const e of evs) {
      if (e.type === 'gaStart') { routes = e.routes; heat = e.heat; show(); await A.rest(0.4);
        for (const d of e.dice) { A.clear(); await A.cup(); await A.dice(d.d1, d.d2, V.DW / 2, at()); dice += d.value; show(); bump(hud, 0.07); A.say('+' + d.value + ' DICE', popY, 74 * u, 0x8ff7ff); await A.rest(0.7); A.pose('idle'); }
        dice = e.total; show(); }
      else if (e.type === 'gaHeat') { heat = e.heat; show(); sfx('siren', 0.55); A.say('HEAT ' + e.heat, popY, 84 * u, 0xff5b6e); await A.rest(0.4); }
      else if (e.type === 'gaBlock') {
        n++; A.setFast(n <= 4 ? 1 : n <= 14 ? 0.62 : 0.45); A.clear(); await A.cup(); const x = V.DW / 2, y = at(), top = popY; let hold = 0.4;
        if (e.block === 'loot') { await A.picture('cash', x, y); sfx('win_line', 0.6); A.say('+' + m(e.value), top, 80 * u); }
        else if (e.block === 'dice') { await A.dice(e.d1, e.d2, x, y); A.say((e.d1 === e.d2 ? 'DOUBLES!  +' : '+') + e.value + ' DICE', top, 80 * u, 0x8ff7ff); hold = 0.6; }
        else if (e.block === 'empty') { await A.picture('blank', x, y); A.say('NOTHING', top, 56 * u, 0xd9c4ff, 0.5); hold = 0.18; }
        else if (e.block === 'alley' || e.block === 'wash' || e.block === 'bridge') { await A.picture('key', x, y); sfx('win_nice', 0.55); A.say(e.block === 'wash' ? 'SAFE HOUSE: HEAT DOWN' : `SAFE HOUSE: ${e.safe} SAFE LIFTS`, top, 66 * u, 0x8ff7ff, 1); hold = 0.6; }
        else { await A.picture('badge', x, y); A.pose('raid'); A.thump(); A.raid(); A.say(e.routes > 0 ? 'BADGE! ONE LIFE GONE' : 'THIRD BADGE!', top, 76 * u, 0xff5b6e, 1.2); await wait(0.75 * X.sp() * (G.skip ? 0.4 : 1)); hold = 0.2; }
        if (e.heat !== undefined) heat = e.heat; routes = e.routes; bag = e.bag; dice = e.dice; safe = e.safe; show(); await A.rest(hold); if (e.block !== 'empty') A.pose('idle');
      }
      else if (e.type === 'gaEnd') {
        A.clear(); const busted = routes <= 0; safe = 0; show(); A.pose(busted ? 'raid' : 'cheer'); sfx(busted ? 'win_big' : 'win_mega', 0.8, busted ? 0.7 : 1);
        A.say(busted ? 'THAT IS THE GAME!' : 'CLEAN GETAWAY!', A.feltY(P ? 0.3 : -0.3), 110 * u, busted ? 0xff5b6e : 0xffe066, 1.6); await wait(1.7 * X.sp());
        hud.visible = false; await outro(scene, e.floor ? 'MINIMUM WIN' : 'YOUR CUT', e.floor ? 'the crew tops you up' : `${m(e.bag)} cash  x ${e.dice} dice`, e.win, b);
      }
    }
    A.done();
  }

  async function run(kind, evs, b, mode) {
    await load(); V = view(); G.skip = false;
    const scene = new PIXI.Container(); root.addChild(scene); place(root);
    const eat = new PIXI.Graphics().rect(V.x0, V.y0, V.w, V.h).fill(0x0a0418); eat.eventMode = 'static'; eat.on('pointerdown', () => { G.skip = true; }); scene.addChild(eat);
    X.hud(false); root.visible = true; scene.alpha = 0;
    const inner = new PIXI.Container(); scene.addChild(inner); inner.eventMode = 'none';
    const gold = /^HIGH_ROLLER/.test(mode || ''), show_ = kind === 'FREEWAY' ? (gold ? 'HIGH' : 'RAID') : kind;
    const run_ = { CHOP: partsRun, GETAWAY: getaway, FREEWAY: (e, bb, sc) => raidTable(e, bb, sc, gold) }[kind];
    await tween(0.35, q => { scene.alpha = q; });
    // the intro plays over the scene's own background
    const back = bgCover(B[kind === 'CHOP' ? 'gar_' + PSN : (gold ? 'tg_' : 'tb_') + PSN], inner);
    await intro(show_, inner); back.s.destroy();
    await run_(evs, b, inner);
    await tween(0.35, q => { scene.alpha = 1 - q; }); live.clear(); loop('chopper', false); loop('rollup', false);
    scene.destroy({ children: true }); root.visible = false; X.hud(true);
  }

  // ---------- the phone menu ----------
  const ITEMS = [
    ['HOT_STREAK', 'HOT STREAK', 'every spin win x2, on until you turn it off', 'p_cup'],
    ['CHOP_SHOP', 'PARTS RUN', 'build cars in the garage', 'car3'],
    ['THE_GETAWAY', 'THE GETAWAY', 'every lift is a roll of the dice', 'q_cash'],
    ['FREEWAY', 'BEAT THE RAID', 'roll up the multiplier', 'cash3'],
    ['HIGH_ROLLER', 'HIGH ROLLER', 'the gold table, the big prizes', 'cash4'],
  ];
  let menuC = null;
  const close = () => { if (menuC) { menuC.destroy({ children: true }); menuC = null; } };
  async function menu() {
    if (G.busy || menuC) return; await load(); if (G.busy || menuC) return; V = view();
    menuC = new PIXI.Container(); top.addChild(menuC); place(menuC); const u = V.u;
    const dim = new PIXI.Graphics().rect(V.x0, V.y0, V.w, V.h).fill({ color: 0x0a0418, alpha: 0.78 }); dim.eventMode = 'static'; dim.on('pointertap', close); menuC.addChild(dim);
    const ph = V.lay === 'P' ? 1420 : V.DH * 0.985, phone = spr(B.phone, V.DW / 2, V.DH / 2, B.phone.width * ph / B.phone.height, menuC); phone.eventMode = 'static';
    const PW = phone.width, scr = { w: PW * 0.64, y0: V.DH / 2 - ph * 0.325, h: ph * 0.69 };
    const body = new PIXI.Container(); menuC.addChild(body);
    const tap = (w, h, x, y, f, parent) => { const g = new PIXI.Graphics().rect(x - w / 2, y - h / 2, w, h).fill({ color: 0xffffff, alpha: 0.001 }); g.eventMode = 'static'; g.cursor = 'pointer'; g.on('pointertap', () => { sfx('click', 0.6); f(); }); parent.addChild(g); return g; };
    const list = () => {
      body.removeChildren().forEach(o => o.destroy({ children: true }));
      fit(txt('BONUS MENU', PW * 0.075, V.DW / 2 - PW * 0.04, scr.y0 + PW * 0.06, body, 0xffe066), scr.w * 0.78);
      const top0 = scr.y0 + PW * 0.12, rh = (scr.y0 + scr.h - top0) / ITEMS.length;
      ITEMS.forEach(([key, name, line, icon], i) => {
        const W = scr.w * 1.02, k = W / 1200, y = top0 + rh * i + 136 * k + (rh * 0.97 - 193 * k) / 2, card = box(body, V.DW / 2, y, W, rh * 0.97 - 193 * k), x0 = V.DW / 2 - card.w / 2;
        const ic = spr(B[icon], x0 + card.w * 0.11, y, 1, body); ic.scale.set(Math.min(card.w * 0.2 / B[icon].width, card.h * 0.8 / B[icon].height));
        const tx = x0 + card.w * 0.61, tw = card.w * 0.76;
        const cost = X.MODES[key].cost, on = key === 'HOT_STREAK' && X.mode() === 'HOT_STREAK';
        fit(txt(name, card.h * 0.35, tx, y - card.h * 0.31, body, 0xffffff), tw);
        fit(txt(line, card.h * 0.22, tx, y - card.h * 0.0, body, 0xd9c4ff), tw);
        fit(txt(key === 'HOT_STREAK' ? (on ? 'ON  -  TAP TO STOP' : `${money(X.bet() * cost)} A SPIN`) : money(X.bet() * cost), card.h * 0.31, tx, y + card.h * 0.3, body, 0xffe066), tw);
        tap(scr.w, rh * 0.94, V.DW / 2, y, () => { if (key === 'HOT_STREAK') { close(); X.toggleMode(); } else confirm(key, name, icon, false); }, body);
      });
      const bx = spr(U.ui_minus, V.DW / 2 + scr.w / 2 - PW * 0.03, scr.y0 + PW * 0.06, PW * 0.1, body); bx.rotation = Math.PI / 4; tap(PW * 0.15, PW * 0.15, bx.x, bx.y, close, body);
    };
    const confirm = (key, name, icon, gentle) => {
      body.removeChildren().forEach(o => o.destroy({ children: true }));
      const k = gentle ? key + '_GENTLE' : key, M = X.MODES[k], price = X.bet() * M.cost, cx = V.DW / 2;
      txt(name, PW * 0.1, cx, scr.y0 + scr.h * 0.05, body, 0xffe066);
      const ic = spr(B[icon], cx, scr.y0 + scr.h * 0.25, 1, body); ic.scale.set(Math.min(scr.w * 0.8 / B[icon].width, scr.h * 0.24 / B[icon].height));
      const style = (label, g, x) => { const sel = g === gentle, y = scr.y0 + scr.h * 0.47, card = box(body, x, y, scr.w * 0.5, PW * 0.085); card.s.alpha = sel ? 1 : 0.45; fit(txt(label, PW * 0.052, x, y, body, sel ? 0xffe066 : 0xffffff), card.w * 0.92); tap(scr.w * 0.5, scr.h * 0.1, x, y, () => confirm(key, name, icon, g), body); };
      style('WILD', false, cx - scr.w * 0.25); style('GENTLE', true, cx + scr.w * 0.25);
      const info = [gentle ? 'smaller swings, bigger floor' : 'bigger swings, bigger top prize', `max win ${M.cap.toLocaleString('en-US')}x`, `${money(price)}  =  ${M.cost}x BET`];
      info.forEach((s, i) => { const t = txt(s, PW * (i === 2 ? 0.075 : 0.05), cx, scr.y0 + scr.h * (0.57 + i * 0.065), body, i === 2 ? 0xffffff : 0xd9c4ff); fit(t, scr.w); });
      const can = G.bal >= price - 1e-9;
      const gy = scr.y0 + scr.h * 0.835, go = box(body, cx, gy, scr.w * 1.0, PW * 0.12); fit(txt(can ? 'CONFIRM' : 'NOT ENOUGH BALANCE', PW * 0.075, cx, gy, body, can ? 0x8ff7ff : 0xff5b6e), go.w * 0.92);
      if (can) tap(scr.w, PW * 0.2, cx, gy, () => { close(); X.buy(k); }, body);
      const bk = txt('CANCEL', PW * 0.06, cx, scr.y0 + scr.h * 0.96, body, 0xffffff); tap(scr.w * 0.5, PW * 0.12, cx, bk.y, list, body);
    };
    // wide screens: the phones lie on their side, so the words stay big on a small window
    const side = (x, y, w, h) => { const c = new PIXI.Sprite(B.phone); c.anchor.set(0.5); c.rotation = -Math.PI / 2; c.position.set(x, y); c.scale.set(h / B.phone.width, w / B.phone.height); body.addChild(c); return c; };
    const wipe = () => body.removeChildren().forEach(o => o.destroy({ children: true }));
    const icn = (tx, x, y, w, h) => { const s = spr(B[tx], x, y, 1, body); s.scale.set(Math.min(w / B[tx].width, h / B[tx].height)); return s; };
    const price = key => { const c = X.MODES[key].cost; return key === 'HOT_STREAK' ? (X.mode() === 'HOT_STREAK' ? 'ON - TAP TO STOP' : `${money(X.bet() * c)} A SPIN`) : money(X.bet() * c); };
    const listW = () => {
      wipe(); const W = V.DW, H = V.DH, cw = W * 0.325, ch = H * 0.41;
      fit(txt('BONUS MENU', H * 0.085, W / 2, H * 0.065, body, 0xffe066), W * 0.6);
      [...ITEMS, null].forEach((it, i) => {
        const x = W * (0.17 + 0.33 * (i % 3)), y = H * (0.34 + 0.43 * Math.floor(i / 3));
        side(x, y, cw, ch);
        if (!it) { fit(txt('CLOSE', H * 0.085, x, y, body), cw * 0.6); tap(cw, ch, x, y, close, body); return; }
        const [key, name, , icon] = it;
        icn(icon, x, y - ch * 0.16, cw * 0.45, ch * 0.3);
        fit(txt(name, H * 0.066, x, y + ch * 0.08, body), cw * 0.68);
        fit(txt(price(key), H * 0.062, x, y + ch * 0.25, body, 0xffe066), cw * 0.68);
        tap(cw, ch, x, y, () => { if (key === 'HOT_STREAK') { close(); X.toggleMode(); } else confirmW(key, name, icon, false); }, body);
      });
    };
    const confirmW = (key, name, icon, gentle) => {
      wipe(); const W = V.DW, H = V.DH, k = gentle ? key + '_GENTLE' : key, M = X.MODES[k], cost = X.bet() * M.cost, L = W * 0.315, R = W * 0.672;
      side(W / 2, H / 2, W * 0.96, H * 0.94);
      fit(txt(name, H * 0.095, L, H * 0.25, body, 0xffe066), W * 0.245); icn(icon, L, H * 0.5, W * 0.25, H * 0.3);
      fit(txt('CANCEL', H * 0.075, L, H * 0.76, body), W * 0.2); tap(W * 0.2, H * 0.14, L, H * 0.76, listW, body);
      [['WILD', false], ['GENTLE', true]].forEach(([label, g], i) => { const x = R + (i ? 1 : -1) * W * 0.098, sel = g === gentle, y = H * 0.255, card = box(body, x, y, W * 0.18, H * 0.072); card.s.alpha = sel ? 1 : 0.45; fit(txt(label, H * 0.055, x, y, body, sel ? 0xffe066 : 0xffffff), card.w * 0.92); tap(W * 0.21, H * 0.14, x, y, () => confirmW(key, name, icon, g), body); });
      [gentle ? 'smaller swings, bigger floor' : 'bigger swings, bigger top prize', `max win ${M.cap.toLocaleString('en-US')}x`, `${money(cost)}  =  ${M.cost}x BET`].forEach((t, i) => fit(txt(t, H * (i === 2 ? 0.085 : 0.056), R, H * (0.37 + i * 0.085), body, i === 2 ? 0xffffff : 0xd9c4ff), W * 0.36));
      const can = G.bal >= cost - 1e-9, go = box(body, R, H * 0.75, W * 0.4, H * 0.1);
      fit(txt(can ? 'CONFIRM' : 'NOT ENOUGH BALANCE', H * 0.078, R, H * 0.75, body, can ? 0x8ff7ff : 0xff5b6e), go.w * 0.92);
      if (can) tap(W * 0.4, H * 0.17, R, H * 0.75, () => { close(); X.buy(k); }, body);
    };
    if (V.lay !== 'P') { phone.visible = false; listW(); body.alpha = 0; await tween(0.25, q => { if (menuC) body.alpha = q; }); return; }
    list(); phone.alpha = body.alpha = 0; const y0 = phone.y;
    await tween(0.25, q => { if (!menuC) return; phone.alpha = body.alpha = q; phone.y = y0 + (1 - outC(q)) * 60 * u; });
  }
  addEventListener('resize', close);
  return { run, menu, close, load, B, box, isOpen: () => !!menuC };
}
