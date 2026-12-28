
const zz = (ms) => new Promise((r) => setTimeout(r, ms)), QUIET = 90000;
export const NONE = document.createElement('canvas'); NONE.width = NONE.height = 1;
let news = performance.now();   
const ask = (u) => new Promise((r) => { const i = new Image(); i.onload = () => { news = performance.now(); r(i); }; i.onerror = () => r(null); i.src = u; });
export const fetchPic = (u, late) => new Promise((done) => {
  let over = false; const end = (i) => { if (!over) { over = true; done(i); } else if (i && late) late(i); };
  (async () => { for (let k = 0; k < 14; k++) { const i = await ask(k ? u + '?again=' + k : u); if (i) { end(i); return; } if (k === 5) end(null); await zz(k < 2 ? 500 + 1000 * k : k < 6 ? 2000 : 9000); } })();   
  (async () => { while (!over) { await zz(1000); if (performance.now() - news > QUIET) end(null); } })();   
});
export const decode = async (i) => { try { return i && i.width && window.createImageBitmap ? await createImageBitmap(i) : i; } catch (e) { return i; } };

 
export const unpacked = (i) => { if (!i || !i.width || i.width < 50) return i; const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; c.getContext('2d').drawImage(i, 0, 0); return c; };
