

const KEY = 'l7_heal', now = () => Date.now(), read = () => { try { return JSON.parse(sessionStorage.getItem(KEY)) || {}; } catch (e) { return {}; } };
let going = false, eye = null, own = null, cv = null, state = () => ({}); export const HEAL = { seen: null, tries: 0 };
const full = (c) => { eye.clearRect(0, 0, 1, 1); eye.drawImage(c, 0, 0, c.width, c.height, 0, 0, 1, 1); return eye.getImageData(0, 0, 1, 1).data[3]; };
export function again(why) {
  if (going) return; HEAL.seen = why; const m = read(), t = (m.t || []).filter((q) => now() - q < 120000); HEAL.tries = t.length; if (t.length >= 3) { HEAL.seen = 'gave up: ' + why; giveUp(); return; } going = true;
  let kept = false; try { sessionStorage.setItem(KEY, JSON.stringify({ t: [...t, now()], s: { ...state(), at: now() } })); kept = true; } catch (e) {   } if (!kept && /[?&]heal=1/.test(location.search)) { going = false; HEAL.seen = 'gave up: ' + why; giveUp(); return; }
  if (cv) cv.style.visibility = 'hidden'; if (kept) location.reload(); else { const u = new URL(location.href); u.searchParams.set('heal', '1'); location.replace(u.href); }
}

let stop = () => {}, up = null; const giveUp = () => plainNotice('THE PICTURE WAS LOST', 'YOUR BALANCE AND ANY OPEN ROUND ARE SAFE.', 'RELOAD TO GO ON.'); export function plainNotice(l1, l2, l3) {
  try { stop(); } catch (e) {   } if (up) return; up = document.createElement('div'); up.id = 'lost'; up.style.cssText = 'position:fixed;inset:0;z-index:99;display:flex;align-items:center;justify-content:center;background:#2b0a24;font-family:Lilita,sans-serif;text-align:center;touch-action:none';
  const b = document.createElement('div'); b.style.cssText = 'width:min(86vw,520px);padding:min(5vh,28px) min(5vw,28px);border:4px solid #e8b13a;border-radius:20px;background:#7c1020;color:#fff'; const line = (t, px, c) => { const e = document.createElement('div'); e.textContent = t; e.style.cssText = `font-size:${px};color:${c};margin:0 0 min(3vh,14px);line-height:1.2`; b.append(e); };
  line(l1, 'clamp(18px,6.5vmin,34px)', '#ffd25a'); line(l2, 'clamp(13px,4.2vmin,21px)', '#fff'); line(l3, 'clamp(13px,4.2vmin,21px)', '#fff');
  const k = document.createElement('button'); k.textContent = 'RELOAD'; k.style.cssText = 'font:inherit;font-size:clamp(17px,5.6vmin,28px);min-height:48px;min-width:160px;padding:8px 30px;border:3px solid #ffd25a;border-radius:40px;background:#d3202c;color:#fff;cursor:pointer'; k.onclick = () => { try { sessionStorage.setItem(KEY, JSON.stringify({ t: [], s: { ...state(), at: now() } })); } catch (e) {   } location.reload(); }; b.append(k); up.append(b); document.body.append(up); k.focus();
}
for (const n of ['keydown', 'keyup']) addEventListener(n, (e) => { if (up && e.code !== 'Enter' && e.code !== 'Tab' && !(e.code === 'Space' && e.target.tagName === 'BUTTON')) { e.stopImmediatePropagation(); e.preventDefault(); } else if (up) e.stopImmediatePropagation(); }, true);

export function back() { const m = read(); if (!m.s) return null; const fresh = now() - (m.s.at || 0) < 30000; try { sessionStorage.setItem(KEY, JSON.stringify({ t: m.t })); } catch (e) {   } return fresh ? m.s : null; }
export function guard(canvas, get, halt) {
  cv = canvas; state = get; stop = halt; const e = document.createElement('canvas'); e.width = e.height = 1; eye = e.getContext('2d', { willReadFrequently: true }); own = document.createElement('canvas'); own.width = own.height = 260; const x = own.getContext('2d'); if (!eye || !x) { own = null; return; } x.fillStyle = '#fff'; x.fillRect(0, 0, 260, 260); if (full(own) < 8) own = null;
  canvas.addEventListener('contextlost', () => { HEAL.seen = 'lost'; setTimeout(() => again('the canvas was lost'), 1500); }); canvas.addEventListener('contextrestored', () => again('the canvas came back empty')); document.addEventListener('visibilitychange', () => { if (!document.hidden) setTimeout(check, 60); });
}
export function check() { if (going || !own || document.hidden) return; try { if (full(own) < 4) again('a stored picture is empty'); } catch (e) {   } }
