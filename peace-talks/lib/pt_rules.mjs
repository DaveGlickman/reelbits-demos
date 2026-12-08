// Peace Talks round rules in JavaScript, written separately from the Python generator. The front end will use this file
// to play out a book, and pt_verify.mjs uses it to recompute every book's payout from its stored inputs.
// replay(run, params) -> { cents, steps:[...], problems:[...] }; every step carries so_far = the round's running total in pips (for the win display)  (all amounts in 1/10,000x "pips" until the final rounding)
const PIP = 10000, CODE = { D: 'dodge', B: 'body', J: 'jab', H: 'hook', U: 'upper' };

export function replay(run, P) {
  const problems = [], steps = []; const O = P.opponents[run.opp];
  const val = Object.fromEntries(Object.entries(O.punch_values_x).map(([k, v]) => [k, Math.round(v * PIP)]));
  const unit = Math.round(O.flurry_unit_x * PIP), cap = P.max_win_x * 100;
  const cents = (pips) => { const c = Math.min(Math.floor((pips + 500) / 1000) * 10, cap); return pips > 0 && c === 0 ? 10 : c; }; // nearest 0.1x, at least 0.1x if anything was won
  const buy = run.mode.startsWith('STUNNED_');
  if (run.opk) { if (buy || run.combo || run.stages.length) problems.push('opk with other content'); return { cents: P.one_punch_ko_x * 100, steps: [{ t: 'opk' }], problems }; }
  let pips = 0, stunned = buy;
  if (!buy) {
    if (!run.combo || run.combo.length !== P.n_punches) problems.push(`combo must be ${P.n_punches} punches`);
    let streak = 0, daze = 0, guard = 1;
    for (const c of run.combo || '') {
      const z = CODE[c]; if (!z) { problems.push('bad punch ' + c); continue; }
      if (z === 'dodge') { streak = 0; guard = 1; steps.push({ t: 'punch', z, add: 0 }); continue; }
      const m = P.streak[streak]; streak++;
      let add; if (z === 'body') { add = val.body * m; guard = 2; } else { add = val[z] * m * guard; guard = 1; }
      pips += add; daze += P.daze[z]; steps.push({ t: 'punch', z, mult: m, add, so_far: pips });
    }
    stunned = daze >= O.stun_at;
  } else if (run.combo) problems.push('bought mode has a combo');
  if (stunned !== run.stun) problems.push('stun flag');
  if (!stunned) { if (run.stages.length) problems.push('flurry without stun'); return { cents: cents(pips), steps, problems }; }
  // count_combo: the count multiplies opponent 1's winnings including the combo (v2); otherwise the flurry winnings only (v3)
  let total = O.count_combo ? 0 : pips, stagePips = O.count_combo ? pips : 0, peace = false;
  run.stages.forEach((s, k) => {
    if (s.mult !== P.stage_mult[k]) problems.push('stage mult');
    if (s.opp !== run.order[k]) problems.push('stage opponent');
    const h0 = buy && k === 0 ? 1 : 0; if (s.start !== h0) problems.push('stage start');
    // the miss pattern must be a legal flurry ending on exactly s.hits
    let h = h0, lives = P.lives, ok = true;
    for (const c of s.pattern) {
      if (h === P.kd_hits || lives === 0) { ok = false; break; }
      if (c === 'H') { h++; lives = P.lives; stagePips += unit * P.stage_mult[k] * h; steps.push({ t: 'hit', k, h, so_far: total + stagePips + (h0 === 1 ? unit * P.stage_mult[k] : 0) }); } else if (c === 'M') lives--; else ok = false;
    }
    if (h0 === 1) stagePips += unit * P.stage_mult[k] * 1;  // the free first hit of Stunned Start
    if (!ok || h !== s.hits || !(h === P.kd_hits || lives === 0)) problems.push(`stage ${k} pattern`);
    steps.push({ t: 'flurry', k, hits: h });
    if (h < P.kd_hits) { if (s.count) problems.push('count without knockdown'); if (k !== run.stages.length - 1) problems.push('stages after a flurry end'); total += stagePips; return; }
    const c = O.count[k].find((x) => x.label === s.count && x.weight > 0); if (!c) { problems.push('missing count'); return; }
    total += stagePips * c.mult; stagePips = 0; steps.push({ t: 'count', k, label: c.label, mult: c.mult, so_far: total });
    if (c.label === 'out') { if (k === 2) peace = true; else if (k === run.stages.length - 1) problems.push('counted out but no next opponent'); }
    else if (k !== run.stages.length - 1) problems.push('stages after a get-up');
  });
  if (peace !== run.peace) problems.push('peace flag');
  if (peace) return { cents: P.world_peace_x * 100, steps, problems };
  return { cents: cents(total), steps, problems };
}
