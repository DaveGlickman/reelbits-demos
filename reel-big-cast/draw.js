// turns the ink drawing code into cached bitmaps at the size the screen needs
let FONTCSS = '';
export async function loadFont() {
  const buf = await (await fetch('./fonts/LureInk.ttf')).arrayBuffer();
  const face = new FontFace('LureInk', buf.slice(0)); await face.load(); document.fonts.add(face);
  let s = ''; const b = new Uint8Array(buf); for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192));
  FONTCSS = `<style>@font-face{font-family:LureInk;src:url(data:font/ttf;base64,${btoa(s)})}</style>`;
}
const cache = new Map();
export function clearSprites() { cache.clear(); }
// box = [x, y, w, h] in the drawing's own units (with room for pieces that leave the frame); px = bitmap pixels per unit
export function sprite(key, make, box, px, text = false) {
  let s = cache.get(key);
  if (s) return s;
  s = { c: null, box, ready: null }; cache.set(key, s);
  const [x, y, w, h] = box, W = Math.max(1, Math.ceil(w * px)), H = Math.max(1, Math.ceil(h * px));
  let svg = make().replace(/<svg([^>]*?)viewBox="[^"]*"([^>]*?)>/, `<svg$1viewBox="${x} ${y} ${w} ${h}"$2>`);
  svg = svg.replace(/<svg([^>]*?) width="[^"]*" height="[^"]*"/, `<svg$1 width="${W}" height="${H}"`);
  if (!/<svg[^>]*xmlns=/.test(svg)) svg = svg.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
  if (text) svg = svg.replace(/(<svg[^>]*>)/, `$1${FONTCSS}`);
  const img = new Image();
  s.ready = new Promise((res) => { img.onload = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; c.getContext('2d').drawImage(img, 0, 0, W, H); s.c = c; res(s); }; img.onerror = () => { console.error('art failed', key); res(s); }; });
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  return s;
}
// draw a sprite so that drawing unit (0,0) sits at x,y with `u` screen units per drawing unit
export const put = (ctx, s, x, y, u) => { if (!s || !s.c) return; if (s.src) ctx.drawImage(s.c, ...s.src, x + s.box[0] * u, y + s.box[1] * u, s.box[2] * u, s.box[3] * u); else ctx.drawImage(s.c, x + s.box[0] * u, y + s.box[1] * u, s.box[2] * u, s.box[3] * u); };
export const image = (src) => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
// ---------- painted art ----------
export const PAINTED = {};
const POSED = ['spoon', 'popper', 'fly', 'jig', 'spinner', 'crank', 'bait'];
const LIST = ['tray', 'head', 'window', 'btn', 'btndown', 'square', 'round', 'card', 'plank', 'perch', 'trout', 'bass', 'pike', 'catfish', 'bobber', 'bobber_lake', 'logo', 'sign', 'i_info', 'i_modes', 'i_turbo', 'i_auto', 'net', 'bead', 'bead_off', 'under'].map((k) => [k, 'webp']);
function greyed(i) { const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const x = c.getContext('2d'); x.drawImage(i, 0, 0); const d = x.getImageData(0, 0, c.width, c.height), a = d.data;
  for (let p = 0; p < a.length; p += 4) { const l = (a[p] * 0.3 + a[p + 1] * 0.59 + a[p + 2] * 0.11) * 0.72; a[p] = l + 8; a[p + 1] = l + 6; a[p + 2] = l + 4; } x.putImageData(d, 0, 0); return c; }
