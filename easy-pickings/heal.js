

const KEY = 'ep_heal', now = () => Date.now(), read = () => { try { return JSON.parse(sessionStorage.getItem(KEY)) || {}; } catch (e) { return {}; } };
let going = false, eye, eyeX, cv, state = () => ({}), halt = () => '', list = [], at = 0;
export const HEAL = { seen: null, tries: 0, get list() { return list.length; } };
const full = (c) => { eyeX.clearRect(0, 0, 1, 1); eyeX.drawImage(c, 0, 0, c.width, c.height, 0, 0, 1, 1); return eyeX.getImageData(0, 0, 1, 1).data[3]; };
export function again(why) { if (going) return; HEAL.seen = why; const m = read(), t = (m.t || []).filter((q) => now() - q < 120000); HEAL.tries = t.length; if (t.length >= 3) { HEAL.seen = 'gave up: ' + why; going = true; return tell(); } going = true; let kept = false; try { sessionStorage.setItem(KEY, JSON.stringify({ t: [...t, now()], s: { ...state(), at: now() } })); kept = true; } catch (e) { } if (!kept) { if (/[?&]heal=1/.test(location.search)) { going = false; return; } }
  if (cv) cv.style.visibility = 'hidden'; if (kept) location.reload(); else { const u = new URL(location.href); u.searchParams.set('heal', '1'); location.replace(u.href); } }
 
function tell() { const line = halt(), d = document.createElement('div'); d.id = 'lost'; d.setAttribute('role', 'alertdialog'); d.innerHTML = '<div><b>PICTURES LOST</b><p>THE GAME NEEDS A FRESH START</p>' + (line ? '<p>' + line + '</p>' : '') + '<button>START AGAIN</button></div>'; if (cv) cv.style.visibility = 'hidden'; document.body.appendChild(d); const b = d.querySelector('button'); b.onclick = () => { try { sessionStorage.setItem(KEY, JSON.stringify({ t: [], s: { ...state(), at: now() } })); } catch (e) { } location.reload(); }; b.focus(); }
 
export function back() { const m = read(); if (!m.s) return null; const s = now() - (m.s.at || 0) < 60000 ? m.s : null;     try { sessionStorage.setItem(KEY, JSON.stringify({ t: m.t })); } catch (e) { } return s; }
 
export function watch(canvas, pictures, get, stop) { cv = canvas; state = get; halt = stop; eye = document.createElement('canvas'); eye.width = eye.height = 1; eyeX = eye.getContext('2d', { willReadFrequently: true }); const own = document.createElement('canvas'); own.width = own.height = 260; const x = own.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 260, 260); list = [own, ...pictures.filter((c) => c && c.getContext && c.width)].filter((c) => full(c) > 8);
  canvas.addEventListener('contextlost', () => { HEAL.seen = 'lost'; setTimeout(() => again('the canvas was lost'), 1500); }); canvas.addEventListener('contextrestored', () => again('the canvas came back empty')); document.addEventListener('visibilitychange', () => { if (!document.hidden) setTimeout(() => look(true), 60); }); }
export function look(all) { if (going || !eyeX || document.hidden) return; try { for (const c of all ? list : [list[0], list[at = (at + 1) % list.length]]) if (c && c.width && full(c) < 4) return again('a stored picture is empty'); } catch (e) { } }
