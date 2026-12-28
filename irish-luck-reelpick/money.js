
export const qs = new URLSearchParams(location.search);
export const API = 1e6;
const HOST = (qs.get('rgs_url') || '').trim().replace(/^https?:\/\//i, '').replace(/\/+$/, ''), SID = qs.get('sessionID') || '';
export const RGS_ON = !!HOST;
export const DEMO = false;   
export const own = new URLSearchParams(RGS_ON ? '' : location.search);   
export const kept = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } }, keep = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {   } };
export const REPLAY = RGS_ON && qs.get('replay') === 'true';
const url = (p) => `${/^(localhost|127\.0\.0\.1|192\.168\.|10\.)/.test(HOST) ? 'http' : 'https'}://${HOST}${p}`;
export const LIMIT = 12000;   
export const NO_SESSION = RGS_ON && !REPLAY && !SID;
export async function post(path, body = {}) { const C = new AbortController(), T = setTimeout(() => C.abort(), LIMIT); try { return await ask(path, body, C.signal); } finally { clearTimeout(T); } }
async function ask(path, body, signal) {
  let res; try { res = await fetch(url(path), { signal, method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ sessionID: SID, ...body }) }); } catch (e) { throw { code: 'NETWORK' }; }
  let d = null; try { d = await res.json(); } catch (e) {   }
  if (!res.ok) throw { code: (d && d.error) || 'HTTP_' + res.status };
  return d;
}
export async function replayRound() {
  const g = (k, d = '') => encodeURIComponent(qs.get(k) || d);
  const C = new AbortController(), T = setTimeout(() => C.abort(), LIMIT); let j = null;
  try { const r = await fetch(url(`/bet/replay/${g('game')}/${g('version')}/${g('mode', 'BASE')}/${g('event')}`), { signal: C.signal }); j = r.ok ? await r.json() : null; } finally { clearTimeout(T); }
  if (!j || !Array.isArray(j.state)) throw { code: 'NO_REPLAY' };
  return j;
}
const SOC = [[/NOTHING IS BET YET/g, 'NOTHING IS PLAYED YET'], [/NOTHING WAS BET/g, 'NOTHING WAS PLAYED'], [/TOTAL BET COST/g, 'TOTAL PLAY WORTH'], [/COST MULTIPLIER/g, 'FEATURE MULTIPLIER'], [/BET REPLAY/g, 'REPLAY'], [/BASE BET/g, 'BASE PLAY'], [/PAYOUT MULTIPLIER/g, 'FINAL MULTIPLIER'], [/NO BETS WILL BE PLACED/g, 'NOTHING IS PLAYED FROM YOUR BALANCE'],
  [/COST IS IN TIMES YOUR BET/g, 'THE PRICE IS IN TIMES YOUR PLAY'], [/\bTHIS COSTS\b/g, 'THIS PLAYS FOR'], [/BUYING THE BONUS/g, 'GETTING THE BONUS'], [/BONUS BUY/g, 'BONUS FEATURE'], [/NOTHING IS BOUGHT BEFORE YOU SAY YES TO THE PRICE/g, 'NOTHING STARTS BEFORE YOU SAY YES'], [/\bPAYOUT\b/g, 'WIN'],
  [/\bCOSTS\b/g, 'PLAYS FOR'], [/\bCOST\b/g, 'PLAY'], [/\bBETS\b/g, 'PLAYS'], [/\bBET\b/g, 'PLAY'], [/\bPAYS\b/g, 'WINS'], [/\bPAY\b/g, 'WIN'], [/\bPAID\b/g, 'WON'],
  [/\bBUYS\b/g, 'GETS'], [/\bBUY\b/g, 'GET'], [/\bBOUGHT\b/g, 'INSTANTLY TRIGGERED'], [/\bPURCHASE\b/g, 'PLAY'], [/\bMONEY\b/g, 'COINS'], [/\bCASH\b/g, 'COINS'], [/\bCREDITS?\b/g, 'COINS'], [/\bSTAKE\b/g, 'PLAY'], [/\bWAGER\b/g, 'PLAY'], [/\bGAMBL(E|ING)\b/g, 'PLAY']];
export let social = qs.get('social') === 'true';
export const setSocial = (v) => { social = social || !!v; };
export const say = (s) => { if (social) { s = s.toUpperCase(); for (const [re, to] of SOC) s = s.replace(re, to); } return s; };   
const CURS = { USD: ['$', '', 2], CAD: ['CA$', '', 2], AUD: ['A$', '', 2], EUR: ['€', '', 2], GBP: ['£', '', 2], MXN: ['MX$', '', 2], JPY: ['¥', '', 0], BRL: ['R$', '', 2], KRW: ['₩', '', 0], TRY: ['₺', '', 2], INR: ['₹', '', 2], PHP: ['₱', '', 2],
  XSC: ['', ' SC', 2], XGC: ['', ' GC', 2], XEC: ['', ' SC', 2], BTC: ['', ' BTC', 6], ETH: ['', ' ETH', 6], LTC: ['', ' LTC', 6] };
let CI = CURS.USD;
const FMTS = new Map(), SAID = new Map(), fmtOf = (lo, hi) => { const k = lo * 100 + hi; let f = FMTS.get(k); if (!f) FMTS.set(k, f = new Intl.NumberFormat('en-US', { minimumFractionDigits: lo, maximumFractionDigits: hi })); return f; };
let SHORT = null; export const short = (v) => (SHORT || (SHORT = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 }))).format(v), plain = (v) => fmtOf(0, 3).format(v);
export const setCurrency = (c) => { SAID.clear(); c = (c || 'USD').toUpperCase(); CI = CURS[c] || ['', ' ' + c, 2]; };
setCurrency(qs.get('currency'));
export const money = (v) => {   
  v = v + 0; const was = SAID.get(v); if (was !== undefined) return was; const [sym, suf, base] = CI; let dp = base; while (dp < 8 && Math.abs(Math.round(v * 10 ** dp) / 10 ** dp - v) > 1e-9 * Math.max(1, Math.abs(v))) dp++;
  const s = sym + fmtOf(base, dp).format(v) + suf; if (SAID.size >= 500) SAID.clear(); SAID.set(v, s); return s;
};
