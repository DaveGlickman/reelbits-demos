import { own, kept, keep } from './money.js';

const FILES = ['tap', 'spin', 'land', 'pop', 'lock', 'laugh1', 'laugh2', 'gasp1', 'gasp2', 'aww1', 'aww2', 'whoop1', 'whoop2', 'heave1', 'heave2', 'giggle1', 'giggle2', 'whistle', 'snore', 'solo', 'rainbow', 'fanfare', 'fanfare2', 'spill', 'clink', 'stop1', 'stop2', 'stop3', 'win1', 'win2'], TUNES = ['music', 'music2', 'music3'];
const SETS = { laugh: ['laugh1', 'laugh2'], gasp: ['gasp1', 'gasp2'], aww: ['aww1', 'aww2'], whoop: ['whoop1', 'whoop2'], heave: ['heave1', 'heave2'], giggle: ['giggle1', 'giggle2'], stop: ['stop1', 'stop2', 'stop3'], win: ['win1', 'win2'], coin: ['clink'], bonus: ['fanfare2'] };
const VOICE = /^(laugh|gasp|aww|whoop|heave|giggle|whistle|snore)/, BIG = /^(solo|fanfare|rainbow)/;
   
let ac = null, master = null, bed = null, duck = null, voice = null, muted = own.get('mute') === '1' || kept('irl_mute') === '1', loop = null; const buf = {}, last = {}; let duckT = 0;
let away = document.hidden; const LIVE = new Set(), wake = () => { if (ac && !away && ac.state !== 'running' && ac.state !== 'closed') ac.resume().catch(() => {}); };
let renew = false, renewed = 0; let still = 0, looking = 0;
function touched() { away = document.hidden; if (due && !ac && !away) { finger = false; begin(); if (ac) ac.resume().catch(() => {}); } if (!ac || away || muted) return; if (renew || still > 1) { still = 0; fresh(); } else if (still === 1 && ac.state === 'running') { ac.suspend().then(() => ac.resume()).catch(() => {}); ac.resume().catch(() => {}); } else wake(); const c = ac, t0 = c ? c.currentTime : 0; if (c && !looking) looking = setTimeout(() => { looking = 0; if (c !== ac || away || muted) return; still = c.state === 'running' && c.currentTime > t0 ? 0 : still + 1; }, 400); }
const awayNow = (yes) => safe(awayNow_)(yes); function awayNow_(yes) { if (yes === away) return; away = yes; if (!ac) return; if (yes) { renew = true; for (const s of LIVE) try { s.stop(); } catch (e) {   } LIVE.clear(); voice = null; ac.suspend().catch(() => {}); } else { if (!muted) wake(); if (want !== now) tune(want); } }
document.addEventListener('visibilitychange', () => awayNow(document.hidden)); addEventListener('pagehide', () => awayNow(true)); addEventListener('pageshow', () => awayNow(document.hidden)); for (const k of ['pointerup', 'touchend', 'keydown']) addEventListener(k, (e) => { if (k === 'pointerup' && e.pointerType === 'touch') return; safe(touched)(); }, { capture: true, passive: true });   
let finger = false, due = false; addEventListener('pointerdown', (e) => { finger = e.pointerType === 'touch'; }, { capture: true, passive: true });
const safe = (f, or) => (...a) => { try { return f(...a); } catch (e) { return or; } };
export const unlock = safe(unlock_); function unlock_() { if (ac) { if (!finger) wake(); }     else if (finger) due = true; else begin(); }
let quiet = null; export const musicAfter = (p) => { quiet = Promise.race([p, new Promise((q) => setTimeout(q, 90000))]); };    
function begin() {
  due = false; if (ac || !build()) return;
  const grab = async (u) => { for (let k = 0; ; k++) { try { const r = await fetch(u, k ? { cache: 'reload' } : {}); if (!r.ok) throw new Error(u); return await r.arrayBuffer(); } catch (e) { if (k >= 11) throw e; await new Promise((q) => setTimeout(q, k < 2 ? 600 : 7000)); } } };    
  const get = (n) => grab('sfx/' + n + '.m4a').then(async (a) => { for (let i = 0; i < 4 && !buf[n]; i++) { const c = ac; try { buf[n] = await c.decodeAudioData(a.slice(0)); } catch (e) { if (c === ac) return; } } }).catch(() => {});    
  Promise.all(FILES.map(get)).then(() => grab('sfx/music.json')).then((a) => JSON.parse(new TextDecoder().decode(a))).then(async (l) => { loop = l; await quiet; await get('music'); tune(want); await get('music3'); await get('music2'); if (want !== now) tune(want); }).catch(() => {});
}
 
