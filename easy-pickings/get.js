

import { LINE } from './money.js';
const OPEN = new Set(), QUIET = 15; let heard = 0, tick = 0, was = 0, still = 0;
const watch = (o) => { o.q = 0; o.h = heard; OPEN.add(o); tick ||= setInterval(() => { still = heard === was ? still + 1 : 0; was = heard; for (const x of OPEN) { if (x.got || (!x.on && x.h !== heard)) x.q = 0; else x.q++; x.got = false; x.h = heard; if (x.q >= QUIET || (still > 2 * QUIET + 2 && document.getElementById('load'))) { x.line = still >= QUIET - 1 && still <= 2 * QUIET; OPEN.delete(x); x.stop(); } } if (!OPEN.size) { clearInterval(tick); tick = 0; } }, 1000); return () => OPEN.delete(o); };
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
 
const WAIT = []; let busy = 0; const pump = () => { while (WAIT.length && (document.getElementById('load') ? busy < 24 : busy < 4 && !LINE.n)) { busy++; WAIT.shift()(); } }; LINE.free = pump;
const turn = () => new Promise((r) => { WAIT.push(r); pump(); }), left = () => { busy--; pump(); };
 
export async function bytes(url) { await turn(); try { return await fetched(url); } finally { left(); } }
async function fetched(url, more = true) {
  for (let k = more ? 0 : 3; k < (more ? 3 : 4); k++) { if (k && more) await pause(500 * k); const ac = new AbortController(), o = { stop: () => { o.gaveUp = true; ac.abort(); o.end && o.end(); } }, done = watch(o), given = new Promise((r) => { o.end = () => r(null); });
    const b = await Promise.race([given, (async () => { const r = await fetch(url + (k ? '?again=' + k : ''), { signal: ac.signal, priority: 'low' }); if (!r.ok) throw new Error(String(r.status)); heard++; if (!r.body) return r.blob(); const rd = r.body.getReader(), L = []; for (;;) { const { done: end, value } = await rd.read(); if (end) break; L.push(value); o.on = o.got = true; heard++; } return new Blob(L, { type: r.headers.get('Content-Type') || '' }); })().catch(() => null)]); done(); if (b) return b; if (o.gaveUp) return more && o.line ? fetched(url, false) : null; }
  return null; }
const show = (src, was = {}) => new Promise((ok) => { const i = new Image(), o = { stop: () => { was.gaveUp = true; was.line = o.line; ok(null); } }, done = watch(o); i.onload = () => { done(); heard++; ok(i); }; i.onerror = () => { done(); ok(null); }; i.src = src; });
 
const PAGE = /\/(logo_easy|dial|bg_wide|bg_port)\.webp$/; let plain = false;
 
export async function picture(url) {
  if (plain || PAGE.test(url)) { for (let k = 0, more = true; k < 3; k++) { if (k && more) await pause(500 * k); const w = {}, i = await show(url + (k ? '?again=' + k : ''), w); if (i) return i; if (w.gaveUp) { if (!more || !w.line) return null; more = false; } } return null; }
  const b = await bytes(url); if (!b) return null; const u = URL.createObjectURL(b), i = await show(u); URL.revokeObjectURL(u); if (i) return i;
  const j = await show(url); if (j) plain = true; return j; }    
