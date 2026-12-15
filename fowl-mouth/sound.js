// The game's sound: recorded effects, the parrot's voice and three music loops (all CC0, see audio/LICENCES.md).
// In a video capture (cap) nothing plays: every call is written to `log` and tools/mix.py lays the files under the pictures.
export function createSound({ cap, now }) {
  const log = [], raw = {}, buf = {}; let META = {}, au = null, out = null, want = null, loop = null, last = {};
  let muted = (() => { try { return localStorage.getItem('fm_mute') === '1'; } catch (e) { return false; } })();
  // fetched after the first screen is up, so sound never holds the game back
  const ready = (async () => {
    META = await (await fetch('./assets/sfx/sounds.json')).json();
    for (const [n, m] of Object.entries(META)) raw[n] = fetch(`./assets/sfx/${m.file}`).then(r => r.arrayBuffer()).catch(() => null);
  })().catch(() => {});
  async function decode(n) { if (buf[n] === undefined) { buf[n] = null; const a = await raw[n]; if (a) buf[n] = await au.decodeAudioData(a.slice(0)).catch(() => null); if (n === want) run(); } }
  async function unlock() {
    if (cap) return;
    if (!au) { au = new AudioContext(); out = au.createGain(); out.gain.value = muted ? 0 : 1; out.connect(au.destination); }
    au.resume(); await ready; for (const n of Object.keys(META)) decode(n);
  }
  function source(n, gain, rate) {
    const s = au.createBufferSource(), g = au.createGain(); s.buffer = buf[n]; s.playbackRate.value = rate; g.gain.value = gain; s.connect(g).connect(out); return [s, g];
  }
  const NONE = { stop() {} };
  // play('coin', ...) picks one of coin1..coin4, never the same twice running; gap drops repeats that come too close
  function play(name, { vol = 1, rate = 1, gap = 0 } = {}) {
    const all = META[name] ? [name] : Object.keys(META).filter(k => k.startsWith(name) && /^\d$/.test(k.slice(name.length)));
    if (!all.length || muted) return NONE;
    const t = now(); if (gap && t - (last['@' + name] ?? -9) < gap) return NONE; last['@' + name] = t;
    let i = (Math.random() * all.length) | 0; if (all.length > 1 && all[i] === last[name]) i = (i + 1) % all.length;
    const n = last[name] = all[i], m = META[n], g = m.gain * vol;
    if (cap) { const e = { t, n, g, r: rate }; log.push(e); return { stop: () => { e.end ??= now(); } }; }
    if (!au || !buf[n]) return NONE;
    const [s, gn] = source(n, g, rate);
    if (m.loop) { s.loop = true; s.loopStart = m.loopStart; s.loopEnd = m.loopEnd; s.start(0, m.loopStart); } else s.start();
    return { stop: () => { const a = au.currentTime; gn.gain.setValueAtTime(gn.gain.value, a); gn.gain.linearRampToValueAtTime(0, a + 0.08); s.stop(a + 0.1); } };
  }
  function run() {
    if (!au || !want || loop?.n === want || !buf[want]) return;
    const a = au.currentTime, m = META[want];
    if (loop) { loop.g.gain.setValueAtTime(loop.g.gain.value, a); loop.g.gain.linearRampToValueAtTime(0, a + 0.6); loop.s.stop(a + 0.65); }
    const [s, g] = source(want, 0, 1); s.loop = true; s.loopStart = m.loopStart; s.loopEnd = m.loopEnd; s.start(0, m.loopStart);
    g.gain.setValueAtTime(0, a); g.gain.linearRampToValueAtTime(m.gain, a + 0.8); loop = { n: want, s, g };
  }
  function music(n) { if (n === want) return; want = n; if (cap) log.push({ t: now(), music: n }); else run(); }
  addEventListener('visibilitychange', () => { if (au) document.hidden ? au.suspend() : au.resume(); });
  return { log, ready, unlock, play, music, muted: () => muted, mute() { muted = !muted; if (out) out.gain.value = muted ? 0 : 1; try { localStorage.setItem('fm_mute', muted ? '1' : '0'); } catch (e) {} } };
}