function build() {
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false; ac = new AC(); const lim = ac.createDynamicsCompressor(); lim.threshold.value = -8; lim.ratio.value = 6; lim.attack.value = 0.004; lim.release.value = 0.18; master = ac.createGain(); master.gain.value = muted ? 0 : 0.67; master.connect(lim); lim.connect(ac.destination);
  duck = ac.createGain(); duck.gain.value = 1; bed = ac.createGain(); bed.gain.value = 0.55; bed.connect(duck); duck.connect(master);
  return true;
}
 
function fresh() { renew = false; renewed++; const old = ac; for (const q of LIVE) try { q.stop(); } catch (e) {   } LIVE.clear(); voice = null; cur = null; now = null; duckT = 0; try { old.close().catch(() => {}); } catch (e) {   } if (build()) { ac.resume().catch(() => {}); tune(want); }
}
let now = null, want = 'base', cur = null, turn = 0, next = null; const slot = (n) => (n === 'bonus' ? 'music3' : turn % 2 && buf.music2 ? 'music2' : 'music');

export const tune = safe(tune_); function tune_(n) { want = n; if (!ac || !loop || away) return; const f = slot(n); if (!buf[f]) return; const t = ac.currentTime, s = ac.createBufferSource(), g = ac.createGain(); s.buffer = buf[f]; s.loop = true; s.loopStart = loop[f].start; s.loopEnd = loop[f].end; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + (cur ? 0.9 : 0.4)); s.connect(g); g.connect(bed); s.start(0, loop[f].start); if (cur) { cur.g.gain.cancelScheduledValues(t); cur.g.gain.setTargetAtTime(0, t, 0.3); cur.s.stop(t + 1.8); } cur = { s, g }; now = n; clearTimeout(next); if (n === 'base') next = setTimeout(() => { if (want === 'base') { turn++; tune('base'); } }, (loop[f].end - loop[f].start) * 3000); }
function dip(to, secs) { if (!duck) return; const t = ac.currentTime; duckT = Math.max(duckT, t + secs); duck.gain.cancelScheduledValues(t); duck.gain.setTargetAtTime(to, t, 0.05); duck.gain.setTargetAtTime(1, duckT, 0.35); }
export const sfx = safe(sfx_); function sfx_(name, rate = 1, vol = 1) {
  let n = name; if (SETS[name]) { const s = SETS[name]; let k = Math.floor(Math.random() * s.length); if (s.length > 1 && k === last[name]) k = (k + 1) % s.length; last[name] = k; n = s[k]; }
  if (VOICE.test(n)) rate *= 0.97 + Math.random() * 0.06;   
  if (!ac || !buf[n] || away || ac.state !== 'running') return;
  const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = buf[n]; s.playbackRate.value = rate; g.gain.value = vol; s.connect(g); g.connect(master); LIVE.add(s); s.onended = () => LIVE.delete(s); s.start();
  if (VOICE.test(n)) { if (voice) voice.g.gain.setTargetAtTime(0, ac.currentTime, 0.03); voice = { s, g }; dip(0.45, buf[n].duration); } else if (BIG.test(n)) dip(n === 'rainbow' ? 0.5 : 0.12, buf[n].duration * 0.9);
}
export const hush = () => safe(hush_)(); const hush_ = () => { if (voice && ac) { voice.g.gain.setTargetAtTime(0, ac.currentTime, 0.05); voice = null; } };
export const toggleMute = () => { muted = !muted; try { if (!muted) wake(); } catch (e) {   } keep('irl_mute', muted ? '1' : '0'); try { if (master) master.gain.setTargetAtTime(muted ? 0 : 0.67, ac.currentTime, 0.02); } catch (e) {   } return muted; };
export const isMuted = () => muted;
export const soundState = () => ({ renewed, state: ac ? ac.state : 'none', t: ac ? ac.currentTime : 0 });
