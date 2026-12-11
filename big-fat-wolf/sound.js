// BIG FAT WOLF sound (Stage 6). Web Audio; nothing loads until the first tap (browsers need one), then effects stream first and the
// music after, so the first screen never waits on audio. Every cue comes from the round's own timeline (cuesFor), so live play and the
// recorded videos hear exactly the same thing at the same moment. Files: k/sfx/*.m4a (CC0, art/audio_src/LICENCES.md).
const SFX = ['spin_start', 'drop_1', 'drop_2', 'drop_3', 'win_small', 'win_mid', 'whoosh_fly', 'chomp_1', 'chomp_2', 'chomp_3', 'chew_loop', 'gulp',
  'grow', 'burp', 'inhale', 'blow', 'trigger', 'house_land', 'straw_break', 'stick_break', 'brick_break', 'feast',
  'bigwin_1', 'bigwin_2', 'bigwin_3', 'bigwin_4', 'ui_click', 'ui_open', 'ui_confirm'];
const LOOPS = ['amb_forest', 'music_base', 'music_bonus', 'music_granny'];
const VOL = { music: 0.55, amb: 0.7 };

export function makeSound(base = './k/sfx/') {
  let ctx = null, master = null, sfxG = null, musG = null, on = true;
  try { on = localStorage.getItem('bfw_sound') !== 'off'; } catch (e) { /* private mode */ }
  const buf = {}, loading = {};
  const load = n => loading[n] || (loading[n] = fetch(base + n + '.m4a').then(r => r.arrayBuffer()).then(a => ctx.decodeAudioData(a))
    .then(b => { buf[n] = b; return b; }).catch(() => null));
  const tracks = {};          // loop name -> { src, g }
  let want = 'music_base';
  function startLoop(n, vol) {
    if (tracks[n] || !buf[n]) return;
    const src = ctx.createBufferSource(); src.buffer = buf[n]; src.loop = true;
    const g = ctx.createGain(); g.gain.value = 0; src.connect(g).connect(n === 'amb_forest' ? sfxG : musG); src.start();
    g.gain.setTargetAtTime(vol, ctx.currentTime, 0.4); tracks[n] = { src, g };
  }
  function music(n) {
    want = n; if (!ctx) return;
    for (const [k, tr] of Object.entries(tracks)) if (k !== 'amb_forest') tr.g.gain.setTargetAtTime(k === n ? VOL.music : 0, ctx.currentTime, 0.35);
    if (!tracks[n] && buf[n]) startLoop(n, VOL.music);
  }
  function unlock() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ctx = new AC(); master = ctx.createGain(); master.gain.value = on ? 1 : 0; master.connect(ctx.destination);
    sfxG = ctx.createGain(); musG = ctx.createGain(); sfxG.connect(master); musG.connect(master);
    (async () => {
      await Promise.all(SFX.map(load));
      for (const n of LOOPS) { await load(n); if (n === 'amb_forest') startLoop(n, VOL.amb); else if (n === want) music(n); }
    })();
  }
  function play(n, vol = 1, rate = 1) {
    if (!ctx || !on || !buf[n]) return;
    const s = ctx.createBufferSource(); s.buffer = buf[n]; s.playbackRate.value = rate;
    const g = ctx.createGain(); g.gain.value = vol; s.connect(g).connect(sfxG); s.start();
  }
  function setOn(v) {
    on = v; try { localStorage.setItem('bfw_sound', v ? 'on' : 'off'); } catch (e) { /* ignore */ }
    if (ctx) master.gain.setTargetAtTime(v ? 1 : 0, ctx.currentTime, 0.05);
  }
  return { unlock, play, music, setOn, get on() { return on; } };
}

