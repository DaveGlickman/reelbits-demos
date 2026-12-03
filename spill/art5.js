// SPILL Stage 1: the painted art layer (sprites, the stall, the street, the bet bar). Loaded by main4.js.
// Every image is ChatGPT art from one conversation (art/ART_SOURCES.md), cut out by tools/cut.mjs. Nothing here draws art in code:
// it places, scales, flips and recolours painted sprites, and writes text in the one display font (Lilita One, OFL).
export const FRUIT_NAMES = ['peach', 'lemon', 'plum', 'orange', 'apple', 'pear', 'melon', 'gold'];
export const JUICE = ['#f0905c', '#f2d23c', '#8a3fb0', '#f08a1c', '#d8322a', '#a8c94a', '#e8434f', '#e8b828'];
export const GROUP = [3, 1, 2, 3, 0, 4, 4, 1]; // colour groups: peach/orange, lemon/gold, pear/melon share a hue family

const LIST = {
  street: 'art/raw/s1_street_v2.webp', festival: 'art/raw/s2_festival.webp', stallbg: 'art/raw/s1_stallbg.webp', rack: 'art/cut/rack/rack.webp',
  basket: 'art/cut/props/basket.webp', basket_gold: 'art/cut/props/basket_gold.webp', basket_front: 'art/cut/props/basket_front.webp', basket_gold_front: 'art/cut/props/basket_gold_front.webp', crate_front: 'art/cut/props/crate_front.webp', cart: 'art/cut/props/cart.webp', crate: 'art/cut/props/crate.webp',
  plaque_s: 'art/cut/props/plaque_s.webp', plaque_m: 'art/cut/props/plaque_m.webp', plaque_l: 'art/cut/props/plaque_l.webp', board: 'art/cut/props/board.webp',
  plank: 'art/cut/bar/plank.webp', panel_l: 'art/cut/bar/panel_l.webp', panel_m: 'art/cut/bar/panel_m.webp', panel_s: 'art/cut/bar/panel_s.webp',
  spin: 'art/cut/bar/spin.webp', spin_down: 'art/cut/bar/spin_down.webp', btn: 'art/cut/bar/btn_0.webp', toggle: 'art/cut/bar/toggle.webp',
};
for (let i = 0; i < 4; i++) { LIST['water_' + i] = `art/cut/props/water_${i}.webp`; LIST['juice_' + i] = `art/cut/props/juice_${i}.webp`; }
for (const n of ['sleep_0', 'sleep_1', 'wake', 'alert', 'crouch', 'swipe', 'leap', 'bite', 'run_0', 'run_1', 'run_2', 'run_3']) LIST['cat_' + n] = `art/cut/cat/${n}.webp`;
for (const n of ['push', 'launch', 'fly', 'land', 'bite2', 'wake_1', 'wake_2', 'wake_3']) LIST['cat_' + n] = `art/cut/catinb/${n}.webp`; // Stage 3: drawn in-betweens (QB 2-C point 2a)
for (const n of ['g_startle', 'g_rise', 'g_cheeks', 'c_fists', 'c_one', 'w_grin', 'c_both']) LIST['man_' + n] = `art/cut/womaninb/${n}.webp`; // Stage 3: drawn in-betweens (QB 2-C point 2b)
for (const n of ['idle_0', 'idle_1', 'watch', 'shock', 'wince', 'shrug', 'cheer_0', 'cheer_1', 'fidget_0', 'fidget_1']) LIST['man_' + n] = `art/cut/woman/${n}.webp`; // Stage 2: the new stallholder (QB fix 1)
for (const n of ['minus', 'plus', 'turbo', 'auto', 'stop', 'info', 'sound_on', 'sound_off', 'close', 'left', 'right', 'tick']) LIST['ic_' + n] = `art/cut/icons/${n}.webp`;
for (const n of ['notice_w', 'notice_t', 'card_quiet', 'card_busy', 'card_tip']) LIST[n] = `art/cut/menu/${n}.webp`;
for (const n of ['cloud_0', 'cloud_1', 'cloud_2', 'pigeon_stand', 'pigeon_peck', 'pigeon_look', 'pigeon_fly_0', 'pigeon_fly_1', 'pigeon_fly_2', 'pigeon_fly_3', 'fly_0', 'fly_1']) LIST['life_' + n] = `art/cut/life/${n}.webp`;
for (const f of FRUIT_NAMES) for (let i = 0; i < 3; i++) LIST[`${f}_${i}`] = `art/cut/fruit/${f}_${i}.webp`;
for (const f of FRUIT_NAMES) { LIST[`${f}_body`] = `art/cut/fruitparts/${f}_body.webp`; LIST[`${f}_leaf`] = `art/cut/fruitparts/${f}_leaf.webp`; } // Stage 3: separate leaf that lags (QB 2-C point 4)
LIST.wheel_handle = 'art/cut/fruitparts/wheel_handle.webp'; LIST.rope_coil = 'art/cut/fruitparts/rope_coil.webp';

