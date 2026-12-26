
export const qs = new URLSearchParams(location.search);
export const API = 1e6;
const HOST = (qs.get('rgs_url') || '').trim().replace(/^https?:\/\//i, '').replace(/\/+$/, ''), SID = qs.get('sessionID') || '';
export const RGS_ON = !!HOST;
export const REPLAY = qs.get('replay') === 'true';   
export const LOCAL = false;   
export const DEV = LOCAL && !RGS_ON && !REPLAY;   
export const NO_SESSION = !REPLAY && (RGS_ON ? !SID : !LOCAL);
const url = (p) => `${/^(localhost|127\.0\.0\.1|192\.168\.|10\.)/.test(HOST) ? 'http' : 'https'}://${HOST}${p}`;
export async function post(path, body = {}) {
  
  const ac = new AbortController(), t = setTimeout(() => ac.abort(), 12000); let res, d = null, whole = false;
  try { res = await fetch(url(path), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ sessionID: SID, ...body }), signal: ac.signal }); try { d = await res.json(); whole = true; } catch (e) {   } } catch (e) { throw { code: 'NETWORK' }; } finally { clearTimeout(t); }
  if (!res.ok) throw { code: (d && d.error) || 'HTTP_' + res.status };
  if (!whole || !d) throw { code: 'NETWORK' };
  return d;
}
export async function replayRound() {
  if (!HOST) throw { code: 'NO_REPLAY' };
  const g = (k, d = '') => encodeURIComponent(qs.get(k) || d);
  const ac = new AbortController(), t = setTimeout(() => ac.abort(), 12000); let j = null;   
  try { const r = await fetch(url(`/bet/replay/${g('game')}/${g('version')}/${g('mode', 'BASE')}/${g('event')}`), { signal: ac.signal }); j = r.ok ? await r.json() : null; } catch (e) { j = null; } finally { clearTimeout(t); }
  if (!j || !Array.isArray(j.state)) throw { code: 'NO_REPLAY' };
  return j;
}
const SOC = [[/TOTAL BET COST/g, 'TOTAL PLAY WORTH'], [/COST MULTIPLIER/g, 'FEATURE MULTIPLIER'], [/BET REPLAY/g, 'REPLAY'], [/BASE BET/g, 'BASE PLAY'], [/PAYOUT MULTIPLIER/g, 'FINAL MULTIPLIER'], [/NO BETS ARE PLACED/g, 'NOTHING IS PLAYED FOR'], [/\bPAYING\b/g, 'WINNING'], [/\bPAYOUT\b/g, 'WIN'],
  [/\bCOSTS\b/g, 'PLAYS FOR'], [/\bCOST\b/g, 'PLAY'], [/\bBETS\b/g, 'PLAYS'], [/\bBET\b/g, 'PLAY'], [/\bPAYS\b/g, 'WINS'], [/\bPAY\b/g, 'WIN'], [/\bPAID\b/g, 'WON'],
  [/\bBUYS\b/g, 'GETS'], [/\bBUY\b/g, 'GET'], [/\bA BOUGHT\b/g, 'AN INSTANTLY TRIGGERED'], [/\bBOUGHT\b/g, 'INSTANTLY TRIGGERED'], [/\bPURCHASE\b/g, 'PLAY'], [/\bMONEY\b/g, 'COINS'], [/\bCASH\b/g, 'COINS'], [/\bCREDITS?\b/g, 'COINS'], [/\bSTAKE\b/g, 'PLAY'], [/\bWAGER\b/g, 'PLAY'], [/\bGAMBL(E|ING)\b/g, 'PLAY']];
export let social = qs.get('social') === 'true';
export const setSocial = (v) => { social = social || !!v; };
export const say = (s) => { if (social) { s = s.toUpperCase(); for (const [re, to] of SOC) s = s.replace(re, to); } return s; };   
const CURS = { USD: ['$', '', 2], CAD: ['CA$', '', 2], AUD: ['A$', '', 2], EUR: ['€', '', 2], GBP: ['£', '', 2], MXN: ['MX$', '', 2], JPY: ['¥', '', 0], BRL: ['R$', '', 2], KRW: ['', ' KRW', 0], TRY: ['', ' TRY', 2], INR: ['', ' INR', 2], PHP: ['', ' PHP', 2],
  XSC: ['', ' SC', 2], XGC: ['', ' GC', 2], XEC: ['', ' SC', 2], BTC: ['', ' BTC', 6], ETH: ['', ' ETH', 6], LTC: ['', ' LTC', 6] };
let CI = CURS.USD, CC = 'USD'; export const curCode = () => CC;

export const setCurrency = (c) => { c = (c || 'USD').toUpperCase(); CC = c; CI = CURS[c] || ['', ' ' + c, 2]; };
setCurrency(qs.get('currency'));
export const money = (v) => {   
  const [sym, suf, base] = CI; let dp = base; while (dp < 8 && Math.abs(Math.round(v * 10 ** dp) / 10 ** dp - v) > 1e-9 * Math.max(1, Math.abs(v))) dp++;
  return sym + v.toLocaleString('en-US', { minimumFractionDigits: base, maximumFractionDigits: dp }) + suf;
};
