// GRILL SERGEANT sound (Stage 4). Web Audio; nothing loads until the first tap. Every cue comes from the round's own event timing.
// round's own event list (EV.sfx), so live play and the recorded videos hear the same thing at the same moment.
// Files: k/sfx/*.m4a, made by tools/make_sfx.py from CC0 sources (art/audio_src/LICENCES.md). A missing file is simply silent.
export const SFX = ['spin_start', 'food_land', 'food_land2', 'sizzle', 'sizzle_big', 'sear', 'tumble', 'ember', 'flare', 'fallin_whistle', 'bark',
  'bell', 'bell_trigger', 'grumble', 'win_small', 'win_med', 'win_big', 'tick', 'ui_click', 'ui_bet'];
const LOOPS = ['music_base', 'music_bonus'];
const VOL = { music: 0.4, amb: 0.5 };
export function makeSound(base = './k/sfx/') {
  let ctx = null, master = null, sfxG = null, musG = null, on = true;
  try { on = localStorage.getItem('gs_sound') !== 'off'; } catch (e) { /* private mode */ }
  const buf = {}, loading = {};
  const load = n => loading[n] || (loading[n] = fetch(base + n + '.m4a').then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(a => ctx.decodeAudioData(a))
    .then(b => { buf[n] = b; return b; }).catch(() => null));
  const gains = {}; let want = 'music_base';
  function loop(n, vol) {
    if (!buf[n]) return;
    const src = ctx.createBufferSource(); src.buffer = buf[n]; src.loop = true;
    const g = ctx.createGain(); g.gain.value = 0; src.connect(g).connect(n.startsWith('amb') ? sfxG : musG); src.start();
    gains[n] = { g, vol }; g.gain.setTargetAtTime(n === want ? vol : 0, ctx.currentTime, 0.6);
  }
  function music(n) {   // the base tune and the bonus tune both run; only the wanted one is heard (a 0.4 s blend)
    want = n; if (!ctx) return;
    for (const k in gains) gains[k].g.gain.setTargetAtTime(k === n ? gains[k].vol : 0, ctx.currentTime, 0.4);
  }
  function unlock() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ctx = new AC(); master = ctx.createGain(); master.gain.value = on ? 1 : 0; master.connect(ctx.destination);
    sfxG = ctx.createGain(); musG = ctx.createGain(); sfxG.connect(master); musG.connect(master);
    (async () => { await Promise.all(SFX.map(load)); for (const n of LOOPS) { await load(n); loop(n, n.startsWith('amb') ? VOL.amb : VOL.music); } })();
  }
  function play(n, vol = 1, rate = 1) {
    if (!ctx || !on || !buf[n]) return;
    const s = ctx.createBufferSource(); s.buffer = buf[n]; s.playbackRate.value = rate;
    const g = ctx.createGain(); g.gain.value = vol; s.connect(g).connect(sfxG); s.start();
  }
  function setOn(v) { on = v; try { localStorage.setItem('gs_sound', v ? 'on' : 'off'); } catch (e) { /* ignore */ } if (ctx) master.gain.setTargetAtTime(v ? 1 : 0, ctx.currentTime, 0.05); }
  return { unlock, play, setOn, music, get on() { return on; } };
}