export const A = {};
export async function loadArt() {
  await Promise.all(Object.entries(LIST).map(([k, src]) => new Promise((ok, bad) => { const im = new Image(); im.onload = () => { A[k] = im; (im.decode ? im.decode() : Promise.resolve()).then(ok, ok); }; im.onerror = () => bad(new Error('missing ' + src)); im.src = src; })));
  await document.fonts.load('40px "Lilita One"');
  // recoloured copies: a red BUSY sign from the green toggle, and the cream juice splat tinted per fruit
  A.toggle_red = greenToRed(A.toggle); A.btn_lit = recolour(A.btn, 'brightness(1.2) saturate(1.5) hue-rotate(-8deg)');
  for (let f = 0; f < 8; f++) for (let i = 0; i < 4; i++) A[`juice_${i}_${f}`] = tint(A['juice_' + i], JUICE[f]);
  for (let i = 0; i < 4; i++) A['dust_' + i] = tint(A['juice_' + i], '#e6d6b4'); // dust puffs: the splat recoloured to street dust
  // warm-up: draw every image once off screen so the first real use never stalls a frame
  const w = document.createElement('canvas'); w.width = 64; w.height = 64; const wx = w.getContext('2d'); for (const k in A) wx.drawImage(A[k], 0, 0, 64, 64);
  return A;
}
function greenToRed(im) { const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d'); x.drawImage(im, 0, 0); const d = x.getImageData(0, 0, c.width, c.height), a = d.data; for (let i = 0; i < a.length; i += 4) { const r = a[i], g = a[i + 1], b = a[i + 2]; if (g > r + 12 && g > b + 12) { a[i] = Math.min(255, g * 1.15); a[i + 1] = r * 0.55; a[i + 2] = b * 0.6; } } x.putImageData(d, 0, 0); return c; }
function recolour(im, filter) { const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d'); x.filter = filter; x.drawImage(im, 0, 0); return c; }
function tint(im, col) { const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d'); x.drawImage(im, 0, 0); x.globalCompositeOperation = 'multiply'; x.fillStyle = col; x.fillRect(0, 0, c.width, c.height); x.globalCompositeOperation = 'destination-in'; x.drawImage(im, 0, 0); return c; }

// the stall: where the rack image goes and where its 20 crate openings are (pixel centres measured on art/cut/rack/rack.webp)
const RACK_COLS = [217, 428, 640, 852, 1065], RACK_ROWS = [258, 418, 588, 768];
export function rackLayout(port) {
  const w = port ? 8.6 : 8.9, x = port ? 0.2 : 0.3, y = port ? 7.35 : 0.12, s = w / 1280;
  const cX = (i) => x + RACK_COLS[i] * s;
  const cY = (j) => { if (j <= 0) return y + (RACK_ROWS[0] + j * 165) * s; if (j >= 3) return y + (RACK_ROWS[3] + (j - 3) * 175) * s; const a = Math.floor(j), u = j - a; return y + (RACK_ROWS[a] + (RACK_ROWS[a + 1] - RACK_ROWS[a]) * u) * s; };
  return { x, y, w, h: 1010 * s, s, cX, cY, r: 152 * s * 0.5, bottom: y + 1010 * s };
}
