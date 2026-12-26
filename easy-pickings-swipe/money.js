
const CURS = { USD: ['$', '', 2], CAD: ['CA$', '', 2], AUD: ['A$', '', 2], EUR: ['€', '', 2], GBP: ['£', '', 2], MXN: ['MX$', '', 2], JPY: ['¥', '', 0], BRL: ['R$', '', 2], KRW: ['₩', '', 0], TRY: ['₺', '', 2], INR: ['₹', '', 2], PHP: ['₱', '', 2],
  XSC: ['', ' SC', 2], XGC: ['', ' GC', 2], XEC: ['', ' SC', 2], BTC: ['', ' BTC', 6], ETH: ['', ' ETH', 6], LTC: ['', ' LTC', 6] };
let CI = CURS.USD;
export const setCurrency = c => { c = (c || 'USD').toUpperCase(); CI = CURS[c] || ['', ' ' + c, 2]; };
export const money = v => {   
  const [sym, suf, base] = CI; let dp = base; while (dp < 8 && Math.abs(Math.round(v * 10 ** dp) / 10 ** dp - v) > 1e-9 * Math.max(1, Math.abs(v))) dp++;
  return sym + v.toLocaleString('en-US', { minimumFractionDigits: base, maximumFractionDigits: dp }) + suf;
};