export async function loadPainted() {
  await Promise.all(LIST.map(async ([k, e]) => { PAINTED[k] = await image(`./art/painted/${k}.${e}`); }));
  for (const k of ['btn', 'square', 'round']) PAINTED[k + 'Off'] = greyed(PAINTED[k]);
  PAINTED.meta = await (await fetch('./art/painted/anim.json')).json();
  PAINTED.anim = {};
  await Promise.all(POSED.map(async (k) => { PAINTED.anim[k] = await image(`./art/painted/anim_${k}.webp`); }));
}
// the landed fish flopping in the net: one atlas of drawn frames per fish, fetched after the first screen is up (art/tools/fish_flop.py)
let flopAsked;
export function loadFlops() {
  return (flopAsked ||= (async () => {
    const m = await (await fetch('./art/painted/flop.json')).json(); PAINTED.flopMeta = m; PAINTED.flop = {};
    await Promise.all(['perch', 'trout', 'bass', 'pike', 'catfish'].map(async (f) => { PAINTED.flop[f] = await image(`./art/painted/flop_${f}.webp`); }));
  })());
}
export const FISHKEY = { perch: 'perch', trout: 'trout', bass: 'bass', pike: 'pike', whiskers: 'catfish' };
// stretchable painted panel: the corners keep their shape, edges and middle stretch. s = source corner px, d = drawn corner size
export function nine(ctx, key, x, y, w, h, s, d) {
  const i = PAINTED[key]; if (!i) return; const W = i.width, H = i.height; d = Math.min(d, w / 2, h / 2);
  const sx = [0, s, W - s], sw = [s, W - 2 * s, s], sy = [0, s, H - s], sh = [s, H - 2 * s, s], dx = [x, x + d, x + w - d], dw = [d, w - 2 * d, d], dy = [y, y + d, y + h - d], dh = [d, h - 2 * d, d];
  for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) if (dw[a] > 0 && dh[b] > 0) ctx.drawImage(i, sx[a], sy[b], sw[a], sh[b], dx[a], dy[b], dw[a] + 0.6, dh[b] + 0.6);
}
// an image fitted inside a box, centred
export function fitImg(ctx, key, cx, cy, w, h) {
  const a = PAINTED.anim && PAINTED.anim[key];
  if (a) { const m = PAINTED.meta[key], k = Math.min(w / m.rw, h / m.rh), mx = key === 'bait' ? m.ax : m.cw / 2, my = key === 'bait' ? m.ay - m.rh / 2 : m.ch / 2; ctx.drawImage(a, 0, 0, m.cw, m.ch, cx - mx * k, cy - my * k, m.cw * k, m.ch * k); return; }
  const i = PAINTED[key]; if (!i) return; const k = Math.min(w / i.width, h / i.height); ctx.drawImage(i, cx - i.width * k / 2, cy - i.height * k / 2, i.width * k, i.height * k); }
// a painted fish that swims: drawn in thin upright slices with a wave that grows toward the tail (the head, on the left, stays steady)
export function swimFish(ctx, id, cx, cy, w, t, amp = 1, rot = 0) {
  const i = PAINTED[FISHKEY[id] || id]; if (!i) return; const h = w * i.height / i.width, N = 28;
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot);
  for (let n = 0; n < N; n++) { const u = n / (N - 1), dy = Math.sin(t * 9 - u * 4.2) * h * 0.11 * amp * u * u; ctx.drawImage(i, i.width * n / N, 0, i.width / N, i.height, -w / 2 + w * n / N, -h / 2 + dy, w / N + 0.8, h); }
  ctx.restore();
}
// one drawn pose of a lure, placed in the drawing's 108-unit cell
// The painted lures are not all centred or the same width in their frames, and some ran over their square.
// Per lure: the centre of the resting art (in drawing units) and the shrink that keeps it inside, with air around it.
const FIT = { spoon: [48, 51, 0.85], popper: [56, 37.5, 0.85], fly: [52, 51.5, 0.85], jig: [51, 45.5, 0.85], spinner: [44, 48.5, 0.85], crank: [46, 48, 0.85], bait: [50.5, 48, 0.98] };
export function pose(key, f) {
  const m = PAINTED.meta[key], k = key === 'bait' ? 0.5 : 122 / 256, x = key === 'bait' ? 50 - m.ax * k : 50 - m.cw * k / 2, y = key === 'bait' ? 96 - m.ay * k : 48 - m.ch * k / 2;
  const [cx, cy, z] = FIT[key];
  return { c: PAINTED.anim[key], src: [(f % 4) * m.cw, Math.floor(f / 4) * m.ch, m.cw, m.ch], box: [50 + (x - cx) * z, 48 + (y - cy) * z, m.cw * k * z, m.ch * k * z] };
}
