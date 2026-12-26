
import { qs, RGS_ON, DEMO } from './money.js';
const NAMES = ['tap', 'spin', 'stop', 'land', 'pop', 'coin', 'lock', 'bonus'];
const LATER = ['act_mallet', 'act_balloon', 'act_peel', 'act_brass', 'act_fan', 'act_orange', 'act_melon', 'act_plum', 'wing_up', 'note', 'garland', 'hat_catch', 'max_rise', 'max_burst', 'max_ride', 'max_fire', 'max_title', 'max_theme', 'max_end'];      
const live = {};
let ac = null, master = null, away = false, loaded = false; const on9 = new Set(); const buf = {}; const M0 = RGS_ON || !DEMO ? null : qs.get('mute'); let muted = M0 !== null ? M0 === '1' : (() => { try { return localStorage.getItem('lr_mute') === '1'; } catch (e) { return false; } })();      

let stale = false, finger = false, bad = 0, look = 0, beat = performance.now(), late = []; setInterval(() => { beat = performance.now(); }, 1000);
const gone = () => performance.now() - beat > 4000;      

let told = 0; const oops = (e) => { if (told++ < 2) console.warn('sound: ' + (e && e.message || e)); };
function open() {
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false; let c; try { c = new AC(); } catch (e) { return false; } try { ac = c; master = ac.createGain(); master.gain.value = muted ? 0 : 0.7; master.connect(ac.destination); c.onstatechange = () => { if (c === ac && c.state === 'interrupted') stale = true; }; return true; } catch (e) { ac = master = null; oops(e); return false; }
}
const stopAll = () => { for (const q of on9) { try { q.onended = null; q.stop(); } catch (e) {   } } on9.clear(); };
function load() { if (loaded) return; loaded = true; setTimeout(() => LATER.forEach(get), 1500); NAMES.forEach(get); }
function touched() {
  if (document.hidden) return; if (gone()) stale = true; beat = performance.now(); away = false; const go = [...[...on9].map((q) => q.o), ...late.filter((o) => performance.now() - o.t < 600)]; late = [];
  if (ac && (stale || bad > 1)) { const o = ac; ac = master = null; stopAll(); try { o.onstatechange = null; o.close().catch(() => {}); } catch (e) {   } bad = 0; if (!open()) return; for (const q of go) { const at = (performance.now() - q.t) / 1000 * q.rate; if (at < q.buf.duration) start(q, at); } }
  stale = false; if (!ac && !open()) return; load(); const c = ac; master.gain.cancelScheduledValues(c.currentTime); master.gain.value = muted ? 0 : 0.7;
  if (bad === 1 && c.state === 'running') { c.suspend().then(() => c.resume()).catch(() => {}); c.resume().catch(() => {}); } else if (c.state !== 'running') c.resume().catch(() => {});
  if (!look) { const t0 = c.currentTime; look = setTimeout(() => { look = 0; if (c !== ac || document.hidden) return; bad = c.state === 'running' && c.currentTime > t0 ? 0 : bad + 1; }, 400); }      
}
addEventListener('pointerdown', (e) => { finger = e.pointerType === 'touch'; }, { capture: true, passive: true }); addEventListener('keydown', () => { finger = false; }, { capture: true, passive: true }); addEventListener('touchstart', () => { finger = true; }, { capture: true, passive: true }); addEventListener('touchend', () => { finger = true; try { touched(); } catch (e) { oops(e); } }, { capture: true, passive: true });
function start(o, at = 0) {
  const src = ac.createBufferSource(), g = ac.createGain(); src.buffer = o.buf; src.playbackRate.value = o.rate; g.gain.value = o.vol; src.connect(g); g.connect(master); src.start(0, at); src.o = o; on9.add(src); src.onended = () => on9.delete(src); live[o.n] = { src, g };
}
export function unlock() {      
  try { if (finger || document.hidden) return; if (away) leave(false); if (ac) { if (ac.state !== 'running') ac.resume().catch(() => {}); return; } if (open()) load(); } catch (e) { oops(e); }
}
function get(n) { fetch('sfx/' + n + '.m4a').then((r) => r.arrayBuffer()).then((a) => { const c = ac, a2 = a.slice(0); return c.decodeAudioData(a).catch((e) => { if (c === ac) throw e; return ac.decodeAudioData(a2); }); }).then((b) => { buf[n] = b; }).catch(() => {}); }
export function sfx(n, rate = 1, vol = 1) {
  try { if (!ac || !buf[n] || document.hidden) return;  const o = { n, rate, vol, buf: buf[n], t: performance.now() }; if (finger && (stale || gone())) { late.push(o); if (late.length > 6) late.shift(); return; } if (away) leave(false); start(o); } catch (e) { oops(e); }      
}
export function hush(names, fade = 0.08) {      
  if (!ac) return; for (const n of names) { const l = live[n]; if (!l) continue; delete live[n];  try { l.g.gain.setValueAtTime(l.g.gain.value, ac.currentTime); l.g.gain.linearRampToValueAtTime(0, ac.currentTime + fade); l.src.stop(ac.currentTime + fade + 0.02); } catch (e) {   } }
}
export const toggleMute = () => {      
  muted = !muted; try { localStorage.setItem('lr_mute', muted ? '1' : '0'); } catch (e) {   }
  try { if (ac && master) { master.gain.cancelScheduledValues(ac.currentTime); master.gain.setValueAtTime(muted || away ? 0 : 0.7, ac.currentTime); } } catch (e) { oops(e); } return muted;
};
export const isMuted = () => muted;
function leave(v) {      
  away = v; if (v) { stale = true; late = []; } if (!ac || !master) return; master.gain.cancelScheduledValues(ac.currentTime); master.gain.value = v || muted ? 0 : 0.7; if (v) { stopAll(); ac.suspend().catch(() => {}); } else ac.resume().catch(() => {});
}
document.addEventListener('visibilitychange', () => leave(document.hidden)); addEventListener('pagehide', () => leave(true)); addEventListener('pageshow', () => { if (!document.hidden) leave(false); });
