

export function makePainted(img, meta) {
  const FW = meta.fw, FH = meta.fh, AX = meta.ax, AY = meta.ay, COLS = meta.cols, IDX = {}; meta.order.forEach((n, i) => { IDX[n] = i; });
  let t = 0, idle = null, nextIdle = 5, nextBlink = 2.5, lastIdle = -1, act = null, queue = [], flightUp = null, look = { x: 0, y: 0 };
  const DUR = { hop: 0.7, cheer: 1.5, amazed: 2.2, sad: 1.7, sink: 1.8, cover: 1.8, shrug: 1.7, tip: 0.9, pull: 1.75, glance: 0.9 };
  const FRAME = { hop: 'cheer', cheer: 'cheer', amazed: 'amazed', sad: 'sink', sink: 'sink', cover: 'cover', shrug: 'shrug', tip: 'rest', pull: 'pull', glance: 'rest' };
  function trigger(kind, cb) { act = { kind, t0: t, w0: performance.now() / 1000, dur: kind === 'cheer' && W ? W.cheerTime() : DUR[kind] || 1.2, frame: FRAME[kind] || 'rest' }; if (cb) queue.push({ t: t + act.dur * 0.5, fn: cb }); }
  const IDLES = [['i_down', 1.3], ['i_wink', 0.8], ['i_side', 1.5], ['i_yawn', 1.9], ['i_thumb', 1.3]];
  let quiet = false, W = null, MIR = false, warm = 0;
  function update(dt) { t += dt; if (flightUp > 0 && t - poseT > 0.25) flightUp = 0; if (act && performance.now() / 1000 - act.w0 > act.dur + 3) act = null; if (quiet && idle && idle.f !== 'i_blink') idle = null; if (!act && !(flightUp > 0.12)) { nextIdle -= dt; nextBlink -= dt; if (!idle && nextBlink < 0) { idle = { f: 'i_blink', t0: t, d: 0.14 }; nextBlink = 2.2 + Math.random() * 2.6; } if (!idle && !quiet && nextIdle < 0) { let k; do { k = Math.floor(Math.random() * IDLES.length); } while (k === lastIdle); lastIdle = k; idle = { f: IDLES[k][0], t0: t, d: IDLES[k][1] }; nextIdle = 5 + Math.random() * 3; } if (W && idle && (idle.f === 'i_blink' || idle.t0 === t && !W.calm() || W.flying())) idle = null; if (idle && t - idle.t0 > idle.d) idle = null; } else if (act) idle = null; for (const q of [...queue]) if (t >= q.t) { queue.splice(queue.indexOf(q), 1); q.fn(); } if (act && t - act.t0 > act.dur) act = null; }
  let LV = null, LFLIP = false; const LW = 820, LH = 700, LX = 569, LY = 684;      
  let poseT = 0; const pose = (up) => { flightUp = up; poseT = t; };      
  const paint9 = (ctx, px) => { try { return W.paint(ctx, AX, AY, px); } catch (e) { if ((W.bad = (W.bad || 0) + 1) < 3) console.error('watcher paints: ' + (e && e.message)); return false; } };      
  function draw(ctx, x, feetY, h) {
    const sc = 0.8 * h / meta.restH, now9 = act ? act.kind : idle ? idle.f : 'rest';      
    if (W && !(flightUp > 0.12 && !act) && (now9 === 'rest' || W.can(now9))) { ctx.save(); ctx.translate(x, feetY); ctx.scale(sc * (MIR ? -1 : 1), sc); const g = ctx.getTransform(), ok = paint9(ctx, 640 * Math.hypot(g.a, g.b)); ctx.restore(); if (ok) return; }
    let fn = 'rest', jy = 0, sq = 1, lean = 0;
    if (flightUp !== null && flightUp !== undefined && flightUp > 0.12 && !act) fn = 'cheer';
    if (act) {
      const u = t - act.t0, d = act.dur; fn = act.frame;
      const into = Math.min(u / 0.12, 1), outo = Math.min(Math.max((d - u) / 0.12, 0), 1);
      if (u < 0.06) fn = 'rest';                                         
      sq = u < 0.06 ? 0.965 : u < 0.12 ? 0.985 : (d - u < 0.12 ? 1 - 0.02 * (1 - outo) : 1);
      if (d - u < 0.06) fn = 'rest';
      if (act.kind === 'hop' || act.kind === 'cheer' || act.kind === 'amazed') { const p = act.kind === 'hop' ? Math.min(1, u / 0.7) : Math.min(1, u / 0.5); jy = -Math.sin(Math.PI * p) * h * (act.kind === 'amazed' ? 0.22 : act.kind === 'hop' ? 0.3 : 0.12) * (p < 1 ? 1 : 0); }
      if (act.kind === 'glance') { const p = u / d; lean = Math.sin(Math.PI * Math.min(1, p * 1.3)) * 0.05; jy = -Math.sin(Math.PI * Math.max(0, Math.min(1, (p - 0.5) / 0.5))) * h * 0.08; }
      if (act.kind === 'tip') { lean = Math.sin(Math.PI * Math.min(1, u / d)) * 0.04; }
    } else { sq = 1 + 0.008 * Math.sin(t * 2.2); if (idle) { const iu = t - idle.t0; fn = (iu < 0.06 || idle.d - iu < 0.06) && idle.f !== 'i_blink' ? 'i_blink' : idle.f; } }
    if (act && act.kind === 'pull' && LV) {      
      const u = t - act.t0, d = act.dur, f = u < 0.2 || u > d - 0.16 ? -1 : u < 0.42 ? 0 : u < 0.76 ? 1 : 2, fl = LFLIP ? -1 : 1, jit = f === 1 ? Math.sin(u * 70) * 2.2 : 0, thud = f === 2 ? 1 + 0.035 * Math.exp(-(u - 0.76) * 9) * Math.cos((u - 0.76) * 34) : 1; ctx.save(); ctx.translate(x + (LFLIP ? 0.1 * h : 0) * Math.min(1, u / 0.2) * Math.min(1, (d - u) / 0.16), feetY); ctx.scale(sc * fl * (2 - thud), sc * thud);
      if (f >= 0) { ctx.drawImage(LV, f * LW, 0, LW, LH, -LX + jit, -LY, LW, LH); ctx.restore(); return; }
      const up = u < 0.2 ? u / 0.2 : (d - u) / 0.16, k = Math.max(0, Math.min(1, up)); ctx.save(); ctx.beginPath(); ctx.rect(100, -260 * k, 160, 260 * k + 14); ctx.clip(); ctx.drawImage(LV, 690, 424, 120, 276, 690 - LX, 424 - LY + 260 * (1 - k), 120, 276); ctx.restore(); ctx.restore(); fn = 'rest'; sq = 1;
    }
    const i = IDX[fn] || 0, fl9 = MIR ? -1 : 1;
    if (W && fn === 'rest') { ctx.save(); ctx.translate(x, feetY + jy); ctx.rotate(lean); ctx.scale(sc * fl9 * (act ? 2 - sq : 1), sc * (act ? sq : 1)); const g = ctx.getTransform(), ok = paint9(ctx, 640 * Math.hypot(g.a, g.b)); ctx.restore(); if (ok) return; }
    ctx.save(); ctx.translate(x, feetY + jy); ctx.rotate(lean); ctx.scale(sc * fl9 * (2 - sq), sc * sq); ctx.drawImage(img, (i % COLS) * FW, Math.floor(i / COLS) * FH, FW, FH, -AX, -AY, FW, FH); ctx.restore();
  }
  return { watch(w, mir) { W = w; MIR = mir; }, acting: () => !!act, playing: () => (act ? { k: act.kind, u: t - act.t0, d: act.dur } : idle ? { k: idle.f, u: t - idle.t0, d: idle.d } : null), quiet: (v) => { quiet = v; if (v && nextIdle < 1.2) nextIdle = 1.2; }, pulling: () => !!(act && act.kind === 'pull'), lever(img2, flip) { LV = img2; LFLIP = flip; }, setHat() {}, update, draw, trigger, pose, look(dx, dy) { look.x = dx; look.y = dy; } };
}
