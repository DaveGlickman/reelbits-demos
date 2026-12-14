// Sound: short effects played on the beat, and loops that follow the picture. audio/sounds.json holds each file's level.
// In capture mode nothing is heard; every call is logged (window.__sfx) and tools/s4/mix_sound.py lays the same sounds under the video.
const qs = new URLSearchParams(location.search), CAPTURE = qs.has('capture');
let ctx = null, defs = null, master = null; const buf = {}, loops = {}, log = [], want = {}, live = {}; const last = {};
let muted = (() => { try { return JSON.parse(localStorage.getItem('bf_mute')) || {}; } catch (e) { return {}; } })();
const group = n => defs && defs[n] && defs[n].group === 'music' ? 'music' : 'sfx';
function wake() { if (CAPTURE) return; if (!ctx) { ctx = new (window.AudioContext || window.webkitAudioContext)(); master = ctx.createGain(); master.gain.value = 0.9; master.connect(ctx.destination); decode(); } if (ctx.state === 'suspended') ctx.resume(); }
let decoding = null;   // three files at a time, and a dropped file is asked for again; music last, the small first sounds first
function decode() { if (!defs || !ctx) return; return decoding ||= (async () => {
  const q = Object.entries(defs).sort((a, b) => (a[1].group === 'music') - (b[1].group === 'music'));
  await Promise.all([0, 1, 2].map(async () => { while (q.length) { const [n, d] = q.shift(); for (let i = 0; i < 6 && !buf[n]; i++) try { if (i) await new Promise(r => setTimeout(r, 300 * i)); const r = await fetch('./audio/' + d.file); if (!r.ok) throw 0; buf[n] = await ctx.decodeAudioData(await r.arrayBuffer()); } catch (e) { /* asked for again */ } } })); })(); }
for (const e of ['pointerdown', 'keydown']) window.addEventListener(e, wake);
document.addEventListener('visibilitychange', () => { if (ctx) document.hidden ? ctx.suspend() : ctx.resume(); });
export const Sound = {
  log, ready: () => defs && Object.keys(defs).filter(n => !buf[n]),
  async load() { try { const j = await (await fetch('./audio/sounds.json')).json(); defs = j.sounds || j; } catch (e) { defs = null; return; } await decode(); },
  play(n, t, o = {}) {
    if (CAPTURE) { log.push({ t, n, ...o }); return; }
    const d = defs && defs[n]; if (!d || !buf[n] || !ctx || muted[group(n)]) return; if (last[n] && ctx.currentTime - last[n] < 0.04) return; last[n] = ctx.currentTime;
    const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = buf[n]; s.playbackRate.value = o.rate || 1; g.gain.value = (o.gain ?? 1) * d.gain; s.connect(g); g.connect(master); s.start(); live[n] = { s, g };
    if (o.stop !== undefined) { const at = ctx.currentTime + Math.max(0, o.stop - t); g.gain.setValueAtTime(g.gain.value, at); g.gain.linearRampToValueAtTime(0, at + 0.12); s.stop(at + 0.15); }
  },
  cut(n, t) {   // a skipped beat: its sound goes with it
    if (CAPTURE) { log.push({ t, n, cut: true }); return; }
    const L = live[n]; if (!L || !ctx) return; delete live[n]; const c = ctx.currentTime; g_(L.g.gain, c, 0, 0.08); try { L.s.stop(c + 0.1); } catch (e) {}
  },
  loop(n, on, t) {
    if (CAPTURE) { if (want[n] !== on) { want[n] = on; log.push({ t, n, loop: on }); } return; }
    if (!ctx || !buf[n]) return; const d = defs[n], lv = on && !muted[group(n)] ? d.gain : 0, fade = group(n) === 'music' || n === 'rain' ? 0.8 : 0.06;
    let L = loops[n]; if (!L) { if (!lv) return; const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = buf[n]; s.loop = true; g.gain.value = 0; s.connect(g); g.connect(master); s.start(); L = loops[n] = { s, g, lv: 0 }; }
    if (L.lv !== lv) { L.lv = lv; const c = ctx.currentTime; g_(L.g.gain, c, lv, fade); }
  },
  muted: k => !!muted[k], toggle(k) { muted[k] = !muted[k]; try { localStorage.setItem('bf_mute', JSON.stringify(muted)); } catch (e) {} },
};
function g_(p, c, v, f) { p.cancelScheduledValues(c); p.setValueAtTime(p.value, c); p.linearRampToValueAtTime(v, c + f); }
