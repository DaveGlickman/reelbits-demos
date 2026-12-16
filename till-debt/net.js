// Engine's game server (RGS), replay and currency. With rgs_url + sessionID every round comes from the server; without them the local
// test books play (tests, videos). Money from the server is in micro-units (1,000,000 = 1.00).
const Q = new URLSearchParams(location.search), HOST = (Q.get('rgs_url') || '').trim().replace(/^https?:\/\//i, '').replace(/\/+$/, '');
export const API = 1e6, NET = !!HOST, REPLAY_NET = NET && Q.get('replay') === 'true';
const url = p => `${/^(localhost|127\.0\.0\.1|192\.168\.)/.test(HOST) ? 'http' : 'https'}://${HOST}${p}`;
export async function rgs(path, body) {
  let res; try { res = await fetch(url(path), body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ sessionID: Q.get('sessionID') || '', ...body }) } : {}); } catch { throw { code: 'NETWORK' }; }
  let d = null; try { d = await res.json(); } catch { /* no body */ }
  if (!res.ok || !d) throw { code: (d && d.error) || 'HTTP_' + res.status }; return d; }
const en = k => encodeURIComponent(Q.get(k) || '');
export const login = () => rgs('/wallet/authenticate', { language: Q.get('lang') || 'en' });
export const replay = () => rgs(`/bet/replay/${en('game')}/${en('version')}/${en('mode')}/${en('event')}`);
export const words = e => { const c = (e && e.code) || ''; return c === 'ERR_IPB' ? ['NOT ENOUGH', 'Your balance does not cover that one.'] : c === 'NETWORK' ? ['CONNECTION LOST', 'Nothing was played. Press SPIN to try again.'] : /ERR_IS|ERR_ATH|ERR_GLE|ERR_LOC|HTTP_40[13]/.test(c) ? ['SESSION ENDED', 'Please reload the game.'] : ['SOMETHING WENT WRONG', 'Nothing was played. Press SPIN to try again.']; };
export const asBook = r => ({ id: r.betID || r.id || 0, m: Math.round((r.payoutMultiplier || 0) * 100), e: r.state || [] });   // server 5.2 -> our books hold 520
export const amountParam = () => { const a = +(Q.get('amount') || 0); return a > 0 ? a / API : 1; };
export const modeParam = () => (Q.get('mode') || '').toUpperCase();

// currency: the sign where the painted digits have one ($), otherwise the code before the amount (painted digits skip letters, text shows them)
let CUR = (Q.get('currency') || 'USD').toUpperCase(); export const setCurrency = c => { if (c) CUR = String(c).toUpperCase(); };
export const currency = () => CUR;
const SIGN = { USD: '$', CAD: 'CA$', AUD: 'A$', NZD: 'NZ$', SGD: 'SG$', MXN: 'MX$', BRL: 'R$', EUR: '€', GBP: '£', TRY: '₺', INR: '₹', PHP: '₱', NGN: '₦', JPY: '¥' };
const DP = { JPY: 0, IDR: 0, KRW: 0, BTC: 8, ETH: 6, LTC: 6, DOGE: 4, USDT: 2 };
export const money = v => { const dp = DP[CUR] ?? 2, s = SIGN[CUR], whole = Math.abs(v - Math.round(v)) < 1e-9;
  const n = v.toLocaleString('en-US', { minimumFractionDigits: dp <= 2 ? dp : (whole ? 2 : Math.min(dp, 8)), maximumFractionDigits: dp }); return s ? s + n : CUR + ' ' + n; };