// the sound track of one round, as [time, file, volume, rate], from its events and its flying food
export function cuesFor(r) {
  const C = [], add = (t, n, v = 1, rate = 1) => C.push([t, n, v, rate]);
  for (const e of r.EV) switch (e.type) {
    case 'spin': add(e.t0, 'spin_start', 0.8); add(e.t0 + e.D * 0.5, 'drop_1', 0.6); add(e.t0 + e.D * 0.75, 'drop_2', 0.55); add(e.t0 + e.D, 'drop_3', 0.55); break;
    case 'winflash': add(e.t0, 'win_small', 0.9); break;
    case 'meal': case 'snatch':
      if (e.D > 1.2) add(e.t0 + e.D * 0.55, 'chew_loop', 0.8);
      add(e.t0 + e.D * 0.82, 'gulp', 1.4);
      if (e.to > e.from) add(e.t0 + e.D * 0.9, 'grow', 0.85);
      if ((e.pay || 0) >= 50) add(e.t0 + e.D * 0.9, 'win_mid', 0.9);
      break;
    case 'breath': add(e.t0, 'inhale'); add(e.t0 + e.D * 0.45, 'blow'); break;
    case 'burp': add(e.t0, 'burp'); break;
    case 'tease': add(e.t0, 'house_land', 0.7, 0.9); for (let c = e.c2 + 1; c < 6; c++) add(e.t0 + (c - e.c2) * e.tz, 'drop_' + (1 + c % 3), 0.75, 0.85 + 0.05 * (c - e.c2)); break;   // v16: two houses down: a thump, then each late column lands a little higher
    case 'trigger': case 'retrigger': add(e.t0, 'trigger'); break;
    case 'bonusIntro':
      if (e.house === 'granny') add(e.t0 + 0.2, 'trigger', 0.8);
      else { add(e.t0 + 0.38 * e.k, 'house_land'); if ((r.mode || '').startsWith('MYSTERY')) add(e.t0 + 0.42 * e.k, 'whoosh_fly', 1, 0.8); e.breakAt.forEach(b => add(b, e.house + '_break')); }
      break;
    case 'feast': add(e.show - 0.1, 'feast'); break;
    case 'bigwin': if (e.segs) e.segs.forEach(g => add(e.t0 + g[0] * e.D, 'bigwin_' + Math.min(4, g[4] + 1), g[4] ? 1 : 0.85)); else add(e.t0, 'bigwin_' + Math.min(4, e.tier + 1)); break;   // a sting on every step up
    case 'bonusEnd': if (!e.name) add(e.t0, 'bigwin_2'); break;   // with a tier folded in, the bigwin sting plays instead
  }
  // food: a whoosh when a flight starts, a chomp when it reaches his mouth (never two within 0.11 s, so a full-board meal rattles, not roars)
  let lw = -9, lc = -9, ci = 0;
  for (const f of [...r.food].sort((a, b) => a.t0 - b.t0)) {
    if (f.kind === 'eat') {
      if (f.t0 - lw > 0.15) { add(f.t0, 'whoosh_fly', 0.55); lw = f.t0; }
      const tc = f.t0 + f.fly; if (tc - lc > 0.11) { ci++; add(tc, 'chomp_' + (1 + ci % 3), 0.9, 0.94 + ((ci * 37) % 10) / 80); lc = tc; }
    } else if (f.t0 - lw > 0.2) { add(f.t0, 'whoosh_fly', 0.45); lw = f.t0; }
  }
  return C.sort((a, b) => a[0] - b[0]);
}

// which music fits time t of round r: the bedroom box for Granny's Bed, the dance for the house bonuses, else the market tune
export function musicAt(r, t) {
  if (!r || !r.bonus) return 'music_base';
  const bi = r.EV.find(e => e.type === 'bonusIntro'); if (!bi || t < bi.t0) return 'music_base';
  const end = r.EV.find(e => e.type === 'bedroomOut' || e.type === 'bonusEnd');
  if (end && t > end.t0 + end.D) return 'music_base';
  return bi.house === 'granny' ? 'music_granny' : 'music_bonus';
}
