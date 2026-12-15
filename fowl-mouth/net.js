// Engine's game server (RGS), replay, currency and social wording. With rgs_url + sessionID every round comes from the server; without
// them the local books play (tests, videos). Money from the server is in micro-units. Our own test settings are ignored when rgs_url is there.
const Q = new URLSearchParams(location.search), HOST = (Q.get('rgs_url') || '').trim().replace(/^https?:\/\//i, '').replace(/\/+$/, '');
export const API = 1e6, NET = !!HOST, REPLAY = NET && Q.get('replay') === 'true';
export const dev = k => NET ? null : Q.get(k);
const url = p => `${/^(localhost|127\.0\.0\.1|192\.168\.)/.test(HOST) ? 'http' : 'https'}://${HOST}${p}`;
export async function rgs(path, body) {
  let res; try { res = await fetch(url(path), body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ sessionID: Q.get('sessionID') || '', ...body }) } : {}); } catch { throw { code: 'NETWORK' }; }
  let d = null; try { d = await res.json(); } catch { /* no body */ }
  if (!res.ok || !d) throw { code: (d && d.error) || 'HTTP_' + res.status }; return d; }
const en = k => encodeURIComponent(Q.get(k) || '');
export const login = () => rgs('/wallet/authenticate', { language: Q.get('lang') || 'en' });
export const replay = () => rgs(`/bet/replay/${en('game')}/${en('version')}/${en('mode')}/${en('event')}`);
export const words = e => { const c = (e && e.code) || ''; return c === 'ERR_IPB' ? ['Not enough', 'Your balance does not cover that one.'] : c === 'NETWORK' ? ['Connection lost', 'Nothing was played. Press SPIN to try again.'] : /ERR_IS|ERR_ATE|HTTP_401|HTTP_403/.test(c) ? ['Session ended', 'Reload the game to carry on.'] : c === 'ERR_GLE' ? ['Limit reached', 'You have reached your play limit.'] : c === 'ERR_MAINTENANCE' ? ['Back soon', 'The game is being looked after. Try again later.'] : ['That did not work', 'Please try again.']; };
export const asBook = r => ({ id: r.betID || r.id || 0, payoutMultiplier: Math.round((r.payoutMultiplier || 0) * 1e8) / 1e6, events: r.state || [] });   // the server sends 5.2, our books hold 520
export const amountParam = () => { const a = +(Q.get('amount') || 0); return a > 0 ? a / API : 1; };
export const modeParam = () => (Q.get('mode') || '').toUpperCase();

// ---- currency: the sign where our faces have one, otherwise the code after the amount
let CUR = (Q.get('currency') || 'USD').toUpperCase(); export const setCurrency = c => { if (c) CUR = String(c).toUpperCase(); };
const CT = { USD: ['$'], CAD: ['CA$'], AUD: ['A$'], NZD: ['NZ$'], SGD: ['SG$'], MXN: ['MX$'], BRL: ['R$'], EUR: ['€'], GBP: ['£'], TRY: ['₺'], INR: ['₹'], PHP: ['₱'], NGN: ['₦'], PEN: ['S/'], PLN: ['', 2, 'zł'], JPY: ['¥', 0], KRW: ['₩', 0], VND: ['', 0, '₫'], IDR: ['Rp', 0], CLP: ['', 0, 'CLP'],
  XGC: ['', 2, 'GC'], XSC: ['', 2, 'SC'], BTC: ['', 8, 'BTC'], ETH: ['', 6, 'ETH'], LTC: ['', 6, 'LTC'] };
export const money = v => { const [s, dp = 2, z] = CT[CUR] || ['', 2, CUR], whole = Math.abs(v - Math.round(v)) < 1e-9; return s + v.toLocaleString('en-US', { minimumFractionDigits: dp ? 2 : whole ? 0 : 2, maximumFractionDigits: dp || (whole ? 0 : 2) }) + (z ? ' ' + z : ''); };

// ---- social casinos: Engine's restricted words are swapped wherever text is set, keeping each word's capitals
let SOCIAL = Q.get('social') === 'true' || dev('soc') === '1'; export const setSocial = v => { if (v) SOCIAL = true; }; export const isSocial = () => SOCIAL;
const SW = [['no bets will be placed', 'nothing is played from your balance'], ['bet replay', 'replay'], ['total bet cost', 'total play'], ['base bet', 'play amount'], ['cost multiplier', 'play multiplier'], ['payout multiplier', 'win multiplier'], ['confirm and buy', 'confirm'],
  ['what pays', 'what wins'], ['paid spins', 'base spins'], ['paid round', 'round'], ['all pays and plays', 'all wins and plays'], ['your \\$', 'your $'], ['bought', 'chosen'], ['buys', 'picks'], ['buy', 'pick'], ['bets', 'plays'], ['bet', 'play'], ['pays', 'wins'], ['payout', 'win'], ['pay', 'win'], ['paid', 'won'], ['cash', 'coins'], ['money', 'coins'], ['currency', 'coins']]
  .filter(q => !q[0].includes('$')).map(([a, b]) => [new RegExp('\\b' + a + '\\b', 'gi'), b]);
const like = (m, b) => m === m.toUpperCase() && m !== m.toLowerCase() ? b.toUpperCase() : m[0] === m[0].toUpperCase() ? b[0].toUpperCase() + b.slice(1) : b;
const memo = new Map(); export const soc = s => { if (!SOCIAL || !s) return s; let r = memo.get(s); if (r === undefined) { r = String(s); for (const [a, b] of SW) r = r.replace(a, m => like(m, b)); if (memo.size > 3000) memo.clear(); memo.set(s, r); } return r; };
export const socDom = el => { if (!SOCIAL) return; const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) n.nodeValue = soc(n.nodeValue); };

// ---- the loading screen in index.html: its five cards light up as the pictures arrive
export const loading = { step(f) { document.querySelectorAll('#load .c').forEach((c, i) => c.classList.toggle('on', f * 5 > i + 0.5)); }, say(t) { const e = document.querySelector('#load p'); if (e) e.textContent = t; }, off() { const e = document.getElementById('load'); if (e) e.remove(); } };
