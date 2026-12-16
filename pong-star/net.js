'use strict';
// Engine's game server (RGS). With rgs_url (+ sessionID) every round comes from the server; without them the local pools play
// (tests, videos). Server money is in micro-units. Books hold one {type:'round', round} event: the same object the page plays.
const NET = (() => {
  const Q = new URLSearchParams(location.search), host = (Q.get('rgs_url') || '').trim().replace(/^https?:\/\//i, '').replace(/\/+$/, '');
  const API = 1e6, on = !!host, replaying = on && Q.get('replay') === 'true';
  const url = p => `${/^(localhost|127\.0\.0\.1|192\.168\.)/.test(host) ? 'http' : 'https'}://${host}${p}`;
  async function call(path, body) {
    let res; try { res = await fetch(url(path), body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ sessionID: Q.get('sessionID') || '', ...body }) } : {}); } catch { throw { code: 'NETWORK' }; }
    let d = null; try { d = await res.json(); } catch { /* no body */ }
    if (!res.ok || !d) throw { code: (d && d.error) || 'HTTP_' + res.status };
    return d;
  }
  const en = k => encodeURIComponent(Q.get(k) || '');
  const CT = { USD: ['$'], CAD: ['CA$'], AUD: ['A$'], NZD: ['NZ$'], SGD: ['SG$'], MXN: ['MX$'], BRL: ['R$'], EUR: ['€'], GBP: ['£'], TRY: ['₺'], INR: ['₹'], PHP: ['₱'], NGN: ['₦'], PEN: ['S/'], PLN: ['', 2, 'zł'], JPY: ['¥', 0], KRW: ['₩', 0], VND: ['', 0, '₫'], IDR: ['Rp', 0], CLP: ['', 0, 'CLP'],
    XGC: ['', 2, 'GC'], XSC: ['', 2, 'SC'], BTC: ['', 8, 'BTC'], ETH: ['', 6, 'ETH'], LTC: ['', 6, 'LTC'] };
  let cur = (Q.get('currency') || 'USD').toUpperCase();
  return {
    on, replaying, API,
    setCurrency(c) { if (c) cur = String(c).toUpperCase(); },
    money(v) { const [s, dp = 2, z] = CT[cur] || ['', 2, cur], whole = Math.abs(v - Math.round(v)) < 1e-9; return s + v.toLocaleString('en-US', { minimumFractionDigits: dp ? 2 : whole ? 0 : 2, maximumFractionDigits: dp || (whole ? 0 : 2) }) + (z ? ' ' + z : ''); },
    auth: () => call('/wallet/authenticate', { language: Q.get('lang') || 'en' }),
    play: (mode, bet) => call('/wallet/play', { amount: Math.round(bet * API), mode, currency: cur }),
    end: () => call('/wallet/end-round', {}),
    replay: () => call(`/bet/replay/${en('game')}/${en('version')}/${en('mode')}/${en('event')}`),
    roundOf: state => { const e = (state || []).find(x => x.type === 'round'); if (!e) throw { code: 'BAD_ROUND' }; return e.round; },
    replayParams: { mode: (Q.get('mode') || 'BASE').toUpperCase(), amount: +(Q.get('amount') || 0) / API || 1 },
    words: e => { const c = (e && e.code) || ''; return c === 'ERR_IPB' ? ['NOT ENOUGH BALANCE', 'Your balance does not cover that one.'] : c === 'NETWORK' ? ['CONNECTION LOST', 'Check your connection, then try again.'] : /ERR_IS|ERR_ATE|HTTP_401|HTTP_403/.test(c) ? ['SESSION ENDED', 'Reload the game to carry on.'] : c === 'ERR_GLE' ? ['LIMIT REACHED', 'You have reached your limit.'] : c === 'ERR_MAINTENANCE' ? ['BACK SOON', 'The game is being looked after. Try again later.'] : ['THAT DID NOT WORK', 'Please try again.']; },
  };
})();
