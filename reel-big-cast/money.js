// currency, social-mode wording and the RGS calls
export const qs = new URLSearchParams(location.search);
export const API = 1e6;
const HOST = (qs.get('rgs_url') || '').trim().replace(/^https?:\/\//i, '').replace(/\/+$/, ''), SID = qs.get('sessionID') || '';
export const RGS_ON = !!HOST;
export const REPLAY = RGS_ON && qs.get('replay') === 'true';
const url = (p) => `${/^(localhost|127\.0\.0\.1|192\.168\.|10\.)/.test(HOST) ? 'http' : 'https'}://${HOST}${p}`;
export async function post(path, body = {}) {
  let res; try { res = await fetch(url(path), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ sessionID: SID, ...body }) }); } catch (e) { throw { code: 'NETWORK' }; }
  let d = null; try { d = await res.json(); } catch (e) { /* no body */ }
  if (!res.ok) throw { code: (d && d.error) || 'HTTP_' + res.status };
  return d;
}
export async function replayRound() {
  const g = (k, d = '') => encodeURIComponent(qs.get(k) || d);
  const r = await fetch(url(`/bet/replay/${g('game')}/${g('version')}/${g('mode', 'BASE')}/${g('event')}`)); const j = r.ok ? await r.json() : null;
  if (!j || !Array.isArray(j.state)) throw { code: 'NO_REPLAY' };
  return j;
}
const SOC = [[/TOTAL BET COST/g, 'TOTAL PLAY'], [/COST MULTIPLIER/g, 'PLAY MULTIPLIER'], [/BET REPLAY/g, 'REPLAY'], [/BASE BET/g, 'PLAY AMOUNT'], [/PAYOUT MULTIPLIER/g, 'WIN MULTIPLIER'], [/\bPAYOUT\b/g, 'WIN'],
  [/\bCOSTS\b/g, 'PLAYS FOR'], [/\bCOST\b/g, 'PLAY'], [/\bBETS\b/g, 'PLAYS'], [/\bBET\b/g, 'PLAY'], [/\bPAYS\b/g, 'WINS'], [/\bPAY\b/g, 'WIN'], [/\bPAID\b/g, 'WON'],
  [/\bBUYS\b/g, 'PICKS'], [/\bBUY\b/g, 'PICK'], [/\bBOUGHT\b/g, 'PICKED'], [/\bPURCHASE\b/g, 'PICK'], [/\bMONEY\b/g, 'COINS'], [/\bCASH\b/g, 'COINS'], [/\bCREDITS?\b/g, 'COINS'], [/\bSTAKE\b/g, 'PLAY'], [/\bWAGER\b/g, 'PLAY'], [/\bGAMBL(E|ING)\b/g, 'PLAY']];
export let social = qs.get('social') === 'true';
export const setSocial = (v) => { social = social || !!v; };
export const say = (s) => { if (social) { s = s.toUpperCase(); for (const [re, to] of SOC) s = s.replace(re, to); } return s; };   // the lettering is all capitals, so wording is compared in capitals
const CURS = { USD: ['$', '', 2], CAD: ['CA$', '', 2], AUD: ['A$', '', 2], EUR: ['€', '', 2], GBP: ['£', '', 2], MXN: ['MX$', '', 2], JPY: ['¥', '', 0], BRL: ['R$', '', 2], KRW: ['₩', '', 0], TRY: ['₺', '', 2], INR: ['₹', '', 2], PHP: ['₱', '', 2],
  XSC: ['', ' SC', 2], XGC: ['', ' GC', 2], XEC: ['', ' SC', 2], BTC: ['₿', '', 8], ETH: ['', ' ETH', 6], LTC: ['', ' LTC', 6] };
let CI = CURS.USD;
export const setCurrency = (c) => { c = (c || 'USD').toUpperCase(); CI = CURS[c] || ['', ' ' + c, 2]; };
setCurrency(qs.get('currency'));
export const money = (v) => {   // the currency's own decimals, widened so an amount under a cent is never rounded away
  const [sym, suf, base] = CI; let dp = base; while (dp < 8 && Math.abs(Math.round(v * 10 ** dp) / 10 ** dp - v) > 1e-9 * Math.max(1, Math.abs(v))) dp++;
  return sym + v.toLocaleString('en-US', { minimumFractionDigits: base === 8 ? Math.min(2, base) : base, maximumFractionDigits: dp }) + suf;
};
