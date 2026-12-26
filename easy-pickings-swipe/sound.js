
let ac = null, out = null, mus = null, cur = '', want = ''; const buf = {}; export let muted = false; try { muted = localStorage.getItem('eps_mute') === '1'; } catch {}
const NAMES = ['dial', 'door', 'gem', 'padlock', 'thud', 'music', 'brk0', 'brk1', 'brk2', 'brk3', 'brk4', 'brk5', 'coins', 'tick', 'land', 'bell', 'clang', 'slide', 'no', 'paper', 'win', 'bonus', 'big'];
const raw = {}; for (const n of NAMES) raw[n] = fetch(`./sfx/${n}.mp3`).then(r => r.arrayBuffer()).catch(() => null);
export function initSound() {
  if (ac) { if (ac.state === 'suspended') ac.resume(); return; } const A = window.AudioContext || window.webkitAudioContext; if (!A) return; ac = new A(); out = ac.createGain(); out.gain.value = muted ? 0 : 1; out.connect(ac.destination);
  for (const n of NAMES) raw[n].then(b => b && ac.decodeAudioData(b)).then(b => { if (b) { buf[n] = b; if (n === 'music' && want) music(want); } }).catch(() => {});
}
export function sfx(n, v = .6, rate = 1) { if (!ac || !buf[n] || muted || document.hidden) return; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = buf[n]; s.playbackRate.value = rate; g.gain.value = v * .7; s.connect(g).connect(out); s.start(); }
export function music(scene) { want = scene; if (!ac || !buf.music) return; if (!mus) { mus = ac.createBufferSource(); mus.buffer = buf.music; mus.loop = true; const g = ac.createGain(); g.gain.value = .22; mus.connect(g).connect(out); mus.start(); } if (cur !== scene) { cur = scene; mus.playbackRate.linearRampToValueAtTime(scene === 'vault' ? 1.09 : 1, ac.currentTime + 1); } }
export function setMuted(m) { muted = m; try { localStorage.setItem('eps_mute', m ? '1' : '0'); } catch {} if (out) out.gain.value = m ? 0 : 1; }
document.addEventListener('visibilitychange', () => { if (!ac) return; if (document.hidden) ac.suspend(); else ac.resume(); });
