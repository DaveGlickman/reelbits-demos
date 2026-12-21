// sound: produced takes in ./snd (see art/tools/sound.py). Starts on the first tap, stops while the tab is hidden.
const CUES = ['click', 'land', 'pop', 'pop_b', 'chain', 'bite', 'reel', 'splash', 'win', 'bigwin', 'lost', 'laugh'];
const LOOPS = ['amb', 'mus_base', 'mus_fight'];
const AC = window.AudioContext || window.webkitAudioContext;
const ac = AC ? new AC() : null, buf = {}, gain = {}, playing = {}, at = {};
let master, scene = 'mus_base', on = localStorage.getItem('tapcast.sound') !== 'off';
export const soundOn = () => on;

async function load(n) {
  try { const r = await fetch(`./snd/${n}.m4a`); buf[n] = await ac.decodeAudioData(await r.arrayBuffer()); } catch (e) { return; }
  if (LOOPS.includes(n)) startLoop(n);
}
const level = (n) => (n === 'amb' || n === scene ? (n === 'amb' ? 1 : 0.8) : 0);
function startLoop(n) {
  if (playing[n] || !buf[n]) return;
  const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = buf[n]; s.loop = true; s.loopStart = 0.05; s.loopEnd = buf[n].duration - 0.05;
  g.gain.value = 0; g.gain.setTargetAtTime(level(n), ac.currentTime, 0.5); s.connect(g).connect(master); s.start(); playing[n] = s; gain[n] = g;
}
export function music(fight) {
  scene = fight ? 'mus_fight' : 'mus_base';
  for (const n in gain) gain[n].gain.setTargetAtTime(level(n), ac.currentTime, 0.35);
}
export function sfx(n, { vol = 1, rate = 1, gap = 0.06, delay = 0 } = {}) {
  if (!ac || !on || !buf[n] || ac.state !== 'running') return;
  const t = ac.currentTime + delay; if (t - (at[n] ?? -9) < gap) return; at[n] = t;
  const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = buf[n]; s.playbackRate.value = rate; g.gain.value = vol; s.connect(g).connect(master); s.start(t);
}
export function toggleSound() {
  on = !on; try { localStorage.setItem('tapcast.sound', on ? 'on' : 'off'); } catch (e) {}
  if (ac) { master.gain.setTargetAtTime(on ? 1 : 0, ac.currentTime, 0.05); if (on) ac.resume(); }
}
export function initSound() {
  if (!ac) return;
  master = ac.createGain(); master.gain.value = on ? 1 : 0;
  const limit = ac.createDynamicsCompressor(); limit.threshold.value = -8; limit.knee.value = 4; limit.ratio.value = 12; limit.attack.value = 0.003; limit.release.value = 0.2;
  const out = ac.createGain(); out.gain.value = 0.8; master.connect(limit).connect(out).connect(ac.destination);
  CUES.forEach(load);
  window.__audio = () => { const d = ac.createMediaStreamDestination(); out.connect(d); return d.stream; };   // used by tools/film.mjs
  const unlock = () => { if (ac.state !== 'running') ac.resume(); if (!at.loops) { at.loops = 1; LOOPS.forEach(load); } };
  window.addEventListener('pointerdown', unlock); window.addEventListener('keydown', unlock);
  document.addEventListener('visibilitychange', () => (document.hidden ? ac.suspend() : ac.resume()));
}
