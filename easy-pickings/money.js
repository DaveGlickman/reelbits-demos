
export const qs = new URLSearchParams(location.search);
export const API = 1e6;
const HOST = (qs.get('rgs_url') || '').trim().replace(/^https?:\/\//i, '').replace(/\/+$/, ''), SID = qs.get('sessionID') || '';
export const RGS_ON = true;
export const REPLAY = RGS_ON && qs.get('replay') === 'true';
const url = (p) => `${/^(localhost|127\.0\.0\.1|192\.168\.|10\.)/.test(HOST) ? 'http' : 'https'}://${HOST}${p}`;
export const LINE = { n: 0, free: () => {} };    
export async function post(path, body = {}, patience = 12000) {
  if (REPLAY) throw { code: 'REPLAY' };    
  if (!SID) throw { code: 'NO_SESSION' };
  
  const ac = new AbortController(), t = setTimeout(() => ac.abort(), patience); let res, d = null, whole = false; LINE.n++;
  try { res = await fetch(url(path), { method: 'POST', priority: 'high', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ sessionID: SID, ...body }), signal: ac.signal }); try { d = await res.json(); whole = true; } catch (e) {   } } catch (e) { throw { code: 'NETWORK' }; } finally { clearTimeout(t); LINE.n--; LINE.free(); }
  if (!res.ok) throw { code: (d && d.error) || 'HTTP_' + res.status, status: res.status };
  if (!whole || !d) throw { code: 'NETWORK' };
  return d;
}
 
export const LOGIN = RGS_ON && !REPLAY ? { t: performance.now(), p: post('/wallet/authenticate', {}, 20000).then((A) => ({ A }), (e) => ({ e })) } : null;
export async function replayRound() {
  const g = (k, d = '') => encodeURIComponent(qs.get(k) || d);
  const ac = new AbortController(), t = setTimeout(() => ac.abort(), 12000); let r, j = null;    
  try { r = await fetch(url(`/bet/replay/${g('game')}/${g('version')}/${g('mode', 'BASE')}/${g('event')}`), { signal: ac.signal }); j = r.ok ? await r.json() : null; } catch (e) { throw { code: 'NETWORK' }; } finally { clearTimeout(t); }
  if (!j || !Array.isArray(j.state)) throw { code: 'NO_REPLAY' };
  return j;
}
const SOC = [[/\bDEPOSIT BOX/g, 'STRONG BOX'], [/\bDEPOSIT\b/g, 'STRONG BOX'], [/\bPAYING\b/g, 'WINNING'], [/\bPAYS BACK\b/g, 'RETURNS'], [/NO BETS WILL BE PLACED/g, 'NOTHING IS PLAYED FROM YOUR BALANCE'], [/TOTAL BET COST/g, 'TOTAL PLAY WORTH'], [/COST MULTIPLIER/g, 'FEATURE MULTIPLIER'], [/BET REPLAY/g, 'REPLAY'], [/BASE BET/g, 'BASE PLAY'], [/PAYOUT MULTIPLIER/g, 'FINAL MULTIPLIER'], [/\bPAYOUT\b/g, 'WIN'],
  [/\bCOSTS\b/g, 'PLAYS FOR'], [/\bCOST\b/g, 'PLAY'], [/\bBETS\b/g, 'PLAYS'], [/\bBET\b/g, 'PLAY'], [/\bPAYS\b/g, 'WINS'], [/\bPAY\b/g, 'WIN'], [/\bPAID\b/g, 'WON'],
  [/\bBUYS\b/g, 'PLAYS'], [/\bBUY BONUS\b/g, 'GET BONUS'], [/\bBUY\b/g, 'PLAY'], [/\bBOUGHT\b/g, 'INSTANTLY TRIGGERED'], [/\bPURCHASE\b/g, 'PLAY'], [/\bMONEY\b/g, 'COINS'], [/\bCASH\b/g, 'COINS'], [/\bCREDITS?\b/g, 'COINS'], [/\bSTAKE\b/g, 'PLAY AMOUNT'], [/\bWAGER\b/g, 'PLAY'], [/\bGAMBL(E|ING)\b/g, 'PLAY']];
export let social = qs.get('social') === 'true';
export const setSocial = (v) => { social = social || !!v; };
const SAID = new Map(), word = (s) => { let q = s.toUpperCase(); for (const [re, to] of SOC) q = q.replace(re, to); if (SAID.size > 600) SAID.clear(); SAID.set(s, q); return q; };
export const say = (s) => (social ? SAID.get(s) ?? word(s) : s);   
const CURS = { USD: ['$', '', 2], CAD: ['CA$', '', 2], AUD: ['A$', '', 2], EUR: ['€', '', 2], GBP: ['', ' GBP', 2], MXN: ['MX$', '', 2], JPY: ['¥', '', 0], BRL: ['R$', '', 2], KRW: ['', ' KRW', 0], TRY: ['', ' TRY', 2], INR: ['', ' INR', 2], PHP: ['', ' PHP', 2],
  XSC: ['', ' SC', 2], XGC: ['', ' GC', 2], XEC: ['', ' SC', 2], IDR: ['', ' IDR', 0], VND: ['', ' VND', 0], CLP: ['', ' CLP', 0], BTC: ['', ' BTC', 6], ETH: ['', ' ETH', 6], LTC: ['', ' LTC', 6] };
let CI = CURS.USD, CODE = 'USD';
 
const NF = new Map(), SUMS = new Map(), nf = (lo, hi) => { const k = lo * 10 + hi; let f = NF.get(k); if (!f) NF.set(k, f = new Intl.NumberFormat('en-US', { minimumFractionDigits: lo, maximumFractionDigits: hi })); return f; };
export const whole = (v) => nf(0, 3).format(v);
export const setCurrency = (c) => { c = CODE = (c || 'USD').toUpperCase(); CI = CURS[c] || ['', ' ' + c, 2]; SUMS.clear(); };
setCurrency(qs.get('currency'));
export const money = (v) => {   
  if (!Number.isFinite(v)) return '-';    
  const had = SUMS.get(v); if (had !== undefined && !Object.is(v, -0)) return had;
  const [sym, suf, base] = CI; let dp = base; while (dp < 8 && Math.abs(Math.round(v * 10 ** dp) / 10 ** dp - v) > 1e-9 * Math.max(1, Math.abs(v))) dp++;
  const q = sym + nf(base, dp).format(v) + suf; if (SUMS.size > 800) SUMS.clear(); if (!Object.is(v, -0)) SUMS.set(v, q); return q;
};
export const even = (v) => { const k = 10 ** CI[2]; return Math.round(v * k) / k; };    
export const bare = (v) => { const [a, b] = CI, m = money(v); return m.slice(a.length, b ? -b.length : undefined); };    
export const mark = () => CI[1].trim() || CODE;    
export const trimmed = (v) => { const [a, b] = CI, n = bare(v); return a + (/\.00$/.test(n) ? n.slice(0, -3) : /\.\d{3,}$/.test(n) ? n.replace(/\.?0+$/, '') : n) + b; };    
