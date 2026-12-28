

const kept=k=>{try{return localStorage.getItem(k)}catch(e){return null}},keep=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};
export const SFX = { ctx: null, buf: {}, on: kept('rb_sound') !== '0', names: ['stomp1','stomp2','stomp3','crash1','crash2','crash3','snort','bellow','land1','land2','gold','win1','win2','miss','skid','flop','whoosh','plunge','shake','plop','chirp','click','plains','music'], music: kept('rb_music') !== '0' };



const AC_ = window.AudioContext || window.webkitAudioContext, LIVE = new Set(); let left = false; const away = () => left || document.hidden;
function sfxOpen() { try { const c = SFX.ctx = new AC_(); SFX.master = c.createGain(); SFX.master.gain.value = 0.67; SFX.master.connect(c.destination); } catch (e) { SFX.ctx = SFX.master = null; return; }
  if (SFX.asked) return; SFX.asked = true; const get = (n, tries) => fetch('./sfx/' + n + '.mp3').then((r) => r.arrayBuffer()).then((b) => SFX.ctx.decodeAudioData(b)).then((d) => { SFX.buf[n] = d; beds(); }).catch(() => { if (tries) setTimeout(() => get(n, tries - 1), 1500); });   
  SFX.get = get; for (const n of SFX.names) if (!SFX.wait.has(n)) get(n, 2); }

SFX.wait = new Set(['plains', 'music']); export const soundLate = (n) => { SFX.wait.delete(n); if (SFX.asked) SFX.get(n, 2); };
function beds(at = {}) { sfxLoop('plains', 0.5, at.plains); if (SFX.music) sfxLoop('music', 0.34, at.music); }
function sfxShut() { const o = SFX.ctx, at = {}; for (const n of ['plains', 'music']) { if (SFX['l_' + n]) at[n] = Math.max(0, o.currentTime - SFX['t_' + n]); SFX['l_' + n] = SFX['lg_' + n] = null; } for (const q of LIVE) try { q.stop(); } catch (e) {  } LIVE.clear(); SFX.ctx = SFX.master = null; try { o.close().catch(() => {}); } catch (e) {  } return at; }
function soundTouch(done, finger) { if (!SFX.on || !AC_ || document.hidden) return; left = false; if (finger && !done) return; let at;
  if (done && SFX.ctx && (SFX.bad > 1 || (finger && SFX.wasAway))) { at = sfxShut(); SFX.bad = 0; } if (done) SFX.wasAway = false;
  if (!SFX.ctx) sfxOpen(); const c = SFX.ctx; if (!c) return; if (done && SFX.bad === 1 && c.state === 'running') { c.suspend().then(() => c.resume()).catch(() => {}); c.resume().catch(() => {}); } else if (c.state !== 'running') c.resume().catch(() => {}); beds(at);
  if (done && !SFX.look) { const t0 = c.currentTime; SFX.look = setTimeout(() => { SFX.look = 0; if (c !== SFX.ctx || away() || !SFX.on) return; SFX.bad = c.state === 'running' && c.currentTime > t0 ? 0 : (SFX.bad || 0) + 1; }, 400); } }

function sfxAwake() { const c = SFX.ctx; if (away()) { SFX.wasAway = true; if (c && c.state === 'running') c.suspend().catch(() => {}); } else if (c && SFX.on && c.state !== 'running') c.resume().catch(() => {}); }
document.addEventListener('visibilitychange', sfxAwake); addEventListener('pagehide', () => { left = true; sfxAwake(); }); addEventListener('pageshow', () => { left = false; sfxAwake(); });
for (const k of ['pointerdown', 'pointerup', 'touchend']) addEventListener(k, (e) => { const finger = k === 'touchend' || e.pointerType === 'touch'; soundTouch(finger ? k === 'touchend' : k !== 'pointerdown', finger); }, { capture: true, passive: true });
function sfxLoop(name, vol, from = 0) {   
  if (!SFX.on || SFX['l_' + name]) return; const b = SFX.buf[name]; if (!SFX.ctx || !b) return;
  const src = SFX.ctx.createBufferSource(), g = SFX.ctx.createGain(); src.buffer = b; src.loop = true; g.gain.value = vol; src.connect(g).connect(SFX.master); from %= b.duration; src.start(0, from); SFX['t_' + name] = SFX.ctx.currentTime - from; SFX['l_' + name] = src; SFX['lg_' + name] = g;
}
export function sfx(name, vol = 1, rate = 1) {
  if (!SFX.on || away()) return;
  const b = SFX.buf[name]; if (!SFX.ctx || !SFX.master || !b || SFX.ctx.state !== 'running') return;   
  const src = SFX.ctx.createBufferSource(), g = SFX.ctx.createGain(); src.buffer = b; src.playbackRate.value = rate; g.gain.value = vol; src.connect(g).connect(SFX.master); LIVE.add(src); src.onended = () => LIVE.delete(src); src.start(); return { src, g };
}
export function setSound(on){SFX.on=on;keep('rb_sound',on?'1':'0');if(on){if(SFX.ctx)SFX.ctx.resume().catch(()=>{})}else if(SFX.ctx)SFX.ctx.suspend().catch(()=>{})}
export function setMusic(on){SFX.music=on;keep('rb_music',on?'1':'0');if(SFX.lg_music)SFX.lg_music.gain.setTargetAtTime(on?0.34:0,SFX.ctx.currentTime,.1);else if(on)sfxLoop('music',0.34)}
